const router = require("express").Router();
const queue = require("../controllers/queueController");
const { authenticate, requireRole } = require("../middleware/auth");

router.get("/terminal/summary", queue.terminalSummary);
router.get("/terminal/:terminalId/public", queue.publicTerminalQueue);

router.use(authenticate, requireRole("DRIVER"));

router.post("/join", queue.join);
router.get("/current", queue.current);
router.get("/position", queue.position);
router.get("/terminal/:terminalId", queue.terminalQueue);
router.get("/history", queue.history);
router.post("/cancel", queue.cancel);

module.exports = router;
