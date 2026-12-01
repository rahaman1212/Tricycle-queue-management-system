const router = require("express").Router();
const terminals = require("../controllers/queueController");

router.get("/summary", terminals.terminalSummary);
router.get("/:terminalId/queue", terminals.publicTerminalQueue);

module.exports = router;
