const config = require("../config/env");

function notFound(req, res) {
  res.status(404).json({ message: "Resource not found" });
}

function errorHandler(err, req, res, next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message || "Something went wrong";

  if (message.includes("UNIQUE constraint failed")) {
    status = 409;
    if (message.includes("users.email")) message = "An account with this email already exists.";
    else if (message.includes("users.phoneNumber")) message = "An account with this phone number already exists.";
    else if (message.includes("drivers.driverIdNumber")) message = "This driver ID number is already registered.";
    else if (message.includes("drivers.vehicleRegistrationNumber")) message = "This vehicle registration number is already registered.";
    else if (message.includes("terminals.stationName")) message = "A terminal with this station name already exists.";
    else if (message.includes("queue_entries.terminalId")) message = "Queue number conflict, please try again.";
    else message = "A record with these details already exists.";
  }

  if (status >= 500) {
    console.error("[error]", err);
  }

  res.status(status).json({
    message,
    ...(config.isProd ? {} : { stack: err.stack }),
  });
}

module.exports = { notFound, errorHandler };
