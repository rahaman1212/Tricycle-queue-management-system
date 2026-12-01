const { run, get, nowIso, newId } = require("../config/db");
const { emitToUser } = require("./socketService");

function createNotification(userId, title, message) {
  const id = newId();
  const createdAt = nowIso();
  run(
    "INSERT INTO notifications (id, userId, title, message, isRead, createdAt) VALUES (?, ?, ?, ?, 0, ?)",
    id,
    userId,
    title,
    message,
    createdAt
  );
  const notification = get("SELECT * FROM notifications WHERE id = ?", id);
  emitToUser(userId, "notification", notification);
  return notification;
}

module.exports = { createNotification };
