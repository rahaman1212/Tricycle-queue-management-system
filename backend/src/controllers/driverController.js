const { get, all, run, nowIso } = require("../config/db");
const { authPayload } = require("../utils/presenters");
const { getActiveEntry, getLastEntry, getQueueAhead, listQueueHistory } = require("../services/queueService");

function getProfile(req, res) {
  return res.json(authPayload(req.user));
}

function getTerminals(req, res) {
  const terminals = all("SELECT id, stationName, stationLocation, isActive FROM terminals WHERE isActive = 1 ORDER BY stationName ASC");
  return res.json({ terminals });
}

function updateIdentity(req, res) {
  const { vehicleNumber, vehicleRegistrationNumber, vehicleColour, vehicleType, terminalId } = req.body;
  const terminal = get("SELECT * FROM terminals WHERE id = ? AND isActive = 1", terminalId);
  if (!terminal) return res.status(400).json({ message: "Please select a valid terminal." });

  const duplicate = get(
    "SELECT id FROM drivers WHERE vehicleRegistrationNumber = ? COLLATE NOCASE AND id != ?",
    String(vehicleRegistrationNumber).trim(),
    req.driver.id
  );
  if (duplicate) {
    return res.status(409).json({ message: "This vehicle registration number is already linked to another driver." });
  }

  run(
    `UPDATE drivers SET vehicleNumber = ?, vehicleRegistrationNumber = ?, vehicleColour = ?, vehicleType = ?, terminalId = ?, identityVerified = 1, updatedAt = ? WHERE id = ?`,
    String(vehicleNumber).trim(),
    String(vehicleRegistrationNumber).trim().toUpperCase(),
    String(vehicleColour).trim(),
    String(vehicleType).trim(),
    terminalId,
    nowIso(),
    req.driver.id
  );
  const user = get("SELECT * FROM users WHERE id = ?", req.user.id);
  return res.json({ message: "Vehicle identity confirmed successfully.", ...authPayload(user) });
}

function updateProfile(req, res) {
  const { fullName, phoneNumber, email } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();
  const normalizedPhone = String(phoneNumber).trim();
  const duplicate = get(
    "SELECT id FROM users WHERE (email = ? COLLATE NOCASE OR phoneNumber = ?) AND id != ?",
    normalizedEmail,
    normalizedPhone,
    req.user.id
  );
  if (duplicate) {
    return res.status(409).json({ message: "Email or phone number is already used by another account." });
  }
  run(
    "UPDATE users SET fullName = ?, phoneNumber = ?, email = ?, updatedAt = ? WHERE id = ?",
    String(fullName).trim(),
    normalizedPhone,
    normalizedEmail,
    nowIso(),
    req.user.id
  );
  const user = get("SELECT * FROM users WHERE id = ?", req.user.id);
  return res.json({ message: "Profile updated successfully.", ...authPayload(user) });
}

function dashboard(req, res) {
  const driver = req.driver;
  const currentQueue = getActiveEntry(driver.id);
  const lastQueue = getLastEntry(driver.id);
  const totalQueued = get("SELECT COUNT(*) AS c FROM queue_entries WHERE driverId = ?", driver.id).c;
  const totalDepartures = get("SELECT COUNT(*) AS c FROM departure_records WHERE driverId = ?", driver.id).c;
  const avgWait = get("SELECT AVG(waitingDuration) AS avg FROM departure_records WHERE driverId = ?", driver.id).avg;
  const ahead = currentQueue ? getQueueAhead(currentQueue.terminalId, currentQueue.queuePosition) : [];

  return res.json({
    ...authPayload(req.user),
    stats: {
      currentPosition: currentQueue ? currentQueue.queuePosition : null,
      totalQueued,
      totalDepartures,
      currentStatus: currentQueue ? "IN QUEUE" : lastQueue ? lastQueue.status : "NOT IN QUEUE",
      driversAhead: currentQueue ? Math.max(0, currentQueue.queuePosition - 1) : 0,
      averageWaitMinutes: Math.round(avgWait || 0),
    },
    currentQueue,
    lastQueue,
    ahead: ahead.map((q) => ({
      queuePosition: q.queuePosition,
      driverName: q.fullName,
      driverIdNumber: q.driverIdNumber,
      vehicleNumber: q.vehicleNumber,
      waitingMinutes: q.waitingMinutes,
    })),
  });
}

function history(req, res) {
  const queueEntries = listQueueHistory(req.driver.id, 100);
  const departures = all(
    `SELECT dr.*, t.stationName, t.stationLocation FROM departure_records dr
     JOIN terminals t ON t.id = dr.terminalId
     WHERE dr.driverId = ? ORDER BY dr.departureDate DESC LIMIT 100`,
    req.driver.id
  );
  return res.json({ queueEntries, departures });
}

function queueAhead(req, res) {
  const active = getActiveEntry(req.driver.id);
  if (!active) return res.json({ ahead: [], currentQueue: null });
  const ahead = getQueueAhead(active.terminalId, active.queuePosition);
  return res.json({ currentQueue: active, ahead });
}

module.exports = { getProfile, getTerminals, updateIdentity, updateProfile, dashboard, history, queueAhead };
