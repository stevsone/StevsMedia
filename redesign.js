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

  function applyAccentV2(hex, persist = true) {
    const clean = String(hex || '').trim().toLowerCase();
    const color = /^#[0-9a-f]{6}$/.test(clean) ? clean : '#e11d48';
    const root = document.documentElement;
    root.style.setProperty('--sm-accent', color);
    root.style.setProperty('--sm-accent-soft', `${color}38`);
    root.style.setProperty('--sm-accent-glow', `${color}88`);
    root.style.setProperty('--accent', color);
    root.style.setProperty('--lime', color);
    $$('[data-accent]').forEach(btn => {
      const active = String(btn.dataset.accent || '').toLowerCase() === color;
      btn.classList.toggle('selected', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    if (persist) {
      try { localStorage.setItem(ACCENT_KEY, color); } catch {}
    }
    window.dispatchEvent(new CustomEvent('stevsmedia:accent-change', { detail: { color } }));
    window.dispatchEvent(new CustomEvent('stevsmedia:playback-ui'));
    return color;
  }

  function applyThemeMode(mode, persist = true) {
    const valid = ['midnight', 'obsidian', 'graphite'];
    const m = valid.includes(mode) ? mode : 'midnight';
    document.body.dataset.themeMode = m;
    $$('.theme-mode-card[data-theme-mode]').forEach(btn => {
      btn.classList.toggle('selected', btn.dataset.themeMode === m);
    });
    if (persist) {
      try { localStorage.setItem(THEME_KEY, m); } catch {}
    }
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
    getAccent: () => getComputedStyle(document.documentElement).getPropertyValue('--sm-accent').trim() || '#e11d48',
    getTheme: () => document.body.dataset.themeMode || 'midnight',
    getGlass: () => !document.body.classList.contains('no-glass'),
    applyAccent: applyAccentV2,
    applyTheme: applyThemeMode,
    applyGlass: applyGlassEffect
  };

  const savedAccent = (() => { try { return localStorage.getItem(ACCENT_KEY); } catch { return null; } })();
  const savedTheme = (() => { try { return localStorage.getItem(THEME_KEY); } catch { return null; } })();
  const savedGlass = (() => { try { return localStorage.getItem(GLASS_KEY); } catch { return null; } })();
  applyAccentV2(savedAccent || '#e11d48', false);
  applyThemeMode(savedTheme || 'midnight', false);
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
   * 2. HERO BANNER ACTIONS & SHUFFLE
   * ------------------------------------------------------------------------- */
  $('#heroListenBtn')?.addEventListener('click', e => {
    const pool = typeof allTracks === 'function' ? allTracks() : [];
    if (!pool.length) {
      e.stopImmediatePropagation();
      $('#localAudioUpload')?.click();
    }
  }, true);

  $('#heroShuffleBtn')?.addEventListener('click', () => {
    const pool = typeof allTracks === 'function' ? allTracks() : [];
    if (!pool.length || typeof playTrack !== 'function') {
      $('#localAudioUpload')?.click();
      return;
    }
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    playTrack(shuffled[0].id, shuffled);
    if (typeof toast === 'function') toast('Включена случайная подборка');
  });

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
          if (act === 'upload') $('#localAudioUpload')?.click();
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
   * 5. RIGHT PANEL ENHANCEMENT (Image 1: Waveform + Transport + 3 Tabs)
   * ------------------------------------------------------------------------- */
  let rpWavePhase = 0;
  let rpWaveRunning = false;
  let rpTabMode = 'queue';

  function drawRightPanelWaveform() {
    const canvas = $('#rpWaveCanvas');
    if (!canvas) {
      rpWaveRunning = false;
      return;
    }
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, canvas.clientWidth || 268);
    const ch = Math.max(1, canvas.clientHeight || 44);
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const audioEl = $('#audioPlayer');
    const isPlaying = Boolean(audioEl && !audioEl.paused);
    const seekPct = Math.max(0, Math.min(100, Number($('#seekBar')?.value) || 0)) / 100;
    const graph = window.stevsAudioGraph;
    const analyserNode = graph?.analyser;
    const freqData = analyserNode ? new Uint8Array(analyserNode.frequencyBinCount) : null;
    if (freqData && isPlaying && graph?.ctx?.state === 'running') {
      analyserNode.getByteFrequencyData(freqData);
    }

    ctx.clearRect(0, 0, cw, ch);
    const bars = 46;
    const step = cw / bars;
    const midY = ch / 2;

    for (let i = 0; i < bars; i++) {
      const norm = i / (bars - 1);
      const env = Math.sin(norm * Math.PI);
      const liveBin = freqData ? freqData[Math.floor((i * freqData.length) / bars)] / 255 : 0;
      const synthetic = isPlaying
        ? 0.24 + 0.76 * Math.abs(Math.sin(rpWavePhase * 1.9 + i * 0.42) * Math.cos(rpWavePhase * 0.85 - i * 0.19))
        : 0.16 + 0.3 * Math.abs(Math.sin(i * 0.72));
      const energy = isPlaying && liveBin > 0.02 ? (liveBin * 0.72 + synthetic * 0.28) : synthetic;
      const amp = Math.max(2, env * energy * (midY - 3));
      const x = i * step + 1;
      const bw = Math.max(2, step - 2.6);
      const played = seekPct > 0 ? norm <= seekPct : false;
      ctx.fillStyle = played
        ? 'rgba(255, 255, 255, 0.96)'
        : (isPlaying ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.42)');
      ctx.beginPath();
      ctx.roundRect(x, midY - amp, bw, amp * 2, 1.8);
      ctx.fill();
    }
    rpWavePhase += isPlaying ? 0.068 : 0.01;
    requestAnimationFrame(drawRightPanelWaveform);
  }

  function syncRightPanelTransport() {
    const panel = $('#nowPlayingPanel');
    if (!panel) return;
    const audioEl = $('#audioPlayer');
    const curEl = panel.querySelector('#rpCurTime');
    const durEl = panel.querySelector('#rpDurTime');
    const seekEl = panel.querySelector('#rpSeekBar');
    const playEl = panel.querySelector('#rpPlayBtn');
    const shufEl = panel.querySelector('#rpShuffleBtn');
    const repEl = panel.querySelector('#rpRepeatBtn');
    if (curEl && $('#currentTime')) curEl.textContent = $('#currentTime').textContent;
    if (durEl && $('#duration')) durEl.textContent = $('#duration').textContent;
    if (seekEl && $('#seekBar')) {
      const val = Number($('#seekBar').value) || 0;
      seekEl.value = String(val);
      seekEl.style.setProperty('--seek-progress', `${val}%`);
    }
    if (playEl && $('#playBtn')) {
      playEl.innerHTML = $('#playBtn').innerHTML;
      playEl.classList.toggle('is-playing', Boolean(audioEl && !audioEl.paused));
    }
    if (shufEl && $('#shuffleBtn')) {
      shufEl.classList.toggle('selected', $('#shuffleBtn').classList.contains('selected'));
    }
    if (repEl && $('#repeatBtn')) {
      repEl.classList.toggle('selected', $('#repeatBtn').classList.contains('selected'));
    }
  }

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
    if (artistCard) artistCard.style.display = (mode === 'queue' || mode === 'about') ? '' : 'none';
    if (upNext) upNext.style.display = mode === 'queue' ? '' : 'none';
    if (rightsBox) rightsBox.style.display = mode === 'about' ? '' : 'none';
    if (similarBox) similarBox.style.display = mode === 'similar' ? '' : 'none';
  }

  function enhanceRightPanel() {
    const panel = $('#nowPlayingPanel');
    if (!panel || panel.classList.contains('collapsed')) return;
    if (panel.querySelector('.rp-v2-wave-wrap')) {
      syncRightPanelTransport();
      return;
    }
    const meta = panel.querySelector('.now-panel-meta');
    if (!meta) return;

    const waveWrap = document.createElement('div');
    waveWrap.className = 'rp-v2-wave-wrap';
    waveWrap.innerHTML = `
      <canvas id="rpWaveCanvas" width="268" height="44" aria-hidden="true"></canvas>
      <div class="rp-progress-row">
        <span id="rpCurTime">0:00</span>
        <input type="range" id="rpSeekBar" min="0" max="100" step="0.1" value="0" aria-label="Позиция трека">
        <span id="rpDurTime">0:00</span>
      </div>
      <div class="rp-transport-row">
        <button type="button" class="control-button secondary" id="rpShuffleBtn" aria-label="Перемешать"><svg class="shuffle-icon" viewBox="0 0 24 24"><path d="M3 7h2.4c2.1 0 3.7 1.1 5 3.1l.4.6M13.2 13.3l.4.6c1.3 2 2.9 3.1 5 3.1H21M18 14l3 3-3 3M3 17h2.4c2.1 0 3.7-1.1 5-3.1l3.2-4.8C14.9 7.1 16.5 6 18.6 6H21M18 3l3 3-3 3"></path></svg></button>
        <button type="button" class="control-button" id="rpPrevBtn" aria-label="Предыдущий"><svg class="transport-icon" viewBox="0 0 24 24"><path d="M5.5 5h2.2v14H5.5zM19 5v14L8.5 12z"></path></svg></button>
        <button type="button" class="main-play rp-main-play" id="rpPlayBtn" aria-label="Воспроизвести / Пауза"><svg class="play-glyph-svg" viewBox="0 0 24 24"><path d="M7.5 5.2v13.6L19 12 7.5 5.2Z"></path></svg></button>
        <button type="button" class="control-button" id="rpNextBtn" aria-label="Следующий"><svg class="transport-icon" viewBox="0 0 24 24"><path d="M16.3 5h2.2v14h-2.2zM5 5v14l10.5-7z"></path></svg></button>
        <button type="button" class="control-button secondary" id="rpRepeatBtn" aria-label="Повтор"><svg class="repeat-icon" viewBox="0 0 24 24"><path d="M17 2.8 21 6.5l-4 3.7M3 11V9a3 3 0 0 1 3-3h15M7 21.2 3 17.5l4-3.7M21 13v2a3 3 0 0 1-3 3H3"></path></svg></button>
      </div>
      <div class="rp-v2-tabs" role="tablist">
        <button type="button" data-rp-tab="queue">Очередь</button>
        <button type="button" data-rp-tab="about">О треке</button>
        <button type="button" data-rp-tab="similar">Похожие</button>
      </div>`;
    meta.insertAdjacentElement('afterend', waveWrap);

    waveWrap.querySelector('#rpPlayBtn')?.addEventListener('click', () => $('#playBtn')?.click());
    waveWrap.querySelector('#rpPrevBtn')?.addEventListener('click', () => $('#prevBtn')?.click());
    waveWrap.querySelector('#rpNextBtn')?.addEventListener('click', () => $('#nextBtn')?.click());
    waveWrap.querySelector('#rpShuffleBtn')?.addEventListener('click', () => { $('#shuffleBtn')?.click(); syncRightPanelTransport(); });
    waveWrap.querySelector('#rpRepeatBtn')?.addEventListener('click', () => { $('#repeatBtn')?.click(); syncRightPanelTransport(); });
    waveWrap.querySelector('#rpSeekBar')?.addEventListener('input', e => {
      const mainSeek = $('#seekBar');
      if (!mainSeek) return;
      mainSeek.value = e.currentTarget.value;
      mainSeek.dispatchEvent(new Event('input'));
      syncRightPanelTransport();
    });

    waveWrap.querySelectorAll('[data-rp-tab]').forEach(btn => {
      btn.addEventListener('click', () => applyRightPanelTab(panel, btn.dataset.rpTab));
    });
    applyRightPanelTab(panel, rpTabMode);
    syncRightPanelTransport();

    if (!rpWaveRunning) {
      rpWaveRunning = true;
      requestAnimationFrame(drawRightPanelWaveform);
    }
  }

  const rpEl = $('#nowPlayingPanel');
  if (rpEl) {
    new MutationObserver(() => enhanceRightPanel()).observe(rpEl, { childList: true });
  }

  window.addEventListener('stevsmedia:timeupdate', syncRightPanelTransport);
  window.addEventListener('stevsmedia:playback-ui', syncRightPanelTransport);

  const quickGridEl = $('#quickGrid');
  if (quickGridEl) {
    new MutationObserver(() => enhanceHomeCards()).observe(quickGridEl, { childList: true });
  }

  /* -------------------------------------------------------------------------
   * 6. LIVE LOOPING MONOCHROME DRIFT TIRE TRACKS & SMOKE HERO CANVAS (60fps)
   * ------------------------------------------------------------------------- */
  function initHeroDriftCanvas() {
    const canvas = $('#heroDriftCanvas');
    if (!canvas || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const smokePuffs = Array.from({ length: 34 }, (_, i) => ({
      progress: i / 34,
      speed: 0.0024 + (i % 7) * 0.00044,
      lane: i % 2,
      driftY: (Math.sin(i * 2.3) * 0.5 + 0.5),
      size: 34 + (i % 6) * 16,
      alpha: 0.065 + (i % 5) * 0.024
    }));

    const embers = Array.from({ length: 24 }, (_, i) => ({
      progress: i / 24,
      speed: 0.0065 + (i % 5) * 0.0026,
      spread: ((i * 37) % 100) / 100 - 0.5,
      size: 1.1 + (i % 3) * 0.65,
      alpha: 0.25 + (i % 4) * 0.14
    }));

    const rainDrops = Array.from({ length: 36 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      len: 10 + (i % 4) * 5,
      speed: 0.011 + (i % 5) * 0.0028,
      alpha: 0.05 + (i % 3) * 0.03
    }));

    const freqBuf = new Uint8Array(32);
    let shimmerPhase = 0;

    function drawTireTrack(w, h, x0, y0, cx1, cy1, cx2, cy2, x1, y1, trackWidth, shimmer) {
      // Soft dark burned-rubber base shadow
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
      ctx.lineWidth = trackWidth + 8;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x1, y1);
      ctx.stroke();

      // Matte charcoal rubber sheen
      const sheenGrad = ctx.createLinearGradient(x0, y0, x1, y1);
      const peak = 0.25 + 0.5 * ((Math.sin(shimmer) + 1) * 0.5);
      sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0.01)');
      sheenGrad.addColorStop(Math.max(0.08, peak - 0.16), 'rgba(255, 255, 255, 0.06)');
      sheenGrad.addColorStop(peak, 'rgba(255, 255, 255, 0.22)');
      sheenGrad.addColorStop(Math.min(0.92, peak + 0.18), 'rgba(255, 255, 255, 0.09)');
      sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0.28)');

      ctx.strokeStyle = sheenGrad;
      ctx.lineWidth = trackWidth;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x1, y1);
      ctx.stroke();

      // Textured tire tread ribs (3 crisp parallel grooves along the drift arc)
      const offsets = [-trackWidth * 0.34, 0, trackWidth * 0.34];
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -(shimmer * 18);
      for (const dy of offsets) {
        ctx.strokeStyle = dy === 0 ? 'rgba(255, 255, 255, 0.11)' : 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = dy === 0 ? 1.4 : 1.1;
        ctx.beginPath();
        ctx.moveTo(x0, y0 + dy);
        ctx.bezierCurveTo(cx1, cy1 + dy, cx2, cy2 + dy, x1, y1 + dy * 0.65);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    function frame() {
      const homePage = $('#page-home');
      if (document.hidden || (homePage && !homePage.classList.contains('active'))) {
        requestAnimationFrame(frame);
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, canvas.clientWidth);
      const h = Math.max(1, canvas.clientHeight);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      let bassBoost = 0;
      const audioEl = $('#audioPlayer');
      const graph = window.stevsAudioGraph;
      if (audioEl && !audioEl.paused && graph?.analyser && graph?.ctx?.state === 'running') {
        graph.analyser.getByteFrequencyData(freqBuf);
        bassBoost = ((freqBuf[1] + freqBuf[2] + freqBuf[3]) / (3 * 255)) * 0.5;
      }
      shimmerPhase += 0.016 + bassBoost * 0.025;

      // 1. Dual curved sweeping tire drift skid marks across dark wet tarmac
      drawTireTrack(
        w, h,
        w * 0.16, h * 1.06,
        w * 0.34, h * 0.64,
        w * 0.58, h * 0.94,
        w * 0.84, h * 0.74,
        14, shimmerPhase
      );
      drawTireTrack(
        w, h,
        w * 0.24, h * 1.12,
        w * 0.42, h * 0.74,
        w * 0.64, h * 1.02,
        w * 0.90, h * 0.82,
        15, shimmerPhase + 0.9
      );
      // Secondary faint crossover drift mark in upper-mid asphalt
      ctx.save();
      ctx.globalAlpha = 0.42;
      drawTireTrack(
        w, h,
        w * 0.32, h * 1.08,
        w * 0.50, h * 0.48,
        w * 0.66, h * 0.52,
        w * 0.82, h * 0.72,
        10, shimmerPhase + 2.1
      );
      ctx.restore();

      // 2. Volumetric white tire smoke rolling off both rear tire tracks
      for (const p of smokePuffs) {
        p.progress += p.speed * (1 + bassBoost * 0.95);
        if (p.progress > 1) p.progress -= 1;
        const t = p.progress;
        const startX = p.lane === 0 ? w * 0.83 : w * 0.89;
        const startY = p.lane === 0 ? h * 0.74 : h * 0.82;
        const px = startX - t * (w * 0.58) + Math.sin(t * 5.8 + p.driftY * 6) * 18;
        const py = startY - t * (h * 0.38) - Math.sin(t * Math.PI) * 22 + (p.driftY - 0.5) * 32;
        const rad = p.size * (0.55 + t * 1.8);
        const fade = Math.sin(t * Math.PI);
        const a = Math.min(0.3, p.alpha * fade * (1 + bassBoost * 0.85));
        if (a <= 0.004) continue;
        const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
        g.addColorStop(0, `rgba(255, 255, 255, ${a.toFixed(3)})`);
        g.addColorStop(0.5, `rgba(218, 222, 232, ${(a * 0.46).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Silver mist/rubber particles swept off the rear tires
      for (const e of embers) {
        e.progress += e.speed * (1 + bassBoost * 1.2);
        if (e.progress > 1) e.progress -= 1;
        const t = e.progress;
        const ex = w * 0.84 - t * (w * 0.48);
        const ey = h * 0.78 + e.spread * 54 - Math.sin(t * Math.PI) * 26;
        const fade = Math.sin(t * Math.PI);
        ctx.fillStyle = `rgba(255, 255, 255, ${(e.alpha * fade).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(ex, ey, e.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Fine silver midnight rain streaks
      ctx.lineWidth = 0.85;
      for (const r of rainDrops) {
        r.x -= r.speed * 0.34;
        r.y += r.speed * 1.45;
        if (r.y > 1.05) { r.y = -0.08; r.x = Math.random() * 1.15; }
        if (r.x < -0.05) r.x = 1.08;
        const rx = r.x * w;
        const ry = r.y * h;
        ctx.strokeStyle = `rgba(235, 240, 248, ${r.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - r.len * 0.24, ry + r.len);
        ctx.stroke();
      }

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  initHeroDriftCanvas();

  setTimeout(() => { enhanceHomeCards(); enhanceRightPanel(); }, 180);
  setTimeout(() => { enhanceHomeCards(); enhanceRightPanel(); }, 800);
})();
