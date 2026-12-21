process.env.DATABASE_FILE = process.env.DATABASE_FILE || "/tmp/yellow-yellow.db";
process.env.NODE_ENV = process.env.NODE_ENV || "production";

require("../backend/prisma/seed");

const app = require("../backend/src/app");

module.exports = (req, res) => app(req, res);
