'use strict';

const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('node:path');

const ADMIN_URL = 'https://esmairo-hub-license.pocof5-2302.workers.dev/admin';
const ADMIN_ORIGIN = new URL(ADMIN_URL).origin;
let windowRef;
let showingOfflineFallback = false;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!windowRef || windowRef.isDestroyed()) return;
    if (windowRef.isMinimized()) windowRef.restore();
    windowRef.show();
    windowRef.focus();
  });

  app.whenReady().then(createWindow);
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}

function offlinePage() {
  const retryUrl = JSON.stringify(ADMIN_URL);
  return `<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>اتصال برقرار نشد</title>
    <style>
      *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b14;color:#f1ece0;font-family:Tahoma,Arial,sans-serif}
      main{width:min(440px,calc(100% - 32px));padding:34px;text-align:center;border:1px solid #ffffff17;border-radius:20px;background:#16161d;box-shadow:0 18px 60px #0008}
      .mark{margin:0 auto 18px;width:54px;height:54px;border-radius:16px;background:linear-gradient(135deg,#f6dc7a,#b8902a);display:grid;place-items:center;color:#14110a;font-size:24px;font-weight:bold}
      h1{font-size:22px;margin:0 0 10px}p{color:#9a9486;line-height:1.8;margin:0 0 22px}
      button{border:0;border-radius:12px;padding:12px 24px;font:700 15px Tahoma,Arial,sans-serif;color:#14110a;background:linear-gradient(120deg,#f6dc7a,#b8902a);cursor:pointer}
      button:hover{filter:brightness(1.08)}
    </style><main><div class="mark">E</div><h1>اتصال برقرار نشد</h1><p>اینترنت در دسترس نیست یا صفحهٔ مدیریت بارگذاری نشد. اتصال را بررسی کنید و دوباره تلاش کنید.</p>
    <button id="retry">تلاش دوباره</button></main><script>document.getElementById('retry').addEventListener('click',()=>location.href=${retryUrl});</script></html>`;
}

function createWindow() {
  Menu.setApplicationMenu(null);
  windowRef = new BrowserWindow({
    title: 'ESMAIRO Hub Admin',
    width: 1280,
    height: 820,
    minWidth: 420,
    minHeight: 560,
    backgroundColor: '#0b0b14',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'admin-icon.ico'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  windowRef.setMenuBarVisibility(false);

  windowRef.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: 'deny' };
  });
  windowRef.webContents.on('page-title-updated', event => {
    event.preventDefault();
    windowRef.setTitle('ESMAIRO Hub Admin');
  });
  windowRef.webContents.on('will-navigate', (event, url) => {
    if (showingOfflineFallback && url.startsWith('data:text/html')) return;
    let parsed;
    try { parsed = new URL(url); } catch { event.preventDefault(); return; }
    if (parsed.origin === ADMIN_ORIGIN) return;
    event.preventDefault();
    openExternal(url);
  });
  windowRef.webContents.on('did-fail-load', (_event, code, _description, _url, isMainFrame) => {
    if (!isMainFrame || code === -3 || !windowRef || windowRef.isDestroyed()) return;
    showingOfflineFallback = true;
    windowRef.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(offlinePage())}`);
  });
  windowRef.loadURL(ADMIN_URL);
  windowRef.on('closed', () => { windowRef = null; });
}

function openExternal(url) {
  try {
    const parsed = new URL(url);
    if (['https:', 'http:', 'mailto:'].includes(parsed.protocol)) shell.openExternal(url);
  } catch { /* Ignore malformed or unsafe protocols. */ }
}
