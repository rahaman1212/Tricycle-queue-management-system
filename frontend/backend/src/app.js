const fs = require("fs");
const path = require("path");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const compression = require("compression");
const morgan = require("morgan");

const config = require("./config/env");
const { get, initDb, db, dbPath } = require("./config/db");
const { apiLimiter } = require("./middleware/rateLimiter");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const frontendDist = path.resolve(__dirname, "..", "..", "dist");
const frontendIndex = path.join(frontendDist, "index.html");

const authRoutes = require("./routes/authRoutes");
const driverRoutes = require("./routes/driverRoutes");
const queueRoutes = require("./routes/queueRoutes");
const departureRoutes = require("./routes/departureRoutes");
const accountRoutes = require("./routes/accountRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const messageRoutes = require("./routes/messageRoutes");
const terminalRoutes = require("./routes/terminalRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();

initDb();

app.set("trust proxy", 1);
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: true, credentials: true }));
app.use(compression());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(config.isProd ? "combined" : "dev"));

app.get("/api/health", (req, res) =>
  res.json({
    status: "ok",
    time: new Date().toISOString(),
    storage: process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID ? "vercel-blob" : process.env.DATABASE_FILE ? "custom-file" : "local-file",
    users: get("SELECT COUNT(*) AS c FROM users").c,
    debug: {
      dbPath,
      dbMode: fs.existsSync(dbPath) ? (fs.statSync(dbPath).mode & 0o777).toString(8) : "missing",
      queryOnly: db.prepare("PRAGMA query_only").all(),
      journalMode: db.prepare("PRAGMA journal_mode").all(),
      tmpWrite: (() => {
        try {
          fs.writeFileSync("/tmp/.yy-probe", "ok");
          return "ok";
        } catch (e) {
          return e.message;
        }
      })(),
    },
  })
);

app.use("/api", apiLimiter);

app.get("/api/realtime/version", (req, res) => {
  const version = [
    get("SELECT MAX(updatedAt) AS v FROM queue_entries")?.v,
    get("SELECT MAX(createdAt) AS v FROM notifications")?.v,
    get("SELECT MAX(createdAt) AS v FROM messages")?.v,
    get("SELECT MAX(createdAt) AS v FROM departure_records")?.v,
  ].join("|");
  res.json({ version });
});

app.use("/api/auth", authRoutes);
app.use("/api/drivers", driverRoutes);
app.use("/api/queue", queueRoutes);
app.use("/api/departures", departureRoutes);
app.use("/api/account", accountRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/terminals", terminalRoutes);
app.use("/api/admin", adminRoutes);

if (fs.existsSync(frontendIndex)) {
  app.use(express.static(frontendDist));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/") || req.path === "/api" || req.path.startsWith("/socket.io/")) return next();
    res.sendFile(frontendIndex);
  });
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
