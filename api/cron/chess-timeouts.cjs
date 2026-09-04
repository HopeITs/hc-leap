"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// server/cron/chess-timeouts.ts
var chess_timeouts_exports = {};
__export(chess_timeouts_exports, {
  default: () => handler
});
module.exports = __toCommonJS(chess_timeouts_exports);
var import_config = require("dotenv/config");

// server/database.ts
var import_promise = __toESM(require("mysql2/promise"), 1);
var SESSION_SETUP = [
  "SET SESSION sql_mode='STRICT_ALL_TABLES,NO_ENGINE_SUBSTITUTION,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO'",
  "SET SESSION time_zone='+00:00'",
  "SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED"
];
function resolveDatabaseCa(raw) {
  const value = (raw ?? "").trim();
  if (!value) return void 0;
  if (value.includes("-----BEGIN")) return value;
  const decoded = Buffer.from(value, "base64").toString("utf8");
  if (!decoded.includes("-----BEGIN")) {
    throw new Error("DATABASE_CA_CERT must be a PEM certificate, either raw or base64-encoded.");
  }
  return decoded;
}
function poolOptions(url, env = process.env) {
  const parsed = new URL(url);
  const loopback = ["localhost", "127.0.0.1", "::1"].includes(parsed.hostname);
  const ca = resolveDatabaseCa(env.DATABASE_CA_CERT);
  return {
    uri: url,
    // Every query acquires its own connection, so pool pressure tracks request rate
    // rather than concurrent user count. 16 suits a single host; raise it with the
    // database server's own max_connections in mind, not just the app's load.
    connectionLimit: Math.min(64, Math.max(4, Number(env.DATABASE_POOL_SIZE ?? 16))),
    connectTimeout: 5e3,
    waitForConnections: true,
    // Widening the parser to multiple statements would turn any injection into a
    // second statement. It stays off.
    multipleStatements: false,
    timezone: "Z",
    dateStrings: false,
    supportBigNumbers: true,
    bigNumberStrings: true,
    // TINYINT(1) is the boolean storage for is_owner, bound and is_reaction.
    typeCast: (field, next) => {
      if (field.type === "TINY" && field.length === 1) {
        const value = field.string();
        return value === null ? null : value === "1";
      }
      return next();
    },
    ...loopback ? {} : { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true, ...ca ? { ca } : {} } }
  };
}
async function applySessionSetup(rawConnection) {
  const connection = rawConnection.promise();
  const pending = SESSION_SETUP.map((statement) => connection.query(statement));
  await Promise.all(pending);
}
function handleNewConnection(raw, sessionReady, log = (message, detail) => console.error(message, detail)) {
  const ready = applySessionSetup(raw).catch((error) => {
    try {
      raw.destroy();
    } catch {
    }
    log(
      "mysql2 pool: failed to configure a new connection's session state; the connection was destroyed.",
      error instanceof Error ? error.message : String(error)
    );
    throw error;
  });
  sessionReady.set(raw, ready);
  ready.catch(() => {
  });
}
async function runTransactionBody(connection, operation) {
  await connection.beginTransaction();
  try {
    const result = await operation();
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      if (error && typeof error === "object") {
        try {
          error.cause = rollbackError;
        } catch {
        }
      }
    }
    throw error;
  }
}
async function openDatabase(options = {}) {
  const url = options.url;
  if (!url) throw new Error("DATABASE_URL is required. There is no embedded database fallback.");
  const pool = import_promise.default.createPool(poolOptions(url));
  const sessionReady = /* @__PURE__ */ new WeakMap();
  pool.on("connection", (connection) => {
    handleNewConnection(connection, sessionReady);
  });
  const runOn = async (connection, sql, values = []) => {
    const [rows] = await connection.execute(sql, values);
    return { rows: Array.isArray(rows) ? rows : [] };
  };
  const withSessionReadyConnection = async (operation) => {
    const connection = await pool.getConnection();
    try {
      const core = connection.connection;
      if (core) await sessionReady.get(core);
      return await operation(connection);
    } finally {
      connection.release();
    }
  };
  return {
    query: (sql, values = []) => withSessionReadyConnection((connection) => runOn(connection, sql, values)),
    transaction(operation) {
      return withSessionReadyConnection(
        (connection) => runTransactionBody(connection, () => operation({
          query: (sql, values = []) => runOn(connection, sql, values)
        }))
      );
    },
    close: () => pool.end()
  };
}

// server/program.ts
var import_express = __toESM(require("express"), 1);
var import_zod3 = require("zod");
var import_chess = require("chess.js");

// server/pdfScan.ts
var MAX_INFLATED_BYTES = 24 * 1024 * 1024;
var STREAM = Buffer.from("stream");
var ENDSTREAM = Buffer.from("endstream");

// server/security.ts
var import_zod2 = require("zod");

// src/utils/authValidation.ts
var import_zod = require("zod");
var PASSWORD_MIN_LENGTH = 9;
var PASSWORD_MAX_LENGTH = 128;
var accountNameSchema = import_zod.z.string().trim().min(2).max(80).regex(/^[\p{L}\p{M}'’ -]+$/u);
var usernameSchema = import_zod.z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,40}$/);
var accountEmailSchema = import_zod.z.email().trim().toLowerCase().max(254);
var accountPhoneSchema = import_zod.z.string().trim().max(24).refine((value) => value === "" || /^\+?[0-9() -]{7,24}$/.test(value));
var accountPasswordSchema = import_zod.z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH).refine((value) => value.trim().length >= PASSWORD_MIN_LENGTH);

// server/security.ts
var citySchema = import_zod2.z.enum(["Aleppo", "Damascus", "Homs", "Lattakia", "Tartus", "Hama", "Al-Hasakah", "Syria"]);
var passwordSchema = accountPasswordSchema;
var registrationSchema = import_zod2.z.object({
  name: accountNameSchema,
  surname: accountNameSchema,
  username: usernameSchema,
  email: accountEmailSchema,
  password: passwordSchema,
  role: import_zod2.z.enum(["leader", "trainer", "volunteer", "guest"]),
  city: citySchema,
  gender: import_zod2.z.enum(["Male", "Female"]).optional(),
  mobileWhatsapp: accountPhoneSchema.optional()
}).strict();
var MAX_CONCURRENT_HASHES = Math.min(8, Math.max(1, Number(process.env.AUTH_HASH_CONCURRENCY ?? 2)));

// server/accounts.ts
var IDLE_TIMEOUT_MINUTES = Math.min(480, Math.max(5, Number(process.env.SESSION_IDLE_MINUTES ?? 60)));

// server/program.ts
var MAX_ATTACHMENT_BYTES = Math.min(
  5 * 1024 * 1024,
  Math.max(256 * 1024, Number(process.env.MAX_ATTACHMENT_BYTES ?? 5 * 1024 * 1024))
);
var text = (max) => import_zod3.z.string().trim().min(1).max(max);
var optionalText = (max) => import_zod3.z.string().trim().max(max).optional();
var date = import_zod3.z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const parsed = /* @__PURE__ */ new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, "Invalid calendar date.");
var city = import_zod3.z.union([citySchema, import_zod3.z.enum(["All Cities", "Online"])]);
var eventSchema = import_zod3.z.object({
  title: text(160),
  description: import_zod3.z.string().trim().max(5e3),
  date,
  time: optionalText(80),
  timeZone: optionalText(80),
  category: import_zod3.z.enum(["Initiative Launch", "Training Session", "Spiritual Retreat", "Community Outreach", "Workshop", "Youth Seminar", "Leadership Forum", "Evaluation"]),
  city,
  location: text(240),
  initiativeId: optionalText(80),
  initiativeTitle: optionalText(160),
  status: import_zod3.z.enum(["Upcoming", "Ongoing", "Completed", "Cancelled"]).default("Upcoming"),
  targetAudience: optionalText(500)
}).strict();
var initiativeSchema = import_zod3.z.object({
  title: text(160),
  description: text(5e3),
  city: import_zod3.z.union([citySchema, import_zod3.z.literal("All Cities")]),
  category: text(160),
  startDate: date,
  targetCompletionDate: date,
  status: import_zod3.z.enum(["Active", "Planning", "Completed", "On Hold"]).default("Planning"),
  progressPercentage: import_zod3.z.number().int().min(0).max(100).default(0),
  keyObjectives: import_zod3.z.array(text(500)).max(30).default([]),
  upcomingMilestones: import_zod3.z.array(import_zod3.z.object({ title: text(240), date, completed: import_zod3.z.boolean() }).strict()).max(50).default([])
}).strict().refine((value) => value.targetCompletionDate >= value.startDate, { message: "Target date must not precede start date." });
var photoSchema = import_zod3.z.object({ id: text(80), url: import_zod3.z.url().refine((value) => /^https?:\/\//i.test(value), "Only HTTP(S) images are allowed."), title: optionalText(160), caption: optionalText(1e3) }).strict();
var pillarSchema = import_zod3.z.object({ id: text(80), icon: text(80), title: text(160), description: text(1e3) }).strict();
var quoteSchema = import_zod3.z.object({ id: text(80), quote: text(1e3), quoteAr: optionalText(1e3), author: text(160), authorAr: optionalText(160), category: text(160), categoryAr: optionalText(160), isBiblical: import_zod3.z.boolean().optional() }).strict();
var settingsSchema = import_zod3.z.object({
  videoUrl: import_zod3.z.url().refine((value) => /^https:\/\//i.test(value), "Use an HTTPS video URL."),
  homeWelcomeTitle: optionalText(240),
  homeWelcomeSubtitle: optionalText(240),
  homeWelcomeMessage: optionalText(5e3),
  homeWelcomeTitleAr: optionalText(240),
  homeWelcomeSubtitleAr: optionalText(240),
  homeWelcomeMessageAr: optionalText(5e3),
  homePhotos: import_zod3.z.array(photoSchema).max(20).optional(),
  currentLeadersOfTheMonth: import_zod3.z.record(import_zod3.z.string(), import_zod3.z.string().uuid()).optional(),
  leaderOfTheMonthHistory: import_zod3.z.array(import_zod3.z.object({
    id: text(80),
    profileId: import_zod3.z.string().uuid(),
    leaderName: text(160),
    city: citySchema,
    monthYear: text(80),
    isCurrent: import_zod3.z.boolean(),
    citation: optionalText(1e3)
  }).strict()).max(120).optional(),
  aboutUs: import_zod3.z.object({
    heroTitle: text(240),
    heroSubtitle: text(1e3),
    programBriefTitle: text(240),
    programBriefText: text(5e3),
    growthTitle: text(240),
    growthText: text(5e3),
    philosophyQuote: text(5e3),
    platformTitle: text(240),
    platformText: text(5e3),
    objectiveTitle: text(240),
    objectiveText: text(5e3),
    pillars: import_zod3.z.array(pillarSchema).max(12)
  }).strict(),
  contactUs: import_zod3.z.object({
    title: text(240),
    subtitle: text(500),
    description: text(3e3),
    email: import_zod3.z.email().max(254),
    phoneWhatsapp: text(40),
    address: text(500),
    workingHours: text(500),
    chcWebsiteUrl: import_zod3.z.url(),
    leapPublicUrl: import_zod3.z.url()
  }).strict().optional(),
  defaultAvatarStyle: import_zod3.z.enum(["minimal-silhouette", "slate-minimal", "modern-soft", "classic-outline", "abstract-geometric"]).optional(),
  leadershipGroups: import_zod3.z.array(import_zod3.z.string().regex(/^G\d{2,3}$/)).max(200).optional(),
  quotes: import_zod3.z.array(quoteSchema).max(100).optional()
}).strict();
var durationSchema = import_zod3.z.enum(["1_day", "3_days", "1_week", "1_month", "permanent"]);
var submissionSchema = import_zod3.z.discriminatedUnion("kind", [
  import_zod3.z.object({ kind: import_zod3.z.literal("contact"), name: text(120), email: import_zod3.z.email().max(254).optional(), subject: optionalText(200), message: text(5e3) }).strict(),
  import_zod3.z.object({ kind: import_zod3.z.enum(["resource_notify", "lobby_notify"]), email: import_zod3.z.email().max(254) }).strict(),
  import_zod3.z.object({ kind: import_zod3.z.enum(["resource_suggestion", "lobby_suggestion"]), message: text(3e3) }).strict()
]);
var timeControlSchema = import_zod3.z.enum(["none", "1m", "3m", "5m", "10m"]);
var colorPreferenceSchema = import_zod3.z.enum(["white", "black", "random"]);
var CHESS_TIMEOUT_PREDICATE = `status='active' AND last_move_at IS NOT NULL AND time_control<>'none'
  AND ((turn='w' AND white_remaining_ms<=TIMESTAMPDIFF(MICROSECOND,last_move_at,UTC_TIMESTAMP(3))/1000)
    OR (turn='b' AND black_remaining_ms<=TIMESTAMPDIFF(MICROSECOND,last_move_at,UTC_TIMESTAMP(3))/1000))`;
async function sweepChessTimeouts(db, onCompleted) {
  const due = await db.query(`SELECT id FROM chess_rooms WHERE ${CHESS_TIMEOUT_PREDICATE}`);
  let completed = 0;
  for (const row of due.rows) {
    await db.query(`UPDATE chess_rooms SET status='completed',winner=CASE turn WHEN 'w' THEN 'b' ELSE 'w' END,end_reason='timeout',revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=UTC_TIMESTAMP(3) WHERE id=? AND ${CHESS_TIMEOUT_PREDICATE}`, [row.id]);
    completed++;
    if (onCompleted) await onCompleted(row.id);
  }
  return completed;
}

// server/cron.ts
var import_node_crypto = require("node:crypto");
function authorizeCron(req, res) {
  const deny = (status, message) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: message }));
    return false;
  };
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    console.error(JSON.stringify({ event: "cron.unconfigured" }));
    return deny(503, "Scheduled tasks are not configured.");
  }
  const header = req.headers.authorization ?? "";
  const offered = header.startsWith("Bearer ") ? header.slice(7) : "";
  const expected = Buffer.from(secret);
  const candidate = Buffer.from(offered);
  const padded = Buffer.alloc(expected.length);
  candidate.copy(padded, 0, 0, Math.min(candidate.length, expected.length));
  if (candidate.length !== expected.length || !(0, import_node_crypto.timingSafeEqual)(padded, expected)) {
    return deny(401, "Not authorized.");
  }
  return true;
}

// server/cron/chess-timeouts.ts
var cached;
var database = (url) => cached ??= openDatabase({ url }).catch((error) => {
  cached = void 0;
  throw error;
});
async function handler(req, res) {
  if (!authorizeCron(req, res)) return;
  const url = process.env.DATABASE_URL;
  if (!url) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: "DATABASE_URL is not configured." }));
    return;
  }
  try {
    const db = await database(url);
    const completed = await sweepChessTimeouts(db);
    console.log(JSON.stringify({ event: "cron.chess_timeouts", completed }));
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ completed }));
  } catch (error) {
    console.error(JSON.stringify({
      event: "cron.chess_timeouts.failed",
      errorName: error instanceof Error ? error.name : "UnknownError"
    }));
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "The sweep did not complete." }));
  }
}
