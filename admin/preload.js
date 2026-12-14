const { contextBridge, ipcRenderer: r } = require('electron');
contextBridge.exposeInMainWorld('api', {
  request: (p, opts) => r.invoke('admin:request', { path: p, ...opts }),
  open: (u) => r.invoke('admin:open', u)
});
