const http = require("http");
const { Server } = require("socket.io");
const app = require("./app");
const config = require("./config/env");
const { get, db } = require("./config/db");
const { seed } = require("../prisma/seed");
const { initSocket } = require("./services/socketService");
const { verifyToken } = require("./utils/tokens");

seed();

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: true, credentials: true },
});

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) return next();
    const payload = verifyToken(token, "access");
    const user = get("SELECT * FROM users WHERE id = ?", payload.sub);
    if (user) {
      socket.user = user;
      socket.driver = get("SELECT * FROM drivers WHERE userId = ?", user.id) || null;
    }
    next();
  } catch (_) {
    next();
  }
});

io.on("connection", (socket) => {
  if (socket.user) {
    socket.join(`user:${socket.user.id}`);
    if (socket.driver?.terminalId) socket.join(`terminal:${socket.driver.terminalId}`);
    socket.emit("connected", { userId: socket.user.id });
  }
  socket.on("disconnect", () => {});
});

initSocket(io);

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${config.port} is already in use. Stop the process using it or set PORT in frontend/backend/.env.`);
    process.exit(1);
  }
  throw err;
});

let closing = false;
function shutdown(signal) {
  if (closing) return;
  closing = true;
  console.log(`\nShutting down (${signal})...`);
  io.close(() => {
    try {
      db.close();
    } catch (_) {
      /* ignore close error */
    }
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 3000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

server.listen(config.port, () => {
  console.log(`Yellow-Yellow API running on http://localhost:${config.port}`);
  console.log(`Environment: ${config.nodeEnv}`);
});

module.exports = server;
