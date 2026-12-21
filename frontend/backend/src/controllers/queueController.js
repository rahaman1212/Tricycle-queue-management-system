const { all, get } = require("../config/db");
const { joinQueue, getActiveEntry, listWaiting, listQueueHistory, getQueueAhead, cancelQueue } = require("../services/queueService");

function join(req, res) {
  const entry = joinQueue(req.driver.id, req.body.terminalId);
  return res.status(201).json({ message: "You have joined the queue successfully.", entry });
}

function current(req, res) {
  const entry = getActiveEntry(req.driver.id);
  return res.json({ entry: entry || null });
}

function position(req, res) {
  const entry = getActiveEntry(req.driver.id);
  if (!entry) return res.json({ entry: null, ahead: [] });
  const ahead = getQueueAhead(entry.terminalId, entry.queuePosition);
  return res.json({ entry, ahead });
}

function terminalQueue(req, res) {
  const terminal = get("SELECT * FROM terminals WHERE id = ?", req.params.terminalId);
  if (!terminal) return res.status(404).json({ message: "Terminal not found." });
  return res.json({ terminal, queue: listWaiting(req.params.terminalId) });
}

function history(req, res) {
  return res.json({ entries: listQueueHistory(req.driver.id, 100) });
}

function cancel(req, res) {
  const entry = cancelQueue(req.driver.id, req.body.reason);
  return res.json({ message: "Queue entry cancelled.", entry });
}

function publicTerminalQueue(req, res) {
  const terminal = get("SELECT * FROM terminals WHERE id = ? AND isActive = 1", req.params.terminalId);
  if (!terminal) return res.status(404).json({ message: "Terminal not found." });
  const queue = listWaiting(req.params.terminalId).map((q) => ({
    queuePosition: q.queuePosition,
    queueNumber: q.queueNumber,
    vehicleNumber: q.vehicleNumber,
    vehicleColour: q.vehicleColour,
    waitingMinutes: q.waitingMinutes,
    status: q.status,
  }));
  return res.json({ terminal, queue, count: queue.length });
}

function terminalSummary(req, res) {
  const terminals = all("SELECT id, stationName, stationLocation FROM terminals WHERE isActive = 1 ORDER BY stationName ASC");
  const summary = terminals.map((t) => {
    const waiting = get("SELECT COUNT(*) AS c FROM queue_entries WHERE terminalId = ? AND status = 'WAITING'", t.id).c;
    const departedToday = get(
      "SELECT COUNT(*) AS c FROM departure_records WHERE terminalId = ? AND substr(departureDate,1,10) = ?",
      t.id,
      new Date().toISOString().slice(0, 10)
    ).c;
    return { ...t, waiting, departedToday };
  });
  return res.json({ terminals: summary });
}

module.exports = { join, current, position, terminalQueue, history, cancel, publicTerminalQueue, terminalSummary };
