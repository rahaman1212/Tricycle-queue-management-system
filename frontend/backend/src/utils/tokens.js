const jwt = require("jsonwebtoken");
const config = require("../config/env");

function signToken(user, purpose = "access", expiresIn = config.jwtExpiresIn) {
  return jwt.sign(
    { sub: user.id, role: user.role, purpose },
    config.jwtSecret,
    { expiresIn }
  );
}

function verifyToken(token, purpose = "access") {
  const payload = jwt.verify(token, config.jwtSecret);
  if (payload.purpose !== purpose) {
    throw new Error("Invalid token purpose");
  }
  return payload;
}

module.exports = { signToken, verifyToken };
