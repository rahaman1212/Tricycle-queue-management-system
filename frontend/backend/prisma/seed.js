const bcrypt = require("bcryptjs");
const { initDb, run, get, transaction, nowIso, newId } = require("../src/config/db");

const DEFAULT_PASSWORD = "Admin@123";
const DRIVER_PASSWORD = "Driver@123";

function formatTime(date) {
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: true });
}

function daysAgo(days, hour = 9, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function upsertTerminal(stationName, stationLocation) {
  const existing = get("SELECT * FROM terminals WHERE stationName = ?", stationName);
  const now = nowIso();
  if (existing) {
    run("UPDATE terminals SET stationLocation = ?, updatedAt = ? WHERE id = ?", stationLocation, now, existing.id);
    return { ...existing, stationLocation };
  }
  const id = newId();
  run(
    "INSERT INTO terminals (id, stationName, stationLocation, isActive, createdAt, updatedAt) VALUES (?, ?, ?, 1, ?, ?)",
    id,
    stationName,
    stationLocation,
    now,
    now
  );
  return get("SELECT * FROM terminals WHERE id = ?", id);
}

function createAdmin({ fullName, email, phoneNumber, stationName }) {
  const terminal = get("SELECT * FROM terminals WHERE stationName = ?", stationName);
  const now = nowIso();
  let user = get("SELECT * FROM users WHERE email = ?", email);
  if (!user) {
    const id = newId();
    run(
      "INSERT INTO users (id, fullName, email, phoneNumber, passwordHash, role, isActive, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, 'ADMIN', 1, ?, ?)",
      id,
      fullName,
      email,
      phoneNumber,
      bcrypt.hashSync(DEFAULT_PASSWORD, 10),
      now,
      now
    );
    user = get("SELECT * FROM users WHERE id = ?", id);
  }
  let admin = get("SELECT * FROM administrators WHERE userId = ?", user.id);
  if (!admin) {
    run(
      "INSERT INTO administrators (id, userId, terminalId, permissions, createdAt) VALUES (?, ?, ?, ?, ?)",
      newId(),
      user.id,
      terminal.id,
      JSON.stringify(["manage_queue", "manage_departures", "view_reports", "manage_messages"]),
      now
    );
  } else {
    run("UPDATE administrators SET terminalId = ? WHERE id = ?", terminal.id, admin.id);
  }
  return user;
}

function createDriver({ fullName, email, phoneNumber, driverIdNumber, vehicleNumber, vehicleRegistrationNumber, vehicleColour, stationName }) {
  const terminal = get("SELECT * FROM terminals WHERE stationName = ?", stationName);
  const now = nowIso();
  let user = get("SELECT * FROM users WHERE email = ?", email);
  if (!user) {
    const id = newId();
    run(
      "INSERT INTO users (id, fullName, email, phoneNumber, passwordHash, role, isActive, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, 'DRIVER', 1, ?, ?)",
      id,
      fullName,
      email,
      phoneNumber,
      bcrypt.hashSync(DRIVER_PASSWORD, 10),
      now,
      now
    );
    user = get("SELECT * FROM users WHERE id = ?", id);
  }
  let driver = get("SELECT * FROM drivers WHERE userId = ?", user.id);
  if (!driver) {
    const id = newId();
    run(
      "INSERT INTO drivers (id, userId, driverIdNumber, vehicleNumber, vehicleRegistrationNumber, vehicleColour, vehicleType, identityVerified, terminalId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, 'Tricycle', 1, ?, ?, ?)",
      id,
      user.id,
      driverIdNumber,
      vehicleNumber,
      vehicleRegistrationNumber,
      vehicleColour,
      terminal.id,
      now,
      now
    );
    driver = get("SELECT * FROM drivers WHERE id = ?", id);
  }
  return { user, driver, terminal };
}

function main(options = {}) {
  initDb();
  const log = options.silent ? () => {} : (...args) => console.log(...args);
  log("Seeding Yellow-Yellow queue management system...");

  const kejetia = upsertTerminal("Kejetia Central Terminal", "Kumasi, Ashanti Region");
  const circle = upsertTerminal("Circle Odawna Terminal", "Accra, Greater Accra Region");
  const takoradi = upsertTerminal("Takoradi Market Circle Terminal", "Takoradi, Western Region");

  let superUser = get("SELECT * FROM users WHERE email = ?", "superadmin@yellowyellow.com");
  if (!superUser) {
    const id = newId();
    const now = nowIso();
    run(
      "INSERT INTO users (id, fullName, email, phoneNumber, passwordHash, role, isActive, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, 'SUPER_ADMIN', 1, ?, ?)",
      id,
      "System Administrator",
      "superadmin@yellowyellow.com",
      "0200000000",
      bcrypt.hashSync(DEFAULT_PASSWORD, 10),
      now,
      now
    );
    superUser = get("SELECT * FROM users WHERE id = ?", id);
  }
  if (!get("SELECT * FROM administrators WHERE userId = ?", superUser.id)) {
    run(
      "INSERT INTO administrators (id, userId, terminalId, permissions, createdAt) VALUES (?, ?, ?, ?, ?)",
      newId(),
      superUser.id,
      kejetia.id,
      JSON.stringify(["*"]),
      nowIso()
    );
  }

  createAdmin({ fullName: "Kofi Asante", email: "kejetia@yellowyellow.com", phoneNumber: "0201111111", stationName: "Kejetia Central Terminal" });
  createAdmin({ fullName: "Adjoa Mensimah", email: "circle@yellowyellow.com", phoneNumber: "0202222222", stationName: "Circle Odawna Terminal" });
  createAdmin({ fullName: "Esi Quansah", email: "takoradi@yellowyellow.com", phoneNumber: "0203333333", stationName: "Takoradi Market Circle Terminal" });

  const kwame = createDriver({ fullName: "Kwame Mensah", email: "kwame@example.com", phoneNumber: "0244000001", driverIdNumber: "YY-001", vehicleNumber: "YY-4521", vehicleRegistrationNumber: "GR-1234-22", vehicleColour: "Yellow", stationName: "Kejetia Central Terminal" });
  const ama = createDriver({ fullName: "Ama Owusu", email: "ama@example.com", phoneNumber: "0244000002", driverIdNumber: "YY-002", vehicleNumber: "YY-8890", vehicleRegistrationNumber: "AS-5566-21", vehicleColour: "Yellow", stationName: "Circle Odawna Terminal" });
  const yaw = createDriver({ fullName: "Yaw Boateng", email: "yaw@example.com", phoneNumber: "0244000003", driverIdNumber: "YY-003", vehicleNumber: "YY-1123", vehicleRegistrationNumber: "WR-7788-20", vehicleColour: "Yellow", stationName: "Takoradi Market Circle Terminal" });

  const fillers = [
    { fullName: "Kojo Antwi", email: "kojo@example.com", phoneNumber: "0244000004", driverIdNumber: "YY-004", vehicleNumber: "YY-3311", vehicleRegistrationNumber: "GR-9001-23", stationName: "Kejetia Central Terminal" },
    { fullName: "Abena Sarpong", email: "abena@example.com", phoneNumber: "0244000005", driverIdNumber: "YY-005", vehicleNumber: "YY-6622", vehicleRegistrationNumber: "GR-9002-23", stationName: "Kejetia Central Terminal" },
    { fullName: "Fiifi Arthur", email: "fiifi@example.com", phoneNumber: "0244000006", driverIdNumber: "YY-006", vehicleNumber: "YY-9933", vehicleRegistrationNumber: "GR-9003-23", stationName: "Kejetia Central Terminal" },
    { fullName: "Akosua Darko", email: "akosua@example.com", phoneNumber: "0244000007", driverIdNumber: "YY-007", vehicleNumber: "YY-2244", vehicleRegistrationNumber: "AS-9004-23", stationName: "Circle Odawna Terminal" },
  ];
  const fillerDrivers = fillers.map((f) => createDriver({ ...f, vehicleColour: "Yellow" }));

  const queueCount = get("SELECT COUNT(*) AS c FROM queue_entries").c;
  if (queueCount === 0) {
    log("Creating demo queue and departure history...");
    const waiting = [
      { d: kwame, terminal: kejetia },
      { d: fillerDrivers[0], terminal: kejetia },
      { d: fillerDrivers[1], terminal: kejetia },
      { d: fillerDrivers[2], terminal: kejetia },
      { d: ama, terminal: circle },
      { d: fillerDrivers[3], terminal: circle },
      { d: yaw, terminal: takoradi },
    ];

    const counters = {};
    transaction(() => {
      waiting.forEach((entry, i) => {
        const { d, terminal } = entry;
        counters[terminal.id] = (counters[terminal.id] || 0) + 1;
        const joined = new Date(Date.now() - (waiting.length - i) * 7 * 60000 - 5 * 60000);
        run(
          "INSERT INTO queue_entries (id, driverId, terminalId, queueNumber, queuePosition, dateQueued, timeQueued, status, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, 'WAITING', ?, ?)",
          newId(),
          d.driver.id,
          terminal.id,
          counters[terminal.id],
          counters[terminal.id],
          joined.toISOString(),
          formatTime(joined),
          joined.toISOString(),
          joined.toISOString()
        );
      });

      const drivers = [kwame, ama, yaw, ...fillerDrivers];
      let seed = 1;
      for (let day = 1; day <= 14; day++) {
        const terminalCycle = [kejetia, circle, takoradi];
        const perDay = 2 + (day % 3);
        for (let k = 0; k < perDay; k++) {
          const terminal = terminalCycle[(day + k) % terminalCycle.length];
          const d = drivers[(day + k) % drivers.length];
          counters[terminal.id] = (counters[terminal.id] || 0) + 1;
          const joined = daysAgo(day, 7 + (k % 5), (k * 13) % 60);
          const waited = 15 + ((seed * 17) % 70);
          const departed = new Date(joined.getTime() + waited * 60000);
          const qeId = newId();
          run(
            "INSERT INTO queue_entries (id, driverId, terminalId, queueNumber, queuePosition, dateQueued, timeQueued, status, createdAt, updatedAt) VALUES (?, ?, ?, ?, 1, ?, ?, 'DEPARTED', ?, ?)",
            qeId,
            d.driver.id,
            terminal.id,
            counters[terminal.id],
            joined.toISOString(),
            formatTime(joined),
            joined.toISOString(),
            joined.toISOString()
          );
          run(
            "INSERT INTO departure_records (id, queueEntryId, driverId, terminalId, departureDate, departureTime, waitingDuration, destination, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            newId(),
            qeId,
            d.driver.id,
            terminal.id,
            departed.toISOString(),
            formatTime(departed),
            waited,
            ["Asafo Market", "Adum", "Circle", "Madina", "Airport", "Market Circle"][seed % 6],
            departed.toISOString()
          );
          seed++;
        }
      }

      [kwame, ama, yaw].forEach((d) => {
        run(
          "INSERT INTO notifications (id, userId, title, message, isRead, createdAt) VALUES (?, ?, ?, ?, 0, ?)",
          newId(),
          d.user.id,
          "Welcome to Yellow-Yellow",
          "Your account is ready. Confirm your vehicle identity and join your terminal queue.",
          nowIso()
        );
      });
    });
  }

  log("Seed complete.");
  log("Super admin: superadmin@yellowyellow.com / Admin@123");
  log("Kejetia admin: kejetia@yellowyellow.com / Admin@123 (or station name + password)");
  log("Demo drivers: kwame@example.com / Driver@123, ama@example.com, yaw@example.com");
}

if (require.main === module) {
  main();
}

module.exports = { seed: main };
