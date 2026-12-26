const bcrypt = require("bcryptjs");
const { get, all, run, transaction, nowIso, newId } = require("../config/db");
const { signToken, verifyToken } = require("../utils/tokens");
const { publicUser, authPayload } = require("../utils/presenters");
const { createNotification } = require("../services/notificationService");
const config = require("../config/env");

function findUserByIdentifier(identifier) {
  return get(
    "SELECT * FROM users WHERE email = ? COLLATE NOCASE OR phoneNumber = ? LIMIT 1",
    identifier,
    identifier
  );
}

function safeNotify(userId, title, message) {
  try {
    createNotification(userId, title, message);
  } catch (err) {
    console.error("[notification] failed:", err.message);
  }
}

async function register(req, res) {
  const { fullName, phoneNumber, email, driverIdNumber, password } = req.body;
  const normalizedPhone = String(phoneNumber).trim();
  const normalizedEmail = String(email).trim().toLowerCase();
  const normalizedDriverId = String(driverIdNumber).trim().toUpperCase();

  const existingUser = get(
    "SELECT id FROM users WHERE email = ? COLLATE NOCASE OR phoneNumber = ?",
    normalizedEmail,
    normalizedPhone
  );
  if (existingUser) {
    return res.status(409).json({ message: "An account with this email or phone number already exists." });
  }
  const existingDriver = get("SELECT id FROM drivers WHERE driverIdNumber = ? COLLATE NOCASE", normalizedDriverId);
  if (existingDriver) {
    return res.status(409).json({ message: "This driver ID number is already registered." });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const now = nowIso();

  const created = transaction(() => {
    const userId = newId();
    run(
      "INSERT INTO users (id, fullName, email, phoneNumber, passwordHash, role, isActive, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, 'DRIVER', 1, ?, ?)",
      userId,
      String(fullName).trim(),
      normalizedEmail,
      normalizedPhone,
      passwordHash,
      now,
      now
    );
    run(
      "INSERT INTO drivers (id, userId, driverIdNumber, identityVerified, createdAt, updatedAt) VALUES (?, ?, ?, 0, ?, ?)",
      newId(),
      userId,
      normalizedDriverId,
      now,
      now
    );
    return get("SELECT * FROM users WHERE id = ?", userId);
  });

  createNotification(
    created.id,
    "Account created successfully",
    "Welcome to Yellow-Yellow. Complete your vehicle identity, then join your terminal queue."
  );

  return res.status(201).json({
    message: "Registration successful. You can now log in.",
    user: publicUser(created),
  });
}

async function login(req, res) {
  const { identifier, password } = req.body;
  const user = findUserByIdentifier(String(identifier).trim());
  if (!user) {
    return res.status(401).json({ message: "No account found with that email or phone number. Check your details or create an account." });
  }
  if (!user.isActive) {
    return res.status(403).json({ message: "Your account is not approved yet. Please contact the terminal administrator." });
  }
  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    return res.status(401).json({ message: "Incorrect password. Please try again." });
  }
  if (user.role !== "DRIVER") {
    return res.status(403).json({ message: "This is a driver login. Administrators must use the administrator login page." });
  }

  const mfa = get("SELECT * FROM mfa_settings WHERE userId = ?", user.id);
  if (mfa && mfa.enabled) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    run(
      "UPDATE mfa_settings SET code = ?, codeExpiresAt = ?, updatedAt = ? WHERE userId = ?",
      code,
      new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      nowIso(),
      user.id
    );
    safeNotify(
      user.id,
      "Your verification code",
      `Your Yellow-Yellow login verification code is ${code}. It expires in 10 minutes.`
    );
    const ticket = signToken(user, "mfa", "10m");
    return res.json({
      mfaRequired: true,
      ticket,
      message: "Multi-factor authentication is enabled. Enter the 6-digit code sent to your account.",
      ...(config.isProd ? {} : { devCode: code }),
    });
  }

  safeNotify(user.id, "New login", "You signed in to your Yellow-Yellow account successfully.");
  const token = signToken(user);
  return res.json({ token, ...authPayload(user) });
}

async function verifyMfa(req, res) {
  const { ticket, code } = req.body;
  let payload;
  try {
    payload = verifyToken(ticket, "mfa");
  } catch (_) {
    return res.status(401).json({ message: "Your verification session expired. Please log in again." });
  }
  const user = get("SELECT * FROM users WHERE id = ?", payload.sub);
  if (!user) return res.status(401).json({ message: "Account not found." });
  const mfa = get("SELECT * FROM mfa_settings WHERE userId = ?", user.id);
  if (!mfa || !mfa.enabled) {
    return res.status(400).json({ message: "MFA is not enabled for this account." });
  }
  if (!mfa.code || mfa.code !== String(code).trim()) {
    return res.status(401).json({ message: "Incorrect verification code." });
  }
  if (mfa.codeExpiresAt && new Date(mfa.codeExpiresAt).getTime() < Date.now()) {
    return res.status(401).json({ message: "Verification code has expired. Please log in again." });
  }
  run("UPDATE mfa_settings SET code = NULL, codeExpiresAt = NULL, updatedAt = ? WHERE userId = ?", nowIso(), user.id);
  safeNotify(user.id, "New login", "Multi-factor authentication succeeded. You are now signed in.");
  const token = signToken(user);
  return res.json({ token, ...authPayload(user) });
}

async function adminLogin(req, res) {
  const { identifier, password } = req.body;
  const id = String(identifier).trim();
  let candidates = [];

  const byEmail = get("SELECT * FROM users WHERE email = ? COLLATE NOCASE AND role IN ('ADMIN','SUPER_ADMIN')", id);
  if (byEmail) {
    candidates = [byEmail];
  } else {
    const terminal = get("SELECT * FROM terminals WHERE stationName = ? COLLATE NOCASE", id);
    if (terminal) {
      candidates = all(
        "SELECT u.* FROM users u JOIN administrators a ON a.userId = u.id WHERE a.terminalId = ? AND u.role = 'ADMIN'",
        terminal.id
      );
    }
  }

  if (candidates.length === 0) {
    return res.status(401).json({ message: "No administrator account found for that email or station name." });
  }
  for (const user of candidates) {
    const matches = await bcrypt.compare(password, user.passwordHash);
    if (matches) {
      if (user.isActive) {
        const token = signToken(user);
        return res.json({ token, ...authPayload(user) });
      }
      return res.status(403).json({ message: "This administrator account is disabled. Contact the super administrator." });
    }
  }
  return res.status(401).json({ message: "Incorrect administrator password. Please try again." });
}

async function forgotPassword(req, res) {
  const { identifier } = req.body;
  const user = findUserByIdentifier(String(identifier).trim());
  if (!user) {
    return res.json({ message: "If an account exists with those details, password reset instructions have been sent." });
  }
  const resetToken = signToken(user, "reset", "15m");
  createNotification(user.id, "Password reset requested", "A password reset was requested for your account. If this was not you, contact support.");
  return res.json({
    message: "Password reset instructions have been sent to your account.",
    ...(config.isProd ? {} : { devResetToken: resetToken }),
  });
}

async function resetPassword(req, res) {
  const { token, password } = req.body;
  let payload;
  try {
    payload = verifyToken(token, "reset");
  } catch (_) {
    return res.status(400).json({ message: "Reset link is invalid or has expired." });
  }
  const user = get("SELECT * FROM users WHERE id = ?", payload.sub);
  if (!user) return res.status(404).json({ message: "Account not found." });
  const passwordHash = await bcrypt.hash(password, 10);
  run("UPDATE users SET passwordHash = ?, updatedAt = ? WHERE id = ?", passwordHash, nowIso(), user.id);
  createNotification(user.id, "Password changed", "Your password was reset successfully.");
  return res.json({ message: "Password reset successful. You can now log in." });
}

function logout(req, res) {
  res.json({ message: "Logged out successfully." });
}

function me(req, res) {
  return res.json(authPayload(req.user));
}

module.exports = { register, login, verifyMfa, adminLogin, forgotPassword, resetPassword, logout, me };
