# User Guide

This guide walks through the Yellow-Yellow system from the perspective of a driver, an administrator, and a visitor. It assumes the app is running at <http://localhost:5173> and the demo database has been seeded.

## 1. Public website

### Home page

- Hero section and platform overview.
- **Terminals** section shows each terminal with its current waiting count.
- Select **View queue** on a terminal to see a read-only preview (vehicle numbers, positions, waiting times).
- **Contact** form sends a message directly to the administrator inbox.
- Links to driver registration and sign-in are available in the navigation.

### Register as a driver

1. Open **Register**.
2. Enter full name, phone number, email, driver ID number, password, and confirmation.
3. Password rules: at least 8 characters, including a letter and a number.
4. Submit. You are redirected to sign in.

### Driver sign-in

1. Open **Driver login**.
2. Enter your email or phone number and password.
3. If MFA is enabled for your account, enter the 6-digit code. In development the code is shown on screen.
4. On success you land on the driver dashboard.

### Administrator sign-in

1. Open **Admin login**.
2. Enter an administrator email **or** a station name (for example `Kejetia Central Terminal`).
3. Enter the password and sign in.
4. Super administrators must use their email address.

### Forgot password

1. Open **Forgot password**.
2. Enter your email or phone number.
3. In development the reset form is filled with a token automatically; set a new password and submit.

---

## 2. Driver walkthrough

### Confirm vehicle identity (first visit)

Before joining a queue you must confirm your tricycle details:

1. From the dashboard banner, choose **Confirm identity** (or open **Identity**).
2. Enter:
   - Yellow-Yellow vehicle number
   - Vehicle registration number (unique per tricycle)
   - Vehicle colour
   - Vehicle type
   - Operating terminal
3. Submit. The dashboard banner disappears and queue actions unlock.

### Dashboard

Shows:

- Current queue position and how many drivers are ahead.
- Total times queued, total departures, and average waiting time.
- Current queue status and live waiting duration.
- Driver profile and vehicle summary.
- A live table of drivers ahead of you.
- Quick links to queue, departures, notifications, and settings.

The dashboard refreshes automatically and updates in real time when the queue changes.

### Join a queue

1. Open **Queue**.
2. If you are not queued, choose **Join Queue**.
3. Select the terminal you are operating from. You can only hold one active entry.
4. Confirm. You receive the next queue number and position.

While queued you can:

- See your position, queue number, and waiting time.
- See the full list of waiting drivers at your terminal.
- Choose **Depart** to record a departure.
- Choose **Leave queue** to cancel your entry (this is logged).

### Record a departure

1. Open **Departures** (or choose **Depart** from the queue page).
2. Optionally enter a destination.
3. Confirm. The system:
   - marks your queue entry `DEPARTED`,
   - creates a permanent departure record with your waiting duration,
   - recalculates the positions of drivers behind you,
   - sends you a notification,
   - updates admin dashboards in real time.

Your departure history appears in a table below.

### Notifications

Open **Notifications** to see queue and account updates. You can filter unread items, mark one or all as read, and delete notifications.

### Settings

- Update name, phone number, and email.
- Change your password (requires the current password).
- Enable or disable MFA (requires your password).
- Review identity and terminal details, and open the privacy/terms page.

---

## 3. Administrator walkthrough

### Dashboard

The landing page shows your terminal scope (or all terminals for a super administrator):

- Total registered drivers, currently queued, total departures, and unique drivers today.
- Average waiting time and total queue entries.
- Unread message count.
- A live queue snapshot and recent departures.
- Quick actions to manage the queue and departures.

### Drivers

1. Open **Drivers**.
2. Use the search box for name, driver ID, phone, vehicle number, registration, or terminal.
3. Filter by status (`Waiting`, `Departed`, `Idle`) and by terminal (super admin), and optionally by last queued date.
4. Sort by name, driver ID, created date, or last queued.
5. Choose a driver row to open their detail: vehicle details, queue history, and departure history.
6. Use **Export CSV** to download the driver directory.

> **Clear page** resets search, filters, and sorting only. It never deletes records.

### Queue management

1. Open **Queue**.
2. Filter by terminal (super admin), search, or leave all filters open.
3. Review live queue positions with waiting durations.
4. Use the reorder icon on a row to:
   - enter a new position,
   - provide a required reason,
   - save.
5. Use the remove icon to cancel a waiting entry, with a reason.
6. Use **Export CSV** for the live queue.

Every adjustment and removal is recorded in **Audit logs** and pushed to connected clients in real time. Out-of-range positions are clamped to the valid queue range.

### Departures

1. Open **Departures**.
2. Search by driver, vehicle, or destination.
3. Filter by a single departure date or a `From` / `To` range.
4. Page through results and export CSV.

Historical departure records are permanent and are not affected by clearing filters.

### Data analysis

1. Open **Analysis**.
2. Choose **Daily**, **Weekly**, **Monthly**, or **Custom range**.
3. For daily/weekly/monthly, pick the analysis date; for custom, choose start and end dates.
4. Review:
   - Queue entries, departures, unique drivers, and average waiting time.
   - Peak queue hour and busiest day.
   - Live currently-queued count (daily view).
   - Queue entries vs. departures trend.
   - Terminal share pie chart and terminal performance bars.
   - Daily breakdown table.
5. Use **Export report** to download departure data.

All figures are computed from the database for the selected period and your terminal scope.

### Messages

1. Open **Messages**.
2. Search by sender, phone, email, or content.
3. Filter unread or read.
4. Choose **Read message** to open the full submission (this marks it read automatically).
5. Mark messages read or unread as needed.

### Create administrator account

1. Open **Create account**.
2. Enter the administrator's name, phone, email, and password.
3. As a super administrator, either:
   - select an existing terminal, or
   - choose **New terminal**, then provide a station name and location.
4. Terminal administrators can only create accounts for their own terminal.
5. Submit. The new administrator receives the default permissions: manage queue, manage departures, view reports, and manage messages.
6. Share credentials securely; new administrators should change their password after first login.

### Audit logs

1. Open **Audit logs**.
2. Review date/time, administrator, action, entity, previous and new values, reason, and terminal.
3. Filter by terminal (super admin) and choose the page size.

Audit entries are append-only and are never edited or deleted by the application.

---

## 4. Suggested end-to-end demo

1. Sign in as `kejetia@yellowyellow.com` / `Admin@123` and open the dashboard.
2. In a second browser profile, sign in as `kwame@example.com` / `Driver@123`.
3. As the driver, leave and rejoin the Kejetia queue.
4. Watch the admin **Queue** page update live over Socket.IO.
5. As the admin, reorder a driver to position 1 with a reason; check **Audit logs**.
6. As the driver, record a departure with a destination.
7. As the admin, confirm the departure in **Departures** and refresh **Analysis**.
8. Submit the public contact form, then read the message in the admin inbox.
9. As the super administrator (`superadmin@yellowyellow.com`), create an administrator for an existing or new terminal.

## 5. Tips and rules

- A driver can hold only one active queue entry at a time.
- Vehicle identity must be confirmed before joining a queue.
- Queue positions are recalculated automatically after every departure, cancellation, or manual adjustment.
- Clearing filters never deletes data. Historical queue and departure records are preserved.
- Stop the backend before deleting the database file to reset the demo.
- Demo passwords: `Admin@123` for administrators, `Driver@123` for drivers.
