const router = require("express").Router();
const departure = require("../controllers/departureController");
const { authenticate, requireRole } = require("../middleware/auth");

router.use(authenticate, requireRole("DRIVER"));

router.post("/", departure.depart);
router.get("/history", departure.history);

module.exports = router;
