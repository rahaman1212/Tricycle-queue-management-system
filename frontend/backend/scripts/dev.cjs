const { spawn } = require("node:child_process");
const http = require("node:http");
const path = require("node:path");

const backendDir = path.resolve(__dirname, "..");
const port = process.env.PORT || "5000";

function healthCheck() {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/api/health`, (res) => {
      let body = "";
      res.on("data", (chunk) => (body += chunk));
      res.on("end", () => {
        try {
          resolve(res.statusCode === 200 && JSON.parse(body).status === "ok");
        } catch (_) {
          resolve(false);
        }
      });
    });
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
    req.on("error", () => resolve(false));
  });
}

(async () => {
  if (await healthCheck()) {
    console.log(`[backend] already running on port ${port}; not starting a second copy.`);
    return;
  }

  const child = spawn(process.execPath, ["--watch", "src/server.js"], {
    cwd: backendDir,
    stdio: "inherit",
    env: process.env,
  });

  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    if (!child.killed && child.exitCode === null) child.kill("SIGTERM");
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  child.on("exit", (code, signal) => {
    process.exit(signal ? 0 : code || 0);
  });
})();
