const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('stevsmediaMenuBar', {
  onState(callback) {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, state) => callback(state);
    ipcRenderer.on('stevsmedia:menubar-state', handler);
    return () => ipcRenderer.removeListener('stevsmedia:menubar-state', handler);
  },
  sendCommand(cmd) {
    ipcRenderer.send('stevsmedia:menubar-command', cmd);
  },
  focusApp() {
    ipcRenderer.send('stevsmedia:focus-main');
  }
});
