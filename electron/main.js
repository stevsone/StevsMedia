const { app, BrowserWindow, globalShortcut, ipcMain, Menu, nativeImage, screen, shell, Tray } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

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
  const defaults = { width: 1440, height: 900 };
  try {
    const saved = JSON.parse(fs.readFileSync(geometryFile(), 'utf8'));
    const width = Math.max(980, Number(saved.width) || defaults.width);
    const height = Math.max(660, Number(saved.height) || defaults.height);
    if (Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
      const display = screen.getDisplayMatching({ x: saved.x, y: saved.y, width, height });
      const area = display?.workArea;
      if (area) {
        const x = Math.max(area.x, Math.min(saved.x, area.x + Math.max(0, area.width - 320)));
        const y = Math.max(area.y, Math.min(saved.y, area.y + Math.max(0, area.height - 200)));
        return { width: Math.min(width, area.width), height: Math.min(height, area.height), x, y };
      }
    }
    return { width, height };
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
    fs.writeFileSync(geometryFile(), JSON.stringify(mainWindow.getBounds()));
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

function loadTrayIcon() {
  const templatePath = path.join(__dirname, '..', 'build', 'trayTemplate.png');
  if (fs.existsSync(templatePath)) {
    const img = nativeImage.createFromPath(templatePath);
    if (!img.isEmpty()) {
      img.setTemplateImage(true);
      return img;
    }
  }
  const fallback = nativeImage.createFromPath(path.join(__dirname, '..', 'build', 'icon.png'));
  if (!fallback.isEmpty()) {
    return fallback.resize({ width: 18, height: 18 });
  }
  return nativeImage.createEmpty();
}

function updateTrayTitle(state) {
  if (!tray || tray.isDestroyed()) return;
  if (!state || !state.hasTrack) {
    tray.setTitle('', { fontType: 'monospacedDigit' });
    tray.setToolTip('StevsMedia');
    return;
  }
  const shortTitle = String(state.title || '').trim();
  const shortArtist = String(state.artist || '').split(',')[0].trim();
  const combined = shortArtist && shortArtist !== 'StevsMedia'
    ? `${shortTitle} · ${shortArtist}`
    : shortTitle;
  const maxLen = 24;
  const trimmed = combined.length > maxLen ? `${combined.slice(0, maxLen - 1)}…` : combined;
  if (state.isPlaying) {
    tray.setTitle(` ${trimmed}`);
  } else {
    tray.setTitle('');
  }
  tray.setToolTip(`StevsMedia — ${shortTitle}${shortArtist ? ` (${shortArtist})` : ''}`);
}

function createTrayPopover() {
  trayWindow = new BrowserWindow({
    width: 336,
    height: 224,
    show: false,
    frame: false,
    resizable: false,
    movable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    transparent: true,
    hasShadow: true,
    vibrancy: 'popover',
    visualEffectState: 'active',
    webPreferences: {
      preload: path.join(__dirname, 'menubar-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  if (process.platform === 'darwin') {
    trayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  }

  trayWindow.loadFile(path.join(__dirname, 'menubar.html'));
  trayWindow.webContents.on('did-finish-load', () => {
    trayWindow?.webContents.send('stevsmedia:menubar-state', latestPlaybackState);
  });
  trayWindow.on('blur', () => {
    if (trayWindow && !trayWindow.isDestroyed() && trayWindow.isVisible()) {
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

function createWindow() {
  mainWindow = new BrowserWindow({
    ...readGeometry(),
    minWidth: 980,
    minHeight: 660,
    title: 'StevsMedia',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 18, y: 28 },
    vibrancy: 'under-window',
    backgroundColor: '#0a0a0c',
    visualEffectState: 'active',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'index.html'));
  mainWindow.on('resize', saveGeometry);
  mainWindow.on('move', saveGeometry);
  mainWindow.on('enter-full-screen', () => {
    mainWindow?.webContents.send('stevsmedia:fullscreen-changed', true);
  });
  mainWindow.on('leave-full-screen', () => {
    mainWindow?.webContents.send('stevsmedia:fullscreen-changed', false);
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.handle('stevsmedia:set-fullscreen', (_event, enabled) => {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  const target = Boolean(enabled);
  if (mainWindow.isFullScreen() !== target) {
    mainWindow.setFullScreen(target);
  }
  return target;
});

ipcMain.handle('stevsmedia:toggle-fullscreen', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  const next = !mainWindow.isFullScreen();
  mainWindow.setFullScreen(next);
  return next;
});

ipcMain.on('stevsmedia:menubar-state-update', (_event, state) => {
  if (!state || typeof state !== 'object') return;
  latestPlaybackState = { ...latestPlaybackState, ...state };
  updateTrayTitle(latestPlaybackState);
  if (trayWindow && !trayWindow.isDestroyed()) {
    trayWindow.webContents.send('stevsmedia:menubar-state', latestPlaybackState);
  }
});

ipcMain.on('stevsmedia:menubar-command', (_event, cmd) => {
  sendMenuBarCommandToMain(cmd);
});

ipcMain.on('stevsmedia:focus-main', () => {
  focusMainWindow();
});

app.whenReady().then(() => {
  buildMacAppMenu();
  createWindow();
  setupTray();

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
  if (tray && !tray.isDestroyed()) tray.destroy();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
