const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "yellow-yellow-test-"));
process.env.DATABASE_FILE = path.join(tempDir, "test.db");
process.env.JWT_SECRET = "test-secret";
process.env.NODE_ENV = "test";

require("../prisma/seed");

const app = require("../src/app");
const { db } = require("../src/config/db");

const server = http.createServer(app);
let baseUrl;

before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  db.close();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

async function request(endpoint, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (_) {
    data = text;
  }
  return { status: response.status, data, headers: response.headers };
}

async function post(endpoint, body, token) {
  return request(endpoint, { method: "POST", body, token });
}

test("demo driver credentials log in", async () => {
  const response = await post("/api/auth/login", {
    identifier: "kwame@example.com",
    password: "Driver@123",
  });

  assert.equal(response.status, 200, JSON.stringify(response.data));
  assert.ok(response.data.token);
  assert.equal(response.data.user.role, "DRIVER");
});

test("demo administrator credentials log in by email and station name", async () => {
  const byEmail = await post("/api/admin/login", {
    identifier: "superadmin@yellowyellow.com",
    password: "Admin@123",
  });
  const byStation = await post("/api/admin/login", {
    identifier: "Kejetia Central Terminal",
    password: "Admin@123",
  });

  assert.equal(byEmail.status, 200, JSON.stringify(byEmail.data));
  assert.equal(byEmail.data.user.role, "SUPER_ADMIN");
  assert.equal(byStation.status, 200, JSON.stringify(byStation.data));
  assert.equal(byStation.data.user.role, "ADMIN");
});

test("a newly registered driver can log in and use protected routes", async () => {
  const unique = Date.now();
  const registration = await post("/api/auth/register", {
    fullName: "Test Driver",
    phoneNumber: `0550${String(unique).slice(-6)}`,
    email: `test.driver.${unique}@example.com`,
    driverIdNumber: `YY-T${unique}`,
    password: "Driver@123",
    confirmPassword: "Driver@123",
  });

  assert.equal(registration.status, 201, JSON.stringify(registration.data));

  const login = await post("/api/auth/login", {
    identifier: `test.driver.${unique}@example.com`,
    password: "Driver@123",
  });

  assert.equal(login.status, 200, JSON.stringify(login.data));
  assert.ok(login.data.token);

  const me = await request("/api/auth/me", { token: login.data.token });
  assert.equal(me.status, 200, JSON.stringify(me.data));
  assert.equal(me.data.user.email, `test.driver.${unique}@example.com`);
});

test("unknown API routes return JSON instead of the single-page app", async () => {
  const response = await request("/api/does-not-exist");

  assert.equal(response.status, 404);
  assert.deepEqual(response.data, { message: "Resource not found" });
});

test("built frontend is served by the backend", async (context) => {
  const frontendIndex = path.resolve(__dirname, "..", "..", "frontend", "dist", "index.html");
  if (!fs.existsSync(frontendIndex)) {
    context.skip("frontend/dist/index.html has not been built");
    return;
  }

  const response = await request("/login");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /text\/html/);
  assert.match(response.data, /<div id="root"><\/div>/);
});
