// Safe auto-deploy script for Cloudflare Workers Builds & GitHub Actions.
// Reads LICENSES_KV_ID from environment variables so no private Cloudflare IDs
// are committed to Git and the dashboard LICENSES KV binding is never wiped.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const DRY_RUN = process.argv.includes('--dry-run');

const kvId = String(process.env.LICENSES_KV_ID || '').trim();
if (!/^[a-f0-9]{32}$/i.test(kvId)) {
  console.error(
    'ERROR: LICENSES_KV_ID env var is missing or invalid (expected 32-char hex KV namespace ID).\n' +
    'Copy the ID of your "esmairo-hub-licenses" KV namespace from:\n' +
    '  Cloudflare Dashboard -> Storage & Databases -> KV -> esmairo-hub-licenses\n' +
    'and set it as the LICENSES_KV_ID build variable (or GitHub Secret) so auto-deploy\n' +
    'keeps your LICENSES binding intact and never wipes existing licenses.'
  );
  process.exit(1);
}

const allowedOrigins = String(process.env.ALLOWED_ORIGINS || 'https://senfib.github.io').trim();
const workerName = String(process.env.WORKER_NAME || 'esmairo-hub-license').trim();
if (!/^[a-z0-9][a-z0-9-]{0,62}$/i.test(workerName)) {
  console.error('ERROR: WORKER_NAME contains invalid characters.');
  process.exit(1);
}

const toml = [
  `name = ${JSON.stringify(workerName)}`,
  'main = "worker.js"',
  'compatibility_date = "2024-09-23"',
  'keep_vars = true',
  '',
  '[vars]',
  `ALLOWED_ORIGINS = ${JSON.stringify(allowedOrigins)}`,
  '',
  '[[kv_namespaces]]',
  'binding = "LICENSES"',
  `id = ${JSON.stringify(kvId)}`,
  '',
].join('\n');

if (DRY_RUN) {
  process.stdout.write(toml);
  process.exit(0);
}

const cfgPath = path.join(DIR, '.wrangler.deploy.toml');
fs.writeFileSync(cfgPath, toml, 'utf8');
try {
  const npxBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const res = spawnSync(npxBin, ['--yes', 'wrangler', 'deploy', '--config', cfgPath, '--keep-vars'], {
    cwd: DIR,
    stdio: 'inherit',
  });
  process.exit(res.status === null ? 1 : res.status);
} finally {
  try { fs.unlinkSync(cfgPath); } catch {}
}
