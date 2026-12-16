// Local development & live preview server for ESMAIRO Hub Admin Panel.
// Serves static files from admin/ and executes the real license-worker/worker.js
// backed by a local file-persisted Cloudflare-KV-compatible adapter.
//
// Usage:
//   ADMIN_KEY="your-local-secret-min-16-chars" node tools/admin-dev-server.mjs
// Optional env vars:
//   PORT=8787  HOST=0.0.0.0  KV_FILE=.cache/admin-dev-kv.json

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import worker from '../license-worker/worker.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ADMIN_DIR = path.join(ROOT, 'admin');
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const KV_FILE = path.resolve(ROOT, process.env.KV_FILE || '.cache/admin-dev-kv.json');

let adminKey = (process.env.ADMIN_KEY || '').trim();
let generated = false;
if (!adminKey) {
  adminKey = 'dev-' + crypto.randomBytes(18).toString('base64url');
  generated = true;
}

class LocalKV {
  constructor(filePath) {
    this.filePath = filePath;
    this.store = new Map();
    this._load();
  }

  _load() {
    try {
      const raw = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
      const now = Date.now();
      for (const [k, entry] of Object.entries(raw)) {
        if (!entry.expiresAt || entry.expiresAt > now) {
          this.store.set(k, entry);
        }
      }
    } catch {
      // fresh store
    }
  }

  _persist() {
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      const obj = Object.fromEntries(this.store.entries());
      fs.writeFileSync(this.filePath, JSON.stringify(obj, null, 2), 'utf8');
    } catch (err) {
      console.error('KV persist error:', err.message);
    }
  }

  _prune(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt && entry.expiresAt <= Date.now()) {
      this.store.delete(key);
      return null;
    }
    return entry;
  }

  async get(key, type = 'text') {
    const entry = this._prune(key);
    if (!entry) return null;
    if (type === 'json') {
      try {
        return JSON.parse(entry.value);
      } catch {
        return null;
      }
    }
    return entry.value;
  }

  async put(key, value, opts = {}) {
    const expiresAt = opts && opts.expirationTtl ? Date.now() + Number(opts.expirationTtl) * 1000 : null;
    this.store.set(key, { value: String(value), expiresAt });
    this._persist();
  }

  async delete(key) {
    this.store.delete(key);
    this._persist();
  }

  async list({ prefix = '', limit = 1000, cursor } = {}) {
    const now = Date.now();
    const matched = [];
    for (const [k, entry] of this.store.entries()) {
      if (entry.expiresAt && entry.expiresAt <= now) {
        this.store.delete(k);
        continue;
      }
      if (!prefix || k.startsWith(prefix)) matched.push(k);
    }
    matched.sort();
    const start = cursor ? Math.max(0, Number(cursor) || 0) : 0;
    const slice = matched.slice(start, start + limit);
    const nextCursor = start + slice.length;
    const done = nextCursor >= matched.length;
    return {
      keys: slice.map(name => ({ name })),
      list_complete: done,
      cursor: done ? undefined : String(nextCursor),
    };
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const kv = new LocalKV(KV_FILE);
const env = {
  LICENSES: kv,
  ADMIN_KEY: adminKey,
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || 'https://senfib.github.io',
};

const API_PREFIXES = ['/admin', '/check', '/verify', '/health', '/meta', '/order'];

function isApiPath(pathname) {
  return API_PREFIXES.some(p => pathname === p || pathname.startsWith(p + '/'));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = req.url || '/';
    const proto = req.headers['x-forwarded-proto'] || 'http';
    const host = req.headers.host || `127.0.0.1:${PORT}`;
    const fullUrl = new URL(reqUrl, `${proto}://${host}`);
    const pathname = fullUrl.pathname;

    if (isApiPath(pathname) || (pathname === '/' && req.headers.accept && req.headers.accept.includes('application/json') && !req.headers.accept.includes('text/html'))) {
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (v === undefined) continue;
        headers.set(k, Array.isArray(v) ? v.join(', ') : v);
      }
      if (!headers.has('cf-connecting-ip') && req.socket.remoteAddress) {
        headers.set('cf-connecting-ip', req.socket.remoteAddress);
      }
      const method = (req.method || 'GET').toUpperCase();
      const bodyBuf = method === 'GET' || method === 'HEAD' || method === 'OPTIONS' ? undefined : await readBody(req);
      const workerReq = new Request(fullUrl.toString(), {
        method,
        headers,
        body: bodyBuf && bodyBuf.length ? bodyBuf : undefined,
      });
      const workerRes = await worker.fetch(workerReq, env);
      res.statusCode = workerRes.status;
      workerRes.headers.forEach((v, k) => res.setHeader(k, v));
      const buf = Buffer.from(await workerRes.arrayBuffer());
      res.end(buf);
      return;
    }

    // Serve static files from admin/
    let relPath = decodeURIComponent(pathname);
    if (relPath === '/' || relPath === '') relPath = '/index.html';
    const targetPath = path.resolve(ADMIN_DIR, '.' + relPath);
    if (!targetPath.startsWith(ADMIN_DIR + path.sep) && targetPath !== ADMIN_DIR) {
      res.statusCode = 403;
      res.end('Forbidden');
      return;
    }
    if (!fs.existsSync(targetPath) || fs.statSync(targetPath).isDirectory()) {
      res.statusCode = 404;
      res.end('Not found');
      return;
    }

    const ext = path.extname(targetPath).toLowerCase();
    res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');

    if (ext === '.html') {
      // Override API base meta to relative same-origin so the preview server proxies to the real Worker handler
      let html = fs.readFileSync(targetPath, 'utf8');
      html = html.replace(
        /<meta\s+name="esmairo-api-base"\s+content="[^"]*">/,
        '<meta name="esmairo-api-base" content="">'
      );
      res.end(html);
      return;
    }

    fs.createReadStream(targetPath).pipe(res);
  } catch (err) {
    console.error('Dev server error:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: false, error: 'Internal server error.' }));
  }
});

server.listen(PORT, HOST, () => {
  console.log(`ESMAIRO Hub Admin dev server listening on http://${HOST}:${PORT}`);
  console.log(`KV persistence file: ${KV_FILE}`);
  if (generated) {
    console.log(`Generated ephemeral ADMIN_KEY (set ADMIN_KEY env var to override): ${adminKey}`);
  } else {
    console.log('Using ADMIN_KEY from environment.');
  }
});
