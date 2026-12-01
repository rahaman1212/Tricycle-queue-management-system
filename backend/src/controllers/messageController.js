const { all, get, run, nowIso, newId } = require("../config/db");
const { isSuperAdmin } = require("../middleware/auth");

function scopeTerminalId(req) {
  return isSuperAdmin(req) ? null : req.admin.terminalId;
}

function create(req, res) {
  const { name, email, phoneNumber, message } = req.body;
  const id = newId();
  run(
    "INSERT INTO messages (id, name, email, phoneNumber, message, status, createdAt) VALUES (?, ?, ?, ?, ?, 'UNREAD', ?)",
    id,
    String(name).trim(),
    email ? String(email).trim().toLowerCase() : null,
    String(phoneNumber).trim(),
    String(message).trim(),
    nowIso()
  );
  return res.status(201).json({ message: "Thank you. Your message has been received." });
}

function adminList(req, res) {
  const search = (req.query.search || "").trim().toLowerCase();
  const status = req.query.status;
  let messages = all("SELECT * FROM messages ORDER BY createdAt DESC");
  if (status && status !== "ALL") messages = messages.filter((m) => m.status === status);
  if (search) {
    messages = messages.filter(
      (m) =>
        m.name.toLowerCase().includes(search) ||
        (m.email || "").toLowerCase().includes(search) ||
        m.phoneNumber.includes(search) ||
        m.message.toLowerCase().includes(search)
    );
  }
  const unread = get("SELECT COUNT(*) AS c FROM messages WHERE status = 'UNREAD'").c;
  return res.json({ messages, unread, total: messages.length });
}

function markRead(req, res) {
  const message = get("SELECT * FROM messages WHERE id = ?", req.params.id);
  if (!message) return res.status(404).json({ message: "Message not found." });
  run("UPDATE messages SET status = 'READ' WHERE id = ?", req.params.id);
  return res.json({ message: "Message marked as read." });
}

function markUnread(req, res) {
  const message = get("SELECT * FROM messages WHERE id = ?", req.params.id);
  if (!message) return res.status(404).json({ message: "Message not found." });
  run("UPDATE messages SET status = 'UNREAD' WHERE id = ?", req.params.id);
  return res.json({ message: "Message marked as unread." });
}

module.exports = { create, adminList, markRead, markUnread, scopeTerminalId };
