const { contextBridge, ipcRenderer } = require('electron');

window.addEventListener('DOMContentLoaded', () => {
  document.documentElement.classList.add('electron-app', `platform-${process.platform}`);
  document.body?.classList.add('desktop-app', 'is-native-app');
  document.getElementById('siteFooter')?.remove();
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
  },
  getAppVersion() {
    return ipcRenderer.invoke('stevsmedia:get-app-version');
  },
  checkForUpdates() {
    return ipcRenderer.invoke('stevsmedia:check-for-updates');
  },
  downloadAndOpenUpdate(payload) {
    return ipcRenderer.invoke('stevsmedia:download-and-open-update', payload);
  },
  onUpdateProgress(callback) {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, progress) => callback(progress);
    ipcRenderer.on('stevsmedia:update-progress', handler);
    return () => ipcRenderer.removeListener('stevsmedia:update-progress', handler);
  },
  onMenuCheckUpdates(callback) {
    if (typeof callback !== 'function') return () => {};
    const handler = () => callback();
    ipcRenderer.on('stevsmedia:menu-check-updates', handler);
    return () => ipcRenderer.removeListener('stevsmedia:menu-check-updates', handler);
  },
  openExternal(url) {
    return ipcRenderer.invoke('stevsmedia:open-external', url);
  },
  readAuthStore() {
    return ipcRenderer.invoke('stevsmedia:auth-store-read');
  },
  writeAuthStore(data) {
    return ipcRenderer.invoke('stevsmedia:auth-store-write', data);
  },
  shieldWipeAuth() {
    return ipcRenderer.invoke('stevsmedia:shield-wipe-auth');
  },
  startGoogleOAuth(options) {
    return ipcRenderer.invoke('stevsmedia:google-oauth', options);
  },
  startSupabaseOAuth(options) {
    return ipcRenderer.invoke('stevsmedia:supabase-oauth', options);
  },
  onEcoConnect(callback) {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('stevsmedia:eco-connect', handler);
    return () => ipcRenderer.removeListener('stevsmedia:eco-connect', handler);
  }
});
