const { contextBridge, ipcRenderer } = require('electron');

window.addEventListener('DOMContentLoaded', () => {
  document.documentElement.classList.add('electron-app');
}, { once: true });

contextBridge.exposeInMainWorld('stevsmediaDesktop', {
  platform: process.platform,
  setFullscreen(enabled) {
    return ipcRenderer.invoke('stevsmedia:set-fullscreen', Boolean(enabled));
  },
  toggleFullscreen() {
    return ipcRenderer.invoke('stevsmedia:toggle-fullscreen');
  },
  onFullscreenChange(callback) {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, state) => callback(Boolean(state));
    ipcRenderer.on('stevsmedia:fullscreen-changed', handler);
    return () => ipcRenderer.removeListener('stevsmedia:fullscreen-changed', handler);
  },
  onMediaKey(callback) {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, action) => callback(action);
    ipcRenderer.on('stevsmedia:media-key', handler);
    return () => ipcRenderer.removeListener('stevsmedia:media-key', handler);
  },
  updateMenuBarState(state) {
    ipcRenderer.send('stevsmedia:menubar-state-update', state);
  },
  onMenuBarCommand(callback) {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, cmd) => callback(cmd);
    ipcRenderer.on('stevsmedia:menubar-command-to-main', handler);
    return () => ipcRenderer.removeListener('stevsmedia:menubar-command-to-main', handler);
  }
});
