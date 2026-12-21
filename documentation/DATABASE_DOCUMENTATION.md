# Database Documentation

The system stores all data in a single SQLite database. The schema is created automatically on backend startup and by the seed script.

- **Engine:** SQLite via Node's built-in `node:sqlite` (`DatabaseSync`).
- **File:** `frontend/backend/data/app.db` by default (override with `DATABASE_FILE`).
- **Mode:** WAL journaling, foreign keys enabled, 5-second busy timeout.
- **Reference schema:** `frontend/backend/prisma/schema.prisma` mirrors the data model for documentation and future PostgreSQL migration. It is **not used at runtime**.

## Entity relationships

```
terminals 1 ──< drivers
terminals 1 ──< administrators
terminals 1 ──< queue_entries
terminals 1 ──< departure_records

users 1 ──── 1 drivers
users 1 ──── 1 administrators
users 1 ──< notifications
users 1 ──── 1 mfa_settings

drivers 1 ──< queue_entries
queue_entries 1 ──── 1 departure_records

administrators 1 ──< audit_logs

messages   (standalone, public submissions)
```

## Tables

### `terminals`

A physical Yellow-Yellow station.

| Column | Type | Constraints / notes |
| --- | --- | --- |
| `id` | TEXT | Primary key (UUID) |
| `stationName` | TEXT | Not null, unique (case-insensitive lookups used for login) |
| `stationLocation` | TEXT | Not null |
| `isActive` | INTEGER | Default 1 |
| `createdAt` | TEXT | ISO-8601 UTC |
| `updatedAt` | TEXT | ISO-8601 UTC |

### `users`

Shared identity for drivers and administrators.

| Column | Type | Constraints / notes |
| --- | --- | --- |
| `id` | TEXT | Primary key |
| `fullName` | TEXT | Not null |
| `email` | TEXT | Unique, nullable in schema but required by registration/creation |
| `phoneNumber` | TEXT | Not null, unique |
| `passwordHash` | TEXT | Not null, bcrypt cost 10 |
| `role` | TEXT | `DRIVER`, `ADMIN`, or `SUPER_ADMIN` |
| `isActive` | INTEGER | Default 1; inactive users cannot authenticate |
| `createdAt`, `updatedAt` | TEXT | ISO-8601 UTC |

### `drivers`

Driver-specific profile linked one-to-one with a user.

| Column | Type | Constraints / notes |
| --- | --- | --- |
| `id` | TEXT | Primary key |
| `userId` | TEXT | Not null, unique, FK → `users.id` (cascade delete) |
| `driverIdNumber` | TEXT | Not null, unique (normalized to uppercase) |
| `vehicleNumber` | TEXT | Yellow-Yellow fleet number |
| `vehicleRegistrationNumber` | TEXT | Unique when set |
| `vehicleColour` | TEXT | |
| `vehicleType` | TEXT | |
| `identityVerified` | INTEGER | Default 0; required before joining a queue |
| `terminalId` | TEXT | FK → `terminals.id` |
| `createdAt`, `updatedAt` | TEXT | ISO-8601 UTC |

### `administrators`

Administrator profile linked one-to-one with a user and scoped to a terminal.

| Column | Type | Constraints / notes |
| --- | --- | --- |
| `id` | TEXT | Primary key |
| `userId` | TEXT | Not null, unique, FK → `users.id` (cascade delete) |
| `terminalId` | TEXT | Not null, FK → `terminals.id` |
| `permissions` | TEXT | JSON array string, e.g. `["manage_queue","manage_departures","view_reports","manage_messages"]`; super admin seed uses `["*"]` |
| `createdAt` | TEXT | ISO-8601 UTC |

### `queue_entries`

One row per queue attempt. Active entries have `status = 'WAITING'`.

| Column | Type | Constraints / notes |
| --- | --- | --- |
| `id` | TEXT | Primary key |
| `driverId` | TEXT | Not null, FK → `drivers.id` |
| `terminalId` | TEXT | Not null, FK → `terminals.id` |
| `queueNumber` | INTEGER | Not null; unique together with `terminalId` |
| `queuePosition` | INTEGER | Not null; 1 = next to depart, recalculated on changes |
| `dateQueued` | TEXT | ISO-8601 UTC timestamp used to compute waiting time |
| `timeQueued` | TEXT | Display time (12-hour format) |
| `status` | TEXT | `WAITING`, `DEPARTED`, or `CANCELLED` |
| `cancelledReason` | TEXT | Optional reason for cancellation/removal |
| `createdAt`, `updatedAt` | TEXT | ISO-8601 UTC |

### `departure_records`

Permanent departure history. One row per completed queue entry.

| Column | Type | Constraints / notes |
| --- | --- | --- |
| `id` | TEXT | Primary key |
| `queueEntryId` | TEXT | Not null, unique, FK → `queue_entries.id` |
| `driverId` | TEXT | Not null, FK → `drivers.id` |
| `terminalId` | TEXT | Not null, FK → `terminals.id` |
| `departureDate` | TEXT | ISO-8601 UTC |
| `departureTime` | TEXT | Display time |
| `waitingDuration` | INTEGER | Minutes waited (computed at departure) |
| `destination` | TEXT | Optional |
| `createdAt` | TEXT | ISO-8601 UTC |

Queue entries marked `DEPARTED`/`CANCELLED` and departure records are treated as historical and are never removed by UI actions. The **Clear page** buttons only reset filters.

### `notifications`

Per-user inbox.

| Column | Type | Constraints / notes |
| --- | --- | --- |
| `id` | TEXT | Primary key |
| `userId` | TEXT | Not null, FK → `users.id` (cascade delete) |
| `title` | TEXT | Not null |
| `message` | TEXT | Not null |
| `isRead` | INTEGER | Default 0 |
| `createdAt` | TEXT | ISO-8601 UTC |

### `messages`

Public contact-form submissions.

| Column | Type | Constraints / notes |
| --- | --- | --- |
| `id` | TEXT | Primary key |
| `name` | TEXT | Not null |
| `email` | TEXT | Nullable |
| `phoneNumber` | TEXT | Not null |
| `message` | TEXT | Not null |
| `status` | TEXT | `UNREAD` or `READ` |
| `createdAt` | TEXT | ISO-8601 UTC |

### `audit_logs`

Immutable record of administrator actions.

| Column | Type | Constraints / notes |
| --- | --- | --- |
| `id` | TEXT | Primary key |
| `administratorId` | TEXT | Not null, FK → `administrators.id` |
| `action` | TEXT | e.g. `QUEUE_REORDER`, `QUEUE_CANCEL`, `ADMIN_CREATED` |
| `entityType` | TEXT | e.g. `QueueEntry`, `User` |
| `entityId` | TEXT | Affected record id |
| `previousValue` | TEXT | Previous position/value |
| `newValue` | TEXT | New position/value |
| `reason` | TEXT | Administrator-supplied reason |
| `createdAt` | TEXT | ISO-8601 UTC |

### `mfa_settings`

Optional email-code MFA configuration.

| Column | Type | Constraints / notes |
| --- | --- | --- |
| `id` | TEXT | Primary key |
| `userId` | TEXT | Not null, unique, FK → `users.id` (cascade delete) |
| `enabled` | INTEGER | Default 0 |
| `method` | TEXT | Default `EMAIL` |
| `code` | TEXT | Current verification code (cleared after use) |
| `codeExpiresAt` | TEXT | Expiry timestamp |
| `createdAt`, `updatedAt` | TEXT | ISO-8601 UTC |

## Indexes

| Index | Columns | Purpose |
| --- | --- | --- |
| `idx_queue_terminal_status` | `queue_entries(terminalId, status, queuePosition)` | Live queue lookups and position recalculation |
| `idx_queue_driver_status` | `queue_entries(driverId, status)` | Find a driver's active entry |
| `idx_dep_terminal_date` | `departure_records(terminalId, departureDate)` | Terminal reports and date filters |
| `idx_dep_driver` | `departure_records(driverId)` | Driver departure history |
| `idx_notif_user` | `notifications(userId, isRead)` | Inbox and unread counts |
| `idx_audit_admin` | `audit_logs(administratorId)` | Administrator audit views |
| `idx_audit_date` | `audit_logs(createdAt)` | Recent audit entries |

## Queue integrity

### Unique per-terminal tickets

`UNIQUE (terminalId, queueNumber)` prevents duplicate ticket numbers. The `queueNumber` counter is derived from the current count for the terminal and guarded by the database constraint.

### Atomic operations

All multi-row queue writes use `transaction()`, which executes `BEGIN IMMEDIATE` and commits or rolls back. This serializes writers so two simultaneous joins cannot receive the same position.

### Position recalculation

Active positions are normalized to `1..n` for each terminal after:

- joining,
- leaving/cancelling,
- recording a departure,
- an administrator reordering or removing an entry.

Manual reordering clamps the requested position into the valid range and rewrites every active position inside one transaction.

### Waiting duration

`waitingMinutes` is computed from `dateQueued` (UTC timestamp) whenever queue data is read. On departure, the same calculation is persisted as `waitingDuration` in minutes.

### One active entry per driver

Application logic rejects a second active (`WAITING`) entry for the same driver. A partial unique index is not used, so this is enforced in the queue service inside the transaction.

## Seeded data

`node prisma/seed.js` (or `npm run setup`) seeds:

| Data | Count | Notes |
| --- | --- | --- |
| Terminals | 3 | Kejetia Central, Circle Odawna, Takoradi Market Circle |
| Super administrator | 1 | `superadmin@yellowyellow.com` / `Admin@123` |
| Terminal administrators | 3 | One per terminal / `Admin@123` |
| Drivers | 7 | Three named demo drivers plus four fillers / `Driver@123` |
| Waiting queue entries | 7 | Recent join times so waiting durations look realistic |
| Departure history | 14 days | Deterministic waiting durations and destinations |
| Notifications | 3 | Welcome notifications for demo drivers |

The seed is **idempotent**: it will not duplicate terminals, users, drivers, or queue history when run again. Queue and departure history are only created when the `queue_entries` table is empty.

## Reset procedure

1. Stop the backend (the database file is locked while running).
2. Delete `frontend/backend/data/app.db`, `app.db-wal`, and `app.db-shm`.
3. Run `npm run setup` in `frontend/backend/`.
4. Start the backend.

The schema is recreated automatically on startup even without seeding, but seeding provides demo accounts and realistic data.

## Backup and maintenance

- Back up while the backend is stopped, or copy `app.db` plus the `-wal` and `-shm` files together if running.
- Use `PRAGMA integrity_check;` occasionally if the file has been copied around.
- The database grows with queue and departure history. Archive old departure records if the file becomes large on a long-running deployment.
- To migrate to PostgreSQL later, use `frontend/backend/prisma/schema.prisma` as the starting point and port the queries in `frontend/backend/src/config/db.js` and the controllers/services.
