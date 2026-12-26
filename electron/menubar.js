(() => {
  'use strict';

  const api = window.stevsmediaMenuBar;
  const $ = id => document.getElementById(id);
  const playSvg = '<svg viewBox="0 0 24 24" style="transform:translateX(1px)"><path d="M7.5 5.2v13.6L19 12 7.5 5.2Z"></path></svg>';
  const pauseSvg = '<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="3.8" height="14" rx="1"></rect><rect x="13.7" y="5" width="3.8" height="14" rx="1"></rect></svg>';
  const shuffleSvg = smart => smart
    ? '<svg viewBox="0 0 24 24"><path class="shuffle-sparkle" d="M6.2 1.6C6.5 4.4 7.8 5.7 10.6 6C7.8 6.3 6.5 7.6 6.2 10.4C5.9 7.6 4.6 6.3 1.8 6C4.6 5.7 5.9 4.4 6.2 1.6Z"></path><path d="M5.5 18.2c2.2 0 3.7-1.2 5.3-3.6l2.4-3.6c1.5-2.3 3-3.5 5.1-3.5H20.5M17.5 4.5 20.8 7.5 17.5 10.5M12.8 14.1c1.4 2.1 2.9 3.4 5.3 3.4H20.5M17.5 14.5 20.8 17.5 17.5 20.5"></path></svg>'
    : '<svg viewBox="0 0 24 24"><path d="M3 7h2.4c2.1 0 3.7 1.1 5 3.1l.4.6M13.2 13.3l.4.6c1.3 2 2.9 3.1 5 3.1H21M18 14l3 3-3 3M3 17h2.4c2.1 0 3.7-1.1 5-3.1l3.2-4.8C14.9 7.1 16.5 6 18.6 6H21M18 3l3 3-3 3"></path></svg>';
  const repeatSvg = mode => `<svg viewBox="0 0 24 24"><path d="M16.8 3.4 20 6.5l-3.2 3.1M4 10.6V9.2A2.7 2.7 0 0 1 6.7 6.5H20M7.2 20.6 4 17.5l3.2-3.1M20 13.4v1.4a2.7 2.7 0 0 1-2.7 2.7H4"></path>${mode === 1 ? '<path class="repeat-one-glyph" d="M10.8 10.7 12.3 9.4v5.3"></path>' : ''}</svg>`;
  let draggingSeek = false;
  let isPlayingNow = false;
  let currentProgress = 0;
  let lastShuffleMode = -1;
  let lastRepeatMode = -1;

  function safeCoverUrl(raw) {
    const str = String(raw || '').trim();
    if (!str || /["'()\\<>]/.test(str)) return '';
    if (str.startsWith('./')) return `../${str.slice(2)}`;
    if (/^(?:\.\.\/|assets\/|https:\/\/|blob:|data:image\/)/i.test(str)) return str;
    return '';
  }

  function fmt(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
  }

  function applyState(st) {
    if (!st) return;
    if (st.accent && typeof st.accent === 'string' && /^#[0-9a-f]{6}$/i.test(st.accent.trim())) {
      document.documentElement.style.setProperty('--accent', st.accent.trim());
    }
    isPlayingNow = Boolean(st.isPlaying);
    $('mbTitle').textContent = st.title || 'Твоя музыка ждёт';
    $('mbArtist').textContent = st.artist || 'StevsMedia';
    $('mbStatus').textContent = st.isPlaying ? 'ИГРАЕТ' : (st.hasTrack ? 'ПАУЗА' : 'STEVSMEDIA');
    $('mbEq').classList.toggle('paused', !st.isPlaying);
    $('mbPlay').innerHTML = st.isPlaying ? pauseSvg : playSvg;
    $('mbFavorite').classList.toggle('liked', Boolean(st.isFavorite));

    const sMode = Number.isFinite(Number(st.shuffleMode)) ? Math.max(0, Math.min(2, Number(st.shuffleMode))) : (st.shuffle ? 1 : 0);
    const rMode = Number.isFinite(Number(st.repeatMode)) ? Math.max(0, Math.min(2, Number(st.repeatMode))) : (st.repeat ? 2 : 0);
    const shuffleBtn = $('mbShuffle');
    const repeatBtn = $('mbRepeat');
    if (shuffleBtn) {
      shuffleBtn.classList.toggle('active', sMode > 0);
      shuffleBtn.classList.toggle('smart', sMode === 2);
      shuffleBtn.dataset.mode = String(sMode);
      const sLabel = ['Перемешивание выключено', 'Обычное перемешивание', 'Умное перемешивание (по твоему вкусу)'][sMode];
      shuffleBtn.title = sLabel;
      shuffleBtn.setAttribute('aria-label', sLabel);
      if (lastShuffleMode !== sMode) {
        shuffleBtn.innerHTML = shuffleSvg(sMode === 2);
        lastShuffleMode = sMode;
      }
    }
    if (repeatBtn) {
      repeatBtn.classList.toggle('active', rMode > 0);
      repeatBtn.classList.toggle('repeat-one', rMode === 1);
      repeatBtn.dataset.mode = String(rMode);
      const rLabel = ['Повтор выключен', 'Повтор трека', sMode === 2 ? 'Повтор по твоему вкусу (Умное перемешивание)' : 'Повтор плейлиста'][rMode];
      repeatBtn.title = rLabel;
      repeatBtn.setAttribute('aria-label', rLabel);
      if (lastRepeatMode !== rMode) {
        repeatBtn.innerHTML = repeatSvg(rMode);
        lastRepeatMode = rMode;
      }
    }

    const coverEl = $('mbCover');
    const safeCover = safeCoverUrl(st.cover);
    if (safeCover) {
      coverEl.textContent = '';
      coverEl.style.backgroundImage = `url("${safeCover}")`;
    } else {
      coverEl.textContent = '∿';
      coverEl.style.backgroundImage = '';
    }

    const dur = Number(st.duration) || 0;
    const cur = Number(st.currentTime) || 0;
    $('mbDur').textContent = fmt(dur);
    if (!draggingSeek) {
      $('mbCur').textContent = fmt(cur);
      const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
      currentProgress = pct / 100;
      $('mbSeekBar').value = String(pct);
      $('mbSeekBar').style.setProperty('--p', `${pct}%`);
    }

    const vol = st.muted ? 0 : (Number.isFinite(Number(st.volume)) ? Number(st.volume) : 0.8);
    $('mbVolume').value = String(vol);
    $('mbVolume').style.setProperty('--p', `${Math.round(vol * 100)}%`);
    $('mbVolSvg').innerHTML = vol === 0
      ? '<path d="M11 5 6 9H3v6h3l5 4V5Z"></path><path d="m16 9 5 6m0-6-5 6"></path>'
      : '<path d="M11 5 6 9H3v6h3l5 4V5Z"></path><path d="M15.5 8.5a5 5 0 0 1 0 7"></path>';
  }

  const lightMq = window.matchMedia?.('(prefers-color-scheme: light)');
  function syncBrandLogo() {
    const img = $('mbBrandLogo');
    if (img) img.src = lightMq?.matches ? '../assets/app-icon-light.png' : '../assets/app-icon-dark.png';
  }
  syncBrandLogo();
  lightMq?.addEventListener?.('change', syncBrandLogo);

  // Crisp adaptive monochrome waveform (white on dark glass, obsidian on light glass)
  const canvas = $('mbWave');
  const ctx = canvas.getContext('2d');
  const barCount = 42;
  let phase = 0;
  function drawWave() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, canvas.clientWidth || 280);
    const ch = Math.max(1, canvas.clientHeight || 24);
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    const isLight = Boolean(lightMq?.matches);
    const step = cw / barCount;
    const midY = ch / 2;
    for (let i = 0; i < barCount; i++) {
      const norm = i / (barCount - 1);
      const env = Math.sin(norm * Math.PI);
      const energy = isPlayingNow
        ? 0.28 + 0.72 * Math.abs(Math.sin(phase * 1.85 + i * 0.44) * Math.cos(phase * 0.9 - i * 0.21))
        : 0.16 + 0.34 * Math.abs(Math.sin(i * 0.68));
      const amp = Math.max(1.4, env * energy * (midY - 1.5));
      const x = i * step + 0.8;
      const bw = Math.max(1.8, step - 2.6);
      const played = currentProgress > 0 && norm <= currentProgress;
      ctx.fillStyle = isLight
        ? (played ? 'rgba(15, 19, 28, 0.9)' : 'rgba(15, 19, 28, 0.26)')
        : (played ? 'rgba(255, 255, 255, 0.96)' : 'rgba(255, 255, 255, 0.34)');
      ctx.beginPath();
      ctx.roundRect(x, midY - amp, bw, amp * 2, 1.5);
      ctx.fill();
    }
    phase += isPlayingNow ? 0.068 : 0.01;
    requestAnimationFrame(drawWave);
  }
  drawWave();

  $('mbOpenApp').onclick = () => api?.focusApp();
  $('mbCover').onclick = () => api?.focusApp();
  $('mbPlay').onclick = () => api?.sendCommand({ type: 'toggle' });
  $('mbPrev').onclick = () => api?.sendCommand({ type: 'previous' });
  $('mbNext').onclick = () => api?.sendCommand({ type: 'next' });
  $('mbFavorite').onclick = () => api?.sendCommand({ type: 'favorite' });
  $('mbShuffle').onclick = () => api?.sendCommand({ type: 'shuffle' });
  $('mbRepeat').onclick = () => api?.sendCommand({ type: 'repeat' });
  $('mbMute').onclick = () => api?.sendCommand({ type: 'mute' });

  $('mbSeekBar').addEventListener('pointerdown', () => { draggingSeek = true; });
  $('mbSeekBar').addEventListener('input', e => {
    const pct = Number(e.currentTarget.value);
    currentProgress = pct / 100;
    e.currentTarget.style.setProperty('--p', `${pct}%`);
    api?.sendCommand({ type: 'seek', ratio: pct / 100 });
  });
  const endSeek = () => { draggingSeek = false; };
  $('mbSeekBar').addEventListener('pointerup', endSeek);
  $('mbSeekBar').addEventListener('change', endSeek);

  $('mbVolume').addEventListener('input', e => {
    const val = Number(e.currentTarget.value);
    e.currentTarget.style.setProperty('--p', `${Math.round(val * 100)}%`);
    api?.sendCommand({ type: 'volume', value: val });
  });

  window.addEventListener('focus', () => {
    if (document.activeElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
    api?.sendCommand({ type: 'request-state' });
  });

  api?.onState(applyState);
  api?.sendCommand({ type: 'request-state' });
})();
