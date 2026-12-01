const http = require("http");
const { Server } = require("socket.io");
const app = require("./app");
const config = require("./config/env");
const { initDb, get } = require("./config/db");
const { initSocket } = require("./services/socketService");
const { verifyToken } = require("./utils/tokens");

initDb();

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

server.listen(config.port, () => {
  console.log(`Yellow-Yellow API running on http://localhost:${config.port}`);
  console.log(`Environment: ${config.nodeEnv}`);
});

module.exports = server;
