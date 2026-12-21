const { all } = require("../config/db");
const { departQueue } = require("../services/queueService");

function depart(req, res) {
  const record = departQueue(req.driver.id, req.body.destination);
  return res.status(201).json({ message: "Departure recorded successfully.", departure: record });
}

function history(req, res) {
  const departures = all(
    `SELECT dr.*, t.stationName, t.stationLocation, qe.queueNumber, qe.dateQueued, qe.timeQueued,
            d.vehicleNumber, d.vehicleRegistrationNumber, u.fullName AS driverName, d.driverIdNumber
     FROM departure_records dr
     JOIN terminals t ON t.id = dr.terminalId
     JOIN queue_entries qe ON qe.id = dr.queueEntryId
     JOIN drivers d ON d.id = dr.driverId
     JOIN users u ON u.id = d.userId
     WHERE dr.driverId = ? ORDER BY dr.departureDate DESC LIMIT 100`,
    req.driver.id
  );
  return res.json({ departures });
}

module.exports = { depart, history };
