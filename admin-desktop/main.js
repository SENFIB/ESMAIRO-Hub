// ESMAIRO Hub — Thin Desktop Shell (Windows Electron)
// Hosts the single unified web admin panel (admin/) without duplicating UI code.
// Proxies API routes (/admin/*, /health, /check, /verify) same-origin over app://
// to the ESMAIRO Hub License Worker.

const { app, BrowserWindow, protocol, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const APP_SCHEME = 'app';
const APP_HOST = 'esmairo-hub';
const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;
const WORKER_BASE = 'https://esmairo-hub-license.pocof5-2302.workers.dev';
const API_PREFIXES = ['/admin', '/health', '/check', '/verify'];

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

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let mainWin = null;

function getAdminDir() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'admin')
    : path.join(__dirname, '..', 'admin');
}

function isApiPath(pathname) {
  return API_PREFIXES.some(p => pathname === p || pathname.startsWith(p + '/'));
}

async function handleAppRequest(request) {
  const url = new URL(request.url);
  if (isApiPath(url.pathname)) {
    const forwardHeaders = { 'user-agent': 'ESMAIRO Hub Admin Desktop' };
    for (const h of ['authorization', 'x-csrf-token', 'content-type', 'accept']) {
      const val = request.headers.get(h);
      if (val) forwardHeaders[h] = val;
    }
    const method = (request.method || 'GET').toUpperCase();
    let body = undefined;
    if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
      const buf = await request.arrayBuffer();
      if (buf && buf.byteLength > 0) body = buf;
    }
    try {
      const res = await fetch(WORKER_BASE + url.pathname + url.search, {
        method,
        headers: forwardHeaders,
        body,
      });
      const outHeaders = new Headers();
      for (const h of ['content-type', 'cache-control', 'retry-after', 'content-disposition']) {
        const val = res.headers.get(h);
        if (val) outHeaders.set(h, val);
      }
      if (res.status === 204 || res.status === 304) {
        return new Response(null, { status: res.status, headers: outHeaders });
      }
      const data = await res.arrayBuffer();
      return new Response(data, { status: res.status, headers: outHeaders });
    } catch {
      return new Response(
        JSON.stringify({ ok: false, error: 'Cannot reach the license server.', code: 'NETWORK_ERROR' }),
        { status: 502, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }
      );
    }
  }

  const adminDir = path.resolve(getAdminDir());
  let rel = '/';
  try {
    rel = decodeURIComponent(url.pathname);
  } catch {
    return new Response('Bad Request', { status: 400 });
  }
  if (rel === '/' || rel === '') rel = '/index.html';
  const filePath = path.resolve(adminDir, '.' + rel);
  if (!filePath.startsWith(adminDir + path.sep) && filePath !== adminDir) {
    return new Response('Forbidden', { status: 403 });
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    return new Response('Not Found', { status: 404 });
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';

  if (ext === '.html') {
    let html = fs.readFileSync(filePath, 'utf8');
    html = html.replace(
      /<meta\s+name="esmairo-api-base"\s+content="[^"]*">/,
      '<meta name="esmairo-api-base" content="">'
    );
    return new Response(html, {
      status: 200,
      headers: { 'content-type': contentType, 'cache-control': 'no-store' },
    });
  }

  const bytes = fs.readFileSync(filePath);
  return new Response(bytes, {
    status: 200,
    headers: { 'content-type': contentType, 'cache-control': 'no-store' },
  });
}

function createWindow() {
  mainWin = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 390,
    minHeight: 600,
    backgroundColor: '#111318',
    title: 'ESMAIRO Hub — Admin Panel',
    icon: path.join(getAdminDir(), 'assets', 'logo.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWin.loadURL(`${APP_ORIGIN}/index.html`);

  mainWin.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWin.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(`${APP_ORIGIN}/`)) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    }
  });
}

app.on('second-instance', () => {
  if (mainWin) {
    if (mainWin.isMinimized()) mainWin.restore();
    mainWin.focus();
  }
});

app.whenReady().then(() => {
  protocol.handle(APP_SCHEME, handleAppRequest);
  createWindow();
});

app.on('window-all-closed', () => {
  app.quit();
});
