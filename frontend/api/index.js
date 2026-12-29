const fs = require("fs");
const path = require("path");

process.env.DATABASE_FILE = process.env.DATABASE_FILE || "/tmp/yellow-yellow.db";
process.env.NODE_ENV = process.env.NODE_ENV || "production";

const dbPath = process.env.DATABASE_FILE;
const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
const blobEnabled = Boolean(blobToken || process.env.BLOB_STORE_ID);
const BLOB_PATH = "yellow-yellow.db";

function blobOptions(options) {
  return blobToken ? { ...options, token: blobToken } : options;
}

let app = null;
let loaded = false;
let chain = Promise.resolve();

async function loadBlob() {
  const { get } = require("@vercel/blob");
  const blob = await get(BLOB_PATH, blobOptions({ access: "private", useCache: false }));
  if (!blob || !blob.stream) return;
  const buffer = Buffer.from(await new Response(blob.stream).arrayBuffer());
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  fs.writeFileSync(dbPath, buffer);
  console.log("[blob] loaded", buffer.length, "bytes to", dbPath);
}

async function saveBlob() {
  const { put } = require("@vercel/blob");
  const { db } = require("../backend/src/config/db");
  try {
    db.exec("PRAGMA wal_checkpoint(TRUNCATE);");
  } catch (_) {
    /* checkpoint is best-effort */
  }
  const contents = fs.readFileSync(dbPath);
  const result = await put(BLOB_PATH, contents, blobOptions({
    access: "private",
    allowOverwrite: true,
    contentType: "application/octet-stream",
    cacheControlMaxAge: 60,
  }));
  console.log("[blob] saved", contents.length, "bytes", result && result.url);
}

function getApp() {
  if (!app) app = require("../backend/src/app");
  return app;
}

module.exports = (req, res) => {
  chain = chain.catch(() => {}).then(async () => {
    if (blobEnabled && !loaded) {
      try {
        await loadBlob();
      } catch (err) {
        console.error("[blob] load failed:", err.message);
      }
      loaded = true;
    }
    require("../backend/prisma/seed").seed({ silent: true });
    console.log("[seed] users", require("../backend/src/config/db").get("SELECT COUNT(*) AS c FROM users").c, "dbPath", require("../backend/src/config/db").dbPath);
    await new Promise((resolve, reject) => {
      res.once("finish", resolve);
      res.once("close", resolve);
      try {
        getApp()(req, res);
      } catch (err) {
        resolve();
        reject(err);
      }
    });
    if (blobEnabled) {
      try {
        await saveBlob();
      } catch (err) {
        console.error("[blob] save failed:", err.message);
      }
    }
  });
  return chain;
};
