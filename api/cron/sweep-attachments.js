// server/cron/sweep-attachments.ts
import "dotenv/config";

// server/database.ts
import mysql from "mysql2/promise";
function inList(values) {
  if (values.length === 0) return { clause: "(NULL)", values: [] };
  return { clause: `(${values.map(() => "?").join(",")})`, values: [...values] };
}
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
  const pool = mysql.createPool(poolOptions(url));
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

// server/blobStore.ts
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";
var WEB_ROOT_SEGMENTS = ["htdocs", "www", "public_html", "wwwroot", "public", "web", "httpdocs"];
function resolveStorageDir(raw) {
  const value = (raw ?? "").trim();
  if (!value) {
    throw new Error("LEAP_STORAGE_DIR is required. Point it at a directory outside the web document root.");
  }
  if (!path.isAbsolute(value)) {
    throw new Error("LEAP_STORAGE_DIR must be an absolute path; a relative path resolves inside the project.");
  }
  const resolved = path.resolve(value);
  const segments = resolved.split(/[\\/]+/).filter(Boolean).map((segment) => segment.toLowerCase());
  const offending = segments.find((segment) => WEB_ROOT_SEGMENTS.includes(segment));
  if (offending) {
    throw new Error(
      `LEAP_STORAGE_DIR must not sit inside a web document root (found "${offending}" in the path). Uploaded files there are served to anyone who can reach the web server.`
    );
  }
  const project = path.resolve(process.cwd());
  if (resolved === project || resolved.startsWith(project + path.sep)) {
    throw new Error("LEAP_STORAGE_DIR must not sit inside the project directory.");
  }
  return resolved;
}
function safeJoin(root, storagePath) {
  if (typeof storagePath !== "string" || !storagePath || path.isAbsolute(storagePath)) {
    throw new Error("Invalid blob path.");
  }
  const resolved = path.resolve(root, storagePath);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new Error("Blob path resolves outside the storage directory.");
  }
  return resolved;
}
function createBlobStore(storageDir) {
  const root = path.resolve(storageDir);
  return {
    async put(id, body) {
      const shard = id.replace(/[^0-9a-f]/gi, "").slice(0, 2).toLowerCase().padEnd(2, "0");
      const relative = path.posix.join(shard, `${id}.bin`);
      const target = safeJoin(root, relative);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, body);
      return relative;
    },
    async get(storagePath) {
      return readFile(safeJoin(root, storagePath));
    },
    async remove(storagePath) {
      await rm(safeJoin(root, storagePath), { force: true });
    }
  };
}
function createVercelBlobStore(token) {
  const client = () => import("@vercel/blob");
  const pathFor = (storagePath) => {
    if (typeof storagePath !== "string" || !storagePath || storagePath.startsWith("/") || storagePath.split("/").some((segment) => segment === ".." || segment === ".")) {
      throw new Error("Invalid blob path.");
    }
    return storagePath;
  };
  return {
    async put(id, body) {
      const shard = id.replace(/[^0-9a-f]/gi, "").slice(0, 2).toLowerCase().padEnd(2, "0");
      const relative = `${shard}/${id}.bin`;
      const { put } = await client();
      await put(relative, body, {
        access: "private",
        token,
        addRandomSuffix: false,
        // The disk store overwrites; a replaced profile photo re-puts under the same id.
        allowOverwrite: true,
        contentType: "application/octet-stream"
      });
      return relative;
    },
    async get(storagePath) {
      const { get } = await client();
      const result = await get(pathFor(storagePath), { access: "private", token });
      if (!result || result.statusCode !== 200) throw new Error("Blob not found.");
      return Buffer.from(await new Response(result.stream).arrayBuffer());
    },
    async remove(storagePath) {
      const { del } = await client();
      await del(pathFor(storagePath), { token }).catch(() => {
      });
    }
  };
}
function resolveBlobStore(env = process.env) {
  const token = env.BLOB_READ_WRITE_TOKEN?.trim();
  if (token) return createVercelBlobStore(token);
  return createBlobStore(resolveStorageDir(env.LEAP_STORAGE_DIR));
}

// server/program.ts
import express from "express";
import { z as z3 } from "zod";
import { Chess } from "chess.js";

// server/pdfScan.ts
var MAX_INFLATED_BYTES = 24 * 1024 * 1024;
var STREAM = Buffer.from("stream");
var ENDSTREAM = Buffer.from("endstream");

// server/security.ts
import { z as z2 } from "zod";

// src/utils/authValidation.ts
import { z } from "zod";
var PASSWORD_MIN_LENGTH = 9;
var PASSWORD_MAX_LENGTH = 128;
var accountNameSchema = z.string().trim().min(2).max(80).regex(/^[\p{L}\p{M}'’ -]+$/u);
var usernameSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,40}$/);
var accountEmailSchema = z.email().trim().toLowerCase().max(254);
var accountPhoneSchema = z.string().trim().max(24).refine((value) => value === "" || /^\+?[0-9() -]{7,24}$/.test(value));
var accountPasswordSchema = z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH).refine((value) => value.trim().length >= PASSWORD_MIN_LENGTH);

// server/security.ts
var citySchema = z2.enum(["Aleppo", "Damascus", "Homs", "Lattakia", "Tartus", "Hama", "Al-Hasakah", "Syria"]);
var passwordSchema = accountPasswordSchema;
var registrationSchema = z2.object({
  name: accountNameSchema,
  surname: accountNameSchema,
  username: usernameSchema,
  email: accountEmailSchema,
  password: passwordSchema,
  role: z2.enum(["leader", "trainer", "volunteer", "guest"]),
  city: citySchema,
  gender: z2.enum(["Male", "Female"]).optional(),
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
var text = (max) => z3.string().trim().min(1).max(max);
var optionalText = (max) => z3.string().trim().max(max).optional();
var date = z3.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const parsed = /* @__PURE__ */ new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, "Invalid calendar date.");
var city = z3.union([citySchema, z3.enum(["All Cities", "Online"])]);
var eventSchema = z3.object({
  title: text(160),
  description: z3.string().trim().max(5e3),
  date,
  time: optionalText(80),
  timeZone: optionalText(80),
  category: z3.enum(["Initiative Launch", "Training Session", "Spiritual Retreat", "Community Outreach", "Workshop", "Youth Seminar", "Leadership Forum", "Evaluation"]),
  city,
  location: text(240),
  initiativeId: optionalText(80),
  initiativeTitle: optionalText(160),
  status: z3.enum(["Upcoming", "Ongoing", "Completed", "Cancelled"]).default("Upcoming"),
  targetAudience: optionalText(500)
}).strict();
var initiativeSchema = z3.object({
  title: text(160),
  description: text(5e3),
  city: z3.union([citySchema, z3.literal("All Cities")]),
  category: text(160),
  startDate: date,
  targetCompletionDate: date,
  status: z3.enum(["Active", "Planning", "Completed", "On Hold"]).default("Planning"),
  progressPercentage: z3.number().int().min(0).max(100).default(0),
  keyObjectives: z3.array(text(500)).max(30).default([]),
  upcomingMilestones: z3.array(z3.object({ title: text(240), date, completed: z3.boolean() }).strict()).max(50).default([])
}).strict().refine((value) => value.targetCompletionDate >= value.startDate, { message: "Target date must not precede start date." });
var photoSchema = z3.object({ id: text(80), url: z3.url().refine((value) => /^https?:\/\//i.test(value), "Only HTTP(S) images are allowed."), title: optionalText(160), caption: optionalText(1e3) }).strict();
var pillarSchema = z3.object({ id: text(80), icon: text(80), title: text(160), description: text(1e3) }).strict();
var quoteSchema = z3.object({ id: text(80), quote: text(1e3), quoteAr: optionalText(1e3), author: text(160), authorAr: optionalText(160), category: text(160), categoryAr: optionalText(160), isBiblical: z3.boolean().optional() }).strict();
var settingsSchema = z3.object({
  videoUrl: z3.url().refine((value) => /^https:\/\//i.test(value), "Use an HTTPS video URL."),
  homeWelcomeTitle: optionalText(240),
  homeWelcomeSubtitle: optionalText(240),
  homeWelcomeMessage: optionalText(5e3),
  homeWelcomeTitleAr: optionalText(240),
  homeWelcomeSubtitleAr: optionalText(240),
  homeWelcomeMessageAr: optionalText(5e3),
  homePhotos: z3.array(photoSchema).max(20).optional(),
  currentLeadersOfTheMonth: z3.record(z3.string(), z3.string().uuid()).optional(),
  leaderOfTheMonthHistory: z3.array(z3.object({
    id: text(80),
    profileId: z3.string().uuid(),
    leaderName: text(160),
    city: citySchema,
    monthYear: text(80),
    isCurrent: z3.boolean(),
    citation: optionalText(1e3)
  }).strict()).max(120).optional(),
  aboutUs: z3.object({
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
    pillars: z3.array(pillarSchema).max(12)
  }).strict(),
  contactUs: z3.object({
    title: text(240),
    subtitle: text(500),
    description: text(3e3),
    email: z3.email().max(254),
    phoneWhatsapp: text(40),
    address: text(500),
    workingHours: text(500),
    chcWebsiteUrl: z3.url(),
    leapPublicUrl: z3.url()
  }).strict().optional(),
  defaultAvatarStyle: z3.enum(["minimal-silhouette", "slate-minimal", "modern-soft", "classic-outline", "abstract-geometric"]).optional(),
  leadershipGroups: z3.array(z3.string().regex(/^G\d{2,3}$/)).max(200).optional(),
  quotes: z3.array(quoteSchema).max(100).optional()
}).strict();
var durationSchema = z3.enum(["1_day", "3_days", "1_week", "1_month", "permanent"]);
var submissionSchema = z3.discriminatedUnion("kind", [
  z3.object({ kind: z3.literal("contact"), name: text(120), email: z3.email().max(254).optional(), subject: optionalText(200), message: text(5e3) }).strict(),
  z3.object({ kind: z3.enum(["resource_notify", "lobby_notify"]), email: z3.email().max(254) }).strict(),
  z3.object({ kind: z3.enum(["resource_suggestion", "lobby_suggestion"]), message: text(3e3) }).strict()
]);
var timeControlSchema = z3.enum(["none", "1m", "3m", "5m", "10m"]);
var colorPreferenceSchema = z3.enum(["white", "black", "random"]);
async function sweepUnboundAttachments(db, storage) {
  const stale = await db.query(
    "SELECT id,storage_path FROM attachments WHERE bound=FALSE AND created_at<UTC_TIMESTAMP(3) - INTERVAL 24 HOUR LIMIT 200"
  );
  if (!stale.rows.length) return 0;
  for (const row of stale.rows) if (row.storage_path) await storage.remove(row.storage_path).catch(() => {
  });
  const ids = inList(stale.rows.map((row) => row.id));
  await db.query(`DELETE FROM attachments WHERE bound=FALSE AND id IN ${ids.clause}`, ids.values);
  return stale.rows.length;
}

// server/cron.ts
import { timingSafeEqual } from "node:crypto";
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
  if (candidate.length !== expected.length || !timingSafeEqual(padded, expected)) {
    return deny(401, "Not authorized.");
  }
  return true;
}

// server/cron/sweep-attachments.ts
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
    const removed = await sweepUnboundAttachments(db, resolveBlobStore());
    console.log(JSON.stringify({ event: "cron.sweep_attachments", removed }));
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ removed }));
  } catch (error) {
    console.error(JSON.stringify({
      event: "cron.sweep_attachments.failed",
      errorName: error instanceof Error ? error.name : "UnknownError"
    }));
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "The sweep did not complete." }));
  }
}
export {
  handler as default
};
