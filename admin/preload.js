const { contextBridge, ipcRenderer: r } = require('electron');
contextBridge.exposeInMainWorld('api', {
  validate: (k) => r.invoke('admin:validate', k),
  open: (u) => r.invoke('admin:open', u)
});
