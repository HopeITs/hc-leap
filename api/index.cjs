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

// server/serverlessApp.ts
var serverlessApp_exports = {};
__export(serverlessApp_exports, {
  default: () => handler
});
module.exports = __toCommonJS(serverlessApp_exports);
var import_config = require("dotenv/config");

// server/app.ts
var import_express5 = __toESM(require("express"), 1);
var import_promises2 = require("node:fs/promises");

// server/web.ts
var import_express = __toESM(require("express"), 1);
var import_node_path = __toESM(require("node:path"), 1);
var import_helmet = __toESM(require("helmet"), 1);
var import_compression = __toESM(require("compression"), 1);
function parseTrustProxy(raw) {
  const value = Number(raw ?? 0);
  if (!Number.isInteger(value) || value < 0 || value > 10) {
    throw new Error("APP_TRUST_PROXY must be an integer hop count between 0 and 10, not a boolean.");
  }
  return value;
}
var CREDENTIAL_FILE = /^\.?(.*_)?(password|passwd|secret|credentials?|token)([._-].*)?(\.txt|\.json|\.env|\.key|\.pem)?$/i;
var WEB_ROOT_SEGMENTS = /* @__PURE__ */ new Set(["htdocs", "www", "public_html", "wwwroot", "httpdocs"]);
function findExposedSecrets(projectDir, entries2) {
  const segments = import_node_path.default.resolve(projectDir).split(/[\\/]+/).filter(Boolean).map((part) => part.toLowerCase());
  if (!segments.some((segment) => WEB_ROOT_SEGMENTS.has(segment))) return [];
  return entries2.filter((name) => name !== ".env.example" && CREDENTIAL_FILE.test(name));
}
function securityHeaders(production) {
  return (0, import_helmet.default)({
    strictTransportSecurity: production ? void 0 : false,
    contentSecurityPolicy: production ? { directives: {
      // Fonts are self-hosted, so no third-party font origins are permitted at all.
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      fontSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "blob:", "https://images.unsplash.com"],
      connectSrc: ["'self'"],
      frameSrc: ["'self'", "blob:", "https://www.youtube.com", "https://www.youtube-nocookie.com"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"]
    } } : false
  });
}

// server/database.ts
var import_promise = __toESM(require("mysql2/promise"), 1);
function parseJson(value) {
  return typeof value === "string" ? JSON.parse(value) : value;
}
function inList(values) {
  if (values.length === 0) return { clause: "(NULL)", values: [] };
  return { clause: `(${values.map(() => "?").join(",")})`, values: [...values] };
}
function isDuplicateKeyError(error) {
  return error?.errno === 1062;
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

// server/api.ts
var import_express4 = __toESM(require("express"), 1);
var import_express_rate_limit = require("express-rate-limit");
var import_zod6 = require("zod");

// server/logging.ts
var import_node_crypto = require("node:crypto");
var defaultLogger = (entry) => {
  const line = JSON.stringify(entry);
  if (entry.event === "request.failed") console.error(line);
  else console.log(line);
};
function routeTemplate(path3) {
  return path3.replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "/:id").replace(/\/\d+/g, "/:n");
}
function requestLogging(logger = defaultLogger) {
  return (req, res, next) => {
    const requestId = (0, import_node_crypto.randomUUID)();
    req.requestId = requestId;
    res.setHeader("X-Request-Id", requestId);
    const started = process.hrtime.bigint();
    res.on("finish", () => {
      const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
      logger({
        event: res.statusCode >= 500 ? "request.failed" : "request.completed",
        requestId,
        method: req.method,
        path: routeTemplate(req.path),
        status: res.statusCode,
        durationMs: Math.round(durationMs * 100) / 100,
        actorId: req.actorId
      });
    });
    next();
  };
}

// server/accounts.ts
var import_node_crypto3 = require("node:crypto");

// server/security.ts
var import_node_crypto2 = require("node:crypto");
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
var HttpError = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
};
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
var MAX_QUEUE_DEPTH = 120;
var activeHashes = 0;
var waiting = [];
async function acquireHashSlot() {
  if (activeHashes < MAX_CONCURRENT_HASHES) {
    activeHashes++;
    return;
  }
  if (waiting.length >= MAX_QUEUE_DEPTH) {
    throw new HttpError(429, "Authentication is busy. Please retry shortly.");
  }
  await new Promise((resolve) => waiting.push(resolve));
  activeHashes++;
}
function releaseHashSlot() {
  activeHashes--;
  waiting.shift()?.();
}
async function derive(password, salt) {
  await acquireHashSlot();
  try {
    return await new Promise((resolve, reject) => {
      (0, import_node_crypto2.scrypt)(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 }, (error, key) => error ? reject(error) : resolve(key));
    });
  } finally {
    releaseHashSlot();
  }
}
async function hashPassword(password) {
  const salt = (0, import_node_crypto2.randomBytes)(24).toString("hex");
  return `scrypt-v1$${salt}$${(await derive(password, salt)).toString("hex")}`;
}
async function verifyPassword(password, stored) {
  const [version, salt, key] = (stored ?? "").split("$");
  const valid = version === "scrypt-v1" && /^[a-f0-9]{48}$/.test(salt ?? "") && /^[a-f0-9]{128}$/.test(key ?? "");
  const candidate = await derive(password, valid ? salt : "000000000000000000000000000000000000000000000000");
  return valid && (0, import_node_crypto2.timingSafeEqual)(candidate, Buffer.from(key, "hex"));
}
var hashToken = (token) => (0, import_node_crypto2.createHash)("sha256").update(token).digest("hex");
var cookieName = (production) => production ? "__Host-leap_session" : "leap_session_dev";
function requestToken(req, production) {
  const name = cookieName(production);
  const pair = (req.headers.cookie ?? "").split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  const token = pair?.slice(name.length + 1);
  return token && /^[a-f0-9]{64}$/.test(token) ? token : void 0;
}
function isManager(actor, targetCity) {
  return actor.status === "Approved" && (actor.role === "master_admin" || actor.role === "system_admin" && !!actor.city && actor.city === targetCity);
}

// src/utils/roles.ts
function doesRoleHaveCompletionPercentage(role) {
  if (!role) return true;
  return role === "leader";
}

// src/utils/completeness.ts
function getProfileCompletenessBreakdown(profile) {
  if (!profile) return [];
  const p = profile;
  const hasCredentials = Boolean(
    (profile.photo && profile.photo.trim().length > 0 || p.photoUrl && String(p.photoUrl).trim().length > 0) && profile.name && profile.surname && (profile.email || profile.mobileWhatsapp || profile.gender || profile.birthDate)
  );
  const earnedCredentials = hasCredentials ? 1 : profile.name || profile.fullName ? 0.5 : 0;
  const lp = p.leadershipPhilosophy;
  const hasQuote = Boolean(profile.leadershipQuote && profile.leadershipQuote.trim().length > 0);
  const hasModel = Boolean(profile.leadershipRoleModel && profile.leadershipRoleModel.trim().length > 0);
  const hasLp = Boolean(lp && (lp.philosophy || lp.model));
  let earnedPhilosophy = 0;
  if (hasQuote && hasModel) earnedPhilosophy = 4;
  else if (hasQuote || hasModel || hasLp) earnedPhilosophy = 2;
  const hasEdu = Boolean(
    profile.education && (profile.education.academicQualification || profile.education.fieldOfStudy) || p.educationList && p.educationList.length > 0
  );
  const earnedEdu = hasEdu ? 5 : 0;
  const hasWork = Boolean(
    profile.workExperiences && profile.workExperiences.length > 0 || p.workExperienceList && p.workExperienceList.length > 0
  );
  const earnedWork = hasWork ? 5 : 0;
  const hasTraining = Boolean(
    profile.trainingCourses && profile.trainingCourses.length > 0 || p.trainingCertsList && p.trainingCertsList.length > 0
  );
  const earnedTraining = hasTraining ? 5 : 0;
  const hasRoles = Boolean(
    profile.leadershipExperiences && profile.leadershipExperiences.length > 0 || p.leadershipRolesList && p.leadershipRolesList.length > 0
  );
  const earnedRoles = hasRoles ? 5 : 0;
  const pi = profile.personalIdentity || profile.personalReflection;
  let earnedIdentity = 0;
  if (pi) {
    let fieldsCount = 0;
    if (pi.whoAmI && String(pi.whoAmI).trim().length > 0) fieldsCount++;
    if (pi.currentAreaOfLeadership && String(pi.currentAreaOfLeadership).trim().length > 0) fieldsCount++;
    if (pi.leadershipEvolution && String(pi.leadershipEvolution).trim().length > 0) fieldsCount++;
    if (pi.personalValuesTest && String(pi.personalValuesTest).trim().length > 0) fieldsCount++;
    if (pi.personalValuesCrossReferenced && String(pi.personalValuesCrossReferenced).trim().length > 0) fieldsCount++;
    if (pi.distinguishingTraits && String(pi.distinguishingTraits).trim().length > 0) fieldsCount++;
    if (fieldsCount >= 5) earnedIdentity = 15;
    else if (fieldsCount >= 3) earnedIdentity = 10;
    else if (fieldsCount >= 1) earnedIdentity = 5;
  }
  const sg = profile.spiritualGrowth;
  let earnedSpiritual = 0;
  if (sg) {
    let count = 0;
    if (sg.spiritualGifts && String(sg.spiritualGifts).trim().length > 0) count++;
    if (sg.spiritualMission && String(sg.spiritualMission).trim().length > 0) count++;
    if (sg.christianLeaderStudied && String(sg.christianLeaderStudied).trim().length > 0) count++;
    if (sg.spiritualGrowthMapUrl || sg.spiritualGrowthMapName || sg.missionStatement) count++;
    if (count >= 3) earnedSpiritual = 15;
    else if (count >= 2) earnedSpiritual = 10;
    else if (count >= 1) earnedSpiritual = 5;
  }
  const tp = profile.teamPerformance;
  let earnedTeam = 0;
  if (tp) {
    let count = 0;
    if (tp.initiativeNameAndDescription && String(tp.initiativeNameAndDescription).trim().length > 0) count++;
    if (tp.roleInInitiative && String(tp.roleInInitiative).trim().length > 0) count++;
    if (tp.personalImpactAdded && String(tp.personalImpactAdded).trim().length > 0) count++;
    if (count >= 3) earnedTeam = 15;
    else if (count >= 2) earnedTeam = 10;
    else if (count >= 1) earnedTeam = 5;
  }
  const sa = profile.strategicAspect;
  let earnedStrategic = 0;
  if (sa) {
    let count = 0;
    if (sa.targetAudience && String(sa.targetAudience).trim().length > 0) count++;
    if (sa.practicalApplication && String(sa.practicalApplication).trim().length > 0) count++;
    if (sa.personalLeadershipVision && String(sa.personalLeadershipVision).trim().length > 0) count++;
    if (sa.smartGoalsPdfName || sa.smartGoalsPdfUrl) count++;
    if (count >= 3) earnedStrategic = 15;
    else if (count >= 2) earnedStrategic = 10;
    else if (count >= 1) earnedStrategic = 5;
  }
  const ae = profile.acquiredExperiences;
  let earnedAcquired = 0;
  if (ae) {
    let count = 0;
    if (ae.acquiredExperiences && String(ae.acquiredExperiences).trim().length > 0) count++;
    if (ae.acquiredSkillsDuringProgram && String(ae.acquiredSkillsDuringProgram).trim().length > 0) count++;
    if (ae.preExistingPersonalSkills && String(ae.preExistingPersonalSkills).trim().length > 0) count++;
    if (ae.turningPoint && String(ae.turningPoint).trim().length > 0) count++;
    if (ae.impactfulLeadershipSituations && String(ae.impactfulLeadershipSituations).trim().length > 0) count++;
    if (ae.bestMomentsDuringProgram && String(ae.bestMomentsDuringProgram).trim().length > 0) count++;
    if (count >= 4) earnedAcquired = 10;
    else if (count >= 2) earnedAcquired = 6;
    else if (count >= 1) earnedAcquired = 3;
  }
  const pr = profile.personalReflection;
  const cpr = profile.closedPersonalReflection;
  const hasClosedReflection = Boolean(
    pr && (pr.personalReflectionNotes || pr.reflectionClosed || pr.whoAmI || pr.leadershipEvolution) || cpr && cpr.reflectionNotes
  );
  const earnedReflection = hasClosedReflection ? 5 : 0;
  return [
    {
      id: "credentials",
      order: 1,
      label: "Personal Credentials",
      labelEn: "1. Personal Credentials",
      labelAr: "\u0661. \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0634\u062E\u0635\u064A\u0629",
      weight: 1,
      earned: earnedCredentials,
      isComplete: earnedCredentials >= 1,
      icon: "account_circle"
    },
    {
      id: "philosophy",
      order: 2,
      label: "Philosophy & Model",
      labelEn: "2. Philosophy & Model",
      labelAr: "\u0662. \u0627\u0644\u0641\u0644\u0633\u0641\u0629 \u0648\u0627\u0644\u0642\u062F\u0648\u0629 \u0627\u0644\u0642\u064A\u0627\u062F\u064A\u0629",
      weight: 4,
      earned: earnedPhilosophy,
      isComplete: earnedPhilosophy >= 4,
      icon: "format_quote"
    },
    {
      id: "education",
      order: 3,
      label: "Education",
      labelEn: "3. Educational Background",
      labelAr: "\u0663. \u0627\u0644\u0645\u0624\u0647\u0644 \u0627\u0644\u0639\u0644\u0645\u064A",
      weight: 5,
      earned: earnedEdu,
      isComplete: earnedEdu >= 5,
      icon: "school"
    },
    {
      id: "work",
      order: 4,
      label: "Work Experience",
      labelEn: "4. Work Experience",
      labelAr: "\u0664. \u0627\u0644\u062E\u0628\u0631\u0627\u062A \u0627\u0644\u0645\u0647\u0646\u064A\u0629",
      weight: 5,
      earned: earnedWork,
      isComplete: earnedWork >= 5,
      icon: "work"
    },
    {
      id: "training",
      order: 5,
      label: "Training and Certs",
      labelEn: "5. Training & Certs",
      labelAr: "\u0665. \u0627\u0644\u062A\u062F\u0631\u064A\u0628 \u0648\u0627\u0644\u0634\u0647\u0627\u062F\u0627\u062A",
      weight: 5,
      earned: earnedTraining,
      isComplete: earnedTraining >= 5,
      icon: "workspace_premium"
    },
    {
      id: "leadership",
      order: 6,
      label: "Leadership Roles",
      labelEn: "6. Leadership Roles",
      labelAr: "\u0666. \u0627\u0644\u0623\u062F\u0648\u0627\u0631 \u0627\u0644\u0642\u064A\u0627\u062F\u064A\u0629",
      weight: 5,
      earned: earnedRoles,
      isComplete: earnedRoles >= 5,
      icon: "groups"
    },
    {
      id: "identity",
      order: 7,
      label: "Personal Identity",
      labelEn: "7. Personal Identity",
      labelAr: "\u0667. \u0627\u0644\u0647\u0648\u064A\u0629 \u0627\u0644\u0634\u062E\u0635\u064A\u0629",
      weight: 15,
      earned: earnedIdentity,
      isComplete: earnedIdentity >= 15,
      icon: "badge"
    },
    {
      id: "spiritual",
      order: 8,
      label: "Spiritual Growth",
      labelEn: "8. Spiritual Growth",
      labelAr: "\u0668. \u0627\u0644\u0646\u0645\u0648 \u0648\u0627\u0644\u062A\u0646\u0634\u0626\u0629 \u0627\u0644\u0631\u0648\u062D\u064A\u0629",
      weight: 15,
      earned: earnedSpiritual,
      isComplete: earnedSpiritual >= 15,
      icon: "auto_awesome"
    },
    {
      id: "team",
      order: 9,
      label: "Team Performance",
      labelEn: "9. Team Performance",
      labelAr: "\u0669. \u0623\u062F\u0627\u0621 \u0627\u0644\u0641\u0631\u064A\u0642 \u0648\u0627\u0644\u0645\u0628\u0627\u062F\u0631\u0629",
      weight: 15,
      earned: earnedTeam,
      isComplete: earnedTeam >= 15,
      icon: "diversity_3"
    },
    {
      id: "strategic",
      order: 10,
      label: "The Strategic Aspect",
      labelEn: "10. The Strategic Aspect",
      labelAr: "\u0661\u0660. \u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0627\u0633\u062A\u0631\u0627\u062A\u064A\u062C\u064A \u0648\u0627\u0644\u0631\u0624\u064A\u0629",
      weight: 15,
      earned: earnedStrategic,
      isComplete: earnedStrategic >= 15,
      icon: "ads_click"
    },
    {
      id: "acquired",
      order: 11,
      label: "Acquired Experiences",
      labelEn: "11. Acquired Experiences",
      labelAr: "\u0661\u0661. \u0627\u0644\u062E\u0628\u0631\u0627\u062A \u0648\u0627\u0644\u0645\u0647\u0627\u0631\u0627\u062A \u0627\u0644\u0645\u0643\u062A\u0633\u0628\u0629",
      weight: 10,
      earned: earnedAcquired,
      isComplete: earnedAcquired >= 10,
      icon: "stars"
    },
    {
      id: "reflection",
      order: 12,
      label: "Personal Reflection (closed)",
      labelEn: "12. Personal Reflection (closed)",
      labelAr: "\u0661\u0662. \u0627\u0644\u062A\u0623\u0645\u0644 \u0627\u0644\u0634\u062E\u0635\u064A (\u0645\u063A\u0644\u0642)",
      weight: 5,
      earned: earnedReflection,
      isComplete: earnedReflection >= 5,
      isClosed: true,
      icon: "psychology"
    }
  ];
}
function calculateProfileCompleteness(profile) {
  if (!profile) return 0;
  if (profile.role && !doesRoleHaveCompletionPercentage(profile.role)) {
    return 0;
  }
  const breakdown = getProfileCompletenessBreakdown(profile);
  const totalEarned = breakdown.reduce((sum, item) => sum + item.earned, 0);
  return Math.min(100, Math.max(0, Math.round(totalEarned)));
}

// server/accounts.ts
function sessionFor(account) {
  return {
    profileId: account.id,
    email: account.email,
    username: account.username,
    fullName: `${account.name} ${account.surname}`,
    role: account.role,
    city: account.city,
    status: account.status,
    isAdmin: account.status === "Approved" && ["master_admin", "system_admin"].includes(account.role),
    loginTimestamp: (/* @__PURE__ */ new Date()).toISOString()
  };
}
var IDLE_TIMEOUT_MINUTES = Math.min(480, Math.max(5, Number(process.env.SESSION_IDLE_MINUTES ?? 60)));
async function createSession(tx, accountId, oldToken) {
  const token = (0, import_node_crypto3.randomBytes)(32).toString("hex");
  if (oldToken) await tx.query("DELETE FROM sessions WHERE token_hash = ?", [hashToken(oldToken)]);
  await tx.query("DELETE FROM sessions WHERE expires_at <= UTC_TIMESTAMP(3)");
  await tx.query(
    "INSERT INTO sessions(token_hash, account_id, last_seen_at, expires_at) VALUES (?, ?, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3) + INTERVAL 8 HOUR)",
    [hashToken(token), accountId]
  );
  return token;
}
async function findSession(db, token) {
  if (!token) return null;
  const hash = hashToken(token);
  const result = await db.query(
    `SELECT a.* FROM accounts a JOIN sessions s ON a.id = s.account_id
    WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP(3) AND a.status <> 'Rejected'
      AND (s.last_seen_at IS NULL OR s.last_seen_at > UTC_TIMESTAMP(3) - INTERVAL ${IDLE_TIMEOUT_MINUTES} MINUTE)`,
    [hash]
  );
  if (!result.rows[0]) return null;
  await db.query(
    `UPDATE sessions SET last_seen_at = UTC_TIMESTAMP(3)
     WHERE token_hash = ? AND (last_seen_at IS NULL OR last_seen_at < UTC_TIMESTAMP(3) - INTERVAL 1 MINUTE)`,
    [hash]
  );
  return sessionFor(result.rows[0]);
}
async function registerAccount(db, input, oldToken, bootstrapOwner = false) {
  const value = registrationSchema.parse(input);
  const passwordHash = await hashPassword(value.password);
  const id = (0, import_node_crypto3.randomUUID)();
  const timestamp = (/* @__PURE__ */ new Date()).toISOString();
  const role = bootstrapOwner ? "master_admin" : value.role;
  const status = bootstrapOwner ? "Approved" : "Pending Approval";
  const profile = {
    id,
    name: value.name,
    surname: value.surname,
    fullName: `${value.name} ${value.surname}`,
    fatherName: "",
    motherName: "",
    birthLocation: "",
    birthDate: "",
    gender: value.gender ?? "Male",
    address: "",
    city: value.city,
    email: value.email,
    mobileWhatsapp: value.mobileWhatsapp ?? "",
    nationalId: "",
    photo: "",
    role,
    status,
    group: "",
    completionPercentage: 0,
    createdAt: timestamp,
    updatedAt: timestamp
  };
  profile.completionPercentage = calculateProfileCompleteness(profile);
  try {
    return await db.transaction(async (tx) => {
      await tx.query(
        `INSERT INTO accounts
        (id,email,username,password_hash,name,surname,role,city,status,is_owner)
        VALUES (?,?,?,?,?,?,?,?,?,?)`,
        [id, value.email, value.username, passwordHash, value.name, value.surname, role, value.city, status, bootstrapOwner]
      );
      const { rows } = await tx.query("SELECT * FROM accounts WHERE id = ?", [id]);
      await tx.query("INSERT INTO profiles(id,data) VALUES (?,?)", [id, JSON.stringify(profile)]);
      const token = bootstrapOwner ? "" : await createSession(tx, id, oldToken);
      await tx.query("INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,'account.register',?)", [id, id]);
      return { session: sessionFor(rows[0]), profile: { ...profile, revision: 1 }, token };
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) throw new HttpError(409, "That email or username is already registered.");
    throw error;
  }
}

// server/passwordReset.ts
var import_node_crypto4 = require("node:crypto");
var RESET_TOKEN_TTL_MINUTES = 30;
async function issueResetToken(tx, accountId, issuedBy) {
  const token = (0, import_node_crypto4.randomBytes)(32).toString("hex");
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1e3);
  await tx.query("DELETE FROM password_resets WHERE account_id = ?", [accountId]);
  await tx.query("DELETE FROM password_resets WHERE expires_at <= UTC_TIMESTAMP(3)");
  await tx.query(
    `INSERT INTO password_resets(token_hash, account_id, issued_by, expires_at)
     VALUES (?, ?, ?, UTC_TIMESTAMP(3) + INTERVAL ? MINUTE)`,
    [hashToken(token), accountId, issuedBy, RESET_TOKEN_TTL_MINUTES]
  );
  return { token, expiresAt: expiresAt.toISOString() };
}
async function consumeResetToken(db, token, password) {
  const failure = new HttpError(400, "This reset link is not valid. Ask an administrator for a new one.");
  if (!/^[a-f0-9]{64}$/.test(token)) throw failure;
  const passwordHash = await hashPassword(password);
  return db.transaction(async (tx) => {
    const { rows } = await tx.query(
      `SELECT account_id FROM password_resets
       WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP(3) FOR UPDATE`,
      [hashToken(token)]
    );
    const accountId = rows[0]?.account_id;
    if (!accountId) throw failure;
    await tx.query("DELETE FROM password_resets WHERE token_hash = ?", [hashToken(token)]);
    await tx.query("UPDATE accounts SET password_hash = ? WHERE id = ?", [passwordHash, accountId]);
    await tx.query("DELETE FROM sessions WHERE account_id = ?", [accountId]);
    await tx.query(
      "INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,'account.password_reset_completed',?)",
      [accountId, accountId]
    );
    return accountId;
  });
}

// server/profiles.ts
var import_express2 = __toESM(require("express"), 1);
var import_zod4 = require("zod");

// server/profileSchema.ts
var import_zod3 = require("zod");
var text = import_zod3.z.string().max(1e4);
var section = import_zod3.z.record(import_zod3.z.string().max(80), text);
var entries = import_zod3.z.array(section).max(200);
var profileChangesSchema = import_zod3.z.object({
  name: import_zod3.z.string().trim().min(1).max(80).optional(),
  surname: import_zod3.z.string().trim().min(1).max(80).optional(),
  fatherName: text.optional(),
  motherName: text.optional(),
  birthLocation: text.optional(),
  birthDate: import_zod3.z.string().regex(/^(?:\d{4}-\d{2}-\d{2})?$/).optional(),
  gender: import_zod3.z.enum(["Male", "Female"]).optional(),
  address: text.optional(),
  mobileWhatsapp: import_zod3.z.string().max(40).optional(),
  nationalId: import_zod3.z.string().max(80).optional(),
  photo: import_zod3.z.string().max(5e5).refine((value) => !value || /^data:image\/(?:png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(value) || /^https:\/\/images\.unsplash\.com\//.test(value), "Choose a supported image.").optional(),
  executiveBiography: text.optional(),
  leadershipQuote: text.optional(),
  leadershipRoleModel: text.optional(),
  leadershipPhilosophy: section.optional(),
  education: section.optional(),
  trainingCourses: entries.optional(),
  workExperiences: entries.optional(),
  leadershipExperiences: entries.optional(),
  personalIdentity: section.optional(),
  personalReflection: section.optional(),
  closedPersonalReflection: section.optional(),
  spiritualGrowth: section.optional(),
  strategicAspect: section.optional(),
  acquiredExperiences: section.optional(),
  teamPerformance: section.optional(),
  churchOrMinistry: text.optional(),
  assignedMinistry: text.optional(),
  city: citySchema.optional(),
  group: import_zod3.z.string().max(80).optional(),
  cohort: import_zod3.z.string().max(100).optional(),
  assignedCenter: import_zod3.z.string().max(100).optional(),
  assignedProfileIds: import_zod3.z.array(import_zod3.z.string().uuid()).max(200).optional(),
  assessments: section.optional(),
  personalLeadershipEvaluation: section.optional(),
  privateAdminNotes: import_zod3.z.object({ adminNotesAndEvaluation: text.optional(), trainersNotes: text.optional() }).strict().optional(),
  performanceMetrics: section.optional(),
  leaderOfTheMonthBadges: import_zod3.z.array(import_zod3.z.object({ id: text, city: text, monthYear: text, isCurrent: import_zod3.z.boolean(), citation: text.optional() }).strict()).max(200).optional(),
  isCurrentLeaderOfTheMonth: import_zod3.z.boolean().optional()
}).strict();

// server/directorySummary.ts
var TTL_MS = 5e3;
var MAX_ENTRIES = 200;
function createSummaryCache(now = Date.now) {
  const entries2 = /* @__PURE__ */ new Map();
  const inFlight = /* @__PURE__ */ new Map();
  return {
    async resolve(key, compute) {
      const hit = entries2.get(key);
      if (hit && hit.expiresAt > now()) return hit.value;
      const pending = inFlight.get(key);
      if (pending) return pending;
      const promise = compute().then((value) => {
        if (entries2.size >= MAX_ENTRIES) {
          const oldest = entries2.keys().next();
          if (!oldest.done) entries2.delete(oldest.value);
        }
        entries2.set(key, { value, expiresAt: now() + TTL_MS });
        return value;
      }).finally(() => {
        inFlight.delete(key);
      });
      inFlight.set(key, promise);
      return promise;
    },
    invalidate() {
      entries2.clear();
    },
    size() {
      return entries2.size;
    }
  };
}

// server/photoStorage.ts
var import_node_crypto5 = require("node:crypto");
var MAX_PHOTO_BYTES = 400 * 1024;
var DATA_URI = /^data:(image\/(?:png|jpeg|webp));base64,([a-z0-9+/=\s]+)$/i;
function decodePhoto(photo) {
  const match = DATA_URI.exec(photo ?? "");
  if (!match) return null;
  const bytes = Buffer.from(match[2], "base64");
  return bytes.length ? { mediaType: match[1].toLowerCase(), bytes } : null;
}
var isEmbeddedPhoto = (photo) => typeof photo === "string" && DATA_URI.test(photo);
var photoUrl = (profileId, sha256) => `/api/profiles/${profileId}/photo?v=${sha256.slice(0, 16)}`;
async function storePhoto(tx, store, profileId, dataUri) {
  const decoded = decodePhoto(dataUri);
  if (!decoded) throw new HttpError(400, "The photo must be a PNG, JPEG or WebP image.");
  if (decoded.bytes.length > MAX_PHOTO_BYTES) {
    throw new HttpError(413, "That photo is too large. Choose an image under 400 kB.");
  }
  const sha256 = (0, import_node_crypto5.createHash)("sha256").update(decoded.bytes).digest("hex");
  const existing = await tx.query(
    "SELECT storage_path, sha256 FROM profile_photos WHERE profile_id=?",
    [profileId]
  );
  const previous = existing.rows[0];
  if (previous?.sha256 === sha256) return { sha256 };
  const storagePath = await store.put(`${profileId.replace(/-/g, "")}${sha256.slice(0, 8)}`, decoded.bytes);
  await tx.query(
    `INSERT INTO profile_photos (profile_id, media_type, size_bytes, sha256, storage_path, updated_at)
     VALUES (?,?,?,?,?,UTC_TIMESTAMP(3))
     ON DUPLICATE KEY UPDATE media_type=VALUES(media_type), size_bytes=VALUES(size_bytes),
       sha256=VALUES(sha256), storage_path=VALUES(storage_path), updated_at=UTC_TIMESTAMP(3)`,
    [profileId, decoded.mediaType, decoded.bytes.length, sha256, storagePath]
  );
  return { sha256, replaced: previous?.storage_path };
}
async function clearPhoto(tx, profileId) {
  const { rows } = await tx.query(
    "SELECT storage_path FROM profile_photos WHERE profile_id=?",
    [profileId]
  );
  if (!rows[0]) return void 0;
  await tx.query("DELETE FROM profile_photos WHERE profile_id=?", [profileId]);
  return rows[0].storage_path;
}
async function readPhoto(db, store, profileId) {
  const { rows } = await db.query(
    "SELECT * FROM profile_photos WHERE profile_id=?",
    [profileId]
  );
  const row = rows[0];
  if (row) {
    return { mediaType: row.media_type, bytes: await store.get(row.storage_path), sha256: row.sha256 };
  }
  const legacy = await db.query("SELECT data FROM profiles WHERE id=?", [profileId]);
  if (!legacy.rows[0]) return null;
  const decoded = decodePhoto(parseJson(legacy.rows[0].data).photo);
  if (!decoded) return null;
  return { ...decoded, sha256: (0, import_node_crypto5.createHash)("sha256").update(decoded.bytes).digest("hex") };
}

// server/profiles.ts
var MAX_DIRECTORY_PAGE = 500;
var personalFields = [
  "name",
  "surname",
  "fatherName",
  "motherName",
  "birthLocation",
  "birthDate",
  "gender",
  "address",
  "mobileWhatsapp",
  "photo",
  "nationalId",
  "executiveBiography",
  "leadershipQuote",
  "leadershipRoleModel",
  "leadershipPhilosophy",
  "education",
  "trainingCourses",
  "workExperiences",
  "leadershipExperiences",
  "personalIdentity",
  "personalReflection",
  "closedPersonalReflection",
  "spiritualGrowth",
  "strategicAspect",
  "acquiredExperiences",
  "teamPerformance",
  "churchOrMinistry",
  "assignedMinistry"
];
var managedFields = [
  "city",
  "group",
  "cohort",
  "assignedCenter",
  "assignedProfileIds",
  "assessments",
  "personalLeadershipEvaluation",
  "privateAdminNotes",
  "performanceMetrics",
  "leaderOfTheMonthBadges",
  "isCurrentLeaderOfTheMonth"
];
function photoReference(profile, sha256) {
  if (sha256) return photoUrl(profile.id, sha256);
  const photo = profile.photo ?? "";
  if (!photo) return "";
  return isEmbeddedPhoto(photo) ? `/api/profiles/${profile.id}/photo` : photo;
}
async function loadVisitGrants(db, actorId, targetIds) {
  if (!targetIds.length) return /* @__PURE__ */ new Set();
  const targets = inList(targetIds);
  const { rows } = await db.query(
    `SELECT target_id FROM visit_passes
     WHERE requester_id = ? AND status = 'approved'
       AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP(3))
       AND target_id IN ${targets.clause}`,
    [actorId, ...targets.values]
  );
  return new Set(rows.map((row) => row.target_id));
}
function visitorRecord(profile) {
  return {
    // Identity the directory already shows.
    id: profile.id,
    name: profile.name,
    surname: profile.surname,
    fullName: profile.fullName,
    city: profile.city,
    photo: profile.photo,
    role: profile.role,
    status: profile.status,
    group: profile.group,
    gender: profile.gender,
    revision: profile.revision,
    completionPercentage: profile.completionPercentage,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
    // What the pass exists to unlock.
    executiveBiography: profile.executiveBiography,
    leadershipQuote: profile.leadershipQuote,
    leadershipRoleModel: profile.leadershipRoleModel,
    leadershipPhilosophy: profile.leadershipPhilosophy,
    education: profile.education,
    trainingCourses: profile.trainingCourses,
    workExperiences: profile.workExperiences,
    leadershipExperiences: profile.leadershipExperiences,
    personalIdentity: profile.personalIdentity,
    spiritualGrowth: profile.spiritualGrowth,
    churchOrMinistry: profile.churchOrMinistry,
    // Contact and identity fields are answered as empty rather than omitted, so a client
    // rendering them shows a blank field instead of crashing on an absent one.
    fatherName: "",
    motherName: "",
    birthLocation: "",
    birthDate: "",
    address: "",
    email: "",
    nationalId: "",
    mobileWhatsapp: ""
  };
}
function present(row, actor, grants = /* @__PURE__ */ new Set()) {
  const profile = { ...row.data, role: row.role, status: row.status, city: row.city, revision: row.revision };
  profile.photo = photoReference(profile, row.photo_sha256);
  if (isManager(actor, profile.city)) return profile;
  if (actor.profileId === profile.id) {
    delete profile.privateAdminNotes;
    return profile;
  }
  if (actor.status === "Approved" && actor.role === "trainer") {
    return {
      ...profile,
      nationalId: "",
      fatherName: "",
      motherName: "",
      birthDate: "",
      address: "",
      email: "",
      mobileWhatsapp: "",
      closedPersonalReflection: void 0,
      personalLeadershipEvaluation: void 0,
      performanceMetrics: void 0,
      personalReflection: { ...profile.personalReflection, personalReflectionNotes: void 0 },
      privateAdminNotes: { trainersNotes: profile.privateAdminNotes?.trainersNotes }
    };
  }
  if (actor.status === "Approved" && grants.has(profile.id)) return visitorRecord(profile);
  return {
    id: profile.id,
    name: profile.name,
    surname: profile.surname,
    fullName: profile.fullName,
    city: profile.city,
    photo: profile.photo,
    role: profile.role,
    status: profile.status,
    group: profile.group,
    fatherName: "",
    motherName: "",
    birthLocation: "",
    birthDate: "",
    gender: profile.gender,
    address: "",
    email: "",
    nationalId: "",
    mobileWhatsapp: "",
    completionPercentage: 0,
    createdAt: "",
    updatedAt: "",
    revision: row.revision
  };
}
function validateJson(value, depth = 0) {
  if (depth > 8) throw new HttpError(400, "Profile data is nested too deeply.");
  if (typeof value === "string") {
    if (value.length > 5e5) throw new HttpError(413, "A profile field is too large.");
    if (/^data:/i.test(value) && !/^data:image\/(png|jpeg|webp);base64,/i.test(value)) throw new HttpError(400, "Embedded documents are not supported. Use approved file storage.");
  } else if (Array.isArray(value)) {
    if (value.length > 200) throw new HttpError(400, "Too many entries in a profile section.");
    value.forEach((item) => validateJson(item, depth + 1));
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      if (["__proto__", "constructor", "prototype"].includes(key)) throw new HttpError(400, "Invalid field name.");
      validateJson(item, depth + 1);
    }
  }
}
async function loadSummary(db, scope, scopeValues) {
  const [statuses, roles, cities, groups, groupStatuses] = await Promise.all([
    db.query(
      `SELECT a.status,COUNT(*) AS n FROM profiles p JOIN accounts a ON a.id=p.id WHERE ${scope} GROUP BY a.status`,
      scopeValues
    ),
    db.query(
      `SELECT a.role,COUNT(*) AS n FROM profiles p JOIN accounts a ON a.id=p.id WHERE ${scope} GROUP BY a.role`,
      scopeValues
    ),
    db.query(
      `SELECT DISTINCT a.city FROM profiles p JOIN accounts a ON a.id=p.id WHERE ${scope} ORDER BY a.city`,
      scopeValues
    ),
    db.query(
      `SELECT DISTINCT p.group_name FROM profiles p JOIN accounts a ON a.id=p.id
       WHERE ${scope} AND p.group_name IS NOT NULL AND p.group_name <> ''
       ORDER BY p.group_name`,
      scopeValues
    ),
    // The administration dashboard charts participants per group by status. Counted here
    // for the same reason as the totals above: computed from a page it described 24
    // people while the tiles beside it described the whole programme, so the chart and
    // the numbers next to it disagreed.
    db.query(
      `SELECT p.group_name,a.status,COUNT(*) AS n
       FROM profiles p JOIN accounts a ON a.id=p.id WHERE ${scope}
       GROUP BY p.group_name,a.status`,
      scopeValues
    )
  ]);
  const statusCounts = Object.fromEntries(statuses.rows.map((entry) => [entry.status, Number(entry.n)]));
  const roleCounts = Object.fromEntries(roles.rows.map((entry) => [entry.role, Number(entry.n)]));
  const groupCounts = {};
  for (const entry of groupStatuses.rows) {
    const key = (entry.group_name ?? "").trim() || "Unassigned";
    const bucket = groupCounts[key] ??= { pending: 0, approved: 0, rejected: 0, total: 0 };
    const count = Number(entry.n);
    if (entry.status === "Pending Approval") bucket.pending += count;
    else if (entry.status === "Approved") bucket.approved += count;
    else if (entry.status === "Rejected") bucket.rejected += count;
    bucket.total += count;
  }
  return {
    statusCounts: {
      pending: statusCounts["Pending Approval"] ?? 0,
      approved: statusCounts.Approved ?? 0,
      rejected: statusCounts.Rejected ?? 0
    },
    roleCounts: {
      master_admin: roleCounts.master_admin ?? 0,
      system_admin: roleCounts.system_admin ?? 0,
      leader: roleCounts.leader ?? 0,
      trainer: roleCounts.trainer ?? 0,
      volunteer: roleCounts.volunteer ?? 0,
      guest: roleCounts.guest ?? 0
    },
    cities: cities.rows.map((entry) => entry.city),
    groups: groups.rows.map((entry) => entry.group_name).filter((value) => Boolean(value)),
    groupCounts
  };
}
function profileRoutes(db, production, storage) {
  const router = import_express2.default.Router();
  const summaryCache = createSummaryCache();
  const totalCache = createSummaryCache();
  const invalidateSummaries = () => {
    summaryCache.invalidate();
    totalCache.invalidate();
  };
  const run = (fn) => (req, res, next) => {
    void (async () => {
      const actor = await findSession(db, requestToken(req, production));
      if (!actor) throw new HttpError(401, "Please sign in.");
      return fn(req, res, actor);
    })().catch(next);
  };
  const directoryQuery = import_zod4.z.object({
    offset: import_zod4.z.coerce.number().int().min(0).max(1e6).default(0),
    limit: import_zod4.z.coerce.number().int().min(1).max(MAX_DIRECTORY_PAGE).default(MAX_DIRECTORY_PAGE),
    q: import_zod4.z.string().trim().max(120).optional(),
    city: citySchema.optional(),
    status: import_zod4.z.enum(["Pending Approval", "Approved", "Rejected"]).optional(),
    role: import_zod4.z.enum(["master_admin", "system_admin", "leader", "trainer", "volunteer", "guest"]).optional(),
    roleGroup: import_zod4.z.enum(["admins", "volunteers"]).optional(),
    group: import_zod4.z.string().trim().min(1).max(40).optional()
  }).strict();
  router.get("/", run(async (req, res, actor) => {
    const query = directoryQuery.parse(req.query);
    const scope = `(a.id = ? OR (? = 'Approved' AND (
        ? = 'master_admin' OR (? = 'system_admin' AND a.city = ?) OR
        (? NOT IN ('master_admin','system_admin') AND a.status = 'Approved'))))`;
    const scopeValues = [actor.profileId, actor.status, actor.role, actor.role, actor.city, actor.role];
    const filters = [];
    const filterValues = [];
    if (query.city) {
      filters.push("a.city = ?");
      filterValues.push(query.city);
    }
    if (query.status) {
      filters.push("a.status = ?");
      filterValues.push(query.status);
    }
    if (query.role) {
      filters.push("a.role = ?");
      filterValues.push(query.role);
    }
    if (query.roleGroup === "admins") filters.push("a.role IN ('master_admin','system_admin')");
    if (query.roleGroup === "volunteers") filters.push("a.role IN ('volunteer','guest')");
    if (query.group) {
      filters.push("p.group_name = ?");
      filterValues.push(query.group);
    }
    if (query.q) {
      const term = `%${query.q.replace(/[\\%_]/g, (character) => `\\${character}`)}%`;
      filters.push("(a.name LIKE ? ESCAPE '\\\\' OR a.surname LIKE ? ESCAPE '\\\\' OR CONCAT(a.name, ' ', a.surname) LIKE ? ESCAPE '\\\\' OR a.username LIKE ? ESCAPE '\\\\')");
      filterValues.push(term, term, term, term);
    }
    const where = [scope, ...filters].join(" AND ");
    const whereValues = [...scopeValues, ...filterValues];
    const { rows } = await db.query(
      `SELECT p.data,p.revision,a.role,a.status,a.city,a.is_owner,f.sha256 AS photo_sha256
       FROM profiles p JOIN accounts a ON a.id = p.id
       LEFT JOIN profile_photos f ON f.profile_id = p.id
       WHERE ${where}
       ORDER BY p.id LIMIT ? OFFSET ?`,
      [...whereValues, query.limit + 1, query.offset]
    );
    const page = rows.slice(0, query.limit);
    const scopeKey = JSON.stringify(scopeValues);
    const [total, summary] = await Promise.all([
      totalCache.resolve(JSON.stringify(whereValues), async () => {
        const result = await db.query(
          `SELECT COUNT(*) AS n FROM profiles p JOIN accounts a ON a.id = p.id WHERE ${where}`,
          whereValues
        );
        return Number(result.rows[0]?.n ?? 0);
      }),
      summaryCache.resolve(scopeKey, () => loadSummary(db, scope, scopeValues))
    ]);
    const parsed = page.map((row) => ({ ...row, data: parseJson(row.data) }));
    const grants = await loadVisitGrants(db, actor.profileId, parsed.map((row) => row.data.id));
    res.json({
      profiles: parsed.map((row) => present(row, actor, grants)),
      nextOffset: rows.length > query.limit ? query.offset + query.limit : null,
      offset: query.offset,
      total,
      limit: query.limit,
      summary
    });
  }));
  router.get("/:id/photo", run(async (req, res, actor) => {
    const id = import_zod4.z.string().uuid().parse(req.params.id);
    const { rows } = await db.query(
      "SELECT status, city FROM accounts WHERE id = ?",
      [id]
    );
    if (!rows[0]) throw new HttpError(404, "Profile not found.");
    const own = actor.profileId === id;
    if (!own && actor.status !== "Approved") throw new HttpError(403, "Account approval is required.");
    const photo = await readPhoto(db, storage, id);
    if (!photo) throw new HttpError(404, "This profile has no photo.");
    const etag = `"photo-${photo.sha256.slice(0, 32)}"`;
    res.setHeader("ETag", etag);
    const versioned = typeof req.query.v === "string" && photo.sha256.startsWith(req.query.v);
    res.setHeader("Cache-Control", versioned ? "private, max-age=86400, immutable" : "private, max-age=60, must-revalidate");
    res.setHeader("Vary", "Cookie");
    if (req.headers["if-none-match"] === etag) {
      res.status(304).end();
      return;
    }
    res.setHeader("Content-Type", photo.mediaType);
    res.setHeader("Content-Length", String(photo.bytes.length));
    res.send(photo.bytes);
  }));
  router.get("/:id", run(async (req, res, actor) => {
    const id = import_zod4.z.string().uuid().parse(req.params.id);
    const { rows } = await db.query(`SELECT p.data,p.revision,a.role,a.status,a.city,a.is_owner
      FROM profiles p JOIN accounts a ON a.id = p.id WHERE p.id = ?`, [id]);
    const row = rows[0];
    if (!row) throw new HttpError(404, "Profile not found.");
    const own = actor.profileId === id;
    if (!own && actor.status !== "Approved") throw new HttpError(403, "Account approval is required.");
    const grants = own ? /* @__PURE__ */ new Set() : await loadVisitGrants(db, actor.profileId, [id]);
    res.json({ profile: present({ ...row, data: parseJson(row.data) }, actor, grants) });
  }));
  router.patch("/:id", run(async (req, res, actor) => {
    const input = import_zod4.z.object({ revision: import_zod4.z.number().int().positive(), changes: import_zod4.z.record(import_zod4.z.string(), import_zod4.z.unknown()) }).strict().parse(req.body);
    validateJson(input.changes);
    const detachedPaths = [];
    const updated = await db.transaction(async (tx) => {
      const { rows } = await tx.query(`SELECT p.data,p.revision,a.role,a.status,a.city,a.is_owner FROM profiles p
        JOIN accounts a ON a.id = p.id WHERE p.id = ? FOR UPDATE`, [req.params.id]);
      const row = rows[0] ? { ...rows[0], data: parseJson(rows[0].data) } : void 0;
      if (!row) throw new HttpError(404, "Profile not found.");
      const manager2 = isManager(actor, row.city);
      const owner = actor.profileId === row.data.id;
      if (!owner && !manager2) throw new HttpError(403, "You cannot edit this profile.");
      if (row.is_owner && !owner) throw new HttpError(403, "The program owner profile is protected.");
      const allowed = new Set(manager2 ? [...personalFields, ...managedFields] : personalFields);
      for (const key of Object.keys(input.changes)) if (!allowed.has(key)) throw new HttpError(403, `You cannot change ${key}.`);
      input.changes = profileChangesSchema.parse(input.changes);
      if (input.revision !== row.revision) throw new HttpError(409, "This profile changed elsewhere. Reload it before saving again.");
      if (input.changes.city !== void 0) {
        citySchema.parse(input.changes.city);
        if (actor.role !== "master_admin") throw new HttpError(403, "Only the program administrator can transfer a profile between cities.");
      }
      for (const field of ["name", "surname"]) if (input.changes[field] !== void 0) import_zod4.z.string().trim().min(1).max(80).parse(input.changes[field]);
      if (typeof input.changes.photo === "string" && /^\/api\/profiles\/[0-9a-f-]{36}\/photo$/i.test(input.changes.photo)) {
        throw new HttpError(400, "Send the image itself or leave the photo unchanged; a photo URL cannot be saved as a photo.");
      }
      if (input.changes.assignedProfileIds !== void 0) import_zod4.z.array(import_zod4.z.string().uuid()).max(200).parse(input.changes.assignedProfileIds);
      const data = {
        ...row.data,
        ...input.changes,
        role: row.role,
        status: row.status,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      data.fullName = `${data.name} ${data.surname}`.trim();
      let photoSha;
      if (input.changes.photo !== void 0) {
        if (isEmbeddedPhoto(input.changes.photo)) {
          const stored = await storePhoto(tx, storage, row.data.id, input.changes.photo);
          photoSha = stored.sha256;
          if (stored.replaced) detachedPaths.push(stored.replaced);
        } else if (!input.changes.photo) {
          const removed = await clearPhoto(tx, row.data.id);
          if (removed) detachedPaths.push(removed);
        }
      } else {
        const existing = await tx.query(
          "SELECT sha256 FROM profile_photos WHERE profile_id=?",
          [row.data.id]
        );
        photoSha = existing.rows[0]?.sha256;
      }
      data.completionPercentage = calculateProfileCompleteness(data);
      if (isEmbeddedPhoto(data.photo)) data.photo = "";
      const attachmentIds = [data.strategicAspect?.smartGoalsPdfUrl, data.personalReflection?.crystalTestPdfUrl].map((value) => typeof value === "string" ? value.match(/^\/api\/program\/attachments\/([0-9a-f-]{36})$/i)?.[1] : void 0).filter((value) => !!value);
      if (attachmentIds.length) {
        const owned = inList(attachmentIds);
        const found = await tx.query(
          `SELECT id FROM attachments WHERE owner_id=? AND id IN ${owned.clause}`,
          [data.id, ...owned.values]
        );
        if (found.rows.length !== new Set(attachmentIds).size) throw new HttpError(403, "One or more attachments are unavailable.");
        await tx.query(`UPDATE attachments SET bound=TRUE WHERE owner_id=? AND id IN ${owned.clause}`, [data.id, ...owned.values]);
      }
      const previousAttachmentIds = [row.data.strategicAspect?.smartGoalsPdfUrl, row.data.personalReflection?.crystalTestPdfUrl].map((value) => typeof value === "string" ? value.match(/^\/api\/program\/attachments\/([0-9a-f-]{36})$/i)?.[1] : void 0).filter((value) => !!value);
      const removedAttachmentIds = previousAttachmentIds.filter((id) => !attachmentIds.includes(id));
      if (removedAttachmentIds.length) {
        const removed = inList(removedAttachmentIds);
        const detached = await tx.query(
          `SELECT storage_path FROM attachments WHERE owner_id=? AND id IN ${removed.clause}`,
          [data.id, ...removed.values]
        );
        await tx.query(`DELETE FROM attachments WHERE owner_id=? AND id IN ${removed.clause}`, [data.id, ...removed.values]);
        detachedPaths.push(...detached.rows.map((entry) => entry.storage_path).filter((value) => !!value));
      }
      await tx.query("UPDATE profiles SET data=?, revision=revision+1, updated_at=UTC_TIMESTAMP(3) WHERE id=?", [JSON.stringify(data), data.id]);
      await tx.query("UPDATE accounts SET name=?,surname=?,city=? WHERE id=?", [data.name, data.surname, data.city, data.id]);
      await tx.query("INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,'profile.update',?)", [actor.profileId, data.id]);
      return present({ ...row, data, city: data.city, revision: row.revision + 1, photo_sha256: photoSha }, actor);
    });
    for (const storagePath of detachedPaths) await storage.remove(storagePath).catch(() => {
    });
    invalidateSummaries();
    res.json({ profile: updated });
  }));
  router.patch("/:id/approval", run(async (req, res, actor) => {
    const { status } = import_zod4.z.object({ status: import_zod4.z.enum(["Approved", "Rejected"]) }).strict().parse(req.body);
    await db.transaction(async (tx) => {
      const { rows } = await tx.query("SELECT * FROM accounts WHERE id=? FOR UPDATE", [req.params.id]);
      const target = rows[0];
      if (!target) throw new HttpError(404, "Account not found.");
      if (!isManager(actor, target.city) || actor.profileId === target.id || target.is_owner || actor.role === "system_admin" && ["master_admin", "system_admin"].includes(target.role)) throw new HttpError(403, "Approval is not permitted.");
      await tx.query("UPDATE accounts SET status=? WHERE id=?", [status, target.id]);
      await tx.query("UPDATE profiles SET data=JSON_MERGE_PATCH(data,?),revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?", [JSON.stringify({ status }), target.id]);
      if (status === "Rejected") await tx.query("DELETE FROM sessions WHERE account_id=?", [target.id]);
      await tx.query("INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,?,?)", [actor.profileId, `account.${status.toLowerCase()}`, target.id]);
    });
    invalidateSummaries();
    res.json({ success: true });
  }));
  router.post("/:id/password-reset", run(async (req, res, actor) => {
    const id = import_zod4.z.string().uuid().parse(req.params.id);
    const issued = await db.transaction(async (tx) => {
      const { rows } = await tx.query("SELECT * FROM accounts WHERE id=? FOR UPDATE", [id]);
      const target = rows[0];
      if (!target) throw new HttpError(404, "Account not found.");
      if (!isManager(actor, target.city) || target.is_owner || actor.role === "system_admin" && ["master_admin", "system_admin"].includes(target.role)) {
        throw new HttpError(403, "You cannot issue a password reset for this account.");
      }
      const result = await issueResetToken(tx, target.id, actor.profileId);
      await tx.query(
        "INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,'account.password_reset_issued',?)",
        [actor.profileId, target.id]
      );
      return result;
    });
    res.status(201).json({ ...issued, expiresInMinutes: RESET_TOKEN_TTL_MINUTES });
  }));
  router.patch("/:id/role", run(async (req, res, actor) => {
    const { role } = import_zod4.z.object({ role: import_zod4.z.enum(["master_admin", "system_admin", "leader", "trainer", "volunteer", "guest"]) }).strict().parse(req.body);
    if (actor.role !== "master_admin" || actor.status !== "Approved") throw new HttpError(403, "Only the program administrator can manage roles.");
    await db.transaction(async (tx) => {
      const { rows } = await tx.query("SELECT * FROM accounts WHERE id=? FOR UPDATE", [req.params.id]);
      const target = rows[0];
      if (!target) throw new HttpError(404, "Account not found.");
      if (target.is_owner || target.id === actor.profileId) throw new HttpError(403, "You cannot change your own role or the owner role.");
      await tx.query("UPDATE accounts SET role=? WHERE id=?", [role, target.id]);
      await tx.query("UPDATE profiles SET data=JSON_MERGE_PATCH(data,?),revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?", [JSON.stringify({ role }), target.id]);
      await tx.query("DELETE FROM sessions WHERE account_id=?", [target.id]);
      await tx.query("INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,'account.role',?)", [actor.profileId, target.id]);
    });
    invalidateSummaries();
    res.json({ success: true });
  }));
  return router;
}

// server/program.ts
var import_node_crypto6 = require("node:crypto");
var import_express3 = __toESM(require("express"), 1);
var import_zod5 = require("zod");
var import_chess = require("chess.js");

// server/attachmentStorage.ts
async function readAttachmentBytes(store, row) {
  if (row.storage_path) return store.get(row.storage_path);
  if (row.content) return Buffer.isBuffer(row.content) ? row.content : Buffer.from(row.content);
  throw new Error("Attachment has neither stored bytes nor a storage path.");
}

// server/pdfScan.ts
var import_node_zlib = require("node:zlib");
var DANGEROUS = /\/(JavaScript|JS|Launch|EmbeddedFile|RichMedia|XFA|OpenAction|AA)\b/;
var MAX_INFLATED_BYTES = 24 * 1024 * 1024;
var MAX_STREAMS = 500;
var STREAM = Buffer.from("stream");
var ENDSTREAM = Buffer.from("endstream");
function findActiveContent(body) {
  const direct = scan(body);
  if (direct) return direct;
  let inflated = 0;
  let streams = 0;
  let cursor = 0;
  while (cursor < body.length && streams < MAX_STREAMS && inflated < MAX_INFLATED_BYTES) {
    const start = body.indexOf(STREAM, cursor);
    if (start === -1) break;
    const end = body.indexOf(ENDSTREAM, start);
    if (end === -1) break;
    cursor = end + ENDSTREAM.length;
    streams++;
    let from = start + STREAM.length;
    if (body[from] === 13) from++;
    if (body[from] === 10) from++;
    const chunk = body.subarray(from, end);
    if (chunk.length === 0) continue;
    let expanded;
    try {
      expanded = (0, import_node_zlib.inflateSync)(chunk, { maxOutputLength: MAX_INFLATED_BYTES - inflated });
    } catch {
      continue;
    }
    inflated += expanded.length;
    const found = scan(expanded);
    if (found) return found;
  }
  return null;
}
function scan(buffer) {
  const CHUNK = 512 * 1024;
  const OVERLAP = 32;
  for (let offset = 0; offset < buffer.length; offset += CHUNK - OVERLAP) {
    const slice = buffer.toString("latin1", offset, Math.min(buffer.length, offset + CHUNK));
    const match = DANGEROUS.exec(slice);
    if (match) return match[1];
  }
  return null;
}

// server/chessStream.ts
var HEARTBEAT_MS = 25e3;
var RELAY_CHANNEL = "leap:chess:rooms";
function createChessStream(cluster) {
  const rooms = /* @__PURE__ */ new Map();
  const shared = cluster?.shared === true;
  const instanceId = Math.random().toString(36).slice(2);
  let unrelay;
  let closed = false;
  const writeLocal = (roomId, event, payload) => {
    const subscribers = rooms.get(roomId);
    if (!subscribers?.size) return;
    const frame = `event: ${event}
data: ${JSON.stringify(payload)}

`;
    for (const res of subscribers) {
      try {
        res.write(frame);
      } catch {
        subscribers.delete(res);
      }
    }
  };
  const relayReady = shared ? cluster.subscribe(RELAY_CHANNEL, (message) => {
    try {
      const frame = JSON.parse(message);
      if (frame.from === instanceId) return;
      writeLocal(frame.roomId, frame.event, frame.payload);
    } catch {
    }
  }).then((stop) => {
    if (closed) stop();
    else unrelay = stop;
  }) : Promise.resolve();
  const heartbeat = setInterval(() => {
    for (const subscribers of rooms.values()) {
      for (const res of subscribers) {
        try {
          res.write(": keep-alive\n\n");
        } catch {
        }
      }
    }
  }, HEARTBEAT_MS);
  heartbeat.unref?.();
  return {
    ready: () => relayReady,
    subscribe(roomId, res) {
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders?.();
      res.write("retry: 3000\n\n");
      const subscribers = rooms.get(roomId) ?? /* @__PURE__ */ new Set();
      subscribers.add(res);
      rooms.set(roomId, subscribers);
      let released = false;
      const unsubscribe = () => {
        if (released) return;
        released = true;
        const current = rooms.get(roomId);
        if (!current) return;
        current.delete(res);
        if (current.size === 0) rooms.delete(roomId);
      };
      res.on("close", unsubscribe);
      return unsubscribe;
    },
    publish(roomId, event, payload) {
      writeLocal(roomId, event, payload);
      if (shared) {
        void cluster.publish(RELAY_CHANNEL, JSON.stringify({ roomId, event, payload, from: instanceId })).catch((error) => console.error(JSON.stringify({
          event: "chess.relay.publish_failed",
          message: error instanceof Error ? error.message : "unknown"
        })));
      }
    },
    subscriberCount(roomId) {
      const local = rooms.get(roomId)?.size ?? 0;
      if (local === 0 && shared) return 1;
      return local;
    },
    close() {
      if (closed) return;
      closed = true;
      clearInterval(heartbeat);
      unrelay?.();
      for (const subscribers of rooms.values()) {
        for (const res of subscribers) {
          try {
            res.end();
          } catch {
          }
        }
      }
      rooms.clear();
    }
  };
}

// server/program.ts
var MAX_ATTACHMENT_BYTES = Math.min(
  5 * 1024 * 1024,
  Math.max(256 * 1024, Number(process.env.MAX_ATTACHMENT_BYTES ?? 5 * 1024 * 1024))
);
var text2 = (max) => import_zod5.z.string().trim().min(1).max(max);
var optionalText = (max) => import_zod5.z.string().trim().max(max).optional();
var date = import_zod5.z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const parsed = /* @__PURE__ */ new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, "Invalid calendar date.");
var city = import_zod5.z.union([citySchema, import_zod5.z.enum(["All Cities", "Online"])]);
var eventSchema = import_zod5.z.object({
  title: text2(160),
  description: import_zod5.z.string().trim().max(5e3),
  date,
  time: optionalText(80),
  timeZone: optionalText(80),
  category: import_zod5.z.enum(["Initiative Launch", "Training Session", "Spiritual Retreat", "Community Outreach", "Workshop", "Youth Seminar", "Leadership Forum", "Evaluation"]),
  city,
  location: text2(240),
  initiativeId: optionalText(80),
  initiativeTitle: optionalText(160),
  status: import_zod5.z.enum(["Upcoming", "Ongoing", "Completed", "Cancelled"]).default("Upcoming"),
  targetAudience: optionalText(500)
}).strict();
var initiativeSchema = import_zod5.z.object({
  title: text2(160),
  description: text2(5e3),
  city: import_zod5.z.union([citySchema, import_zod5.z.literal("All Cities")]),
  category: text2(160),
  startDate: date,
  targetCompletionDate: date,
  status: import_zod5.z.enum(["Active", "Planning", "Completed", "On Hold"]).default("Planning"),
  progressPercentage: import_zod5.z.number().int().min(0).max(100).default(0),
  keyObjectives: import_zod5.z.array(text2(500)).max(30).default([]),
  upcomingMilestones: import_zod5.z.array(import_zod5.z.object({ title: text2(240), date, completed: import_zod5.z.boolean() }).strict()).max(50).default([])
}).strict().refine((value) => value.targetCompletionDate >= value.startDate, { message: "Target date must not precede start date." });
var photoSchema = import_zod5.z.object({ id: text2(80), url: import_zod5.z.url().refine((value) => /^https?:\/\//i.test(value), "Only HTTP(S) images are allowed."), title: optionalText(160), caption: optionalText(1e3) }).strict();
var pillarSchema = import_zod5.z.object({ id: text2(80), icon: text2(80), title: text2(160), description: text2(1e3) }).strict();
var quoteSchema = import_zod5.z.object({ id: text2(80), quote: text2(1e3), quoteAr: optionalText(1e3), author: text2(160), authorAr: optionalText(160), category: text2(160), categoryAr: optionalText(160), isBiblical: import_zod5.z.boolean().optional() }).strict();
var settingsSchema = import_zod5.z.object({
  videoUrl: import_zod5.z.url().refine((value) => /^https:\/\//i.test(value), "Use an HTTPS video URL."),
  homeWelcomeTitle: optionalText(240),
  homeWelcomeSubtitle: optionalText(240),
  homeWelcomeMessage: optionalText(5e3),
  homeWelcomeTitleAr: optionalText(240),
  homeWelcomeSubtitleAr: optionalText(240),
  homeWelcomeMessageAr: optionalText(5e3),
  homePhotos: import_zod5.z.array(photoSchema).max(20).optional(),
  currentLeadersOfTheMonth: import_zod5.z.record(import_zod5.z.string(), import_zod5.z.string().uuid()).optional(),
  leaderOfTheMonthHistory: import_zod5.z.array(import_zod5.z.object({
    id: text2(80),
    profileId: import_zod5.z.string().uuid(),
    leaderName: text2(160),
    city: citySchema,
    monthYear: text2(80),
    isCurrent: import_zod5.z.boolean(),
    citation: optionalText(1e3)
  }).strict()).max(120).optional(),
  aboutUs: import_zod5.z.object({
    heroTitle: text2(240),
    heroSubtitle: text2(1e3),
    programBriefTitle: text2(240),
    programBriefText: text2(5e3),
    growthTitle: text2(240),
    growthText: text2(5e3),
    philosophyQuote: text2(5e3),
    platformTitle: text2(240),
    platformText: text2(5e3),
    objectiveTitle: text2(240),
    objectiveText: text2(5e3),
    pillars: import_zod5.z.array(pillarSchema).max(12)
  }).strict(),
  contactUs: import_zod5.z.object({
    title: text2(240),
    subtitle: text2(500),
    description: text2(3e3),
    email: import_zod5.z.email().max(254),
    phoneWhatsapp: text2(40),
    address: text2(500),
    workingHours: text2(500),
    chcWebsiteUrl: import_zod5.z.url(),
    leapPublicUrl: import_zod5.z.url()
  }).strict().optional(),
  defaultAvatarStyle: import_zod5.z.enum(["minimal-silhouette", "slate-minimal", "modern-soft", "classic-outline", "abstract-geometric"]).optional(),
  leadershipGroups: import_zod5.z.array(import_zod5.z.string().regex(/^G\d{2,3}$/)).max(200).optional(),
  quotes: import_zod5.z.array(quoteSchema).max(100).optional()
}).strict();
var durationSchema = import_zod5.z.enum(["1_day", "3_days", "1_week", "1_month", "permanent"]);
var submissionSchema = import_zod5.z.discriminatedUnion("kind", [
  import_zod5.z.object({ kind: import_zod5.z.literal("contact"), name: text2(120), email: import_zod5.z.email().max(254).optional(), subject: optionalText(200), message: text2(5e3) }).strict(),
  import_zod5.z.object({ kind: import_zod5.z.enum(["resource_notify", "lobby_notify"]), email: import_zod5.z.email().max(254) }).strict(),
  import_zod5.z.object({ kind: import_zod5.z.enum(["resource_suggestion", "lobby_suggestion"]), message: text2(3e3) }).strict()
]);
async function approvedActor(db, req, production) {
  const actor = await findSession(db, requestToken(req, production));
  if (!actor) throw new HttpError(401, "Please sign in.");
  if (actor.status !== "Approved") throw new HttpError(403, "Account approval is required.");
  return actor;
}
var manager = (actor) => actor.status === "Approved" && (actor.role === "master_admin" || actor.role === "system_admin");
function visitPresent(row, people) {
  const requester = people.get(row.requester_id);
  const target = people.get(row.target_id);
  return {
    id: row.id,
    requesterId: row.requester_id,
    targetProfileId: row.target_id,
    type: row.pass_type,
    status: row.status,
    requesterName: requester ? `${requester.name} ${requester.surname}` : "Unavailable participant",
    requesterRole: requester?.role ?? "guest",
    requesterEmail: requester?.email,
    targetLeaderName: target ? `${target.name} ${target.surname}` : void 0,
    message: row.message,
    duration: row.duration,
    requestedAt: new Date(row.requested_at).toISOString(),
    approvedAt: row.approved_at ? new Date(row.approved_at).toISOString() : void 0,
    expiresAt: row.expires_at ? new Date(row.expires_at).toISOString() : void 0
  };
}
async function audit(tx, actor, action, target) {
  await tx.query("INSERT INTO audit_events(actor_id,action,target_id) VALUES(?,?,?)", [actor, action, target ?? null]);
}
var timeControlSchema = import_zod5.z.enum(["none", "1m", "3m", "5m", "10m"]);
var colorPreferenceSchema = import_zod5.z.enum(["white", "black", "random"]);
var chessInvitationQuery = `SELECT i.*,s.name sender_name,s.surname sender_surname,t.name target_name,t.surname target_surname FROM chess_invitations i JOIN accounts s ON s.id=i.sender_id JOIN accounts t ON t.id=i.target_id`;
var CHESS_TIMEOUT_PREDICATE = `status='active' AND last_move_at IS NOT NULL AND time_control<>'none'
  AND ((turn='w' AND white_remaining_ms<=TIMESTAMPDIFF(MICROSECOND,last_move_at,UTC_TIMESTAMP(3))/1000)
    OR (turn='b' AND black_remaining_ms<=TIMESTAMPDIFF(MICROSECOND,last_move_at,UTC_TIMESTAMP(3))/1000))`;
var chessRoomQuery = `SELECT r.*,w.name white_name,w.surname white_surname,b.name black_name,b.surname black_surname FROM chess_rooms r JOIN accounts w ON w.id=r.white_id JOIN accounts b ON b.id=r.black_id`;
function presentInvitation(row) {
  return { id: row.id, senderId: row.sender_id, senderName: `${row.sender_name} ${row.sender_surname}`.trim(), targetId: row.target_id, targetName: `${row.target_name} ${row.target_surname}`.trim(), timeControl: row.time_control, preferredColor: row.preferred_color, status: row.status, createdAt: new Date(row.created_at).toISOString(), roomId: row.room_id ?? "" };
}
function presentRoom(row, messages = []) {
  const game = new import_chess.Chess();
  if (row.pgn) game.loadPgn(row.pgn);
  let whiteMs = Number(row.white_remaining_ms ?? 0), blackMs = Number(row.black_remaining_ms ?? 0);
  if (row.status === "active" && row.last_move_at && row.time_control !== "none") {
    const elapsed = Math.max(0, Date.now() - new Date(row.last_move_at).getTime());
    if (row.turn === "w") whiteMs = Math.max(0, whiteMs - elapsed);
    else blackMs = Math.max(0, blackMs - elapsed);
  }
  return { roomId: row.id, mode: "invite-online", pgn: row.pgn, fen: row.fen, turn: row.turn, isGameOver: row.status === "completed", gameResult: row.end_reason, winner: row.winner, whitePlayer: { id: row.white_id, name: `${row.white_name} ${row.white_surname}`.trim() }, blackPlayer: { id: row.black_id, name: `${row.black_name} ${row.black_surname}`.trim() }, timeControl: row.time_control, whiteTimeRemaining: Math.ceil(whiteMs / 1e3), blackTimeRemaining: Math.ceil(blackMs / 1e3), history: game.history(), chatMessages: messages.map((item) => ({ id: item.id, senderId: item.sender_id, senderName: `${item.sender_name} ${item.sender_surname}`.trim(), text: item.message, timestamp: new Date(item.created_at).toISOString(), isReaction: item.is_reaction })), drawOfferedBy: row.draw_offered_by, createdAt: new Date(row.created_at).toISOString(), revision: row.revision };
}
function presentResult(row) {
  const game = new import_chess.Chess();
  if (row.pgn) try {
    game.loadPgn(row.pgn);
  } catch {
  }
  const history = game.history();
  const winner = row.winner === "draw" ? "draw" : row.winner === "w" ? "w" : "b";
  return {
    id: row.id,
    whitePlayer: { id: row.white_id, name: `${row.white_name} ${row.white_surname}`.trim() },
    blackPlayer: { id: row.black_id, name: `${row.black_name} ${row.black_surname}`.trim() },
    winner,
    resultScore: winner === "draw" ? "1/2-1/2" : winner === "w" ? "1-0" : "0-1",
    endReason: row.end_reason ?? "checkmate",
    reasonText: row.end_reason ?? "",
    timeControl: row.time_control,
    movesCount: history.length,
    history,
    date: new Date(row.updated_at).toISOString(),
    mode: "invite-online"
  };
}
function chessTimeMs(value) {
  return value === "none" ? null : { "1m": 6e4, "3m": 18e4, "5m": 3e5, "10m": 6e5 }[value];
}
function chessOutcome(game) {
  if (!game.isGameOver()) return null;
  if (game.isCheckmate()) return { winner: game.turn() === "w" ? "b" : "w", reason: "checkmate" };
  if (game.isStalemate()) return { winner: "draw", reason: "stalemate" };
  if (game.isThreefoldRepetition()) return { winner: "draw", reason: "threefold_repetition" };
  if (game.isInsufficientMaterial()) return { winner: "draw", reason: "insufficient_material" };
  return { winner: "draw", reason: "fifty_move_rule" };
}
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
function programRoutes(db, production, storage, stream = createChessStream(), options = {}) {
  const router = import_express3.default.Router();
  const publishRoom = async (roomId) => {
    if (!stream.subscriberCount(roomId)) return;
    const room = (await db.query(`${chessRoomQuery} WHERE r.id=?`, [roomId])).rows[0];
    if (!room) return;
    const messages = await db.query("SELECT m.*,a.name sender_name,a.surname sender_surname FROM chess_messages m JOIN accounts a ON a.id=m.sender_id WHERE m.room_id=? ORDER BY m.created_at ASC LIMIT 200", [roomId]);
    stream.publish(roomId, "room", { room: presentRoom(room, messages.rows) });
  };
  const backgroundTasks = options.backgroundTasks !== false;
  const sweep = backgroundTasks ? setInterval(() => {
    void sweepChessTimeouts(db, publishRoom).catch((error) => console.error("chess timeout sweep failed", { name: error instanceof Error ? error.name : "UnknownError" }));
  }, 5e3) : void 0;
  sweep?.unref?.();
  const attachmentSweep = backgroundTasks ? setInterval(() => {
    void sweepUnboundAttachments(db, storage).catch((error) => console.error("attachment sweep failed", { name: error instanceof Error ? error.name : "UnknownError" }));
  }, 60 * 60 * 1e3) : void 0;
  attachmentSweep?.unref?.();
  const resolveRsvpNames = async (events) => {
    const ids = /* @__PURE__ */ new Set();
    for (const event of events) for (const id of event.rsvps ?? []) if (typeof id === "string") ids.add(id);
    if (!ids.size) return {};
    const wanted = inList([...ids]);
    const { rows } = await db.query(
      `SELECT id,name,surname FROM accounts WHERE id IN ${wanted.clause}`,
      wanted.values
    );
    return Object.fromEntries(rows.map((row) => [row.id, `${row.name} ${row.surname}`.trim()]));
  };
  const run = (fn) => (req, res, next) => {
    void approvedActor(db, req, production).then((actor) => fn(req, res, actor)).catch(next);
  };
  router.get("/entries", run(async (req, res, actor) => {
    const query = import_zod5.z.object({
      limit: import_zod5.z.coerce.number().int().min(1).max(500).default(500),
      offset: import_zod5.z.coerce.number().int().min(0).max(1e5).default(0)
    }).strict().parse(req.query);
    const scope = `publication_status='published' OR author_id=? OR ?=TRUE`;
    const scopeValues = [actor.profileId, manager(actor)];
    const { rows } = await db.query(
      `SELECT * FROM program_entries WHERE ${scope} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [...scopeValues, query.limit + 1, query.offset]
    );
    const page = rows.slice(0, query.limit);
    const events = [], initiatives = [];
    for (const row of page) {
      const value = { ...parseJson(row.data), id: row.id, publicationStatus: row.publication_status, revision: row.revision };
      if (row.kind === "event") events.push(value);
      else initiatives.push(value);
    }
    const total = await db.query(`SELECT COUNT(*) AS n FROM program_entries WHERE ${scope}`, scopeValues);
    res.json({ events, initiatives, rsvpNames: await resolveRsvpNames(events), nextOffset: rows.length > query.limit ? query.offset + query.limit : null, total: Number(total.rows[0]?.n ?? page.length) });
  }));
  router.post("/entries", run(async (req, res, actor) => {
    const input = import_zod5.z.discriminatedUnion("kind", [import_zod5.z.object({ kind: import_zod5.z.literal("event"), entry: eventSchema }).strict(), import_zod5.z.object({ kind: import_zod5.z.literal("initiative"), entry: initiativeSchema }).strict()]).parse(req.body);
    const id = (0, import_node_crypto6.randomUUID)();
    const publication = manager(actor) ? "published" : "pending";
    const data = input.kind === "event" ? { ...input.entry, organizerProfileId: actor.profileId, organizerName: actor.fullName, rsvps: [actor.profileId] } : { ...input.entry, leadProfileId: actor.profileId, leadName: actor.fullName };
    await db.transaction(async (tx) => {
      await tx.query("INSERT INTO program_entries(id,kind,data,author_id,publication_status) VALUES(?,?,?,?,?)", [id, input.kind, JSON.stringify(data), actor.profileId, publication]);
      await audit(tx, actor.profileId, `program.${input.kind}.create`, id);
    });
    res.status(201).json({ entry: { ...data, id, publicationStatus: publication, revision: 1 } });
  }));
  router.patch("/entries/:id/publication", run(async (req, res, actor) => {
    if (!manager(actor)) throw new HttpError(403, "Administrator approval is required.");
    const { status } = import_zod5.z.object({ status: import_zod5.z.enum(["published", "rejected"]) }).strict().parse(req.body);
    await db.transaction(async (tx) => {
      const { rows } = await tx.query("SELECT id FROM program_entries WHERE id=? FOR UPDATE", [req.params.id]);
      if (!rows[0]) throw new HttpError(404, "Entry not found.");
      await tx.query(`UPDATE program_entries SET publication_status=?,revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?`, [status, req.params.id]);
      await audit(tx, actor.profileId, `program.entry.${status}`, req.params.id);
    });
    res.json({ success: true });
  }));
  router.post("/events/:id/rsvp", run(async (req, res, actor) => {
    const updated = await db.transaction(async (tx) => {
      const result = await tx.query(`SELECT * FROM program_entries WHERE id=? AND kind='event' AND publication_status='published' FOR UPDATE`, [req.params.id]);
      const raw = result.rows[0];
      if (!raw) throw new HttpError(404, "Published event not found.");
      const row = { ...raw, data: parseJson(raw.data) };
      const current = Array.isArray(row.data.rsvps) ? row.data.rsvps.filter((id) => typeof id === "string") : [];
      const leaving = current.includes(actor.profileId);
      const closed = row.data.status === "Cancelled" || row.data.status === "Completed";
      if (closed && !leaving) throw new HttpError(409, row.data.status === "Cancelled" ? "This event has been cancelled and is no longer taking attendees." : "This event has already finished and is no longer taking attendees.");
      const next = leaving ? current.filter((id) => id !== actor.profileId) : [.../* @__PURE__ */ new Set([...current, actor.profileId])];
      await tx.query(`UPDATE program_entries SET data=JSON_SET(data,'$.rsvps',JSON_EXTRACT(?,'$')),revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?`, [JSON.stringify(next), row.id]);
      await audit(tx, actor.profileId, "program.event.rsvp", row.id);
      return next;
    });
    res.json({ rsvps: updated, rsvpNames: await resolveRsvpNames([{ rsvps: updated }]) });
  }));
  router.get("/settings", run(async (_req, res) => {
    const { rows } = await db.query("SELECT data,revision FROM site_settings WHERE singleton_id=1");
    res.json({ settings: rows[0] ? parseJson(rows[0].data) : null, revision: rows[0]?.revision ?? 0 });
  }));
  router.put("/settings", run(async (req, res, actor) => {
    if (actor.role !== "master_admin") throw new HttpError(403, "Only the program administrator can change global settings.");
    const input = import_zod5.z.object({ settings: settingsSchema, revision: import_zod5.z.number().int().min(0) }).strict().parse(req.body);
    const result = await db.transaction(async (tx) => {
      const existing = await tx.query("SELECT revision FROM site_settings WHERE singleton_id=1 FOR UPDATE");
      const revision = existing.rows[0]?.revision ?? 0;
      if (revision !== input.revision) throw new HttpError(409, "Settings changed elsewhere. Reload before saving.");
      if (revision === 0) await tx.query("INSERT INTO site_settings(singleton_id,data) VALUES(1,?)", [JSON.stringify(input.settings)]);
      else await tx.query("UPDATE site_settings SET data=?,revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE singleton_id=1", [JSON.stringify(input.settings)]);
      await audit(tx, actor.profileId, "settings.update", "1");
      return revision + 1;
    });
    res.json({ settings: input.settings, revision: result });
  }));
  router.get("/visits", run(async (_req, res, actor) => {
    const { rows } = await db.query("SELECT * FROM visit_passes WHERE requester_id=? OR target_id=? ORDER BY requested_at DESC LIMIT 500", [actor.profileId, actor.profileId]);
    const ids = [...new Set(rows.flatMap((row) => [row.requester_id, row.target_id]))];
    const list = inList(ids);
    const people = ids.length ? await db.query(`SELECT id,name,surname,email,role FROM accounts WHERE id IN ${list.clause}`, list.values) : { rows: [] };
    const map = new Map(people.rows.map((person) => [person.id, person]));
    res.json({ passes: rows.map((row) => visitPresent(row, map)) });
  }));
  router.post("/visits", run(async (req, res, actor) => {
    const input = import_zod5.z.object({ type: import_zod5.z.enum(["request", "invitation"]), otherProfileId: import_zod5.z.string().uuid(), duration: durationSchema.default("1_week"), message: import_zod5.z.string().trim().max(1e3).default("") }).strict().parse(req.body);
    if (input.otherProfileId === actor.profileId) throw new HttpError(400, "Cannot create a visit pass for yourself.");
    const exists = await db.query("SELECT id FROM accounts WHERE id=? AND status=?", [input.otherProfileId, "Approved"]);
    if (!exists.rows[0]) throw new HttpError(404, "Approved participant not found.");
    const requester = input.type === "request" ? actor.profileId : input.otherProfileId;
    const target = input.type === "request" ? input.otherProfileId : actor.profileId;
    const settled = await db.query("SELECT status FROM visit_passes WHERE requester_id=? AND target_id=?", [requester, target]);
    if (settled.rows[0] && settled.rows[0].status !== "pending") {
      throw new HttpError(409, `This visit pass has already been ${settled.rows[0].status}. Ask the profile owner to change it.`);
    }
    const id = (0, import_node_crypto6.randomUUID)();
    const status = input.type === "invitation" ? "approved" : "pending";
    const expires = status === "approved" ? durationDate(input.duration) : null;
    await db.transaction(async (tx) => {
      await tx.query(`INSERT INTO visit_passes(id,requester_id,target_id,pass_type,status,duration,message,approved_at,expires_at) VALUES(?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE id=VALUES(id),pass_type=VALUES(pass_type),status=VALUES(status),duration=VALUES(duration),message=VALUES(message),requested_at=UTC_TIMESTAMP(3),approved_at=VALUES(approved_at),expires_at=VALUES(expires_at)`, [id, requester, target, input.type, status, input.duration, input.message, status === "approved" ? /* @__PURE__ */ new Date() : null, expires]);
      await audit(tx, actor.profileId, `visit.${input.type}`, id);
    });
    res.status(201).json({ success: true });
  }));
  router.patch("/visits/:id", run(async (req, res, actor) => {
    const input = import_zod5.z.object({ status: import_zod5.z.enum(["approved", "rejected", "revoked"]), duration: durationSchema.optional() }).strict().parse(req.body);
    const result = await db.query("SELECT * FROM visit_passes WHERE id=?", [req.params.id]);
    const pass = result.rows[0];
    if (!pass) throw new HttpError(404, "Visit pass not found.");
    if (input.status === "revoked") {
      if (actor.profileId !== pass.requester_id && actor.profileId !== pass.target_id) throw new HttpError(403, "Cannot revoke this pass.");
    } else if (actor.profileId !== pass.target_id) throw new HttpError(403, "Only the profile owner can decide this request.");
    const duration = input.duration ?? pass.duration ?? "1_week";
    const expires = input.status === "approved" ? durationDate(duration) : null;
    await db.transaction(async (tx) => {
      await tx.query("UPDATE visit_passes SET status=?,duration=?,approved_at=?,expires_at=? WHERE id=?", [input.status, duration, input.status === "approved" ? /* @__PURE__ */ new Date() : null, expires, pass.id]);
      await audit(tx, actor.profileId, `visit.${input.status}`, pass.id);
    });
    res.json({ success: true });
  }));
  router.post("/submissions", run(async (req, res, actor) => {
    const input = submissionSchema.parse(req.body);
    const id = (0, import_node_crypto6.randomUUID)();
    await db.transaction(async (tx) => {
      await tx.query("INSERT INTO submissions(id,actor_id,kind,payload) VALUES(?,?,?,?)", [id, actor.profileId, input.kind, JSON.stringify(input)]);
      await audit(tx, actor.profileId, "submission.received", id);
    });
    res.status(202).json({ receiptId: id, status: "received" });
  }));
  router.post("/attachments", import_express3.default.raw({ type: "application/pdf", limit: MAX_ATTACHMENT_BYTES }), run(async (req, res, actor) => {
    const kind = import_zod5.z.enum(["smart_goals", "crystal_assessment"]).parse(req.get("X-Leap-Attachment-Kind"));
    const ownerId = import_zod5.z.string().uuid().parse(req.get("X-Leap-Attachment-Owner") ?? actor.profileId);
    if (ownerId !== actor.profileId) {
      const owner = await db.query("SELECT city,is_owner FROM accounts WHERE id=? AND status=?", [ownerId, "Approved"]);
      const target = owner.rows[0];
      if (!target) throw new HttpError(404, "Profile owner not found.");
      if (target.is_owner || actor.role !== "master_admin" && (actor.role !== "system_admin" || actor.city !== target.city)) throw new HttpError(403, "You cannot upload attachments for this profile.");
    }
    let name = "document.pdf";
    try {
      name = decodeURIComponent(req.get("X-Leap-Filename") ?? name);
    } catch {
      throw new HttpError(400, "Invalid file name.");
    }
    name = import_zod5.z.string().trim().min(1).max(160).refine((value) => value.toLowerCase().endsWith(".pdf"), "Use a PDF filename.").parse(name.replace(/[\u0000-\u001f\u007f]/g, ""));
    if (!Buffer.isBuffer(req.body) || req.body.length < 5 || req.body.length > MAX_ATTACHMENT_BYTES || req.body.subarray(0, 5).toString("ascii") !== "%PDF-") throw new HttpError(400, `The file is not a valid PDF or exceeds ${Math.floor(MAX_ATTACHMENT_BYTES / (1024 * 1024))} MB.`);
    const active = findActiveContent(req.body);
    if (active) throw new HttpError(400, `Active or embedded PDF content is not accepted (found /${active}).`);
    const id = (0, import_node_crypto6.randomUUID)(), hash = (0, import_node_crypto6.createHash)("sha256").update(req.body).digest("hex");
    const storagePath = await storage.put(id, req.body);
    await db.transaction(async (tx) => {
      await tx.query("INSERT INTO attachments(id,owner_id,attachment_kind,original_name,media_type,size_bytes,sha256,storage_path) VALUES(?,?,?,?,?,?,?,?)", [id, ownerId, kind, name, "application/pdf", req.body.length, hash, storagePath]);
      await audit(tx, actor.profileId, "attachment.upload", id);
    });
    res.status(201).json({ attachment: { id, name, url: `/api/program/attachments/${id}`, size: req.body.length, sha256: hash } });
  }));
  router.get("/attachments/:id", run(async (req, res, actor) => {
    const id = import_zod5.z.string().uuid().parse(req.params.id);
    const result = await db.query(`SELECT f.*,a.city FROM attachments f JOIN accounts a ON a.id=f.owner_id WHERE f.id=?`, [id]);
    const file = result.rows[0];
    if (!file) throw new HttpError(404, "Attachment not found.");
    if (file.owner_id !== actor.profileId && !(actor.role === "master_admin" || actor.role === "system_admin" && actor.city === file.city)) throw new HttpError(403, "You cannot access this attachment.");
    const bytes = await readAttachmentBytes(storage, file);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Length", String(bytes.length));
    res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Disposition", `attachment; filename="document.pdf"; filename*=UTF-8''${encodeURIComponent(file.original_name)}`);
    res.send(bytes);
  }));
  router.get("/chess/results", run(async (req, res) => {
    const query = import_zod5.z.object({
      limit: import_zod5.z.coerce.number().int().min(1).max(500).default(200),
      offset: import_zod5.z.coerce.number().int().min(0).max(1e5).default(0)
    }).strict().parse(req.query);
    const { rows } = await db.query(
      `${chessRoomQuery} WHERE r.status='completed' AND r.winner IS NOT NULL ORDER BY r.completed_at DESC, r.id DESC LIMIT ? OFFSET ?`,
      [query.limit + 1, query.offset]
    );
    const page = rows.slice(0, query.limit);
    const total = await db.query("SELECT COUNT(*) AS n FROM chess_rooms WHERE status='completed' AND winner IS NOT NULL");
    res.json({ results: page.map(presentResult), nextOffset: rows.length > query.limit ? query.offset + query.limit : null, total: Number(total.rows[0]?.n ?? page.length) });
  }));
  router.get("/chess", run(async (_req, res, actor) => {
    const invites = await db.query(`${chessInvitationQuery} WHERE i.sender_id=? OR i.target_id=? ORDER BY i.created_at DESC LIMIT 100`, [actor.profileId, actor.profileId]);
    const rooms = await db.query(`${chessRoomQuery} WHERE r.white_id=? OR r.black_id=? ORDER BY r.updated_at DESC LIMIT 50`, [actor.profileId, actor.profileId]);
    res.json({ invitations: invites.rows.map(presentInvitation), rooms: rooms.rows.map((row) => presentRoom(row)) });
  }));
  router.post("/chess/invitations", run(async (req, res, actor) => {
    const input = import_zod5.z.object({ targetId: import_zod5.z.string().uuid(), timeControl: timeControlSchema, preferredColor: colorPreferenceSchema }).strict().parse(req.body);
    if (input.targetId === actor.profileId) throw new HttpError(400, "Choose another participant.");
    const target = await db.query("SELECT id FROM accounts WHERE id=? AND status=?", [input.targetId, "Approved"]);
    if (!target.rows[0]) throw new HttpError(404, "Approved participant not found.");
    const duplicate = await db.query("SELECT id FROM chess_invitations WHERE status='pending' AND ((sender_id=? AND target_id=?) OR (sender_id=? AND target_id=?))", [actor.profileId, input.targetId, input.targetId, actor.profileId]);
    if (duplicate.rows[0]) throw new HttpError(409, "A pending invitation already exists.");
    const id = (0, import_node_crypto6.randomUUID)();
    await db.transaction(async (tx) => {
      await tx.query("INSERT INTO chess_invitations(id,sender_id,target_id,time_control,preferred_color) VALUES(?,?,?,?,?)", [id, actor.profileId, input.targetId, input.timeControl, input.preferredColor]);
      await audit(tx, actor.profileId, "chess.invitation.create", id);
    });
    const created = await db.query(`${chessInvitationQuery} WHERE i.id=?`, [id]);
    res.status(201).json({ invitation: presentInvitation(created.rows[0]) });
  }));
  router.patch("/chess/invitations/:id", run(async (req, res, actor) => {
    const input = import_zod5.z.object({ status: import_zod5.z.enum(["accepted", "declined"]) }).strict().parse(req.body);
    const result = await db.transaction(async (tx) => {
      const invitation = (await tx.query("SELECT * FROM chess_invitations WHERE id=? FOR UPDATE", [req.params.id])).rows[0];
      if (!invitation) throw new HttpError(404, "Invitation not found.");
      if (invitation.target_id !== actor.profileId) throw new HttpError(403, "Only the invited participant can respond.");
      if (invitation.status !== "pending") throw new HttpError(409, "Invitation has already been answered.");
      let roomId;
      if (input.status === "accepted") {
        roomId = (0, import_node_crypto6.randomUUID)();
        const senderWhite = invitation.preferred_color === "white" || invitation.preferred_color === "random" && (0, import_node_crypto6.randomInt)(2) === 0;
        const whiteId = senderWhite ? invitation.sender_id : invitation.target_id;
        const blackId = senderWhite ? invitation.target_id : invitation.sender_id;
        const chess = new import_chess.Chess(), initialTime = chessTimeMs(invitation.time_control);
        await tx.query("INSERT INTO chess_rooms(id,white_id,black_id,invitation_id,time_control,pgn,fen,turn,white_remaining_ms,black_remaining_ms) VALUES(?,?,?,?,?,?,?,?,?,?)", [roomId, whiteId, blackId, invitation.id, invitation.time_control, "", chess.fen(), chess.turn(), initialTime, initialTime]);
      }
      await tx.query("UPDATE chess_invitations SET status=?,room_id=?,responded_at=UTC_TIMESTAMP(3) WHERE id=?", [input.status, roomId ?? null, invitation.id]);
      await audit(tx, actor.profileId, `chess.invitation.${input.status}`, invitation.id);
      return roomId;
    });
    if (!result) return res.json({ success: true });
    const room = (await db.query(`${chessRoomQuery} WHERE r.id=?`, [result])).rows[0];
    res.json({ room: presentRoom(room) });
  }));
  router.get("/chess/rooms/:id/stream", run(async (req, res, actor) => {
    const id = import_zod5.z.string().uuid().parse(req.params.id);
    const room = (await db.query("SELECT id FROM chess_rooms WHERE id=? AND (white_id=? OR black_id=?)", [id, actor.profileId, actor.profileId])).rows[0];
    if (!room) throw new HttpError(404, "Chess room not found.");
    stream.subscribe(id, res);
    const current = (await db.query(`${chessRoomQuery} WHERE r.id=?`, [id])).rows[0];
    const messages = await db.query("SELECT m.*,a.name sender_name,a.surname sender_surname FROM chess_messages m JOIN accounts a ON a.id=m.sender_id WHERE m.room_id=? ORDER BY m.created_at ASC LIMIT 200", [id]);
    if (current) res.write(`event: room
data: ${JSON.stringify({ room: presentRoom(current, messages.rows) })}

`);
  }));
  router.get("/chess/rooms/:id", run(async (req, res, actor) => {
    await db.query(`UPDATE chess_rooms SET status='completed',winner=CASE turn WHEN 'w' THEN 'b' ELSE 'w' END,end_reason='timeout',revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=UTC_TIMESTAMP(3) WHERE id=? AND (white_id=? OR black_id=?) AND ${CHESS_TIMEOUT_PREDICATE}`, [req.params.id, actor.profileId, actor.profileId]);
    const room = (await db.query(`${chessRoomQuery} WHERE r.id=? AND (r.white_id=? OR r.black_id=?)`, [req.params.id, actor.profileId, actor.profileId])).rows[0];
    if (!room) throw new HttpError(404, "Chess room not found.");
    const messages = await db.query("SELECT m.*,a.name sender_name,a.surname sender_surname FROM chess_messages m JOIN accounts a ON a.id=m.sender_id WHERE m.room_id=? ORDER BY m.created_at ASC LIMIT 200", [room.id]);
    res.json({ room: presentRoom(room, messages.rows) });
  }));
  router.post("/chess/rooms/:id/moves", run(async (req, res, actor) => {
    const input = import_zod5.z.object({ from: import_zod5.z.string().regex(/^[a-h][1-8]$/), to: import_zod5.z.string().regex(/^[a-h][1-8]$/), promotion: import_zod5.z.enum(["q", "r", "b", "n"]).optional(), revision: import_zod5.z.number().int().positive() }).strict().parse(req.body);
    const updated = await db.transaction(async (tx) => {
      const room2 = (await tx.query("SELECT * FROM chess_rooms WHERE id=? FOR UPDATE", [req.params.id])).rows[0];
      if (!room2) throw new HttpError(404, "Chess room not found.");
      if (room2.status !== "active") throw new HttpError(409, "This game has ended.");
      if (room2.revision !== input.revision) throw new HttpError(409, "The game changed. Reload the latest position.");
      const actorColor = actor.profileId === room2.white_id ? "w" : actor.profileId === room2.black_id ? "b" : null;
      if (!actorColor) throw new HttpError(403, "You are not a participant in this game.");
      if (room2.turn !== actorColor) throw new HttpError(403, "It is not your turn.");
      let whiteMs = Number(room2.white_remaining_ms ?? 0), blackMs = Number(room2.black_remaining_ms ?? 0);
      if (room2.time_control !== "none" && room2.last_move_at) {
        const elapsed = Math.max(0, Date.now() - new Date(room2.last_move_at).getTime());
        if (room2.turn === "w") whiteMs -= elapsed;
        else blackMs -= elapsed;
        if ((room2.turn === "w" ? whiteMs : blackMs) <= 0) {
          await tx.query("UPDATE chess_rooms SET status='completed',winner=?,end_reason='timeout',revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=UTC_TIMESTAMP(3),white_remaining_ms=?,black_remaining_ms=? WHERE id=?", [room2.turn === "w" ? "b" : "w", Math.max(0, whiteMs), Math.max(0, blackMs), room2.id]);
          await audit(tx, actor.profileId, "chess.timeout", room2.id);
          return room2.id;
        }
      }
      const game = new import_chess.Chess();
      if (room2.pgn) game.loadPgn(room2.pgn);
      let move;
      try {
        move = game.move({ from: input.from, to: input.to, promotion: input.promotion ?? "q" });
      } catch {
        throw new HttpError(400, "Illegal chess move.");
      }
      if (!move) throw new HttpError(400, "Illegal chess move.");
      const outcome = chessOutcome(game);
      await tx.query("UPDATE chess_rooms SET pgn=?,fen=?,turn=?,status=?,winner=?,end_reason=?,revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=?,draw_offered_by=NULL,white_remaining_ms=?,black_remaining_ms=?,last_move_at=CASE WHEN ?=TRUE THEN NULL ELSE UTC_TIMESTAMP(3) END WHERE id=?", [game.pgn(), game.fen(), game.turn(), outcome ? "completed" : "active", outcome?.winner ?? null, outcome?.reason ?? null, outcome ? /* @__PURE__ */ new Date() : null, Math.max(0, whiteMs), Math.max(0, blackMs), !!outcome, room2.id]);
      await audit(tx, actor.profileId, "chess.move", room2.id);
      return room2.id;
    });
    const room = (await db.query(`${chessRoomQuery} WHERE r.id=?`, [updated])).rows[0];
    await publishRoom(updated);
    res.json({ room: presentRoom(room) });
  }));
  router.post("/chess/rooms/:id/actions", run(async (req, res, actor) => {
    const { action } = import_zod5.z.object({ action: import_zod5.z.enum(["resign", "offer_draw", "accept_draw"]) }).strict().parse(req.body);
    await db.transaction(async (tx) => {
      const room2 = (await tx.query("SELECT * FROM chess_rooms WHERE id=? FOR UPDATE", [req.params.id])).rows[0];
      if (!room2) throw new HttpError(404, "Chess room not found.");
      if (room2.status !== "active") throw new HttpError(409, "This game has ended.");
      const color = actor.profileId === room2.white_id ? "w" : actor.profileId === room2.black_id ? "b" : null;
      if (!color) throw new HttpError(403, "You are not a participant in this game.");
      if (action === "resign") await tx.query("UPDATE chess_rooms SET status='completed',winner=?,end_reason='resignation',revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=UTC_TIMESTAMP(3) WHERE id=?", [color === "w" ? "b" : "w", room2.id]);
      else if (action === "offer_draw") await tx.query("UPDATE chess_rooms SET draw_offered_by=?,revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?", [color, room2.id]);
      else {
        if (!room2.draw_offered_by || room2.draw_offered_by === color) throw new HttpError(409, "There is no opponent draw offer to accept.");
        await tx.query("UPDATE chess_rooms SET status='completed',winner='draw',end_reason='draw_agreement',revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=UTC_TIMESTAMP(3) WHERE id=?", [room2.id]);
      }
      await audit(tx, actor.profileId, `chess.${action}`, room2.id);
    });
    const room = (await db.query(`${chessRoomQuery} WHERE r.id=?`, [req.params.id])).rows[0];
    await publishRoom(req.params.id);
    res.json({ room: presentRoom(room) });
  }));
  router.post("/chess/rooms/:id/messages", run(async (req, res, actor) => {
    const input = import_zod5.z.object({ message: import_zod5.z.string().trim().min(1).max(500), isReaction: import_zod5.z.boolean().default(false) }).strict().parse(req.body);
    const room = await db.query("SELECT id FROM chess_rooms WHERE id=? AND (white_id=? OR black_id=?)", [req.params.id, actor.profileId, actor.profileId]);
    if (!room.rows[0]) throw new HttpError(404, "Chess room not found.");
    const id = (0, import_node_crypto6.randomUUID)();
    await db.transaction(async (tx) => {
      await tx.query("INSERT INTO chess_messages(id,room_id,sender_id,message,is_reaction) VALUES(?,?,?,?,?)", [id, req.params.id, actor.profileId, input.message, input.isReaction]);
      await audit(tx, actor.profileId, "chess.message", req.params.id);
    });
    await publishRoom(req.params.id);
    res.status(201).json({ message: { id, senderId: actor.profileId, senderName: actor.fullName, text: input.message, timestamp: (/* @__PURE__ */ new Date()).toISOString(), isReaction: input.isReaction } });
  }));
  return router;
}
function durationDate(duration) {
  if (duration === "permanent") return null;
  const days = { "1_day": 1, "3_days": 3, "1_week": 7, "1_month": 30 }[duration];
  return new Date(Date.now() + days * 864e5);
}

// server/cluster.ts
var import_redis = require("redis");
var import_node_crypto7 = require("node:crypto");
var import_rate_limit_redis = __toESM(require("rate-limit-redis"), 1);
function localCluster() {
  return {
    shared: false,
    rateLimitStore: () => void 0,
    publish: async () => {
    },
    subscribe: async () => () => {
    },
    describe: () => "single instance (no REDIS_URL): rate limits and the chess stream are process-local",
    close: async () => {
    }
  };
}
async function redisCluster(url, scope = "default") {
  const namespace = `leap:${(0, import_node_crypto7.createHash)("sha256").update(scope).digest("hex").slice(0, 16)}`;
  const scoped = (name) => `${namespace}:${name}`;
  const client = (0, import_redis.createClient)({ url });
  client.on("error", (error) => console.error(JSON.stringify({
    event: "redis.error",
    message: error instanceof Error ? error.message : "unknown"
  })));
  try {
    await client.connect();
  } catch (error) {
    client.destroy();
    throw error;
  }
  const subscriber = client.duplicate();
  subscriber.on("error", (error) => console.error(JSON.stringify({
    event: "redis.subscriber.error",
    message: error instanceof Error ? error.message : "unknown"
  })));
  try {
    await subscriber.connect();
  } catch (error) {
    subscriber.destroy();
    await client.close().catch(() => client.destroy());
    throw error;
  }
  return {
    shared: true,
    rateLimitStore: (prefix) => new import_rate_limit_redis.default({
      prefix: `${scoped(`rl:${prefix}`)}:`,
      sendCommand: (...args) => client.sendCommand(args)
    }),
    publish: async (channel, payload) => {
      await client.publish(scoped(channel), payload);
    },
    subscribe: async (channel, handler2) => {
      const listener = (message) => handler2(message);
      const scopedChannel = scoped(channel);
      await subscriber.subscribe(scopedChannel, listener);
      return () => {
        void subscriber.unsubscribe(scopedChannel, listener).catch(() => {
        });
      };
    },
    describe: () => "clustered via Redis: rate limits and the chess stream are shared across instances",
    close: async () => {
      await subscriber.quit().catch(() => {
      });
      await client.quit().catch(() => {
      });
    }
  };
}
async function openCluster(redisUrl, scope = "default") {
  return redisUrl ? redisCluster(redisUrl, scope) : localCluster();
}

// server/api.ts
function createApi(db, options) {
  const api = import_express4.default.Router();
  const cluster = options.cluster ?? localCluster();
  const cookieOptions = { httpOnly: true, secure: options.production, sameSite: "strict", path: "/", maxAge: 8 * 60 * 60 * 1e3 };
  const setCookie = (res, token) => res.cookie(cookieName(options.production), token, cookieOptions);
  const run = (operation) => (req, res, next) => {
    void operation(req, res).catch(next);
  };
  api.use(requestLogging(options.logger));
  api.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  api.use((req, _res, next) => {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
    const attachmentPdf = req.path === "/program/attachments" && req.method === "POST" && req.is("application/pdf");
    if (req.headers.origin !== options.origin || req.get("X-Leap-Request") !== "1" || !req.is("application/json") && !attachmentPdf) {
      return next(new HttpError(403, "Request origin or content type is not allowed."));
    }
    next();
  });
  api.use(import_express4.default.json({ limit: "1mb", strict: true }));
  const authIdentifier = (req) => {
    const value = req.body;
    if (typeof value?.token === "string" && value.token) return `reset:${hashToken(value.token.trim())}`;
    const raw = typeof value?.identifier === "string" ? value.identifier : typeof value?.email === "string" ? value.email : void 0;
    return raw?.trim().toLowerCase().slice(0, 254) || void 0;
  };
  const perAccountLimit = (0, import_express_rate_limit.rateLimit)({
    windowMs: 15 * 60 * 1e3,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: cluster.rateLimitStore("auth-account"),
    // Falling back to the IP keeps a body-less or malformed request from skipping the
    // limiter entirely, which would otherwise be a free bypass.
    keyGenerator: (req) => {
      const id = authIdentifier(req);
      return id ? `id:${id}` : `ip:${(0, import_express_rate_limit.ipKeyGenerator)(req.ip ?? "")}`;
    },
    message: { error: "Too many attempts for this account. Please retry in a few minutes." }
  });
  const perHostLimit = (0, import_express_rate_limit.rateLimit)({
    windowMs: 15 * 60 * 1e3,
    limit: 120,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: cluster.rateLimitStore("auth-host"),
    message: { error: "Too many authentication attempts from this network. Please retry later." }
  });
  const authLimit = [perAccountLimit, perHostLimit];
  api.get("/live", (_req, res) => res.json({ status: "alive" }));
  api.get("/health", run(async (_req, res) => {
    await db.query("SELECT 1 FROM accounts LIMIT 1");
    res.json({ status: "ready" });
  }));
  api.get("/ready", run(async (_req, res) => {
    await db.query("SELECT 1 FROM accounts LIMIT 1");
    res.json({ status: "ready" });
  }));
  api.get("/auth/session", run(async (req, res) => {
    res.json({ session: await findSession(db, requestToken(req, options.production)) });
  }));
  api.post("/auth/register", authLimit, run(async (req, res) => {
    const result = await registerAccount(db, req.body, requestToken(req, options.production));
    setCookie(res, result.token);
    res.status(201).json({ success: true, session: result.session, profile: result.profile });
  }));
  api.post("/auth/login", authLimit, run(async (req, res) => {
    const input = import_zod6.z.object({ identifier: import_zod6.z.string().trim().min(1).max(254).toLowerCase(), password: import_zod6.z.string().min(1).max(128) }).strict().parse(req.body);
    const { rows } = await db.query(
      "SELECT * FROM accounts WHERE email = ? OR username = ?",
      [input.identifier, input.identifier]
    );
    const account = rows[0];
    const valid = await verifyPassword(input.password, account?.password_hash);
    if (!valid || !account || account.status === "Rejected") throw new HttpError(401, "Invalid credentials or unavailable account.");
    const token = await db.transaction((tx) => createSession(tx, account.id, requestToken(req, options.production)));
    setCookie(res, token);
    res.json({ success: true, session: sessionFor(account) });
  }));
  api.post("/auth/reset-password", authLimit, run(async (req, res) => {
    const input = import_zod6.z.object({ token: import_zod6.z.string().trim().max(64), password: passwordSchema }).strict().parse(req.body);
    await consumeResetToken(db, input.token, input.password);
    res.json({ success: true });
  }));
  api.post("/auth/logout", run(async (req, res) => {
    const token = requestToken(req, options.production);
    if (token) await db.query("DELETE FROM sessions WHERE token_hash = ?", [hashToken(token)]);
    res.clearCookie(cookieName(options.production), { httpOnly: true, secure: options.production, sameSite: "strict", path: "/" });
    res.json({ success: true });
  }));
  api.use("/profiles", (0, import_express_rate_limit.rateLimit)({
    windowMs: 6e4,
    limit: 90,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: cluster.rateLimitStore("profiles"),
    message: { error: "Too many profile requests. Please retry shortly." }
  }), profileRoutes(db, options.production, options.storage));
  api.use("/program", (0, import_express_rate_limit.rateLimit)({ windowMs: 6e4, limit: 120, standardHeaders: "draft-8", legacyHeaders: false, store: cluster.rateLimitStore("program"), message: { error: "Too many program requests. Please retry shortly." } }), programRoutes(db, options.production, options.storage, options.chessStream ?? createChessStream(cluster.shared ? cluster : void 0), { backgroundTasks: options.backgroundTasks }));
  api.use((_req, _res, next) => next(new HttpError(404, "API endpoint not found.")));
  api.use((error, req, res, _next) => {
    const requestId = req.requestId;
    if (error instanceof import_zod6.z.ZodError) return res.status(400).json({ error: "Invalid request.", requestId, fields: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })) });
    if (error instanceof HttpError) return res.status(error.status).json({ error: error.message, requestId });
    const status = error?.status;
    if (status === 413 || status === 400) return res.status(status).json({ error: status === 413 ? "Request is too large." : "Invalid JSON.", requestId });
    (options.logger ?? ((entry) => console.error(JSON.stringify(entry))))({
      event: "request.error",
      requestId: requestId ?? "unknown",
      method: req.method,
      path: req.path,
      errorName: error instanceof Error ? error.name : "UnknownError"
    });
    res.status(500).json({ error: "The operation could not be completed. Your changes were not saved.", requestId });
  });
  return api;
}

// server/blobStore.ts
var import_promises = require("node:fs/promises");
var import_node_path2 = __toESM(require("node:path"), 1);
var WEB_ROOT_SEGMENTS2 = ["htdocs", "www", "public_html", "wwwroot", "public", "web", "httpdocs"];
function resolveStorageDir(raw) {
  const value = (raw ?? "").trim();
  if (!value) {
    throw new Error("LEAP_STORAGE_DIR is required. Point it at a directory outside the web document root.");
  }
  if (!import_node_path2.default.isAbsolute(value)) {
    throw new Error("LEAP_STORAGE_DIR must be an absolute path; a relative path resolves inside the project.");
  }
  const resolved = import_node_path2.default.resolve(value);
  const segments = resolved.split(/[\\/]+/).filter(Boolean).map((segment) => segment.toLowerCase());
  const offending = segments.find((segment) => WEB_ROOT_SEGMENTS2.includes(segment));
  if (offending) {
    throw new Error(
      `LEAP_STORAGE_DIR must not sit inside a web document root (found "${offending}" in the path). Uploaded files there are served to anyone who can reach the web server.`
    );
  }
  const project = import_node_path2.default.resolve(process.cwd());
  if (resolved === project || resolved.startsWith(project + import_node_path2.default.sep)) {
    throw new Error("LEAP_STORAGE_DIR must not sit inside the project directory.");
  }
  return resolved;
}
function safeJoin(root, storagePath) {
  if (typeof storagePath !== "string" || !storagePath || import_node_path2.default.isAbsolute(storagePath)) {
    throw new Error("Invalid blob path.");
  }
  const resolved = import_node_path2.default.resolve(root, storagePath);
  if (resolved !== root && !resolved.startsWith(root + import_node_path2.default.sep)) {
    throw new Error("Blob path resolves outside the storage directory.");
  }
  return resolved;
}
function createBlobStore(storageDir) {
  const root = import_node_path2.default.resolve(storageDir);
  return {
    async put(id, body) {
      const shard = id.replace(/[^0-9a-f]/gi, "").slice(0, 2).toLowerCase().padEnd(2, "0");
      const relative = import_node_path2.default.posix.join(shard, `${id}.bin`);
      const target = safeJoin(root, relative);
      await (0, import_promises.mkdir)(import_node_path2.default.dirname(target), { recursive: true });
      await (0, import_promises.writeFile)(target, body);
      return relative;
    },
    async get(storagePath) {
      return (0, import_promises.readFile)(safeJoin(root, storagePath));
    },
    async remove(storagePath) {
      await (0, import_promises.rm)(safeJoin(root, storagePath), { force: true });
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

// server/app.ts
async function createServerApp(options = {}) {
  const production = options.production ?? process.env.NODE_ENV === "production";
  const app = (0, import_express5.default)();
  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3e3;
  app.set("trust proxy", parseTrustProxy(process.env.APP_TRUST_PROXY));
  const origin = process.env.APP_ORIGIN || `http://localhost:${port}`;
  if (production && (!process.env.APP_ORIGIN || new URL(origin).protocol !== "https:")) {
    throw new Error("Production APP_ORIGIN must be an explicit HTTPS origin.");
  }
  if (new URL(origin).origin !== origin) throw new Error("APP_ORIGIN must contain only scheme, host and port.");
  const storage = resolveBlobStore();
  const exposed = findExposedSecrets(process.cwd(), await (0, import_promises2.readdir)(process.cwd()));
  if (exposed.length) {
    const detail = `Credential files must not sit in a web document root: ${exposed.join(", ")}. Move them outside it.`;
    if (production) throw new Error(detail);
    console.warn(`WARNING: ${detail}`);
  }
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required. There is no embedded database fallback.");
  const db = await openDatabase({ url: databaseUrl });
  let cluster;
  let chessStream;
  try {
    cluster = await openCluster(process.env.REDIS_URL, origin);
    chessStream = createChessStream(cluster.shared ? cluster : void 0);
    await chessStream.ready();
    console.log(JSON.stringify({ event: "server.cluster", mode: cluster.describe() }));
    app.disable("x-powered-by");
    app.use(securityHeaders(production));
    app.use("/api", createApi(db, {
      production,
      origin,
      storage,
      cluster,
      chessStream,
      backgroundTasks: options.backgroundTasks
    }));
  } catch (error) {
    chessStream?.close();
    await cluster?.close();
    await db.close();
    throw error;
  }
  let closing;
  return {
    app,
    db,
    cluster,
    chessStream,
    close: () => closing ??= (async () => {
      chessStream.close();
      await cluster.close();
      await db.close();
    })()
  };
}

// server/serverlessApp.ts
var cached;
function boot() {
  return cached ??= createServerApp({ production: true, backgroundTasks: false }).catch((error) => {
    cached = void 0;
    throw error;
  });
}
async function handler(req, res) {
  if (req.url && !req.url.startsWith("/api")) {
    req.url = `/api${req.url.startsWith("/") ? "" : "/"}${req.url}`;
  }
  let app;
  try {
    app = await boot();
  } catch (error) {
    console.error(JSON.stringify({
      event: "serverless.boot_failed",
      errorName: error instanceof Error ? error.name : "UnknownError",
      message: error instanceof Error ? error.message : String(error)
    }));
    res.statusCode = 503;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "The service is not available. Please try again shortly." }));
    return;
  }
  app.app(req, res);
}
