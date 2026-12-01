const router = require("express").Router();
const admin = require("../controllers/adminController");
const auth = require("../controllers/authController");
const messages = require("../controllers/messageController");
const driver = require("../controllers/driverController");
const validate = require("../middleware/validate");
const { authenticate, requireRole, requireAdmin } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimiter");
const v = require("../validators");
const asyncHandler = require("../utils/asyncHandler");

router.post("/login", authLimiter, v.adminLoginRules, validate, asyncHandler(auth.adminLogin));

router.use(authenticate, requireRole("ADMIN", "SUPER_ADMIN"), requireAdmin);

router.get("/profile", admin.profile);
router.get("/dashboard", admin.dashboard);
router.get("/drivers", admin.drivers);
router.get("/drivers/:id", admin.driverDetail);
router.get("/queue", admin.queue);
router.post("/queue/:id/adjust", v.adjustQueueRules, validate, admin.adjustQueue);
router.post("/queue/:id/cancel", admin.cancelQueueEntry);
router.get("/departures", admin.departures);
router.get("/analysis/daily", admin.dailyAnalysis);
router.get("/analysis/weekly", admin.weeklyAnalysis);
router.get("/analysis/monthly", admin.monthlyAnalysis);
router.get("/analysis/range", admin.rangeAnalysis);
router.get("/search", admin.search);
router.get("/export", admin.exportCsv);
router.get("/terminals", admin.listTerminals);
router.get("/audit-logs", admin.auditLogs);

router.get("/messages", messages.adminList);
router.patch("/messages/:id/read", messages.markRead);
router.patch("/messages/:id/unread", messages.markUnread);

router.post("/create-account", v.createAdminRules, validate, asyncHandler(admin.createAdminAccount));

module.exports = router;
