# API Documentation

Base URL: `http://localhost:5000/api`

All requests and responses use JSON. Protected endpoints require:

```
Authorization: Bearer <token>
```

Tokens are issued by driver login or administrator login and expire after `JWT_EXPIRES_IN` (default 7 days).

## Conventions

### Authentication and roles

| Role | How to obtain | Scope |
| --- | --- | --- |
| `DRIVER` | Register + login | Own driver record; queue actions require a driver profile |
| `ADMIN` | Created by an administrator | One terminal |
| `SUPER_ADMIN` | Seeded account | All terminals |

### Error format

```json
{ "message": "Human-readable explanation" }
```

Validation failures return `422` with an `errors` array (each item has `path` and `msg`). Development responses may also include a `stack`.

### Common status codes

| Code | Meaning |
| --- | --- |
| `200` | Success |
| `201` | Created |
| `400` | Invalid operation (for example, acting on a completed queue entry) |
| `401` | Missing/invalid token or wrong credentials |
| `403` | Role or terminal permission denied |
| `404` | Resource not found |
| `409` | Duplicate record or conflict |
| `422` | Validation error |
| `429` | Rate limit exceeded |

### Rate limits

- Authentication routes: 60 requests per 15 minutes per IP.
- All `/api` routes: 300 requests per minute per IP.

### Pagination

Paginated endpoints accept `page` (default `1`) and `pageSize` (default `10` for departures, `20` for drivers and audit logs). Responses include `total`, `page`, `pageSize`, and usually `totalPages`.

---

## Health

### `GET /health`

```json
{ "status": "ok", "time": "2026-01-01T12:00:00.000Z" }
```

---

## Authentication

### `POST /auth/register`

Public. Creates a driver account.

```json
{
  "fullName": "Kwame Mensah",
  "phoneNumber": "0244000001",
  "email": "kwame@example.com",
  "driverIdNumber": "YY-001",
  "password": "Driver@123",
  "confirmPassword": "Driver@123"
}
```

Rules: full name at least 3 characters; valid phone; valid email; unique email, phone, and driver ID; password at least 8 characters with a letter and a number.

`201`:

```json
{
  "message": "Registration successful. You can now log in.",
  "user": { "id": "...", "fullName": "Kwame Mensah", "email": "...", "phoneNumber": "...", "role": "DRIVER", "isActive": true }
}
```

### `POST /auth/login`

Public. Accepts email or phone as `identifier`.

```json
{ "identifier": "kwame@example.com", "password": "Driver@123" }
```

Without MFA, `200` returns:

```json
{
  "token": "<jwt>",
  "user": { "id": "...", "fullName": "...", "email": "...", "phoneNumber": "...", "role": "DRIVER", "isActive": true },
  "driver": { "id": "...", "driverIdNumber": "YY-001", "vehicleNumber": "...", "identityVerified": true, "terminalId": "..." },
  "terminal": { "id": "...", "stationName": "...", "stationLocation": "..." }
}
```

With MFA enabled, the response is instead:

```json
{ "mfaRequired": true, "ticket": "<short-lived jwt>", "devCode": "123456" }
```

`devCode` appears only outside production.

### `POST /auth/verify-mfa`

```json
{ "ticket": "<ticket>", "code": "123456" }
```

Returns the same payload as a successful login (`token`, `user`, `driver`, `terminal`).

### `POST /auth/forgot-password`

```json
{ "identifier": "kwame@example.com" }
```

Always returns a generic success message. Outside production it also returns `devResetToken`.

### `POST /auth/reset-password`

```json
{ "token": "<reset token>", "password": "NewPass123", "confirmPassword": "NewPass123" }
```

### `POST /auth/logout`

Requires a token. Stateless: responds with a success message and the client discards the token.

### `GET /auth/me`

Requires a token. Returns the current user payload (`user` + `driver` + `terminal` or `user` + `administrator` + `terminal` + `permissions`).

---

## Driver

All driver endpoints require a `DRIVER` token.

### `GET /drivers/profile`

Returns the same payload as `GET /auth/me`.

### `PUT /drivers/profile`

```json
{ "fullName": "Kwame Mensah", "phoneNumber": "0244000001", "email": "kwame@example.com" }
```

### `PUT /drivers/identity`

Confirms vehicle details and terminal. Also sets `identityVerified = 1`.

```json
{
  "vehicleNumber": "YY-4521",
  "vehicleRegistrationNumber": "GR-1234-22",
  "vehicleColour": "Yellow",
  "vehicleType": "Tricycle",
  "terminalId": "<terminal id>"
}
```

Vehicle registration must be unique across drivers.

### `GET /drivers/dashboard`

Returns:

```json
{
  "user": { "...": "..." },
  "driver": { "...": "..." },
  "terminal": { "...": "..." },
  "stats": {
    "currentPosition": 3,
    "totalQueued": 12,
    "totalDepartures": 9,
    "currentStatus": "IN QUEUE",
    "driversAhead": 2,
    "averageWaitMinutes": 38
  },
  "currentQueue": { "id": "...", "queueNumber": 7, "queuePosition": 3, "dateQueued": "...", "timeQueued": "08:15 AM", "status": "WAITING", "stationName": "..." },
  "lastQueue": { "...": "..." },
  "ahead": [
    { "queuePosition": 1, "driverName": "...", "driverIdNumber": "...", "vehicleNumber": "...", "waitingMinutes": 41 }
  ]
}
```

`currentQueue` is `null` when the driver is not waiting.

### `GET /drivers/history`

Returns `{ "queueEntries": [...], "departures": [...] }` (latest 100 each).

### `GET /drivers/queue-ahead`

Returns `{ "currentQueue": <entry|null>, "ahead": [...] }`.

---

## Queue

Public:

### `GET /queue/terminal/summary`

Returns terminals with live counts.

```json
{ "terminals": [ { "id": "...", "stationName": "...", "stationLocation": "...", "waiting": 4, "departedToday": 12 } ] }
```

### `GET /queue/terminal/:terminalId/public`

Read-only public queue (no personal details):

```json
{
  "terminal": { "...": "..." },
  "queue": [ { "queuePosition": 1, "queueNumber": 3, "vehicleNumber": "YY-4521", "vehicleColour": "Yellow", "waitingMinutes": 21, "status": "WAITING" } ],
  "count": 1
}
```

Driver-only:

### `POST /queue/join`

```json
{ "terminalId": "<terminal id>" }
```

Rules: vehicle identity must be verified; driver cannot already hold an active entry. Runs inside an immediate transaction and returns:

```json
{ "message": "You have joined the queue successfully.", "entry": { "id": "...", "queueNumber": 8, "queuePosition": 2, "status": "WAITING", "...": "..." } }
```

### `GET /queue/current`

Returns `{ "entry": <entry|null> }`.

### `GET /queue/position`

Returns `{ "entry": <entry|null>, "ahead": [...] }`.

### `GET /queue/terminal/:terminalId`

Returns `{ "terminal": {...}, "queue": [...] }` for the authenticated driver's terminal view.

### `GET /queue/history`

Returns `{ "entries": [...] }` (latest 100 queue entries for the driver).

### `POST /queue/cancel`

```json
{ "reason": "Cancelled by driver" }
```

Cancels the active entry, recalculates positions, notifies the driver.

---

## Departures

Driver-only.

### `POST /departures`

```json
{ "destination": "Madina" }
```

Requires an active waiting entry. Creates a departure record, marks the queue entry `DEPARTED`, recalculates remaining positions, sends a notification.

```json
{
  "message": "Departure recorded successfully.",
  "departure": {
    "departureId": "...",
    "userId": "...",
    "terminalId": "...",
    "stationName": "...",
    "waitingMinutes": 37
  }
}
```

### `GET /departures/history`

Returns `{ "departures": [...] }` with terminal and queue-entry details, latest first (limit 100).

---

## Account

Requires any authenticated user.

### `GET /account/settings`

Returns the auth payload plus MFA state:

```json
{ "user": {...}, "driver": {...}, "terminal": {...}, "mfa": { "enabled": false, "method": "EMAIL" } }
```

Administrators receive `administrator` and `permissions` instead of `driver`.

### `PUT /account/password`

```json
{ "currentPassword": "Driver@123", "newPassword": "NewPass123", "confirmPassword": "NewPass123" }
```

### `PUT /account/mfa`

```json
{ "enabled": true, "password": "Driver@123" }
```

The account password is required as a confirmation. Returns the new MFA state.

---

## Notifications

Requires any authenticated user.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/notifications?limit=50` | List newest notifications plus `unread` count (limit capped at 200) |
| `PATCH` | `/notifications/read-all` | Mark all as read |
| `PATCH` | `/notifications/:id/read` | Mark one as read (own only) |
| `DELETE` | `/notifications/:id` | Delete one (own only) |

```json
{ "notifications": [ { "id": "...", "title": "...", "message": "...", "isRead": false, "createdAt": "..." } ], "unread": 3 }
```

---

## Messages (public contact form)

### `POST /messages`

```json
{
  "name": "Ama Mensah",
  "phoneNumber": "0244000001",
  "email": "ama@example.com",
  "message": "Please add a terminal in Tema."
}
```

`email` is optional; name, phone, and a message of at least 5 characters are required.

---

## Terminals (public)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/terminals/summary` | Terminals with `waiting` and `departedToday` counts |
| `GET` | `/terminals/:terminalId/queue` | Public read-only queue for one terminal |

---

## Administrator authentication

### `POST /admin/login`

```json
{ "identifier": "Kejetia Central Terminal", "password": "Admin@123" }
```

`identifier` may be an administrator email or a station name. Station-name lookup returns only `ADMIN` accounts for that terminal; super administrators must use their email.

Returns `{ "token": "...", "user": {...}, "administrator": {...}, "terminal": {...}, "permissions": [...] }`.

All following endpoints require `ADMIN` or `SUPER_ADMIN`. Terminal administrators are automatically scoped to their terminal; super administrators may pass `terminalId` filters and see all terminals when omitted.

---

## Administrator endpoints

### `GET /admin/profile`

Returns the current administrator payload.

### `GET /admin/dashboard`

```json
{
  "stats": {
    "totalRegisteredDrivers": 7,
    "currentlyQueued": 6,
    "totalDeparted": 44,
    "totalDriversToday": 7,
    "averageWaitingTime": 52,
    "totalQueueEntries": 51,
    "unreadMessages": 0
  },
  "recentQueue": [ { "queueNumber": 1, "queuePosition": 1, "fullName": "...", "driverIdNumber": "...", "vehicleNumber": "...", "stationName": "...", "timeQueued": "..." } ],
  "recentDepartures": [ { "fullName": "...", "destination": "...", "departureDate": "...", "departureTime": "...", "waitingDuration": 42 } ],
  "profile": { "user": {...}, "administrator": {...}, "terminal": {...}, "permissions": [...] }
}
```

### `GET /admin/drivers`

Query parameters:

| Parameter | Values | Notes |
| --- | --- | --- |
| `search` | text | Name, driver ID, phone, vehicle number, registration, or terminal |
| `status` | `ALL`, `WAITING`, `DEPARTED`, `IDLE` | `IDLE` means never queued |
| `terminalId` | terminal id or `ALL` | Super admin only; terminal admins are already scoped |
| `date` | `YYYY-MM-DD` | Filters by last queued date |
| `sort` | `name`, `driverId`, `createdAt`, `lastQueued` | Default `createdAt` |
| `dir` | `asc`, `desc` | Default `desc` |
| `page`, `pageSize` | numbers | Default page 1, size 20 |

Returns `{ drivers, total, page, pageSize, totalPages }`.

### `GET /admin/drivers/:id`

Returns `{ driver, queueEntries, departures }` (latest 50 each), or `404`.

### `GET /admin/queue`

Query parameters: `search`, `terminalId` (super admin only). Returns only `WAITING` entries.

```json
{
  "queue": [ { "id": "...", "queueNumber": 1, "queuePosition": 1, "fullName": "...", "driverIdNumber": "...", "phoneNumber": "...", "vehicleNumber": "...", "vehicleRegistrationNumber": "...", "vehicleColour": "...", "stationName": "...", "dateQueued": "...", "timeQueued": "...", "waitingMinutes": 21, "status": "WAITING" } ],
  "total": 7,
  "averageWaitMinutes": 35
}
```

### `POST /admin/queue/:id/adjust`

```json
{ "newPosition": 1, "reason": "Driver requested correction" }
```

Both fields are required (`newPosition` integer >= 1; out-of-range values are clamped). Writes a `QUEUE_REORDER` audit entry and emits a realtime queue update.

```json
{ "message": "Queue position updated.", "newPosition": 1 }
```

### `POST /admin/queue/:id/cancel`

```json
{ "reason": "Removed by administrator" }
```

Cancels the active entry, recomputes positions, writes a `QUEUE_CANCEL` audit entry, and emits a realtime update.

### `GET /admin/departures`

Query parameters:

| Parameter | Notes |
| --- | --- |
| `search` | Name, driver ID, vehicles, or destination |
| `date` | Exact departure date (`YYYY-MM-DD`) |
| `from`, `to` | Inclusive date range (UTC day boundaries) |
| `terminalId` | Super admin only |
| `page`, `pageSize` | Default page 1, size 10 |

Returns `{ departures, total, page, pageSize, totalPages }`, newest first.

### Analytics

| Method | Path | Parameters |
| --- | --- | --- |
| `GET` | `/admin/analysis/daily` | `date` (default today) |
| `GET` | `/admin/analysis/weekly` | `date` = week ending (default today, 7-day window) |
| `GET` | `/admin/analysis/monthly` | `date` = month ending (default today, 30-day window) |
| `GET` | `/admin/analysis/range` | `from`, `to` (defaults: last 7 days) |

Response shape:

```json
{
  "from": "2026-01-01",
  "to": "2026-01-07",
  "totals": {
    "entries": 25,
    "departures": 18,
    "uniqueDrivers": 7,
    "averageWaitingTime": 52,
    "peakHour": 8,
    "peakHourCount": 6
  },
  "series": [ { "date": "2026-01-01", "entries": 5, "departures": 4, "drivers": 3 } ],
  "terminalStats": [ { "id": "...", "stationName": "...", "entries": 10, "departures": 8 } ],
  "busiestDay": { "date": "2026-01-03", "entries": 6, "departures": 5, "drivers": 4 },
  "currentlyQueued": 7
}
```

`busiestDay` is included for weekly and monthly views; `currentlyQueued` is included for the daily view.

### `GET /admin/search?q=...`

Returns up to 10 matching records in each of `drivers`, `queue`, and `departures`.

### `GET /admin/export?type=...`

`type` must be one of `drivers`, `queue`, `departures`. Responds with a UTF-8 BOM CSV attachment named `yellow-yellow-<type>-<YYYY-MM-DD>.csv`.

### `GET /admin/terminals`

Returns `{ "terminals": [ { "id": "...", "stationName": "...", "stationLocation": "...", "isActive": 1, ... } ] }`.

### `GET /admin/audit-logs`

Query parameters: `page`, `pageSize` (default 20), and `terminalId` (super admin only).

Returns `{ logs, page, pageSize }` without a total count. Each log contains the administrator name, terminal, action, entity, previous/new values, reason, and timestamp.

### `POST /admin/create-account`

```json
{
  "fullName": "Ama Mensah",
  "stationName": "Kejetia Central Terminal",
  "stationLocation": "",
  "phoneNumber": "0209999999",
  "email": "ama.admin@yellowyellow.com",
  "password": "Admin@123",
  "confirmPassword": "Admin@123"
}
```

- Terminal administrators may only create accounts for their own station; `stationLocation` is ignored.
- Super administrators may target an existing station or provide a new `stationName` + `stationLocation` to create a terminal.
- Accounts receive the default permissions `manage_queue`, `manage_departures`, `view_reports`, `manage_messages`.
- Success: `201` with a message and the public user record. Writes an `ADMIN_CREATED` audit entry.

### Messages inbox

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/admin/messages?search=&status=` | `status` is `ALL`, `UNREAD`, or `READ`; returns `{ messages, unread, total }` |
| `PATCH` | `/admin/messages/:id/read` | Mark one message read |
| `PATCH` | `/admin/messages/:id/unread` | Mark one message unread |

---

## Realtime events (Socket.IO)

Connect to `http://localhost:5000/socket.io` with `auth: { token: "<jwt>" }`. Unauthenticated handshakes are rejected.

| Event | Direction | Purpose |
| --- | --- | --- |
| `queue:update` | server → clients | Emitted after join, cancel, depart, reorder, or removal. Clients refresh queue data. |
| `notification` | server → user room | Sent to the authenticated user's room when notifications are created. |

The frontend uses a single `useRealtime(load)` hook that listens for `queue:update` and re-runs the provided loader.
