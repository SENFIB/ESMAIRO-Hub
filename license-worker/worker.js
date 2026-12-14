// ESMAIRO-Hub License Worker
// Admin-managed licenses backed by a Cloudflare KV namespace.
//
// Public:
//   GET /                    → { ok:true, service, time }       (health)
//   GET /check?key=...       → { ok:true, plan, expires } | { ok:false, error }  (app license gate)
//
// Admin (header: X-Admin-Key):
//   GET    /admin/keys                        → list subscriptions
//   POST   /admin/keys                        → create license  { key?, plan?, months?, days?, unlimited? }
//   POST   /admin/keys/:key/extend            → add time        { months?, days? }
//   POST   /admin/keys/:key/suspend           → suspend         { days, subtractDays? }
//   POST   /admin/keys/:key/unsuspend         → resume
//   POST   /admin/keys/:key/unlimited         → mark unlimited
//   POST   /admin/keys/:key/limit             → set back to limited { months?, days? }
//   DELETE /admin/keys/:key                   → delete license
//
// Setup (see license-worker/README.md):
//   1. KV namespace (binding: LICENSES)
//   2. Worker secret: ADMIN_KEY (any long random string)
//   3. Deploy this file (Wrangler CLI or Cloudflare dashboard → Workers → Edit code → Save & Deploy)

const VALID_KEYS = new Set([
  "ESMAIRO-DEMO-0000-0000-0000",
]); // built-in demo key — always valid, cannot be deleted

const PREFIX = "license:";
const DAY_MS = 24 * 60 * 60 * 1000;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
      "access-control-allow-headers": "content-type, x-admin-key",
      "cache-control": "no-store",
    },
  });
}

function randSeg() {
  return Math.floor(Math.random() * 0xffff).toString(16).padStart(4, "0").toUpperCase();
}

function generateKey() {
  return `ESMAIRO-${randSeg()}-${randSeg()}-${randSeg()}-${randSeg()}`;
}

function normalizeKey(value) {
  if (value === undefined || value === null) return null;
  const s = String(value).trim().toUpperCase().replace(/\s+/g, "-");
  return /^[A-Z0-9][A-Z0-9\-]{7,63}$/.test(s) ? s : null;
}

function addMonths(ms, months) {
  const d = new Date(ms);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.getTime();
}

function addDays(ms, days) {
  return ms + days * DAY_MS;
}

function normMonths(value) {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n >= 1 && n <= 1200 ? n : null;
}

function normDays(value) {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n >= 1 && n <= 3650 ? n : null;
}

async function parseBody(request) {
  try {
    const text = await request.text();
    if (!text) return {};
    return JSON.parse(text);
  } catch (_) {
    return null;
  }
}

function isAdmin(request, env) {
  const expected = env && env.ADMIN_KEY;
  const provided = request.headers.get("x-admin-key");
  return Boolean(expected) && Boolean(provided) && provided === String(expected);
}

function adminNotConfigured() {
  return json(
    {
      ok: false,
      error:
        "Admin is not configured. Open the Worker (Workers & Pages → esmairo-hub-license → Settings → Variables and Secrets) and add a Secret named ADMIN_KEY with a random string, then deploy.",
    },
    503
  );
}

function unauthorized() {
  return json({ ok: false, error: "Wrong or missing admin key." }, 401);
}

async function readLicense(env, key) {
  const raw = await env.LICENSES.get(PREFIX + key, "json");
  if (!raw || typeof raw !== "object") return null;
  if (!raw || typeof raw.key !== "string" || typeof raw.plan !== "string") return null;
  return raw;
}

async function writeLicense(env, lic) {
  await env.LICENSES.put(PREFIX + lic.key, JSON.stringify(lic));
}

function licenseView(lic) {
  const now = Date.now();
  let remainingDays = null;
  let status = "active";
  if (lic.suspension && lic.suspension.until > now) {
    status = "suspended";
  } else if (lic.unlimited) {
    status = "unlimited";
  } else if (lic.expiresAt && lic.expiresAt <= now) {
    status = "expired";
  } else {
    remainingDays = Math.max(0, Math.ceil((lic.expiresAt - now) / DAY_MS));
  }
  return {
    key: lic.key,
    name: lic.name || null,
    plan: lic.plan,
    createdAt: lic.createdAt,
    expiresAt: lic.unlimited ? null : lic.expiresAt,
    unlimited: Boolean(lic.unlimited),
    suspension: lic.suspension ? { until: lic.suspension.until, subtractDays: Boolean(lic.suspension.subtractDays) } : null,
    status,
    remainingDays,
  };
}

function checkLicense(lic) {
  const now = Date.now();
  if (lic.suspension && lic.suspension.until > now) {
    const until = new Date(lic.suspension.until).toISOString().slice(0, 10);
    return { ok: false, error: `License suspended until ${until}. Contact the admin.` };
  }
  if (lic.unlimited) {
    return { ok: true, plan: lic.plan, expires: null };
  }
  if (lic.expiresAt && lic.expiresAt <= now) {
    return { ok: false, error: "License expired. Contact the admin." };
  }
  return { ok: true, plan: lic.plan, expires: new Date(lic.expiresAt).toISOString() };
}

function isBuiltIn(key) {
  return VALID_KEYS.has(key);
}

async function createLicense(request, env, url) {
  if (!isAdmin(request, env)) return unauthorized();
  if (!env.LICENSES) return adminNotConfigured();
  const body = await parseBody(request);
  if (body === null) return json({ ok: false, error: "Body must be JSON." }, 400);

  const plan = body && typeof body.plan === "string" && body.plan.trim() ? body.plan.trim().toLowerCase().slice(0, 32) : "pro";
  const name =
    body && typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0, 64) : null;

  let key = null;
  if (body.key !== undefined && body.key !== null && body.key !== "") {
    key = normalizeKey(body.key);
    if (!key) return json({ ok: false, error: "Key must be 8–64 characters (A–Z, 0–9, dash)." }, 400);
  } else {
    key = generateKey();
  }

  const unlimited = Boolean(body.unlimited);
  const months = normMonths(body.months);
  const days = normDays(body.days);

  if (!unlimited && months === null && days === null) {
    return json({ ok: false, error: "Provide months (1–1200), days (1–3650) or unlimited: true." }, 400);
  }

  if (isBuiltIn(key)) {
    return json({ ok: false, error: "This key is built in and cannot be created here." }, 409);
  }
  if (await readLicense(env, key)) {
    return json({ ok: false, error: "This key already exists." }, 409);
  }

  const expiresAt = unlimited ? null : months !== null ? addMonths(Date.now(), months) : addDays(Date.now(), days);

  const lic = {
    key,
    name,
    plan,
    createdAt: Date.now(),
    expiresAt,
    unlimited,
    suspension: null,
  };
  await writeLicense(env, lic);
  return json({ ok: true, license: licenseView(lic) });
}

async function extendLicense(request, env, url, key) {
  if (!isAdmin(request, env)) return unauthorized();
  if (!env.LICENSES) return adminNotConfigured();
  if (isBuiltIn(key)) return json({ ok: false, error: "The built-in demo key cannot be modified." }, 409);

  const lic = await readLicense(env, key);
  if (!lic) return json({ ok: false, error: "License not found." }, 404);

  const body = await parseBody(request);
  const months = normMonths(body && body.months);
  const days = normDays(body && body.days);
  if (months === null && days === null) {
    return json({ ok: false, error: "Provide months (1–1200) or days (1–3650)." }, 400);
  }

  if (lic.unlimited) {
    return json({ ok: false, error: "This license is unlimited and cannot be extended." }, 409);
  }

  const base = Math.max(Date.now(), lic.expiresAt || Date.now());
  lic.expiresAt = months !== null ? addMonths(base, months) : addDays(base, days);
  await writeLicense(env, lic);
  return json({ ok: true, license: licenseView(lic) });
}

async function suspendLicense(request, env, url, key) {
  if (!isAdmin(request, env)) return unauthorized();
  if (!env.LICENSES) return adminNotConfigured();
  if (isBuiltIn(key)) return json({ ok: false, error: "The built-in demo key cannot be suspended." }, 409);

  const lic = await readLicense(env, key);
  if (!lic) return json({ ok: false, error: "License not found." }, 404);

  const body = await parseBody(request);
  const days = normDays(body && body.days);
  if (days === null) return json({ ok: false, error: "Suspend days must be 1–3650." }, 400);

  lic.suspension = {
    from: Date.now(),
    until: addDays(Date.now(), days),
    subtractDays: Boolean(body.subtractDays),
  };
  await writeLicense(env, lic);
  return json({ ok: true, license: licenseView(lic) });
}

async function unsuspendLicense(request, env, url, key) {
  if (!isAdmin(request, env)) return unauthorized();
  if (!env.LICENSES) return adminNotConfigured();
  if (isBuiltIn(key)) return json({ ok: false, error: "The built-in demo key cannot be modified." }, 409);

  const lic = await readLicense(env, key);
  if (!lic) return json({ ok: false, error: "License not found." }, 404);
  if (!lic.suspension) {
    return json({ ok: true, license: licenseView(lic), note: "License was not suspended." });
  }

  const duration = lic.suspension.until - lic.suspension.from;
  const subtractOnly = Boolean(lic.suspension.subtractDays);
  lic.suspension = null;

  if (subtractOnly && !lic.unlimited && lic.expiresAt) {
    lic.expiresAt = lic.expiresAt - duration;
    if (lic.expiresAt <= Date.now()) lic.expiresAt = Date.now();
  }

  await writeLicense(env, lic);
  return json({ ok: true, license: licenseView(lic) });
}

async function unlimitedLicense(request, env, url, key) {
  if (!isAdmin(request, env)) return unauthorized();
  if (!env.LICENSES) return adminNotConfigured();
  if (isBuiltIn(key)) return json({ ok: false, error: "The built-in demo key is already unlimited." }, 409);

  const lic = await readLicense(env, key);
  if (!lic) return json({ ok: false, error: "License not found." }, 404);

  lic.unlimited = true;
  lic.expiresAt = null;
  await writeLicense(env, lic);
  return json({ ok: true, license: licenseView(lic) });
}

async function limitLicense(request, env, url, key) {
  if (!isAdmin(request, env)) return unauthorized();
  if (!env.LICENSES) return adminNotConfigured();
  if (isBuiltIn(key)) return json({ ok: false, error: "The built-in demo key cannot be limited." }, 409);

  const lic = await readLicense(env, key);
  if (!lic) return json({ ok: false, error: "License not found." }, 404);

  const body = await parseBody(request);
  const months = normMonths(body && body.months);
  const days = normDays(body && body.days);
  if (months === null && days === null) {
    return json({ ok: false, error: "Provide months (1–1200) or days (1–3650)." }, 400);
  }

  lic.unlimited = false;
  const base = Math.max(Date.now(), lic.expiresAt || Date.now());
  lic.expiresAt = months !== null ? addMonths(base, months) : addDays(base, days);
  await writeLicense(env, lic);
  return json({ ok: true, license: licenseView(lic) });
}

async function deleteLicense(request, env, url, key) {
  if (!isAdmin(request, env)) return unauthorized();
  if (!env.LICENSES) return adminNotConfigured();
  if (isBuiltIn(key)) return json({ ok: false, error: "The built-in demo key cannot be deleted." }, 409);

  const lic = await readLicense(env, key);
  if (!lic) return json({ ok: false, error: "License not found." }, 404);

  await env.LICENSES.delete(PREFIX + key);
  return json({ ok: true, deleted: key });
}

async function listKeys(request, env) {
  if (!isAdmin(request, env)) return unauthorized();
  if (!env.LICENSES) return adminNotConfigured();

  const licenses = [];
  const list = await env.LICENSES.list({ prefix: PREFIX });
  for (const item of list.keys) {
    const raw = await env.LICENSES.get(item.name, "json");
    if (raw && typeof raw.key === "string") licenses.push(licenseView(raw));
  }
  licenses.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  const demo = {
    key: "ESMAIRO-DEMO-0000-0000-0000",
    name: "کد پیش‌فرض (دمو)",
    plan: "pro",
    createdAt: null,
    expiresAt: null,
    unlimited: true,
    suspension: null,
    status: "built-in",
    remainingDays: null,
  };

  return json({ ok: true, keys: [demo, ...licenses] });
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      const pathname = url.pathname.replace(/\/+$/, "") || "/";

      // Health & CORS preflight
      if (request.method === "OPTIONS") return json({});
      if (pathname === "/" || pathname === "/health") {
        return json({ ok: true, service: "esmairo-license", time: Date.now() });
      }

      // License check (public)
      if (pathname === "/check" || pathname === "/verify") {
        const key =
          url.searchParams.get("key") ||
          url.searchParams.get("license") ||
          decodeURIComponent(pathname.split("/").filter(Boolean)[1] || "");
        if (!key) return json({ ok: true, note: "no key sent" });
        const n = normalizeKey(key);
        if (!n) return json({ ok: false, error: "Invalid license key format." }, 403);
        if (isBuiltIn(n)) return json({ ok: true, plan: "pro", expires: null });
        const lic = await readLicense(env, n);
        if (!lic) return json({ ok: false, error: "Invalid or expired license key." }, 403);
        const res = checkLicense(lic);
        if (!res.ok) return json(res, 403);
        return json(res);
      }

      // Admin endpoints
      if (pathname === "/admin/keys") {
        if (request.method === "GET") return await listKeys(request, env);
        if (request.method === "POST") return await createLicense(request, env, url);
        return json({ ok: false, error: "Method not allowed." }, 405);
      }

      if (pathname.startsWith("/admin/keys/")) {
        const rest = pathname.slice("/admin/keys/".length);
        const parts = rest.split("/");
        const key = normalizeKey(decodeURIComponent(parts[0] || "")) || parts[0];
        const action = parts.slice(1).join("/").toLowerCase();

        if (action === "extend" && request.method === "POST") return await extendLicense(request, env, url, key);
        if (action === "suspend" && request.method === "POST") return await suspendLicense(request, env, url, key);
        if (action === "unsuspend" && request.method === "POST") return await unsuspendLicense(request, env, url, key);
        if (action === "unlimited" && request.method === "POST") return await unlimitedLicense(request, env, url, key);
        if (action === "limit" && request.method === "POST") return await limitLicense(request, env, url, key);
        if (action === "" && request.method === "DELETE") return await deleteLicense(request, env, url, key);

        return json({ ok: false, error: "Unknown admin action." }, 404);
      }

      return json({ ok: false, error: "Not found." }, 404);
    } catch (e) {
      return json({ ok: false, error: "Worker error: " + String((e && e.message) || e) }, 500);
    }
  },
};
