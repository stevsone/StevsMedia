/* ============================================================================
 * StevsMedia — Midnight Glass Concept (Matching Reference Shots 1–5)
 * ============================================================================ */
(() => {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const fmtDur = sec => {
    if (typeof sec === 'string' && sec.includes(':')) return sec;
    const n = Number(sec);
    if (!Number.isFinite(n) || n <= 0) return '0:00';
    return `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
  };

  /* -------------------------------------------------------------------------
   * 1. LIVE ACCENT COLOR, THEME MODE & GLASS EFFECT ENGINE
   * ------------------------------------------------------------------------- */
  const ACCENT_KEY = 'stevsmedia-accent-v2';
  const THEME_KEY = 'stevsmedia-theme-v2';
  const GLASS_KEY = 'stevsmedia-glass-v2';
  const VALID_ACCENTS = ['#e11d48', '#8b5cf6', '#38bdf8', '#10b981', '#f59e0b', '#f97316', '#e4e6eb'];
  let currentRawAccent = '#e11d48';

  function parseHexRgb(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    if (!/^[0-9a-f]{6}$/i.test(clean)) return { r: 225, g: 29, b: 72 };
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }

  function relLuminance({ r, g, b }) {
    const lin = [r, g, b].map(v => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  }

  function toHex({ r, g, b }) {
    const ch = n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
    return `#${ch(r)}${ch(g)}${ch(b)}`;
  }

  function resolveAccentTokens(rawHex, mode) {
    const rgb = parseHexRgb(rawHex);
    const L = relLuminance(rgb);
    const spread = Math.max(rgb.r, rgb.g, rgb.b) - Math.min(rgb.r, rgb.g, rgb.b);
    if (mode === 'light') {
      let uiHex = rawHex;
      let uiRgb = rgb;
      // If light/platinum or overly bright accent is selected on light theme, ensure >= 4.5:1 WCAG AA vs white
      if (spread < 38 && L > 0.36) {
        uiHex = '#334155';
        uiRgb = { r: 51, g: 65, b: 85 };
      } else if (L > 0.22) {
        let factor = 0.85;
        while (factor > 0.18) {
          const candidate = { r: rgb.r * factor, g: rgb.g * factor, b: rgb.b * factor };
          if ((1.05) / (relLuminance(candidate) + 0.05) >= 4.6) {
            uiRgb = candidate;
            uiHex = toHex(candidate);
            break;
          }
          factor -= 0.05;
        }
      }
      return {
        uiAccent: uiHex,
        soft: `rgba(${Math.round(uiRgb.r)}, ${Math.round(uiRgb.g)}, ${Math.round(uiRgb.b)}, 0.14)`,
        glow: `rgba(${Math.round(uiRgb.r)}, ${Math.round(uiRgb.g)}, ${Math.round(uiRgb.b)}, 0.28)`,
        onAccent: '#ffffff',
      };
    }
    return {
      uiAccent: rawHex,
      soft: `${rawHex}38`,
      glow: `${rawHex}88`,
      onAccent: L > 0.45 ? '#0b0d14' : '#ffffff',
    };
  }

  function applyAccentV2(hex, persist = true) {
    const clean = String(hex || '').trim().toLowerCase();
    const color = /^#[0-9a-f]{6}$/.test(clean) ? clean : '#e11d48';
    currentRawAccent = color;
    const mode = document.body.dataset.themeMode || 'obsidian';
    const tokens = resolveAccentTokens(color, mode);
    const root = document.documentElement;
    root.style.setProperty('--sm-accent-raw', color);
    root.style.setProperty('--sm-accent', tokens.uiAccent);
    root.style.setProperty('--sm-accent-on-light', tokens.uiAccent);
    root.style.setProperty('--sm-accent-soft', tokens.soft);
    root.style.setProperty('--sm-accent-glow', tokens.glow);
    root.style.setProperty('--sm-accent-on', tokens.onAccent);
    root.style.setProperty('--accent', tokens.uiAccent);
    root.style.setProperty('--lime', tokens.uiAccent);
    $$('[data-accent]').forEach(btn => {
      const active = String(btn.dataset.accent || '').toLowerCase() === color;
      btn.classList.toggle('selected', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    if (persist) {
      try { localStorage.setItem(ACCENT_KEY, color); } catch {}
    }
    window.dispatchEvent(new CustomEvent('stevsmedia:accent-change', { detail: { color, uiColor: tokens.uiAccent, mode } }));
    window.dispatchEvent(new CustomEvent('stevsmedia:playback-ui'));
    return color;
  }

  function applyThemeMode(mode, persist = true) {
    const valid = ['obsidian', 'graphite', 'light'];
    const m = valid.includes(mode) ? mode : 'obsidian';
    document.body.dataset.themeMode = m;
    document.documentElement.dataset.themeMode = m;
    document.documentElement.style.colorScheme = m === 'light' ? 'light' : 'dark';
    $$('.theme-mode-card[data-theme-mode]').forEach(btn => {
      btn.classList.toggle('selected', btn.dataset.themeMode === m);
    });
    if (persist || mode === 'midnight') {
      try { localStorage.setItem(THEME_KEY, m); } catch {}
    }
    applyAccentV2(currentRawAccent, false);
    window.dispatchEvent(new CustomEvent('stevsmedia:theme-change', { detail: { mode: m } }));
    return m;
  }

  function applyGlassEffect(enabled, persist = true) {
    document.body.classList.toggle('no-glass', !enabled);
    $$('#glassEffectToggle, #settingsGlassToggle').forEach(toggle => {
      if (toggle) toggle.checked = Boolean(enabled);
    });
    if (persist) {
      try { localStorage.setItem(GLASS_KEY, enabled ? '1' : '0'); } catch {}
    }
    return Boolean(enabled);
  }

  window.stevsThemeApi = {
    getAccent: () => currentRawAccent || getComputedStyle(document.documentElement).getPropertyValue('--sm-accent-raw').trim() || '#e11d48',
    getUiAccent: () => getComputedStyle(document.documentElement).getPropertyValue('--sm-accent').trim() || '#e11d48',
    getTheme: () => document.body.dataset.themeMode || 'obsidian',
    getGlass: () => !document.body.classList.contains('no-glass'),
    applyAccent: applyAccentV2,
    applyTheme: applyThemeMode,
    applyGlass: applyGlassEffect
  };

  const savedAccent = (() => { try { return localStorage.getItem(ACCENT_KEY); } catch { return null; } })();
  const savedTheme = (() => { try { return localStorage.getItem(THEME_KEY); } catch { return null; } })();
  const savedGlass = (() => { try { return localStorage.getItem(GLASS_KEY); } catch { return null; } })();
  applyAccentV2(savedAccent || '#e11d48', false);
  applyThemeMode(savedTheme || 'obsidian', false);
  applyGlassEffect(savedGlass !== '0', false);

  $$('[data-accent]').forEach(btn => {
    btn.addEventListener('click', () => {
      applyAccentV2(btn.dataset.accent, true);
      if (typeof toast === 'function') toast(`Акцентный цвет: ${btn.getAttribute('aria-label')}`);
    });
  });

  $$('.theme-mode-card[data-theme-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      applyThemeMode(btn.dataset.themeMode, true);
      if (typeof toast === 'function') toast(`Тема: ${btn.textContent.trim()}`);
    });
  });

  $('#glassEffectToggle')?.addEventListener('change', e => {
    const on = e.currentTarget.checked;
    applyGlassEffect(on, true);
    if (typeof toast === 'function') toast(on ? 'Эффект стекла включён' : 'Эффект стекла выключен');
  });

  /* -------------------------------------------------------------------------
   * 2. HERO BANNER ACTIONS
   * ------------------------------------------------------------------------- */
  $('#heroListenBtn')?.addEventListener('click', e => {
    const pool = typeof allTracks === 'function' ? allTracks() : [];
    if (!pool.length) {
      e.stopImmediatePropagation();
      if (typeof setPage === 'function') setPage('browse');
    }
  }, true);

  /* -------------------------------------------------------------------------
   * 3. HOME RAIL ARTWORK & CLEAN EMPTY-READY NEW RELEASES (IMAGE 1)
   * ------------------------------------------------------------------------- */
  function enhanceHomeCards() {
    const catalog = typeof allTracks === 'function' ? allTracks() : [];
    $$('#quickGrid .quick-card').forEach(card => {
      const artEl = card.querySelector('.quick-art');
      if (!artEl || artEl.classList.contains('v2-rich-art')) return;
      if (card.dataset.cardId === 'weekly-discoveries' || String(artEl.style.backgroundImage || '').includes('weekly-discoveries-cover')) {
        artEl.style.backgroundImage = `linear-gradient(180deg, rgba(6,7,10,0.04) 0%, rgba(6,7,10,0.58) 100%), url("./assets/weekly-discoveries-cover.jpg")`;
        artEl.style.backgroundSize = 'cover';
        artEl.style.backgroundPosition = 'center 46%';
        artEl.classList.add('v2-rich-art');
        return;
      }
      if (card.dataset.cardId === 'release-radar' || String(artEl.style.backgroundImage || '').includes('release-radar-cover')) {
        artEl.style.backgroundImage = `linear-gradient(180deg, rgba(6,7,10,0.04) 0%, rgba(6,7,10,0.52) 100%), url("./assets/release-radar-cover.jpg")`;
        artEl.style.backgroundSize = 'cover';
        artEl.style.backgroundPosition = 'center';
        artEl.classList.add('v2-rich-art');
        return;
      }
      if (card.classList.contains('quick-card-artist') || String(artEl.style.backgroundImage || '').includes('assets/artists/')) {
        artEl.style.backgroundSize = 'cover';
        artEl.style.backgroundPosition = 'center 22%';
        artEl.classList.add('v2-rich-art');
        return;
      }
      const titleText = (card.querySelector('b')?.textContent || '').trim().toLowerCase();
      const matched = catalog.find(t =>
        t.cover && (
          String(t.artist || '').toLowerCase().includes(titleText) ||
          String(t.title || '').toLowerCase().includes(titleText) ||
          String(t.album || '').toLowerCase().includes(titleText)
        )
      );
      if (matched?.cover) {
        artEl.style.backgroundImage = `linear-gradient(180deg, rgba(6,7,10,0.05) 0%, rgba(6,7,10,0.68) 100%), url("${matched.cover}")`;
      } else {
        artEl.style.backgroundImage = `linear-gradient(155deg, rgba(225,29,72,0.16) 0%, rgba(16,17,22,0.92) 55%), url("./assets/stevsmedia-hero.png")`;
      }
      artEl.classList.add('v2-rich-art');
    });

    const newRail = $('#newReleaseRail');
    if (newRail && !catalog.length) {
      const slots = [
        { title: 'Добавить музыку', sub: 'MP3, WAV, FLAC с устройства', accent: '#23161b', action: 'upload' },
        { title: 'Создать плейлист', sub: 'Собери свою коллекцию', accent: '#181a24', action: 'playlist' },
        { title: 'Создать папку', sub: 'Группируй плейлисты и сохранения', accent: '#1a1b20', action: 'folder' },
        { title: 'Ночной драйв', sub: 'Готово к новым релизам', accent: '#19141a', action: 'upload' },
        { title: 'Открытия недели', sub: 'Подборка появится с треками', accent: '#14171c', action: 'playlist' }
      ];
      newRail.innerHTML = slots.map(s => `
        <article class="home-media-card v2-slot-card" data-slot-action="${s.action}">
          <button type="button" class="home-media-main">
            <span class="home-media-cover v2-slot-cover" style="background:radial-gradient(circle at 75% 20%, rgba(255,255,255,0.12), transparent 48%), linear-gradient(145deg, ${s.accent}, #0d0e12)">
              <span class="slot-sm-corner">SM</span>
              <span class="slot-icon-center">${s.action === 'upload' ? '↑' : s.action === 'folder' ? '📁' : '＋'}</span>
            </span>
            <b>${s.title}</b>
          </button>
          <small class="home-media-artist">${s.sub}</small>
        </article>`).join('');
      newRail.querySelectorAll('[data-slot-action]').forEach(card => {
        card.addEventListener('click', () => {
          const act = card.dataset.slotAction;
          if (act === 'upload') $('#uploadLocalTracksBtn')?.click();
          else if (act === 'folder') $('#createFolderBtn')?.click();
          else $('#createPlaylist')?.click();
        });
      });
    }
  }

  /* -------------------------------------------------------------------------
   * 4. SIDEBAR INLINE SEARCH ICON EXPANSION
   * ------------------------------------------------------------------------- */
  const searchWrap = $('#librarySearchWrap');
  const searchInput = $('#librarySearchSide');
  if (searchWrap && searchInput) {
    searchWrap.addEventListener('click', () => {
      searchWrap.classList.add('open');
      searchInput.focus();
    });
    searchInput.addEventListener('blur', () => {
      if (!searchInput.value.trim()) searchWrap.classList.remove('open');
    });
  }

  /* -------------------------------------------------------------------------
   * 5. RIGHT PANEL: AUDIO WAVEFORM + 3 INFO TABS
   * ------------------------------------------------------------------------- */
  let rpWavePhase = 0;
  let rpWaveRunning = false;
  let rpWaveTimer = 0;
  let rpFreqBuf = null;
  let rpTabMode = 'queue';

  function drawRightPanelWaveform() {
    const canvas = $('#rpWaveCanvas');
    if (!canvas || !canvas.isConnected) {
      rpWaveRunning = false;
      return;
    }
    const panel = $('#nowPlayingPanel');
    if (document.hidden || !canvas.clientWidth || !canvas.clientHeight || panel?.classList.contains('collapsed')) {
      rpWaveRunning = false;
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      rpWaveRunning = false;
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, canvas.clientWidth || 268);
    const ch = Math.max(1, canvas.clientHeight || 44);
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const audio = $('#audioPlayer');
    const isPlaying = Boolean(audio && !audio.paused);
    const graph = window.stevsAudioGraph;
    const analyser = graph?.analyser;
    if (analyser && (!rpFreqBuf || rpFreqBuf.length !== analyser.frequencyBinCount)) {
      rpFreqBuf = new Uint8Array(analyser.frequencyBinCount);
    }
    if (rpFreqBuf && isPlaying && graph?.ctx?.state === 'running') {
      analyser.getByteFrequencyData(rpFreqBuf);
    }

    ctx.clearRect(0, 0, cw, ch);
    const bars = 52;
    const step = cw / bars;
    const mid = ch / 2;
    const isLight = document.body.dataset.themeMode === 'light';
    const progress = audio && Number.isFinite(audio.duration) && audio.duration > 0
      ? Math.max(0, Math.min(1, audio.currentTime / audio.duration))
      : 0;
    const accentHex = (getComputedStyle(document.body).getPropertyValue('--sm-accent') || '#e11d48').trim() || '#e11d48';
    const accentLight = (getComputedStyle(document.body).getPropertyValue('--sm-accent-text') || accentHex).trim() || accentHex;
    const activeColor = isLight ? accentLight : accentHex;
    const barW = Math.max(2, step - 2.4);

    if (!window._smWaveSmooth || window._smWaveSmooth.length !== bars) {
      window._smWaveSmooth = new Float32Array(bars);
    }
    const smooth = window._smWaveSmooth;

    // Subtle baseline horizon glow
    ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.09)';
    ctx.fillRect(0, mid - 0.5, cw, 1);

    for (let i = 0; i < bars; i++) {
      const position = i / (bars - 1);
      const envelope = 0.28 + 0.72 * Math.pow(Math.sin(position * Math.PI), 0.72);
      const live = rpFreqBuf && isPlaying ? rpFreqBuf[Math.floor((i * rpFreqBuf.length) / bars)] / 255 : 0;
      const organic = isPlaying
        ? 0.24 + 0.74 * Math.abs(Math.sin(rpWavePhase * 2.1 + i * 0.37) * Math.cos(rpWavePhase * 0.92 - i * 0.23))
        : 0.16 + 0.34 * Math.abs(Math.sin(i * 0.58 + 0.8) * Math.cos(i * 0.27));
      const target = isPlaying && live > 0.02 ? live * 0.74 + organic * 0.26 : organic;
      smooth[i] = isPlaying ? smooth[i] * 0.58 + target * 0.42 : target;
      const amplitude = Math.max(2.2, envelope * smooth[i] * (mid - 3.5));
      const x = i * step + (step - barW) * 0.5;
      const isPlayed = progress > 0 && position <= progress;

      if (isPlayed) {
        const grad = ctx.createLinearGradient(0, mid - amplitude, 0, mid + amplitude);
        grad.addColorStop(0, activeColor);
        grad.addColorStop(0.5, isLight ? activeColor : '#ffffff');
        grad.addColorStop(1, activeColor);
        ctx.fillStyle = grad;
        ctx.shadowColor = isPlaying ? activeColor : 'transparent';
        ctx.shadowBlur = isPlaying ? 7 : 0;
      } else {
        ctx.shadowBlur = 0;
        ctx.fillStyle = isLight
          ? (isPlaying ? 'rgba(15, 23, 42, 0.28)' : 'rgba(15, 23, 42, 0.16)')
          : (isPlaying ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.2)');
      }

      ctx.beginPath();
      ctx.roundRect(x, mid - amplitude, barW, amplitude * 2, barW * 0.5);
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    if (isPlaying) {
      rpWavePhase += 0.072;
      rpWaveRunning = true;
      clearTimeout(rpWaveTimer);
      rpWaveTimer = window.setTimeout(() => requestAnimationFrame(drawRightPanelWaveform), 36);
    } else {
      rpWaveRunning = false;
    }
  }

  function wakeRightPanelWaveform() {
    clearTimeout(rpWaveTimer);
    rpWaveRunning = true;
    requestAnimationFrame(drawRightPanelWaveform);
  }
  window.addEventListener('stevsmedia:playback-ui', wakeRightPanelWaveform);
  window.addEventListener('stevsmedia:theme-change', wakeRightPanelWaveform);
  window.addEventListener('stevsmedia:track-changed', wakeRightPanelWaveform);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) wakeRightPanelWaveform();
  });

  function applyRightPanelTab(panel, mode) {
    rpTabMode = mode;
    panel.querySelectorAll('[data-rp-tab]').forEach(b => b.classList.toggle('active', b.dataset.rpTab === mode));
    const artistCard = panel.querySelector('.artist-info-card');
    const upNext = panel.querySelector('.up-next-card');
    const rightsBox = panel.querySelector('.now-panel-rights');
    let similarBox = panel.querySelector('.rp-similar-card');
    if (!similarBox && upNext) {
      similarBox = document.createElement('section');
      similarBox.className = 'rp-similar-card';
      upNext.insertAdjacentElement('afterend', similarBox);
    }
    if (similarBox) {
      const catalog = typeof allTracks === 'function' ? allTracks() : [];
      const currentTitle = (panel.querySelector('.now-panel-meta h2')?.textContent || '').trim();
      const currentTrack = catalog.find(t => t.title === currentTitle) || catalog[0];
      const related = catalog
        .filter(t => !currentTrack || t.id !== currentTrack.id)
        .sort((a, b) => {
          const sameStyle = t => (currentTrack?.style && t.style === currentTrack.style ? 1 : 0);
          return sameStyle(b) - sameStyle(a);
        })
        .slice(0, 4);
      similarBox.innerHTML = related.length
        ? `<div class="panel-section-title"><b>Похожие треки</b></div>${related.map(t => `<button type="button" class="up-next-row" data-rp-sim="${t.id}"><span class="up-next-cover" style="${t.cover ? `background:center/cover url('${t.cover}')` : ''}">${t.cover ? '' : '♫'}</span><span class="up-next-meta"><b>${t.title}</b><small>${t.artist}</small></span></button>`).join('')}`
        : '<div class="panel-section-title"><b>Похожие треки</b></div><small class="empty-queue">Добавь треки в медиатеку, чтобы видеть похожие релизы.</small>';
      similarBox.querySelectorAll('[data-rp-sim]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (typeof playTrack === 'function') playTrack(btn.dataset.rpSim, catalog);
        });
      });
    }
    if (artistCard) artistCard.style.display = mode === 'about' ? '' : 'none';
    if (upNext) upNext.style.display = 'none';
    if (rightsBox) rightsBox.style.display = mode === 'about' ? '' : 'none';
    if (similarBox) similarBox.style.display = mode === 'similar' ? '' : 'none';
  }

  function enhanceRightPanel() {
    const panel = $('#nowPlayingPanel');
    if (!panel || panel.classList.contains('collapsed')) return;
    if (panel.querySelector('.rp-v2-wave-wrap')) {
      return;
    }
    const meta = panel.querySelector('.now-panel-meta');
    if (!meta) return;

    const hasNativeTabs = Boolean(panel.querySelector('.now-panel-tabs'));
    const waveWrap = document.createElement('div');
    waveWrap.className = 'rp-v2-wave-wrap';
    waveWrap.innerHTML = hasNativeTabs
      ? `<canvas id="rpWaveCanvas" width="268" height="44" aria-hidden="true"></canvas>`
      : `<canvas id="rpWaveCanvas" width="268" height="44" aria-hidden="true"></canvas>
      <div class="rp-v2-tabs" role="tablist">
        <button type="button" data-rp-tab="about">Об исполнителе</button>
        <button type="button" data-rp-tab="similar">Похожие</button>
      </div>`;
    meta.insertAdjacentElement('afterend', waveWrap);

    const waveCanvas = waveWrap.querySelector('#rpWaveCanvas');
    if (waveCanvas) {
      waveCanvas.style.cursor = 'pointer';
      waveCanvas.title = 'Нажми для перемотки';
      waveCanvas.addEventListener('click', ev => {
        const audio = $('#audioPlayer');
        if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
        const rect = waveCanvas.getBoundingClientRect();
        const pct = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
        try {
          audio.currentTime = pct * audio.duration;
          wakeRightPanelWaveform();
        } catch {}
      });
    }

    if (!hasNativeTabs) {
      waveWrap.querySelectorAll('[data-rp-tab]').forEach(btn => {
        btn.addEventListener('click', () => applyRightPanelTab(panel, btn.dataset.rpTab));
      });
      applyRightPanelTab(panel, rpTabMode === 'similar' ? 'similar' : 'about');
    }
    if (!rpWaveRunning) {
      rpWaveRunning = true;
      requestAnimationFrame(drawRightPanelWaveform);
    }
  }

  const rpEl = $('#nowPlayingPanel');
  if (rpEl) {
    new MutationObserver(() => enhanceRightPanel()).observe(rpEl, { childList: true });
    enhanceRightPanel();
  }

  const quickGridEl = $('#quickGrid');
  if (quickGridEl) {
    new MutationObserver(() => enhanceHomeCards()).observe(quickGridEl, { childList: true });
  }

  /* Hero smoke/drift canvas animation removed in v160 for instant zero-lag startup */
  setTimeout(() => { enhanceHomeCards(); enhanceRightPanel(); }, 180);
  setTimeout(() => { enhanceHomeCards(); enhanceRightPanel(); }, 800);
})();
