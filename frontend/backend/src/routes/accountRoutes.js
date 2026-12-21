const router = require("express").Router();
const account = require("../controllers/accountController");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const v = require("../validators");
const asyncHandler = require("../utils/asyncHandler");

router.use(authenticate);

router.get("/settings", account.getSettings);
router.put("/password", v.passwordChangeRules, validate, asyncHandler(account.changePassword));
router.put("/mfa", v.mfaRules, validate, asyncHandler(account.updateMfa));

module.exports = router;
