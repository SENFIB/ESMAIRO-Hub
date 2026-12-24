// ESMAIRO Hub — License Worker (v2.1.0)
// Secure, Cloudflare KV-backed license & subscription backend.
// Deployed from this repository by Cloudflare Workers Builds.
//
// Public endpoints:
//   GET  /                                → health status
//   GET  /health                          → health status
//   GET  /check?key=...                   → verify license key (desktop & Android app gate)
//   GET  /verify?key=...                  → alias for /check
//
// Auth endpoints:
//   POST   /admin/auth/login              → { adminKey } → opaque session token + csrfToken
//   GET    /admin/auth/session            → current session metadata (Bearer token required)
//   POST   /admin/auth/logout             → revoke current session (Bearer + X-CSRF-Token)
//   GET    /admin/auth/sessions           → list active admin sessions (no raw tokens)
//   DELETE /admin/auth/sessions/:id       → revoke one session (Bearer + X-CSRF-Token)
//   POST   /admin/auth/revoke-all         → revoke other (or all) sessions (Bearer + X-CSRF-Token)
//
// Admin endpoints (Authorization: Bearer <token>; mutations also require X-CSRF-Token):
//   GET    /admin/overview                → real aggregated metrics & recent activity
//   GET    /admin/keys                    → list/search/filter/sort/paginate licenses
//   POST   /admin/keys                    → create license
//   GET    /admin/keys/:key               → license details (unmasked contact)
//   PATCH  /admin/keys/:key               → edit metadata (plan, holderName, contact, note)
//   POST   /admin/keys/:key/extend        → add months or days
//   POST   /admin/keys/:key/suspend       → suspend temporarily { days, subtractDays?, reason? }
//   POST   /admin/keys/:key/unsuspend     → lift suspension
//   POST   /admin/keys/:key/unlimited     → convert to unlimited
//   POST   /admin/keys/:key/limit         → convert back to limited { months?, days? }
//   POST   /admin/keys/:key/verify        → check effective client response without incrementing stats
//   DELETE /admin/keys/:key               → delete license
//   GET    /admin/audit                   → persistent audit log (search, filter, paginate)
//   GET    /admin/settings                → read Worker settings
//   PATCH  /admin/settings                → update Worker settings
//   GET    /admin/export?format=json|csv  → export licenses (formula-injection safe CSV)
//
// Required Worker configuration (see license-worker/README.md):
//   1. KV namespace binding named: LICENSES
//   2. Secret named: ADMIN_KEY (long random string — never commit to Git)
//   3. Optional var: ALLOWED_ORIGINS (comma-separated origins, defaults to https://senfib.github.io)

const SERVICE_NAME = "ESMAIRO Hub License";
const SERVICE_VERSION = "2.7.0";

const LEGACY_UUID_RE = /^((win|and)-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HW_ID_RE = /^(win|and)-[0-9a-f]{32}$/i;
const STALE_SEAT_MS = 7 * 24 * 60 * 60 * 1000;
const RECLAIM_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_RECLAIMS_PER_WINDOW = 5;

const LICENSE_PREFIX = "license:";
const SESSION_PREFIX = "session:";
const AUDIT_PREFIX = "audit:";
const LOGIN_RL_PREFIX = "rl:login:";
const ORDER_RL_PREFIX = "rl:order:";
const USDT_TX_PREFIX = "usdt_tx:";
const SETTINGS_KEY = "settings:global";
const USDT_TRC20_CONTRACT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const PRICING_PLANS = [1, 3, 6, 9, 12];
const DEFAULT_PRICES_TOMAN = { "1": 150000, "3": 390000, "6": 690000, "9": 950000, "12": 1190000 };
const DEFAULT_PRICES_USDT = { "1": 5, "3": 12, "6": 21, "9": 29, "12": 36 };
const ORDER_COOLDOWN_SEC = 24 * 60 * 60;
const USDT_MAX_AGE_MS = 72 * 60 * 60 * 1000;

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MIN_MS = 60 * 1000;
const LOCKOUT_MS = 15 * MIN_MS;
const AUDIT_MAX_TS = 9999999999999;
const AUDIT_KEEP_MAX = 500;
const CHECK_STAT_THROTTLE_MS = HOUR_MS;
const SESSION_TOUCH_THROTTLE_MS = 5 * MIN_MS;
const MAX_KV_SCAN = 2000;

const DEFAULT_ALLOWED_ORIGINS = ["https://senfib.github.io"];

const DEFAULT_SETTINGS = {
  maintenanceMode: false,
  maintenanceMessage: "License verification is temporarily paused for maintenance. Please try again shortly.",
  defaultPlan: "pro",
  defaultDurationMonths: 3,
  allowedPlans: ["pro", "standard", "trial"],
  keyPrefix: "ESMAIRO",
  expiringSoonDays: 7,
  sessionTtlHours: 12,
  maxLoginAttempts: 5,
  checkRateLimitPerMin: 60,
  poweredByEn: "Powered by Esmaeil",
  poweredByFa: "قدرت گرفته از اسماعیل",
  poweredByAr: "مدعوم من إسماعيل",
  pricesToman: { ...DEFAULT_PRICES_TOMAN },
  pricesUsdt: { ...DEFAULT_PRICES_USDT },
  usdtTrc20Wallet: "",
  emailOrdersEnabled: true,
  usdtAutoEnabled: true,
  purchasesEnabled: true,
  trialMode: false,
  trialDays: 3,
  updatedAt: null,
};

// Lightweight per-isolate rate-limit buckets for high-volume public /check requests
// (avoids burning KV write quotas during bursts or scans).
const publicCheckBuckets = new Map();

// ---------- crypto & encoding helpers ----------

const textEncoder = new TextEncoder();

async function sha256Bytes(value) {
  const buf = await crypto.subtle.digest("SHA-256", textEncoder.encode(String(value)));
  return new Uint8Array(buf);
}

async function sha256Hex(value) {
  const bytes = await sha256Bytes(value);
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, "0");
  return out;
}

async function timingSafeEqualStr(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const [ha, hb] = await Promise.all([sha256Bytes(a), sha256Bytes(b)]);
  let diff = 0;
  for (let i = 0; i < ha.length; i++) diff |= ha[i] ^ hb[i];
  return diff === 0;
}

function randomBytes(length) {
  const buf = new Uint8Array(length);
  crypto.getRandomValues(buf);
  return buf;
}

function randomHex(byteLength) {
  const bytes = randomBytes(byteLength);
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, "0");
  return out;
}

function randomBase64Url(byteLength) {
  const bytes = randomBytes(byteLength);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function randSegHex4() {
  const arr = new Uint16Array(1);
  crypto.getRandomValues(arr);
  return arr[0].toString(16).padStart(4, "0").toUpperCase();
}

function generateKey(prefix = "ESMAIRO") {
  const cleanPrefix = normalizeKeyPrefix(prefix) || "ESMAIRO";
  return `${cleanPrefix}-${randSegHex4()}-${randSegHex4()}-${randSegHex4()}-${randSegHex4()}`;
}

// ---------- CORS & HTTP response helpers ----------

function parseAllowedOrigins(env) {
  const raw = env && typeof env.ALLOWED_ORIGINS === "string" ? env.ALLOWED_ORIGINS : "";
  const list = raw
    .split(",")
    .map(s => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  return new Set(list.length ? list : DEFAULT_ALLOWED_ORIGINS);
}

function resolveCors(request, env, url, isPublic) {
  const origin = request.headers.get("origin");
  if (isPublic) {
    return { allowed: true, allowOrigin: "*" };
  }
  if (!origin) {
    return { allowed: true, allowOrigin: null };
  }
  const cleanOrigin = origin.replace(/\/+$/, "");
  if (cleanOrigin === url.origin) {
    return { allowed: true, allowOrigin: cleanOrigin };
  }
  const allowlist = parseAllowedOrigins(env);
  if (allowlist.has(cleanOrigin)) {
    return { allowed: true, allowOrigin: cleanOrigin };
  }
  return { allowed: false, allowOrigin: null };
}

function buildSecurityHeaders(cors, extra = {}) {
  const headers = {
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "no-referrer",
    "cache-control": "no-store",
    "vary": "Origin",
    "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "access-control-allow-headers": "content-type, authorization, x-csrf-token",
    "access-control-expose-headers": "retry-after, content-disposition",
    ...extra,
  };
  if (cors && cors.allowOrigin) {
    headers["access-control-allow-origin"] = cors.allowOrigin;
  }
  return headers;
}

function json(data, status = 200, cors = null, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: buildSecurityHeaders(cors, {
      "content-type": "application/json; charset=utf-8",
      ...extraHeaders,
    }),
  });
}

function errJson(error, code, status, cors, extra = {}) {
  return json({ ok: false, error, code, ...extra }, status, cors, extra.retryAfter ? { "retry-after": String(extra.retryAfter) } : {});
}

// ---------- sanitization & validation helpers ----------

function stripControlChars(value) {
  return String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

function cleanText(value, maxLen) {
  if (value === undefined || value === null) return "";
  return stripControlChars(value).replace(/\s+/g, " ").trim().slice(0, maxLen);
}

function cleanMultilineText(value, maxLen) {
  if (value === undefined || value === null) return "";
  return stripControlChars(value).trim().slice(0, maxLen);
}

function normalizeKey(value) {
  if (value === undefined || value === null) return null;
  const s = String(value).trim().toUpperCase().replace(/\s+/g, "-");
  return /^[A-Z0-9][A-Z0-9-]{7,63}$/.test(s) ? s : null;
}

function normalizeKeyPrefix(value) {
  if (typeof value !== "string") return null;
  const s = value.trim().toUpperCase();
  return /^[A-Z0-9]{2,12}$/.test(s) ? s : null;
}

function normalizePlan(value) {
  if (typeof value !== "string") return null;
  const s = value.trim().toLowerCase();
  return /^[a-z0-9][a-z0-9_-]{0,31}$/.test(s) ? s : null;
}

function normInt(value, min, max) {
  if (value === undefined || value === null || value === "") return null;
  const num = Number(value);
  if (!Number.isFinite(num) || !Number.isInteger(num)) return null;
  return num >= min && num <= max ? num : null;
}

function addMonths(ms, months) {
  const d = new Date(ms);
  const targetDay = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const maxDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(targetDay, maxDay));
  return d.getTime();
}

function addDays(ms, days) {
  return ms + days * DAY_MS;
}

function maskContact(contact) {
  const s = String(contact || "").trim();
  if (!s) return "";
  const atIdx = s.indexOf("@");
  if (atIdx > 0) {
    const local = s.slice(0, atIdx);
    const domain = s.slice(atIdx + 1);
    const visible = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
    return `${visible}***@${domain}`;
  }
  if (s.length <= 4) return "****";
  return `${"*".repeat(Math.min(6, s.length - 3))}${s.slice(-3)}`;
}

function csvSafeCell(value) {
  let s = value === undefined || value === null ? "" : String(value);
  s = stripControlChars(s);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

async function parseJsonBody(request, maxBytes = 16384) {
  try {
    const text = await request.text();
    if (!text) return {};
    if (text.length > maxBytes) return { __tooLarge: true };
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function getIpHash(request) {
  const cfIp = request.headers.get("cf-connecting-ip");
  const xff = request.headers.get("x-forwarded-for");
  const ip = (cfIp || (xff ? xff.split(",")[0] : "") || "unknown").trim();
  const hex = await sha256Hex("esmairo-ip:" + ip);
  return hex.slice(0, 16);
}

// ---------- KV helpers ----------

async function listAllKeys(env, prefix, limit = MAX_KV_SCAN) {
  const keys = [];
  let cursor = undefined;
  while (keys.length < limit) {
    const page = await env.LICENSES.list(cursor ? { prefix, cursor, limit: 1000 } : { prefix, limit: 1000 });
    const batch = Array.isArray(page.keys) ? page.keys : [];
    for (const item of batch) {
      keys.push(item);
      if (keys.length >= limit) break;
    }
    if (page.list_complete || !page.cursor) break;
    cursor = page.cursor;
  }
  return keys;
}

function sanitizePrices(raw, defaults, isInt) {
  const out = {};
  const src = raw && typeof raw === "object" ? raw : {};
  for (const m of PRICING_PLANS) {
    const k = String(m);
    const v = Number(src[k]);
    if (Number.isFinite(v) && v > 0 && v <= (isInt ? 500000000 : 100000)) {
      out[k] = isInt ? Math.round(v) : Math.round(v * 100) / 100;
    } else {
      out[k] = defaults[k];
    }
  }
  return out;
}
function isValidTrc20Wallet(addr) {
  return typeof addr === "string" && /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(addr.trim());
}
function isValidEmail(email) {
  if (typeof email !== "string") return false;
  const s = email.trim().toLowerCase();
  return s.length >= 5 && s.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
}
function isValidTxId(txid) {
  return typeof txid === "string" && /^[a-fA-F0-9]{64}$/.test(txid.trim());
}

async function readSettings(env) {
  if (!env || !env.LICENSES) return { ...DEFAULT_SETTINGS, pricesToman: { ...DEFAULT_PRICES_TOMAN }, pricesUsdt: { ...DEFAULT_PRICES_USDT } };
  try {
    const stored = await env.LICENSES.get(SETTINGS_KEY, "json");
    if (!stored || typeof stored !== "object") return { ...DEFAULT_SETTINGS, pricesToman: { ...DEFAULT_PRICES_TOMAN }, pricesUsdt: { ...DEFAULT_PRICES_USDT } };
    const allowedPlans = Array.isArray(stored.allowedPlans)
      ? stored.allowedPlans.map(normalizePlan).filter(Boolean).slice(0, 20)
      : [...DEFAULT_SETTINGS.allowedPlans];
    if (!allowedPlans.length) allowedPlans.push("pro");
    const defaultPlan = allowedPlans.includes(stored.defaultPlan) ? stored.defaultPlan : allowedPlans[0];
    const w = typeof stored.usdtTrc20Wallet === "string" ? stored.usdtTrc20Wallet.trim() : "";
    return {
      maintenanceMode: typeof stored.maintenanceMode === "boolean" ? stored.maintenanceMode : DEFAULT_SETTINGS.maintenanceMode,
      maintenanceMessage: cleanText(stored.maintenanceMessage, 200) || DEFAULT_SETTINGS.maintenanceMessage,
      defaultPlan,
      defaultDurationMonths: normInt(stored.defaultDurationMonths, 1, 120) ?? DEFAULT_SETTINGS.defaultDurationMonths,
      allowedPlans: [...new Set(allowedPlans)],
      keyPrefix: normalizeKeyPrefix(stored.keyPrefix) || DEFAULT_SETTINGS.keyPrefix,
      expiringSoonDays: normInt(stored.expiringSoonDays, 1, 90) ?? DEFAULT_SETTINGS.expiringSoonDays,
      sessionTtlHours: normInt(stored.sessionTtlHours, 1, 168) ?? DEFAULT_SETTINGS.sessionTtlHours,
      maxLoginAttempts: normInt(stored.maxLoginAttempts, 3, 20) ?? DEFAULT_SETTINGS.maxLoginAttempts,
      checkRateLimitPerMin: normInt(stored.checkRateLimitPerMin, 10, 600) ?? DEFAULT_SETTINGS.checkRateLimitPerMin,
      poweredByEn: cleanText(stored.poweredByEn, 120) || DEFAULT_SETTINGS.poweredByEn,
      poweredByFa: cleanText(stored.poweredByFa, 120) || DEFAULT_SETTINGS.poweredByFa,
      poweredByAr: cleanText(stored.poweredByAr, 120) || DEFAULT_SETTINGS.poweredByAr,
      pricesToman: sanitizePrices(stored.pricesToman, DEFAULT_PRICES_TOMAN, true),
      pricesUsdt: sanitizePrices(stored.pricesUsdt, DEFAULT_PRICES_USDT, false),
      usdtTrc20Wallet: isValidTrc20Wallet(w) ? w : "",
      emailOrdersEnabled: typeof stored.emailOrdersEnabled === "boolean" ? stored.emailOrdersEnabled : true,
      usdtAutoEnabled: typeof stored.usdtAutoEnabled === "boolean" ? stored.usdtAutoEnabled : true,
      purchasesEnabled: typeof stored.purchasesEnabled === "boolean" ? stored.purchasesEnabled : true,
      trialMode: typeof stored.trialMode === "boolean" ? stored.trialMode : false,
      trialDays: normInt(stored.trialDays, 1, 30) ?? 3,
      updatedAt: typeof stored.updatedAt === "number" ? stored.updatedAt : null,
    };
  } catch {
    return { ...DEFAULT_SETTINGS, pricesToman: { ...DEFAULT_PRICES_TOMAN }, pricesUsdt: { ...DEFAULT_PRICES_USDT } };
  }
}

async function writeAudit(env, { action, targetKey = null, details = "", ok = true, ipHash = "unknown" }) {
  if (!env || !env.LICENSES) return;
  try {
    const now = Date.now();
    const sortKey = String(Math.max(0, AUDIT_MAX_TS - now)).padStart(13, "0");
    const id = `${sortKey}-${randomHex(4)}`;
    const entry = {
      id,
      action: cleanText(action, 64),
      targetKey: targetKey ? cleanText(targetKey, 64) : null,
      details: cleanText(details, 260),
      ok: Boolean(ok),
      ipHash: cleanText(ipHash, 16),
      timestamp: now,
    };
    await env.LICENSES.put(AUDIT_PREFIX + id, JSON.stringify(entry));
    // Opportunistic pruning (~5% of writes) to cap KV growth
    const roll = randomBytes(1)[0];
    if (roll < 13) {
      const all = await listAllKeys(env, AUDIT_PREFIX, AUDIT_KEEP_MAX + 100);
      if (all.length > AUDIT_KEEP_MAX) {
        const toDelete = all.slice(AUDIT_KEEP_MAX);
        await Promise.all(toDelete.map(k => env.LICENSES.delete(k.name)));
      }
    }
  } catch (err) {
    console.error("audit write failed:", err && err.message ? err.message : err);
  }
}

async function readLicense(env, key) {
  const raw = await env.LICENSES.get(LICENSE_PREFIX + key, "json");
  if (!raw || typeof raw !== "object" || typeof raw.key !== "string" || typeof raw.plan !== "string") {
    return null;
  }
  return raw;
}

async function writeLicense(env, lic) {
  await env.LICENSES.put(LICENSE_PREFIX + lic.key, JSON.stringify(lic));
}

async function loadAllLicenses(env) {
  const items = await listAllKeys(env, LICENSE_PREFIX);
  const results = await Promise.all(
    items.map(async item => {
      try {
        const raw = await env.LICENSES.get(item.name, "json");
        if (raw && typeof raw === "object" && typeof raw.key === "string" && typeof raw.plan === "string") {
          return raw;
        }
      } catch {
        // skip corrupted record
      }
      return null;
    })
  );
  return results.filter(Boolean);
}

// ---------- license state computation ----------

function getActiveSuspension(lic, now = Date.now()) {
  if (!lic || !lic.suspension || typeof lic.suspension !== "object") return null;
  const until = Number(lic.suspension.until);
  if (!Number.isFinite(until) || until <= now) return null;
  return {
    from: Number(lic.suspension.from) || now,
    until,
    subtractDays: Boolean(lic.suspension.subtractDays),
    reason: cleanText(lic.suspension.reason, 200),
  };
}

function normalizeDeviceId(raw) {
  if (typeof raw !== "string") return "";
  const s = raw.trim();
  return /^[a-zA-Z0-9][a-zA-Z0-9._:-]{5,79}$/.test(s) ? s : "";
}

function resolveDeviceSlot(rawPlatform, deviceId, userAgent) {
  const p = String(rawPlatform || "").trim().toLowerCase();
  if (["android", "ios", "mobile", "phone"].includes(p)) return "mobile";
  if (["windows", "win", "win32", "macos", "mac", "linux", "desktop", "pc"].includes(p)) return "desktop";
  const idLo = String(deviceId || "").toLowerCase();
  if (idLo.startsWith("and-") || idLo.startsWith("android-") || idLo.startsWith("mob-") || idLo.startsWith("ios-")) return "mobile";
  const uaLo = String(userAgent || "").toLowerCase();
  if (uaLo.includes("android") || uaLo.includes("iphone") || uaLo.includes("mobile")) return "mobile";
  return "desktop";
}

function getDeviceSlots(lic) {
  const d = lic && lic.devices && typeof lic.devices === "object" ? lic.devices : {};
  const desktop = d.desktop && typeof d.desktop === "object" && d.desktop.id ? d.desktop : null;
  const mobile = d.mobile && typeof d.mobile === "object" && d.mobile.id ? d.mobile : null;
  return { desktop, mobile };
}

function licenseView(lic, settings, { includeSensitive = false } = {}) {
  const now = Date.now();
  const activeSusp = getActiveSuspension(lic, now);
  let remainingDays = null;
  let status = "active";

  if (activeSusp) {
    status = "suspended";
    if (!lic.unlimited && lic.expiresAt) {
      remainingDays = Math.max(0, Math.ceil((lic.expiresAt - now) / DAY_MS));
    }
  } else if (lic.unlimited) {
    status = "unlimited";
  } else if (!lic.expiresAt || lic.expiresAt <= now) {
    status = "expired";
    remainingDays = 0;
  } else {
    remainingDays = Math.max(0, Math.ceil((lic.expiresAt - now) / DAY_MS));
  }

  const expiringSoon =
    status === "active" &&
    remainingDays !== null &&
    remainingDays <= (settings ? settings.expiringSoonDays : DEFAULT_SETTINGS.expiringSoonDays);

  const contactRaw = cleanText(lic.contact, 120);
  const slots = getDeviceSlots(lic);

  return {
    key: lic.key,
    plan: lic.plan,
    holderName: cleanText(lic.holderName, 80),
    contact: includeSensitive ? contactRaw : maskContact(contactRaw),
    hasContact: Boolean(contactRaw),
    note: cleanMultilineText(lic.note, 300),
    createdAt: typeof lic.createdAt === "number" ? lic.createdAt : null,
    updatedAt: typeof lic.updatedAt === "number" ? lic.updatedAt : null,
    expiresAt: lic.unlimited ? null : (typeof lic.expiresAt === "number" ? lic.expiresAt : null),
    unlimited: Boolean(lic.unlimited),
    unlimitedDevices: lic.unlimitedDevices === true,
    offlineDays: normInt(lic.offlineDays, 1, 365) || 30,
    suspension: activeSusp,
    hadExpiredSuspension: Boolean(!activeSusp && lic.suspension && lic.suspension.until <= now),
    status,
    expiringSoon,
    remainingDays,
    devices: {
      desktop: slots.desktop ? { id: includeSensitive ? slots.desktop.id : String(slots.desktop.id).slice(0, 8) + "…", platform: slots.desktop.platform || "windows", firstSeen: slots.desktop.firstSeen || null, lastSeen: slots.desktop.lastSeen || null } : null,
      mobile: slots.mobile ? { id: includeSensitive ? slots.mobile.id : String(slots.mobile.id).slice(0, 8) + "…", platform: slots.mobile.platform || "android", firstSeen: slots.mobile.firstSeen || null, lastSeen: slots.mobile.lastSeen || null } : null,
    },
    checkCount: typeof lic.checkCount === "number" ? lic.checkCount : 0,
    lastCheckedAt: typeof lic.lastCheckedAt === "number" ? lic.lastCheckedAt : null,
  };
}

function evaluatePublicCheck(lic, settings, now = Date.now()) {
  if (settings.maintenanceMode) {
    return {
      status: 503,
      body: {
        ok: false,
        error: settings.maintenanceMessage || DEFAULT_SETTINGS.maintenanceMessage,
      },
    };
  }
  const activeSusp = getActiveSuspension(lic, now);
  if (activeSusp) {
    const until = new Date(activeSusp.until).toISOString().slice(0, 10);
    return { status: 403, body: { ok: false, error: `License suspended until ${until}. Contact the admin.` } };
  }
  if (lic.unlimited) {
    return { status: 200, body: { ok: true, plan: lic.plan, expires: null, offlineDays: normInt(lic.offlineDays, 1, 365) || 30 } };
  }
  if (!lic.expiresAt || lic.expiresAt <= now) {
    return { status: 403, body: { ok: false, error: "License expired. Contact the admin." } };
  }
  return { status: 200, body: { ok: true, plan: lic.plan, expires: new Date(lic.expiresAt).toISOString(), offlineDays: normInt(lic.offlineDays, 1, 365) || 30 } };
}

// ---------- rate limiting ----------

function checkPublicRateLimit(ipHash, limitPerMin) {
  const now = Date.now();
  const windowKey = Math.floor(now / MIN_MS);
  // Periodically prune stale entries so Map stays bounded
  if (publicCheckBuckets.size > 500) {
    for (const [k, v] of publicCheckBuckets) {
      if (v.window < windowKey - 1) publicCheckBuckets.delete(k);
    }
  }
  const cur = publicCheckBuckets.get(ipHash);
  if (!cur || cur.window !== windowKey) {
    publicCheckBuckets.set(ipHash, { window: windowKey, count: 1 });
    return { allowed: true, retryAfter: 0 };
  }
  if (cur.count >= limitPerMin) {
    const retryAfter = Math.max(1, Math.ceil(((windowKey + 1) * MIN_MS - now) / 1000));
    return { allowed: false, retryAfter };
  }
  cur.count += 1;
  return { allowed: true, retryAfter: 0 };
}

async function readLoginRateLimit(env, ipHash) {
  try {
    const raw = await env.LICENSES.get(LOGIN_RL_PREFIX + ipHash, "json");
    if (!raw || typeof raw !== "object") return { count: 0, windowStart: Date.now(), lockedUntil: 0 };
    return raw;
  } catch {
    return { count: 0, windowStart: Date.now(), lockedUntil: 0 };
  }
}

async function recordLoginFailure(env, ipHash, maxAttempts) {
  const now = Date.now();
  const current = await readLoginRateLimit(env, ipHash);
  const expiredWindow = !current.windowStart || now - current.windowStart > LOCKOUT_MS;
  const count = expiredWindow ? 1 : (Number(current.count) || 0) + 1;
  const lockedUntil = count >= maxAttempts ? now + LOCKOUT_MS : 0;
  await env.LICENSES.put(
    LOGIN_RL_PREFIX + ipHash,
    JSON.stringify({ count, windowStart: expiredWindow ? now : current.windowStart, lockedUntil }),
    { expirationTtl: 1800 }
  );
  return { count, lockedUntil, remainingAttempts: Math.max(0, maxAttempts - count) };
}

async function clearLoginRateLimit(env, ipHash) {
  try {
    await env.LICENSES.delete(LOGIN_RL_PREFIX + ipHash);
  } catch {
    // non-fatal
  }
}

// ---------- admin auth & session verification ----------

function configNotReadyError(env) {
  if (!env || !env.LICENSES) {
    return {
      error: "Storage binding LICENSES is not configured on the Worker.",
      code: "STORAGE_NOT_CONFIGURED",
    };
  }
  if (!env.ADMIN_KEY || String(env.ADMIN_KEY).trim().length < 8) {
    return {
      error: "Admin secret ADMIN_KEY is not configured (or shorter than 8 characters) on the Worker.",
      code: "AUTH_NOT_CONFIGURED",
    };
  }
  return null;
}

function getBearerToken(request) {
  const header = request.headers.get("authorization") || "";
  const m = /^Bearer\s+([A-Za-z0-9_-]{24,128})$/.exec(header.trim());
  return m ? m[1] : null;
}

async function requireAdminSession(request, env, cors, { requireCsrf = false } = {}) {
  const notReady = configNotReadyError(env);
  if (notReady) {
    return { ok: false, response: errJson(notReady.error, notReady.code, 503, cors) };
  }
  const token = getBearerToken(request);
  if (!token) {
    return { ok: false, response: errJson("Authentication required.", "UNAUTHORIZED", 401, cors) };
  }
  const tokenHash = await sha256Hex(token);
  const sessionKey = SESSION_PREFIX + tokenHash;
  const session = await env.LICENSES.get(sessionKey, "json");
  const now = Date.now();
  if (!session || typeof session !== "object" || !session.expiresAt || session.expiresAt <= now) {
    return { ok: false, response: errJson("Session expired or invalid. Please sign in again.", "UNAUTHORIZED", 401, cors) };
  }
  if (requireCsrf) {
    const providedCsrf = request.headers.get("x-csrf-token") || "";
    if (!providedCsrf) {
      return { ok: false, response: errJson("Missing CSRF token.", "CSRF_INVALID", 403, cors) };
    }
    const providedHash = await sha256Hex(providedCsrf);
    const validCsrf = await timingSafeEqualStr(providedHash, String(session.csrfHash || ""));
    if (!validCsrf) {
      return { ok: false, response: errJson("Invalid CSRF token.", "CSRF_INVALID", 403, cors) };
    }
  }
  if (now - (session.lastSeenAt || 0) > SESSION_TOUCH_THROTTLE_MS) {
    const remainingTtlSec = Math.max(60, Math.ceil((session.expiresAt - now) / 1000));
    session.lastSeenAt = now;
    try {
      await env.LICENSES.put(sessionKey, JSON.stringify(session), { expirationTtl: remainingTtlSec });
    } catch {
      // non-fatal
    }
  }
  const ipHash = await getIpHash(request);
  return { ok: true, session, sessionKey, ipHash };
}

// ---------- auth handlers ----------

async function handleLogin(request, env, cors) {
  const notReady = configNotReadyError(env);
  if (notReady) return errJson(notReady.error, notReady.code, 503, cors);

  const ipHash = await getIpHash(request);
  const settings = await readSettings(env);
  const now = Date.now();

  const rl = await readLoginRateLimit(env, ipHash);
  if (rl.lockedUntil && rl.lockedUntil > now) {
    const retryAfter = Math.max(1, Math.ceil((rl.lockedUntil - now) / 1000));
    return errJson(
      "Too many failed login attempts. Try again later.",
      "RATE_LIMITED",
      429,
      cors,
      { retryAfter }
    );
  }

  const body = await parseJsonBody(request, 2048);
  if (body && body.__tooLarge) return errJson("Request body too large.", "BAD_REQUEST", 413, cors);
  if (!body || typeof body.adminKey !== "string" || !body.adminKey.trim()) {
    return errJson("Admin key is required.", "BAD_REQUEST", 400, cors);
  }

  const provided = body.adminKey.trim();
  const valid = await timingSafeEqualStr(provided, String(env.ADMIN_KEY));
  if (!valid) {
    const res = await recordLoginFailure(env, ipHash, settings.maxLoginAttempts);
    await writeAudit(env, {
      action: "auth.login.failed",
      details: res.lockedUntil
        ? `Invalid admin key; IP locked out for 15m (${res.count} attempts)`
        : `Invalid admin key (${res.count}/${settings.maxLoginAttempts})`,
      ok: false,
      ipHash,
    });
    if (res.lockedUntil > now) {
      const retryAfter = Math.max(1, Math.ceil((res.lockedUntil - now) / 1000));
      return errJson("Too many failed login attempts. Try again later.", "RATE_LIMITED", 429, cors, { retryAfter });
    }
    return errJson(
      `Invalid admin key. ${res.remainingAttempts} attempt(s) remaining before temporary lockout.`,
      "INVALID_CREDENTIALS",
      401,
      cors,
      { remainingAttempts: res.remainingAttempts }
    );
  }

  await clearLoginRateLimit(env, ipHash);

  const ttlMs = settings.sessionTtlHours * HOUR_MS;
  const ttlSec = Math.max(3600, Math.floor(ttlMs / 1000));
  const sessionToken = randomBase64Url(32);
  const csrfToken = randomBase64Url(24);
  const sessionId = randomHex(8);
  const [tokenHash, csrfHash] = await Promise.all([sha256Hex(sessionToken), sha256Hex(csrfToken)]);

  const sessionRecord = {
    id: sessionId,
    tokenHash,
    csrfHash,
    createdAt: now,
    lastSeenAt: now,
    expiresAt: now + ttlMs,
    ipHash,
    userAgent: cleanText(request.headers.get("user-agent"), 120) || "Unknown device",
  };
  await env.LICENSES.put(SESSION_PREFIX + tokenHash, JSON.stringify(sessionRecord), { expirationTtl: ttlSec });

  await writeAudit(env, {
    action: "auth.login.success",
    details: `Session ${sessionId} started (TTL ${settings.sessionTtlHours}h)`,
    ok: true,
    ipHash,
  });

  return json(
    {
      ok: true,
      token: sessionToken,
      csrfToken,
      session: {
        id: sessionId,
        createdAt: now,
        expiresAt: sessionRecord.expiresAt,
        ttlMs,
        ipHash,
      },
    },
    200,
    cors
  );
}

async function handleGetSession(request, env, cors) {
  const auth = await requireAdminSession(request, env, cors);
  if (!auth.ok) return auth.response;
  const { session } = auth;
  return json(
    {
      ok: true,
      session: {
        id: session.id,
        createdAt: session.createdAt,
        lastSeenAt: session.lastSeenAt,
        expiresAt: session.expiresAt,
        ipHash: session.ipHash,
        userAgent: session.userAgent,
      },
    },
    200,
    cors
  );
}

async function handleLogout(request, env, cors) {
  const auth = await requireAdminSession(request, env, cors, { requireCsrf: true });
  if (!auth.ok) return auth.response;
  await env.LICENSES.delete(auth.sessionKey);
  await writeAudit(env, {
    action: "auth.logout",
    details: `Session ${auth.session.id} signed out`,
    ok: true,
    ipHash: auth.ipHash,
  });
  return json({ ok: true }, 200, cors);
}

async function handleListSessions(request, env, cors) {
  const auth = await requireAdminSession(request, env, cors);
  if (!auth.ok) return auth.response;
  const now = Date.now();
  const keys = await listAllKeys(env, SESSION_PREFIX, 100);
  const rawSessions = await Promise.all(keys.map(item => env.LICENSES.get(item.name, "json").catch(() => null)));
  const sessions = [];
  for (const s of rawSessions) {
    if (!s || typeof s !== "object" || !s.expiresAt || s.expiresAt <= now) continue;
    sessions.push({
      id: s.id,
      createdAt: s.createdAt,
      lastSeenAt: s.lastSeenAt,
      expiresAt: s.expiresAt,
      ipHash: s.ipHash,
      userAgent: s.userAgent,
      isCurrent: s.id === auth.session.id,
    });
  }
  sessions.sort((a, b) => (b.lastSeenAt || 0) - (a.lastSeenAt || 0));
  return json({ ok: true, sessions }, 200, cors);
}

async function handleRevokeSession(request, env, cors, sessionId) {
  const auth = await requireAdminSession(request, env, cors, { requireCsrf: true });
  if (!auth.ok) return auth.response;
  if (!/^[a-f0-9]{16}$/.test(sessionId)) {
    return errJson("Invalid session identifier.", "BAD_REQUEST", 400, cors);
  }
  const keys = await listAllKeys(env, SESSION_PREFIX, 100);
  let target = null;
  for (const item of keys) {
    const s = await env.LICENSES.get(item.name, "json");
    if (s && s.id === sessionId) {
      target = item.name;
      break;
    }
  }
  if (!target) return errJson("Session not found.", "NOT_FOUND", 404, cors);
  await env.LICENSES.delete(target);
  await writeAudit(env, {
    action: "auth.session.revoke",
    details: `Revoked session ${sessionId}`,
    ok: true,
    ipHash: auth.ipHash,
  });
  return json({ ok: true, revoked: sessionId, revokedCurrent: sessionId === auth.session.id }, 200, cors);
}

async function handleRevokeAllSessions(request, env, cors) {
  const auth = await requireAdminSession(request, env, cors, { requireCsrf: true });
  if (!auth.ok) return auth.response;
  const body = await parseJsonBody(request, 1024);
  if (body === null || (body && body.__tooLarge)) {
    return errJson("Body must be valid JSON.", "BAD_REQUEST", 400, cors);
  }
  const includeCurrent = Boolean(body.includeCurrent);
  const keys = await listAllKeys(env, SESSION_PREFIX, 200);
  let count = 0;
  for (const item of keys) {
    if (!includeCurrent && item.name === auth.sessionKey) continue;
    await env.LICENSES.delete(item.name);
    count += 1;
  }
  await writeAudit(env, {
    action: "auth.session.revoke_all",
    details: includeCurrent ? `Revoked all ${count} session(s) including current` : `Revoked ${count} other session(s)`,
    ok: true,
    ipHash: auth.ipHash,
  });
  return json({ ok: true, revokedCount: count, signedOutCurrent: includeCurrent }, 200, cors);
}

// ---------- overview handler ----------

async function handleOverview(request, env, cors) {
  const auth = await requireAdminSession(request, env, cors);
  if (!auth.ok) return auth.response;

  const settings = await readSettings(env);
  const now = Date.now();
  const [rawLicenses, auditKeys, sessionKeys] = await Promise.all([
    loadAllLicenses(env),
    listAllKeys(env, AUDIT_PREFIX, 6),
    listAllKeys(env, SESSION_PREFIX, 100),
  ]);

  const counts = {
    total: rawLicenses.length,
    active: 0,
    unlimited: 0,
    suspended: 0,
    expired: 0,
    expiringSoon: 0,
    recentChecks24h: 0,
    totalChecks: 0,
  };
  const planMap = {};
  const expiringList = [];

  for (const lic of rawLicenses) {
    const view = licenseView(lic, settings);
    if (view.status === "active") counts.active += 1;
    else if (view.status === "unlimited") counts.unlimited += 1;
    else if (view.status === "suspended") counts.suspended += 1;
    else if (view.status === "expired") counts.expired += 1;

    if (view.expiringSoon) {
      counts.expiringSoon += 1;
      expiringList.push(view);
    }
    planMap[view.plan] = (planMap[view.plan] || 0) + 1;
    counts.totalChecks += view.checkCount || 0;
    if (view.lastCheckedAt && now - view.lastCheckedAt <= DAY_MS) {
      counts.recentChecks24h += 1;
    }
  }

  expiringList.sort((a, b) => (a.expiresAt || Infinity) - (b.expiresAt || Infinity));

  const [rawAuditList, rawSessionList] = await Promise.all([
    Promise.all(auditKeys.map(item => env.LICENSES.get(item.name, "json").catch(() => null))),
    Promise.all(sessionKeys.map(item => env.LICENSES.get(item.name, "json").catch(() => null))),
  ]);
  const recentAudit = rawAuditList.filter(entry => entry && typeof entry === "object");
  const activeSessions = rawSessionList.filter(s => s && typeof s.expiresAt === "number" && s.expiresAt > now).length;

  const planBreakdown = Object.entries(planMap)
    .map(([plan, count]) => ({ plan, count }))
    .sort((a, b) => b.count - a.count);

  return json(
    {
      ok: true,
      service: SERVICE_NAME,
      version: SERVICE_VERSION,
      serverTime: now,
      counts,
      maintenanceMode: settings.maintenanceMode,
      expiringSoonDays: settings.expiringSoonDays,
      activeSessions,
      planBreakdown,
      expiringSoonList: expiringList.slice(0, 6),
      recentAudit,
      settingsUpdatedAt: settings.updatedAt,
    },
    200,
    cors
  );
}

// ---------- license list / CRUD handlers ----------

function matchesSearch(view, query) {
  if (!query) return true;
  const q = query.toLowerCase();
  return (
    view.key.toLowerCase().includes(q) ||
    view.plan.toLowerCase().includes(q) ||
    view.holderName.toLowerCase().includes(q) ||
    view.note.toLowerCase().includes(q)
  );
}

function sortViews(list, sortKey) {
  const byCreatedDesc = (a, b) => (b.createdAt || 0) - (a.createdAt || 0);
  switch (sortKey) {
    case "created_asc":
      return list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    case "expires_asc":
      return list.sort((a, b) => (a.expiresAt ?? Number.MAX_SAFE_INTEGER) - (b.expiresAt ?? Number.MAX_SAFE_INTEGER));
    case "expires_desc":
      return list.sort((a, b) => (b.expiresAt ?? -1) - (a.expiresAt ?? -1));
    case "key_asc":
      return list.sort((a, b) => a.key.localeCompare(b.key));
    case "key_desc":
      return list.sort((a, b) => b.key.localeCompare(a.key));
    case "last_check_desc":
      return list.sort((a, b) => (b.lastCheckedAt || 0) - (a.lastCheckedAt || 0));
    case "checks_desc":
      return list.sort((a, b) => (b.checkCount || 0) - (a.checkCount || 0));
    case "created_desc":
    default:
      return list.sort(byCreatedDesc);
  }
}

async function handleListKeys(request, env, url, cors) {
  const auth = await requireAdminSession(request, env, cors);
  if (!auth.ok) return auth.response;

  const settings = await readSettings(env);
  const rawLicenses = await loadAllLicenses(env);
  const views = rawLicenses.map(l => licenseView(l, settings, { includeSensitive: false }));

  const q = cleanText(url.searchParams.get("q") || "", 80);
  const statusFilter = cleanText(url.searchParams.get("status") || "all", 24).toLowerCase();
  const planFilter = cleanText(url.searchParams.get("plan") || "all", 32).toLowerCase();
  const sort = cleanText(url.searchParams.get("sort") || "created_desc", 24).toLowerCase();
  const page = normInt(url.searchParams.get("page"), 1, 10000) ?? 1;
  const pageSize = normInt(url.searchParams.get("pageSize"), 5, 100) ?? 25;

  const filtered = views.filter(v => {
    if (!matchesSearch(v, q)) return false;
    if (statusFilter && statusFilter !== "all") {
      if (statusFilter === "expiring_soon") {
        if (!v.expiringSoon) return false;
      } else if (v.status !== statusFilter) {
        return false;
      }
    }
    if (planFilter && planFilter !== "all" && v.plan !== planFilter) return false;
    return true;
  });

  sortViews(filtered, sort);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  const availablePlans = [...new Set([...settings.allowedPlans, ...views.map(v => v.plan)])].sort();

  return json(
    {
      ok: true,
      items,
      total,
      page: safePage,
      pageSize,
      totalPages,
      availablePlans,
      serverTime: Date.now(),
    },
    200,
    cors
  );
}

async function handleGetKey(request, env, cors, rawKey) {
  const auth = await requireAdminSession(request, env, cors);
  if (!auth.ok) return auth.response;

  const key = normalizeKey(rawKey);
  if (!key) return errJson("Invalid license key format.", "BAD_REQUEST", 400, cors);

  const settings = await readSettings(env);
  const lic = await readLicense(env, key);
  if (!lic) return errJson("License not found.", "NOT_FOUND", 404, cors);
  return json({ ok: true, license: licenseView(lic, settings, { includeSensitive: true }) }, 200, cors);
}

async function handleCreateKey(request, env, cors) {
  const auth = await requireAdminSession(request, env, cors, { requireCsrf: true });
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(request);
  if (body && body.__tooLarge) return errJson("Request body too large.", "BAD_REQUEST", 413, cors);
  if (!body) return errJson("Body must be valid JSON.", "BAD_REQUEST", 400, cors);

  const settings = await readSettings(env);
  const plan = body.plan !== undefined && body.plan !== "" ? normalizePlan(body.plan) : settings.defaultPlan;
  if (!plan) return errJson("Plan must be 1–32 chars (lowercase letters, digits, dash, underscore).", "VALIDATION_ERROR", 400, cors);
  if (!settings.allowedPlans.includes(plan)) {
    return errJson(`Plan "${plan}" is not in allowed plans (${settings.allowedPlans.join(", ")}).`, "VALIDATION_ERROR", 400, cors);
  }

  let key;
  if (body.key !== undefined && body.key !== null && String(body.key).trim() !== "") {
    key = normalizeKey(body.key);
    if (!key) return errJson("Key must be 8–64 characters (A–Z, 0–9, dash).", "VALIDATION_ERROR", 400, cors);
  } else {
    key = generateKey(settings.keyPrefix);
    // Avoid rare collision
    for (let i = 0; i < 3; i++) {
      if (!(await readLicense(env, key))) break;
      key = generateKey(settings.keyPrefix);
    }
  }

  if (await readLicense(env, key)) return errJson("This license key already exists.", "CONFLICT", 409, cors);

  const unlimited = Boolean(body.unlimited);
  const months = normInt(body.months, 1, 1200);
  const days = normInt(body.days, 1, 3650);
  if (!unlimited && months === null && days === null) {
    return errJson("Provide months (1–1200), days (1–3650), or unlimited: true.", "VALIDATION_ERROR", 400, cors);
  }
  if (!unlimited && body.months !== undefined && body.months !== null && body.months !== "" && months === null) {
    return errJson("Months must be an integer between 1 and 1200.", "VALIDATION_ERROR", 400, cors);
  }
  if (!unlimited && body.days !== undefined && body.days !== null && body.days !== "" && days === null) {
    return errJson("Days must be an integer between 1 and 3650.", "VALIDATION_ERROR", 400, cors);
  }

  const offlineDays = body.offlineDays === undefined ? 30 : normInt(body.offlineDays, 1, 365);
  if (offlineDays === null) return errJson("offlineDays must be an integer from 1 to 365.", "VALIDATION_ERROR", 400, cors);
  if (body.unlimitedDevices !== undefined && typeof body.unlimitedDevices !== "boolean") return errJson("unlimitedDevices must be boolean.", "VALIDATION_ERROR", 400, cors);
  const now = Date.now();
  const expiresAt = unlimited ? null : (months !== null ? addMonths(now, months) : addDays(now, days));
  const holderName = cleanText(body.holderName, 80);
  const contact = cleanText(body.contact, 120);
  const note = cleanMultilineText(body.note, 300);

  const lic = {
    key,
    plan,
    holderName,
    contact,
    note,
    createdAt: now,
    updatedAt: now,
    expiresAt,
    unlimited,
    unlimitedDevices: body.unlimitedDevices === true,
    offlineDays,
    suspension: null,
    checkCount: 0,
    lastCheckedAt: null,
  };
  await writeLicense(env, lic);

  const durationDesc = unlimited ? "unlimited" : (months !== null ? `${months} month(s)` : `${days} day(s)`);
  await writeAudit(env, {
    action: "license.create",
    targetKey: key,
    details: `plan=${plan}, duration=${durationDesc}${holderName ? `, holder=${holderName}` : ""}`,
    ok: true,
    ipHash: auth.ipHash,
  });

  return json({ ok: true, license: licenseView(lic, settings, { includeSensitive: true }) }, 201, cors);
}

async function handleUpdateKey(request, env, cors, rawKey) {
  const auth = await requireAdminSession(request, env, cors, { requireCsrf: true });
  if (!auth.ok) return auth.response;

  const key = normalizeKey(rawKey);
  if (!key) return errJson("Invalid license key format.", "BAD_REQUEST", 400, cors);

  const lic = await readLicense(env, key);
  if (!lic) return errJson("License not found.", "NOT_FOUND", 404, cors);

  const body = await parseJsonBody(request);
  if (body && body.__tooLarge) return errJson("Request body too large.", "BAD_REQUEST", 413, cors);
  if (!body) return errJson("Body must be valid JSON.", "BAD_REQUEST", 400, cors);

  const settings = await readSettings(env);
  const changed = [];

  if (body.plan !== undefined) {
    const plan = normalizePlan(body.plan);
    if (!plan) {
      return errJson("Plan must be 1–32 chars (lowercase letters, digits, dash, underscore).", "VALIDATION_ERROR", 400, cors);
    }
    if (lic.plan !== plan) {
      if (!settings.allowedPlans.includes(plan)) {
        return errJson(`Plan must be one of: ${settings.allowedPlans.join(", ")}.`, "VALIDATION_ERROR", 400, cors);
      }
      lic.plan = plan;
      changed.push(`plan=${plan}`);
    }
  }
  if (body.holderName !== undefined) {
    const next = cleanText(body.holderName, 80);
    if (lic.holderName !== next) {
      lic.holderName = next;
      changed.push("holderName");
    }
  }
  if (body.contact !== undefined) {
    const next = cleanText(body.contact, 120);
    if (lic.contact !== next) {
      lic.contact = next;
      changed.push("contact");
    }
  }
  if (body.unlimitedDevices !== undefined) {
    if (typeof body.unlimitedDevices !== "boolean") return errJson("unlimitedDevices must be boolean.", "VALIDATION_ERROR", 400, cors);
    if (Boolean(lic.unlimitedDevices) !== body.unlimitedDevices) { lic.unlimitedDevices = body.unlimitedDevices; changed.push("unlimitedDevices"); }
  }
  if (body.offlineDays !== undefined) {
    const days = normInt(body.offlineDays, 1, 365);
    if (days === null) return errJson("offlineDays must be an integer from 1 to 365.", "VALIDATION_ERROR", 400, cors);
    if (lic.offlineDays !== days) { lic.offlineDays = days; changed.push("offlineDays"); }
  }
  if (body.note !== undefined) {
    const next = cleanMultilineText(body.note, 300);
    if (lic.note !== next) {
      lic.note = next;
      changed.push("note");
    }
  }

  lic.updatedAt = Date.now();
  await writeLicense(env, lic);

  if (changed.length) {
    await writeAudit(env, {
      action: "license.update",
      targetKey: key,
      details: `Updated: ${changed.join(", ")}`,
      ok: true,
      ipHash: auth.ipHash,
    });
  }

  return json({ ok: true, license: licenseView(lic, settings, { includeSensitive: true }) }, 200, cors);
}

async function handleExtendKey(request, env, cors, rawKey) {
  const auth = await requireAdminSession(request, env, cors, { requireCsrf: true });
  if (!auth.ok) return auth.response;

  const key = normalizeKey(rawKey);
  if (!key) return errJson("Invalid license key format.", "BAD_REQUEST", 400, cors);

  const lic = await readLicense(env, key);
  if (!lic) return errJson("License not found.", "NOT_FOUND", 404, cors);
  if (lic.unlimited) return errJson("Unlimited licenses cannot be extended.", "CONFLICT", 409, cors);

  const body = await parseJsonBody(request);
  if (body && body.__tooLarge) return errJson("Request body too large.", "BAD_REQUEST", 413, cors);
  if (!body) return errJson("Body must be valid JSON.", "BAD_REQUEST", 400, cors);

  const months = normInt(body.months, 1, 1200);
  const days = normInt(body.days, 1, 3650);
  if (months === null && days === null) {
    return errJson("Provide months (1–1200) or days (1–3650).", "VALIDATION_ERROR", 400, cors);
  }

  const now = Date.now();
  const base = Math.max(now, lic.expiresAt || now);
  lic.expiresAt = months !== null ? addMonths(base, months) : addDays(base, days);
  lic.updatedAt = now;
  await writeLicense(env, lic);

  const settings = await readSettings(env);
  await writeAudit(env, {
    action: "license.extend",
    targetKey: key,
    details: months !== null ? `Added ${months} month(s)` : `Added ${days} day(s)`,
    ok: true,
    ipHash: auth.ipHash,
  });

  return json({ ok: true, license: licenseView(lic, settings, { includeSensitive: true }) }, 200, cors);
}

async function handleSuspendKey(request, env, cors, rawKey) {
  const auth = await requireAdminSession(request, env, cors, { requireCsrf: true });
  if (!auth.ok) return auth.response;

  const key = normalizeKey(rawKey);
  if (!key) return errJson("Invalid license key format.", "BAD_REQUEST", 400, cors);

  const lic = await readLicense(env, key);
  if (!lic) return errJson("License not found.", "NOT_FOUND", 404, cors);

  const now = Date.now();
  if (!lic.unlimited && (!lic.expiresAt || lic.expiresAt <= now)) {
    return errJson("Cannot suspend an already expired license.", "CONFLICT", 409, cors);
  }
  if (getActiveSuspension(lic, now)) {
    return errJson("License is already suspended. Resume it before suspending again.", "CONFLICT", 409, cors);
  }

  const body = await parseJsonBody(request);
  if (body && body.__tooLarge) return errJson("Request body too large.", "BAD_REQUEST", 413, cors);
  if (!body) return errJson("Body must be valid JSON.", "BAD_REQUEST", 400, cors);

  const days = normInt(body.days, 1, 3650);
  if (days === null) return errJson("Suspend days must be an integer between 1 and 3650.", "VALIDATION_ERROR", 400, cors);

  const subtractDays = Boolean(body.subtractDays);
  const reason = cleanText(body.reason, 200);
  lic.suspension = {
    from: now,
    until: addDays(now, days),
    subtractDays,
    reason,
  };
  lic.updatedAt = now;
  await writeLicense(env, lic);

  const settings = await readSettings(env);
  await writeAudit(env, {
    action: "license.suspend",
    targetKey: key,
    details: `Suspended for ${days} day(s)${subtractDays ? ", deduct elapsed days" : ""}${reason ? ` — ${reason}` : ""}`,
    ok: true,
    ipHash: auth.ipHash,
  });

  return json({ ok: true, license: licenseView(lic, settings, { includeSensitive: true }) }, 200, cors);
}

async function handleUnsuspendKey(request, env, cors, rawKey) {
  const auth = await requireAdminSession(request, env, cors, { requireCsrf: true });
  if (!auth.ok) return auth.response;

  const key = normalizeKey(rawKey);
  if (!key) return errJson("Invalid license key format.", "BAD_REQUEST", 400, cors);

  const lic = await readLicense(env, key);
  if (!lic) return errJson("License not found.", "NOT_FOUND", 404, cors);

  const settings = await readSettings(env);
  if (!lic.suspension) {
    return json({ ok: true, license: licenseView(lic, settings, { includeSensitive: true }), note: "License was not suspended." }, 200, cors);
  }

  const now = Date.now();
  const elapsedMs = Math.max(0, Math.min(now, Number(lic.suspension.until) || now) - (Number(lic.suspension.from) || now));
  const subtract = Boolean(lic.suspension.subtractDays);
  lic.suspension = null;

  let deductedDays = 0;
  if (subtract && !lic.unlimited && lic.expiresAt) {
    lic.expiresAt = Math.max(now, lic.expiresAt - elapsedMs);
    deductedDays = Math.round((elapsedMs / DAY_MS) * 10) / 10;
  }
  lic.updatedAt = now;
  await writeLicense(env, lic);

  await writeAudit(env, {
    action: "license.unsuspend",
    targetKey: key,
    details: subtract ? `Resumed (deducted ~${deductedDays} elapsed day(s))` : "Resumed without deducting days",
    ok: true,
    ipHash: auth.ipHash,
  });

  return json({ ok: true, license: licenseView(lic, settings, { includeSensitive: true }) }, 200, cors);
}

async function handleUnlimitedKey(request, env, cors, rawKey) {
  const auth = await requireAdminSession(request, env, cors, { requireCsrf: true });
  if (!auth.ok) return auth.response;

  const key = normalizeKey(rawKey);
  if (!key) return errJson("Invalid license key format.", "BAD_REQUEST", 400, cors);

  const lic = await readLicense(env, key);
  if (!lic) return errJson("License not found.", "NOT_FOUND", 404, cors);

  lic.unlimited = true;
  lic.expiresAt = null;
  lic.updatedAt = Date.now();
  await writeLicense(env, lic);

  const settings = await readSettings(env);
  await writeAudit(env, {
    action: "license.unlimited",
    targetKey: key,
    details: "Converted to unlimited license",
    ok: true,
    ipHash: auth.ipHash,
  });

  return json({ ok: true, license: licenseView(lic, settings, { includeSensitive: true }) }, 200, cors);
}

async function handleLimitKey(request, env, cors, rawKey) {
  const auth = await requireAdminSession(request, env, cors, { requireCsrf: true });
  if (!auth.ok) return auth.response;

  const key = normalizeKey(rawKey);
  if (!key) return errJson("Invalid license key format.", "BAD_REQUEST", 400, cors);

  const lic = await readLicense(env, key);
  if (!lic) return errJson("License not found.", "NOT_FOUND", 404, cors);

  const body = await parseJsonBody(request);
  if (body && body.__tooLarge) return errJson("Request body too large.", "BAD_REQUEST", 413, cors);
  if (!body) return errJson("Body must be valid JSON.", "BAD_REQUEST", 400, cors);

  const months = normInt(body.months, 1, 1200);
  const days = normInt(body.days, 1, 3650);
  if (months === null && days === null) {
    return errJson("Provide months (1–1200) or days (1–3650).", "VALIDATION_ERROR", 400, cors);
  }

  const now = Date.now();
  const base = Math.max(now, lic.expiresAt || now);
  lic.unlimited = false;
  lic.expiresAt = months !== null ? addMonths(base, months) : addDays(base, days);
  lic.updatedAt = now;
  await writeLicense(env, lic);

  const settings = await readSettings(env);
  await writeAudit(env, {
    action: "license.limit",
    targetKey: key,
    details: months !== null ? `Set limited (${months} month(s))` : `Set limited (${days} day(s))`,
    ok: true,
    ipHash: auth.ipHash,
  });

  return json({ ok: true, license: licenseView(lic, settings, { includeSensitive: true }) }, 200, cors);
}

async function handleVerifyKeyAdmin(request, env, cors, rawKey) {
  const auth = await requireAdminSession(request, env, cors, { requireCsrf: true });
  if (!auth.ok) return auth.response;

  const key = normalizeKey(rawKey);
  if (!key) return errJson("Invalid license key format.", "BAD_REQUEST", 400, cors);

  const settings = await readSettings(env);
  const lic = await readLicense(env, key);
  if (!lic) {
    return json({ ok: true, key, httpStatus: 403, clientResponse: { ok: false, error: "Invalid or expired license key." } }, 200, cors);
  }
  const res = evaluatePublicCheck(lic, settings);
  return json({ ok: true, key, httpStatus: res.status, clientResponse: res.body }, 200, cors);
}

async function handleResetDevicesKey(request, env, cors, rawKey) {
  const auth = await requireAdminSession(request, env, cors, { requireCsrf: true });
  if (!auth.ok) return auth.response;

  const key = normalizeKey(rawKey);
  if (!key) return errJson("Invalid license key format.", "BAD_REQUEST", 400, cors);

  const lic = await readLicense(env, key);
  if (!lic) return errJson("License not found.", "NOT_FOUND", 404, cors);

  const body = (await parseJsonBody(request)) || {};
  const slot = String(body.slot || "all").toLowerCase();
  const prev = getDeviceSlots(lic);
  if (slot === "desktop") lic.devices = { desktop: null, mobile: prev.mobile };
  else if (slot === "mobile") lic.devices = { desktop: prev.desktop, mobile: null };
  else lic.devices = { desktop: null, mobile: null };
  lic.updatedAt = Date.now();
  await writeLicense(env, lic);

  const settings = await readSettings(env);
  await writeAudit(env, {
    action: "license.reset_devices",
    targetKey: key,
    details: `Reset device slots (slot=${slot})`,
    ok: true,
    ipHash: auth.ipHash,
  });

  return json({ ok: true, license: licenseView(lic, settings, { includeSensitive: true }) }, 200, cors);
}

async function handleDeleteKey(request, env, cors, rawKey) {
  const auth = await requireAdminSession(request, env, cors, { requireCsrf: true });
  if (!auth.ok) return auth.response;

  const key = normalizeKey(rawKey);
  if (!key) return errJson("Invalid license key format.", "BAD_REQUEST", 400, cors);

  const lic = await readLicense(env, key);
  if (!lic) return errJson("License not found.", "NOT_FOUND", 404, cors);

  await env.LICENSES.delete(LICENSE_PREFIX + key);
  await writeAudit(env, {
    action: "license.delete",
    targetKey: key,
    details: `Deleted license (plan=${lic.plan})`,
    ok: true,
    ipHash: auth.ipHash,
  });

  return json({ ok: true, deleted: key }, 200, cors);
}

// ---------- audit log handler ----------

async function handleListAudit(request, env, url, cors) {
  const auth = await requireAdminSession(request, env, cors);
  if (!auth.ok) return auth.response;

  const q = cleanText(url.searchParams.get("q") || "", 80).toLowerCase();
  const actionFilter = cleanText(url.searchParams.get("action") || "all", 64);
  const outcome = cleanText(url.searchParams.get("outcome") || "all", 16);
  const page = normInt(url.searchParams.get("page"), 1, 1000) ?? 1;
  const pageSize = normInt(url.searchParams.get("pageSize"), 5, 100) ?? 25;

  const list = await listAllKeys(env, AUDIT_PREFIX, AUDIT_KEEP_MAX);
  const rawEntries = await Promise.all(list.map(item => env.LICENSES.get(item.name, "json").catch(() => null)));
  const entries = rawEntries.filter(raw => raw && typeof raw === "object");
  entries.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  const actions = [...new Set(entries.map(e => e.action).filter(Boolean))].sort();

  const filtered = entries.filter(e => {
    if (actionFilter && actionFilter !== "all" && e.action !== actionFilter) return false;
    if (outcome === "ok" && !e.ok) return false;
    if (outcome === "fail" && e.ok) return false;
    if (q) {
      const hay = `${e.action || ""} ${e.targetKey || ""} ${e.details || ""} ${e.ipHash || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return json(
    {
      ok: true,
      items: filtered.slice(start, start + pageSize),
      total,
      page: safePage,
      pageSize,
      totalPages,
      availableActions: actions,
    },
    200,
    cors
  );
}

// ---------- settings handlers ----------

async function handleGetSettings(request, env, cors) {
  const auth = await requireAdminSession(request, env, cors);
  if (!auth.ok) return auth.response;
  const settings = await readSettings(env);
  return json(
    {
      ok: true,
      settings,
      meta: {
        service: SERVICE_NAME,
        version: SERVICE_VERSION,
        licensePolicies: true,
        allowedOrigins: [...parseAllowedOrigins(env)],
      },
    },
    200,
    cors
  );
}

async function handleUpdateSettings(request, env, cors) {
  const auth = await requireAdminSession(request, env, cors, { requireCsrf: true });
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(request, 8192);
  if (body && body.__tooLarge) return errJson("Request body too large.", "BAD_REQUEST", 413, cors);
  if (!body) return errJson("Body must be valid JSON.", "BAD_REQUEST", 400, cors);

  const current = await readSettings(env);
  const next = { ...current };
  const changed = [];

  if (body.maintenanceMode !== undefined) {
    if (typeof body.maintenanceMode !== "boolean") return errJson("maintenanceMode must be a boolean.", "VALIDATION_ERROR", 400, cors);
    if (next.maintenanceMode !== body.maintenanceMode) { next.maintenanceMode = body.maintenanceMode; changed.push("maintenanceMode"); }
  }
  if (body.maintenanceMessage !== undefined) {
    const msg = cleanText(body.maintenanceMessage, 200);
    if (!msg) return errJson("maintenanceMessage cannot be empty.", "VALIDATION_ERROR", 400, cors);
    if (next.maintenanceMessage !== msg) { next.maintenanceMessage = msg; changed.push("maintenanceMessage"); }
  }
  if (body.allowedPlans !== undefined) {
    if (!Array.isArray(body.allowedPlans) || !body.allowedPlans.length || body.allowedPlans.length > 20) {
      return errJson("allowedPlans must be a non-empty array (max 20 plans).", "VALIDATION_ERROR", 400, cors);
    }
    const cleaned = [];
    for (const p of body.allowedPlans) {
      const np = normalizePlan(p);
      if (!np) return errJson(`Invalid plan slug: "${String(p).slice(0, 32)}".`, "VALIDATION_ERROR", 400, cors);
      if (!cleaned.includes(np)) cleaned.push(np);
    }
    if (JSON.stringify(next.allowedPlans) !== JSON.stringify(cleaned)) {
      next.allowedPlans = cleaned;
      changed.push("allowedPlans");
    }
  }
  if (body.defaultPlan !== undefined) {
    const dp = normalizePlan(body.defaultPlan);
    if (!dp) return errJson("Invalid defaultPlan slug.", "VALIDATION_ERROR", 400, cors);
    if (!next.allowedPlans.includes(dp)) {
      return errJson(`defaultPlan "${dp}" must be included in allowedPlans.`, "VALIDATION_ERROR", 400, cors);
    }
    if (next.defaultPlan !== dp) { next.defaultPlan = dp; changed.push("defaultPlan"); }
  } else if (!next.allowedPlans.includes(next.defaultPlan)) {
    next.defaultPlan = next.allowedPlans[0];
    changed.push("defaultPlan");
  }
  if (body.defaultDurationMonths !== undefined) {
    const v = normInt(body.defaultDurationMonths, 1, 120);
    if (v === null) return errJson("defaultDurationMonths must be an integer 1–120.", "VALIDATION_ERROR", 400, cors);
    if (next.defaultDurationMonths !== v) { next.defaultDurationMonths = v; changed.push("defaultDurationMonths"); }
  }
  if (body.keyPrefix !== undefined) {
    const kp = normalizeKeyPrefix(body.keyPrefix);
    if (!kp) return errJson("keyPrefix must be 2–12 uppercase letters or digits.", "VALIDATION_ERROR", 400, cors);
    if (next.keyPrefix !== kp) { next.keyPrefix = kp; changed.push("keyPrefix"); }
  }
  if (body.expiringSoonDays !== undefined) {
    const v = normInt(body.expiringSoonDays, 1, 90);
    if (v === null) return errJson("expiringSoonDays must be an integer 1–90.", "VALIDATION_ERROR", 400, cors);
    if (next.expiringSoonDays !== v) { next.expiringSoonDays = v; changed.push("expiringSoonDays"); }
  }
  if (body.sessionTtlHours !== undefined) {
    const v = normInt(body.sessionTtlHours, 1, 168);
    if (v === null) return errJson("sessionTtlHours must be an integer 1–168.", "VALIDATION_ERROR", 400, cors);
    if (next.sessionTtlHours !== v) { next.sessionTtlHours = v; changed.push("sessionTtlHours"); }
  }
  if (body.maxLoginAttempts !== undefined) {
    const v = normInt(body.maxLoginAttempts, 3, 20);
    if (v === null) return errJson("maxLoginAttempts must be an integer 3–20.", "VALIDATION_ERROR", 400, cors);
    if (next.maxLoginAttempts !== v) { next.maxLoginAttempts = v; changed.push("maxLoginAttempts"); }
  }
  if (body.checkRateLimitPerMin !== undefined) {
    const v = normInt(body.checkRateLimitPerMin, 10, 600);
    if (v === null) return errJson("checkRateLimitPerMin must be an integer 10–600.", "VALIDATION_ERROR", 400, cors);
    if (next.checkRateLimitPerMin !== v) { next.checkRateLimitPerMin = v; changed.push("checkRateLimitPerMin"); }
  }
  for (const field of ["poweredByEn", "poweredByFa", "poweredByAr"]) {
    if (body[field] !== undefined) {
      const txt = cleanText(body[field], 120);
      if (!txt) return errJson(`${field} cannot be empty.`, "VALIDATION_ERROR", 400, cors);
      if (next[field] !== txt) { next[field] = txt; changed.push(field); }
    }
  }
  if (body.pricesToman !== undefined) {
    if (!body.pricesToman || typeof body.pricesToman !== "object") {
      return errJson("pricesToman must be an object.", "VALIDATION_ERROR", 400, cors);
    }
    const clean = {};
    for (const m of PRICING_PLANS) {
      const k = String(m);
      const v = Number(body.pricesToman[k]);
      if (!Number.isFinite(v) || !Number.isInteger(v) || v < 1000 || v > 500000000) {
        return errJson(`Invalid Toman price for ${m} month(s).`, "VALIDATION_ERROR", 400, cors);
      }
      clean[k] = v;
    }
    if (JSON.stringify(next.pricesToman) !== JSON.stringify(clean)) { next.pricesToman = clean; changed.push("pricesToman"); }
  }
  if (body.pricesUsdt !== undefined) {
    if (!body.pricesUsdt || typeof body.pricesUsdt !== "object") {
      return errJson("pricesUsdt must be an object.", "VALIDATION_ERROR", 400, cors);
    }
    const clean = {};
    for (const m of PRICING_PLANS) {
      const k = String(m);
      const v = Number(body.pricesUsdt[k]);
      if (!Number.isFinite(v) || v <= 0 || v > 100000) {
        return errJson(`Invalid USDT price for ${m} month(s).`, "VALIDATION_ERROR", 400, cors);
      }
      clean[k] = Math.round(v * 100) / 100;
    }
    if (JSON.stringify(next.pricesUsdt) !== JSON.stringify(clean)) { next.pricesUsdt = clean; changed.push("pricesUsdt"); }
  }
  if (body.usdtTrc20Wallet !== undefined) {
    const w = String(body.usdtTrc20Wallet || "").trim();
    if (w && !isValidTrc20Wallet(w)) {
      return errJson("usdtTrc20Wallet must be a valid TRON (TRC20) address starting with T (34 chars).", "VALIDATION_ERROR", 400, cors);
    }
    if (next.usdtTrc20Wallet !== w) { next.usdtTrc20Wallet = w; changed.push("usdtTrc20Wallet"); }
  }
  for (const field of ["emailOrdersEnabled", "usdtAutoEnabled", "purchasesEnabled", "trialMode"]) {
    if (body[field] !== undefined) {
      if (typeof body[field] !== "boolean") return errJson(`${field} must be a boolean.`, "VALIDATION_ERROR", 400, cors);
      if (next[field] !== body[field]) { next[field] = body[field]; changed.push(field); }
    }
  }
  if (body.trialDays !== undefined) {
    const d = Number(body.trialDays);
    if (!Number.isFinite(d) || d < 1 || d > 30) return errJson("trialDays must be between 1 and 30.", "VALIDATION_ERROR", 400, cors);
    const dd = Math.round(d);
    if (next.trialDays !== dd) { next.trialDays = dd; changed.push("trialDays"); }
  }

  next.updatedAt = Date.now();
  await env.LICENSES.put(SETTINGS_KEY, JSON.stringify(next));

  await writeAudit(env, {
    action: "settings.update",
    details: changed.length ? `Changed: ${changed.join(", ")}` : "Saved settings (no changes)",
    ok: true,
    ipHash: auth.ipHash,
  });

  return json({ ok: true, settings: next }, 200, cors);
}

// ---------- export handler ----------

async function handleExport(request, env, url, cors) {
  const auth = await requireAdminSession(request, env, cors);
  if (!auth.ok) return auth.response;

  const format = (url.searchParams.get("format") || "csv").toLowerCase();
  const includeContact = url.searchParams.get("includeContact") === "true";
  if (format !== "csv" && format !== "json") {
    return errJson("Format must be csv or json.", "BAD_REQUEST", 400, cors);
  }

  const settings = await readSettings(env);
  const rawLicenses = await loadAllLicenses(env);
  const rows = rawLicenses
    .map(l => licenseView(l, settings, { includeSensitive: includeContact }))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  await writeAudit(env, {
    action: "license.export",
    details: `Exported ${rows.length} license(s) as ${format.toUpperCase()}${includeContact ? " (with contact)" : " (contact masked)"}`,
    ok: true,
    ipHash: auth.ipHash,
  });

  const dateTag = new Date().toISOString().slice(0, 10);
  if (format === "json") {
    return new Response(
      JSON.stringify({ service: SERVICE_NAME, exportedAt: new Date().toISOString(), count: rows.length, items: rows }, null, 2),
      {
        status: 200,
        headers: buildSecurityHeaders(cors, {
          "content-type": "application/json; charset=utf-8",
          "content-disposition": `attachment; filename="esmairo-hub-licenses-${dateTag}.json"`,
        }),
      }
    );
  }

  const cols = [
    "key",
    "plan",
    "status",
    "holderName",
    "contact",
    "unlimited",
    "remainingDays",
    "createdAt",
    "expiresAt",
    "checkCount",
    "lastCheckedAt",
    "note",
  ];
  const lines = [cols.join(",")];
  for (const r of rows) {
    lines.push(
      cols
        .map(c => {
          let v = r[c];
          if ((c === "createdAt" || c === "expiresAt" || c === "lastCheckedAt") && typeof v === "number") {
            v = new Date(v).toISOString();
          }
          if (c === "contact" && !includeContact) v = r.hasContact ? maskContact(r.contact) : "";
          return csvSafeCell(v);
        })
        .join(",")
    );
  }
  return new Response("\uFEFF" + lines.join("\r\n"), {
    status: 200,
    headers: buildSecurityHeaders(cors, {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="esmairo-hub-licenses-${dateTag}.csv"`,
    }),
  });
}

async function handlePublicDeactivate(request, env, cors) {
  const body = await parseJsonBody(request, 2048);
  const key = normalizeKey(body && body.key);
  const deviceId = normalizeDeviceId(body && body.deviceId);
  const prevDeviceId = normalizeDeviceId(body && body.prevDeviceId);
  const rawPlatform = (body && body.platform) || "";
  if (!key || (!deviceId && !prevDeviceId)) {
    return errJson("License key and deviceId are required.", "VALIDATION_ERROR", 400, cors);
  }
  if (!env || !env.LICENSES) {
    return errJson("License service storage is temporarily unavailable.", "SERVICE_UNAVAILABLE", 503, cors);
  }
  const lic = await readLicense(env, key);
  if (!lic) {
    return json({ ok: true, released: false }, 200, cors);
  }
  const slots = getDeviceSlots(lic);
  const slot = resolveDeviceSlot(rawPlatform, deviceId || prevDeviceId, request.headers.get("user-agent") || "");
  const current = slots[slot];
  if (!current) {
    return json({ ok: true, released: false, slot }, 200, cors);
  }
  if (current.id !== deviceId && (!prevDeviceId || current.id !== prevDeviceId)) {
    return json({ ok: false, code: "DEVICE_MISMATCH", error: "Device does not own this seat." }, 403, cors);
  }
  const nextDevices = { desktop: slots.desktop, mobile: slots.mobile };
  nextDevices[slot] = null;
  lic.devices = nextDevices;
  await writeLicense(env, lic);
  return json({ ok: true, released: true, slot }, 200, cors);
}

// ---------- public license check ----------

async function handlePublicCheck(request, env, url, cors) {
  const rawKey = url.searchParams.get("key") || url.searchParams.get("license") || "";
  if (!rawKey.trim()) {
    return errJson("License key is required.", "MISSING_KEY", 400, cors);
  }

  const settings = await readSettings(env);
  const ipHash = await getIpHash(request);
  const rl = checkPublicRateLimit(ipHash, settings.checkRateLimitPerMin);
  if (!rl.allowed) {
    return errJson("Too many license verification requests. Please wait a moment.", "RATE_LIMITED", 429, cors, { retryAfter: rl.retryAfter });
  }

  if (settings.maintenanceMode) {
    return json({ ok: false, error: settings.maintenanceMessage || DEFAULT_SETTINGS.maintenanceMessage }, 503, cors);
  }

  const key = normalizeKey(rawKey);
  if (!key) {
    return json({ ok: false, error: "Invalid license key format." }, 403, cors);
  }

  if (!env || !env.LICENSES) {
    return errJson("License service storage is temporarily unavailable.", "SERVICE_UNAVAILABLE", 503, cors);
  }

  const lic = await readLicense(env, key);
  if (!lic) {
    return json({ ok: false, error: "Invalid or expired license key." }, 403, cors);
  }

  const now = Date.now();
  const res = evaluatePublicCheck(lic, settings, now);
  if (res.body && res.body.ok) res.body.serverTime = now;

  // Enforce simultaneous 1 desktop (Windows/PC) + 1 mobile (Android/phone) seat policy
  const rawDeviceId = url.searchParams.get("deviceId") || url.searchParams.get("device") || request.headers.get("x-device-id") || "";
  const rawPrevDeviceId = url.searchParams.get("prevDeviceId") || request.headers.get("x-prev-device-id") || "";
  const rawPlatform = url.searchParams.get("platform") || request.headers.get("x-device-platform") || "";
  const wantReclaim = url.searchParams.get("reclaim") === "1" || url.searchParams.get("reclaim") === "true";
  const deviceId = normalizeDeviceId(rawDeviceId);
  const prevDeviceId = normalizeDeviceId(rawPrevDeviceId);
  const slots = getDeviceSlots(lic);
  let dirty = false;

  if (res.status === 200 && res.body && res.body.ok) {
    if (deviceId && lic.unlimitedDevices !== true) {
      const slot = resolveDeviceSlot(rawPlatform, deviceId, request.headers.get("user-agent") || "");
      const current = slots[slot];
      const platformVal = cleanText(rawPlatform || (slot === "mobile" ? "android" : "windows"), 24).toLowerCase();
      const bindSeat = () => {
        const nextDevices = { desktop: slots.desktop, mobile: slots.mobile };
        nextDevices[slot] = { id: deviceId, platform: platformVal, firstSeen: now, lastSeen: now };
        lic.devices = nextDevices;
        slots[slot] = nextDevices[slot];
        dirty = true;
      };
      if (!current) {
        bindSeat();
      } else if (current.id === deviceId) {
        if (!current.lastSeen || now - current.lastSeen > CHECK_STAT_THROTTLE_MS) {
          current.lastSeen = now;
          lic.devices = { desktop: slots.desktop, mobile: slots.mobile };
          dirty = true;
        }
      } else if (prevDeviceId && current.id === prevDeviceId) {
        // Explicit one-time upgrade migration from old local ID to deterministic OS hardware ID
        bindSeat();
        res.body.migrated = true;
      } else if (LEGACY_UUID_RE.test(current.id) && HW_ID_RE.test(deviceId)) {
        // Seamless auto-upgrade: old version saved a random UUIDv4 (e.g. Portable vs Setup), new client uses deterministic MachineGuid/ANDROID_ID hash!
        bindSeat();
        res.body.migrated = true;
      } else if (!current.lastSeen || (now - current.lastSeen) >= STALE_SEAT_MS) {
        // Auto-release abandoned seat inactive for >= 7 days
        bindSeat();
        res.body.reclaimed = true;
      } else if (wantReclaim) {
        // Self-service transfer to this device (rate-limited to MAX_RECLAIMS_PER_WINDOW per 24h)
        const recent = (Array.isArray(lic.reclaims) ? lic.reclaims : []).filter(ts => typeof ts === "number" && (now - ts) < RECLAIM_WINDOW_MS);
        if (recent.length >= MAX_RECLAIMS_PER_WINDOW) {
          return json({
            ok: false,
            code: "RECLAIM_LIMIT",
            slot,
            error: "Too many device transfers in the last 24 hours. Please try again later or ask admin to reset the slot.",
          }, 429, cors);
        }
        recent.push(now);
        lic.reclaims = recent;
        bindSeat();
        res.body.reclaimed = true;
      } else {
        const slotMsg = slot === "mobile"
          ? "This license is already active on another mobile phone. You can transfer it to this phone or ask admin to reset the mobile slot."
          : "This license is already active on another desktop/PC. You can transfer it to this PC or ask admin to reset the desktop slot.";
        return json({
          ok: false,
          code: "DEVICE_SLOT_TAKEN",
          slot,
          canReclaim: true,
          error: slotMsg,
        }, 403, cors);
      }
    }
    res.body.slots = {
      desktopUsed: slots.desktop ? 1 : 0,
      maxDesktop: lic.unlimitedDevices === true ? null : 1,
      mobileUsed: slots.mobile ? 1 : 0,
      maxMobile: lic.unlimitedDevices === true ? null : 1,
      unlimitedDevices: lic.unlimitedDevices === true,
    };
  }

  // Throttled check counter update (reduces KV writes while keeping real usage metrics)
  if (!lic.lastCheckedAt || now - lic.lastCheckedAt > CHECK_STAT_THROTTLE_MS) {
    lic.checkCount = (Number(lic.checkCount) || 0) + 1;
    lic.lastCheckedAt = now;
    dirty = true;
  }
  if (dirty) {
    try {
      await writeLicense(env, lic);
    } catch {
      // never fail a valid check because of telemetry write failure
    }
  }

  return json(res.body, res.status, cors);
}

// ---------- public order handlers (FA Toman email via Resend + Non-FA auto USDT TRC20 verification) ----------

async function handleOrderFa(request, env, cors) {
  if (!env || !env.LICENSES) return errJson("Storage unavailable.", "NOT_CONFIGURED", 503, cors);
  const body = await parseJsonBody(request, 4096);
  if (body && body.__tooLarge) return errJson("Request body too large.", "BAD_REQUEST", 413, cors);
  if (!body) return errJson("Body must be valid JSON.", "BAD_REQUEST", 400, cors);

  const settings = await readSettings(env);
  if (!settings.emailOrdersEnabled) {
    return errJson("سفارش ایمیلی موقتاً غیرفعال است.", "DISABLED", 503, cors);
  }
  if (!settings.purchasesEnabled) {
    return errJson("خرید موقتاً غیرفعال است. لطفاً بعداً تلاش کنید.", "PURCHASES_DISABLED", 503, cors);
  }
  const email = String(body.email || "").trim().toLowerCase();
  if (!isValidEmail(email)) {
    return errJson("لطفاً یک آدرس ایمیل معتبر وارد کنید.", "VALIDATION_ERROR", 400, cors);
  }
  const months = Number(body.months);
  if (!PRICING_PLANS.includes(months)) {
    return errJson("مدت اشتراک انتخاب‌شده نامعتبر است.", "VALIDATION_ERROR", 400, cors);
  }
  const resendKey = env.RESEND_API_KEY && String(env.RESEND_API_KEY).trim();
  const notifyTo = env.ADMIN_NOTIFY_EMAIL && String(env.ADMIN_NOTIFY_EMAIL).trim();
  if (!resendKey || !notifyTo) {
    return errJson("سرویس ارسال ایمیل هنوز پیکربندی نشده است. لطفاً بعداً تلاش کنید.", "EMAIL_NOT_CONFIGURED", 503, cors);
  }

  const ipHash = await getIpHash(request);
  const emailHash = (await sha256Hex(email)).slice(0, 24);
  const now = Date.now();
  const [prevIp, prevEmail] = await Promise.all([
    env.LICENSES.get(`${ORDER_RL_PREFIX}ip:${ipHash}`, "json"),
    env.LICENSES.get(`${ORDER_RL_PREFIX}em:${emailHash}`, "json"),
  ]);
  const blockedUntil = Math.max(
    prevIp && typeof prevIp.until === "number" ? prevIp.until : 0,
    prevEmail && typeof prevEmail.until === "number" ? prevEmail.until : 0
  );
  if (blockedUntil > now) {
    const retryAfter = Math.max(60, Math.ceil((blockedUntil - now) / 1000));
    return errJson(
      "شما در ۲۴ ساعت گذشته یک درخواست خرید ثبت کرده‌اید. لطفاً پس از اتمام محدودیت ۲۴ ساعته دوباره تلاش کنید.",
      "RATE_LIMITED",
      429,
      cors,
      { retryAfter, nextAllowedAt: blockedUntil }
    );
  }

  const amountToman = settings.pricesToman[String(months)];
  const fromAddr = (env.RESEND_FROM && String(env.RESEND_FROM).trim()) || "ESMAIRO Hub <onboarding@resend.dev>";
  const subject = 'خرید برنامه اسمایرو هاب';
  const userNote = cleanMultilineText(body.note, 400);
  const textBody = [
    "درخواست جدید خرید لایسنس پرو ESMAIRO Hub",
    "----------------------------------------",
    `مدت اشتراک: ${months} ماهه`,
    `مبلغ قابل پرداخت: ${amountToman.toLocaleString("en-US")} تومان`,
    `ایمیل خریدار: ${email}`,
    `زمان ثبت: ${new Date(now).toISOString()}`,
    userNote ? `یادداشت کاربر: ${userNote}` : "",
  ].filter(Boolean).join("\n");

  let emailResp;
  try {
    emailResp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddr,
        to: [notifyTo],
        reply_to: email,
        subject,
        text: textBody,
      }),
    });
  } catch {
    return errJson("ارتباط با سرویس ارسال ایمیل برقرار نشد. لطفاً دوباره تلاش کنید.", "EMAIL_FAILED", 502, cors);
  }
  if (!emailResp.ok) {
    return errJson("ارسال درخواست خرید با خطا مواجه شد. لطفاً بعداً دوباره تلاش کنید.", "EMAIL_FAILED", 502, cors);
  }

  const until = now + ORDER_COOLDOWN_SEC * 1000;
  await Promise.all([
    env.LICENSES.put(`${ORDER_RL_PREFIX}ip:${ipHash}`, JSON.stringify({ until }), { expirationTtl: ORDER_COOLDOWN_SEC }),
    env.LICENSES.put(`${ORDER_RL_PREFIX}em:${emailHash}`, JSON.stringify({ until }), { expirationTtl: ORDER_COOLDOWN_SEC }),
  ]);

  await writeAudit(env, {
    action: "order.fa_email",
    details: `FA order request: ${months}m · ${amountToman} Toman · ${maskContact(email)}`,
    ok: true,
    ipHash,
  });

  return json({ ok: true, months, amountToman, subject, nextAllowedAt: until }, 200, cors);
}

async function handleOrderUsdtVerify(request, env, cors) {
  if (!env || !env.LICENSES) return errJson("Storage unavailable.", "NOT_CONFIGURED", 503, cors);
  const body = await parseJsonBody(request, 4096);
  if (body && body.__tooLarge) return errJson("Request body too large.", "BAD_REQUEST", 413, cors);
  if (!body) return errJson("Body must be valid JSON.", "BAD_REQUEST", 400, cors);

  const settings = await readSettings(env);
  if (!settings.usdtAutoEnabled || !isValidTrc20Wallet(settings.usdtTrc20Wallet)) {
    return errJson("Automated USDT (TRC20) payment is not configured yet.", "USDT_NOT_CONFIGURED", 503, cors);
  }
  if (!settings.purchasesEnabled) {
    return errJson("Purchases are temporarily disabled. Please try again later.", "PURCHASES_DISABLED", 503, cors);
  }
  const txid = String(body.txid || "").trim().toLowerCase();
  if (!isValidTxId(txid)) {
    return errJson("Please enter a valid 64-character TRON transaction hash (TXID).", "VALIDATION_ERROR", 400, cors);
  }
  const months = Number(body.months);
  if (!PRICING_PLANS.includes(months)) {
    return errJson("Selected subscription duration is invalid.", "VALIDATION_ERROR", 400, cors);
  }
  const buyerEmail = body.email ? String(body.email).trim().toLowerCase() : "";
  if (buyerEmail && !isValidEmail(buyerEmail)) {
    return errJson("Please enter a valid email address or leave it empty.", "VALIDATION_ERROR", 400, cors);
  }

  const used = await env.LICENSES.get(USDT_TX_PREFIX + txid, "json");
  if (used) {
    return errJson("This transaction hash has already been redeemed for a license.", "TX_ALREADY_USED", 409, cors);
  }

  const wallet = settings.usdtTrc20Wallet;
  const expectedUsdt = Number(settings.pricesUsdt[String(months)]);
  const headers = { Accept: "application/json" };
  if (env.TRONGRID_API_KEY && String(env.TRONGRID_API_KEY).trim()) {
    headers["TRON-PRO-API-KEY"] = String(env.TRONGRID_API_KEY).trim();
  }

  let tgRes;
  try {
    const apiUrl = `https://api.trongrid.io/v1/accounts/${encodeURIComponent(wallet)}/transactions/trc20?only_confirmed=true&contract_address=${USDT_TRC20_CONTRACT}&limit=100`;
    tgRes = await fetch(apiUrl, { headers });
  } catch {
    return errJson("Could not reach the TRON verification network. Try again shortly.", "TRON_UNREACHABLE", 502, cors);
  }
  if (!tgRes.ok) {
    return errJson("TRON verification returned an error. Please try again shortly.", "TRON_ERROR", 502, cors);
  }
  const tgJson = await tgRes.json().catch(() => null);
  const txs = tgJson && Array.isArray(tgJson.data) ? tgJson.data : [];
  const match = txs.find(
    tx =>
      tx &&
      typeof tx.transaction_id === "string" &&
      tx.transaction_id.toLowerCase() === txid &&
      tx.token_info &&
      tx.token_info.address === USDT_TRC20_CONTRACT &&
      tx.to === wallet
  );
  if (!match) {
    return errJson(
      "Confirmed USDT (TRC20) transfer not found for this wallet yet. Wait 1–2 minutes after sending and verify the TXID.",
      "TX_NOT_FOUND",
      404,
      cors
    );
  }

  const now = Date.now();
  const txTime = Number(match.block_timestamp || 0);
  if (!txTime || now - txTime > USDT_MAX_AGE_MS) {
    return errJson("This transaction is too old to be automatically redeemed (max 72 hours).", "TX_EXPIRED", 400, cors);
  }
  const decimals = Number(match.token_info && match.token_info.decimals != null ? match.token_info.decimals : 6);
  const paidUsdt = Number(match.value || 0) / Math.pow(10, decimals);
  if (!Number.isFinite(paidUsdt) || paidUsdt + 0.01 < expectedUsdt) {
    return errJson(
      `Insufficient USDT received (${paidUsdt.toFixed(2)} USDT). Expected at least ${expectedUsdt} USDT for ${months} month(s).`,
      "TX_UNDERPAID",
      400,
      cors
    );
  }

  let key = generateKey(settings.keyPrefix);
  for (let attempt = 0; attempt < 5; attempt++) {
    const exists = await readLicense(env, key);
    if (!exists) break;
    key = generateKey(settings.keyPrefix);
  }
  const expiresAt = addMonths(now, months);
  const lic = {
    key,
    plan: "pro",
    holderName: buyerEmail ? buyerEmail.split("@")[0].slice(0, 60) : "USDT Buyer",
    contact: buyerEmail || "",
    note: `Auto-issued via TRC20 USDT (${paidUsdt.toFixed(2)} USDT, ${months}m, tx ${txid.slice(0, 12)}…)`,
    createdAt: now,
    updatedAt: now,
    expiresAt,
    unlimited: false,
    suspension: null,
    checkCount: 0,
    lastCheckedAt: null,
  };

  await Promise.all([
    writeLicense(env, lic),
    env.LICENSES.put(
      USDT_TX_PREFIX + txid,
      JSON.stringify({ txid, key, months, paidUsdt, wallet, verifiedAt: now })
    ),
  ]);

  const ipHash = await getIpHash(request);
  await writeAudit(env, {
    action: "order.usdt_auto",
    targetKey: key,
    details: `Auto-issued ${months}m Pro license for ${paidUsdt.toFixed(2)} USDT (TRC20 tx ${txid.slice(0, 12)}…)`,
    ok: true,
    ipHash,
  });

  return json({
    ok: true,
    key,
    plan: "pro",
    months,
    paidUsdt: Math.round(paidUsdt * 100) / 100,
    expiresAt: new Date(expiresAt).toISOString(),
  }, 200, cors);
}

// ---------- main router ----------

export function __resetRateLimitCacheForTests() {
  publicCheckBuckets.clear();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, "") || "/";
    const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
    const cors = resolveCors(request, env, url, !isAdminRoute);

    try {
      if (request.method === "OPTIONS") {
        if (!cors.allowed) return errJson("Origin not allowed.", "ORIGIN_NOT_ALLOWED", 403, { allowed: false, allowOrigin: null });
        return new Response(null, { status: 204, headers: buildSecurityHeaders(cors) });
      }

      if (isAdminRoute && !cors.allowed) {
        return errJson("Origin not allowed.", "ORIGIN_NOT_ALLOWED", 403, { allowed: false, allowOrigin: null });
      }

      // Public health
      if ((pathname === "/" || pathname === "/health") && request.method === "GET") {
        const settings = await readSettings(env);
        return json(
          {
            ok: true,
            service: SERVICE_NAME,
            version: SERVICE_VERSION,
            maintenance: Boolean(settings.maintenanceMode),
            time: Date.now(),
          },
          200,
          cors
        );
      }

      // Public app metadata, footer branding & dynamic pricing (desktop + Android clients)
      if (pathname === "/meta" && request.method === "GET") {
        const settings = await readSettings(env);
        return json(
          {
            ok: true,
            service: SERVICE_NAME,
            version: SERVICE_VERSION,
            poweredBy: {
              en: settings.poweredByEn || DEFAULT_SETTINGS.poweredByEn,
              fa: settings.poweredByFa || DEFAULT_SETTINGS.poweredByFa,
              ar: settings.poweredByAr || DEFAULT_SETTINGS.poweredByAr,
            },
            pricing: {
              plans: PRICING_PLANS,
              toman: settings.pricesToman || DEFAULT_PRICES_TOMAN,
              usdt: settings.pricesUsdt || DEFAULT_PRICES_USDT,
              usdtTrc20Wallet: settings.usdtTrc20Wallet || "",
              network: "TRC20",
              emailOrdersEnabled: Boolean(settings.emailOrdersEnabled),
              usdtAutoEnabled: Boolean(settings.usdtAutoEnabled && isValidTrc20Wallet(settings.usdtTrc20Wallet)),
              purchasesEnabled: Boolean(settings.purchasesEnabled),
              trialMode: Boolean(settings.trialMode),
              trialDays: Math.max(1, Math.min(30, Number(settings.trialDays) || 3)),
            },
            updatedAt: settings.updatedAt,
          },
          200,
          cors
        );
      }

      // Public purchase orders
      if (pathname === "/order/fa" && request.method === "POST") {
        return await handleOrderFa(request, env, cors);
      }
      if (pathname === "/order/usdt/verify" && request.method === "POST") {
        return await handleOrderUsdtVerify(request, env, cors);
      }

      // Public license check & self-service disconnect (desktop + Android clients)
      if ((pathname === "/check" || pathname === "/verify") && request.method === "GET") {
        return await handlePublicCheck(request, env, url, cors);
      }
      if (pathname === "/deactivate" && request.method === "POST") {
        return await handlePublicDeactivate(request, env, cors);
      }

      // Auth routes
      if (pathname === "/admin/auth/login" && request.method === "POST") {
        return await handleLogin(request, env, cors);
      }
      if (pathname === "/admin/auth/session" && request.method === "GET") {
        return await handleGetSession(request, env, cors);
      }
      if (pathname === "/admin/auth/logout" && request.method === "POST") {
        return await handleLogout(request, env, cors);
      }
      if (pathname === "/admin/auth/sessions" && request.method === "GET") {
        return await handleListSessions(request, env, cors);
      }
      if (pathname === "/admin/auth/revoke-all" && request.method === "POST") {
        return await handleRevokeAllSessions(request, env, cors);
      }
      if (pathname.startsWith("/admin/auth/sessions/") && request.method === "DELETE") {
        const sessionId = pathname.slice("/admin/auth/sessions/".length);
        return await handleRevokeSession(request, env, cors, decodeURIComponent(sessionId));
      }

      // Overview
      if (pathname === "/admin/overview" && request.method === "GET") {
        return await handleOverview(request, env, cors);
      }

      // Audit log
      if (pathname === "/admin/audit" && request.method === "GET") {
        return await handleListAudit(request, env, url, cors);
      }

      // Settings
      if (pathname === "/admin/settings") {
        if (request.method === "GET") return await handleGetSettings(request, env, cors);
        if (request.method === "PATCH") return await handleUpdateSettings(request, env, cors);
        return errJson("Method not allowed.", "METHOD_NOT_ALLOWED", 405, cors);
      }

      // Export
      if (pathname === "/admin/export" && request.method === "GET") {
        return await handleExport(request, env, url, cors);
      }

      // Licenses
      if (pathname === "/admin/keys") {
        if (request.method === "GET") return await handleListKeys(request, env, url, cors);
        if (request.method === "POST") return await handleCreateKey(request, env, cors);
        return errJson("Method not allowed.", "METHOD_NOT_ALLOWED", 405, cors);
      }

      if (pathname.startsWith("/admin/keys/")) {
        const rest = pathname.slice("/admin/keys/".length);
        const parts = rest.split("/");
        let rawKey;
        try {
          rawKey = decodeURIComponent(parts[0] || "");
        } catch {
          return errJson("Malformed license key encoding.", "BAD_REQUEST", 400, cors);
        }
        const action = parts.slice(1).join("/").toLowerCase();

        if (action === "") {
          if (request.method === "GET") return await handleGetKey(request, env, cors, rawKey);
          if (request.method === "PATCH") return await handleUpdateKey(request, env, cors, rawKey);
          if (request.method === "DELETE") return await handleDeleteKey(request, env, cors, rawKey);
          return errJson("Method not allowed.", "METHOD_NOT_ALLOWED", 405, cors);
        }
        if (action === "extend" && request.method === "POST") return await handleExtendKey(request, env, cors, rawKey);
        if (action === "suspend" && request.method === "POST") return await handleSuspendKey(request, env, cors, rawKey);
        if (action === "unsuspend" && request.method === "POST") return await handleUnsuspendKey(request, env, cors, rawKey);
        if (action === "unlimited" && request.method === "POST") return await handleUnlimitedKey(request, env, cors, rawKey);
        if (action === "limit" && request.method === "POST") return await handleLimitKey(request, env, cors, rawKey);
        if (action === "verify" && request.method === "POST") return await handleVerifyKeyAdmin(request, env, cors, rawKey);
        if (action === "reset-devices" && request.method === "POST") return await handleResetDevicesKey(request, env, cors, rawKey);

        return errJson("Unknown admin endpoint.", "NOT_FOUND", 404, cors);
      }

      return errJson("Not found.", "NOT_FOUND", 404, cors);
    } catch (err) {
      console.error("ESMAIRO Hub License Worker error:", err && err.message ? err.message : err);
      return errJson("Internal server error.", "INTERNAL_ERROR", 500, cors);
    }
  },
};
