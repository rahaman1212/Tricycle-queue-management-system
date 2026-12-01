const { body } = require("express-validator");

const phone = (field = "phoneNumber") =>
  body(field)
    .trim()
    .notEmpty()
    .withMessage("Phone number is required")
    .matches(/^[+]?[\d\s()-]{9,16}$/)
    .withMessage("Enter a valid phone number");

const passwordRules = (field = "password") =>
  body(field)
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters")
    .matches(/[A-Za-z]/)
    .withMessage("Password must contain a letter")
    .matches(/\d/)
    .withMessage("Password must contain a number");

const registerRules = [
  body("fullName").trim().notEmpty().withMessage("Full name is required").isLength({ min: 3 }).withMessage("Enter your full name"),
  phone("phoneNumber"),
  body("email").trim().notEmpty().withMessage("Email is required").isEmail().withMessage("Enter a valid email address"),
  body("driverIdNumber").trim().notEmpty().withMessage("Driver ID number is required"),
  passwordRules("password"),
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) throw new Error("Passwords do not match");
    return true;
  }),
];

const loginRules = [
  body("identifier").trim().notEmpty().withMessage("Email or phone number is required"),
  body("password").notEmpty().withMessage("Password is required"),
];

const adminLoginRules = [
  body("identifier").trim().notEmpty().withMessage("Station name or email is required"),
  body("password").notEmpty().withMessage("Password is required"),
];

const forgotRules = [body("identifier").trim().notEmpty().withMessage("Enter your email or phone number")];

const resetRules = [
  body("token").notEmpty().withMessage("Reset token is required"),
  passwordRules("password"),
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) throw new Error("Passwords do not match");
    return true;
  }),
];

const verifyMfaRules = [
  body("ticket").notEmpty().withMessage("Verification session is required"),
  body("code").trim().isLength({ min: 6, max: 6 }).withMessage("Enter the 6-digit code"),
];

const identityRules = [
  body("vehicleNumber").trim().notEmpty().withMessage("Yellow-Yellow vehicle number is required"),
  body("vehicleRegistrationNumber").trim().notEmpty().withMessage("Vehicle registration number is required"),
  body("vehicleColour").trim().notEmpty().withMessage("Vehicle colour is required"),
  body("vehicleType").trim().notEmpty().withMessage("Vehicle type is required"),
  body("terminalId").trim().notEmpty().withMessage("Terminal is required"),
];

const updateProfileRules = [
  body("fullName").trim().notEmpty().withMessage("Full name is required"),
  phone("phoneNumber"),
  body("email").trim().notEmpty().withMessage("Email is required").isEmail().withMessage("Enter a valid email address"),
];

const passwordChangeRules = [
  body("currentPassword").notEmpty().withMessage("Current password is required"),
  passwordRules("newPassword"),
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.newPassword) throw new Error("Passwords do not match");
    return true;
  }),
];

const mfaRules = [body("enabled").isBoolean().withMessage("MFA state is required")];

const contactRules = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("phoneNumber").trim().notEmpty().withMessage("Phone number is required"),
  body("message").trim().isLength({ min: 5 }).withMessage("Please write a message"),
  body("email").optional({ values: "falsy" }).isEmail().withMessage("Enter a valid email address"),
];

const createAdminRules = [
  body("fullName").trim().notEmpty().withMessage("Administrator name is required"),
  body("stationName").trim().notEmpty().withMessage("Station name is required"),
  phone("phoneNumber"),
  body("email").trim().notEmpty().withMessage("Email is required").isEmail().withMessage("Enter a valid email address"),
  passwordRules("password"),
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) throw new Error("Passwords do not match");
    return true;
  }),
];

const adjustQueueRules = [
  body("newPosition").isInt({ min: 1 }).withMessage("Enter a valid new position"),
  body("reason").trim().notEmpty().withMessage("A reason is required for queue adjustments"),
];

module.exports = {
  phone,
  registerRules,
  loginRules,
  adminLoginRules,
  forgotRules,
  resetRules,
  verifyMfaRules,
  identityRules,
  updateProfileRules,
  passwordChangeRules,
  mfaRules,
  contactRules,
  createAdminRules,
  adjustQueueRules,
};
