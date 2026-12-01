const bcrypt = require("bcryptjs");
const { get, run, nowIso, newId } = require("../config/db");
const { authPayload } = require("../utils/presenters");

function getSettings(req, res) {
  const mfa = get("SELECT enabled, method, createdAt, updatedAt FROM mfa_settings WHERE userId = ?", req.user.id);
  return res.json({
    ...authPayload(req.user),
    mfa: mfa ? { enabled: !!mfa.enabled, method: mfa.method, updatedAt: mfa.updatedAt } : { enabled: false, method: "EMAIL" },
  });
}

async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const matches = await bcrypt.compare(currentPassword, req.user.passwordHash);
  if (!matches) return res.status(400).json({ message: "Current password is incorrect." });
  if (currentPassword === newPassword) {
    return res.status(400).json({ message: "New password must be different from the current password." });
  }
  const passwordHash = await bcrypt.hash(newPassword, 10);
  run("UPDATE users SET passwordHash = ?, updatedAt = ? WHERE id = ?", passwordHash, nowIso(), req.user.id);
  return res.json({ message: "Password updated successfully." });
}

async function updateMfa(req, res) {
  const { enabled, password } = req.body;
  const matches = await bcrypt.compare(String(password || ""), req.user.passwordHash);
  if (!matches) return res.status(400).json({ message: "Password is required to change MFA settings." });

  const existing = get("SELECT * FROM mfa_settings WHERE userId = ?", req.user.id);
  if (existing) {
    run("UPDATE mfa_settings SET enabled = ?, updatedAt = ? WHERE userId = ?", enabled ? 1 : 0, nowIso(), req.user.id);
  } else {
    const now = nowIso();
    run(
      "INSERT INTO mfa_settings (id, userId, enabled, method, createdAt, updatedAt) VALUES (?, ?, ?, 'EMAIL', ?, ?)",
      newId(),
      req.user.id,
      enabled ? 1 : 0,
      now,
      now
    );
  }
  return res.json({
    message: enabled ? "Multi-factor authentication enabled." : "Multi-factor authentication disabled.",
    mfa: { enabled: !!enabled, method: "EMAIL" },
  });
}

module.exports = { getSettings, changePassword, updateMfa };
