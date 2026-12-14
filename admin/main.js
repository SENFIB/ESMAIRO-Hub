// اسمایرو پارتی — پنل مدیریت (Windows Electron)
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
if (!app.requestSingleInstanceLock()) app.quit();
let win;
function create() {
  win = new BrowserWindow({
    width: 1100, height: 800, minWidth: 880, minHeight: 600,
    backgroundColor: '#0e1014', title: 'اسمایرو پارتی — پنل مدیریت',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
}
const WORKER = 'https://esmairo-hub-license.pocof5-2302.workers.dev';

// Generic Worker proxy: the renderer (contextIsolation) calls this with a path and options.
ipcMain.handle('admin:request', async (_, { path: p, method = 'GET', body, adminSecret } = {}) => {
  try {
    const headers = { 'User-Agent': 'ESMAIRO Hub Admin Web', 'x-admin-key': adminSecret || '', 'cache-control': 'no-store' };
    if (body !== undefined && body !== null) headers['content-type'] = 'application/json';
    const r = await fetch(WORKER + p, {
      method,
      headers,
      body: body !== undefined && body !== null ? JSON.stringify(body) : undefined,
    });
    const j = await r.json().catch(() => ({ ok: false, error: 'bad response' }));
    return { status: r.status, json: j };
  } catch (e) {
    return { status: 0, json: { ok: false, error: String(e && e.message || e) } };
  }
});

ipcMain.handle('admin:open', (_, u) => shell.openExternal(u).then(() => ({ ok: true }), e => ({ ok: false, error: String(e) })));
app.whenReady().then(create);
app.on('window-all-closed', () => app.quit());
