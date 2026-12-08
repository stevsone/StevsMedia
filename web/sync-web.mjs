#!/usr/bin/env node
/**
 * Syncs the full StevsMedia platform into ./web/ as a standalone browser website
 * with macOS & Windows download hub. Uses APFS copy-on-write cloning on macOS
 * so large audio/installer assets take near-zero extra disk space.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const webDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(webDir, '..');

const CORE_FILES = [
  'styles.css',
  'security-shield.js',
  'i18n.js',
  'bones-catalog.js',
  'app.js',
  'playback-sync.js',
  'features.js',
  'redesign.js',
  'account-settings.js',
  'backend-config.js',
  'icon.svg',
  'manifest.webmanifest',
  'service-worker.js'
];

function cloneOrCopyFile(src, dst) {
  if (!fs.existsSync(src)) return false;
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (fs.existsSync(dst)) {
    try { fs.unlinkSync(dst); } catch {}
  }
  if (process.platform === 'darwin') {
    const res = spawnSync('cp', ['-c', src, dst]);
    if (res.status === 0) return true;
  }
  fs.copyFileSync(src, dst);
  return true;
}

function syncDirRecursive(srcDir, dstDir) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.name === '.DS_Store') continue;
    const s = path.join(srcDir, entry.name);
    const d = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      syncDirRecursive(s, d);
    } else if (entry.isFile()) {
      const sStat = fs.statSync(s);
      const dStat = fs.existsSync(d) ? fs.statSync(d) : null;
      if (!dStat || dStat.size !== sStat.size || Math.floor(dStat.mtimeMs) !== Math.floor(sStat.mtimeMs)) {
        cloneOrCopyFile(s, d);
        try { fs.utimesSync(d, sStat.atime, sStat.mtime); } catch {}
      }
    }
  }
}

// 1. Sync core scripts, styles & PWA manifest
for (const rel of CORE_FILES) {
  cloneOrCopyFile(path.join(rootDir, rel), path.join(webDir, rel));
}

// 2. Build web/index.html from root index.html + inject web-platform.css & web-platform.js
let html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
if (html.includes('web-platform.css')) {
  html = html.replace(/<link\b[^>]*web-platform\.css[^>]*>/, '  <link rel="stylesheet" href="./web-platform.css?v=180">');
} else {
  html = html.replace(
    '</head>',
    '  <link rel="stylesheet" href="./web-platform.css?v=180">\n</head>'
  );
}
if (html.includes('web-platform.js')) {
  html = html.replace(/<script\b[^>]*web-platform\.js[^>]*><\/script>/, '  <script src="./web-platform.js?v=180"></script>');
} else {
  html = html.replace(
    '</body>',
    '  <script src="./web-platform.js?v=180"></script>\n</body>'
  );
}
fs.writeFileSync(path.join(webDir, 'index.html'), html, 'utf8');

// 3. Sync full assets/ (audio, covers, artists, SVG logos) via APFS clone
syncDirRecursive(path.join(rootDir, 'assets'), path.join(webDir, 'assets'));

// 3b. Sync Telegram Mini App (telegram-webapp/) into web/tg/
syncDirRecursive(path.join(rootDir, 'telegram-webapp'), path.join(webDir, 'tg'));

// 3c. Sync Smart Watch App (watch/) into web/watch/
syncDirRecursive(path.join(rootDir, 'watch'), path.join(webDir, 'watch'));

// 4. Mirror latest built macOS .dmg and Windows .exe (if present in dist/) into web/downloads/
const dlDir = path.join(webDir, 'downloads');
fs.mkdirSync(dlDir, { recursive: true });
const distDir = path.join(rootDir, 'dist');
if (fs.existsSync(distDir)) {
  const distFiles = fs.readdirSync(distDir);
  const macDmg =
    distFiles.find(f => /StevsMedia-.*-universal\.dmg$/i.test(f)) ||
    distFiles.find(f => /universal\.dmg$/i.test(f)) ||
    distFiles.find(f => /\.dmg$/i.test(f));
  if (macDmg) {
    cloneOrCopyFile(path.join(distDir, macDmg), path.join(dlDir, 'StevsMedia-macOS.dmg'));
  }
  const winExe = distFiles.find(f => /\.exe$/i.test(f) && !/portable/i.test(f)) || distFiles.find(f => /\.exe$/i.test(f));
  if (winExe) {
    cloneOrCopyFile(path.join(distDir, winExe), path.join(dlDir, 'StevsMedia-Windows-Setup.exe'));
  }
}

console.log('✓ StevsMedia web platform synced to ./web/');
