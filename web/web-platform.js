/* ============================================================================
 * StevsMedia Web Platform — Browser Mode, Fullscreen API & macOS/Windows Hub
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

  const APPLE_ICON = `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M16.37 1.97c0 1.14-.42 2.22-1.14 3.04-.75.85-1.96 1.51-3.15 1.42-.14-1.1.4-2.26 1.1-3.02.77-.84 2.04-1.46 3.19-1.44zm3.56 15.17c-.53 1.17-.78 1.69-1.47 2.72-.96 1.44-2.31 3.24-3.98 3.25-1.49.02-1.88-.96-3.9-.95-2.02.01-2.45.97-3.94.95-1.67-.01-2.95-1.63-3.91-3.07-2.68-4.08-2.96-8.87-1.31-11.41 1.18-1.81 3.04-2.87 4.79-2.87 1.78 0 2.9.98 4.37.98 1.43 0 2.3-.98 4.36-.98 1.56 0 3.21.85 4.38 2.31-3.85 2.11-3.23 7.62.61 9.07z"/></svg>`;
  const WINDOWS_ICON = `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3 5.55 10.95 4.4v7.15H3V5.55Zm8.95-1.29L21 3v8.55h-9.05V4.26ZM3 12.55h7.95v7.1L3 18.55v-6Zm8.95 0H21V21l-9.05-1.26v-7.19Z"/></svg>`;
  const DL_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-4.5-4.5L12 15l4.5-4.5M4 19h16"></path></svg>`;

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

  let deferredPwaPrompt = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPwaPrompt = e;
    const pwaBtn = document.getElementById('webPwaInstallBtn');
    if (pwaBtn) pwaBtn.hidden = false;
  });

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
    dlBtn.dataset.page = 'download';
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
    item.onclick = () => {
      profileMenu.hidden = true;
      openDownloadHub();
    };
    if (updatesBtn) updatesBtn.before(item);
    else profileMenu.prepend(item);
  }

  // 2. Mount the download hub directly into the home feed.
  const homePage = document.getElementById('page-home');
  if (homePage && !document.getElementById('webDownloadSection')) {
    const section = document.createElement('section');
    section.className = 'web-dl-home-section';
    section.id = 'webDownloadSection';
    section.setAttribute('aria-labelledby', 'webDownloadHeading');
    section.innerHTML = `
      <div class="web-dl-section-heading">
        <div>
          <span class="web-dl-section-kicker">STEVSMEDIA DESKTOP</span>
          <h2 id="webDownloadHeading">Установи StevsMedia</h2>
          <p>Загрузи приложение для своего компьютера — музыка и плеер всегда под рукой.</p>
        </div>
        <span class="web-dl-live-badge"><i aria-hidden="true"></i> Последняя версия</span>
      </div>
      <div id="webDownloadRoot"></div>`;
    homePage.appendChild(section);
  }

  let releaseInfo = {
    loaded: false,
    version: '1.1.0',
    macDmgUrl: './downloads/StevsMedia-macOS.dmg',
    macDmgAvailableLocal: false,
    macDmgSize: 0,
    macZipUrl: GITHUB_RELEASES,
    winExeUrl: GITHUB_RELEASES,
    winExeAvailableLocal: false,
    winExeSize: 0,
    winPortableUrl: GITHUB_RELEASES,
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
        const ver = String(rel.tag_name || rel.name || '1.1.0').replace(/^v/i, '').trim();
        if (ver) releaseInfo.version = ver;
        if (rel.html_url) releaseInfo.releasePageUrl = rel.html_url;
        const assets = Array.isArray(rel.assets) ? rel.assets : [];
        const macDmg = assets.find(a => /universal\.dmg$/i.test(a.name || '')) || assets.find(a => /\.dmg$/i.test(a.name || ''));
        const macZip = assets.find(a => /mac\.zip$/i.test(a.name || '')) || assets.find(a => /\.zip$/i.test(a.name || ''));
        const winSetup = assets.find(a => /win.*\.exe$/i.test(a.name || '') && !/portable/i.test(a.name || '')) || assets.find(a => /\.exe$/i.test(a.name || ''));
        const winPort = assets.find(a => /portable.*\.exe$/i.test(a.name || ''));

        if (!releaseInfo.macDmgAvailableLocal && macDmg?.browser_download_url) {
          releaseInfo.macDmgUrl = macDmg.browser_download_url;
          releaseInfo.macDmgSize = Number(macDmg.size) || 0;
        }
        if (macZip?.browser_download_url) releaseInfo.macZipUrl = macZip.browser_download_url;
        if (!releaseInfo.winExeAvailableLocal && winSetup?.browser_download_url) {
          releaseInfo.winExeUrl = winSetup.browser_download_url;
          releaseInfo.winExeSize = Number(winSetup.size) || 0;
        }
        if (winPort?.browser_download_url) releaseInfo.winPortableUrl = winPort.browser_download_url;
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

    root.innerHTML = `
      <div class="web-dl-wrap">
        <section class="web-dl-hero">
          <div class="web-dl-hero-brand">
            <img src="./assets/sm-logo.svg" alt="SM">
            <span class="web-dl-version-pill">StevsMedia Desktop · v${releaseInfo.version}</span>
          </div>
          <h1>Слушай в браузере или скачай StevsMedia на компьютер</h1>
          <p>Нативное приложение для macOS и Windows с мгновенным откликом, глобальными медиа-клавишами, 6-полосным Web Audio эквалайзером, офлайн-кешем и мини-плеером в строке меню.</p>
          <div class="web-dl-hero-actions">
            <button type="button" class="web-os-btn primary" id="webBackToMusicBtn">▶ К музыкальному плееру</button>
            <button type="button" class="web-os-btn secondary" id="webPwaInstallBtn" ${deferredPwaPrompt ? '' : 'hidden'}>Установить как веб-приложение (PWA)</button>
          </div>
        </section>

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
              <li>Нативный мини-плеер в верхнем Menu Bar macOS</li>
              <li>Эффект матового стекла (macOS Vibrancy) и полноэкранный плеер</li>
              <li>Поддержка медиа-клавиш клавиатуры и AirPods</li>
              <li>Установщик .dmg (${macSizeStr}) · macOS 12 Monterey и выше</li>
            </ul>

            <div class="web-os-actions">
              <a class="web-os-btn primary" href="${releaseInfo.macDmgUrl}" ${macDirect ? 'download="StevsMedia-macOS.dmg"' : 'target="_blank" rel="noopener"'}>
                ${DL_ICON}
                <span>Скачать для macOS (.dmg)</span>
              </a>
              <a class="web-os-btn secondary" href="${releaseInfo.macZipUrl}" target="_blank" rel="noopener">
                Архив .zip / Все релизы на GitHub ↗
              </a>
            </div>
            <p class="web-os-meta-note">Открой <code>.dmg</code> и перетащи StevsMedia в папку <b>Программы</b>. Если macOS попросит подтверждение первого запуска: ПКМ → Открыть.</p>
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
              <li>Классический установщик Setup (.exe) с ярлыком на рабочем столе</li>
              <li>Портативная версия (Portable .exe) — запуск без установки</li>
              <li>Аппаратное ускорение, 6-полосный эквалайзер и кроссфейд</li>
              <li>Пакет Windows (${winSizeStr}) · автосборка через GitHub Releases</li>
            </ul>

            <div class="web-os-actions">
              <a class="web-os-btn ${os === 'windows' ? 'primary' : 'secondary'}" href="${releaseInfo.winExeUrl}" ${winDirect ? 'download="StevsMedia-Setup-win.exe"' : 'target="_blank" rel="noopener"'}>
                ${DL_ICON}
                <span>${winDirect ? 'Скачать для Windows (.exe)' : 'Скачать Windows (.exe) с GitHub ↗'}</span>
              </a>
              <a class="web-os-btn secondary" href="${releaseInfo.winPortableUrl}" ${winPortableDirect ? 'download="StevsMedia-Portable-win.exe"' : 'target="_blank" rel="noopener"'}>
                ${DL_ICON}
                <span>Windows Portable · без установки</span>
              </a>
              <a class="web-os-btn secondary" href="${releaseInfo.releasePageUrl}" target="_blank" rel="noopener">
                Открыть страницу релизов GitHub ↗
              </a>
            </div>
            <p class="web-os-meta-note">Setup установит приложение на компьютер. Portable запускается без установки.</p>
          </article>
        </section>

        <section class="web-dl-footer-grid">
          <article class="web-dl-mini-card">
            <b>Вся библиотека уже в браузере</b>
            <p>150+ треков BONES по альбомам, Открытия недели, Montagem, Фрагменты, Эквалайзер и настройки — всё работает прямо на сайте без установки.</p>
          </article>
          <article class="web-dl-mini-card">
            <b>Единый аккаунт и настройки</b>
            <p>Вход через Google, свой цвет акцента, масштаб интерфейса, приватный режим и плейлисты сохраняются прямо в твоём профиле.</p>
          </article>
          <article class="web-dl-mini-card">
            <b>Высокое качество звука</b>
            <p>Прямой поток с поддержкой мгновенной перемотки (HTTP Byte-Range), плавного кроссфейда и 6-полосного Web Audio эквалайзера.</p>
          </article>
        </section>
      </div>`;

    root.querySelector('#webBackToMusicBtn')?.addEventListener('click', () => {
      document.querySelector('.main-area')?.scrollTo({ top: 0, behavior: 'smooth' });
    });

    root.querySelector('#webPwaInstallBtn')?.addEventListener('click', async () => {
      if (!deferredPwaPrompt) return;
      deferredPwaPrompt.prompt();
      await deferredPwaPrompt.userChoice;
      deferredPwaPrompt = null;
      renderDownloadHub();
    });
  }

  function openDownloadHub() {
    const alreadyHome = document.getElementById('page-home')?.classList.contains('active');
    if (!alreadyHome && typeof setPage === 'function') setPage('home');
    const navBtn = document.getElementById('webDownloadNavBtn');
    navBtn?.classList.add('active');
    window.setTimeout(() => {
      document.getElementById('webDownloadSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, alreadyHome ? 0 : 320);
  }
  window.openDownloadHub = openDownloadHub;

  // Browser-native Fullscreen API support when clicking fullscreen player button
  const fsBtn = document.getElementById('fullscreenButton');
  fsBtn?.addEventListener('click', () => {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  });
  const fsCloseBtn = document.getElementById('fsCloseBtn');
  fsCloseBtn?.addEventListener('click', () => {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });

  // Keep old download deep links useful by scrolling to the home section.
  const params = new URLSearchParams(window.location.search);
  if (params.get('page') === 'download') {
    setTimeout(openDownloadHub, 80);
  }

  renderDownloadHub();
  probeDownloadSources();
})();
