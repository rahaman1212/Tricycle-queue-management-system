const { DatabaseSync } = require("node:sqlite");
const path = require("path");
const fs = require("fs");
const { randomUUID } = require("crypto");

const dataDir = path.join(__dirname, "..", "..", "data");
const dbPath = process.env.DATABASE_FILE || path.join(dataDir, "app.db");
if (!process.env.DATABASE_FILE && !fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const db = new DatabaseSync(dbPath);

db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");
db.exec("PRAGMA busy_timeout = 5000;");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS terminals (
  id TEXT PRIMARY KEY,
  stationName TEXT NOT NULL UNIQUE,
  stationLocation TEXT NOT NULL,
  isActive INTEGER NOT NULL DEFAULT 1,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  fullName TEXT NOT NULL,
  email TEXT UNIQUE,
  phoneNumber TEXT NOT NULL UNIQUE,
  passwordHash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'DRIVER',
  isActive INTEGER NOT NULL DEFAULT 1,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS drivers (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL UNIQUE,
  driverIdNumber TEXT NOT NULL UNIQUE,
  vehicleNumber TEXT,
  vehicleRegistrationNumber TEXT UNIQUE,
  vehicleColour TEXT,
  vehicleType TEXT,
  identityVerified INTEGER NOT NULL DEFAULT 0,
  terminalId TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (terminalId) REFERENCES terminals(id)
);

CREATE TABLE IF NOT EXISTS administrators (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL UNIQUE,
  terminalId TEXT NOT NULL,
  permissions TEXT NOT NULL DEFAULT '[]',
  createdAt TEXT NOT NULL,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (terminalId) REFERENCES terminals(id)
);

CREATE TABLE IF NOT EXISTS queue_entries (
  id TEXT PRIMARY KEY,
  driverId TEXT NOT NULL,
  terminalId TEXT NOT NULL,
  queueNumber INTEGER NOT NULL,
  queuePosition INTEGER NOT NULL,
  dateQueued TEXT NOT NULL,
  timeQueued TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'WAITING',
  cancelledReason TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  FOREIGN KEY (driverId) REFERENCES drivers(id),
  FOREIGN KEY (terminalId) REFERENCES terminals(id),
  UNIQUE (terminalId, queueNumber)
);

CREATE TABLE IF NOT EXISTS departure_records (
  id TEXT PRIMARY KEY,
  queueEntryId TEXT NOT NULL UNIQUE,
  driverId TEXT NOT NULL,
  terminalId TEXT NOT NULL,
  departureDate TEXT NOT NULL,
  departureTime TEXT NOT NULL,
  waitingDuration INTEGER NOT NULL,
  destination TEXT,
  createdAt TEXT NOT NULL,
  FOREIGN KEY (queueEntryId) REFERENCES queue_entries(id),
  FOREIGN KEY (driverId) REFERENCES drivers(id),
  FOREIGN KEY (terminalId) REFERENCES terminals(id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  isRead INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  phoneNumber TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'UNREAD',
  createdAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  administratorId TEXT NOT NULL,
  action TEXT NOT NULL,
  entityType TEXT NOT NULL,
  entityId TEXT,
  previousValue TEXT,
  newValue TEXT,
  reason TEXT,
  createdAt TEXT NOT NULL,
  FOREIGN KEY (administratorId) REFERENCES administrators(id)
);

CREATE TABLE IF NOT EXISTS mfa_settings (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL UNIQUE,
  enabled INTEGER NOT NULL DEFAULT 0,
  method TEXT NOT NULL DEFAULT 'EMAIL',
  code TEXT,
  codeExpiresAt TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_queue_terminal_status ON queue_entries(terminalId, status, queuePosition);
CREATE INDEX IF NOT EXISTS idx_queue_driver_status ON queue_entries(driverId, status);
CREATE INDEX IF NOT EXISTS idx_dep_terminal_date ON departure_records(terminalId, departureDate);
CREATE INDEX IF NOT EXISTS idx_dep_driver ON departure_records(driverId);
CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(userId, isRead);
CREATE INDEX IF NOT EXISTS idx_audit_admin ON audit_logs(administratorId);
CREATE INDEX IF NOT EXISTS idx_audit_date ON audit_logs(createdAt);
`;

function initDb() {
  db.exec(SCHEMA);
}

function all(sql, ...params) {
  return db.prepare(sql).all(...params);
}

function get(sql, ...params) {
  return db.prepare(sql).get(...params);
}

function run(sql, ...params) {
  return db.prepare(sql).run(...params);
}

function transaction(fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch (_) {
      /* ignore rollback error */
    }
    throw err;
  }
}

const nowIso = () => new Date().toISOString();
const newId = () => randomUUID();

module.exports = { db, initDb, all, get, run, transaction, nowIso, newId, dbPath };
