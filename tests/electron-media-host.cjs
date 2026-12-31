// Test-only host: a real Electron webview, with an isolated application bridge.
const { app, BrowserWindow } = require('electron');
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(() => {
  const w = new BrowserWindow({width:1280,height:800,webPreferences:{webviewTag:true,contextIsolation:true,nodeIntegration:false}});
  w.loadURL(process.env.ESMAIRO_TEST_URL);
});
