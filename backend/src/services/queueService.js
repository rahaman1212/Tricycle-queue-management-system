const { get, all, run, transaction, nowIso, newId } = require("../config/db");
const { createNotification } = require("./notificationService");
const { emitQueueUpdate } = require("./socketService");

const QUEUE_SELECT = `
  SELECT qe.*, d.driverIdNumber, d.vehicleNumber, d.vehicleRegistrationNumber,
         d.vehicleColour, d.vehicleType, u.id AS userId, u.fullName, u.phoneNumber, u.email,
         t.stationName, t.stationLocation
  FROM queue_entries qe
  JOIN drivers d ON d.id = qe.driverId
  JOIN users u ON u.id = d.userId
  JOIN terminals t ON t.id = qe.terminalId
`;

function withWaitingMinutes(row) {
  if (!row) return row;
  const start = new Date(row.dateQueued).getTime();
  return {
    ...row,
    waitingMinutes: Math.max(0, Math.round((Date.now() - start) / 60000)),
    active: row.status === "WAITING",
  };
}

function getEntryById(id) {
  const row = get(`${QUEUE_SELECT} WHERE qe.id = ?`, id);
  return withWaitingMinutes(row);
}

function getActiveEntry(driverId) {
  const row = get(`${QUEUE_SELECT} WHERE qe.driverId = ? AND qe.status = 'WAITING'`, driverId);
  return withWaitingMinutes(row);
}

function getLastEntry(driverId) {
  const row = get(`${QUEUE_SELECT} WHERE qe.driverId = ? ORDER BY qe.createdAt DESC LIMIT 1`, driverId);
  return withWaitingMinutes(row);
}

function listWaiting(terminalId) {
  const rows = all(
    `${QUEUE_SELECT} WHERE qe.terminalId = ? AND qe.status = 'WAITING' ORDER BY qe.queuePosition ASC, qe.createdAt ASC`,
    terminalId
  );
  return rows.map(withWaitingMinutes);
}

function listQueueHistory(driverId, limit = 50) {
  return all(
    `${QUEUE_SELECT} WHERE qe.driverId = ? ORDER BY qe.dateQueued DESC LIMIT ?`,
    driverId,
    limit
  ).map(withWaitingMinutes);
}

function recomputePositions(terminalId) {
  const waiting = all(
    "SELECT id FROM queue_entries WHERE terminalId = ? AND status = 'WAITING' ORDER BY queuePosition ASC, createdAt ASC",
    terminalId
  );
  waiting.forEach((row, index) => {
    run("UPDATE queue_entries SET queuePosition = ?, updatedAt = ? WHERE id = ?", index + 1, nowIso(), row.id);
  });
  return waiting.length;
}

function getQueueAhead(terminalId, position) {
  return all(
    `${QUEUE_SELECT} WHERE qe.terminalId = ? AND qe.status = 'WAITING' AND qe.queuePosition < ? ORDER BY qe.queuePosition ASC`,
    terminalId,
    position
  ).map(withWaitingMinutes);
}

function joinQueue(driverId, requestedTerminalId) {
  const result = transaction(() => {
    const driver = get(
      `SELECT d.*, u.fullName, u.role FROM drivers d JOIN users u ON u.id = d.userId WHERE d.id = ?`,
      driverId
    );
    if (!driver) throw new Error("Driver profile not found");
    if (!driver.identityVerified || !driver.vehicleNumber || !driver.vehicleRegistrationNumber) {
      const err = new Error("Please complete your vehicle identity before joining the queue");
      err.status = 400;
      throw err;
    }

    const terminalId = requestedTerminalId || driver.terminalId;
    if (!terminalId) {
      const err = new Error("Please select a terminal first");
      err.status = 400;
      throw err;
    }
    const terminal = get("SELECT * FROM terminals WHERE id = ?", terminalId);
    if (!terminal) {
      const err = new Error("Terminal not found");
      err.status = 404;
      throw err;
    }

    const active = get("SELECT * FROM queue_entries WHERE driverId = ? AND status = 'WAITING'", driverId);
    if (active) {
      const err = new Error("You already have an active queue entry. Depart or cancel it before joining again.");
      err.status = 409;
      throw err;
    }

    const maxRow = get("SELECT COALESCE(MAX(queueNumber), 0) AS maxNumber FROM queue_entries WHERE terminalId = ?", terminalId);
    const countRow = get("SELECT COUNT(*) AS c FROM queue_entries WHERE terminalId = ? AND status = 'WAITING'", terminalId);
    const queueNumber = maxRow.maxNumber + 1;
    const queuePosition = countRow.c + 1;
    const now = new Date();
    const id = newId();

    run(
      "INSERT INTO queue_entries (id, driverId, terminalId, queueNumber, queuePosition, dateQueued, timeQueued, status, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, 'WAITING', ?, ?)",
      id,
      driverId,
      terminalId,
      queueNumber,
      queuePosition,
      now.toISOString(),
      now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: true }),
      now.toISOString(),
      now.toISOString()
    );
    run("UPDATE drivers SET terminalId = ?, updatedAt = ? WHERE id = ?", terminalId, now.toISOString(), driverId);

    return { id, terminalId, queuePosition, queueNumber, driverUserId: driver.userId };
  });

  createNotification(
    result.driverUserId,
    "Joined queue successfully",
    `You joined ${get("SELECT stationName FROM terminals WHERE id = ?", result.terminalId).stationName} with queue number ${result.queueNumber}. Your position is ${result.queuePosition}.`
  );
  emitQueueUpdate(result.terminalId);
  recomputePositions(result.terminalId);
  return getEntryById(result.id);
}

function departQueue(driverId, destination) {
  const result = transaction(() => {
    const active = get(
      `SELECT qe.*, u.id AS userId, t.stationName FROM queue_entries qe
       JOIN drivers d ON d.id = qe.driverId
       JOIN users u ON u.id = d.userId
       JOIN terminals t ON t.id = qe.terminalId
       WHERE qe.driverId = ? AND qe.status = 'WAITING'`,
      driverId
    );
    if (!active) {
      const err = new Error("You do not have an active queue entry to depart");
      err.status = 400;
      throw err;
    }

    const now = new Date();
    const waitingMinutes = Math.max(0, Math.round((now.getTime() - new Date(active.dateQueued).getTime()) / 60000));
    const departureId = newId();
    run(
      "INSERT INTO departure_records (id, queueEntryId, driverId, terminalId, departureDate, departureTime, waitingDuration, destination, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      departureId,
      active.id,
      driverId,
      active.terminalId,
      now.toISOString(),
      now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: true }),
      waitingMinutes,
      destination || null,
      now.toISOString()
    );
    run("UPDATE queue_entries SET status = 'DEPARTED', updatedAt = ? WHERE id = ?", now.toISOString(), active.id);
    recomputePositions(active.terminalId);

    return { departureId, userId: active.userId, terminalId: active.terminalId, stationName: active.stationName, waitingMinutes };
  });

  createNotification(
    result.userId,
    "Departure confirmed",
    `Your departure from ${result.stationName} has been recorded. You waited ${result.waitingMinutes} minutes.`
  );
  emitQueueUpdate(result.terminalId);
  return get("SELECT * FROM departure_records WHERE id = ?", result.departureId);
}

function cancelQueue(driverId, reason) {
  const active = get("SELECT * FROM queue_entries WHERE driverId = ? AND status = 'WAITING'", driverId);
  if (!active) {
    const err = new Error("No active queue entry to cancel");
    err.status = 400;
    throw err;
  }
  run(
    "UPDATE queue_entries SET status = 'CANCELLED', cancelledReason = ?, updatedAt = ? WHERE id = ?",
    reason || "Cancelled by driver",
    nowIso(),
    active.id
  );
  recomputePositions(active.terminalId);
  emitQueueUpdate(active.terminalId);
  return getEntryById(active.id);
}

module.exports = {
  QUEUE_SELECT,
  withWaitingMinutes,
  getEntryById,
  getActiveEntry,
  getLastEntry,
  listWaiting,
  listQueueHistory,
  recomputePositions,
  getQueueAhead,
  joinQueue,
  departQueue,
  cancelQueue,
};
