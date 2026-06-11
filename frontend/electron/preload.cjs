'use strict';

const { contextBridge, ipcRenderer } = require('electron');

// Synchronous check — available immediately in React before any async calls
const needsSetup = ipcRenderer.sendSync('check-setup');

contextBridge.exposeInMainWorld('electronApp', {
  isElectron: true,
  needsSetup,
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  onBackendReady: (cb) => ipcRenderer.on('backend-ready', cb),
});
