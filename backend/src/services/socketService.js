let io = null;

function initSocket(server) {
  io = server;
}

function emitToUser(userId, event, payload) {
  if (io) io.to(`user:${userId}`).emit(event, payload);
}

function emitToTerminal(terminalId, event, payload) {
  if (io) io.to(`terminal:${terminalId}`).emit(event, payload);
}

function emitQueueUpdate(terminalId) {
  if (io) {
    io.emit("queue:update", { terminalId, at: new Date().toISOString() });
  }
}

module.exports = { initSocket, emitToUser, emitToTerminal, emitQueueUpdate };
