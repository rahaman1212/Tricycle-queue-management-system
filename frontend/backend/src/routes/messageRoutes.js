const router = require("express").Router();
const messages = require("../controllers/messageController");
const validate = require("../middleware/validate");
const v = require("../validators");

router.post("/", v.contactRules, validate, messages.create);

module.exports = router;
