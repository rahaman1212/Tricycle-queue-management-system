const { get } = require("../config/db");

function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phoneNumber: user.phoneNumber,
    role: user.role,
    isActive: !!user.isActive,
    createdAt: user.createdAt,
  };
}

function driverPayload(user) {
  const driver = get("SELECT * FROM drivers WHERE userId = ?", user.id);
  if (!driver) {
    return { user: publicUser(user), driver: null, terminal: null };
  }
  const terminal = driver.terminalId ? get("SELECT * FROM terminals WHERE id = ?", driver.terminalId) : null;
  return {
    user: publicUser(user),
    driver: {
      id: driver.id,
      driverIdNumber: driver.driverIdNumber,
      vehicleNumber: driver.vehicleNumber,
      vehicleRegistrationNumber: driver.vehicleRegistrationNumber,
      vehicleColour: driver.vehicleColour,
      vehicleType: driver.vehicleType,
      identityVerified: !!driver.identityVerified,
      terminalId: driver.terminalId,
      createdAt: driver.createdAt,
    },
    terminal: terminal
      ? { id: terminal.id, stationName: terminal.stationName, stationLocation: terminal.stationLocation }
      : null,
  };
}

function adminPayload(user) {
  const admin = get("SELECT * FROM administrators WHERE userId = ?", user.id);
  if (!admin) {
    return { user: publicUser(user), administrator: null, terminal: null, permissions: [] };
  }
  const terminal = get("SELECT * FROM terminals WHERE id = ?", admin.terminalId);
  let permissions = [];
  try {
    permissions = JSON.parse(admin.permissions || "[]");
  } catch (_) {
    permissions = [];
  }
  return {
    user: publicUser(user),
    administrator: { id: admin.id, terminalId: admin.terminalId },
    terminal: terminal
      ? { id: terminal.id, stationName: terminal.stationName, stationLocation: terminal.stationLocation }
      : null,
    permissions,
  };
}

function authPayload(user) {
  if (user.role === "DRIVER") return driverPayload(user);
  return adminPayload(user);
}

module.exports = { publicUser, driverPayload, adminPayload, authPayload };
