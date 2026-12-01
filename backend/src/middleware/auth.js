const { get } = require("../config/db");
const { verifyToken } = require("../utils/tokens");

function loadAuthUser(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;
  const token = header.slice(7);
  let payload;
  try {
    payload = verifyToken(token, "access");
  } catch (_) {
    return null;
  }
  const user = get("SELECT * FROM users WHERE id = ?", payload.sub);
  if (!user || !user.isActive) return null;
  return user;
}

function authenticate(req, res, next) {
  const user = loadAuthUser(req);
  if (!user) {
    return res.status(401).json({ message: "Authentication required. Please log in." });
  }
  req.user = user;
  if (user.role === "DRIVER") {
    req.driver = get("SELECT * FROM drivers WHERE userId = ?", user.id) || null;
  }
  if (user.role === "ADMIN" || user.role === "SUPER_ADMIN") {
    req.admin = get("SELECT * FROM administrators WHERE userId = ?", user.id) || null;
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "You do not have permission to perform this action." });
    }
    next();
  };
}

function requireDriver(req, res, next) {
  if (!req.driver) {
    return res.status(403).json({ message: "A completed driver profile is required." });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.admin) {
    return res.status(403).json({ message: "Administrator access required." });
  }
  next();
}

function isSuperAdmin(req) {
  return req.user && req.user.role === "SUPER_ADMIN";
}

module.exports = { authenticate, requireRole, requireDriver, requireAdmin, isSuperAdmin, loadAuthUser };
