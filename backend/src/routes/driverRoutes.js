const router = require("express").Router();
const driver = require("../controllers/driverController");
const validate = require("../middleware/validate");
const { authenticate, requireRole } = require("../middleware/auth");
const v = require("../validators");

router.use(authenticate, requireRole("DRIVER"));

router.get("/profile", driver.getProfile);
router.put("/profile", v.updateProfileRules, validate, driver.updateProfile);
router.put("/identity", v.identityRules, validate, driver.updateIdentity);
router.get("/dashboard", driver.dashboard);
router.get("/history", driver.history);
router.get("/queue-ahead", driver.queueAhead);

module.exports = router;
