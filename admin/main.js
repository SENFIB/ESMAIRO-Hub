// ESMIRO Hub — Admin Panel (Windows Electron)
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
if (!app.requestSingleInstanceLock()) app.quit();
let win;
function create() {
  win = new BrowserWindow({
    width: 1100, height: 720, minWidth: 880, minHeight: 600,
    backgroundColor: '#0e1014', title: 'ESMIRO Hub Admin',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
}
const WORKER = 'https://esmairo-hub-license.pocof5-2302.workers.dev';
ipcMain.handle('admin:validate', async (_, key) => {
  try {
    const url = key ? WORKER + '/check?key=' + encodeURIComponent(String(key)) : WORKER + '/';
    const r = await fetch(url, { headers: { 'User-Agent': 'ESMIRO Hub Admin' } });
    const j = await r.json().catch(() => ({ ok: false, error: 'bad response' }));
    return j;
  } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
});
ipcMain.handle('admin:open', (_, u) => shell.openExternal(u).then(() => ({ ok: true }), e => ({ ok: false, error: String(e) })));
app.whenReady().then(create);
app.on('window-all-closed', () => app.quit());
