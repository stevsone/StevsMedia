(() => {
  'use strict';

  const api = window.stevsmediaMenuBar;
  const $ = id => document.getElementById(id);
  const playSvg = '<svg viewBox="0 0 24 24" style="transform:translateX(1px)"><path d="M7.5 5.2v13.6L19 12 7.5 5.2Z"></path></svg>';
  const pauseSvg = '<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="3.8" height="14" rx="1"></rect><rect x="13.7" y="5" width="3.8" height="14" rx="1"></rect></svg>';
  let draggingSeek = false;
  let isPlayingNow = false;
  let currentProgress = 0;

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
    $('mbShuffle').classList.toggle('active', Boolean(st.shuffle));
    $('mbRepeat').classList.toggle('active', Boolean(st.repeat));

    const coverEl = $('mbCover');
    const glowEl = $('mbGlow');
    const safeCover = safeCoverUrl(st.cover);
    if (safeCover) {
      coverEl.textContent = '';
      coverEl.style.backgroundImage = `url("${safeCover}")`;
      glowEl.style.backgroundImage = `url("${safeCover}")`;
      glowEl.style.opacity = '0.28';
    } else {
      coverEl.textContent = '∿';
      coverEl.style.backgroundImage = '';
      glowEl.style.backgroundImage = '';
      glowEl.style.opacity = '0';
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

  // Crisp monochrome symmetric waveform (pure white played + translucent silver remaining)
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
      ctx.fillStyle = played ? 'rgba(255, 255, 255, 0.96)' : 'rgba(255, 255, 255, 0.32)';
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
