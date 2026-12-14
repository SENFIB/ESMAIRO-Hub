import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.js';

class FakeD1 {
  licenses = new Map();
  byHash = new Map();
  activations = new Map();

  prepare(sql) {
    const db = this;
    return {
      bind(...values) {
        return {
          async first() {
            if (sql.includes('WHERE key_hash = ?')) return db.byHash.get(values[0]) || null;
            if (sql.includes('SELECT revoked_at FROM licenses')) {
              const license = db.licenses.get(values[0]);
              return license ? { revoked_at: license.revoked_at } : null;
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
              const [id, key_hash, customer, plan, created_at, expires_at, max_devices] = values;
              const row = { id, key_hash, customer, plan, created_at, expires_at, max_devices, revoked_at: null };
              db.licenses.set(id, row); db.byHash.set(key_hash, row);
              return { meta: { changes: 1 } };
            }
            if (sql.includes('INSERT INTO activations')) {
              const [licenseId, deviceId, firstSeen, lastSeen, checkedId, existingId, existingDevice, countId, maxDevices] = values;
              const license = db.licenses.get(checkedId), key = `${licenseId}:${deviceId}`;
              const known = db.activations.has(key);
              const count = [...db.activations.values()].filter(row => row.license_id === countId).length;
              if (!license || license.revoked_at || (!known && count >= maxDevices)) return { meta: { changes: 0 } };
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
async function call(path, { method = 'GET', headers = {}, body } = {}) {
  return worker.fetch(new Request(base + path, { method, headers, body: body == null ? undefined : JSON.stringify(body) }), env);
}

test('health endpoint is public', async () => {
  const response = await call('/health');
  assert.equal(response.status, 200);
  assert.equal((await response.json()).ok, true);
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
