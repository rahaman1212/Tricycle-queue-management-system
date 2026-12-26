# Yellow-Yellow Digital Transport Terminal Queue Management System

A complete full-stack platform that replaces paper queue lists at Yellow-Yellow tricycle terminals with a real-time digital queue. Drivers join a terminal queue, track their live position, and record departures. Administrators manage queues, drivers, departures, analytics, messages, staff accounts, and audit logs for one terminal or across every terminal.

Built with **React + Vite + Tailwind CSS** on the frontend and **Node.js + Express + SQLite + Socket.IO** on the backend.

---

## Table of contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Project structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Quick start](#quick-start)
- [Demo accounts](#demo-accounts)
- [Environment variables](#environment-variables)
- [Available scripts](#available-scripts)
- [How the queue works](#how-the-queue-works)
- [API overview](#api-overview)
- [Resetting the demo database](#resetting-the-demo-database)
- [Troubleshooting](#troubleshooting)
- [Documentation](#documentation)
- [Security notes](#security-notes)

---

## Features

### Public website

- Marketing homepage with hero, platform explanation, how-it-works, terminals, contact form, and calls to action.
- Terminal cards with **live public queue counts** and a read-only queue preview.
- Driver self-registration with server-side validation.
- Driver login with optional email-code MFA.
- Administrator login by email **or station name**.
- Forgot password / reset password flow.
- Privacy & terms page and a friendly 404 page.

### Driver portal

- Personal dashboard with live queue position, drivers ahead, statistics, and identity status.
- One-time vehicle identity confirmation (vehicle number, registration, colour, type, terminal).
- Join and leave a terminal queue; automatic position recalculation.
- Live queued-driver list for the active terminal via Socket.IO.
- Record departure with optional destination; generates a permanent departure record.
- Complete departure history and notification centre.
- Account settings: edit profile, change password, toggle MFA, view identity summary.

### Administrator portal

- Role-aware dashboard (terminal administrator vs. super administrator who sees all terminals).
- Statistic cards, live queue snapshot, and recent departures.
- Driver directory with search, status/terminal filters, sorting, pagination, CSV export, and a detail drawer with history.
- Queue management with live data, terminal filter, manual position adjustment, removal, CSV export, and audit trail.
- Departure records with search, single-day and date-range filters, pagination, and CSV export.
- Analytics (daily, weekly, monthly, custom range) rendered with Recharts: trends, terminal share, terminal performance, peak hour, busiest day, and daily breakdown.
- Contact messages inbox with read/unread state.
- Administrator account creation, including creating a new terminal (super admin).
- Immutable audit log of administrator actions.

### Platform

- JWT authentication with role-based access control.
- Bcrypt password hashing.
- Helmet security headers, CORS, compression, request logging.
- Rate limiting for authentication and general API traffic.
- Zod-free validation using `express-validator`.
- Real-time updates over Socket.IO with authenticated handshakes.
- Fully responsive layouts and a consistent design system.
- Seed script with three terminals, demo administrators, demo drivers, a live queue, two weeks of departure history, and notifications.

---

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 6, React Router 6, Tailwind CSS 3, Axios, Recharts, Lucide icons, react-hot-toast, socket.io-client |
| Backend | Node.js, Express 4, Socket.IO 4, JSON Web Tokens, bcryptjs, express-validator, helmet, cors, compression, morgan, express-rate-limit |
| Database | SQLite through the Node.js built-in `node:sqlite` driver (synchronous, WAL mode, foreign keys enabled) |
| Tooling | npm, Vite proxy, ESLint-free minimal configuration |

> **Why SQLite instead of Prisma/PostgreSQL?** The original design targeted Prisma + PostgreSQL, but Prisma's engine binaries could not be downloaded in this environment. The data layer uses Node's built-in SQLite driver so the product runs with zero external database services and no Prisma packages to install. `frontend/backend/prisma/schema.prisma` is kept as a **reference mirror** of the physical schema; it is **not** used at runtime.

---

## Project structure

```
Tricycle-queue-management-system/
├─ frontend/
│  ├─ api/
│  │  └─ index.js               # Vercel serverless entrypoint for the Express API
│  ├─ backend/
│  │  ├─ prisma/
│  │  │  ├─ schema.prisma       # Reference schema (not used at runtime)
│  │  │  └─ seed.js             # Seeds the SQLite database
│  │  ├─ src/
│  │  │  ├─ config/             # env + SQLite connection, schema, helpers
│  │  │  ├─ controllers/        # auth, driver, queue, departure, account,
│  │  │  │                       # notification, message, admin
│  │  │  ├─ middleware/         # auth, validation, errors, rate limiting
│  │  │  ├─ routes/             # Express routers
│  │  │  ├─ services/           # queue, notification, audit, socket
│  │  │  ├─ utils/              # async handler, presenters, tokens
│  │  │  ├─ validators/         # express-validator rule sets
│  │  │  ├─ app.js              # Express app
│  │  │  └─ server.js           # HTTP + Socket.IO server
│  │  ├─ data/                  # SQLite database (generated, git-ignored)
│  │  ├─ .env.example
│  │  └─ package.json
│  ├─ src/
│  │  ├─ components/            # UI kit, layouts, logo, auth shell
│  │  ├─ context/               # AuthContext
│  │  ├─ hooks/                 # useRealtime, useNow
│  │  ├─ layouts/               # public, driver, admin shells
│  │  ├─ pages/
│  │  │  ├─ public/             # home, register, logins, legal, 404
│  │  │  ├─ driver/             # dashboard, identity, queue, departures,
│  │  │  │                      # notifications, settings
│  │  │  └─ admin/              # dashboard, drivers, queue, departures,
│  │  │                         # analysis, messages, create account, audit
│  │  ├─ routes/                # ProtectedRoute
│  │  ├─ services/              # api client, socket, CSV export
│  │  ├─ utils/                 # formatting helpers
│  │  ├─ App.jsx
│  │  ├─ main.jsx
│  │  └─ index.css
│  ├─ vite.config.js            # dev/preview /api and /socket.io proxy to :5000
│  └─ package.json
├─ documentation/
│  ├─ SETUP_GUIDE.md
│  ├─ API_DOCUMENTATION.md
│  ├─ DATABASE_DOCUMENTATION.md
│  └─ USER_GUIDE.md
└─ README.md
```

---

## Prerequisites

- **Node.js 22.5 or newer** (required by the built-in `node:sqlite` module). Node 22 LTS or 24 is recommended.
- **npm 10+** (ships with Node 22).
- No external database server is required — SQLite is embedded.
- A modern browser.

Check your versions:

```bash
node --version   # must be >= 22.5
npm --version
```

> The server prints `ExperimentalWarning: SQLite is an experimental feature` on Node 22. This is expected and harmless. The warning disappears on Node versions where `node:sqlite` is stable.

---

## Quick start

Run the backend and frontend in two terminals.

### 1. Backend

```bash
cd frontend/backend
npm install
npm run dev        # http://localhost:5000 (auto-restarts on changes; seeds demo data on first start)
```

`npm run setup` / `npm run db:seed` is optional for a fresh start — the server seeds the database automatically if it is empty. Or use `npm start` for a plain start without watch mode.

Health check: <http://localhost:5000/api/health>

### 2. Frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Open the URL Vite prints (normally <http://localhost:5173>). `npm run dev` in `frontend/` automatically starts the backend on port 5000 if it is not already running, so you can start either folder independently. Vite proxies `/api` and `/socket.io` to the backend, so no CORS configuration is needed in development. `npm run preview` also ensures the backend is running at <http://localhost:4173>.

### Production build

Single-port local/production option (the backend serves the built frontend; no proxy needed):

```bash
cd frontend && npm run build
cd frontend/backend && npm start
```

Open <http://localhost:5000>. The backend serves `frontend/dist` and its API on the same origin, so login and registration work without extra configuration.

Separate frontend host option:

```bash
cd frontend
npm run build      # outputs frontend/dist
npm run preview    # optional local check at http://localhost:4173 with API proxy
```

When serving `frontend/dist` from another host, either reverse-proxy `/api` and `/socket.io` to the backend, or set `VITE_API_URL` (for example, `https://api.example.com/api`) and `VITE_SOCKET_URL` before building. Set `CLIENT_URL` in `frontend/backend/.env` to the deployed frontend URL. Do not open `dist/index.html` directly from the file system.

### Vercel deployment

The Vercel project uses `frontend/` as its root directory and Node 22. `frontend/api/index.js` exposes the Express app as a serverless function, and `frontend/vercel.json` routes `/api/*` to it while serving every other path from the SPA. Set `JWT_SECRET` and `BLOB_READ_WRITE_TOKEN` (a Vercel Blob store) in Vercel → Settings → Environment Variables; the SQLite database is loaded from and saved back to the private blob `yellow-yellow.db` on each request, so registrations and logins persist across serverless instances. Without the blob token the API falls back to `/tmp/yellow-yellow.db` (ephemeral; demo accounts are still seeded on cold start). Socket.IO is disabled on Vercel in favour of a 5-second `/api/realtime/version` poll. For true WebSockets, host `frontend/backend/src/server.js` on a long-running Node service and set `VITE_API_URL`/`VITE_SOCKET_URL` before building.

For convenience, the repository root also provides `npm run install:all`, `npm run dev:backend`, `npm run dev:frontend`, `npm run build`, `npm start`, and `npm test`.

---

## Demo accounts

All demo passwords are shown below. Change them before any real deployment.

| Role | Login | Password | Terminal |
| --- | --- | --- | --- |
| Super Administrator | `superadmin@yellowyellow.com` | `Admin@123` | All terminals |
| Administrator | `kejetia@yellowyellow.com` or station name **Kejetia Central Terminal** | `Admin@123` | Kejetia Central Terminal |
| Administrator | `circle@yellowyellow.com` or **Circle Odawna Terminal** | `Admin@123` | Circle Odawna Terminal |
| Administrator | `takoradi@yellowyellow.com` or **Takoradi Market Circle Terminal** | `Admin@123` | Takoradi Market Circle Terminal |
| Driver | `kwame@example.com` | `Driver@123` | Kejetia Central Terminal |
| Driver | `ama@example.com` | `Driver@123` | Circle Odawna Terminal |
| Driver | `yaw@example.com` | `Driver@123` | Takoradi Market Circle Terminal |
| Driver | `kojo@example.com` | `Driver@123` | Kejetia Central Terminal |
| Driver | `abena@example.com` | `Driver@123` | Kejetia Central Terminal |
| Driver | `fiifi@example.com` | `Driver@123` | Kejetia Central Terminal |
| Driver | `akosua@example.com` | `Driver@123` | Circle Odawna Terminal |

Super administrators must sign in with their email address; station-name login applies only to terminal administrators.

### Development conveniences

- When MFA is enabled, the login screen displays a development verification code instead of sending email.
- Forgot password returns a development reset token that the UI uses directly. Both behaviours are suppressed when `NODE_ENV=production`.

---

## Environment variables

Create `frontend/backend/.env` from `frontend/backend/.env.example`.

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `5000` | Backend HTTP port |
| `NODE_ENV` | `development` | Enables development-only helpers when not `production` |
| `CLIENT_URL` | `http://localhost:5173` | Allowed frontend origin |
| `JWT_SECRET` | dev fallback | Secret used to sign access and reset tokens. **Set a strong value.** |
| `JWT_EXPIRES_IN` | `7d` | Access token lifetime |
| `DATABASE_FILE` | `frontend/backend/data/app.db` | Optional custom SQLite file path |

`DATABASE_URL` from the original Prisma design is retained in the example file for historical reference but is not read.

### Frontend variables

These belong in `frontend/.env` (or in the shell before `npm run build`; `VITE_*` values are baked into the build).

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | Complete API base URL. Includes `/api` automatically if omitted. |
| `VITE_SOCKET_URL` | Same origin | Socket.IO server URL; inferred from `VITE_API_URL` when it is absolute. |
| `API_PROXY_TARGET` / `VITE_API_PROXY_TARGET` | `http://localhost:5000` | Backend target used by the Vite dev and preview proxies. |

Rebuild the frontend after changing any `VITE_*` value.

---

## Available scripts

### Backend (`frontend/backend/`)

| Script | Description |
| --- | --- |
| `npm run dev` | Start with `node --watch` |
| `npm start` | Start once |
| `npm run setup` | Alias for the seed script |
| `npm run db:seed` | Create/seed demo data (safe to re-run; existing records are preserved) |
| `npm test` | Smoke tests for registration, demo login, admin login, protected routes, and API/SPA routing |

### Frontend (`frontend/`)

| Script | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build |

---

## How the queue works

- Queue positions are **per terminal** and are recalculated whenever a driver joins, departs, is removed, or is manually reordered.
- A driver can hold **only one active queue entry** at a time.
- Queue numbers are unique per terminal (`UNIQUE (terminalId, queueNumber)`).
- Joining runs inside an SQLite `BEGIN IMMEDIATE` transaction, so two simultaneous joins cannot receive the same position.
- Recording a departure moves the entry to `DEPARTED`, creates a permanent `departure_records` row with the measured waiting duration, recalculates the remaining positions, and notifies the driver.
- Administrator adjustments and removals are written to the audit log with the reason and previous/new values.
- The frontend subscribes to `queue:update` events over Socket.IO and refreshes the visible queue without manual reloading.

---

## API overview

Base URL: `http://localhost:5000/api`

| Area | Endpoints |
| --- | --- |
| Health | `GET /health` |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/verify-mfa`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/logout`, `GET /auth/me` |
| Driver | `GET /drivers/profile`, `PUT /drivers/profile`, `PUT /drivers/identity`, `GET /drivers/dashboard`, `GET /drivers/history`, `GET /drivers/queue-ahead` |
| Queue | `POST /queue/join`, `GET /queue/current`, `GET /queue/position`, `GET /queue/terminal/:terminalId`, `GET /queue/history`, `POST /queue/cancel` |
| Departures | `POST /departures`, `GET /departures/history` |
| Account | `GET /account/settings`, `PUT /account/password`, `PUT /account/mfa` |
| Notifications | `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read`, `DELETE /notifications/:id` |
| Messages | `POST /messages` (public contact form) |
| Terminals | `GET /terminals/summary`, `GET /terminals/:terminalId/queue` (public) |
| Admin auth | `POST /admin/login` |
| Admin | `GET /admin/dashboard`, `GET /admin/drivers`, `GET /admin/drivers/:id`, `GET /admin/queue`, `POST /admin/queue/:id/adjust`, `POST /admin/queue/:id/cancel`, `GET /admin/departures`, `GET /admin/analysis/daily`, `/weekly`, `/monthly`, `/range`, `GET /admin/search`, `GET /admin/export`, `GET /admin/terminals`, `GET /admin/audit-logs`, `POST /admin/create-account`, `GET /admin/messages`, `PATCH /admin/messages/:id/read`, `PATCH /admin/messages/:id/unread` |

Protected routes require `Authorization: Bearer <token>`. See [documentation/API_DOCUMENTATION.md](documentation/API_DOCUMENTATION.md) for request bodies, query parameters, and sample responses.

---

## Resetting the demo database

The seed script is idempotent: running it again keeps existing records. To return to a clean, freshly seeded demo state:

1. Stop the backend (close the terminal running `npm run dev`, or stop the process listening on port 5000).
2. Delete `frontend/backend/data/app.db` (and any `app.db-wal` / `app.db-shm` files).
3. Run `npm run setup` inside `frontend/backend/`.
4. Start the backend again.

On PowerShell:

```powershell
Get-NetTCPConnection -LocalPort 5000 -State Listen |
  Select-Object -ExpandProperty OwningProcess -Unique |
  ForEach-Object { Stop-Process -Id $_ -Force }
Remove-Item backend\data\app.db*, backend\data\app.db-wal, backend\data\app.db-shm -Force -ErrorAction SilentlyContinue
cd frontend/backend
npm run setup
npm run dev
```

> On Windows, stop the server before deleting the database; an open SQLite handle prevents deletion.

---

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `ExperimentalWarning: SQLite is an experimental feature` | Expected on Node 22. Harmless. Use Node 24+ to silence it. |
| `Cannot find module 'node:sqlite'` | Node is older than 22.5. Upgrade Node. |
| Port 5000 or 5173 already in use | Stop the previous process, or change `PORT` and the Vite `server.port` plus proxy target. |
| Login/registration says "Request failed with status code 404" | The page was served without an API proxy. Use `npm run dev` or `npm run preview`, build the frontend and open <http://localhost:5000>, reverse-proxy `/api`, or set `VITE_API_URL` and rebuild. Verify <http://localhost:5000/api/health>. |
| Login/registration says "Request failed with status code 500" or "Cannot reach the backend API..." | The frontend is running, but the backend is not reachable. Start the backend first (`cd frontend/backend && npm run dev`), confirm <http://localhost:5000/api/health> returns `{"status":"ok"}`, then retry. If you changed the backend port, set `API_PROXY_TARGET`/`VITE_API_URL`. |
| Login says invalid credentials | Use the exact demo password (`Admin@123` / `Driver@123`). Station-name login is for administrators only. |
| Database changes do not appear | Stop the server, delete `frontend/backend/data/app.db*`, re-run `npm run setup`, and restart. |
| Queue waiting time looks wrong | The demo queue is seeded with recent join times. Reset the database if it has been running for a long time. |

---

## Documentation

- [Setup Guide](documentation/SETUP_GUIDE.md) — installation, environment setup, running, verification, and deployment.
- [API Documentation](documentation/API_DOCUMENTATION.md) — every endpoint, payload, and response shape.
- [Database Documentation](documentation/DATABASE_DOCUMENTATION.md) — tables, relationships, indexes, and queue integrity rules.
- [User Guide](documentation/USER_GUIDE.md) — walkthroughs for drivers and administrators.

---

## Security notes

This project is production-shaped but configured for local demonstration:

- Passwords are hashed with bcrypt (cost 10).
- JWTs are signed with `JWT_SECRET`; set a long random value and keep it private.
- Helmet sets standard security headers.
- Authentication endpoints are rate limited (60 requests per 15 minutes per IP); general API traffic is limited to 300 requests per minute per IP.
- Role and terminal scoping are enforced on the server, not just hidden in the UI.
- For production, also: serve over HTTPS, restrict CORS to the deployed frontend origin, rotate `JWT_SECRET`, remove development MFA/reset shortcuts (already disabled when `NODE_ENV=production`), back up the SQLite file, and consider replacing the built-in email-code MFA with a real email provider.
