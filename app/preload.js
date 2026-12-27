const { contextBridge, ipcRenderer } = require('electron');
const v = ipcRenderer.sendSync('version');
contextBridge.exposeInMainWorld('kiosque', {
  version: v, quit: () => ipcRenderer.send('quit'), ready: () => ipcRenderer.send('pret'), apply: () => ipcRenderer.send('installer'),
  check: () => ipcRenderer.invoke('verifier'), download: () => ipcRenderer.send('page'), onUpdate: f => ipcRenderer.on('maj', () => f())
});
