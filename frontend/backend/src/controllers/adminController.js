const bcrypt = require("bcryptjs");
const { get, all, run, transaction, nowIso, newId } = require("../config/db");
const { authPayload, publicUser } = require("../utils/presenters");
const { listWaiting, recomputePositions } = require("../services/queueService");
const { writeAudit, listAuditLogs } = require("../services/auditService");
const { emitQueueUpdate } = require("../services/socketService");
const { isSuperAdmin } = require("../middleware/auth");

function scopeTerminalId(req) {
  return isSuperAdmin(req) ? null : req.admin.terminalId;
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function dayKey(iso) {
  return iso ? String(iso).slice(0, 10) : null;
}

function paging(req, defaultSize = 10) {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(100, Math.max(5, parseInt(req.query.pageSize, 10) || defaultSize));
  return { page, pageSize, offset: (page - 1) * pageSize };
}

function dashboard(req, res) {
  const tid = scopeTerminalId(req);
  const tClause = tid ? " WHERE terminalId = ?" : "";
  const tAnd = tid ? " AND terminalId = ?" : "";
  const tp = tid ? [tid] : [];

  const totalRegisteredDrivers = get(
    `SELECT COUNT(*) AS c FROM drivers d JOIN users u ON u.id = d.userId${tid ? " WHERE d.terminalId = ?" : ""}`,
    ...tp
  ).c;
  const currentlyQueued = get(`SELECT COUNT(*) AS c FROM queue_entries WHERE status = 'WAITING'${tAnd}`, ...tp).c;
  const totalDeparted = get(`SELECT COUNT(*) AS c FROM departure_records${tClause}`, ...tp).c;
  const totalDriversToday = get(
    `SELECT COUNT(DISTINCT driverId) AS c FROM queue_entries WHERE substr(dateQueued,1,10) = ?${tAnd}`,
    todayKey(),
    ...tp
  ).c;
  const avgWait = get(`SELECT AVG(waitingDuration) AS a FROM departure_records${tClause}`, ...tp).a;
  const totalQueueEntries = get(`SELECT COUNT(*) AS c FROM queue_entries${tClause}`, ...tp).c;
  const unreadMessages = get("SELECT COUNT(*) AS c FROM messages WHERE status = 'UNREAD'").c;

  const recentQueue = all(
    `SELECT qe.queueNumber, qe.queuePosition, qe.dateQueued, qe.timeQueued, qe.status,
            d.driverIdNumber, d.vehicleNumber, d.vehicleRegistrationNumber, u.fullName, t.stationName
     FROM queue_entries qe
     JOIN drivers d ON d.id = qe.driverId
     JOIN users u ON u.id = d.userId
     JOIN terminals t ON t.id = qe.terminalId
     WHERE qe.status = 'WAITING'${tid ? " AND qe.terminalId = ?" : ""}
     ORDER BY qe.createdAt DESC LIMIT 6`,
    ...tp
  );
  const recentDepartures = all(
    `SELECT dr.departureDate, dr.departureTime, dr.waitingDuration, dr.destination,
            d.driverIdNumber, d.vehicleNumber, u.fullName, t.stationName
     FROM departure_records dr
     JOIN drivers d ON d.id = dr.driverId
     JOIN users u ON u.id = d.userId
     JOIN terminals t ON t.id = dr.terminalId
     ${tid ? "WHERE dr.terminalId = ?" : ""}
     ORDER BY dr.departureDate DESC LIMIT 6`,
    ...tp
  );

  return res.json({
    stats: {
      totalRegisteredDrivers,
      currentlyQueued,
      totalDeparted,
      totalDriversToday,
      averageWaitingTime: Math.round(avgWait || 0),
      totalQueueEntries,
      unreadMessages,
    },
    recentQueue,
    recentDepartures,
    profile: authPayload(req.user),
  });
}

function drivers(req, res) {
  const tid = scopeTerminalId(req);
  const baseSql = `
    SELECT d.id, d.driverIdNumber, d.vehicleNumber, d.vehicleRegistrationNumber, d.vehicleColour,
           d.vehicleType, d.identityVerified, d.terminalId, d.createdAt,
           u.fullName, u.phoneNumber, u.email, t.stationName, t.stationLocation,
           (SELECT COUNT(*) FROM queue_entries qe WHERE qe.driverId = d.id) AS totalQueued,
           (SELECT COUNT(*) FROM departure_records dr WHERE dr.driverId = d.id) AS totalDepartures,
           (SELECT qe.status FROM queue_entries qe WHERE qe.driverId = d.id ORDER BY qe.createdAt DESC LIMIT 1) AS latestStatus,
           (SELECT qe.dateQueued FROM queue_entries qe WHERE qe.driverId = d.id ORDER BY qe.createdAt DESC LIMIT 1) AS lastQueuedDate,
           (SELECT qe.timeQueued FROM queue_entries qe WHERE qe.driverId = d.id ORDER BY qe.createdAt DESC LIMIT 1) AS lastQueuedTime,
           (SELECT qe.queuePosition FROM queue_entries qe WHERE qe.driverId = d.id AND qe.status = 'WAITING' LIMIT 1) AS activePosition,
           (SELECT dr.departureDate FROM departure_records dr WHERE dr.driverId = d.id ORDER BY dr.departureDate DESC LIMIT 1) AS lastDepartureDate,
           (SELECT dr.departureTime FROM departure_records dr WHERE dr.driverId = d.id ORDER BY dr.departureDate DESC LIMIT 1) AS lastDepartureTime,
           (SELECT dr.destination FROM departure_records dr WHERE dr.driverId = d.id ORDER BY dr.departureDate DESC LIMIT 1) AS lastDestination
    FROM drivers d
    JOIN users u ON u.id = d.userId
    LEFT JOIN terminals t ON t.id = d.terminalId
    ${tid ? "WHERE d.terminalId = ?" : ""}
  `;
  let rows = all(baseSql, ...(tid ? [tid] : []));

  const search = (req.query.search || "").trim().toLowerCase();
  const status = req.query.status;
  const terminalFilter = req.query.terminalId;
  const dateFilter = req.query.date;

  if (search) {
    rows = rows.filter(
      (r) =>
        r.fullName.toLowerCase().includes(search) ||
        r.driverIdNumber.toLowerCase().includes(search) ||
        (r.vehicleRegistrationNumber || "").toLowerCase().includes(search) ||
        (r.vehicleNumber || "").toLowerCase().includes(search) ||
        (r.stationName || "").toLowerCase().includes(search) ||
        r.phoneNumber.includes(search)
    );
  }
  if (status && status !== "ALL") {
    if (status === "WAITING") rows = rows.filter((r) => r.activePosition != null);
    else if (status === "DEPARTED") rows = rows.filter((r) => r.latestStatus === "DEPARTED");
    else if (status === "IDLE") rows = rows.filter((r) => !r.latestStatus);
  }
  if (terminalFilter && terminalFilter !== "ALL") {
    rows = rows.filter((r) => r.terminalId === terminalFilter);
  }
  if (dateFilter) {
    rows = rows.filter((r) => dayKey(r.lastQueuedDate) === dateFilter);
  }

  const sortKey = req.query.sort || "createdAt";
  const dir = req.query.dir === "asc" ? 1 : -1;
  const sorters = {
    name: (a, b) => a.fullName.localeCompare(b.fullName),
    driverId: (a, b) => a.driverIdNumber.localeCompare(b.driverIdNumber),
    createdAt: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
    lastQueued: (a, b) => new Date(a.lastQueuedDate || 0) - new Date(b.lastQueuedDate || 0),
  };
  rows.sort((a, b) => (sorters[sortKey] || sorters.createdAt)(a, b) * dir);

  const { page, pageSize } = paging(req);
  const total = rows.length;
  const paged = rows.slice((page - 1) * pageSize, page * pageSize).map((r) => ({
    ...r,
    identityVerified: !!r.identityVerified,
  }));

  return res.json({ drivers: paged, total, page, pageSize, totalPages: Math.ceil(total / pageSize) || 1 });
}

function driverDetail(req, res) {
  const tid = scopeTerminalId(req);
  const driver = get(
    `SELECT d.*, u.fullName, u.phoneNumber, u.email, t.stationName, t.stationLocation
     FROM drivers d JOIN users u ON u.id = d.userId LEFT JOIN terminals t ON t.id = d.terminalId
     WHERE d.id = ?${tid ? " AND d.terminalId = ?" : ""}`,
    req.params.id,
    ...(tid ? [tid] : [])
  );
  if (!driver) return res.status(404).json({ message: "Driver not found." });
  const queueEntries = all(
    `SELECT qe.*, t.stationName FROM queue_entries qe JOIN terminals t ON t.id = qe.terminalId
     WHERE qe.driverId = ? ORDER BY qe.dateQueued DESC LIMIT 50`,
    driver.id
  );
  const departures = all(
    `SELECT dr.*, t.stationName FROM departure_records dr JOIN terminals t ON t.id = dr.terminalId
     WHERE dr.driverId = ? ORDER BY dr.departureDate DESC LIMIT 50`,
    driver.id
  );
  return res.json({ driver, queueEntries, departures });
}

function queue(req, res) {
  const tid = scopeTerminalId(req);
  const terminalFilter = isSuperAdmin(req) && req.query.terminalId && req.query.terminalId !== "ALL" ? req.query.terminalId : tid;
  const tClause = terminalFilter ? " AND qe.terminalId = ?" : "";
  const tp = terminalFilter ? [terminalFilter] : [];
  let rows = all(
    `SELECT qe.*, d.driverIdNumber, d.vehicleNumber, d.vehicleRegistrationNumber, d.vehicleColour,
            d.vehicleType, u.fullName, u.phoneNumber, t.stationName, t.stationLocation
     FROM queue_entries qe
     JOIN drivers d ON d.id = qe.driverId
     JOIN users u ON u.id = d.userId
     JOIN terminals t ON t.id = qe.terminalId
     WHERE qe.status = 'WAITING'${tClause}
     ORDER BY t.stationName ASC, qe.queuePosition ASC`,
    ...tp
  );
  const search = (req.query.search || "").trim().toLowerCase();
  if (search) {
    rows = rows.filter(
      (r) =>
        r.fullName.toLowerCase().includes(search) ||
        r.driverIdNumber.toLowerCase().includes(search) ||
        (r.vehicleRegistrationNumber || "").toLowerCase().includes(search) ||
        (r.vehicleNumber || "").toLowerCase().includes(search)
    );
  }
  rows = rows.map((r) => ({
    ...r,
    waitingMinutes: Math.max(0, Math.round((Date.now() - new Date(r.dateQueued).getTime()) / 60000)),
  }));
  const avgWait = rows.length ? Math.round(rows.reduce((s, r) => s + r.waitingMinutes, 0) / rows.length) : 0;
  return res.json({ queue: rows, total: rows.length, averageWaitMinutes: avgWait });
}

function adjustQueue(req, res) {
  const { newPosition, reason } = req.body;
  const entry = get("SELECT * FROM queue_entries WHERE id = ?", req.params.id);
  if (!entry) return res.status(404).json({ message: "Queue entry not found." });
  const tid = scopeTerminalId(req);
  if (tid && entry.terminalId !== tid) return res.status(403).json({ message: "You cannot manage this terminal's queue." });
  if (entry.status !== "WAITING") return res.status(400).json({ message: "Only active queue entries can be reordered." });

  const previousPosition = entry.queuePosition;
  const waiting = all(
    "SELECT id FROM queue_entries WHERE terminalId = ? AND status = 'WAITING' ORDER BY queuePosition ASC, createdAt ASC",
    entry.terminalId
  );
  const ids = waiting.map((w) => w.id).filter((id) => id !== entry.id);
  const target = Math.min(Math.max(1, parseInt(newPosition, 10) || 1), ids.length + 1);
  ids.splice(target - 1, 0, entry.id);

  transaction(() => {
    ids.forEach((id, index) => {
      run("UPDATE queue_entries SET queuePosition = ?, updatedAt = ? WHERE id = ?", index + 1, nowIso(), id);
    });
  });

  writeAudit({
    administratorId: req.admin.id,
    action: "QUEUE_REORDER",
    entityType: "QueueEntry",
    entityId: entry.id,
    previousValue: previousPosition,
    newValue: target,
    reason: reason || "Manual queue adjustment",
  });
  emitQueueUpdate(entry.terminalId);
  return res.json({ message: "Queue position updated.", newPosition: target });
}

function cancelQueueEntry(req, res) {
  const entry = get("SELECT * FROM queue_entries WHERE id = ?", req.params.id);
  if (!entry) return res.status(404).json({ message: "Queue entry not found." });
  const tid = scopeTerminalId(req);
  if (tid && entry.terminalId !== tid) return res.status(403).json({ message: "You cannot manage this terminal's queue." });
  if (entry.status !== "WAITING") return res.status(400).json({ message: "Only active queue entries can be cancelled." });
  run("UPDATE queue_entries SET status = 'CANCELLED', cancelledReason = ?, updatedAt = ? WHERE id = ?", req.body.reason || "Removed by administrator", nowIso(), entry.id);
  recomputePositions(entry.terminalId);
  writeAudit({
    administratorId: req.admin.id,
    action: "QUEUE_CANCEL",
    entityType: "QueueEntry",
    entityId: entry.id,
    previousValue: entry.queuePosition,
    newValue: "CANCELLED",
    reason: req.body.reason || "Removed by administrator",
  });
  emitQueueUpdate(entry.terminalId);
  return res.json({ message: "Queue entry cancelled." });
}

function departures(req, res) {
  const tid = scopeTerminalId(req);
  const terminalFilter = isSuperAdmin(req) && req.query.terminalId && req.query.terminalId !== "ALL" ? req.query.terminalId : tid;
  const tClause = terminalFilter ? " AND dr.terminalId = ?" : "";
  const tp = terminalFilter ? [terminalFilter] : [];
  let rows = all(
    `SELECT dr.*, qe.queueNumber, qe.dateQueued, qe.timeQueued,
            d.driverIdNumber, d.vehicleNumber, d.vehicleRegistrationNumber, d.vehicleColour,
            u.fullName, u.phoneNumber, t.stationName, t.stationLocation
     FROM departure_records dr
     JOIN queue_entries qe ON qe.id = dr.queueEntryId
     JOIN drivers d ON d.id = dr.driverId
     JOIN users u ON u.id = d.userId
     JOIN terminals t ON t.id = dr.terminalId
     WHERE 1=1${tClause}
     ORDER BY dr.departureDate DESC`,
    ...tp
  );
  const search = (req.query.search || "").trim().toLowerCase();
  const date = req.query.date;
  if (search) {
    rows = rows.filter(
      (r) =>
        r.fullName.toLowerCase().includes(search) ||
        r.driverIdNumber.toLowerCase().includes(search) ||
        (r.vehicleRegistrationNumber || "").toLowerCase().includes(search) ||
        (r.vehicleNumber || "").toLowerCase().includes(search) ||
        (r.destination || "").toLowerCase().includes(search)
    );
  }
  if (date) rows = rows.filter((r) => dayKey(r.departureDate) === date);
  if (req.query.from || req.query.to) {
    const from = req.query.from ? new Date(`${req.query.from}T00:00:00.000Z`).getTime() : -Infinity;
    const to = req.query.to ? new Date(`${req.query.to}T23:59:59.999Z`).getTime() : Infinity;
    rows = rows.filter((r) => {
      const t = new Date(r.departureDate).getTime();
      return t >= from && t <= to;
    });
  }

  const { page, pageSize } = paging(req, 10);
  const total = rows.length;
  return res.json({
    departures: rows.slice((page - 1) * pageSize, page * pageSize),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize) || 1,
  });
}

function analysisForRange(tid, fromIso, toIso) {
  const eParams = tid ? [fromIso, toIso, tid] : [fromIso, toIso];
  const entries = all(
    `SELECT dateQueued, driverId, terminalId FROM queue_entries WHERE dateQueued >= ? AND dateQueued < ?${tid ? " AND terminalId = ?" : ""}`,
    ...eParams
  );
  const departures = all(
    `SELECT departureDate, waitingDuration, terminalId, driverId FROM departure_records WHERE departureDate >= ? AND departureDate < ?${tid ? " AND terminalId = ?" : ""}`,
    ...eParams
  );

  const days = {};
  const hours = {};
  for (const e of entries) {
    const k = dayKey(e.dateQueued);
    days[k] = days[k] || { date: k, entries: 0, departures: 0, drivers: new Set() };
    days[k].entries += 1;
    days[k].drivers.add(e.driverId);
    const h = new Date(e.dateQueued).getUTCHours();
    hours[h] = (hours[h] || 0) + 1;
  }
  for (const d of departures) {
    const k = dayKey(d.departureDate);
    days[k] = days[k] || { date: k, entries: 0, departures: 0, drivers: new Set() };
    days[k].departures += 1;
  }
  const series = Object.values(days)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => ({ date: d.date, entries: d.entries, departures: d.departures, drivers: d.drivers.size }));
  const peakHour = Object.entries(hours).sort((a, b) => b[1] - a[1])[0];
  const avgWait = departures.length ? Math.round(departures.reduce((s, d) => s + d.waitingDuration, 0) / departures.length) : 0;
  const uniqueDrivers = new Set(entries.map((e) => e.driverId)).size;

  const terminals = all("SELECT id, stationName FROM terminals ORDER BY stationName ASC");
  const terminalStats = terminals
    .filter((t) => !tid || t.id === tid)
    .map((t) => ({
      id: t.id,
      stationName: t.stationName,
      entries: entries.filter((e) => e.terminalId === t.id).length,
      departures: departures.filter((d) => d.terminalId === t.id).length,
    }));

  return {
    totals: {
      entries: entries.length,
      departures: departures.length,
      uniqueDrivers,
      averageWaitingTime: avgWait,
      peakHour: peakHour ? Number(peakHour[0]) : null,
      peakHourCount: peakHour ? peakHour[1] : 0,
    },
    series,
    terminalStats,
  };
}

function dailyAnalysis(req, res) {
  const tid = scopeTerminalId(req);
  const date = req.query.date || todayKey();
  const from = new Date(`${date}T00:00:00.000Z`);
  const to = new Date(from.getTime() + 24 * 60 * 60 * 1000);
  const result = analysisForRange(tid, from.toISOString(), to.toISOString());
  const currentlyQueued = get(
    `SELECT COUNT(*) AS c FROM queue_entries WHERE status = 'WAITING'${tid ? " AND terminalId = ?" : ""}`,
    ...(tid ? [tid] : [])
  ).c;
  return res.json({ date, ...result, currentlyQueued });
}

function weeklyAnalysis(req, res) {
  const tid = scopeTerminalId(req);
  const end = req.query.date || todayKey();
  const endDate = new Date(`${end}T00:00:00.000Z`);
  const from = new Date(endDate.getTime() - 6 * 24 * 60 * 60 * 1000);
  const to = new Date(endDate.getTime() + 24 * 60 * 60 * 1000);
  const result = analysisForRange(tid, from.toISOString(), to.toISOString());
  const busiest = [...result.series].sort((a, b) => b.entries - a.entries)[0] || null;
  return res.json({ from: from.toISOString().slice(0, 10), to: end, ...result, busiestDay: busiest });
}

function monthlyAnalysis(req, res) {
  const tid = scopeTerminalId(req);
  const end = req.query.date || todayKey();
  const endDate = new Date(`${end}T00:00:00.000Z`);
  const from = new Date(endDate.getTime() - 29 * 24 * 60 * 60 * 1000);
  const to = new Date(endDate.getTime() + 24 * 60 * 60 * 1000);
  const result = analysisForRange(tid, from.toISOString(), to.toISOString());
  const busiest = [...result.series].sort((a, b) => b.entries - a.entries)[0] || null;
  return res.json({ from: from.toISOString().slice(0, 10), to: end, ...result, busiestDay: busiest });
}

function rangeAnalysis(req, res) {
  const tid = scopeTerminalId(req);
  const from = req.query.from || new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);
  const to = req.query.to || todayKey();
  const fromDate = new Date(`${from}T00:00:00.000Z`);
  const toDate = new Date(`${to}T00:00:00.000Z`);
  const result = analysisForRange(tid, fromDate.toISOString(), new Date(toDate.getTime() + 86400000).toISOString());
  return res.json({ from, to, ...result });
}

function search(req, res) {
  const tid = scopeTerminalId(req);
  const q = (req.query.q || "").trim().toLowerCase();
  if (!q) return res.json({ drivers: [], queue: [], departures: [] });
  const driverRows = all(
    `SELECT d.id, d.driverIdNumber, d.vehicleNumber, d.vehicleRegistrationNumber, u.fullName, t.stationName
     FROM drivers d JOIN users u ON u.id = d.userId LEFT JOIN terminals t ON t.id = d.terminalId
     ${tid ? "WHERE d.terminalId = ?" : ""}`,
    ...(tid ? [tid] : [])
  ).filter(
    (d) =>
      d.fullName.toLowerCase().includes(q) ||
      d.driverIdNumber.toLowerCase().includes(q) ||
      (d.vehicleRegistrationNumber || "").toLowerCase().includes(q) ||
      (d.vehicleNumber || "").toLowerCase().includes(q)
  ).slice(0, 10);

  const queueRows = all(
    `SELECT qe.id, qe.queueNumber, qe.queuePosition, d.driverIdNumber, d.vehicleNumber, u.fullName, t.stationName
     FROM queue_entries qe JOIN drivers d ON d.id = qe.driverId JOIN users u ON u.id = d.userId JOIN terminals t ON t.id = qe.terminalId
     WHERE qe.status = 'WAITING'${tid ? " AND qe.terminalId = ?" : ""}`,
    ...(tid ? [tid] : [])
  ).filter(
    (r) =>
      r.fullName.toLowerCase().includes(q) ||
      r.driverIdNumber.toLowerCase().includes(q) ||
      (r.vehicleNumber || "").toLowerCase().includes(q)
  ).slice(0, 10);

  const departureRows = all(
    `SELECT dr.id, dr.departureDate, d.driverIdNumber, u.fullName, t.stationName
     FROM departure_records dr JOIN drivers d ON d.id = dr.driverId JOIN users u ON u.id = d.userId JOIN terminals t ON t.id = dr.terminalId
     ${tid ? "WHERE dr.terminalId = ?" : ""}`,
    ...(tid ? [tid] : [])
  ).filter(
    (r) =>
      r.fullName.toLowerCase().includes(q) ||
      r.driverIdNumber.toLowerCase().includes(q)
  ).slice(0, 10);

  return res.json({ drivers: driverRows, queue: queueRows, departures: departureRows });
}

function csvEscape(value) {
  const s = value == null ? "" : String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

function exportCsv(req, res) {
  const tid = scopeTerminalId(req);
  const type = req.query.type || "departures";
  let headers = [];
  let rows = [];

  if (type === "drivers") {
    headers = ["Driver ID", "Full Name", "Phone", "Email", "Vehicle Number", "Registration", "Colour", "Terminal"];
    rows = all(
      `SELECT d.driverIdNumber, u.fullName, u.phoneNumber, u.email, d.vehicleNumber, d.vehicleRegistrationNumber, d.vehicleColour, t.stationName
       FROM drivers d JOIN users u ON u.id = d.userId LEFT JOIN terminals t ON t.id = d.terminalId
       ${tid ? "WHERE d.terminalId = ?" : ""} ORDER BY u.fullName`,
      ...(tid ? [tid] : [])
    ).map((r) => [r.driverIdNumber, r.fullName, r.phoneNumber, r.email, r.vehicleNumber, r.vehicleRegistrationNumber, r.vehicleColour, r.stationName]);
  } else if (type === "queue") {
    headers = ["Queue #", "Position", "Driver ID", "Driver Name", "Vehicle Number", "Registration", "Terminal", "Date Queued", "Time Queued", "Status"];
    rows = all(
      `SELECT qe.queueNumber, qe.queuePosition, d.driverIdNumber, u.fullName, d.vehicleNumber, d.vehicleRegistrationNumber, t.stationName, qe.dateQueued, qe.timeQueued, qe.status
       FROM queue_entries qe JOIN drivers d ON d.id = qe.driverId JOIN users u ON u.id = d.userId JOIN terminals t ON t.id = qe.terminalId
       WHERE qe.status = 'WAITING'${tid ? " AND qe.terminalId = ?" : ""} ORDER BY t.stationName, qe.queuePosition`,
      ...(tid ? [tid] : [])
    ).map((r) => [r.queueNumber, r.queuePosition, r.driverIdNumber, r.fullName, r.vehicleNumber, r.vehicleRegistrationNumber, r.stationName, dayKey(r.dateQueued), r.timeQueued, r.status]);
  } else {
    headers = ["Driver ID", "Driver Name", "Vehicle Number", "Registration", "Terminal", "Date Queued", "Time Queued", "Departure Date", "Departure Time", "Waiting (min)", "Destination"];
    rows = all(
      `SELECT d.driverIdNumber, u.fullName, d.vehicleNumber, d.vehicleRegistrationNumber, t.stationName, qe.dateQueued, qe.timeQueued, dr.departureDate, dr.departureTime, dr.waitingDuration, dr.destination
       FROM departure_records dr JOIN queue_entries qe ON qe.id = dr.queueEntryId JOIN drivers d ON d.id = dr.driverId JOIN users u ON u.id = d.userId JOIN terminals t ON t.id = dr.terminalId
       ${tid ? "WHERE dr.terminalId = ?" : ""} ORDER BY dr.departureDate DESC`,
      ...(tid ? [tid] : [])
    ).map((r) => [r.driverIdNumber, r.fullName, r.vehicleNumber, r.vehicleRegistrationNumber, r.stationName, dayKey(r.dateQueued), r.timeQueued, dayKey(r.departureDate), r.departureTime, r.waitingDuration, r.destination]);
  }

  const csv = [headers.map(csvEscape).join(","), ...rows.map((r) => r.map(csvEscape).join(","))].join("\r\n");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="yellow-yellow-${type}-${todayKey()}.csv"`);
  return res.send("\uFEFF" + csv);
}

async function createAdminAccount(req, res) {
  const { fullName, stationName, stationLocation, phoneNumber, email, password } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();
  const normalizedPhone = String(phoneNumber).trim();

  const existing = get("SELECT id FROM users WHERE email = ? COLLATE NOCASE OR phoneNumber = ?", normalizedEmail, normalizedPhone);
  if (existing) return res.status(409).json({ message: "An account with this email or phone number already exists." });

  let terminal;
  if (isSuperAdmin(req)) {
    terminal = get("SELECT * FROM terminals WHERE stationName = ? COLLATE NOCASE", stationName);
    if (!terminal) {
      if (!stationLocation) return res.status(422).json({ message: "Station location is required for a new terminal." });
      const id = newId();
      const now = nowIso();
      run("INSERT INTO terminals (id, stationName, stationLocation, isActive, createdAt, updatedAt) VALUES (?, ?, ?, 1, ?, ?)", id, stationName, stationLocation, now, now);
      terminal = get("SELECT * FROM terminals WHERE id = ?", id);
    }
  } else {
    const own = get("SELECT * FROM terminals WHERE id = ?", req.admin.terminalId);
    if (String(stationName).trim().toLowerCase() !== own.stationName.toLowerCase()) {
      return res.status(403).json({ message: "You can only create administrators for your own terminal." });
    }
    terminal = own;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const now = nowIso();
  const userId = newId();
  run(
    "INSERT INTO users (id, fullName, email, phoneNumber, passwordHash, role, isActive, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, 'ADMIN', 1, ?, ?)",
    userId,
    String(fullName).trim(),
    normalizedEmail,
    normalizedPhone,
    passwordHash,
    now,
    now
  );
  run(
    "INSERT INTO administrators (id, userId, terminalId, permissions, createdAt) VALUES (?, ?, ?, ?, ?)",
    newId(),
    userId,
    terminal.id,
    JSON.stringify(["manage_queue", "manage_departures", "view_reports", "manage_messages"]),
    now
  );
  writeAudit({
    administratorId: req.admin.id,
    action: "ADMIN_CREATED",
    entityType: "User",
    entityId: userId,
    newValue: normalizedEmail,
    reason: "New administrator account created",
  });
  return res.status(201).json({ message: "Administrator account created successfully.", user: publicUser(get("SELECT * FROM users WHERE id = ?", userId)) });
}

function listTerminals(req, res) {
  const terminals = all("SELECT * FROM terminals ORDER BY stationName ASC");
  return res.json({ terminals });
}

function auditLogs(req, res) {
  const tid = isSuperAdmin(req) ? req.query.terminalId || null : req.admin.terminalId;
  const { page, pageSize, offset } = paging(req, 20);
  const logs = listAuditLogs({ terminalId: tid, limit: pageSize, offset });
  return res.json({ logs, page, pageSize });
}

function profile(req, res) {
  return res.json(authPayload(req.user));
}

module.exports = {
  dashboard,
  drivers,
  driverDetail,
  queue,
  adjustQueue,
  cancelQueueEntry,
  departures,
  dailyAnalysis,
  weeklyAnalysis,
  monthlyAnalysis,
  rangeAnalysis,
  search,
  exportCsv,
  createAdminAccount,
  listTerminals,
  auditLogs,
  profile,
};
