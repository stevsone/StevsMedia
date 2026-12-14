(() => {
  'use strict';

  const STORAGE_KEY = 'stevsmedia-watch-v1';
  const OFFLINE_AUDIO_CACHE = 'stevsmedia-watch-offline-v1';
  const PAGE_NAMES = ['Плеер', 'Медиатека', 'Connect', 'Часы'];
  const RING_CIRCUMFERENCE = 245.04;

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  const FALLBACK_TRACKS = [
    { id: 'bones-hdmi', title: 'HDMI', artist: 'BONES', cover: '../assets/weekly-discoveries-cover.jpg', durationSec: 139, src: '' },
    { id: 'qmiir-gta', title: 'GTA', artist: 'QMIIR', cover: '../assets/release-radar-cover.jpg', durationSec: 128, src: '' },
    { id: 'bones-ctrlaltdelete', title: 'CtrlAltDelete', artist: 'BONES', cover: '../assets/favorites-cover.jpg', durationSec: 145, src: '' },
  ];

  function resolveRelativeAsset(rel, fallback) {
    if (!rel) return fallback;
    const str = String(rel).trim();
    if (/^https?:\/\//i.test(str) || str.startsWith('data:')) return str;
    return `../${str.replace(/^\.\//, '')}`;
  }

  function loadCatalog() {
    try {
      const raw = window.BONES_IMPORTED_TRACKS || window.BONES_CATALOG || [];
      if (Array.isArray(raw) && raw.length > 0) {
        return raw.map((item, idx) => ({
          id: String(item.id || `track-${idx}`),
          title: String(item.title || 'Трек'),
          artist: String(item.artist || 'BONES'),
          cover: resolveRelativeAsset(item.cover, '../assets/weekly-discoveries-cover.jpg'),
          durationSec: Number(item.duration || item.durationSec) || 150,
          src: item.file
            ? resolveRelativeAsset(`assets/audio/${String(item.file).replace(/^\/+/, '')}`, '')
            : resolveRelativeAsset(item.src, ''),
        }));
      }
    } catch {}
    return FALLBACK_TRACKS;
  }

  const allTracks = loadCatalog();
  const state = {
    queue: allTracks,
    index: 0,
    playing: false,
    progressSec: 26,
    volume: 0.8,
    favorites: new Set(),
    offlineIds: new Set(),
    online: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
    page: 0,
    activeDevice: 'watch',
    activeDeviceLabel: 'Часы',
    accent: '#e11d48',
    privateMode: false,
    aod: false,
  };
  const offlineBlobUrls = new Map();

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (Array.isArray(saved.favorites)) saved.favorites.forEach((id) => state.favorites.add(id));
    if (Array.isArray(saved.offlineIds)) saved.offlineIds.forEach((id) => state.offlineIds.add(id));
    if (typeof saved.accent === 'string' && /^#[0-9a-f]{6}$/i.test(saved.accent)) state.accent = saved.accent;
    if (typeof saved.volume === 'number') state.volume = Math.max(0.1, Math.min(1, saved.volume));
    if (typeof saved.privateMode === 'boolean') state.privateMode = saved.privateMode;
  } catch {}

  function persist() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          favorites: [...state.favorites],
          offlineIds: [...state.offlineIds],
          accent: state.accent,
          volume: state.volume,
          privateMode: state.privateMode,
        })
      );
    } catch {}
  }

  const audio = document.getElementById('watchAudio');
  const watchOled = document.getElementById('watchOled');
  const watchClock = document.getElementById('watchClock');
  const watchPageLabel = document.getElementById('watchPageLabel');
  const npTitle = document.getElementById('npTitle');
  const npArtist = document.getElementById('npArtist');
  const npCoverMini = document.getElementById('npCoverMini');
  const wPlayIcon = document.getElementById('wPlayIcon');
  const wProgressArc = document.getElementById('wProgressArc');
  const wLikeBtn = document.getElementById('wLikeBtn');
  const wVolPct = document.getElementById('wVolPct');
  const wActiveDeviceName = document.getElementById('wActiveDeviceName');
  const wFavCountLabel = document.getElementById('wFavCountLabel');
  const wOfflineCountLabel = document.getElementById('wOfflineCountLabel');
  const wBonesCountLabel = document.getElementById('wBonesCountLabel');
  const wOfflineSaveBtn = document.getElementById('wOfflineSaveBtn');
  const wOfflineBtnTitle = document.getElementById('wOfflineBtnTitle');
  const wOfflineBtnBadge = document.getElementById('wOfflineBtnBadge');
  const watchConnectDot = document.getElementById('watchConnectDot');
  const wCompTrack = document.getElementById('wCompTrack');
  const watchToast = document.getElementById('watchToast');
  const wPrivateToggle = document.getElementById('wPrivateToggle');
  const wAodToggle = document.getElementById('wAodToggle');

  let toastTimer = null;
  function showWatchToast(msg) {
    if (!watchToast) return;
    watchToast.textContent = msg;
    watchToast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => watchToast.classList.remove('show'), 1800);
  }

  function hexToGlow(hex) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16) || 225;
    const g = parseInt(clean.slice(2, 4), 16) || 29;
    const b = parseInt(clean.slice(4, 6), 16) || 72;
    return `rgba(${r}, ${g}, ${b}, 0.44)`;
  }

  function applyAccent(hex) {
    state.accent = hex;
    document.documentElement.style.setProperty('--w-accent', hex);
    document.documentElement.style.setProperty('--w-accent-glow', hexToGlow(hex));
    document.querySelectorAll('.w-swatch').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.hex === hex);
    });
    persist();
  }

  function currentTrack() {
    return state.queue[state.index] || allTracks[0];
  }

  function renderPlayer() {
    const tr = currentTrack();
    if (!tr) return;
    if (npTitle) npTitle.textContent = tr.title;
    if (npArtist) npArtist.textContent = tr.artist;
    if (wCompTrack) wCompTrack.textContent = `${tr.artist} — ${tr.title}`;
    if (npCoverMini && tr.cover) {
      npCoverMini.style.backgroundImage = `url("${tr.cover.replace(/"/g, '%22')}")`;
    }
    if (wPlayIcon) {
      wPlayIcon.innerHTML = state.playing
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4.4" height="15" rx="1.4" fill="currentColor"/><rect x="13.6" y="4.5" width="4.4" height="15" rx="1.4" fill="currentColor"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 4.8v14.4a.8.8 0 0 0 1.22.68l11.4-7.2a.8.8 0 0 0 0-1.36l-11.4-7.2A.8.8 0 0 0 7.5 4.8Z" fill="currentColor"/></svg>';
    }
    if (wLikeBtn) {
      wLikeBtn.classList.toggle('liked', state.favorites.has(tr.id));
    }
    if (wFavCountLabel) {
      wFavCountLabel.textContent = `${state.favorites.size} сохранённых`;
    }
    if (wOfflineCountLabel) {
      wOfflineCountLabel.textContent = `${state.offlineIds.size} треков · без сети`;
    }
    if (wBonesCountLabel) {
      const bonesCount = allTracks.filter((t) => /bones/i.test(t.artist)).length;
      wBonesCountLabel.textContent = `TeamSESH · ${bonesCount} треков`;
    }
    if (wOfflineBtnTitle && wOfflineBtnBadge) {
      const cached = state.offlineIds.has(tr.id);
      wOfflineBtnTitle.textContent = cached ? 'Трек сохранён офлайн' : 'Скачать трек офлайн';
      wOfflineBtnBadge.textContent = cached ? '✓' : '↓';
      wOfflineBtnBadge.classList.toggle('is-saved', cached);
    }
    if (watchConnectDot) {
      watchConnectDot.classList.toggle('is-offline', !state.online);
    }
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: tr.title,
          artist: tr.artist,
          album: 'StevsMedia Watch',
          artwork: tr.cover ? [{ src: tr.cover, sizes: '512x512', type: 'image/jpeg' }] : [],
        });
        navigator.mediaSession.playbackState = state.playing ? 'playing' : 'paused';
      } catch {}
    }
    if (wVolPct) {
      wVolPct.textContent = `${Math.round(state.volume * 100)}%`;
    }
    if (wActiveDeviceName) {
      wActiveDeviceName.textContent = state.online ? state.activeDeviceLabel : 'Офлайн';
    }
    updateRing();
  }

  async function resolveWatchAudioSrc(tr) {
    if (!tr || !tr.src) return '';
    if (offlineBlobUrls.has(tr.id)) return offlineBlobUrls.get(tr.id);
    if (state.offlineIds.has(tr.id) && 'caches' in window) {
      try {
        const cache = await caches.open(OFFLINE_AUDIO_CACHE);
        const hit = await cache.match(tr.src);
        if (hit) {
          const blob = await hit.blob();
          const url = URL.createObjectURL(blob);
          offlineBlobUrls.set(tr.id, url);
          return url;
        }
      } catch {}
    }
    return tr.src;
  }

  async function toggleCurrentTrackOffline() {
    const tr = currentTrack();
    if (!tr || !tr.src) {
      showWatchToast('Аудио недоступно');
      return;
    }
    if (state.offlineIds.has(tr.id)) {
      state.offlineIds.delete(tr.id);
      if ('caches' in window) {
        try {
          const cache = await caches.open(OFFLINE_AUDIO_CACHE);
          await cache.delete(tr.src);
        } catch {}
      }
      if (offlineBlobUrls.has(tr.id)) {
        try { URL.revokeObjectURL(offlineBlobUrls.get(tr.id)); } catch {}
        offlineBlobUrls.delete(tr.id);
      }
      persist();
      renderPlayer();
      showWatchToast('Офлайн-копия удалена');
      return;
    }
    if (!state.online) {
      showWatchToast('Нужен интернет для скачивания');
      return;
    }
    showWatchToast('⏳ Сохраняю офлайн…');
    try {
      const resp = await fetch(tr.src);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      if ('caches' in window) {
        const cache = await caches.open(OFFLINE_AUDIO_CACHE);
        await cache.put(tr.src, resp.clone());
      }
      const blob = await resp.blob();
      offlineBlobUrls.set(tr.id, URL.createObjectURL(blob));
      state.offlineIds.add(tr.id);
      persist();
      renderPlayer();
      showWatchToast(`✓ Офлайн: ${tr.title}`);
    } catch {
      showWatchToast('Не удалось скачать офлайн');
    }
  }

  function updateRing() {
    const tr = currentTrack();
    const dur = (audio && Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : tr?.durationSec) || 150;
    const pos = audio && audio.src && !audio.paused ? audio.currentTime : state.progressSec;
    const pct = Math.max(0, Math.min(1, pos / dur));
    if (wProgressArc) {
      wProgressArc.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - pct));
    }
  }

  async function loadAndPlay(shouldPlay) {
    const tr = currentTrack();
    if (!tr) return;
    if (shouldPlay && !state.online && !state.offlineIds.has(tr.id)) {
      state.playing = false;
      if (audio) audio.pause();
      renderPlayer();
      showWatchToast('Офлайн: трек не скачан');
      return;
    }
    state.progressSec = 0;
    if (audio) {
      audio.volume = state.volume;
      if (tr.src) {
        const playable = await resolveWatchAudioSrc(tr);
        if (audio.dataset.trackId !== tr.id || audio.src !== playable) {
          audio.src = playable;
          audio.dataset.trackId = tr.id;
        }
        if (shouldPlay && state.activeDevice === 'watch') {
          audio.play().catch(() => {});
        } else {
          audio.pause();
        }
      } else {
        audio.pause();
      }
    }
    state.playing = shouldPlay;
    renderPlayer();
  }

  async function togglePlay() {
    const tr = currentTrack();
    if (!tr) return;
    const nextPlaying = !state.playing;
    if (nextPlaying && !state.online && !state.offlineIds.has(tr.id)) {
      showWatchToast('Офлайн: открой «Скачано офлайн»');
      return;
    }
    state.playing = nextPlaying;
    if (audio && tr.src && state.activeDevice === 'watch') {
      const playable = await resolveWatchAudioSrc(tr);
      if (audio.dataset.trackId !== tr.id || audio.src !== playable) {
        audio.src = playable;
        audio.dataset.trackId = tr.id;
      }
      audio.volume = state.volume;
      if (state.playing) audio.play().catch(() => {});
      else audio.pause();
    }
    renderPlayer();
  }

  function stepTrack(delta) {
    if (!state.queue.length) return;
    state.index = (state.index + delta + state.queue.length) % state.queue.length;
    loadAndPlay(true);
    showWatchToast(currentTrack().title);
  }

  function goToPage(idx) {
    const total = PAGE_NAMES.length;
    state.page = ((idx % total) + total) % total;
    document.querySelectorAll('.watch-page').forEach((el) => {
      el.classList.toggle('active', Number(el.dataset.page) === state.page);
    });
    document.querySelectorAll('.w-dot').forEach((dot) => {
      dot.classList.toggle('active', Number(dot.dataset.dot) === state.page);
    });
    if (watchPageLabel) watchPageLabel.textContent = PAGE_NAMES[state.page];
  }

  function adjustVolume(delta) {
    state.volume = Math.max(0.05, Math.min(1, Math.round((state.volume + delta) * 20) / 20));
    if (audio) audio.volume = state.volume;
    persist();
    renderPlayer();
    showWatchToast(`Громкость ${Math.round(state.volume * 100)}%`);
  }

  function updateClock() {
    if (!watchClock) return;
    const now = new Date();
    watchClock.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  // Bind controls
  document.getElementById('wPlayBtn')?.addEventListener('click', togglePlay);
  document.getElementById('wPrevBtn')?.addEventListener('click', () => stepTrack(-1));
  document.getElementById('wNextBtn')?.addEventListener('click', () => stepTrack(1));
  document.getElementById('hwActionBtn')?.addEventListener('click', () => stepTrack(1));
  document.getElementById('hwSideBtn')?.addEventListener('click', () => goToPage(state.page + 1));
  document.getElementById('hwCrown')?.addEventListener('click', () => adjustVolume(0.1));
  document.getElementById('watchPageTitle')?.addEventListener('click', () => goToPage(state.page + 1));
  document.getElementById('wDeviceChip')?.addEventListener('click', () => goToPage(2));
  document.getElementById('wVolBtn')?.addEventListener('click', () => {
    const nextVol = state.volume >= 0.95 ? 0.2 : state.volume + 0.2;
    state.volume = Math.min(1, Math.round(nextVol * 10) / 10);
    if (audio) audio.volume = state.volume;
    persist();
    renderPlayer();
    showWatchToast(`Громкость ${Math.round(state.volume * 100)}%`);
  });

  wLikeBtn?.addEventListener('click', () => {
    const tr = currentTrack();
    if (!tr) return;
    if (state.favorites.has(tr.id)) {
      state.favorites.delete(tr.id);
      showWatchToast('Удалено из любимых');
    } else {
      state.favorites.add(tr.id);
      showWatchToast('Добавлено в любимые');
    }
    persist();
    renderPlayer();
  });

  document.querySelectorAll('.w-dot').forEach((dot) => {
    dot.addEventListener('click', () => goToPage(Number(dot.dataset.dot || 0)));
  });

  // Hardware Form-Factor Switcher (Apple Watch Ultra / S10 / Wear OS Round / Fullscreen)
  document.querySelectorAll('.hw-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const hw = tab.dataset.hw || 'apple-ultra';
      document.body.className = `mode-${hw}`;
      document.querySelectorAll('.hw-tab').forEach((t) => t.classList.toggle('active', t === tab));
    });
  });

  // Library quick picks + 5 Vibe Stations + Offline
  const WATCH_STATION_KEYWORDS = {
    running: ['speed', 'turbo', 'run', 'fast', 'drift', 'montagem', 'brasil', 'sped', 'qmiir'],
    workout: ['phonk', 'hard', 'dark', 'trap', 'bass', 'rage', 'montagem', 'qmiir', 'xavier'],
    vibe: ['night', 'rain', 'vibe', 'dream', 'cloud', 'slowed', 'smoke', 'bones'],
    stream: ['hdmi', 'ctrlaltdelete', 'sodium', 'gta', 'phonk', 'cyber', 'beat'],
    chill: ['chill', 'burden', 'withered', 'acoustic', 'calm', 'soft', 'bones'],
  };

  document.querySelectorAll('#watchLibraryList .w-list-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      const col = btn.dataset.collection || '';
      let subset = allTracks;
      if (col === 'offline') {
        subset = allTracks.filter((t) => state.offlineIds.has(t.id));
        if (!subset.length) {
          showWatchToast('Скачай трек в Настройках часов ↓');
          return;
        }
      } else if (col === 'favorites') {
        subset = allTracks.filter((t) => state.favorites.has(t.id));
        if (!subset.length) {
          showWatchToast('Сначала лайкни трек ♥');
          return;
        }
      } else if (col.startsWith('station:')) {
        const sid = col.slice('station:'.length);
        const kws = WATCH_STATION_KEYWORDS[sid] || [];
        subset = [...allTracks]
          .map((t, idx) => {
            const hay = `${t.title} ${t.artist}`.toLowerCase();
            const score = kws.reduce((acc, kw) => acc + (hay.includes(kw) ? 10 : 0), 0);
            return { t, score, tie: ((idx * 2654435761 + sid.charCodeAt(0) * 31) >>> 0) % 100 };
          })
          .sort((a, b) => b.score - a.score || a.tie - b.tie)
          .slice(0, 50)
          .map((x) => x.t);
      } else if (col === 'bones') {
        subset = allTracks.filter((t) => /bones/i.test(t.artist));
      } else if (col === 'qmiir') {
        subset = allTracks.filter((t) => /qmiir/i.test(t.artist));
      } else if (col === 'xavier') {
        subset = allTracks.filter((t) => /xavier/i.test(t.artist));
      } else if (col === 'radar') {
        subset = allTracks.slice(0, 20);
      }
      state.queue = subset.length ? subset : allTracks;
      state.index = 0;
      goToPage(0);
      void loadAndPlay(true);
      showWatchToast(`Играет: ${btn.querySelector('strong')?.textContent || 'Микс'}`);
    });
  });

  wOfflineSaveBtn?.addEventListener('click', () => {
    void toggleCurrentTrackOffline();
  });

  window.addEventListener('offline', () => {
    state.online = false;
    const tr = currentTrack();
    if (state.playing && tr && !state.offlineIds.has(tr.id)) {
      state.playing = false;
      audio?.pause();
      showWatchToast('Офлайн: доступны скачанные треки');
    } else {
      showWatchToast('Офлайн-режим часов');
    }
    renderPlayer();
  });
  window.addEventListener('online', () => {
    state.online = true;
    showWatchToast('Онлайн · синхронизация');
    renderPlayer();
  });

  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', () => { if (!state.playing) void togglePlay(); });
      navigator.mediaSession.setActionHandler('pause', () => { if (state.playing) void togglePlay(); });
      navigator.mediaSession.setActionHandler('previoustrack', () => stepTrack(-1));
      navigator.mediaSession.setActionHandler('nexttrack', () => stepTrack(1));
    } catch {}
  }

  // StevsMedia Connect Device Switcher
  document.querySelectorAll('#watchConnectList .w-device-row').forEach((row) => {
    row.addEventListener('click', () => {
      const dev = row.dataset.device || 'watch';
      const labelMap = {
        watch: 'Часы',
        iphone: 'iPhone',
        android: 'Android',
        ipad: 'iPad',
        macbook: 'MacBook',
        windows: 'Windows',
      };
      state.activeDevice = dev;
      state.activeDeviceLabel = labelMap[dev] || 'Часы';
      document.querySelectorAll('#watchConnectList .w-device-row').forEach((el) => {
        const active = el === row;
        el.classList.toggle('active', active);
        const check = el.querySelector('.w-dev-check');
        if (check) check.textContent = active ? '●' : '○';
      });
      if (dev !== 'watch' && audio) audio.pause();
      renderPlayer();
      goToPage(0);
      showWatchToast(`Connect: ${state.activeDeviceLabel}`);
    });
  });

  // Accent swatches
  document.querySelectorAll('#watchSwatches .w-swatch').forEach((sw) => {
    sw.addEventListener('click', () => {
      if (sw.dataset.hex) applyAccent(sw.dataset.hex);
      showWatchToast('Акцент обновлён');
    });
  });

  // Glossy Watch toggles
  if (wPrivateToggle) {
    wPrivateToggle.setAttribute('aria-checked', String(state.privateMode));
    wPrivateToggle.addEventListener('click', () => {
      state.privateMode = !state.privateMode;
      wPrivateToggle.setAttribute('aria-checked', String(state.privateMode));
      persist();
      showWatchToast(state.privateMode ? 'Приватный режим (6 ч)' : 'Приватный режим выкл.');
    });
  }

  if (wAodToggle) {
    wAodToggle.addEventListener('click', () => {
      state.aod = !state.aod;
      wAodToggle.setAttribute('aria-checked', String(state.aod));
      watchOled?.classList.toggle('aod-on', state.aod);
      showWatchToast(state.aod ? 'Always-On OLED вкл.' : 'Яркий OLED');
    });
  }

  // Horizontal swipe gestures on Watch OLED
  let touchStartX = 0;
  let touchStartY = 0;
  watchOled?.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0]?.clientX || 0;
    touchStartY = e.touches[0]?.clientY || 0;
  }, { passive: true });
  watchOled?.addEventListener('touchend', (e) => {
    const dx = (e.changedTouches[0]?.clientX || 0) - touchStartX;
    const dy = (e.changedTouches[0]?.clientY || 0) - touchStartY;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      goToPage(state.page + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  // Digital Crown / Mouse Wheel Volume on Player page
  watchOled?.addEventListener('wheel', (e) => {
    if (state.page !== 0) return;
    e.preventDefault();
    adjustVolume(e.deltaY < 0 ? 0.05 : -0.05);
  }, { passive: false });

  // Live progress tick
  setInterval(() => {
    if (!state.playing) return;
    const tr = currentTrack();
    if (!audio || !audio.src || audio.paused) {
      state.progressSec += 0.5;
      if (state.progressSec >= (tr?.durationSec || 150)) {
        stepTrack(1);
        return;
      }
    }
    updateRing();
  }, 500);

  audio?.addEventListener('ended', () => stepTrack(1));

  updateClock();
  setInterval(updateClock, 15000);
  applyAccent(state.accent);
  renderPlayer();
})();
