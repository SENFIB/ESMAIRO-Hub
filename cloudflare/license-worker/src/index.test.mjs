import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.js';

class FakeD1 {
  licenses = new Map();
  byHash = new Map();
  activations = new Map();
  paymentOrders = new Map();
  checkoutLimits = new Map();

  prepare(sql) {
    const db = this;
    return {
      bind(...values) {
        return {
          async first() {
            if (sql.includes('WHERE key_hash = ?')) return db.byHash.get(values[0]) || null;
            if (sql.includes('FROM payment_orders WHERE id = ?')) return db.paymentOrders.get(values[0]) || null;
            if (sql.includes('SELECT revoked_at')) {
              const license = db.licenses.get(values[0]);
              return license ? { revoked_at: license.revoked_at, status: license.status || 'active' } : null;
            }
            if (sql.includes('FROM licenses WHERE id = ?')) {
              const license = db.licenses.get(values[0]);
              return license ? { ...license } : null;
            }
            return null;
          },
          async all() {
            if (sql.includes('FROM licenses l')) return { results: [...db.licenses.values()].map(({ key_hash, ...row }) => row) };
            if (sql.includes('FROM activations WHERE license_id')) {
              return { results: [...db.activations.values()].filter(row => row.license_id === values[0]).map(row => ({ deviceId: row.device_id, firstSeen: row.first_seen, lastSeen: row.last_seen })) };
            }
            return { results: [] };
          },
          async run() {
            if (sql.includes('INSERT INTO licenses')) {
              let row;
              if (values.length === 3) {
                const [id, key_hash, created_at] = values;
                row = { id, key_hash, customer: '', plan: 'premium', created_at, expires_at: null, max_devices: 1, revoked_at: null, status: 'pending' };
              } else {
                const [id, key_hash, customer, plan, created_at, expires_at, max_devices] = values;
                row = { id, key_hash, customer, plan, created_at, expires_at, max_devices, revoked_at: null, status: 'active' };
              }
              db.licenses.set(row.id, row); db.byHash.set(row.key_hash, row);
              return { meta: { changes: 1 } };
            }
            if (sql.includes('INSERT INTO payment_orders')) {
              const [id, license_id, device_id, months, price_usdt, access_token_hash, status, created_at] = values;
              db.paymentOrders.set(id, { id, license_id, device_id, months, price_usdt, access_token_hash, status, created_at });
              return { meta: { changes: 1 } };
            }
            if (sql.includes('UPDATE payment_orders SET status = \'waiting\'')) {
              const [payment_url, provider_invoice_id, id] = values, row = db.paymentOrders.get(id);
              if (!row) return { meta: { changes: 0 } };
              Object.assign(row, { status: 'waiting', payment_url, provider_invoice_id });
              return { meta: { changes: 1 } };
            }
            if (sql.includes('UPDATE payment_orders SET status = \'failed\'')) {
              const row = db.paymentOrders.get(values[0]); if (row) row.status = 'failed';
              return { meta: { changes: row ? 1 : 0 } };
            }
            if (sql.includes('UPDATE payment_orders SET status = \'paid\'')) {
              const [paid_at, provider_payment_id, id] = values, row = db.paymentOrders.get(id);
              if (!row || row.status === 'paid') return { meta: { changes: 0 } };
              Object.assign(row, { status: 'paid', paid_at, provider_payment_id });
              return { meta: { changes: 1 } };
            }
            if (sql.includes("UPDATE licenses SET status = 'active'")) {
              const [created_at, expires_at, id] = values, row = db.licenses.get(id);
              if (!row || row.status !== 'pending') return { meta: { changes: 0 } };
              Object.assign(row, { status: 'active', created_at, expires_at });
              return { meta: { changes: 1 } };
            }
            if (sql.includes("UPDATE licenses SET status = 'pending'")) {
              const [revoked_at, id] = values, row = db.licenses.get(id);
              if (row) Object.assign(row, { revoked_at, status: 'pending' });
              return { meta: { changes: row ? 1 : 0 } };
            }
            if (sql.includes('INSERT INTO checkout_limits')) {
              const [ip_hash, last_created_at, cutoff] = values, previous = db.checkoutLimits.get(ip_hash);
              if (previous && previous > cutoff) return { meta: { changes: 0 } };
              db.checkoutLimits.set(ip_hash, last_created_at);
              return { meta: { changes: 1 } };
            }
            if (sql.includes('INSERT INTO activations')) {
              const [licenseId, deviceId, firstSeen, lastSeen, checkedId, existingId, existingDevice, countId, maxDevices] = values;
              const license = db.licenses.get(checkedId), key = `${licenseId}:${deviceId}`;
              const known = db.activations.has(key);
              const count = [...db.activations.values()].filter(row => row.license_id === countId).length;
              if (!license || license.revoked_at || license.status === 'pending' || (!known && count >= maxDevices)) return { meta: { changes: 0 } };
              const old = db.activations.get(key);
              db.activations.set(key, { license_id: licenseId, device_id: deviceId, first_seen: old?.first_seen || firstSeen, last_seen: lastSeen });
              return { meta: { changes: 1 } };
            }
            if (sql.includes('UPDATE licenses SET revoked_at')) {
              const [revokedAt, id] = values, row = db.licenses.get(id);
              if (!row || row.revoked_at) return { meta: { changes: 0 } };
              row.revoked_at = revokedAt;
              return { meta: { changes: 1 } };
            }
            if (sql.includes('DELETE FROM activations')) {
              const [licenseId, deviceId] = values;
              return { meta: { changes: db.activations.delete(`${licenseId}:${deviceId}`) ? 1 : 0 } };
            }
            return { meta: { changes: 0 } };
          }
        };
      }
    };
  }
}

const env = { DB: new FakeD1(), ADMIN_TOKEN: 'test-admin-secret-which-never-ships-in-the-app' };
const base = 'https://licenses.example.workers.dev';
const adminHeaders = { authorization: `Bearer ${env.ADMIN_TOKEN}`, 'content-type': 'application/json' };
async function call(path, { method = 'GET', headers = {}, body } = {}, targetEnv = env) {
  return worker.fetch(new Request(base + path, { method, headers, body: body == null ? undefined : JSON.stringify(body) }), targetEnv);
}

test('health endpoint is public', async () => {
  const response = await call('/health');
  assert.equal(response.status, 200);
  assert.equal((await response.json()).ok, true);
});

test('localized plans expose Toman only to Persian and USDT to other locales', async () => {
  const fa = await (await call('/v1/plans?language=fa')).json();
  const en = await (await call('/v1/plans?language=en')).json();
  const ar = await (await call('/v1/plans?language=ar')).json();
  assert.equal(fa.currency, 'TOMAN');
  assert.equal(fa.plans[0].price, 300000);
  assert.equal(en.currency, 'USDT');
  assert.equal(en.plans[0].price, 3);
  assert.equal(ar.currency, 'USDT');
  assert.equal(ar.plans[1].price, 8);
});

test('manual admin page is browser-based and never embeds the admin token or recipient', async () => {
  const response = await call('/admin');
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /type="password"/);
  assert.match(html, /صدور کد/);
  assert.match(html, /لغو لایسنس/);
  assert.equal(html.includes(env.ADMIN_TOKEN), false);
  assert.equal(html.includes('MAIL_TO'), false);
});

test('checkout stays unavailable until provider secrets are configured', async () => {
  const response = await call('/v1/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: { plan: 'month' } });
  assert.equal(response.status, 503);
});

test('USDT checkout creates a private pending order and exposes no code before payment', async () => {
  const paymentEnv = { DB: new FakeD1(), NOWPAYMENTS_API_KEY: 'test-api', NOWPAYMENTS_IPN_SECRET: 'test-ipn', LICENSE_SIGNING_SECRET: 'test-license-signing-secret-long-enough' };
  const oldFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.equal(String(url), 'https://api.nowpayments.io/v1/invoice');
    assert.equal(options.headers['x-api-key'], 'test-api');
    return new Response(JSON.stringify({ id: 'invoice-test', invoice_url: 'https://nowpayments.io/payment/test' }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  try {
    const createdResponse = await call('/v1/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: { plan: 'month', deviceId: 'device-test-1234', appId: 'com.esmairo.hub', language: 'en' } }, paymentEnv);
    assert.equal(createdResponse.status, 200);
    const created = await createdResponse.json();
    assert.equal(created.amountUsdt, 3);
    assert.match(created.checkoutUrl, /^https:\/\/nowpayments\.io\//);
    assert.equal(paymentEnv.DB.licenses.get(created.orderId).status, 'pending');
    const status = await call('/v1/checkout/status', { method: 'POST', headers: { 'content-type': 'application/json' }, body: { orderId: created.orderId, accessToken: created.accessToken } }, paymentEnv);
    const pending = await status.json();
    assert.equal(pending.paid, false);
    assert.equal(Object.hasOwn(pending, 'license'), false);
    const event = { order_id: created.orderId, payment_id: 'provider-payment-test', payment_status: 'finished' };
    const signingKey = await crypto.subtle.importKey('raw', new TextEncoder().encode('test-ipn'), { name: 'HMAC', hash: 'SHA-512' }, false, ['sign']);
    const signatureBytes = new Uint8Array(await crypto.subtle.sign('HMAC', signingKey, new TextEncoder().encode(JSON.stringify(event))));
    const signature = Array.from(signatureBytes, byte => byte.toString(16).padStart(2, '0')).join('');
    const webhook = await worker.fetch(new Request(base + '/v1/payments/nowpayments/ipn', { method: 'POST', headers: { 'content-type': 'application/json', 'x-nowpayments-sig': signature }, body: JSON.stringify(event) }), paymentEnv);
    assert.equal(webhook.status, 200);
    const paidResponse = await call('/v1/checkout/status', { method: 'POST', headers: { 'content-type': 'application/json' }, body: { orderId: created.orderId, accessToken: created.accessToken } }, paymentEnv);
    const paid = await paidResponse.json();
    assert.equal(paid.paid, true);
    assert.match(paid.license, /^ESM-[A-Za-z0-9_-]{40,60}$/);
    assert.equal(paymentEnv.DB.licenses.get(created.orderId).status, 'active');
    const activated = await call('/v1/activate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: { license: paid.license, deviceId: 'device-test-1234', appId: 'com.esmairo.hub' } }, paymentEnv);
    assert.equal(activated.status, 200);
    assert.equal((await activated.json()).expiresAt, paid.expiresAt);
  } finally { globalThis.fetch = oldFetch; }
});

test('purchase and feedback endpoints do not claim delivery without a private mail relay', async () => {
  const purchase = await call('/v1/purchase-request', { method: 'POST', headers: { 'content-type': 'application/json' }, body: { email: 'buyer@example.com', plan: 'month', language: 'fa' } });
  const feedback = await call('/v1/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: { email: 'buyer@example.com', message: 'A useful suggestion', language: 'en' } });
  assert.equal(purchase.status, 503);
  assert.equal(feedback.status, 503);
});

test('admin API requires its bearer token', async () => {
  const response = await call('/admin/licenses', { method: 'POST', headers: { 'content-type': 'application/json' }, body: {} });
  assert.equal(response.status, 401);
});

test('issued codes activate within device cap and can be revoked', async () => {
  const created = await call('/admin/licenses', { method: 'POST', headers: adminHeaders, body: { customer: 'test buyer', maxDevices: 1 } });
  assert.equal(created.status, 201);
  const license = await created.json();
  assert.match(license.license, /^ESM-[A-Za-z0-9_-]{40,60}$/);
  assert.ok(Date.parse(license.expiresAt) > Date.now());
  assert.equal(env.DB.licenses.get(license.id).key_hash === license.license, false);

  const activationBody = { license: license.license, deviceId: 'device-12345678', appId: 'com.esmairo.hub' };
  let response = await call('/v1/activate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: activationBody });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).plan, 'premium');
  response = await call('/v1/activate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: { ...activationBody, deviceId: 'device-87654321' } });
  assert.equal(response.status, 403);
  response = await call('/v1/activate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: activationBody });
  assert.equal(response.status, 200);

  const revoked = await call(`/admin/licenses/${license.id}/revoke`, { method: 'POST', headers: adminHeaders });
  assert.equal(revoked.status, 200);
  response = await call('/v1/activate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: activationBody });
  assert.equal(response.status, 401);
});
