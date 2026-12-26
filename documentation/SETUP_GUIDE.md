# Setup Guide

This guide takes a clean machine to a fully running Yellow-Yellow system and then covers verification, reset, and deployment notes.

## 1. Requirements

| Requirement | Minimum | Notes |
| --- | --- | --- |
| Node.js | 22.5 | Needed for the built-in `node:sqlite` module. Node 24+ recommended. |
| npm | 10 | Ships with Node 22. |
| Disk | ~300 MB | `node_modules` plus build output. |
| Database server | None | SQLite is embedded in the application. |

Verify:

```bash
node --version
npm --version
```

If Node is too old, install an LTS release from <https://nodejs.org>.

## 2. Install the backend

```bash
cd frontend/backend
npm install
```

Create the environment file:

```bash
copy .env.example .env      # Windows
cp .env.example .env        # macOS / Linux
```

Edit `frontend/backend/.env` and set at least a strong `JWT_SECRET`:

```ini
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
```

Optional: set `DATABASE_FILE` to store the SQLite file somewhere else. By default it is `frontend/backend/data/app.db`.

## 3. Create and seed the database (optional on first run)

The backend automatically seeds an empty database when it starts. You can also seed explicitly:

```bash
npm run setup
```

Expected output:

```
Seeding Yellow-Yellow queue management system...
Creating demo queue and departure history...
Seed complete.
...
```

This creates the schema automatically and inserts:

- 3 terminals
- 1 super administrator and 3 terminal administrators
- 7 drivers (3 named demo drivers plus 4 fillers)
- A live waiting queue spread across the terminals with recent join times
- 14 days of departure history
- Welcome notifications

The warning `ExperimentalWarning: SQLite is an experimental feature` is expected on Node 22.

## 4. Start the backend

```bash
npm run dev
```

- API: <http://localhost:5000>
- Health: <http://localhost:5000/api/health> should return `{"status":"ok",...}`

Use `npm start` if you do not want automatic restarts.

## 5. Install and start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>.

The Vite dev server and preview server proxy:

- `/api` → `http://localhost:5000`
- `/socket.io` (WebSocket) → `http://localhost:5000`

No CORS or extra configuration is required in development. `npm run preview` is available at <http://localhost:4173> after building. If the backend uses a different port, set `API_PROXY_TARGET=http://localhost:<port>` before starting Vite.

## 6. Verification checklist

1. **Public site** — open the homepage. Terminal cards load live waiting counts.
2. **Driver registration** — register a new driver. A success message appears.
3. **Driver login** — sign in as `kwame@example.com` / `Driver@123`. The dashboard shows queue position, drivers ahead, and statistics.
4. **Identity** — if the driver has no vehicle details, confirm them from the identity page.
5. **Queue** — join a terminal queue, confirm the position, then leave the queue.
6. **Departure** — join again and record a departure with a destination. It appears in departure history.
7. **Admin login** — sign in as `kejetia@yellowyellow.com` / `Admin@123` (or station name `Kejetia Central Terminal`).
8. **Admin dashboard** — statistics and live queue load without errors.
9. **Queue management** — adjust a driver's position with a reason. The change appears in **Audit logs**.
10. **Drivers** — search/filter, open a driver detail, and export CSV.
11. **Departures** — filter by date and range, and export CSV.
12. **Analysis** — switch daily/weekly/monthly/custom range; charts render.
13. **Messages** — submit the public contact form, then open it in the admin inbox and mark it read.
14. **Create account** — as super admin, create an administrator for an existing or new terminal.
15. **Realtime** — with the admin queue page open, join/leave from a driver session; the admin table refreshes over Socket.IO.
16. **Responsive layout** — resize the browser; navigation collapses and tables scroll horizontally.

## 7. Resetting the demo database

The seed is idempotent: re-running it preserves existing records. To start from a clean demo state:

1. Stop the backend so the SQLite file is not locked.
2. Delete `frontend/backend/data/app.db`, `app.db-wal`, and `app.db-shm`.
3. Run `npm run setup` in `frontend/backend/`.
4. Restart the backend.

PowerShell:

```powershell
Get-NetTCPConnection -LocalPort 5000 -State Listen -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty OwningProcess -Unique |
  ForEach-Object { Stop-Process -Id $_ -Force }
Start-Sleep -Seconds 2
Remove-Item backend\data\app.db, backend\data\app.db-wal, backend\data\app.db-shm -Force -ErrorAction SilentlyContinue
cd frontend/backend
npm run setup
npm run dev
```

macOS / Linux:

```bash
lsof -ti:5000 | xargs -r kill
rm -f data/app.db data/app.db-wal data/app.db-shm
npm run setup
npm run dev
```

## 8. Production build

### Frontend

```bash
cd frontend
npm run build
```

Static assets are written to `frontend/dist`. For a single local/production origin, the backend automatically serves this directory when it exists:

```bash
cd frontend/backend
npm start
```

Open <http://localhost:5000>. Both the app and API share that origin, so no proxy or CORS setup is required. Otherwise, serve `frontend/dist` with any static host and use the reverse proxy below.

If the frontend is served on a different origin without the `/api` proxy, set `VITE_API_URL` to the API base URL (including `/api`) and, if needed, `VITE_SOCKET_URL` in `frontend/.env`, then rebuild. `VITE_*` values are embedded at build time.

### Backend

```bash
cd frontend/backend
npm install --omit=dev
NODE_ENV=production npm start
```

Set `NODE_ENV=production` to disable development-only MFA codes and reset tokens.

### Reverse proxy example (Nginx)

```nginx
server {
    listen 80;
    server_name yellow-yellow.example.com;

    root /var/www/yellow-yellow/frontend/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /socket.io/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Set `CLIENT_URL` in `frontend/backend/.env` to the public frontend URL.

### Production checklist

- [ ] Strong, unique `JWT_SECRET`
- [ ] HTTPS termination
- [ ] `NODE_ENV=production`
- [ ] Regular backup of `frontend/backend/data/app.db`
- [ ] Restrict CORS to the deployed origin (update `frontend/backend/src/app.js`)
- [ ] Change all demo passwords
- [ ] Replace development MFA/reset shortcuts with a real email provider
- [ ] Monitor disk space and API rate-limit responses

## 9. Troubleshooting

| Problem | Resolution |
| --- | --- |
| `Cannot find module 'node:sqlite'` | Upgrade Node to 22.5+. |
| `EADDRINUSE` on 5000/5173 | Stop the existing process or change the port (also update the Vite proxy target). |
| Database file cannot be deleted on Windows | Stop the backend first; SQLite holds an open handle. |
| Login/registration returns "Request failed with status code 404" | The frontend was opened without an API proxy. Use `npm run dev`/`npm run preview`, build the frontend and open <http://localhost:5000>, configure the reverse proxy below, or set `VITE_API_URL` and rebuild. Verify <http://localhost:5000/api/health>. |
| Charts are empty | The selected period may have no activity; switch to weekly or a wider custom range. |
| Socket updates do not arrive | Confirm the backend is running and `/socket.io` is proxied (or reverse-proxied with WebSocket upgrade headers). |
| Login rejected after seeding | Passwords are case-sensitive: `Admin@123` and `Driver@123`. |
