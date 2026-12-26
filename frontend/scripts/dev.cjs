const { spawn } = require("node:child_process");
const http = require("node:http");
const path = require("node:path");

const frontendDir = path.resolve(__dirname, "..");
const backendDir = path.resolve(frontendDir, "backend");
const viteBin = path.join(frontendDir, "node_modules", "vite", "bin", "vite.js");
const target = process.env.API_PROXY_TARGET || process.env.VITE_API_PROXY_TARGET || "http://localhost:5000";
const backendPort = new URL(target).port || "5000";

const children = [];
let shuttingDown = false;

function healthCheck() {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${backendPort}/api/health`, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
    req.on("error", () => resolve(false));
  });
}

async function waitForBackend(timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await healthCheck()) return true;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  return false;
}

function startChild(command, args, options, label) {
  const child = spawn(command, args, { stdio: "inherit", ...options });
  children.push(child);
  child.on("exit", (code, signal) => {
    if (!shuttingDown) {
      console.error(`[${label}] exited (code ${code}, signal ${signal}).`);
      shutdown(code || 1);
    }
  });
  return child;
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed && child.exitCode === null) child.kill("SIGTERM");
  }
  setTimeout(() => {
    for (const child of children) {
      if (!child.killed && child.exitCode === null) child.kill("SIGKILL");
    }
    process.exit(code);
  }, 1500).unref();
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

(async () => {
  const args = process.argv.slice(2);
  const isPreview = args[0] === "--preview";
  const viteArgs = [isPreview ? "preview" : "dev", ...args.filter((a) => a !== "--preview")];

  if (await healthCheck()) {
    console.log(`[backend] already running on port ${backendPort}`);
  } else {
    console.log(`[backend] starting on port ${backendPort}...`);
    startChild(
      process.execPath,
      ["scripts/dev.cjs"],
      { cwd: backendDir, env: { ...process.env, PORT: backendPort } },
      "backend"
    );
    if (!(await waitForBackend())) {
      console.error(`[backend] failed to become healthy on port ${backendPort}. Check the backend output above.`);
      shutdown(1);
      return;
    }
  }

  startChild(
    process.execPath,
    [viteBin, ...viteArgs],
    { cwd: frontendDir, env: { ...process.env, API_PROXY_TARGET: target } },
    "frontend"
  );
})();
