const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  getInfo: () => ipcRenderer.invoke('get-info'),
  selectDir: () => ipcRenderer.invoke('select-dir'),
  checkDir: (dir) => ipcRenderer.invoke('check-dir', dir),
  checkRunningApp: (dir) => ipcRenderer.invoke('check-running-app', dir),
  install: (dir) => ipcRenderer.invoke('install', dir),
  getUninstallInfo: () => ipcRenderer.invoke('get-uninstall-info'),
  uninstall: () => ipcRenderer.invoke('uninstall'),
  windowMinimize: () => ipcRenderer.invoke('window-minimize'),
  windowClose: () => ipcRenderer.invoke('window-close'),
  openDir: (dir) => ipcRenderer.invoke('open-dir', dir),
})
