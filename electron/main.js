const {
  app,
  BrowserWindow,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  nativeTheme,
  safeStorage,
  screen,
  session,
  shell,
  Tray
} = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const GITHUB_OWNER = 'stevsone';
const GITHUB_REPO = 'StevsMedia';
const GITHUB_RELEASES_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
const GITHUB_RELEASES_PAGE = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
const TRUSTED_SUPABASE_HOST = 'jscitftgeeghztswzbfg.supabase.co';
const TRUSTED_GITHUB_HOSTS = new Set([
  'github.com',
  'api.github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com'
]);
const APP_ROOT_DIR = path.resolve(__dirname, '..');
const APP_ROOT_FILE_URL = pathToFileURL(APP_ROOT_DIR).href.replace(/\/?$/, '/');

const ALLOWED_PERMISSIONS = new Set(['notifications', 'clipboard-sanitized-write']);

const DESKTOP_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: http://127.0.0.1:4380 https:",
  "media-src 'self' blob: data: http://127.0.0.1:4380 https:",
  "font-src 'self' data:",
  "connect-src 'self' http://127.0.0.1:4380 http://127.0.0.1:4389 https://jscitftgeeghztswzbfg.supabase.co wss://jscitftgeeghztswzbfg.supabase.co https://itunes.apple.com https://api.audius.co https://*.audius.co https://lrclib.net https://api.github.com https://raw.githubusercontent.com https://*.serveousercontent.com https://*.trycloudflare.com https://*.pinggy-free.link https://*.pinggy.net https://*.pinggy.link https://*.onrender.com https://*.koyeb.app https://*.fly.dev",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'"
].join('; ');

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

function isTrustedAppFrame(senderFrame) {
  try {
    const raw = String(senderFrame?.url || '');
    if (!raw.startsWith('file://')) return false;
    const normalized = new URL(raw).href;
    return normalized.startsWith(APP_ROOT_FILE_URL);
  } catch {
    return false;
  }
}

function assertIpcSender(event) {
  if (!isTrustedAppFrame(event?.senderFrame)) {
    throw new Error('Blocked untrusted IPC caller.');
  }
}

function isAllowedExternalHttpsUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || '').trim());
    return u.protocol === 'https:';
  } catch {
    return false;
  }
}

function isTrustedGithubUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || '').trim());
    return u.protocol === 'https:' && TRUSTED_GITHUB_HOSTS.has(u.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function isOfficialReleaseDownloadUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || '').trim());
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    if (host === 'github.com') {
      return u.pathname.startsWith(`/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/`);
    }
    return false;
  } catch {
    return false;
  }
}

function parseSemver(ver) {
  return String(ver || '0.0.0')
    .trim()
    .replace(/^v/i, '')
    .split('-')[0]
    .split('.')
    .slice(0, 3)
    .map(n => Number.parseInt(n, 10) || 0);
}

function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}

function requestWithRedirects(url, headers = {}, hops = 0) {
  return new Promise((resolve, reject) => {
    if (hops > 6) {
      reject(new Error('Слишком много перенаправлений при загрузке с GitHub.'));
      return;
    }
    if (!isTrustedGithubUrl(url)) {
      reject(new Error('Заблокирована загрузка с недоверенного хоста.'));
      return;
    }
    const req = https.get(
      url,
      {
        headers: { 'User-Agent': `StevsMedia/${app.getVersion()}`, ...headers },
        timeout: 15000,
        rejectUnauthorized: true
      },
      res => {
        const code = res.statusCode || 0;
        if ([301, 302, 303, 307, 308].includes(code) && res.headers.location) {
          res.resume();
          let nextUrl;
          try {
            nextUrl = new URL(res.headers.location, url).toString();
          } catch {
            reject(new Error('Некорректный адрес перенаправления.'));
            return;
          }
          if (!isTrustedGithubUrl(nextUrl)) {
            reject(new Error('Заблокировано перенаправление на сторонний домен.'));
            return;
          }
          resolve(requestWithRedirects(nextUrl, headers, hops + 1));
          return;
        }
        resolve(res);
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('Превышено время ожидания ответа от GitHub.'));
    });
    req.on('error', reject);
  });
}

async function fetchGithubText(url, accept = 'text/plain') {
  const res = await requestWithRedirects(url, { Accept: accept });
  const chunks = [];
  let total = 0;
  for await (const chunk of res) {
    total += chunk.length;
    if (total > 2 * 1024 * 1024) {
      res.destroy();
      throw new Error('Ответ GitHub превысил допустимый размер.');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return { statusCode: res.statusCode || 0, raw };
}

async function fetchGithubJson(url) {
  const { statusCode, raw } = await fetchGithubText(url, 'application/vnd.github+json');
  if (statusCode === 404) {
    throw new Error('На GitHub ещё нет опубликованного релиза (.dmg). Сначала запусти сборку в Actions.');
  }
  if (!statusCode || statusCode >= 400) {
    throw new Error(`Ошибка GitHub API (${statusCode || 'network'})`);
  }
  return JSON.parse(raw);
}

async function downloadAssetFile(url, destPath, onProgress) {
  const res = await requestWithRedirects(url, { Accept: 'application/octet-stream' });
  if (!res.statusCode || res.statusCode >= 400) {
    res.resume();
    throw new Error(`Не удалось скачать файл обновления (${res.statusCode || 'network'})`);
  }
  const totalBytes = Number(res.headers['content-length']) || 0;
  let receivedBytes = 0;
  const hasher = crypto.createHash('sha256');

  await new Promise((resolve, reject) => {
    const out = fs.createWriteStream(destPath, { mode: 0o600 });
    res.on('data', chunk => {
      receivedBytes += chunk.length;
      hasher.update(chunk);
      const percent = totalBytes > 0 ? Math.min(100, Math.round((receivedBytes / totalBytes) * 100)) : 0;
      onProgress?.({ percent, receivedBytes, totalBytes });
    });
    res.on('error', err => {
      out.destroy();
      try { fs.unlinkSync(destPath); } catch {}
      reject(err);
    });
    out.on('error', err => {
      try { fs.unlinkSync(destPath); } catch {}
      reject(err);
    });
    out.on('finish', () => out.close(() => resolve()));
    res.pipe(out);
  });

  return hasher.digest('hex');
}

async function verifyReleaseChecksum(releaseDownloadUrl, assetFileName, actualSha256) {
  try {
    const checksumUrl = new URL('SHA256SUMS.txt', releaseDownloadUrl).toString();
    if (!isOfficialReleaseDownloadUrl(checksumUrl)) return { verified: false, skipped: true };
    const { statusCode, raw } = await fetchGithubText(checksumUrl, 'text/plain');
    if (statusCode !== 200 || !raw.trim()) {
      return { verified: false, skipped: true };
    }
    const targetBase = path.basename(assetFileName);
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    for (const line of lines) {
      const match = line.match(/^([a-fA-F0-9]{64})\s+\*?(.+)$/);
      if (!match) continue;
      const expectedHash = match[1].toLowerCase();
      const listedName = path.basename(match[2].trim());
      if (listedName === targetBase) {
        return {
          verified: expectedHash === String(actualSha256 || '').toLowerCase(),
          skipped: false,
          expectedHash
        };
      }
    }
    return { verified: false, skipped: true };
  } catch {
    return { verified: false, skipped: true };
  }
}

let mainWindow = null;
let tray = null;
let trayWindow = null;
let latestPlaybackState = {
  hasTrack: false,
  title: 'Твоя музыка ждёт',
  artist: 'StevsMedia',
  album: '',
  cover: '',
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 0.8,
  muted: false,
  isFavorite: false
};

const geometryFile = () => path.join(app.getPath('userData'), 'window-geometry.json');

function readGeometry() {
  const primaryArea = screen.getPrimaryDisplay()?.workArea || { x: 0, y: 0, width: 1440, height: 900 };
  const defaults = {
    width: Math.max(960, Math.min(1440, Math.round(primaryArea.width * 0.92))),
    height: Math.max(620, Math.min(900, Math.round(primaryArea.height * 0.90)))
  };
  try {
    const saved = JSON.parse(fs.readFileSync(geometryFile(), 'utf8'));
    const width = Math.max(960, Number(saved.width) || defaults.width);
    const height = Math.max(620, Number(saved.height) || defaults.height);
    if (Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
      const display = screen.getDisplayMatching({ x: saved.x, y: saved.y, width, height });
      const area = display?.workArea;
      if (area) {
        const clampedW = Math.min(width, area.width);
        const clampedH = Math.min(height, area.height);
        const x = Math.max(area.x, Math.min(saved.x, area.x + Math.max(0, area.width - clampedW)));
        const y = Math.max(area.y, Math.min(saved.y, area.y + Math.max(0, area.height - clampedH)));
        return { width: clampedW, height: clampedH, x, y };
      }
    }
    return {
      width: Math.min(width, primaryArea.width),
      height: Math.min(height, primaryArea.height)
    };
  } catch {
    return defaults;
  }
}

function saveGeometry() {
  if (!mainWindow || mainWindow.isDestroyed() || mainWindow.isMaximized() || mainWindow.isMinimized() || mainWindow.isFullScreen()) {
    return;
  }
  try {
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    fs.writeFileSync(geometryFile(), JSON.stringify(mainWindow.getBounds()), { encoding: 'utf8', mode: 0o600 });
  } catch {}
}

function sendMediaKey(action) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send('stevsmedia:media-key', action);
}

function sendMenuBarCommandToMain(cmd) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send('stevsmedia:menubar-command-to-main', cmd);
}

function focusMainWindow() {
  if (trayWindow && !trayWindow.isDestroyed()) trayWindow.hide();
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow();
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function hardenWebContents(wc, allowedFilePath) {
  const expectedUrl = pathToFileURL(path.resolve(allowedFilePath)).href;

  wc.on('will-navigate', (event, targetUrl) => {
    try {
      const normalized = new URL(targetUrl);
      if (normalized.protocol === 'file:' && normalized.href.split('#')[0].split('?')[0] === expectedUrl) {
        return;
      }
    } catch {}
    event.preventDefault();
  });

  wc.on('will-attach-webview', event => {
    event.preventDefault();
  });

  wc.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternalHttpsUrl(url)) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: 'deny' };
  });
}

function configureSessionSecurity() {
  const ses = session.defaultSession;
  if (!ses) return;

  ses.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(ALLOWED_PERMISSIONS.has(permission));
  });

  if (typeof ses.setPermissionCheckHandler === 'function') {
    ses.setPermissionCheckHandler((_webContents, permission) => {
      return ALLOWED_PERMISSIONS.has(permission);
    });
  }

  ses.webRequest.onHeadersReceived((details, callback) => {
    if (details.url.startsWith('file://')) {
      const headers = {
        ...(details.responseHeaders || {}),
        'Content-Security-Policy': [DESKTOP_CSP],
        'X-Content-Type-Options': ['nosniff']
      };
      callback({ responseHeaders: headers });
      return;
    }
    callback({ responseHeaders: details.responseHeaders });
  });
}

function loadTrayIcon() {
  if (process.platform === 'darwin') {
    const templatePath = path.join(__dirname, '..', 'build', 'trayTemplate.png');
    if (fs.existsSync(templatePath)) {
      const img = nativeImage.createFromPath(templatePath);
      if (!img.isEmpty()) {
        img.setTemplateImage(true);
        return img;
      }
    }
  }
  const winIco = path.join(__dirname, '..', 'build', 'icon.ico');
  if (process.platform === 'win32' && fs.existsSync(winIco)) {
    const ico = nativeImage.createFromPath(winIco);
    if (!ico.isEmpty()) return ico.resize({ width: 16, height: 16 });
  }
  const fallback = nativeImage.createFromPath(path.join(__dirname, '..', 'build', 'icon.png'));
  if (!fallback.isEmpty()) {
    return fallback.resize({ width: 18, height: 18 });
  }
  return nativeImage.createEmpty();
}

function updateTrayTitle(state) {
  if (!tray || tray.isDestroyed()) return;
  tray.setTitle('');
  if (!state || !state.hasTrack) {
    tray.setToolTip('StevsMedia');
    return;
  }
  const shortTitle = String(state.title || '').trim();
  const shortArtist = String(state.artist || '').split(',')[0].trim();
  tray.setToolTip(`StevsMedia — ${shortTitle}${shortArtist ? ` (${shortArtist})` : ''}`);
}

function createTrayPopover() {
  const menubarHtmlPath = path.join(__dirname, 'menubar.html');
  trayWindow = new BrowserWindow({
    width: 400,
    height: 224,
    show: false,
    frame: false,
    resizable: false,
    movable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: true,
    roundedCorners: true,
    vibrancy: 'popover',
    visualEffectState: 'active',
    webPreferences: {
      preload: path.join(__dirname, 'menubar-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      navigateOnDragDrop: false,
      spellcheck: false
    }
  });

  hardenWebContents(trayWindow.webContents, menubarHtmlPath);

  if (process.platform === 'darwin') {
    trayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  }

  trayWindow.loadFile(menubarHtmlPath);
  trayWindow.webContents.on('did-finish-load', () => {
    trayWindow?.webContents.send('stevsmedia:menubar-state', latestPlaybackState);
  });
  trayWindow.on('blur', () => {
    if (trayWindow && !trayWindow.isDestroyed() && trayWindow.isVisible() && !mainWindow?.isFocused()) {
      trayWindow.hide();
    }
  });
}

function toggleTrayPopover() {
  if (!trayWindow || trayWindow.isDestroyed()) createTrayPopover();
  if (trayWindow.isVisible()) {
    trayWindow.hide();
    return;
  }
  const trayBounds = tray.getBounds();
  const winBounds = trayWindow.getBounds();
  const display = screen.getDisplayNearestPoint({ x: trayBounds.x, y: trayBounds.y });
  const area = display.workArea;

  let x = Math.round(trayBounds.x + trayBounds.width / 2 - winBounds.width / 2);
  let y = Math.round(trayBounds.y + trayBounds.height + 6);
  x = Math.max(area.x + 8, Math.min(x, area.x + area.width - winBounds.width - 8));
  if (y + winBounds.height > area.y + area.height) {
    y = Math.max(area.y + 8, trayBounds.y - winBounds.height - 6);
  }

  trayWindow.setPosition(x, y, false);
  trayWindow.webContents.send('stevsmedia:menubar-state', latestPlaybackState);
  trayWindow.show();
  trayWindow.focus();
}

function setupTray() {
  if (tray) return;
  tray = new Tray(loadTrayIcon());
  tray.setToolTip('StevsMedia');
  createTrayPopover();

  tray.on('click', () => toggleTrayPopover());
  tray.on('right-click', () => {
    const contextMenu = Menu.buildFromTemplate([
      { label: 'Открыть StevsMedia', click: () => focusMainWindow() },
      { type: 'separator' },
      { label: latestPlaybackState.isPlaying ? 'Пауза' : 'Воспроизвести', click: () => sendMenuBarCommandToMain({ type: 'toggle' }) },
      { label: 'Стоп', click: () => sendMenuBarCommandToMain({ type: 'stop' }) },
      { label: 'Следующий трек', click: () => sendMenuBarCommandToMain({ type: 'next' }) },
      { label: 'Предыдущий трек', click: () => sendMenuBarCommandToMain({ type: 'previous' }) },
      { type: 'separator' },
      { label: 'Выйти из StevsMedia', role: 'quit' }
    ]);
    tray.popUpContextMenu(contextMenu);
  });
}

function buildMacAppMenu() {
  if (process.platform !== 'darwin') return;
  const template = [
    {
      label: app.name,
      submenu: [
        { role: 'about', label: 'О StevsMedia' },
        {
          label: 'Проверить обновления…',
          click: () => {
            focusMainWindow();
            mainWindow?.webContents.send('stevsmedia:menu-check-updates');
          }
        },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide', label: 'Скрыть StevsMedia' },
        { role: 'hideOthers', label: 'Скрыть остальные' },
        { role: 'unhide', label: 'Показать все' },
        { type: 'separator' },
        { role: 'quit', label: 'Выйти из StevsMedia' }
      ]
    },
    {
      label: 'Правка',
      submenu: [
        { role: 'undo', label: 'Отменить' },
        { role: 'redo', label: 'Повторить' },
        { type: 'separator' },
        { role: 'cut', label: 'Вырезать' },
        { role: 'copy', label: 'Копировать' },
        { role: 'paste', label: 'Вставить' },
        { role: 'selectAll', label: 'Выбрать все' }
      ]
    },
    {
      label: 'Воспроизведение',
      submenu: [
        { label: 'Пауза / Воспроизвести', accelerator: 'Space', click: () => sendMediaKey('toggle') },
        { label: 'Следующий трек', accelerator: 'CmdOrCtrl+Right', click: () => sendMediaKey('next') },
        { label: 'Предыдущий трек', accelerator: 'CmdOrCtrl+Left', click: () => sendMediaKey('previous') }
      ]
    },
    {
      label: 'Вид',
      submenu: [
        { role: 'reload', label: 'Перезагрузить' },
        { role: 'togglefullscreen', label: 'Полноэкранный режим' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Масштаб по умолчанию' },
        { role: 'zoomIn', label: 'Увеличить' },
        { role: 'zoomOut', label: 'Уменьшить' }
      ]
    },
    {
      label: 'Окно',
      submenu: [
        { role: 'minimize', label: 'Свернуть' },
        { role: 'zoom', label: 'Изменить масштаб окна' },
        { type: 'separator' },
        { role: 'front', label: 'Все окна — на передний план' }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function resolveThemeIconPath(forMacDock = false) {
  const isDark = nativeTheme.shouldUseDarkColors;
  const isWin = process.platform === 'win32';
  const buildDir = path.join(__dirname, '..', 'build');
  const candidates = forMacDock
    ? (isDark ? ['icon-macos-dark.png', 'icon-macos.png', 'icon.png'] : ['icon-macos-light.png', 'icon-light.png', 'icon-macos.png'])
    : isWin
      ? (isDark ? ['icon.ico', 'icon-dark.png', 'icon.png'] : ['icon-light.ico', 'icon-light.png', 'icon.ico'])
      : (isDark ? ['icon-dark.png', 'icon.png'] : ['icon-light.png', 'icon.png']);
  for (const name of candidates) {
    const p = path.join(buildDir, name);
    if (fs.existsSync(p)) return p;
  }
  return '';
}

function applySystemThemeAppIcon() {
  try {
    if (process.platform === 'darwin' && app.dock && typeof app.dock.setIcon === 'function') {
      const macPath = resolveThemeIconPath(true);
      if (macPath) {
        const img = nativeImage.createFromPath(macPath);
        if (!img.isEmpty()) app.dock.setIcon(img);
      }
    }
    if (mainWindow && !mainWindow.isDestroyed() && typeof mainWindow.setIcon === 'function') {
      const winPath = resolveThemeIconPath(false);
      if (winPath) {
        const img = nativeImage.createFromPath(winPath);
        if (!img.isEmpty()) mainWindow.setIcon(img);
      }
    }
  } catch {}
}

function createWindow() {
  const isMac = process.platform === 'darwin';
  const isWin = process.platform === 'win32';
  const winIconPath = resolveThemeIconPath(false);
  const indexHtmlPath = path.join(__dirname, '..', 'index.html');

  mainWindow = new BrowserWindow({
    ...readGeometry(),
    minWidth: 960,
    minHeight: 620,
    title: 'StevsMedia',
    icon: fs.existsSync(winIconPath) ? winIconPath : undefined,
    titleBarStyle: isMac ? 'hiddenInset' : 'hidden',
    ...(isMac ? { trafficLightPosition: { x: 18, y: 26 }, vibrancy: 'under-window', visualEffectState: 'active' } : {}),
    ...(isWin ? {
      autoHideMenuBar: true,
      titleBarOverlay: {
        color: '#0a0a0c',
        symbolColor: '#e4e6eb',
        height: 46
      }
    } : {}),
    backgroundColor: '#0a0a0c',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      navigateOnDragDrop: false,
      spellcheck: false
    }
  });
  if (isWin) mainWindow.setMenuBarVisibility(false);

  hardenWebContents(mainWindow.webContents, indexHtmlPath);

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.loadFile(indexHtmlPath);
  mainWindow.webContents.on('did-finish-load', () => {
    if (pendingEcoConnectPayload && mainWindow && !mainWindow.isDestroyed()) {
      const p = pendingEcoConnectPayload;
      pendingEcoConnectPayload = null;
      mainWindow.webContents.send('stevsmedia:eco-connect', p);
    }
  });
  mainWindow.on('resize', saveGeometry);
  mainWindow.on('move', saveGeometry);
  mainWindow.on('enter-full-screen', () => {
    mainWindow?.webContents.send('stevsmedia:fullscreen-changed', true);
  });
  mainWindow.on('leave-full-screen', () => {
    mainWindow?.webContents.send('stevsmedia:fullscreen-changed', false);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.handle('stevsmedia:set-fullscreen', (event, enabled) => {
  assertIpcSender(event);
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  const target = Boolean(enabled);
  if (mainWindow.isFullScreen() !== target) {
    mainWindow.setFullScreen(target);
  }
  return target;
});

ipcMain.handle('stevsmedia:toggle-fullscreen', event => {
  assertIpcSender(event);
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  const next = !mainWindow.isFullScreen();
  mainWindow.setFullScreen(next);
  return next;
});

ipcMain.handle('stevsmedia:get-app-version', event => {
  assertIpcSender(event);
  return app.getVersion();
});

ipcMain.handle('stevsmedia:open-external', async (event, targetUrl) => {
  assertIpcSender(event);
  const safe = String(targetUrl || '').trim();
  if (isAllowedExternalHttpsUrl(safe)) {
    await shell.openExternal(safe);
    return true;
  }
  return false;
});

/* --- Encrypted Persistent Auth & Accounts Store in userData (Keychain / DPAPI) --- */
const authStoreFile = () => path.join(app.getPath('userData'), 'stevsmedia-auth-store.json');

function sanitizeAuthStorePayload(data) {
  if (!data || typeof data !== 'object') return {};
  const clean = { ...data };
  delete clean.password;
  delete clean.rawPassword;
  delete clean.clientSecret;
  if (Array.isArray(clean.savedAccounts)) {
    clean.savedAccounts = clean.savedAccounts.map(acc => {
      if (!acc || typeof acc !== 'object') return acc;
      const copy = { ...acc };
      delete copy.password;
      delete copy.rawPassword;
      delete copy.access_token;
      delete copy.refresh_token;
      return copy;
    });
  }
  // Never store any OAuth client secrets on disk
  if (clean.googleOAuthCfg && typeof clean.googleOAuthCfg === 'object') {
    clean.googleOAuthCfg = { clientId: String(clean.googleOAuthCfg.clientId || '').trim() };
  }
  return clean;
}

ipcMain.handle('stevsmedia:shield-wipe-auth', async event => {
  assertIpcSender(event);
  try {
    const file = authStoreFile();
    if (fs.existsSync(file)) {
      const stat = fs.statSync(file);
      const wipeSize = Math.max(64, Math.min(stat.size || 256, 262144));
      try {
        fs.writeFileSync(file, crypto.randomBytes(wipeSize), { mode: 0o600 });
      } catch {}
      fs.unlinkSync(file);
    }
    const { session } = require('electron');
    if (session?.defaultSession) {
      await session.defaultSession.clearAuthCache().catch(() => {});
      await session.defaultSession.clearStorageData({
        storages: ['cookies', 'cachestorage', 'serviceworkers']
      }).catch(() => {});
    }
    return true;
  } catch {
    return false;
  }
});

ipcMain.handle('stevsmedia:auth-store-read', event => {
  assertIpcSender(event);
  try {
    if (!fs.existsSync(authStoreFile())) return null;
    const raw = fs.readFileSync(authStoreFile(), 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && parsed.v === 2 && typeof parsed.enc === 'string') {
      if (!safeStorage.isEncryptionAvailable()) return null;
      const decrypted = safeStorage.decryptString(Buffer.from(parsed.enc, 'base64'));
      return sanitizeAuthStorePayload(JSON.parse(decrypted));
    }
    return sanitizeAuthStorePayload(parsed);
  } catch {
    return null;
  }
});

ipcMain.handle('stevsmedia:auth-store-write', (event, data) => {
  assertIpcSender(event);
  try {
    const clean = sanitizeAuthStorePayload(data);
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    let serialized;
    if (safeStorage.isEncryptionAvailable()) {
      const encrypted = safeStorage.encryptString(JSON.stringify(clean));
      serialized = JSON.stringify({ v: 2, enc: encrypted.toString('base64') });
    } else {
      serialized = JSON.stringify(clean);
    }
    fs.writeFileSync(authStoreFile(), serialized, { encoding: 'utf8', mode: 0o600 });
    return true;
  } catch {
    return false;
  }
});

/* --- Hardened HTTPS JSON Helper --- */
function httpsJsonRequest(url, { method = 'GET', headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    let parsed;
    try {
      parsed = new URL(url);
      if (parsed.protocol !== 'https:') throw new Error('HTTPS required');
    } catch {
      reject(new Error('Разрешены только защищённые HTTPS-запросы.'));
      return;
    }
    const req = https.request(
      parsed,
      { method, headers, timeout: 15000, rejectUnauthorized: true },
      res => {
        const chunks = [];
        let total = 0;
        res.on('data', c => {
          total += c.length;
          if (total > 1024 * 1024) {
            req.destroy(new Error('Ответ сервера превысил лимит.'));
            return;
          }
          chunks.push(c);
        });
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          try {
            resolve({ status: res.statusCode || 0, data: JSON.parse(raw || '{}') });
          } catch {
            resolve({ status: res.statusCode || 0, data: { raw } });
          }
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error('Превышено время ожидания ответа от сервера.')));
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

let activeOAuthServer = null;

/* --- Real Google OAuth 2.0 (PKCE-only, XSS-safe Loopback Callback Server) --- */
ipcMain.handle('stevsmedia:google-oauth', async (event, options = {}) => {
  assertIpcSender(event);
  const clientId = String(options?.clientId || '').trim();
  if (!clientId) {
    return { ok: false, needsConfig: true, error: 'Не указан Google OAuth Client ID.' };
  }

  if (activeOAuthServer) {
    try { activeOAuthServer.close(); } catch {}
    activeOAuthServer = null;
  }

  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
  const stateToken = crypto.randomBytes(24).toString('hex');

  return new Promise(resolve => {
    let settled = false;
    const finish = payload => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (activeOAuthServer === server) activeOAuthServer = null;
      try { server.close(); } catch {}
      resolve(payload);
    };

    const htmlResultPage = (ok, title, subtitle) => `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'"><title>${escapeHtml(title)} — StevsMedia</title><style>
      body{margin:0;min-height:100vh;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 0,#1f222d,#090a0e 65%);color:#fff;font-family:-apple-system,BlinkMacSystemFont,Inter,sans-serif}
      .card{max-width:420px;padding:34px 30px;border-radius:22px;background:rgba(20,22,28,.88);border:1px solid rgba(255,255,255,.14);text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.65)}
      .badge{width:54px;height:54px;margin:0 auto 16px;border-radius:50%;display:grid;place-items:center;font-size:26px;background:${ok ? 'rgba(16,185,129,.2)' : 'rgba(225,29,72,.2)'};color:${ok ? '#34d399' : '#fb7185'};border:1px solid ${ok ? 'rgba(16,185,129,.5)' : 'rgba(225,29,72,.5)'}}
      h1{margin:0 0 10px;font-size:22px}p{margin:0;color:#aeb3c2;font-size:14px;line-height:1.5}
    </style></head><body><div class="card"><div class="badge">${ok ? '✓' : '×'}</div><h1>${escapeHtml(title)}</h1><p>${escapeHtml(subtitle)}</p></div><script>setTimeout(()=>window.close(),1800)</script></body></html>`;

    const secHeaders = {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY'
    };

    const server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', `http://127.0.0.1:${server.address().port}`);
        if (reqUrl.pathname !== '/oauth/callback') {
          res.writeHead(404, { 'Cache-Control': 'no-store' });
          res.end('Not found');
          return;
        }
        const errParam = reqUrl.searchParams.get('error');
        const code = reqUrl.searchParams.get('code');
        const retState = reqUrl.searchParams.get('state');
        if (errParam || !code || !retState || retState !== stateToken) {
          res.writeHead(400, secHeaders);
          res.end(htmlResultPage(false, 'Вход отменён', 'Можешь закрыть эту вкладку и вернуться в StevsMedia.'));
          focusMainWindow();
          finish({ ok: false, error: errParam === 'access_denied' ? 'Вход через Google отменён.' : 'Неверный ответ от Google OAuth.' });
          return;
        }

        const redirectUri = `http://127.0.0.1:${server.address().port}/oauth/callback`;
        const form = new URLSearchParams({
          client_id: clientId,
          code,
          code_verifier: codeVerifier,
          grant_type: 'authorization_code',
          redirect_uri: redirectUri
        });

        const tokenRes = await httpsJsonRequest('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: form.toString()
        });

        if (tokenRes.status >= 400 || !tokenRes.data?.access_token) {
          res.writeHead(400, secHeaders);
          res.end(htmlResultPage(false, 'Ошибка токена Google', tokenRes.data?.error_description || 'Проверь Google Client ID (PKCE).'));
          focusMainWindow();
          finish({ ok: false, error: tokenRes.data?.error_description || tokenRes.data?.error || 'Не удалось получить токен Google.' });
          return;
        }

        const userRes = await httpsJsonRequest('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenRes.data.access_token}` }
        });

        if (userRes.status >= 400 || !userRes.data?.email) {
          res.writeHead(400, secHeaders);
          res.end(htmlResultPage(false, 'Ошибка профиля', 'Не удалось прочитать профиль Google.'));
          focusMainWindow();
          finish({ ok: false, error: 'Не удалось получить данные профиля Google.' });
          return;
        }

        res.writeHead(200, secHeaders);
        res.end(htmlResultPage(true, 'Вход через Google выполнен', 'Возвращаемся в StevsMedia… Эту вкладку можно закрыть.'));
        focusMainWindow();
        finish({
          ok: true,
          user: {
            email: userRes.data.email,
            name: userRes.data.name || userRes.data.given_name || userRes.data.email.split('@')[0],
            avatar: userRes.data.picture || '',
            googleId: userRes.data.sub || ''
          }
        });
      } catch (err) {
        try {
          res.writeHead(500, secHeaders);
          res.end(htmlResultPage(false, 'Ошибка входа', err?.message || 'Попробуй ещё раз.'));
        } catch {}
        focusMainWindow();
        finish({ ok: false, error: err?.message || 'Ошибка Google OAuth.' });
      }
    });

    activeOAuthServer = server;
    const timer = setTimeout(() => {
      finish({ ok: false, error: 'Время ожидания входа через Google истекло.' });
    }, 180000);

    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      const redirectUri = `http://127.0.0.1:${port}/oauth/callback`;
      const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      authUrl.searchParams.set('client_id', clientId);
      authUrl.searchParams.set('redirect_uri', redirectUri);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', 'openid email profile');
      authUrl.searchParams.set('code_challenge', codeChallenge);
      authUrl.searchParams.set('code_challenge_method', 'S256');
      authUrl.searchParams.set('state', stateToken);
      authUrl.searchParams.set('prompt', 'select_account');
      shell.openExternal(authUrl.toString()).catch(err => {
        finish({ ok: false, error: err?.message || 'Не удалось открыть браузер для входа через Google.' });
      });
    });

    server.on('error', err => {
      finish({ ok: false, error: err?.message || 'Не удалось запустить локальный сервер авторизации.' });
    });
  });
});

/* --- Hardened Supabase OAuth Loopback Receiver (Pinned Host + CSRF Nonce) --- */
ipcMain.handle('stevsmedia:supabase-oauth', async (event, options = {}) => {
  assertIpcSender(event);
  const rawSupabaseUrl = String(options?.supabaseUrl || '').replace(/\/$/, '').trim();
  const supabaseAnonKey = String(options?.supabaseAnonKey || '').trim();
  const provider = String(options?.provider || 'google').trim().toLowerCase();

  let supabaseUrl = '';
  try {
    const parsed = new URL(rawSupabaseUrl);
    if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== TRUSTED_SUPABASE_HOST) {
      return { ok: false, error: 'Недопустимый адрес сервера авторизации.' };
    }
    supabaseUrl = parsed.origin;
  } catch {
    return { ok: false, error: 'Некорректный адрес Supabase.' };
  }

  if (!supabaseAnonKey || !/^[a-z0-9_-]{2,24}$/.test(provider)) {
    return { ok: false, error: 'Некорректные параметры входа.' };
  }

  if (activeOAuthServer) {
    try { activeOAuthServer.close(); } catch {}
    activeOAuthServer = null;
  }

  const finishNonce = crypto.randomBytes(32).toString('hex');

  return new Promise(resolve => {
    let settled = false;
    const finish = payload => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (activeOAuthServer === server) activeOAuthServer = null;
      try { server.close(); } catch {}
      resolve(payload);
    };

    const callbackPage = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'"><title>Вход в StevsMedia</title><style>
      body{margin:0;min-height:100vh;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 0,#1f222d,#090a0e 65%);color:#fff;font-family:-apple-system,BlinkMacSystemFont,Inter,sans-serif}
      .card{max-width:420px;padding:34px 30px;border-radius:22px;background:rgba(20,22,28,.9);border:1px solid rgba(255,255,255,.14);text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.65)}
      .badge{width:54px;height:54px;margin:0 auto 16px;border-radius:50%;display:grid;place-items:center;font-size:26px;background:rgba(16,185,129,.2);color:#34d399;border:1px solid rgba(16,185,129,.5)}
      .badge.err{background:rgba(225,29,72,.2);color:#fb7185;border-color:rgba(225,29,72,.5)}
      h1{margin:0 0 10px;font-size:22px}p{margin:0;color:#aeb3c2;font-size:14px;line-height:1.5}
    </style></head><body><div class="card"><div class="badge" id="b">…</div><h1 id="t">Завершаем вход в StevsMedia…</h1><p id="s">Проверяем сессию аккаунта.</p></div>
    <script>
      (async () => {
        const hash = new URLSearchParams((location.hash || '').replace(/^#/, ''));
        const qs = new URLSearchParams(location.search || '');
        const payload = {
          access_token: hash.get('access_token') || qs.get('access_token') || '',
          refresh_token: hash.get('refresh_token') || qs.get('refresh_token') || '',
          expires_in: Number(hash.get('expires_in') || qs.get('expires_in') || 3600),
          error: hash.get('error_description') || qs.get('error_description') || hash.get('error') || qs.get('error') || ''
        };
        try {
          const r = await fetch('/auth/finish', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-StevsMedia-Nonce': '${finishNonce}'
            },
            body: JSON.stringify(payload)
          });
          const j = await r.json();
          const b = document.getElementById('b'), t = document.getElementById('t'), s = document.getElementById('s');
          if (j.ok) {
            b.textContent = '✓'; t.textContent = 'Вход выполнен'; s.textContent = 'Возвращаемся в StevsMedia… Эту вкладку можно закрыть.';
            setTimeout(() => window.close(), 1500);
          } else {
            b.classList.add('err'); b.textContent = '×'; t.textContent = 'Ошибка входа'; s.textContent = j.error || 'Попробуй ещё раз.';
          }
        } catch (e) {
          document.getElementById('b').classList.add('err');
          document.getElementById('b').textContent = '×';
          document.getElementById('t').textContent = 'Ошибка связи';
          document.getElementById('s').textContent = String(e && e.message || e);
        }
      })();
    </script></body></html>`;

    const server = http.createServer((req, res) => {
      const port = server.address().port;
      const expectedOrigin = `http://127.0.0.1:${port}`;
      const reqUrl = new URL(req.url || '/', expectedOrigin);

      if (reqUrl.pathname === '/auth/callback' && req.method === 'GET') {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'DENY'
        });
        res.end(callbackPage);
        return;
      }

      if (reqUrl.pathname === '/auth/finish' && req.method === 'POST') {
        const reqOrigin = String(req.headers.origin || '');
        const reqNonce = String(req.headers['x-stevsmedia-nonce'] || '');
        if (reqOrigin !== expectedOrigin || reqNonce !== finishNonce) {
          res.writeHead(403, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
          res.end(JSON.stringify({ ok: false, error: 'Запрос отклонён системой безопасности.' }));
          return;
        }

        const chunks = [];
        let received = 0;
        req.on('data', c => {
          received += c.length;
          if (received > 32768) {
            res.writeHead(413, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
            res.end(JSON.stringify({ ok: false, error: 'Слишком большой запрос.' }));
            req.destroy();
            return;
          }
          chunks.push(c);
        });
        req.on('end', async () => {
          if (res.writableEnded) return;
          try {
            const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
            if (body.error || !body.access_token) {
              const errMsg = body.error || 'Вход через Google отменён или не завершён.';
              res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
              res.end(JSON.stringify({ ok: false, error: errMsg }));
              focusMainWindow();
              finish({ ok: false, error: errMsg });
              return;
            }
            const userRes = await httpsJsonRequest(`${supabaseUrl}/auth/v1/user`, {
              headers: {
                apikey: supabaseAnonKey,
                Authorization: `Bearer ${body.access_token}`
              }
            });
            if (userRes.status >= 400 || !userRes.data?.email) {
              const errMsg = userRes.data?.msg || userRes.data?.message || 'Не удалось получить профиль пользователя.';
              res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
              res.end(JSON.stringify({ ok: false, error: errMsg }));
              focusMainWindow();
              finish({ ok: false, error: errMsg });
              return;
            }
            const u = userRes.data;
            const meta = u.user_metadata || {};
            const sessionData = {
              access_token: body.access_token,
              refresh_token: body.refresh_token || '',
              expires_at: Math.floor(Date.now() / 1000) + (Number(body.expires_in) || 3600),
              user: u
            };
            res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
            res.end(JSON.stringify({ ok: true }));
            focusMainWindow();
            finish({
              ok: true,
              session: sessionData,
              user: {
                id: u.id,
                email: u.email,
                name: meta.full_name || meta.name || meta.username || u.email.split('@')[0],
                avatar: meta.avatar_url || meta.picture || '',
                provider: u.app_metadata?.provider || provider
              }
            });
          } catch (err) {
            res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
            res.end(JSON.stringify({ ok: false, error: err?.message || 'Ошибка обработки входа.' }));
            focusMainWindow();
            finish({ ok: false, error: err?.message || 'Ошибка обработки входа.' });
          }
        });
        return;
      }

      res.writeHead(404, { 'Cache-Control': 'no-store' });
      res.end('Not found');
    });

    activeOAuthServer = server;
    const timer = setTimeout(() => {
      finish({ ok: false, error: 'Время ожидания входа истекло. Попробуй ещё раз.' });
    }, 180000);

    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      const redirectUri = `http://127.0.0.1:${port}/auth/callback`;
      const authUrl = `${supabaseUrl}/auth/v1/authorize?provider=${encodeURIComponent(provider)}&redirect_to=${encodeURIComponent(redirectUri)}`;
      shell.openExternal(authUrl).catch(err => {
        finish({ ok: false, error: err?.message || 'Не удалось открыть браузер.' });
      });
    });

    server.on('error', err => {
      finish({ ok: false, error: err?.message || 'Не удалось запустить локальный сервер входа.' });
    });
  });
});

ipcMain.handle('stevsmedia:check-for-updates', async event => {
  assertIpcSender(event);
  const currentVersion = app.getVersion();
  try {
    const release = await fetchGithubJson(GITHUB_RELEASES_API);
    const latestVersion = String(release.tag_name || release.name || currentVersion).replace(/^v/i, '').trim();
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const isWin = process.platform === 'win32';
    const installerAsset = isWin
      ? (assets.find(a => /win.*\.exe$/i.test(a.name || '') && !/portable/i.test(a.name || '')) ||
         assets.find(a => /\.exe$/i.test(a.name || '')))
      : (assets.find(a => /universal\.dmg$/i.test(a.name || '')) ||
         assets.find(a => /\.dmg$/i.test(a.name || '')) ||
         assets.find(a => /-mac\.zip$/i.test(a.name || '') || /\.zip$/i.test(a.name || '')));
    const updateAvailable = compareSemver(latestVersion, currentVersion) > 0;
    const rawDownloadUrl = installerAsset?.browser_download_url || '';
    const safeDownloadUrl = isOfficialReleaseDownloadUrl(rawDownloadUrl) ? rawDownloadUrl : GITHUB_RELEASES_PAGE;
    return {
      ok: true,
      currentVersion,
      latestVersion,
      updateAvailable,
      releaseName: release.name || `StevsMedia v${latestVersion}`,
      releaseUrl: GITHUB_RELEASES_PAGE,
      downloadUrl: safeDownloadUrl,
      assetName: installerAsset?.name || (isWin ? 'StevsMedia-Setup.exe' : 'StevsMedia.dmg'),
      assetSize: Number(installerAsset?.size) || 0,
      releaseNotes: String(release.body || '').trim(),
      publishedAt: release.published_at || ''
    };
  } catch (err) {
    return {
      ok: false,
      currentVersion,
      releaseUrl: GITHUB_RELEASES_PAGE,
      error: err?.message || 'Не удалось проверить обновления на GitHub.'
    };
  }
});

ipcMain.handle('stevsmedia:download-and-open-update', async (event, payload) => {
  assertIpcSender(event);
  const url = String(payload?.url || '').trim();
  if (!isOfficialReleaseDownloadUrl(url)) {
    return { ok: false, error: 'Заблокирован недоверенный адрес обновления (разрешён только официальный релиз StevsMedia).' };
  }
  const safeName = path.basename(String(payload?.fileName || 'StevsMedia.dmg').replace(/[^a-zA-Z0-9._-]/g, '_')) || 'StevsMedia.dmg';
  if (!/\.(?:dmg|exe|zip)$/i.test(safeName)) {
    return { ok: false, error: 'Недопустимый формат файла обновления.' };
  }
  const destPath = path.join(app.getPath('downloads'), safeName);
  try {
    const actualSha256 = await downloadAssetFile(url, destPath, progress => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('stevsmedia:update-progress', progress);
      }
    });

    const check = await verifyReleaseChecksum(url, safeName, actualSha256);
    if (!check.skipped && !check.verified) {
      try { fs.unlinkSync(destPath); } catch {}
      return {
        ok: false,
        error: 'Проверка целостности SHA-256 не пройдена! Файл удалён для твоей безопасности.'
      };
    }

    const openErr = await shell.openPath(destPath);
    if (openErr) shell.showItemInFolder(destPath);
    return { ok: true, filePath: destPath, sha256: actualSha256, checksumVerified: Boolean(check.verified) };
  } catch (err) {
    return { ok: false, error: err?.message || 'Ошибка загрузки обновления.' };
  }
});

ipcMain.on('stevsmedia:menubar-state-update', (event, state) => {
  if (!isTrustedAppFrame(event.senderFrame)) return;
  if (!state || typeof state !== 'object') return;
  latestPlaybackState = { ...latestPlaybackState, ...state };
  updateTrayTitle(latestPlaybackState);
  if (trayWindow && !trayWindow.isDestroyed()) {
    trayWindow.webContents.send('stevsmedia:menubar-state', latestPlaybackState);
  }
});

ipcMain.on('stevsmedia:menubar-command', (event, cmd) => {
  if (!isTrustedAppFrame(event.senderFrame)) return;
  sendMenuBarCommandToMain(cmd);
});

ipcMain.on('stevsmedia:focus-main', event => {
  if (!isTrustedAppFrame(event.senderFrame)) return;
  focusMainWindow();
});

let ecoBridgeServer = null;
let pendingEcoConnectPayload = null;

function dispatchEcoConnectToWindow(payload) {
  if (!payload || !payload.token) return;
  focusMainWindow();
  if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isLoading()) {
    mainWindow.webContents.send('stevsmedia:eco-connect', payload);
  } else {
    pendingEcoConnectPayload = payload;
  }
}

function handleEcoProtocolUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || ''));
    if (u.protocol !== 'stevsmedia:') return;
    if (u.hostname === 'eco-connect' || u.pathname.includes('eco-connect')) {
      const token = u.searchParams.get('token') || u.searchParams.get('eco_connect') || '';
      const apiBase = u.searchParams.get('api') || '';
      if (token) dispatchEcoConnectToWindow({ token, apiBase });
    }
  } catch {}
}

function startDesktopEcoBridge() {
  if (ecoBridgeServer) return;
  try {
    ecoBridgeServer = http.createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Allow-Private-Network', 'true');
      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }
      if (req.method === 'GET' && (req.url === '/ping' || req.url?.startsWith('/ping?'))) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: true, app: 'StevsMedia', version: app.getVersion(), platform: process.platform }));
        return;
      }
      if (req.method === 'POST' && req.url === '/eco-connect') {
        let raw = '';
        req.on('data', (chunk) => {
          if (raw.length < 32768) raw += chunk.toString('utf8');
        });
        req.on('end', () => {
          try {
            const payload = JSON.parse(raw || '{}');
            if (!payload?.token) {
              res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
              res.end(JSON.stringify({ ok: false, error: 'Missing token' }));
              return;
            }
            dispatchEcoConnectToWindow({
              token: String(payload.token),
              apiBase: String(payload.apiBase || ''),
              tgUser: payload.tgUser || null,
            });
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ ok: true }));
          } catch {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ ok: false, error: 'Invalid JSON' }));
          }
        });
        return;
      }
      res.writeHead(404);
      res.end();
    });
    ecoBridgeServer.on('error', () => { ecoBridgeServer = null; });
    ecoBridgeServer.listen(4389, '127.0.0.1');
  } catch {
    ecoBridgeServer = null;
  }
}

try { app.setAsDefaultProtocolClient('stevsmedia'); } catch {}
app.on('open-url', (event, rawUrl) => {
  event.preventDefault();
  handleEcoProtocolUrl(rawUrl);
});
app.on('second-instance', (_event, argv) => {
  const deeplink = Array.isArray(argv) ? argv.find((a) => String(a).startsWith('stevsmedia://')) : '';
  if (deeplink) handleEcoProtocolUrl(deeplink);
  focusMainWindow();
});

app.whenReady().then(() => {
  configureSessionSecurity();
  buildMacAppMenu();
  createWindow();
  applySystemThemeAppIcon();
  nativeTheme.on('updated', applySystemThemeAppIcon);
  setupTray();
  startDesktopEcoBridge();

  const initialArgUrl = Array.isArray(process.argv) ? process.argv.find((a) => String(a).startsWith('stevsmedia://')) : '';
  if (initialArgUrl) handleEcoProtocolUrl(initialArgUrl);

  globalShortcut.register('MediaPlayPause', () => sendMediaKey('toggle'));
  globalShortcut.register('MediaNextTrack', () => sendMediaKey('next'));
  globalShortcut.register('MediaPreviousTrack', () => sendMediaKey('previous'));

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else focusMainWindow();
  });
});

app.on('will-quit', () => {
  saveGeometry();
  globalShortcut.unregisterAll();
  if (ecoBridgeServer) {
    try { ecoBridgeServer.close(); } catch {}
    ecoBridgeServer = null;
  }
  if (tray && !tray.isDestroyed()) tray.destroy();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
