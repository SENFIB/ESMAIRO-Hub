// ESMAIRO Hub — License backend (Cloudflare Worker + Durable Object)
// No SQL / no external DB: all state lives in the AuthDO (keys a:/k:/o:/cfg).
// Hardened admin auth (constant-time x-admin-key) + per-IP rate limit.
// License codes: ESM-XXXX-XXXX-XXXX, single-use, 60-bit random.
// Tokens: HMAC-SHA256 over TOKEN_SECRET, TTL 120 days.

const E = new TextEncoder(), D = new TextDecoder();
const json = (o, s = 200) => new Response(JSON.stringify(o), {
  status: s,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*' }
});
const b64u = (buf) => {
  let s = '';
  for (const c of new Uint8Array(buf)) s += String.fromCharCode(c);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64u = (s) => {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
};
// constant-time string compare (avoids timing leaks on secrets)
const safeEq = (a, b) => {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
};
const randTok = () => b64u(crypto.getRandomValues(new Uint8Array(12)));
const secretOf = (env) => {
  const s = env.TOKEN_SECRET || env.ADMIN_KEY;
  if (!s) throw new Error('no_secret');
  return s;
};
const hmacKey = (env) => crypto.subtle.importKey(
  'raw', E.encode('esmairo|' + secretOf(env)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']
);
async function makeToken(env, u, s, d) {
  const p = b64u(E.encode(JSON.stringify({ u, i: Date.now(), s: s || '', d: d ? 1 : 0 })));
  return p + '.' + b64u(await crypto.subtle.sign('HMAC', await hmacKey(env), E.encode(p)));
}
async function readToken(env, t) {
  try {
    const [p, s] = String(t || '').split('.');
    if (!p || !s || !(await crypto.subtle.verify('HMAC', await hmacKey(env), unb64u(s), E.encode(p)))) return null;
    const o = JSON.parse(D.decode(unb64u(p)));
    if (Date.now() - o.i > 120 * 864e5 || !o.u) return null; // 120-day TTL
    return { u: o.u, s: o.s || '', d: !!o.d };
  } catch { return null; }
}
const rpc = (env, body) => (env.AUTH.get(env.AUTH.idFromName('auth')).fetch('https://auth/rpc', {
  method: 'POST', body: JSON.stringify(body)
})).then((r) => r.json());
let CC = { t: 0, v: null };
const getCfg = async (env) => {
  if (CC.v && Date.now() - CC.t < 60000) return CC.v;
  CC = { t: Date.now(), v: (await rpc(env, { op: 'cfg' })).cfg || {} };
  return CC.v;
};
const ORD_MS = 3 * 3600e3; // orders expire after 3 hours
const DAY = 864e5;
const SUBS_ON = true;

async function api(req, env, url) {
  const p = url.pathname;
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
  const ip = req.headers.get('cf-connecting-ip') || 'x';

  // ---- public config (brand/power/contact/site) ----
  if (p === '/api/config') {
    let c = {};
    try { c = await getCfg(env); } catch {}
    return json({
      brand: c.brand || '', brandEn: c.brandEn || '', brandAr: c.brandAr || '',
      power: c.power || '', powerEn: c.powerEn || '', powerAr: c.powerAr || '',
      contact: c.contact || env.CONTACT_TEXT || '', site: c.site || ''
    });
  }
  if (p === '/api/debug') {
    return json({ v: 1, adminKeySet: !!env.ADMIN_KEY, tokenSecretSet: !!env.TOKEN_SECRET });
  }

  // ---- admin API (x-admin-key + rate limit) ----
  if (p.startsWith('/api/admin/')) {
    const op = p.slice(11);
    const ADMIN_OPS = ['gen', 'codes', 'users', 'addDays', 'revoke', 'delUser', 'createUser', 'resetPass', 'delCode', 'orders', 'orderOk', 'delOrder', 'setCfg', 'suspend', 'resume'];
    if (!ADMIN_OPS.includes(op)) return json({ err: 'nf' }, 404);
    const authed = !!env.ADMIN_KEY && safeEq(req.headers.get('x-admin-key') || '', env.ADMIN_KEY);
    if (!authed) {
      // wrong key: throttle per-IP; the legitimate admin (correct key) always passes
      if ((await rpc(env, { op: 'arl', ip })).lock) return json({ err: 'rate' }, 429);
      if (!env.ADMIN_KEY) return json({ err: 'unauthorized' }, 401);
      await rpc(env, { op: 'arh', ip });
      return json({ err: 'unauthorized' }, 401);
    }
    // the correct key is never locked out by prior wrong attempts
    const r = await rpc(env, { ...body, op });
    if (op === 'setCfg') CC.v = null;
    return json(r);
  }

  // ---- auth endpoints ----
  if (p === '/api/register' || p === '/api/login') {
    const r = await rpc(env, { op: p.slice(5), u: body.username, p: body.password, ip });
    if (r.err) return json(r, 400);
    return json({ token: await makeToken(env, r.user.name, r.sv, false), user: r.user });
  }

  const bearer = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '') || url.searchParams.get('token');
  const tk = await readToken(env, bearer);
  if (!tk) return json({ err: 'relogin' }, 401);
  const ctx = { u: tk.u, s: tk.s, app: tk.d };
  const code = (r) => (r.err === 'relogin' ? 401 : 400);

  if (p === '/api/me') {
    const r = await rpc(env, { op: 'me', ...ctx });
    return json(r, r.err ? 401 : 200);
  }
  if (p === '/api/redeem') {
    const r = await rpc(env, { op: 'redeem', ...ctx, code: body.code });
    return json(r, r.err ? code(r) : 200);
  }
  if (p === '/api/order') {
    const months = parseInt(body.months);
    if (![1, 3, 6, 9, 12].includes(months)) return json({ err: 'bad_plan' }, 400);
    const r = await rpc(env, { op: 'order', ...ctx, months, days: months === 12 ? 365 : months * 30 });
    return r.err ? json(r, code(r)) : json({ ok: 1, order: r.order });
  }
  if (p === '/api/order-check') {
    const g = await rpc(env, { op: 'orderGet', ...ctx, id: body.id });
    if (g.err) return json(g, code(g));
    const o = g.order;
    return json({ ok: 1, paid: o.st === 'paid' ? 1 : 0, order: { id: o.id, st: o.st, months: o.months, created: o.created } });
  }
  return json({ err: 'nf' }, 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    try {
      if (p.startsWith('/api/')) return await api(req, env, url);
    } catch (e) {
      return json({ err: 'server', msg: String((e && e.message) || e) }, 500);
    }
    // static assets (admin panel PWA)
    const path = p === '/' || p === '/admin' || p === '/admin/' ? '/admin4' : p;
    return env.ASSETS.fetch(new Request(new URL(path, url).toString(), req));
  },
};

export class AuthDO {
  constructor(state, env) { this.st = state.storage; this.env = env; this.rl = new Map(); }
  async fetch(req) { return json(await this.op(await req.json())); }

  async hash(p, salt) {
    const k = await crypto.subtle.importKey('raw', E.encode(p), 'PBKDF2', false, ['deriveBits']);
    return b64u(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, k, 256));
  }
  async op(b) {
    const st = this.st, now = Date.now();
    const key = (n) => 'a:' + String(n || '').trim().toLowerCase();
    const rlGet = (k, win) => { const e = this.rl.get(k); return e && now - e.t <= win ? e : null; };
    const over = (k, max, win) => { const e = rlGet(k, win); return !!e && e.n >= max; };
    const hit = (k, win) => {
      let e = rlGet(k, win);
      if (!e) { e = { t: now, n: 0 }; this.rl.set(k, e); }
      e.n++;
      if (this.rl.size > 3000) for (const [x, v] of this.rl) if (now - v.t > 3600e3) this.rl.delete(x);
    };
    const pub = (u) => ({ name: u.name, exp: u.exp, active: !u.susp && u.exp > now, suspended: !!u.susp, created: u.created, trial: !!(u.tr && !u.paid) });
    const adm = (u) => ({ name: u.name, exp: u.exp, active: !u.susp && u.exp > now, suspended: !!u.susp, suspFrom: u.susp ? u.susp.from : 0, created: u.created, tr: !!u.tr, paid: !!u.paid });
    const newSv = () => b64u(crypto.getRandomValues(new Uint8Array(9)));
    const other = (u) => !!(u.sv && String(b.s || '') !== u.sv);
    const check = (n, p) => {
      if (!/^[\p{L}\p{N}_.-]{3,20}$/u.test(String(n || '').trim())) return 'bad_username';
      return String(p || '').length < 6 ? 'short_pass' : null;
    };
    const make = async (n, p, days) => {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const u = { name: String(n).trim(), salt: b64u(salt), hash: await this.hash(String(p), salt), exp: days > 0 ? now + days * DAY : 0, created: now };
      await st.put(key(n), u);
      return u;
    };
    const getU = async () => {
      const u = await st.get(key(b.u));
      if (!u) return { e: { err: 'relogin' } };
      return other(u) ? { e: { err: 'relogin', why: 'other' } } : { u };
    };
    const cl = (x, n) => String(x || '').replace(/[ -<>]/g, '').trim().slice(0, n);

    switch (b.op) {
      case 'cfg': return { cfg: (await st.get('cfg')) || {} };
      case 'setCfg': {
        const su = cl(b.site, 200);
        const c = {
          brand: cl(b.brand, 30), brandEn: cl(b.brandEn, 30), brandAr: cl(b.brandAr, 30),
          power: cl(b.power, 80), powerEn: cl(b.powerEn, 80), powerAr: cl(b.powerAr, 80),
          contact: cl(b.contact, 300),
          site: /^https?:\/\/[^\s"']{3,}$/i.test(su) ? su : ''
        };
        await st.put('cfg', c);
        return { ok: 1, cfg: c };
      }
      case 'arl': return { lock: over('adm:' + String(b.ip || 'x'), 15, 900e3) };
      case 'arh': hit('adm:' + String(b.ip || 'x'), 900e3); return { ok: 1 };

      case 'register': {
        if (b.ip && over('reg:' + b.ip, 10, 3600e3)) return { err: 'rate' };
        const e = check(b.u, b.p); if (e) return { err: e };
        if (await st.get('b:' + String(b.u).trim().toLowerCase())) return { err: 'banned' };
        if (await st.get(key(b.u))) return { err: 'taken' };
        const u = await make(b.u, b.p, 0);
        if (b.ip) hit('reg:' + b.ip, 3600e3);
        u.sv = newSv();
        await st.put(key(b.u), u);
        return { ok: 1, user: pub(u), sv: u.sv };
      }
      case 'login': {
        const ln = String(b.u || '').trim().toLowerCase();
        if ((b.ip && over('lg:' + b.ip, 30, 600e3)) || over('lu:' + ln, 10, 600e3)) return { err: 'rate' };
        const bad = () => { if (b.ip) hit('lg:' + b.ip, 600e3); hit('lu:' + ln, 600e3); return { err: 'bad_login' }; };
        const u = await st.get(key(b.u));
        if (!u || (await this.hash(String(b.p || ''), unb64u(u.salt))) !== u.hash) return bad();
        u.sv = newSv();
        await st.put(key(b.u), u);
        return { ok: 1, user: pub(u), sv: u.sv };
      }
      case 'me': { const g = await getU(); return g.e || { ok: 1, user: pub(g.u) }; }

      case 'redeem': {
        const code = String(b.code || '').trim().toUpperCase();
        const g = await getU(); if (g.e) return g.e;
        const u = g.u, c = await st.get('k:' + code);
        if (!c) return { err: 'bad_code' };
        if (c.used) return { err: 'used_code' };
        u.exp = Math.max(u.exp, now) + c.days * DAY; u.paid = 1;
        c.used = { by: u.name, at: now };
        await st.put(key(b.u), u);
        await st.put('k:' + code, c);
        return { ok: 1, user: pub(u) };
      }

      case 'order': {
        const g = await getU(); if (g.e) return g.e;
        const u = g.u;
        const months = parseInt(b.months) || 0, days = parseInt(b.days) || 0;
        if (months < 1 || days < 1) return { err: 'bad_plan' };
        const me = u.name.toLowerCase();
        // one open pending order per user per plan; drop stale ones
        for (const o of (await st.list({ prefix: 'o:' })).values()) {
          if (o.st !== 'pending' || now - o.created >= ORD_MS) continue;
          if (String(o.u).toLowerCase() === me && o.months === months) return { ok: 1, order: o };
        }
        const o = { id: b64u(crypto.getRandomValues(new Uint8Array(6))), u: u.name, months, days, amount: 0, created: now, st: 'pending' };
        await st.put('o:' + o.id, o);
        return { ok: 1, order: o };
      }
      case 'orderGet':
      case 'orderPay': {
        const g = await getU(); if (g.e) return g.e;
        const u = g.u, o = await st.get('o:' + String(b.id || ''));
        if (!o || String(o.u).toLowerCase() !== u.name.toLowerCase()) return { err: 'nf' };
        if (b.op === 'orderGet') return { ok: 1, order: o, user: pub(u) };
        if (o.st === 'paid') return { err: 'done' };
        const tx = String(b.tx || '');
        if (!tx) return { err: 'used_tx' };
        o.st = 'paid'; o.tx = tx; o.paidAt = now;
        u.exp = Math.max(u.exp, now) + o.days * DAY; u.paid = 1;
        await st.put(key(u.name), u);
        await st.put('o:' + o.id, o);
        return { ok: 1, user: pub(u) };
      }
      case 'orders': return { orders: [...(await st.list({ prefix: 'o:' })).values()].sort((x, y) => y.created - x.created).slice(0, 300) };
      case 'orderOk': {
        const o = await st.get('o:' + String(b.id || ''));
        if (!o) return { err: 'nf' };
        if (o.st === 'paid') return { err: 'done' };
        const u = await st.get(key(o.u));
        if (!u) return { err: 'nf' };
        o.st = 'paid'; o.tx = 'manual'; o.paidAt = now;
        u.exp = Math.max(u.exp, now) + o.days * DAY; u.paid = 1;
        await st.put(key(o.u), u);
        await st.put('o:' + o.id, o);
        return { ok: 1 };
      }
      case 'delOrder': await st.delete('o:' + String(b.id || '')); return { ok: 1 };

      case 'gen': {
        const days = Math.min(3650, Math.max(1, parseInt(b.days) || 30));
        const count = Math.min(100, Math.max(1, parseInt(b.count) || 1));
        const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = [];
        for (let i = 0; i < count; i++) {
          const r = crypto.getRandomValues(new Uint8Array(12)); // 60 bits of entropy
          let s = '';
          for (let j = 0; j < 12; j++) { s += A[r[j] % A.length]; if (j % 4 === 3 && j < 11) s += '-'; }
          const code = 'ESM-' + s;
          await st.put('k:' + code, { code, days, created: now, used: null });
          out.push(code);
        }
        return { ok: 1, codes: out, days };
      }
      case 'codes': return { codes: [...(await st.list({ prefix: 'k:' })).values()].sort((x, y) => y.created - x.created) };
      case 'users': return { users: [...(await st.list({ prefix: 'a:' })).values()].map(adm).sort((x, y) => y.created - x.created) };
      case 'addDays': {
        const u = await st.get(key(b.u)); if (!u) return { err: 'nf' };
        const d = Number(b.days) || 0;
        u.exp = Math.max(0, (d > 0 ? Math.max(u.exp, now) : u.exp) + d * DAY);
        if (d > 0) u.paid = 1;
        await st.put(key(b.u), u);
        return { ok: 1, user: adm(u) };
      }
      case 'revoke': {
        const u = await st.get(key(b.u)); if (!u) return { err: 'nf' };
        u.exp = 0; u.tr = 1; await st.put(key(b.u), u);
        return { ok: 1 };
      }
      case 'delUser': {
        const nm = String(b.u || '').trim().toLowerCase();
        if (!nm) return { err: 'nf' };
        await st.delete(key(nm));
        await st.put('b:' + nm, { at: now });
        return { ok: 1, banned: 1 };
      }
      case 'suspend': {
        const u = await st.get(key(b.u)); if (!u) return { err: 'nf' };
        // keep the original suspension start — never reset it (would hide elapsed days)
        if (!u.susp) { u.susp = { from: now }; await st.put(key(b.u), u); }
        return { ok: 1, user: adm(u) };
      }
      case 'resume': {
        const u = await st.get(key(b.u)); if (!u) return { err: 'nf' };
        if (!u.susp || !u.susp.from) return { ok: 1, user: adm(u), deducted: 0 };
        // elapsed days since suspension start are deducted from the remaining days on resume
        const elapsed = now - u.susp.from;
        const deducted = Math.floor(elapsed / 864e5);
        let applied = 0;
        // unlimited licenses (> 20,000 days left) are not deducted
        if (deducted > 0 && u.exp > 0 && (u.exp - now) / 864e5 <= 20000) {
          u.exp = Math.max(0, u.exp - deducted * 864e5);
          applied = deducted;
        }
        delete u.susp; await st.put(key(b.u), u);
        return { ok: 1, user: adm(u), deducted: applied };
      }
      case 'createUser': {
        const e = check(b.u, b.p); if (e) return { err: e };
        if (await st.get('b:' + String(b.u).trim().toLowerCase())) return { err: 'banned' };
        if (await st.get(key(b.u))) return { err: 'taken' };
        const days = Math.max(0, parseInt(b.days) || 0), u = await make(b.u, b.p, days);
        if (days > 0) { u.paid = 1; await st.put(key(b.u), u); }
        return { ok: 1, user: adm(u) };
      }
      case 'resetPass': {
        const u = await st.get(key(b.u)); if (!u) return { err: 'nf' };
        if (String(b.p || '').length < 6) return { err: 'short_pass' };
        const salt = crypto.getRandomValues(new Uint8Array(16));
        u.salt = b64u(salt); u.hash = await this.hash(String(b.p), salt);
        await st.put(key(b.u), u);
        return { ok: 1 };
      }
      case 'delCode': await st.delete('k:' + String(b.code || '').trim().toUpperCase()); return { ok: 1 };
    }
    return { err: 'bad_op' };
  }
}
