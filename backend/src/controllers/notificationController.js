const { all, get, run, nowIso } = require("../config/db");

function list(req, res) {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const notifications = all(
    "SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC LIMIT ?",
    req.user.id,
    limit
  ).map((n) => ({ ...n, isRead: !!n.isRead }));
  const unread = get("SELECT COUNT(*) AS c FROM notifications WHERE userId = ? AND isRead = 0", req.user.id).c;
  return res.json({ notifications, unread });
}

function markRead(req, res) {
  const notification = get("SELECT * FROM notifications WHERE id = ? AND userId = ?", req.params.id, req.user.id);
  if (!notification) return res.status(404).json({ message: "Notification not found." });
  run("UPDATE notifications SET isRead = 1 WHERE id = ?", req.params.id);
  return res.json({ message: "Notification marked as read.", id: req.params.id });
}

function markAllRead(req, res) {
  run("UPDATE notifications SET isRead = 1 WHERE userId = ? AND isRead = 0", req.user.id);
  return res.json({ message: "All notifications marked as read." });
}

function remove(req, res) {
  const notification = get("SELECT * FROM notifications WHERE id = ? AND userId = ?", req.params.id, req.user.id);
  if (!notification) return res.status(404).json({ message: "Notification not found." });
  run("DELETE FROM notifications WHERE id = ?", req.params.id);
  return res.json({ message: "Notification removed." });
}

module.exports = { list, markRead, markAllRead, remove };
