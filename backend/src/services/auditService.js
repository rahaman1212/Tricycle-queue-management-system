const { run, get, all, nowIso, newId } = require("../config/db");

function writeAudit({ administratorId, action, entityType, entityId, previousValue, newValue, reason }) {
  run(
    "INSERT INTO audit_logs (id, administratorId, action, entityType, entityId, previousValue, newValue, reason, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    newId(),
    administratorId,
    action,
    entityType,
    entityId || null,
    previousValue != null ? String(previousValue) : null,
    newValue != null ? String(newValue) : null,
    reason || null,
    nowIso()
  );
}

function listAuditLogs({ administratorId, terminalId, limit = 50, offset = 0 }) {
  let sql =
    "SELECT a.*, u.fullName AS administratorName, t.stationName FROM audit_logs a " +
    "JOIN administrators ad ON ad.id = a.administratorId " +
    "JOIN users u ON u.id = ad.userId " +
    "JOIN terminals t ON t.id = ad.terminalId WHERE 1=1";
  const params = [];
  if (administratorId) {
    sql += " AND a.administratorId = ?";
    params.push(administratorId);
  }
  if (terminalId) {
    sql += " AND ad.terminalId = ?";
    params.push(terminalId);
  }
  sql += " ORDER BY a.createdAt DESC LIMIT ? OFFSET ?";
  params.push(limit, offset);
  return all(sql, ...params);
}

module.exports = { writeAudit, listAuditLogs };
