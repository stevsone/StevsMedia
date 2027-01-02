/* ============================================================================
 * StevsMedia Web Platform — Browser Mode, Fullscreen API & Platform Downloads
 * ============================================================================ */
(() => {
  'use strict';

  // Only activate browser-mode UI when NOT running inside Electron desktop app
  const isElectron = Boolean(window.stevsmediaDesktop);
  if (isElectron) return;

  document.body.classList.add('web-platform');

  const GITHUB_OWNER = 'stevsone';
  const GITHUB_REPO = 'StevsMedia';
  const GITHUB_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
  const GITHUB_RELEASES = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
  const MOBILE_PWA = 'https://stevsone.github.io/StevsMedia/mobile/';

  const APPLE_ICON = `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M16.37 1.97c0 1.14-.42 2.22-1.14 3.04-.75.85-1.96 1.51-3.15 1.42-.14-1.1.4-2.26 1.1-3.02.77-.84 2.04-1.46 3.19-1.44zm3.56 15.17c-.53 1.17-.78 1.69-1.47 2.72-.96 1.44-2.31 3.24-3.98 3.25-1.49.02-1.88-.96-3.9-.95-2.02.01-2.45.97-3.94.95-1.67-.01-2.95-1.63-3.91-3.07-2.68-4.08-2.96-8.87-1.31-11.41 1.18-1.81 3.04-2.87 4.79-2.87 1.78 0 2.9.98 4.37.98 1.43 0 2.3-.98 4.36-.98 1.56 0 3.21.85 4.38 2.31-3.85 2.11-3.23 7.62.61 9.07z"/></svg>`;
  const WINDOWS_ICON = `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3 5.55 10.95 4.4v7.15H3V5.55Zm8.95-1.29L21 3v8.55h-9.05V4.26ZM3 12.55h7.95v7.1L3 18.55v-6Zm8.95 0H21V21l-9.05-1.26v-7.19Z"/></svg>`;
  const ANDROID_ICON = `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M7.2 8.2 5.8 5.9l.9-.5 1.5 2.4a9 9 0 0 1 7.6 0l1.5-2.4.9.5-1.4 2.3A7.4 7.4 0 0 1 20.5 15H3.5a7.4 7.4 0 0 1 3.7-6.8ZM7.3 11a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6Zm9.4 0a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6ZM4 16h16v2a2 2 0 0 1-2 2h-1v2h-2v-2H9v2H7v-2H6a2 2 0 0 1-2-2v-2Z"/></svg>`;
  const PHONE_ICON = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5.5" y="2.5" width="13" height="19" rx="2.3"/><path d="M10 18.2h4"/></svg>`;
  const DL_ICON = `<svg class="web-download-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-4.5-4.5L12 15l4.5-4.5M4 19h16"></path></svg>`;

  function detectOS() {
    const ua = `${navigator.userAgentData?.platform || ''} ${navigator.platform || ''} ${navigator.userAgent || ''}`.toLowerCase();
    if (ua.includes('win')) return 'windows';
    if (ua.includes('mac') || ua.includes('darwin')) return 'macos';
    return 'other';
  }

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (!n) return '';
    if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(2)} ГБ`;
    return `${Math.round(n / (1024 * 1024))} МБ`;
  }

  function escAttr(str = '') {
    return String(str).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function safeReleaseUrl(rawUrl, fallback = GITHUB_RELEASES) {
    const s = String(rawUrl || '').trim();
    if (/^\.\/downloads\/[a-zA-Z0-9._-]+$/.test(s)) return s;
    try {
      const u = new URL(s);
      if (u.protocol === 'https:' && u.hostname === 'github.com' && u.pathname.startsWith(`/${GITHUB_OWNER}/${GITHUB_REPO}/`)) {
        return u.href;
      }
      if (u.protocol === 'https:' && u.hostname === 'stevsone.github.io' && u.pathname.startsWith('/StevsMedia')) {
        return u.href;
      }
    } catch {}
    return fallback;
  }

  // 1. Mount Web Brand Pill & Topbar "Скачать приложение" button
  const topbarLeft = document.querySelector('.topbar-left');
  if (topbarLeft && !document.getElementById('webBrandHomeBtn')) {
    const brandBtn = document.createElement('button');
    brandBtn.type = 'button';
    brandBtn.id = 'webBrandHomeBtn';
    brandBtn.className = 'web-brand-pill';
    brandBtn.title = 'StevsMedia Web — На главную';
    brandBtn.innerHTML = `<img src="./assets/sm-logo.svg" alt="SM"><span>StevsMedia</span><i class="web-brand-tag">WEB</i>`;
    brandBtn.onclick = () => { if (typeof setPage === 'function') setPage('home'); };
    topbarLeft.prepend(brandBtn);
  }

  const topbarRight = document.querySelector('.topbar-right');
  if (topbarRight && !document.getElementById('webDownloadNavBtn')) {
    const dlBtn = document.createElement('button');
    dlBtn.type = 'button';
    dlBtn.id = 'webDownloadNavBtn';
    dlBtn.className = 'web-download-cta';
    dlBtn.title = 'Скачать StevsMedia для macOS и Windows';
    dlBtn.innerHTML = `${DL_ICON}<span class="web-dl-label">Скачать приложение</span>`;
    dlBtn.onclick = () => openDownloadHub();
    topbarRight.prepend(dlBtn);
  }

  // Add "Скачать приложение" item into #profileMenu
  const profileMenu = document.getElementById('profileMenu');
  if (profileMenu && !profileMenu.querySelector('[data-profile-action="download-app"]')) {
    const updatesBtn = profileMenu.querySelector('[data-profile-action="updates"]');
    const item = document.createElement('button');
    item.type = 'button';
    item.dataset.profileAction = 'download-app';
    item.innerHTML = `<span>Скачать для Mac / Windows</span><span class="pm-trailing">↓</span>`;
    if (updatesBtn) updatesBtn.before(item);
    else profileMenu.prepend(item);
  }

  // 2. Mount a separate download dialog above the player.
  const downloadModal = document.createElement('div');
  downloadModal.className = 'web-download-modal';
  downloadModal.id = 'webDownloadModal';
  downloadModal.hidden = true;
  downloadModal.setAttribute('aria-hidden', 'true');
  downloadModal.innerHTML = `
    <button class="web-dl-backdrop" type="button" data-close-download aria-label="Закрыть окно загрузки"></button>
    <section class="web-dl-dialog" role="dialog" aria-modal="true" aria-labelledby="webDownloadHeading">
      <header class="web-dl-modal-heading">
        <div>
          <span class="web-dl-section-kicker">STEVSMEDIA · ВСЕ ПЛАТФОРМЫ</span>
          <h2 id="webDownloadHeading">Скачать приложение</h2>
          <p>Выбери свою систему и скачай последнюю версию.</p>
        </div>
        <div class="web-dl-heading-actions">
          <span class="web-dl-version-pill" id="webDownloadVersion">v2.3.0</span>
          <button type="button" class="web-dl-close" data-close-download aria-label="Закрыть">×</button>
        </div>
      </header>
      <div id="webDownloadRoot"></div>
      <footer class="web-dl-modal-footer"><span><i aria-hidden="true"></i> Официальные установщики StevsMedia</span><a href="${GITHUB_RELEASES}" target="_blank" rel="noopener">Все версии StevsMedia ↗</a></footer>
    </section>`;
  document.body.append(downloadModal);
  let downloadTrigger = null;

  function closeDownloadHub() {
    downloadModal.hidden = true;
    downloadModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('web-download-open');
    document.getElementById('webDownloadNavBtn')?.classList.remove('active');
    downloadTrigger?.focus?.();
  }

  downloadModal.querySelectorAll('[data-close-download]').forEach(button => {
    button.addEventListener('click', closeDownloadHub);
  });
  document.addEventListener('keydown', event => {
    if (downloadModal.hidden) return;
    if (event.key === 'Escape') {
      closeDownloadHub();
      return;
    }
    if (event.key === 'Tab') {
      const focusable = [...downloadModal.querySelectorAll('.web-dl-dialog a[href], .web-dl-dialog button:not([disabled])')];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
  });
  downloadModal.addEventListener('click', event => {
    if (event.target === downloadModal) closeDownloadHub();
  });
  const profileDownloadItem = profileMenu?.querySelector('[data-profile-action="download-app"]');
  if (profileDownloadItem) {
    profileDownloadItem.onclick = () => {
      profileMenu.hidden = true;
      openDownloadHub();
    };
  }

  let releaseInfo = {
    loaded: false,
    version: '2.3.0',
    macDmgUrl: './downloads/StevsMedia-macOS.dmg',
    macDmgAvailableLocal: false,
    macDmgSize: 0,
    macZipUrl: GITHUB_RELEASES,
    winExeUrl: GITHUB_RELEASES,
    winExeAvailableLocal: false,
    winExeSize: 0,
    winPortableUrl: GITHUB_RELEASES,
    androidApkUrl: GITHUB_RELEASES,
    androidApkAvailable: false,
    mobilePwaUrl: MOBILE_PWA,
    releasePageUrl: GITHUB_RELEASES
  };

  async function probeDownloadSources() {
    // Check local bundled installers first (instant direct download when hosted locally/on CDN)
    try {
      const macHead = await fetch('./downloads/StevsMedia-macOS.dmg', { method: 'HEAD' });
      if (macHead.ok) {
        releaseInfo.macDmgAvailableLocal = true;
        releaseInfo.macDmgUrl = './downloads/StevsMedia-macOS.dmg';
        releaseInfo.macDmgSize = Number(macHead.headers.get('content-length')) || 0;
      }
    } catch {}

    try {
      const winHead = await fetch('./downloads/StevsMedia-Windows-Setup.exe', { method: 'HEAD' });
      if (winHead.ok) {
        releaseInfo.winExeAvailableLocal = true;
        releaseInfo.winExeUrl = './downloads/StevsMedia-Windows-Setup.exe';
        releaseInfo.winExeSize = Number(winHead.headers.get('content-length')) || 0;
      }
    } catch {}

    // Also query live GitHub Releases API for latest macOS & Windows assets
    try {
      const res = await fetch(GITHUB_API, { headers: { Accept: 'application/vnd.github+json' } });
      if (res.ok) {
        const rel = await res.json();
        const ver = String(rel.tag_name || rel.name || '2.3.0').replace(/^v/i, '').trim();
        if (ver) releaseInfo.version = ver;
        if (rel.html_url) releaseInfo.releasePageUrl = rel.html_url;
        const assets = Array.isArray(rel.assets) ? rel.assets : [];
        const macDmg = assets.find(a => /universal\.dmg$/i.test(a.name || '')) || assets.find(a => /\.dmg$/i.test(a.name || ''));
        const macZip = assets.find(a => /mac\.zip$/i.test(a.name || '')) || assets.find(a => /\.zip$/i.test(a.name || ''));
        const winSetup = assets.find(a => /win.*\.exe$/i.test(a.name || '') && !/portable/i.test(a.name || '')) || assets.find(a => /\.exe$/i.test(a.name || ''));
        const winPort = assets.find(a => /portable.*\.exe$/i.test(a.name || ''));
        const androidApk = assets.find(a => /android.*\.apk$/i.test(a.name || '')) || assets.find(a => /\.apk$/i.test(a.name || ''));

        if (!releaseInfo.macDmgAvailableLocal && macDmg?.browser_download_url) {
          releaseInfo.macDmgUrl = safeReleaseUrl(macDmg.browser_download_url);
          releaseInfo.macDmgSize = Number(macDmg.size) || 0;
        }
        if (macZip?.browser_download_url) releaseInfo.macZipUrl = safeReleaseUrl(macZip.browser_download_url);
        if (!releaseInfo.winExeAvailableLocal && winSetup?.browser_download_url) {
          releaseInfo.winExeUrl = safeReleaseUrl(winSetup.browser_download_url);
          releaseInfo.winExeSize = Number(winSetup.size) || 0;
        }
        if (winPort?.browser_download_url) releaseInfo.winPortableUrl = safeReleaseUrl(winPort.browser_download_url);
        if (androidApk?.browser_download_url) {
          releaseInfo.androidApkUrl = safeReleaseUrl(androidApk.browser_download_url);
          releaseInfo.androidApkAvailable = true;
        }
      }
    } catch {}

    releaseInfo.loaded = true;
    renderDownloadHub();
  }

  function renderDownloadHub() {
    const root = document.getElementById('webDownloadRoot');
    if (!root) return;
    const os = detectOS();
    const macSizeStr = formatBytes(releaseInfo.macDmgSize) || '~286 МБ';
    const winSizeStr = formatBytes(releaseInfo.winExeSize) || 'x64 .exe';
    const macDirect = releaseInfo.macDmgAvailableLocal || /\.dmg$/i.test(releaseInfo.macDmgUrl);
    const winDirect = releaseInfo.winExeAvailableLocal || /\.exe$/i.test(releaseInfo.winExeUrl);
    const winPortableDirect = /\.exe$/i.test(releaseInfo.winPortableUrl);
    const androidDirect = releaseInfo.androidApkAvailable && /\.apk$/i.test(releaseInfo.androidApkUrl);

    root.innerHTML = `
      <div class="web-dl-wrap">
        <section class="web-dl-cards">
          <!-- macOS Card -->
          <article class="web-os-card ${os === 'macos' ? 'recommended' : ''}">
            <div class="web-os-head">
              <div class="web-os-icon-wrap">
                <span class="web-os-icon">${APPLE_ICON}</span>
                <div class="web-os-title">
                  <b>StevsMedia для macOS</b>
                  <small>Universal · Apple Silicon (M1–M4) и Intel</small>
                </div>
              </div>
              ${os === 'macos' ? '<span class="web-rec-badge">Твоя система</span>' : ''}
            </div>

            <ul class="web-os-specs">
              <li>Встроенный автономный аудиодвижок — полные треки без 30-сек обрывов</li>
              <li>Эффект матового стекла (macOS Vibrancy) и полноэкранный плеер</li>
              <li>Поддержка медиа-клавиш клавиатуры, AirPods и переноса из Spotify/Яндекса</li>
              <li>Установщик .dmg (${macSizeStr}) · macOS 12 Monterey и выше</li>
            </ul>

            <div class="web-os-actions">
              <a class="web-os-btn primary" href="${escAttr(safeReleaseUrl(releaseInfo.macDmgUrl))}" ${macDirect ? 'download="StevsMedia-macOS.dmg"' : 'target="_blank" rel="noopener noreferrer"'}>
                ${DL_ICON}
                <span>Скачать для macOS (.dmg)</span>
              </a>
              <a class="web-os-btn secondary" href="${escAttr(safeReleaseUrl(releaseInfo.macZipUrl))}" target="_blank" rel="noopener noreferrer">
                Архив .zip / Все официальные релизы ↗
              </a>
            </div>
            <p class="web-os-meta-note">Открой .dmg и перетащи StevsMedia в «Программы». Требуется macOS 12 или новее.</p>
          </article>

          <!-- Windows Card -->
          <article class="web-os-card ${os === 'windows' ? 'recommended' : ''}">
            <div class="web-os-head">
              <div class="web-os-icon-wrap">
                <span class="web-os-icon">${WINDOWS_ICON}</span>
                <div class="web-os-title">
                  <b>StevsMedia для Windows</b>
                  <small>Windows 10 / 11 · 64-bit (x64)</small>
                </div>
              </div>
              ${os === 'windows' ? '<span class="web-rec-badge">Твоя система</span>' : ''}
            </div>

            <ul class="web-os-specs">
              <li>Встроенный аудиодвижок и кнопки управления на панели задач Windows</li>
              <li>Портативная версия (Portable .exe) — запуск без установки</li>
              <li>Перенос коллекций Spotify/Яндекс, 6-полосный эквалайзер и кроссфейд</li>
              <li>Пакет Windows (${winSizeStr}) · официальная сборка StevsMedia</li>
            </ul>

            <div class="web-os-actions">
              <a class="web-os-btn ${os === 'windows' ? 'primary' : 'secondary'}" href="${escAttr(safeReleaseUrl(releaseInfo.winExeUrl))}" ${winDirect ? 'download="StevsMedia-Setup-win.exe"' : 'target="_blank" rel="noopener noreferrer"'}>
                ${DL_ICON}
                <span>${winDirect ? 'Скачать для Windows (.exe)' : 'Скачать Windows (.exe) ↗'}</span>
              </a>
              <a class="web-os-btn secondary" href="${escAttr(safeReleaseUrl(releaseInfo.winPortableUrl))}" ${winPortableDirect ? 'download="StevsMedia-Portable-win.exe"' : 'target="_blank" rel="noopener noreferrer"'}>
                ${DL_ICON}
                <span>Windows Portable · без установки</span>
              </a>
              <a class="web-os-btn secondary" href="${escAttr(safeReleaseUrl(releaseInfo.releasePageUrl))}" target="_blank" rel="noopener noreferrer">
                Открыть страницу релизов StevsMedia ↗
              </a>
            </div>
            <p class="web-os-meta-note">Setup установит приложение на компьютер. Portable запускается без установки.</p>
          </article>
        </section>

        <section class="web-mobile-downloads" aria-labelledby="webMobileDownloadTitle">
          <div class="web-mobile-heading"><span class="web-dl-section-kicker">ТЕЛЕФОНЫ И БРАУЗЕР</span><h3 id="webMobileDownloadTitle">Открой StevsMedia на своём устройстве</h3></div>
          <div class="web-mobile-cards">
            <article class="web-os-card web-mobile-card">
              <div class="web-os-head"><div class="web-os-icon-wrap"><span class="web-os-icon">${ANDROID_ICON}</span><div class="web-os-title"><b>Android</b><small>Установочный APK · Android 7 и новее</small></div></div></div>
              <p class="web-os-meta-note">Скачай официальный APK StevsMedia и подтверди установку файла.</p>
              <a class="web-os-btn ${androidDirect ? 'primary' : 'secondary'}" href="${escAttr(safeReleaseUrl(releaseInfo.androidApkUrl))}" ${androidDirect ? 'download="StevsMedia-Android-APK.apk"' : 'target="_blank" rel="noopener noreferrer"'}>${DL_ICON}<span>${androidDirect ? 'Скачать Android APK' : 'Открыть релизы StevsMedia'}</span></a>
            </article>
            <article class="web-os-card web-mobile-card">
              <div class="web-os-head"><div class="web-os-icon-wrap"><span class="web-os-icon">${PHONE_ICON}</span><div class="web-os-title"><b>iPhone и iPad</b><small>Установка через Safari · PWA</small></div></div></div>
              <p class="web-os-meta-note">Открой мобильную версию в Safari, нажми «Поделиться» и выбери «На экран Домой».</p>
              <a class="web-os-btn primary" href="${escAttr(safeReleaseUrl(releaseInfo.mobilePwaUrl, MOBILE_PWA))}" target="_blank" rel="noopener noreferrer">Открыть мобильное приложение ↗</a>
            </article>
            <article class="web-os-card web-mobile-card">
              <div class="web-os-head"><div class="web-os-icon-wrap"><span class="web-os-icon">WEB</span><div class="web-os-title"><b>Браузер</b><small>Windows, Mac, Linux и мобильные браузеры</small></div></div></div>
              <p class="web-os-meta-note">Запускай музыкальный плеер сразу, без скачивания и установки.</p>
              <a class="web-os-btn secondary" href="https://stevsone.github.io/StevsMedia/" target="_blank" rel="noopener noreferrer">Открыть веб-плеер ↗</a>
            </article>
          </div>
        </section>
      </div>`;

    const versionBadge = document.getElementById('webDownloadVersion');
    if (versionBadge) versionBadge.textContent = `v${releaseInfo.version}`;
  }

  function openDownloadHub() {
    downloadTrigger = profileMenu?.contains(document.activeElement)
      ? document.getElementById('profileButton')
      : document.activeElement;
    renderDownloadHub();
    downloadModal.hidden = false;
    downloadModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('web-download-open');
    document.getElementById('webDownloadNavBtn')?.classList.add('active');
    downloadModal.querySelector('.web-dl-close')?.focus();
  }
  window.openDownloadHub = openDownloadHub;

  // Browser-native Fullscreen API support when clicking fullscreen player button
  const fsBtn = document.getElementById('fullscreenButton');
  fsBtn?.addEventListener('click', () => {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  });
  const fsCloseBtn = document.getElementById('fsCloseBtn') || document.getElementById('fsExitBtn');
  fsCloseBtn?.addEventListener('click', () => {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });

  // Keep old download deep links useful by opening the new dialog.
  const params = new URLSearchParams(window.location.search);
  if (params.get('page') === 'download' || /\/download(?:\.html)?$/i.test(window.location.pathname)) {
    setTimeout(openDownloadHub, 80);
  }

  probeDownloadSources();
})();
