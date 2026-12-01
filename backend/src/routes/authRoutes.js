const router = require("express").Router();
const auth = require("../controllers/authController");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimiter");
const v = require("../validators");
const asyncHandler = require("../utils/asyncHandler");

router.post("/register", authLimiter, v.registerRules, validate, asyncHandler(auth.register));
router.post("/login", authLimiter, v.loginRules, validate, asyncHandler(auth.login));
router.post("/verify-mfa", authLimiter, v.verifyMfaRules, validate, asyncHandler(auth.verifyMfa));
router.post("/forgot-password", authLimiter, v.forgotRules, validate, asyncHandler(auth.forgotPassword));
router.post("/reset-password", authLimiter, v.resetRules, validate, asyncHandler(auth.resetPassword));
router.post("/logout", authenticate, auth.logout);
router.get("/me", authenticate, auth.me);

module.exports = router;
