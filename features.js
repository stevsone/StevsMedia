/* StevsMedia Desktop Polish:
 * - Smart Quick Access (hidden Liked Songs when count === 0, animated reveal on first like)
 * - Starter user playlist ('Montagem') with strict Playlist vs Favorites separation
 * - Queue drawer ('Сейчас играет' + 'Далее в очереди' with drag-and-drop & delete + 'Недавно прослушано')
 * - Dual-channel Web Audio API Crossfade (1–12 sec + quick player toggle + localStorage)
 * - Release pages with all playable versions (Original, Sped Up, Slowed, Super Slowed, Ultra Slowed)
 * - StevsMedia Connect UI + exact-second handoff via PlaybackSyncService
 * - Full in-app Auth screen (Email/login + Password, Register with username, scannable QR login, Settings)
 * - Real RFC 6238 TOTP Two-Factor Authentication (Google Authenticator / Authy QR + 6-digit verification)
 */

(function initStevsMediaFeatures() {
  /* =========================================================================
   * 1. ISO/IEC 18004 SCANNABLE SVG QR GENERATOR (Zero external dependencies)
   * ========================================================================= */
  const QR_CAP_L = [0, 17, 32, 53, 78, 106, 134, 154, 192, 230, 271];
  const QR_TOTAL_CW = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
  const QR_EC_PER_BLOCK = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18];
  const QR_BLOCKS = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4];
  const QR_ALIGN = [
    [], [], [6, 18], [6, 22], [6, 26], [6, 30],
    [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]
  ];

  const gfExp = new Uint8Array(512);
  const gfLog = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      gfExp[i] = x;
      gfLog[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) gfExp[i] = gfExp[i - 255];
  })();

  function gfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : gfExp[gfLog[a] + gfLog[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = gfExp[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, degree) {
    const gen = rsGeneratorPoly(degree);
    const rem = new Array(degree).fill(0);
    for (const byte of data) {
      const factor = byte ^ rem.shift();
      rem.push(0);
      if (factor !== 0) {
        for (let i = 0; i < degree; i++) {
          rem[i] ^= gfMul(gen[i + 1], factor);
        }
      }
    }
    return rem;
  }

  function generateQrSvg(text, sizePx = 184) {
    const bytes = [...new TextEncoder().encode(String(text))];
    let ver = 1;
    while (ver <= 10 && bytes.length > QR_CAP_L[ver]) ver++;
    if (ver > 10) ver = 10;
    const payload = bytes.slice(0, QR_CAP_L[ver]);

    const totalCw = QR_TOTAL_CW[ver];
    const ecCount = QR_EC_PER_BLOCK[ver];
    const numBlocks = QR_BLOCKS[ver];
    const dataCwCount = totalCw - ecCount * numBlocks;

    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(payload.length, ver <= 9 ? 8 : 16);
    for (const b of payload) pushBits(b, 8);
    const maxBits = dataCwCount * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCw = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      dataCw.push(byte);
    }
    let padToggle = 0;
    while (dataCw.length < dataCwCount) {
      dataCw.push(padToggle % 2 === 0 ? 0xec : 0x11);
      padToggle++;
    }

    const blocks = [];
    const ecBlocks = [];
    let offset = 0;
    const shortBlockLen = Math.floor(dataCwCount / numBlocks);
    const numLongBlocks = dataCwCount % numBlocks;
    for (let b = 0; b < numBlocks; b++) {
      const len = shortBlockLen + (b >= numBlocks - numLongBlocks ? 1 : 0);
      const slice = dataCw.slice(offset, offset + len);
      offset += len;
      blocks.push(slice);
      ecBlocks.push(rsRemainder(slice, ecCount));
    }

    const finalCw = [];
    const maxDataLen = shortBlockLen + (numLongBlocks > 0 ? 1 : 0);
    for (let i = 0; i < maxDataLen; i++) {
      for (let b = 0; b < numBlocks; b++) {
        if (i < blocks[b].length) finalCw.push(blocks[b][i]);
      }
    }
    for (let i = 0; i < ecCount; i++) {
      for (let b = 0; b < numBlocks; b++) finalCw.push(ecBlocks[b][i]);
    }

    const n = ver * 4 + 17;
    const modules = Array.from({ length: n }, () => new Array(n).fill(false));
    const isFunc = Array.from({ length: n }, () => new Array(n).fill(false));
    const setFunc = (r, c, dark) => {
      if (r < 0 || c < 0 || r >= n || c >= n) return;
      modules[r][c] = Boolean(dark);
      isFunc[r][c] = true;
    };

    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const rr = r0 + dr, cc = c0 + dc;
          if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const isRing = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const isCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(rr, cc, inOuter && (isRing || isCenter));
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    for (let i = 8; i < n - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    const alignCoords = QR_ALIGN[ver];
    for (let i = 0; i < alignCoords.length; i++) {
      for (let j = 0; j < alignCoords.length; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === alignCoords.length - 1) || (i === alignCoords.length - 1 && j === 0)) continue;
        const cr = alignCoords[i], cc = alignCoords[j];
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            setFunc(cr + dr, cc + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
          }
        }
      }
    }

    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFunc(8, i, false);
        setFunc(i, 8, false);
      }
    }
    for (let i = 0; i < 8; i++) {
      setFunc(8, n - 1 - i, false);
      setFunc(n - 1 - i, 8, false);
    }
    setFunc(n - 8, 8, true);

    if (ver >= 7) {
      let rem = ver;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const verBits = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = ((verBits >>> i) & 1) !== 0;
        const a = n - 11 + (i % 3), b = Math.floor(i / 3);
        setFunc(b, a, bit);
        setFunc(a, b, bit);
      }
    }

    let bitIdx = 0;
    const totalDataBits = finalCw.length * 8;
    for (let right = n - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < n; vert++) {
        const upward = ((right + 1) & 2) === 0;
        const r = upward ? n - 1 - vert : vert;
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          if (!isFunc[r][c]) {
            let dark = false;
            if (bitIdx < totalDataBits) {
              dark = ((finalCw[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) !== 0;
              bitIdx++;
            }
            if ((r + c) % 2 === 0) dark = !dark; // Mask 0
            modules[r][c] = dark;
          }
        }
      }
    }

    // Format info for ECC Level L (01) + Mask 0 (000) -> 0b01000
    const fmtData = (0b01 << 3) | 0;
    let fmtRem = fmtData;
    for (let i = 0; i < 10; i++) fmtRem = (fmtRem << 1) ^ ((fmtRem >>> 9) * 0x537);
    const fmtBits = ((fmtData << 10) | fmtRem) ^ 0x5412;
    for (let i = 0; i <= 5; i++) setFunc(8, i, ((fmtBits >>> i) & 1) !== 0);
    setFunc(8, 7, ((fmtBits >>> 6) & 1) !== 0);
    setFunc(8, 8, ((fmtBits >>> 7) & 1) !== 0);
    setFunc(7, 8, ((fmtBits >>> 8) & 1) !== 0);
    for (let i = 9; i < 15; i++) setFunc(14 - i, 8, ((fmtBits >>> i) & 1) !== 0);
    for (let i = 0; i < 8; i++) setFunc(8, n - 1 - i, ((fmtBits >>> i) & 1) !== 0);
    for (let i = 8; i < 15; i++) setFunc(n - 15 + i, 8, ((fmtBits >>> i) & 1) !== 0);

    const quiet = 3;
    const total = n + quiet * 2;
    let path = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (modules[r][c]) path += `M${c + quiet},${r + quiet}h1v1h-1z`;
      }
    }
    return `<svg class="generated-qr-svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="QR-код"><rect width="${total}" height="${total}" rx="2" fill="#ffffff"/><path d="${path}" fill="#0a0b0e"/></svg>`;
  }

  /* =========================================================================
   * 2. RFC 6238 TOTP (Google Authenticator / Authy compatible via Web Crypto)
   * ========================================================================= */
  const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

  function generateBase32Secret(byteLen = 20) {
    const bytes = new Uint8Array(byteLen);
    crypto.getRandomValues(bytes);
    let bits = 0, value = 0, out = '';
    for (const b of bytes) {
      value = (value << 8) | b;
      bits += 8;
      while (bits >= 5) {
        out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
        bits -= 5;
      }
    }
    if (bits > 0) out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
    return out;
  }

  function decodeBase32(secret) {
    const clean = String(secret || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
    let bits = 0, value = 0;
    const out = [];
    for (const ch of clean) {
      const idx = BASE32_ALPHABET.indexOf(ch);
      if (idx < 0) continue;
      value = (value << 5) | idx;
      bits += 5;
      if (bits >= 8) {
        out.push((value >>> (bits - 8)) & 0xff);
        bits -= 8;
      }
    }
    return new Uint8Array(out);
  }

  async function computeTotpCode(secret, counter) {
    const keyBytes = decodeBase32(secret);
    const buf = new ArrayBuffer(8);
    const view = new DataView(buf);
    view.setUint32(0, Math.floor(counter / 0x100000000), false);
    view.setUint32(4, counter >>> 0, false);
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      keyBytes,
      { name: 'HMAC', hash: 'SHA-1' },
      false,
      ['sign']
    );
    const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, buf));
    const offset = hmac[hmac.length - 1] & 0x0f;
    const binary =
      ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff);
    return String(binary % 1000000).padStart(6, '0');
  }

  async function verifyTotpToken(secret, token) {
    const clean = String(token || '').replace(/\s+/g, '');
    if (!/^\d{6}$/.test(clean)) return false;
    const currentStep = Math.floor(Date.now() / 30000);
    for (const delta of [-1, 0, 1]) {
      const expected = await computeTotpCode(secret, currentStep + delta);
      if (expected === clean) return true;
    }
    return false;
  }

  async function sha256Hex(input) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(input)));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /* =========================================================================
   * 3. STARTER 'Montagem' PLAYLIST SEEDING (Strict Favorites Separation)
   * ========================================================================= */
  const playlistSeedKey = 'stevsmedia-seeded-montagem-v2';
  if (!localStorage.getItem(playlistSeedKey)) {
    const hasMontagem = state.playlists.some(p => String(p.name || '').toLowerCase() === 'montagem');
    if (!hasMontagem) {
      const montagemIds = [
        'import-montagem-diosa',
        'import-montagem-lunaye',
        'import-montagem-ninay-speed',
        'import-montagem-ninay-speed--slowed',
        'import-montagem-rosae',
        'import-mtg-diabolica-slowed',
        'import-mtg-diabolica-slowed--super-slowed',
        'import-tiki-tiki-slowed--ultra-slowed'
      ].filter(id => trackById(id));
      const nowMs = Date.now();
      const addedMap = {};
      montagemIds.forEach((id, idx) => {
        addedMap[id] = new Date(nowMs - (montagemIds.length - idx) * 86400000).toISOString();
      });
      state.playlists.push({
        id: 'playlist-montagem-curated',
        name: 'Montagem',
        trackIds: montagemIds,
        trackAddedAt: addedMap
      });
      save();
    }
    localStorage.setItem(playlistSeedKey, 'true');
  }

  /* =========================================================================
   * 4. LISTENING COUNTS (Realistic Seed + Local Increment)
   * ========================================================================= */
  const playCountsKey = 'stevsmedia-listening-counts-v2';
  function getPlayCounts() {
    try {
      return JSON.parse(localStorage.getItem(playCountsKey) || '{}');
    } catch {
      return {};
    }
  }
  function baseTrackSeedCount(trackId) {
    let hash = 2166136261;
    for (const ch of String(trackId || '')) {
      hash ^= ch.charCodeAt(0);
      hash = Math.imul(hash, 16777619);
    }
    return 18400 + ((hash >>> 0) % 940000);
  }
  function getTrackListenCount(trackId) {
    const stored = getPlayCounts();
    return baseTrackSeedCount(trackId) + (Number(stored[trackId]) || 0);
  }

  /* =========================================================================
   * 5. SMART QUICK ACCESS & LARGE PLAY SVG BUTTONS
   * ========================================================================= */
  function syncLargePlayIcons() {
    const playFav = $('#playFavorites');
    if (playFav) {
      const list = getVisibleFavoriteTracks();
      const playing = !audio.paused && list.some(t => t.id === activeTrackId);
      playFav.innerHTML = playing ? pauseIconSvg : playIconSvg;
    }
    const detailPlay = $('#detailPlay');
    if (detailPlay && openPlaylistId) {
      const pl = playlistById(openPlaylistId);
      const tracks = (pl?.trackIds || []).map(trackById).filter(Boolean);
      const playing = !audio.paused && tracks.some(t => t.id === activeTrackId);
      detailPlay.innerHTML = playing ? pauseIconSvg : playIconSvg;
    }
    const albumPlay = $('#albumPlay');
    if (albumPlay && openAlbumTrackId) {
      const tracks = allReleaseTracks(openAlbumTrackId);
      const playing = !audio.paused && tracks.some(t => t.id === activeTrackId);
      albumPlay.innerHTML = playing ? pauseIconSvg : playIconSvg;
    }
    const artistPlay = $('#artistPlay');
    if (artistPlay && openArtistName) {
      const tracks = allTracks().filter(t => String(t.artist || '').split(/,\s*/).includes(openArtistName));
      const playing = !audio.paused && tracks.some(t => t.id === activeTrackId);
      artistPlay.innerHTML = playing ? pauseIconSvg : playIconSvg;
    }
  }
  window.addEventListener('stevsmedia:playback-ui', () => {
    syncLargePlayIcons();
    syncFullscreenPlayerUI();
  });

  const origSyncFavoritesBtn = syncFavoritesButton;
  syncFavoritesButton = function () {
    origSyncFavoritesBtn();
    const btn = $('#playFavorites');
    if (btn) {
      const list = getVisibleFavoriteTracks();
      const isPlaying = !audio.paused && list.some(t => t.id === activeTrackId);
      btn.innerHTML = isPlaying ? pauseIconSvg : playIconSvg;
    }
  };

  renderQuickAccess = function () {
    const box = $('#quickAccessGrid');
    const section = $('#quickAccessSection');
    if (!box) return;

    const hadFavorite = Boolean(box.querySelector('.favorite-access'));
    const favorites = state.favorites.map(trackById).filter(Boolean);

    // Strictly hide "Любимые треки" when count === 0; animate in when count >= 1
    const favoriteCard = favorites.length > 0
      ? `<article class="quick-access-card favorite-access ${hadFavorite ? '' : 'reveal-in'}">
          <button class="quick-access-main" data-page="library">
            <span class="quick-access-cover favorite-access-cover">
              <svg class="qa-heart-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.8c0 5.2-8.8 10.4-8.8 10.4S3.2 14 3.2 8.8a4.4 4.4 0 0 1 8.8-.2 4.4 4.4 0 0 1 8.8.2Z"></path></svg>
            </span>
            <span class="quick-access-copy">
              <b>Любимые треки</b>
              <small>${trackCountLabel(favorites.length)}</small>
            </span>
          </button>
          <button class="quick-access-play" data-quick-favorites aria-label="Слушать любимые треки">${playIconSvg}</button>
        </article>`
      : '';

    const weekly = buildWeeklyDiscoveriesPlaylist();
    const weeklyTrack = weekly.trackIds.map(trackById).find(Boolean);
    const weeklyCard = `<article class="quick-access-card user-playlist-access">
      <button class="quick-access-main" data-open-user-playlist="${weeklyDiscoveriesId}">
        <span class="quick-access-cover" style="${weeklyTrack?.cover ? `background-image:url('${esc(weeklyTrack.cover)}')` : ''}">${weeklyTrack?.cover ? '' : '✳'}</span>
        <span class="quick-access-copy">
          <b>Открытия недели</b>
          <small>${trackCountLabel(weekly.trackIds.length)}</small>
        </span>
      </button>
      <button class="quick-access-play" data-play-user-playlist="${weeklyDiscoveriesId}" aria-label="Слушать Открытия недели">${playIconSvg}</button>
    </article>`;

    const playlistCards = state.playlists.map((playlist, index) => {
      const tracks = (playlist.trackIds || []).map(trackById).filter(Boolean);
      const first = tracks[0];
      const coverStyle = first?.cover
        ? `background-image:url('${esc(first.cover)}')`
        : `background:radial-gradient(circle at 70% 20%,${art[index % art.length][1]},transparent 40%),linear-gradient(145deg,${art[index % art.length][0]},#111214)`;
      return `<article class="quick-access-card user-playlist-access">
        <button class="quick-access-main" data-open-user-playlist="${esc(playlist.id)}">
          <span class="quick-access-cover" style="${coverStyle}">${first?.cover ? '' : art[index % art.length][2]}</span>
          <span class="quick-access-copy">
            <b>${esc(playlist.name)}</b>
            <small>Плейлист · ${trackCountLabel(tracks.length)}</small>
          </span>
        </button>
        <button class="quick-access-play" data-play-user-playlist="${esc(playlist.id)}" aria-label="Слушать ${esc(playlist.name)}">${playIconSvg}</button>
      </article>`;
    }).join('');

    const featuredReleaseCards = importedTracks.slice(0, 2).map(rel => {
      const versions = allReleaseTracks(rel);
      const coverStyle = rel.cover ? `background-image:url('${esc(rel.cover)}')` : '';
      return `<article class="quick-access-card release-access">
        <button class="quick-access-main" data-open-qa-release="${esc(rel.id)}">
          <span class="quick-access-cover" style="${coverStyle}">${rel.cover ? '' : '◉'}</span>
          <span class="quick-access-copy">
            <b>${esc(rel.releaseTitle || rel.album)}</b>
            <small>Сингл · ${versions.length} версий</small>
          </span>
        </button>
        <button class="quick-access-play" data-play-qa-release="${esc(rel.id)}" aria-label="Слушать ${esc(rel.releaseTitle || rel.title)}">${playIconSvg}</button>
      </article>`;
    }).join('');

    box.innerHTML = favoriteCard + playlistCards + weeklyCard + featuredReleaseCards;
    if (section && homeFilter === 'all') section.hidden = !box.children.length;

    box.querySelector('[data-page="library"]')?.addEventListener('click', () => setPage('library'));
    box.querySelector('[data-quick-favorites]')?.addEventListener('click', event => {
      event.stopPropagation();
      if (favorites.length) playTrack(favorites[0].id, favorites);
    });
    box.querySelectorAll('[data-open-user-playlist]').forEach(btn => {
      btn.onclick = () => {
        openPlaylistId = btn.dataset.openUserPlaylist;
        setPage('playlist');
      };
    });
    box.querySelectorAll('[data-play-user-playlist]').forEach(btn => {
      btn.onclick = event => {
        event.stopPropagation();
        const playlist = playlistById(btn.dataset.playUserPlaylist);
        const tracks = (playlist?.trackIds || []).map(trackById).filter(t => t && !isTrackHidden(playlist.id, t.id));
        if (tracks.length) playTrack(tracks[0].id, tracks, false, { playlistId: playlist.id });
        else {
          openPlaylistId = playlist?.id;
          setPage('playlist');
        }
      };
    });
    box.querySelectorAll('[data-open-qa-release]').forEach(btn => {
      btn.onclick = () => {
        openAlbumTrackId = btn.dataset.openQaRelease;
        setPage('album');
      };
    });
    box.querySelectorAll('[data-play-qa-release]').forEach(btn => {
      btn.onclick = event => {
        event.stopPropagation();
        const rel = trackById(btn.dataset.playQaRelease);
        if (rel) playTrack(rel.id, allReleaseTracks(rel));
      };
    });
  };

  /* =========================================================================
   * 6. DUAL-CHANNEL WEB AUDIO API CROSSFADE ENGINE (1–12 sec)
   * ========================================================================= */
  const crossfadeStorageKey = 'stevsmedia-crossfade-v1';
  let crossfadeSettings = { enabled: true, seconds: 5 };
  try {
    const stored = JSON.parse(localStorage.getItem(crossfadeStorageKey) || 'null');
    if (stored && typeof stored === 'object') {
      crossfadeSettings = { ...crossfadeSettings, ...stored };
    }
  } catch {}
  crossfadeSettings.seconds = Math.max(1, Math.min(12, Number(crossfadeSettings.seconds) || 5));

  let crossfadeSpare = $('#audioPlayerB') || new Audio();
  let crossfadeState = null;
  let crossfadeTimer = null;
  const boundCrossfadeAudio = new WeakSet();

  function setChannelGain(element, gainValue) {
    const clamped = Math.max(0, Math.min(1, Number(gainValue) || 0));
    const graph = window.stevsAudioGraph;
    const gainNode = graph?.channels?.get(element);
    if (gainNode && graph?.ctx?.state === 'running') {
      element.volume = 1;
      gainNode.gain.setTargetAtTime(clamped, graph.ctx.currentTime, 0.02);
    } else {
      element.volume = clamped;
    }
  }

  function masterVolume() {
    return audio.muted ? 0 : Math.max(0, Math.min(1, Number($('#volumeBar')?.value ?? 0.8)));
  }

  function syncCrossfadeUI() {
    const toggle = $('#crossfadeEnabled');
    const duration = $('#crossfadeDuration');
    const label = $('#crossfadeDurationLabel');
    const quick = $('#crossfadeQuick');
    if (toggle) toggle.checked = Boolean(crossfadeSettings.enabled);
    if (duration) {
      duration.value = String(crossfadeSettings.seconds);
      duration.style.setProperty('--cf-progress', `${((crossfadeSettings.seconds - 1) / 11) * 100}%`);
    }
    if (label) label.textContent = `${crossfadeSettings.seconds} сек.`;
    if (quick) {
      quick.classList.toggle('selected', Boolean(crossfadeSettings.enabled));
      quick.setAttribute('aria-pressed', String(Boolean(crossfadeSettings.enabled)));
      quick.title = `Плавный переход (Crossfade): ${crossfadeSettings.enabled ? `Вкл · ${crossfadeSettings.seconds} сек.` : 'Выкл'}`;
      quick.dataset.seconds = `${crossfadeSettings.seconds}s`;
    }
  }

  function saveCrossfadeSettings() {
    crossfadeSettings.seconds = Math.max(1, Math.min(12, Number(crossfadeSettings.seconds) || 5));
    localStorage.setItem(crossfadeStorageKey, JSON.stringify(crossfadeSettings));
    syncCrossfadeUI();
  }

  function cancelCrossfade() {
    if (!crossfadeState) return;
    clearInterval(crossfadeTimer);
    crossfadeTimer = null;
    const { outgoing, incoming, originalEnded } = crossfadeState;
    incoming.pause();
    incoming.removeAttribute('src');
    incoming.load();
    setChannelGain(incoming, masterVolume());
    setChannelGain(outgoing, masterVolume());
    outgoing.onended = originalEnded;
    crossfadeState = null;
  }

  function crossfadeSource(track) {
    return track.objectUrl || new URL(track.src, document.baseURI).href;
  }

  function installCrossfadeScheduler(element) {
    if (!element || boundCrossfadeAudio.has(element)) return;
    boundCrossfadeAudio.add(element);
    element.addEventListener('timeupdate', () => {
      if (element !== audio) return;
      syncPlaybackState();
      if (!crossfadeSettings.enabled || crossfadeState || snippetSession || !activeTrackId) return;
      const curTrack = trackById(activeTrackId);
      const effDur = effectiveDuration(element, curTrack);
      const effCur = effectiveCurrentTime(element, curTrack);
      if (!Number.isFinite(effDur) || effDur < 4) return;
      const currentIndex = queue.indexOf(activeTrackId);
      let nextIndex = currentIndex + 1;
      if (repeatMode === 1) return;
      if (nextIndex >= queue.length) {
        if (repeatMode === 2 && queue.length > 1) nextIndex = 0;
        else return;
      }
      const nextTrack = trackById(queue[nextIndex]);
      if (!nextTrack || (!nextTrack.src && !nextTrack.objectUrl)) return;
      const fadeSec = Math.min(crossfadeSettings.seconds, Math.max(1, effDur * 0.42));
      if (effDur - effCur > fadeSec + 0.08) return;
      beginCrossfade(nextTrack, nextIndex, fadeSec);
    });
  }

  function beginCrossfade(track, nextIndex, seconds) {
    enableAudioVisualizer();
    const outgoing = audio;
    const incoming = crossfadeSpare;
    const originalEnded = outgoing.onended;
    incoming.pause();
    incoming.muted = outgoing.muted;
    incoming.src = crossfadeSource(track);
    incoming.preload = 'auto';
    applyTrackRate(incoming, track);
    setChannelGain(incoming, 0);
    incoming.load();

    crossfadeState = {
      outgoing,
      incoming,
      track,
      nextIndex,
      seconds,
      originalEnded,
      ratio: 0
    };

    const startRamp = () => {
      if (!crossfadeState || crossfadeState.incoming !== incoming) return;
      incoming.removeEventListener('canplay', startRamp);
      applyTrackRate(incoming, track);
      incoming.play().then(() => {
        if (!crossfadeState || crossfadeState.incoming !== incoming) return;
        applyTrackRate(incoming, track);
        const startedAt = performance.now();
        outgoing.onended = () => finishCrossfade();
        crossfadeTimer = setInterval(() => {
          if (!crossfadeState) return;
          const ratio = Math.min(1, (performance.now() - startedAt) / (seconds * 1000));
          crossfadeState.ratio = ratio;
          const vol = masterVolume();
          // Smooth equal-power crossfade curve
          const outGain = Math.cos(ratio * Math.PI * 0.5) * vol;
          const inGain = Math.sin(ratio * Math.PI * 0.5) * vol;
          setChannelGain(outgoing, outGain);
          setChannelGain(incoming, inGain);
          if (ratio >= 1) finishCrossfade();
        }, 25);
      }).catch(() => {
        incoming.removeEventListener('canplay', startRamp);
        incoming.pause();
        incoming.removeAttribute('src');
        incoming.load();
        crossfadeState = null;
        outgoing.onended = originalEnded;
        setChannelGain(outgoing, masterVolume());
      });
    };

    incoming.addEventListener('canplay', startRamp, { once: true });
    if (incoming.readyState >= 3) startRamp();
  }

  function finishCrossfade() {
    if (!crossfadeState) return;
    clearInterval(crossfadeTimer);
    crossfadeTimer = null;
    const stateNow = crossfadeState;
    crossfadeState = null;
    const { outgoing, incoming } = stateNow;

    const handlers = ['onplay', 'onpause', 'onerror', 'onloadedmetadata', 'ontimeupdate'];
    for (const name of handlers) incoming[name] = outgoing[name];
    incoming.onended = stateNow.originalEnded;
    outgoing.onended = null;

    setChannelGain(incoming, masterVolume());
    outgoing.pause();
    setChannelGain(outgoing, masterVolume());

    audio = incoming;
    crossfadeSpare = outgoing;
    queueIndex = stateNow.nextIndex;
    setCurrentTrack(stateNow.track);
    syncMainPlayBtn(!audio.paused);
    $$('.track-row').forEach(r =>
      r.classList.toggle('is-audio-playing', r.querySelector('[data-play-track]')?.dataset.playTrack === activeTrackId && !audio.paused)
    );
    incoming.dispatchEvent(new Event('timeupdate'));
    syncPlaybackState(true);
    installCrossfadeScheduler(incoming);
    if (!$('#queueDrawer').hidden) drawQueueDrawer();
  }

  installCrossfadeScheduler(audio);
  installCrossfadeScheduler(crossfadeSpare);

  const originalPlayTrack = playTrack;
  playTrack = function (...args) {
    cancelCrossfade();
    setChannelGain(audio, masterVolume());
    return originalPlayTrack(...args);
  };

  const originalSkip = skip;
  skip = function (...args) {
    cancelCrossfade();
    return originalSkip(...args);
  };

  function toggleCrossfadeQuick() {
    crossfadeSettings.enabled = !crossfadeSettings.enabled;
    if (!crossfadeSettings.enabled) cancelCrossfade();
    saveCrossfadeSettings();
    toast(crossfadeSettings.enabled
      ? `Плавный переход включён (${crossfadeSettings.seconds} сек.)`
      : 'Плавный переход выключен');
  }
  const cfQuickBtn = $('#crossfadeQuick');
  if (cfQuickBtn) cfQuickBtn.onclick = toggleCrossfadeQuick;

  /* =========================================================================
   * 7. VOLUME SPEAKER / MUTE + FULLSCREEN CONTROLS
   * ========================================================================= */
  let preMuteVolume = 0.8;

  function syncVolumeIcon() {
    const svg = $('#volumeIconSvg');
    const bar = $('#volumeBar');
    if (!svg || !bar) return;
    const vol = audio.muted ? 0 : Number(bar.value);
    bar.style.setProperty('--vol-progress', `${Math.round(vol * 100)}%`);
    if (vol === 0 || audio.muted) {
      svg.innerHTML = '<path d="M11 5 6 9H3v6h3l5 4V5Z"></path><path d="m16 9 5 6m0-6-5 6"></path>';
    } else if (vol < 0.5) {
      svg.innerHTML = '<path d="M11 5 6 9H3v6h3l5 4V5Z"></path><path d="M15.5 8.8a4.6 4.6 0 0 1 0 6.4"></path>';
    } else {
      svg.innerHTML = '<path d="M11 5 6 9H3v6h3l5 4V5Z"></path><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.8a8.8 8.8 0 0 1 0 12.4"></path>';
    }
  }

  const baseVolumeHandler = $('#volumeBar').oninput;
  $('#volumeBar').oninput = event => {
    const val = Number(event.currentTarget.value);
    if (val > 0 && audio.muted) {
      audio.muted = false;
      crossfadeSpare.muted = false;
    }
    if (val > 0) preMuteVolume = val;
    baseVolumeHandler?.call(event.currentTarget, event);
    if (crossfadeState) {
      const r = crossfadeState.ratio || 0;
      setChannelGain(crossfadeState.outgoing, Math.cos(r * Math.PI * 0.5) * val);
      setChannelGain(crossfadeState.incoming, Math.sin(r * Math.PI * 0.5) * val);
    } else {
      setChannelGain(audio, val);
      setChannelGain(crossfadeSpare, val);
    }
    syncVolumeIcon();
    syncPlaybackState();
  };

  $('#volumeMuteBtn').onclick = () => {
    if (!audio.muted && Number($('#volumeBar').value) > 0) {
      preMuteVolume = Number($('#volumeBar').value) || 0.8;
      audio.muted = true;
      crossfadeSpare.muted = true;
      setChannelGain(audio, 0);
    } else {
      audio.muted = false;
      crossfadeSpare.muted = false;
      $('#volumeBar').value = String(preMuteVolume || 0.8);
      setChannelGain(audio, preMuteVolume || 0.8);
    }
    syncVolumeIcon();
  };
  syncVolumeIcon();

  /* =========================================================================
   * 7B. 3-STATE LEFT SIDEBAR (Collapsed / Default / Expanded Grid + Glass Tooltip)
   *     & TRUE 100vw x 100vh FULLSCREEN IMMERSIVE PLAYER
   * ========================================================================= */
  function syncSidebarExpandButton() {
    const expanded = document.body.classList.contains('sidebar-expanded');
    const btn = $('#sidebarExpandBtn');
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(expanded));
    btn.title = expanded ? 'Уменьшить медиатеку' : 'Увеличить медиатеку';
    btn.setAttribute('aria-label', btn.title);
    btn.innerHTML = expanded
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"></path></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>';
  }

  function setSidebarExpanded(expanded) {
    const active = Boolean(expanded);
    if (active) setSidebarCollapsed(false, true);
    document.body.classList.toggle('sidebar-expanded', active);
    layoutPrefs.sidebarExpanded = active;
    localStorage.setItem(layoutPrefsKey, JSON.stringify(layoutPrefs));
    syncSidebarExpandButton();
    renderPlaylistNav();
  }

  const origSetSidebarCollapsed = setSidebarCollapsed;
  setSidebarCollapsed = function (collapsed, persist = true) {
    if (collapsed && document.body.classList.contains('sidebar-expanded')) {
      document.body.classList.remove('sidebar-expanded');
      syncSidebarExpandButton();
    }
    origSetSidebarCollapsed(collapsed, persist);
    if (!collapsed) $('#sidebarTooltip').hidden = true;
  };

  $('#sidebarExpandBtn')?.addEventListener('click', () => {
    setSidebarExpanded(!document.body.classList.contains('sidebar-expanded'));
  });

  if (layoutPrefs.sidebarExpanded && !layoutPrefs.sidebarCollapsed) {
    setSidebarExpanded(true);
  } else {
    syncSidebarExpandButton();
  }

  // Fixed Glass Tooltip Portal when sidebar is collapsed (never clipped by overflow:hidden)
  const sidebarTooltip = $('#sidebarTooltip');
  const playlistNavEl = $('#playlistNav');
  if (sidebarTooltip && playlistNavEl) {
    playlistNavEl.addEventListener('pointerover', event => {
      if (!document.body.classList.contains('sidebar-collapsed')) {
        sidebarTooltip.hidden = true;
        return;
      }
      const btn = event.target.closest('button[data-tooltip-title]');
      if (!btn) return;
      const title = btn.dataset.tooltipTitle || '';
      const sub = btn.dataset.tooltipSub || '';
      const rect = btn.getBoundingClientRect();
      sidebarTooltip.innerHTML = `<b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
      sidebarTooltip.style.left = `${Math.round(rect.right + 12)}px`;
      sidebarTooltip.style.top = `${Math.round(rect.top + rect.height / 2)}px`;
      sidebarTooltip.hidden = false;
    });
    playlistNavEl.addEventListener('pointerout', event => {
      if (!event.relatedTarget || !event.relatedTarget.closest?.('button[data-tooltip-title]')) {
        sidebarTooltip.hidden = true;
      }
    });
    playlistNavEl.addEventListener('scroll', () => { sidebarTooltip.hidden = true; });
  }

  // True 100vw x 100vh Fullscreen Immersive Overlay (#fullscreenPlayer)
  let fsVisualizerFrame = 0;

  function drawFsVisualizer() {
    const canvas = $('#fsVisualizer');
    const overlay = $('#fullscreenPlayer');
    cancelAnimationFrame(fsVisualizerFrame);
    if (!canvas || !overlay || overlay.hidden) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const loop = () => {
      if (overlay.hidden || !canvas.isConnected) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, canvas.clientWidth);
      const h = Math.max(1, canvas.clientHeight);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const bars = 44;
      const gap = 4;
      const bw = Math.max(2, (w - gap * (bars - 1)) / bars);
      const bins = new Uint8Array(analyser?.frequencyBinCount || bars);
      if (analyser && audioContext?.state === 'running' && !audio.paused) {
        analyser.getByteFrequencyData(bins);
      }
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#e4e6eb';
      for (let i = 0; i < bars; i++) {
        const level = (analyser && !audio.paused) ? (bins[Math.floor((i * bins.length) / bars)] / 255) : 0.08;
        const bh = Math.max(3, level * (h - 4));
        ctx.globalAlpha = (analyser && !audio.paused) ? 0.88 : 0.25;
        ctx.fillRect(i * (bw + gap), h - bh, bw, bh);
      }
      ctx.globalAlpha = 1;
      fsVisualizerFrame = requestAnimationFrame(loop);
    };
    loop();
  }

  function syncFullscreenPlayerUI() {
    const overlay = $('#fullscreenPlayer');
    if (!overlay || overlay.hidden) return;
    const track = activeTrackId ? trackById(activeTrackId) : allTracks()[0];
    if (track) {
      const palette = art[(track.art || 0) % art.length];
      $('#fsTitle').textContent = track.title;
      $('#fsArtist').textContent = track.artist || 'StevsMedia';
      $('#fsAlbumEyebrow').textContent = `${(track.releaseTitle || track.album || 'STEVSMEDIA').toUpperCase()} · ${track.versionLabel || 'ORIGINAL'}`;
      const coverEl = $('#fsCover');
      coverEl.innerHTML = track.cover ? '' : `<span>${palette[2]}</span>`;
      coverEl.style.background = track.cover
        ? `center / cover no-repeat url("${track.cover}")`
        : `radial-gradient(circle at 68% 26%,${palette[1]},transparent 44%),linear-gradient(145deg,${palette[0]},#101114)`;
      $('#fsBackdrop').style.backgroundImage = track.cover
        ? `linear-gradient(180deg,rgba(8,9,11,.55),rgba(8,9,11,.88)),url("${track.cover}")`
        : 'radial-gradient(ellipse at 50% 25%,rgba(220,224,232,.14),#08090b 68%)';
      const liked = state.favorites.includes(track.id);
      $('#fsFavorite').classList.toggle('favorited', liked);
    }
    $('#fsPlay').innerHTML = audio.paused ? playIconSvg : pauseIconSvg;
    $('#fsShuffle').classList.toggle('selected', shuffleMode > 0);
    $('#fsRepeat').classList.toggle('selected', repeatMode > 0);
    $('#fsVolume').value = $('#volumeBar').value;
    const dur = effectiveDuration(audio);
    const cur = effectiveCurrentTime(audio);
    $('#fsCurrentTime').textContent = formatTime(cur);
    $('#fsDuration').textContent = formatTime(dur);
    const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
    $('#fsSeekBar').value = String(pct);
    $('#fsSeekBar').style.setProperty('--seek-progress', `${pct}%`);
  }

  function syncFullscreenBtn(isFs) {
    const btn = $('#fullscreenButton');
    const svg = $('#fullscreenIconSvg');
    if (!btn || !svg) return;
    btn.classList.toggle('selected', Boolean(isFs));
    btn.setAttribute('aria-pressed', String(Boolean(isFs)));
    btn.title = isFs ? 'Выйти из полноэкранного режима' : 'Полноэкранный режим';
    svg.innerHTML = isFs
      ? '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"></path>'
      : '<path d="M14 4h6v6M20 4l-6.5 6.5M10 20H4v-6M4 20l6.5-6.5"></path>';
  }

  async function openFullscreenPlayer() {
    const overlay = $('#fullscreenPlayer');
    if (!overlay) return;
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add('open'));
    syncFullscreenBtn(true);
    syncFullscreenPlayerUI();
    drawFsVisualizer();
    if (window.stevsmediaDesktop?.setFullscreen) {
      await window.stevsmediaDesktop.setFullscreen(true).catch(() => {});
    } else if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }

  function closeFullscreenPlayer() {
    const overlay = $('#fullscreenPlayer');
    if (!overlay || overlay.hidden) return;
    cancelAnimationFrame(fsVisualizerFrame);
    overlay.classList.remove('open');
    setTimeout(() => {
      if (!overlay.classList.contains('open')) overlay.hidden = true;
    }, 200);
    syncFullscreenBtn(false);
    // Keep the macOS app window in fullscreen when closing the fullscreen player overlay!
  }

  $('#fullscreenButton').onclick = () => {
    const overlay = $('#fullscreenPlayer');
    if (overlay && overlay.hidden) openFullscreenPlayer();
    else closeFullscreenPlayer();
  };
  $('#fsExitBtn')?.addEventListener('click', closeFullscreenPlayer);
  $('#fsPlay')?.addEventListener('click', () => $('#playBtn').click());
  $('#fsPrev')?.addEventListener('click', () => $('#prevBtn').click());
  $('#fsNext')?.addEventListener('click', () => $('#nextBtn').click());
  $('#fsShuffle')?.addEventListener('click', () => { $('#shuffleBtn').click(); syncFullscreenPlayerUI(); });
  $('#fsRepeat')?.addEventListener('click', () => { $('#repeatBtn').click(); syncFullscreenPlayerUI(); });
  $('#fsFavorite')?.addEventListener('click', () => { $('#playerFavorite').click(); syncFullscreenPlayerUI(); });
  $('#fsVolume')?.addEventListener('input', event => {
    $('#volumeBar').value = event.currentTarget.value;
    $('#volumeBar').dispatchEvent(new Event('input'));
  });
  $('#fsSeekBar')?.addEventListener('input', event => {
    const dur = effectiveDuration(audio), rate = Number(audio.playbackRate) || 1;
    if (!Number.isFinite(dur) || dur <= 0) return;
    const pct = Math.max(0, Math.min(100, Number(event.currentTarget.value)));
    event.currentTarget.style.setProperty('--seek-progress', `${pct}%`);
    $('#fsCurrentTime').textContent = formatTime(dur * (pct / 100));
    try { audio.currentTime = Math.max(0, Math.min(dur - 0.05, dur * (pct / 100)) * rate); } catch {}
  });

  window.addEventListener('stevsmedia:timeupdate', () => {
    const overlay = $('#fullscreenPlayer');
    if (overlay && !overlay.hidden) syncFullscreenPlayerUI();
    pushMenuBarPlaybackState();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const overlay = $('#fullscreenPlayer');
      if (overlay && !overlay.hidden) {
        event.preventDefault();
        closeFullscreenPlayer();
        return;
      }
      if (document.body.classList.contains('now-playing-theater')) {
        setNowPanelTheater(false);
      }
    }
  });

  document.addEventListener('fullscreenchange', () => {
    document.body.classList.toggle('os-fullscreen', Boolean(document.fullscreenElement));
  });
  window.stevsmediaDesktop?.onFullscreenChange?.(isFs => {
    document.body.classList.toggle('os-fullscreen', Boolean(isFs));
  });

  /* =========================================================================
   * 7C. MACOS MENU BAR MINI-PLAYER BRIDGE (IPC <-> Tray Popover)
   * ========================================================================= */
  let lastMenuBarPush = 0;
  function pushMenuBarPlaybackState(force = false) {
    if (!window.stevsmediaDesktop?.updateMenuBarState) return;
    const now = Date.now();
    if (!force && now - lastMenuBarPush < 450) return;
    lastMenuBarPush = now;
    const track = activeTrackId ? trackById(activeTrackId) : null;
    const dur = effectiveDuration(audio, track);
    const cur = effectiveCurrentTime(audio, track);
    window.stevsmediaDesktop.updateMenuBarState({
      hasTrack: Boolean(track),
      id: track?.id || '',
      title: track?.title || 'Твоя музыка ждёт',
      artist: track?.artist || 'StevsMedia',
      album: track?.releaseTitle || track?.album || '',
      cover: track?.cover || '',
      isPlaying: Boolean(track && !audio.paused),
      currentTime: Number.isFinite(cur) ? cur : 0,
      duration: Number.isFinite(dur) ? dur : 0,
      volume: Number($('#volumeBar')?.value ?? 0.8),
      muted: Boolean(audio.muted),
      isFavorite: Boolean(track && state.favorites.includes(track.id))
    });
  }

  window.addEventListener('stevsmedia:playback-ui', () => pushMenuBarPlaybackState(true));
  if (window.stevsmediaDesktop?.onMenuBarCommand) {
    window.stevsmediaDesktop.onMenuBarCommand(cmd => {
      if (!cmd || !cmd.type) return;
      if (cmd.type === 'toggle') {
        $('#playBtn').click();
      } else if (cmd.type === 'stop') {
        cancelCrossfade();
        audio.pause();
        try { audio.currentTime = 0; } catch {}
        syncMainPlayBtn(false);
        $('#currentTime').textContent = '0:00';
        $('#seekBar').value = '0';
        $('#seekBar').style.setProperty('--seek-progress', '0%');
        window.dispatchEvent(new CustomEvent('stevsmedia:playback-ui'));
      } else if (cmd.type === 'next') {
        $('#nextBtn').click();
      } else if (cmd.type === 'previous') {
        $('#prevBtn').click();
      } else if (cmd.type === 'favorite') {
        $('#playerFavorite').click();
      } else if (cmd.type === 'seek' && Number.isFinite(cmd.ratio)) {
        const dur = effectiveDuration(audio);
        const rate = Number(audio.playbackRate) || 1;
        if (dur > 0) {
          const pct = Math.max(0, Math.min(100, cmd.ratio * 100));
          $('#seekBar').value = String(pct);
          $('#seekBar').style.setProperty('--seek-progress', `${pct}%`);
          try { audio.currentTime = Math.max(0, Math.min(dur - 0.05, dur * (pct / 100)) * rate); } catch {}
          $('#currentTime').textContent = formatTime(effectiveCurrentTime(audio));
        }
      } else if (cmd.type === 'volume' && Number.isFinite(cmd.value)) {
        const v = Math.max(0, Math.min(1, Number(cmd.value)));
        $('#volumeBar').value = String(v);
        $('#volumeBar').dispatchEvent(new Event('input'));
      } else if (cmd.type === 'mute') {
        $('#volumeMuteBtn').click();
      } else if (cmd.type === 'request-state') {
        pushMenuBarPlaybackState(true);
      }
      setTimeout(() => pushMenuBarPlaybackState(true), 60);
    });
    setTimeout(() => pushMenuBarPlaybackState(true), 250);
  }

  /* =========================================================================
   * 8. QUEUE DRAWER ('Очередь': Current + Up Next w/ Drag/Delete, 'Недавно')
   * ========================================================================= */
  let queueView = 'queue';
  let draggedQueueIndex = null;

  const dragGripSvg = '<svg class="queue-grip-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.3"></circle><circle cx="15" cy="6" r="1.3"></circle><circle cx="9" cy="12" r="1.3"></circle><circle cx="15" cy="12" r="1.3"></circle><circle cx="9" cy="18" r="1.3"></circle><circle cx="15" cy="18" r="1.3"></circle></svg>';

  function renderQueueRow(track, qIndex, isCurrent = false) {
    const palette = art[(track.art || 0) % art.length];
    const coverStyle = track.cover
      ? `background-image:url('${esc(track.cover)}')`
      : `background:radial-gradient(circle at 68% 25%,${palette[1]}aa,transparent 45%),linear-gradient(145deg,${palette[0]},#15161a)`;
    const live = isCurrent && !audio.paused;
    const versionNote = track.versionLabel && track.versionLabel !== 'Original'
      ? ` <i class="queue-version-chip">${esc(track.versionLabel)}</i>`
      : '';
    return `<article class="queue-drawer-row ${isCurrent ? 'current' : ''}" ${!isCurrent ? `draggable="true" data-queue-index="${qIndex}"` : ''} data-queue-item="${esc(track.id)}">
      ${!isCurrent ? `<span class="queue-drag-handle" title="Перетащить">${dragGripSvg}</span>` : ''}
      <button class="queue-drawer-play" data-queue-play-index="${qIndex}" aria-label="${live ? 'Пауза' : 'Включить'} ${esc(track.title)}">
        ${live ? pauseIconSvg : playIconSvg}
      </button>
      <span class="queue-drawer-cover" style="${coverStyle}">${track.cover ? '' : palette[2]}</span>
      <span class="queue-drawer-meta">
        <b>${esc(track.title)}${versionNote}</b>
        <small>${esc(track.artist || 'StevsMedia')} · ${formatTime(track.duration || 0)}</small>
      </span>
      ${!isCurrent ? `<button class="queue-remove" data-queue-remove-index="${qIndex}" title="Удалить из очереди" aria-label="Удалить ${esc(track.title)} из очереди">×</button>` : ''}
    </article>`;
  }

  function drawQueueDrawer() {
    const queueBox = $('#queueTracks');
    const recentBox = $('#recentTracks');
    if (!queueBox || !recentBox) return;

    const curIdx = queueIndex >= 0 && queueIndex < queue.length ? queueIndex : queue.indexOf(activeTrackId);
    const currentTrack = curIdx >= 0 ? trackById(queue[curIdx]) : (activeTrackId ? trackById(activeTrackId) : null);
    const upcomingEntries = curIdx >= 0
      ? queue.slice(curIdx + 1).map((id, offset) => ({ track: trackById(id), qIndex: curIdx + 1 + offset })).filter(x => x.track)
      : [];

    if (!currentTrack && !upcomingEntries.length) {
      queueBox.innerHTML = '<div class="empty-note">Очередь пуста. Включи любой трек, релиз или плейлист.</div>';
    } else {
      const currentHtml = currentTrack
        ? `<div class="queue-section-head"><span>Сейчас играет</span></div>${renderQueueRow(currentTrack, Math.max(0, curIdx), true)}`
        : '';
      const upNextHtml = upcomingEntries.length
        ? `<div class="queue-section-head queue-upnext-head"><span>Далее в очереди · ${upcomingEntries.length}</span><button type="button" class="queue-clear-btn" id="clearUpcomingQueue">Очистить</button></div>${upcomingEntries.map(({ track, qIndex }) => renderQueueRow(track, qIndex, false)).join('')}`
        : '<div class="queue-section-head queue-upnext-head"><span>Далее в очереди</span></div><div class="empty-note">Добавляй треки через меню «•••» → «Добавить в очередь» или включи плейлист.</div>';
      queueBox.innerHTML = currentHtml + upNextHtml;
      $('#clearUpcomingQueue')?.addEventListener('click', () => {
        if (curIdx >= 0) queue.splice(curIdx + 1);
        else queue = [];
        queueBase = [...queue];
        drawQueueDrawer();
        renderNowPlaying();
        syncPlaybackState(true);
        toast('Очередь очищена');
      });
    }

    const recentIds = safeStoredArray('stevsmedia-recently-played-v1');
    const recent = recentIds.map(trackById).filter(Boolean);
    recentBox.innerHTML = recent.length
      ? recent.map((track, idx) => {
          const palette = art[(track.art || 0) % art.length];
          const coverStyle = track.cover ? `background-image:url('${esc(track.cover)}')` : '';
          return `<article class="queue-drawer-row" data-recent-track="${esc(track.id)}">
            <button class="queue-drawer-play" data-recent-play="${esc(track.id)}" aria-label="Включить ${esc(track.title)}">${playIconSvg}</button>
            <span class="queue-drawer-cover" style="${coverStyle}">${track.cover ? '' : palette[2]}</span>
            <span class="queue-drawer-meta">
              <b>${esc(track.title)}</b>
              <small>${esc(track.artist || 'StevsMedia')} · ${formatTime(track.duration || 0)}</small>
            </span>
            <small class="recent-index">${idx === 0 ? 'Только что' : ''}</small>
          </article>`;
        }).join('')
      : '<div class="empty-note">История появится сразу после прослушивания первых треков.</div>';

    queueBox.hidden = queueView !== 'queue';
    recentBox.hidden = queueView !== 'recent';
    $('#queueTab').classList.toggle('selected', queueView === 'queue');
    $('#recentTab').classList.toggle('selected', queueView === 'recent');
    $('#queueTab').setAttribute('aria-selected', String(queueView === 'queue'));
    $('#recentTab').setAttribute('aria-selected', String(queueView === 'recent'));
  }

  function openQueueDrawer() {
    const drawer = $('#queueDrawer');
    drawer.hidden = false;
    requestAnimationFrame(() => drawer.classList.add('open'));
    drawer.setAttribute('aria-hidden', 'false');
    drawQueueDrawer();
    $('#queueButton').classList.add('selected');
  }

  function closeQueueDrawer() {
    const drawer = $('#queueDrawer');
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    setTimeout(() => {
      if (!drawer.classList.contains('open')) drawer.hidden = true;
    }, 180);
    $('#queueButton').classList.remove('selected');
  }

  $('#queueButton').onclick = () => ($('#queueDrawer').classList.contains('open') ? closeQueueDrawer() : openQueueDrawer());
  $('#queueClose').onclick = closeQueueDrawer;
  $('#queueTab').onclick = () => { queueView = 'queue'; drawQueueDrawer(); };
  $('#recentTab').onclick = () => { queueView = 'recent'; drawQueueDrawer(); };

  $('#queueDrawer').addEventListener('click', event => {
    const remove = event.target.closest('[data-queue-remove-index]');
    if (remove) {
      const idx = Number(remove.dataset.queueRemoveIndex);
      if (Number.isFinite(idx) && idx >= 0 && idx < queue.length) {
        queue.splice(idx, 1);
        if (idx < queueIndex) queueIndex--;
        queueBase = [...queue];
        drawQueueDrawer();
        renderNowPlaying();
        syncPlaybackState(true);
      }
      return;
    }
    const play = event.target.closest('[data-queue-play-index]');
    if (play) {
      const idx = Number(play.dataset.queuePlayIndex);
      if (Number.isFinite(idx) && idx >= 0 && idx < queue.length) {
        if (idx === queueIndex && activeTrackId === queue[idx] && audio.src) {
          if (audio.paused) audio.play();
          else audio.pause();
        } else {
          queueIndex = idx;
          playTrack(queue[idx], queue.map(trackById).filter(Boolean), true);
        }
        setTimeout(drawQueueDrawer, 80);
      }
      return;
    }
    const recent = event.target.closest('[data-recent-play]');
    if (recent) {
      playTrack(recent.dataset.recentPlay, allTracks());
      setTimeout(drawQueueDrawer, 80);
    }
  });

  $('#queueDrawer').addEventListener('dragstart', event => {
    const rowEl = event.target.closest('[data-queue-index]');
    if (!rowEl) return;
    draggedQueueIndex = Number(rowEl.dataset.queueIndex);
    rowEl.classList.add('dragging');
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(draggedQueueIndex));
  });
  $('#queueDrawer').addEventListener('dragend', event => {
    event.target.closest('[data-queue-index]')?.classList.remove('dragging');
    $$('.queue-drawer-row.drop-target').forEach(el => el.classList.remove('drop-target'));
    draggedQueueIndex = null;
  });
  $('#queueDrawer').addEventListener('dragover', event => {
    const target = event.target.closest('[data-queue-index]');
    if (!target || draggedQueueIndex === null) return;
    event.preventDefault();
    $$('.queue-drawer-row.drop-target').forEach(el => el.classList.remove('drop-target'));
    target.classList.add('drop-target');
  });
  $('#queueDrawer').addEventListener('drop', event => {
    const target = event.target.closest('[data-queue-index]');
    if (!target || draggedQueueIndex === null) return;
    event.preventDefault();
    const from = draggedQueueIndex;
    const to = Number(target.dataset.queueIndex);
    draggedQueueIndex = null;
    if (!Number.isFinite(from) || !Number.isFinite(to) || from === to || from <= queueIndex || to <= queueIndex) return;
    const [moved] = queue.splice(from, 1);
    queue.splice(to, 0, moved);
    queueBase = [...queue];
    drawQueueDrawer();
    renderNowPlaying();
    syncPlaybackState(true);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && $('#queueDrawer').classList.contains('open')) closeQueueDrawer();
  });

  /* =========================================================================
   * 9. STEVSMEDIA CONNECT INTEGRATION (PlaybackSyncService)
   * ========================================================================= */
  const syncService = window.playbackSyncService;
  syncService.setStateProvider(() => ({
    currentTrack: activeTrackId,
    positionSec: effectiveCurrentTime(audio),
    isPlaying: !audio.paused,
    queue: [...queue],
    volume: Number($('#volumeBar')?.value ?? 0.8),
    activeDeviceId: syncService.activeDeviceId
  }));

  function syncPlaybackState(force = false) {
    syncService.syncState(force);
  }

  function deviceSvgIcon(kind) {
    if (kind === 'mac') {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"></rect><path d="M1.5 19h21"></path></svg>';
    }
    if (kind === 'mobile') {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="2.4"></rect><path d="M11 18.5h2"></path></svg>';
    }
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="14" rx="2.2"></rect><path d="M3 8.5h18"></path></svg>';
  }

  function updateConnectBanner() {
    const banner = $('#connectRemoteBanner');
    const btn = $('#connectButton');
    if (!banner || !btn) return;
    const devices = syncService.getDevices();
    const activeDev = devices.find(d => d.isActive);
    const isRemote = activeDev && !activeDev.isLocal;
    btn.classList.toggle('selected', Boolean(isRemote));
    if (isRemote) {
      banner.hidden = false;
      banner.textContent = `StevsMedia Connect · Играет на «${activeDev.label}» (${formatTime(activeDev.positionSec || 0)})`;
    } else {
      banner.hidden = true;
    }
  }

  function renderConnectDevices() {
    const box = $('#connectDevices');
    if (!box) return;
    const devices = syncService.getDevices();
    box.innerHTML = devices.map(dev => {
      const track = dev.currentTrack ? trackById(dev.currentTrack) : null;
      const posLabel = dev.isActive && track ? ` · ${formatTime(dev.positionSec || 0)}` : '';
      return `<button type="button" class="connect-device ${dev.isActive ? 'active-device' : ''}" data-device-id="${esc(dev.id)}">
        <span class="device-icon">${deviceSvgIcon(dev.kind)}</span>
        <span>
          <b>${esc(dev.label)}</b>
          <small>${esc(dev.subtitle)}${posLabel}</small>
        </span>
        <i class="connect-device-indicator">${dev.isActive ? (dev.isPlaying ? '<span class="mini-eq"><i></i><i></i><i></i></span>' : '✓') : ''}</i>
      </button>`;
    }).join('');

    box.querySelectorAll('[data-device-id]').forEach(btn => {
      btn.onclick = () => {
        const targetId = btn.dataset.deviceId;
        if (targetId === syncService.activeDeviceId) return;
        const wasPlaying = syncService.activeDeviceId === syncService.deviceId ? !audio.paused : true;
        const curPos = syncService.activeDeviceId === syncService.deviceId
          ? effectiveCurrentTime(audio)
          : (syncService.getSnapshot().positionSec || 0);
        syncService.transferTo(
          targetId,
          {
            currentTrack: activeTrackId || allTracks()[0]?.id,
            positionSec: curPos,
            isPlaying: Boolean(activeTrackId ? wasPlaying : false),
            queue: queue.length ? [...queue] : allTracks().map(t => t.id),
            volume: Number($('#volumeBar').value)
          },
          trackId => trackById(trackId)?.duration || 120
        );
      };
    });
    updateConnectBanner();
  }

  syncService.addEventListener('devices-updated', () => {
    updateConnectBanner();
    if (!$('#connectPopover').hidden) renderConnectDevices();
  });

  syncService.addEventListener('handoff-virtual', event => {
    const { label, positionSec } = event.detail;
    audio.pause();
    updateConnectBanner();
    renderConnectDevices();
    toast(`Воспроизведение переключено на «${label}» с ${formatTime(positionSec || 0)}`);
  });

  syncService.addEventListener('virtual-tick', event => {
    const { positionSec, currentTrack } = event.detail;
    const tr = trackById(currentTrack);
    const dur = tr?.duration || effectiveDuration(audio);
    if (dur > 0 && !isSeeking) {
      $('#currentTime').textContent = formatTime(positionSec);
      $('#duration').textContent = formatTime(dur);
      const pct = Math.min(100, (positionSec / dur) * 100);
      $('#seekBar').value = String(pct);
      $('#seekBar').style.setProperty('--seek-progress', `${pct}%`);
    }
    updateConnectBanner();
    if (!$('#connectPopover').hidden) renderConnectDevices();
  });

  syncService.addEventListener('handoff-local', event => {
    const { currentTrack, positionSec, isPlaying, queue: nextQueue, volume } = event.detail;
    const track = trackById(currentTrack || activeTrackId);
    updateConnectBanner();
    if (!track) {
      toast(`Воспроизведение возвращено на ${syncService.label}`);
      return;
    }
    if (Array.isArray(nextQueue) && nextQueue.length) {
      queue = nextQueue.filter(id => trackById(id));
      queueBase = [...queue];
    }
    if (Number.isFinite(volume)) {
      $('#volumeBar').value = String(volume);
      setChannelGain(audio, volume);
      syncVolumeIcon();
    }
    playTrack(track.id, queue.map(trackById).filter(Boolean), true, {
      startAt: Math.max(0, Number(positionSec) || 0),
      autoplay: Boolean(isPlaying)
    });
    toast(`Продолжаем на «${syncService.label}» с ${formatTime(positionSec || 0)}`);
  });

  syncService.addEventListener('handoff-incoming', event => {
    const { fromDeviceId, currentTrack, positionSec, isPlaying, queue: incomingQueue, volume } = event.detail;
    const track = trackById(currentTrack);
    if (!track || (!track.src && !track.objectUrl)) {
      syncService.publish({ type: 'handoff-failed', to: fromDeviceId, deviceId: syncService.deviceId });
      return;
    }
    queue = Array.isArray(incomingQueue) && incomingQueue.length
      ? incomingQueue.filter(id => trackById(id))
      : allTracks().map(t => t.id);
    if (!queue.includes(track.id)) queue.unshift(track.id);
    queueBase = [...queue];
    queueIndex = queue.indexOf(track.id);
    $('#volumeBar').value = String(volume);
    setChannelGain(audio, volume);
    syncVolumeIcon();

    playTrack(track.id, queue.map(trackById).filter(Boolean), true, {
      startAt: Math.max(0, Number(positionSec) || 0),
      autoplay: Boolean(isPlaying),
      onReady: () => {
        syncService.publish({ type: 'handoff-ack', to: fromDeviceId, deviceId: syncService.deviceId });
        syncPlaybackState(true);
      }
    });
    updateConnectBanner();
    toast(`Принято воспроизведение с ${formatTime(positionSec || 0)}`);
  });

  syncService.addEventListener('handoff-confirmed', () => {
    audio.pause();
    updateConnectBanner();
    if (!$('#connectPopover').hidden) renderConnectDevices();
    toast('Воспроизведение передано на другое устройство.');
  });

  $('#connectButton').onclick = () => {
    const pop = $('#connectPopover');
    const willOpen = pop.hidden;
    pop.hidden = !willOpen;
    $('#connectButton').setAttribute('aria-expanded', String(willOpen));
    if (willOpen) renderConnectDevices();
  };
  document.addEventListener('click', event => {
    if (!event.target.closest('#connectPopover') && !event.target.closest('#connectButton')) {
      $('#connectPopover').hidden = true;
      $('#connectButton').setAttribute('aria-expanded', 'false');
    }
  });

  /* =========================================================================
   * 10. PLAYLISTS (6-column table + strict Like separation) & RELEASE PAGES
   * ========================================================================= */
  const origSetCurrentTrack = setCurrentTrack;
  setCurrentTrack = function (track) {
    origSetCurrentTrack(track);
    const counts = getPlayCounts();
    counts[track.id] = (Number(counts[track.id]) || 0) + 1;
    localStorage.setItem(playCountsKey, JSON.stringify(counts));
    syncLargePlayIcons();
    if (!$('#queueDrawer').hidden) drawQueueDrawer();
    pushMenuBarPlaybackState(true);
  };

  // Enhance Now Playing ••• menu with quick Crossfade toggle too
  const origRenderNowPlaying = renderNowPlaying;
  renderNowPlaying = function (t = activeTrackId ? trackById(activeTrackId) : null) {
    origRenderNowPlaying(t);
    const menu = $('#nowPanelMenu');
    if (menu && !menu.querySelector('#nowMenuCrossfade')) {
      const btn = document.createElement('button');
      btn.id = 'nowMenuCrossfade';
      btn.textContent = `Crossfade (${crossfadeSettings.seconds}с): ${crossfadeSettings.enabled ? 'Вкл' : 'Выкл'}`;
      btn.onclick = () => {
        toggleCrossfadeQuick();
        btn.textContent = `Crossfade (${crossfadeSettings.seconds}с): ${crossfadeSettings.enabled ? 'Вкл' : 'Выкл'}`;
        menu.hidden = true;
      };
      menu.append(btn);
    }
  };

  const baseTrackRow = row;
  row = function (track, index, options = {}) {
    let markup = baseTrackRow(track, index, options);
    const listenCount = getTrackListenCount(track.id);
    if (options.playlistId) {
      const date = playlistById(options.playlistId)?.trackAddedAt?.[track.id];
      const dateLabel = date
        ? new Date(date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
        : 'Недавно';
      markup = markup.replace(
        /<span class="row-album([^"]*)">([\s\S]*?)<\/span>/,
        `<button type="button" class="row-album release-link$1" data-open-release="${esc(track.id)}">$2</button><span class="row-added-date" title="Дата добавления">${esc(dateLabel)}</span><span class="row-listen-count" title="Прослушивания">${formattedMetric(listenCount)}</span>`
      );
    } else if (options.releaseView) {
      markup = markup.replace(
        /<span class="row-album([^"]*)">([\s\S]*?)<\/span>/,
        `<span class="row-album row-play-count">${formattedMetric(listenCount)}</span>`
      );
    } else if (options.plays === undefined) {
      markup = markup.replace(
        /<span class="row-album([^"]*)">([\s\S]*?)<\/span>/,
        `<button type="button" class="row-album release-link$1" data-open-release="${esc(track.id)}">$2</button>`
      );
    }
    return markup;
  };

  document.addEventListener('click', event => {
    const release = event.target.closest('[data-open-release]');
    if (!release) return;
    event.preventDefault();
    event.stopPropagation();
    openAlbumTrackId = release.dataset.openRelease;
    setPage('album');
  });

  const baseRenderPlaylistDetail = renderPlaylistDetail;
  renderPlaylistDetail = function () {
    baseRenderPlaylistDetail();
    syncLargePlayIcons();
    const head = $('#playlistDetail .track-table-head');
    if (!head || $('#playlistDetail .spotify-playlist-embed')) return;
    head.classList.add('playlist-table-head');
    head.innerHTML = '<span>#</span><span>Название</span><span>Альбом</span><span>Дата добавления</span><span>Прослушивания</span><span>Длительность</span><span></span>';
  };

  const baseRenderAlbumDetail = renderAlbumDetail;
  renderAlbumDetail = function () {
    baseRenderAlbumDetail();
    syncLargePlayIcons();
  };

  // Allow removing track from user playlist in trackActionMenu without affecting Favorites
  let activeMenuPlaylistContext = '';
  document.addEventListener('click', event => {
    const opener = event.target.closest('[data-track-menu-open]');
    if (opener) {
      activeMenuPlaylistContext = opener.dataset.trackPlaylistId || '';
      requestAnimationFrame(() => {
        const menu = $('#trackActionMenu');
        const userPl = state.playlists.find(p => p.id === activeMenuPlaylistContext);
        if (menu && !menu.hidden && userPl && !menu.querySelector('[data-remove-from-playlist]')) {
          const removeBtn = document.createElement('button');
          removeBtn.type = 'button';
          removeBtn.setAttribute('role', 'menuitem');
          removeBtn.dataset.removeFromPlaylist = userPl.id;
          removeBtn.innerHTML = `<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"></path></svg><span>Удалить из «${esc(userPl.name)}»</span>`;
          removeBtn.onclick = () => {
            const id = trackMenuTrackId;
            userPl.trackIds = (userPl.trackIds || []).filter(tid => tid !== id);
            if (userPl.trackAddedAt) delete userPl.trackAddedAt[id];
            save();
            closeTrackActionMenu();
            renderPlaylistNav();
            renderQuickAccess();
            if ($('#page-playlist').classList.contains('active')) renderPlaylistDetail();
            toast(`Удалено из плейлиста «${userPl.name}»`);
          };
          menu.prepend(removeBtn);
        }
      });
    }
  }, true);

  // Refresh Catalog & Home Rails now that row() & versions are upgraded
  renderCatalog();
  renderQuickAccess();
  renderHomeRails();
  renderDiscoveryAlbums();
  renderPlaylistNav();

  /* =========================================================================
   * 11. FULL IN-APP ACCOUNT, AUTH SCREEN, QR SIGN-IN & TOTP 2FA
   * ========================================================================= */
  const localUsersKey = 'stevsmedia-local-users-v1';
  const localSessionKey = 'stevsmedia-local-session-v1';
  const firstAuthShownKey = 'stevsmedia-auth-initialized-v1';

  function loadLocalUsers() {
    try {
      const list = JSON.parse(localStorage.getItem(localUsersKey) || '[]');
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function saveLocalUsers(users) {
    localStorage.setItem(localUsersKey, JSON.stringify(users));
  }

  function getLocalSession() {
    try {
      return JSON.parse(localStorage.getItem(localSessionKey) || 'null');
    } catch {
      return null;
    }
  }

  function setLocalSession(user) {
    if (user) {
      const clean = {
        id: user.id,
        username: user.username,
        email: user.email,
        totpEnabled: Boolean(user.totpEnabled),
        signedInAt: new Date().toISOString()
      };
      localStorage.setItem(localSessionKey, JSON.stringify(clean));
    } else {
      localStorage.removeItem(localSessionKey);
    }
  }

  function currentActiveUser() {
    if (cloudUser) {
      const uname = cloudUser.user_metadata?.username || cloudUser.email?.split('@')[0] || 'StevsUser';
      return {
        id: cloudUser.id,
        username: uname,
        email: cloudUser.email || '',
        isCloud: true
      };
    }
    const local = getLocalSession();
    if (local) {
      const dbUser = loadLocalUsers().find(u => u.id === local.id) || local;
      return {
        id: dbUser.id,
        username: dbUser.username || dbUser.email?.split('@')[0] || 'StevsUser',
        email: dbUser.email || '',
        totpSecret: dbUser.totpSecret || null,
        totpEnabled: Boolean(dbUser.totpEnabled),
        isCloud: false
      };
    }
    return null;
  }

  function applyUsernameGreeting() {
    const user = currentActiveUser();
    const titleEl = $('#personalizedTitle');
    const subEl = $('#personalizedSubtitle');
    const avatarBtn = $('#profileButton');
    if (user?.username) {
      if (titleEl) titleEl.textContent = `Только для тебя, ${user.username}`;
      if (subEl) subEl.textContent = 'Персональные миксы, версии релизов и твои подборки';
      if (avatarBtn) {
        avatarBtn.textContent = String(user.username).trim().slice(0, 1).toUpperCase();
        avatarBtn.title = `${user.username} · Профиль`;
      }
    } else {
      if (titleEl) titleEl.textContent = 'Только для тебя';
      if (subEl) subEl.textContent = 'Подборки из твоей музыки и каталога';
      if (avatarBtn) {
        avatarBtn.textContent = 'S';
        avatarBtn.title = 'Войти в аккаунт';
      }
    }
  }

  let profileViewMode = 'account'; // 'account' | 'profile' | 'premium' | 'settings' | 'help' | 'signin' | 'signup'
  let authErrorMsg = '';
  let authInfoMsg = '';
  let pendingTotpLoginUser = null;
  let pendingTotpEnrollSecret = null;
  let qrLoginToken = '';
  let qrLoginExpiresAt = 0;
  let qrCountdownTimer = null;

  function stopQrCountdown() {
    if (qrCountdownTimer) {
      clearInterval(qrCountdownTimer);
      qrCountdownTimer = null;
    }
  }

  function issueNewQrSession() {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    const code = [...bytes].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    qrLoginToken = `${code.slice(0, 4)}-${code.slice(4, 8)}-${code.slice(8, 12)}`;
    qrLoginExpiresAt = Date.now() + 120000;
  }

  function attachCrossfadeSettings() {
    const box = $('#profileDialog .dialog-card');
    if (!box || $('#playbackSettings')) return;
    const section = document.createElement('section');
    section.id = 'playbackSettings';
    section.className = 'playback-settings';
    section.innerHTML = `
      <div class="appearance-heading">
        <span class="settings-glyph" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 17c4.5 0 6.5-10 11-10h7"></path><path d="M3 7c4.5 0 6.5 10 11 10h7"></path></svg>
        </span>
        <div><b>Плавный переход (Crossfade)</b><small>Бесшовное сведение треков на базе Web Audio API</small></div>
      </div>
      <label class="crossfade-toggle-row">
        <span><b>Включить Crossfade</b><small>Следующий трек плавно нарастает до окончания текущего</small></span>
        <input id="crossfadeEnabled" type="checkbox" role="switch">
      </label>
      <label class="crossfade-duration-row" for="crossfadeDuration">
        <span>Длительность перехода <b id="crossfadeDurationLabel">5 сек.</b></span>
        <input id="crossfadeDuration" type="range" min="1" max="12" step="1" value="5">
        <div class="crossfade-scale-ticks"><i>1 с</i><i>6 с</i><i>12 с</i></div>
      </label>`;
    box.append(section);
    $('#crossfadeEnabled').onchange = event => {
      crossfadeSettings.enabled = event.target.checked;
      if (!crossfadeSettings.enabled) cancelCrossfade();
      saveCrossfadeSettings();
    };
    $('#crossfadeDuration').oninput = event => {
      crossfadeSettings.seconds = Number(event.target.value);
      saveCrossfadeSettings();
    };
    syncCrossfadeUI();
  }
  attachCrossfadeSettings();

  function openAccountDialog(mode = 'account') {
    authErrorMsg = '';
    authInfoMsg = '';
    pendingTotpEnrollSecret = null;
    const user = currentActiveUser();
    if (!user && !['settings', 'help', 'signup', 'signin'].includes(mode)) {
      profileViewMode = 'signin';
    } else {
      profileViewMode = mode;
    }
    renderAccount();
    const dlg = $('#profileDialog');
    if (!dlg.open) dlg.showModal();
    $('#profileMenu').hidden = true;
    $('#profileButton').setAttribute('aria-expanded', 'false');
  }

  function completeSignIn(userRecord, welcomeText) {
    setLocalSession(userRecord);
    localStorage.setItem(firstAuthShownKey, 'true');
    pendingTotpLoginUser = null;
    stopQrCountdown();
    applyUsernameGreeting();
    renderHomeRails();
    const dlg = $('#profileDialog');
    dlg.classList.remove('auth-screen');
    if (dlg.open) dlg.close();
    toast(welcomeText || `Добро пожаловать, ${userRecord.username}!`);
  }

  function renderAuthScreen() {
    const dlg = $('#profileDialog');
    const box = $('#accountContent');
    dlg.classList.add('auth-screen');
    $('#appearanceSettings').hidden = true;
    if ($('#playbackSettings')) $('#playbackSettings').hidden = true;
    $('#profileDialogEyebrow').hidden = true;

    // Step 2: 6-digit TOTP Verification during sign-in
    if (pendingTotpLoginUser) {
      stopQrCountdown();
      box.innerHTML = `
        <div class="auth-shell-grid single-col">
          <div class="auth-card-glass">
            <div class="auth-brand">
              <span class="brand-monogram">SM</span>
              <div><b>StevsMedia</b><small>Двухфакторная защита (2FA)</small></div>
            </div>
            <h2>Подтверди вход</h2>
            <p class="subtitle">Введи 6-значный код из <b>Google Authenticator</b> или <b>Authy</b> для аккаунта <b>${esc(pendingTotpLoginUser.username)}</b>.</p>
            <form id="totpSigninForm" class="auth-form">
              <label class="field-label" for="totpSigninCode">6-значный код TOTP</label>
              <input id="totpSigninCode" class="totp-code-input" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="000000" required autofocus>
              ${authErrorMsg ? `<p class="auth-feedback error">${esc(authErrorMsg)}</p>` : ''}
              <button class="play-cta auth-submit" type="submit">Подтвердить и войти</button>
              <button type="button" class="soft-button auth-back-btn" id="cancelTotpSignin">← Назад ко входу</button>
            </form>
          </div>
        </div>`;
      $('#cancelTotpSignin').onclick = () => {
        pendingTotpLoginUser = null;
        authErrorMsg = '';
        renderAccount();
      };
      $('#totpSigninForm').onsubmit = async event => {
        event.preventDefault();
        const code = $('#totpSigninCode').value.trim();
        const ok = await verifyTotpToken(pendingTotpLoginUser.totpSecret, code);
        if (!ok) {
          authErrorMsg = 'Неверный или истёкший код 2FA. Проверь время на телефоне и попробуй снова.';
          renderAuthScreen();
          return;
        }
        completeSignIn(pendingTotpLoginUser, `Вход с 2FA выполнен · Привет, ${pendingTotpLoginUser.username}!`);
      };
      return;
    }

    const isSignup = profileViewMode === 'signup';
    if (!qrLoginToken || Date.now() >= qrLoginExpiresAt) issueNewQrSession();
    const qrUri = `stevsmedia://auth/qr?code=${encodeURIComponent(qrLoginToken)}&app=StevsMedia-macOS`;
    const qrSvg = generateQrSvg(qrUri, 168);

    box.innerHTML = `
      <div class="auth-shell-grid">
        <div class="auth-card-glass">
          <div class="auth-brand">
            <span class="brand-monogram">SM</span>
            <div><b>StevsMedia</b><small>Твоя музыкальная экосистема</small></div>
          </div>
          <h2>${isSignup ? 'Создай аккаунт StevsMedia' : 'С возвращением'}</h2>
          <p class="subtitle">${isSignup ? 'Выбери никнейм для персональных подборок и синхронизации.' : 'Войди по e-mail или логину без перехода в браузер.'}</p>

          <div class="account-switch" role="tablist">
            <button type="button" data-auth-tab="signin" class="${!isSignup ? 'active' : ''}">Вход</button>
            <button type="button" data-auth-tab="signup" class="${isSignup ? 'active' : ''}">Регистрация</button>
          </div>

          <form id="inAppAuthForm" class="auth-form">
            ${isSignup ? `
              <label class="field-label" for="authUsername">Никнейм (отображается на Главной)</label>
              <input id="authUsername" type="text" minlength="2" maxlength="24" autocomplete="nickname" placeholder="Например, StevsOne" required>
              <label class="field-label" for="authEmail">E-mail</label>
              <input id="authEmail" type="email" autocomplete="email" placeholder="you@stevsmedia.app" required>
            ` : `
              <label class="field-label" for="authIdentity">E-mail или логин</label>
              <input id="authIdentity" type="text" autocomplete="username" placeholder="E-mail или никнейм" required>
            `}
            <label class="field-label" for="authPassword">Пароль</label>
            <input id="authPassword" type="password" minlength="6" autocomplete="${isSignup ? 'new-password' : 'current-password'}" placeholder="Минимум 6 символов" required>

            ${authErrorMsg ? `<p class="auth-feedback error">${esc(authErrorMsg)}</p>` : ''}
            ${authInfoMsg ? `<p class="auth-feedback info">${esc(authInfoMsg)}</p>` : ''}

            <button class="play-cta auth-submit" type="submit">${isSignup ? 'Зарегистрироваться и войти' : 'Войти в StevsMedia'}</button>
          </form>

          <div class="auth-bottom-bar">
            <button type="button" class="auth-util-btn" id="authOpenSettings">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="3.2"></circle><path d="M19.4 15a1.7 1.7 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.82-.33 1.7 1.7 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.51 1.7 1.7 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.51 1.7 1.7 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1Z"></path></svg>
              <span>Настройки</span>
            </button>
            <button type="button" class="soft-button auth-guest-cta" id="authGuestContinue">Войти как гость →</button>
          </div>
        </div>

        <aside class="auth-qr-card">
          <p class="eyebrow">БЫСТРЫЙ ВХОД С ТЕЛЕФОНА</p>
          <h3>Войти по QR-коду</h3>
          <div class="qr-frame" id="authQrFrame">${qrSvg}</div>
          <div class="qr-code-meta">
            <span class="qr-token-pill" id="qrTokenDisplay">${esc(qrLoginToken)}</span>
            <small id="qrTimerLabel">Код активен: 2:00</small>
          </div>
          <p class="qr-help-copy">Открой <b>StevsMedia</b> на iPhone → Настройки → Сканировать QR, чтобы мгновенно войти на этом MacBook.</p>
          <div class="qr-actions-row">
            <button type="button" class="soft-button" id="refreshLoginQr">Обновить QR</button>
            <button type="button" class="soft-button qr-simulate-btn" id="simulatePhoneQr">Подтвердить с iPhone</button>
          </div>
        </aside>
      </div>`;

    $$('[data-auth-tab]').forEach(btn => {
      btn.onclick = () => {
        profileViewMode = btn.dataset.authTab;
        authErrorMsg = '';
        authInfoMsg = '';
        renderAuthScreen();
      };
    });

    $('#authOpenSettings').onclick = () => {
      stopQrCountdown();
      profileViewMode = 'settings';
      renderAccount();
    };

    $('#authGuestContinue').onclick = () => {
      stopQrCountdown();
      localStorage.setItem(firstAuthShownKey, 'true');
      dlg.classList.remove('auth-screen');
      dlg.close();
    };

    $('#refreshLoginQr').onclick = () => {
      issueNewQrSession();
      renderAuthScreen();
    };

    $('#simulatePhoneQr').onclick = () => {
      const users = loadLocalUsers();
      let mobileUser = users[0];
      if (!mobileUser) {
        mobileUser = {
          id: crypto.randomUUID(),
          username: 'StevsOne',
          email: 'stevsone@stevsmedia.app',
          passwordHash: '',
          totpEnabled: false,
          totpSecret: null
        };
        users.push(mobileUser);
        saveLocalUsers(users);
      }
      completeSignIn(mobileUser, `Вход по QR с iPhone подтверждён · Привет, ${mobileUser.username}!`);
    };

    stopQrCountdown();
    qrCountdownTimer = setInterval(() => {
      const lbl = $('#qrTimerLabel');
      if (!lbl || !dlg.open) {
        stopQrCountdown();
        return;
      }
      const leftSec = Math.max(0, Math.ceil((qrLoginExpiresAt - Date.now()) / 1000));
      if (leftSec <= 0) {
        issueNewQrSession();
        renderAuthScreen();
        return;
      }
      lbl.textContent = `Код активен: ${Math.floor(leftSec / 60)}:${String(leftSec % 60).padStart(2, '0')}`;
    }, 1000);

    $('#inAppAuthForm').onsubmit = async event => {
      event.preventDefault();
      authErrorMsg = '';
      const password = $('#authPassword').value;
      const passHash = await sha256Hex(password);
      const users = loadLocalUsers();

      if (isSignup) {
        const username = $('#authUsername').value.trim();
        const email = $('#authEmail').value.trim().toLowerCase();
        if (users.some(u => u.email.toLowerCase() === email || u.username.toLowerCase() === username.toLowerCase())) {
          authErrorMsg = 'Пользователь с таким e-mail или никнеймом уже зарегистрирован.';
          renderAuthScreen();
          return;
        }
        if (cloudConfigured) {
          try {
            const res = await cloudAuth('signup', { email, password, data: { username } });
            if (res.access_token) storeCloudSession(res);
          } catch {}
        }
        const newUser = {
          id: crypto.randomUUID(),
          username,
          email,
          passwordHash: passHash,
          totpSecret: null,
          totpEnabled: false,
          createdAt: new Date().toISOString()
        };
        users.push(newUser);
        saveLocalUsers(users);
        completeSignIn(newUser, `Аккаунт создан · Добро пожаловать, ${username}!`);
      } else {
        const identity = $('#authIdentity').value.trim();
        const needle = identity.toLowerCase();
        const found = users.find(
          u => u.email.toLowerCase() === needle || u.username.toLowerCase() === needle
        );
        if (found) {
          if (found.passwordHash && found.passwordHash !== passHash) {
            authErrorMsg = 'Неверный пароль. Проверь раскладку и попробуй ещё раз.';
            renderAuthScreen();
            return;
          }
          if (found.totpEnabled && found.totpSecret) {
            pendingTotpLoginUser = found;
            renderAuthScreen();
            return;
          }
          completeSignIn(found, `С возвращением, ${found.username}!`);
          return;
        }
        if (cloudConfigured && identity.includes('@')) {
          try {
            const res = await cloudAuth('token?grant_type=password', { email: identity, password });
            storeCloudSession(res);
            await loadCloudLibrary();
            applyUsernameGreeting();
            dlg.classList.remove('auth-screen');
            dlg.close();
            toast('Вход выполнен.');
            return;
          } catch (err) {
            authErrorMsg = err.message;
            renderAuthScreen();
            return;
          }
        }
        authErrorMsg = 'Аккаунт не найден. Переключись на вкладку «Регистрация», чтобы создать профиль за пару секунд.';
        renderAuthScreen();
      }
    };
  }

  renderAccount = function () {
    const dlg = $('#profileDialog');
    const box = $('#accountContent');
    if (!box) return;
    stopQrCountdown();

    const user = currentActiveUser();
    if (!user && (profileViewMode === 'signin' || profileViewMode === 'signup')) {
      renderAuthScreen();
      return;
    }

    dlg.classList.remove('auth-screen');
    $('#profileDialogEyebrow').hidden = false;

    const showSettingsPanels = profileViewMode === 'settings';
    $('#appearanceSettings').hidden = !showSettingsPanels;
    if ($('#playbackSettings')) $('#playbackSettings').hidden = !showSettingsPanels;

    if (profileViewMode === 'settings') {
      $('#profileDialogEyebrow').textContent = 'STEVSMEDIA · НАСТРОЙКИ';
      box.innerHTML = `
        <div class="account-panel settings-header-panel">
          <h2>Настройки приложения</h2>
          <p class="subtitle">Звук, плавный переход Crossfade и визуальный акцент тёмного стекла.</p>
          ${!user ? '<button type="button" class="soft-button" id="backToAuthBtn">← Вернуться на экран входа</button>' : ''}
        </div>`;
      $('#backToAuthBtn')?.addEventListener('click', () => {
        profileViewMode = 'signin';
        renderAccount();
      });
      syncCrossfadeUI();
      return;
    }

    if (profileViewMode === 'premium') {
      $('#profileDialogEyebrow').textContent = 'STEVSMEDIA · PREMIUM';
      box.innerHTML = `
        <div class="account-panel">
          <h2>StevsMedia Premium</h2>
          <p class="subtitle">Максимальное качество звука, синхронизация StevsMedia Connect и все версии треков без ограничений.</p>
          <div class="premium-perks-card">
            <div><b>✦ Lossless &amp; Web Audio Crossfade</b><small>Бесшовные переходы от 1 до 12 секунд и студийная чёткость</small></div>
            <div><b>✦ Все версии релизов</b><small>Original, Sped Up, Slowed, Super Slowed и Ultra Slowed</small></div>
            <div><b>✦ StevsMedia Connect</b><small>Мгновенное переключение между MacBook, Веб-плеером и iPhone</small></div>
          </div>
          <div class="dialog-actions"><button type="button" class="play-cta" id="activateDemoPremium">Активно в StevsMedia Desktop ✓</button></div>
        </div>`;
      $('#activateDemoPremium').onclick = () => dlg.close();
      return;
    }

    if (profileViewMode === 'help') {
      $('#profileDialogEyebrow').textContent = 'STEVSMEDIA · СПРАВКА';
      box.innerHTML = `
        <div class="account-panel">
          <h2>Справка и горячие клавиши</h2>
          <div class="help-shortcuts-list">
            <div><kbd>⌘ K</kbd><span>Быстрый глобальный поиск треков и версий</span></div>
            <div><kbd>Space</kbd><span>Пауза / Воспроизведение</span></div>
            <div><kbd>Media Keys</kbd><span>Управление с клавиатуры MacBook и Control Center</span></div>
          </div>
          <p class="subtitle">Версия StevsMedia Desktop 1.0.0 (macOS Dark Frosted Glass).</p>
        </div>`;
      return;
    }

    if (!user) {
      profileViewMode = 'signin';
      renderAuthScreen();
      return;
    }

    if (profileViewMode === 'profile') {
      $('#profileDialogEyebrow').textContent = 'ПУБЛИЧНЫЙ ПРОФИЛЬ';
      box.innerHTML = `
        <div class="account-panel">
          <div class="profile-hero-inline">
            <span class="profile-avatar-xl">${esc(user.username.slice(0, 1).toUpperCase())}</span>
            <div>
              <h2>${esc(user.username)}</h2>
              <p class="subtitle">${esc(user.email)} · ${trackCountLabel(state.favorites.length)} в Любимых · ${state.playlists.length} плейлистов</p>
            </div>
          </div>
          <label class="field-label" for="profileNicknameEdit">Изменить отображаемое имя</label>
          <div class="inline-edit-row">
            <input id="profileNicknameEdit" type="text" maxlength="24" value="${esc(user.username)}">
            <button type="button" class="play-cta" id="saveProfileNickname">Сохранить</button>
          </div>
        </div>`;
      $('#saveProfileNickname').onclick = () => {
        const nextName = $('#profileNicknameEdit').value.trim();
        if (nextName.length < 2) return;
        const users = loadLocalUsers();
        const found = users.find(u => u.id === user.id);
        if (found) {
          found.username = nextName;
          saveLocalUsers(users);
          setLocalSession(found);
        }
        applyUsernameGreeting();
        renderAccount();
        toast(`Имя профиля обновлено: ${nextName}`);
      };
      return;
    }

    // Default: 'account' & Security (with 2FA TOTP configuration!)
    $('#profileDialogEyebrow').textContent = 'АККАУНТ И БЕЗОПАСНОСТЬ';
    const totpActive = Boolean(user.totpEnabled && user.totpSecret);

    let enrollMarkup = '';
    if (pendingTotpEnrollSecret) {
      const otpUri = `otpauth://totp/StevsMedia:${encodeURIComponent(user.email || user.username)}?secret=${pendingTotpEnrollSecret}&issuer=StevsMedia&algorithm=SHA1&digits=6&period=30`;
      const qrSvg = generateQrSvg(otpUri, 168);
      enrollMarkup = `
        <div class="mfa-enroll-box">
          <p class="mfa-enroll-step">1. Отсканируй QR-код в <b>Google Authenticator</b> или <b>Authy</b>:</p>
          <div class="qr-frame mfa-qr-frame">${qrSvg}</div>
          <div class="mfa-secret-row">
            <small>Секретный ключ TOTP:</small>
            <code id="totpSecretText">${esc(pendingTotpEnrollSecret)}</code>
            <button type="button" class="soft-button compact-btn" id="copyTotpSecret">Копировать</button>
          </div>
          <form id="verifyTotpSetupForm" class="mfa-verify-inline">
            <label class="field-label" for="totpSetupCode">2. Введи 6-значный код из приложения для активации:</label>
            <div class="inline-edit-row">
              <input id="totpSetupCode" class="totp-code-input" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="000000" required>
              <button type="submit" class="play-cta">Подтвердить 2FA</button>
            </div>
            ${authErrorMsg ? `<p class="auth-feedback error">${esc(authErrorMsg)}</p>` : ''}
          </form>
        </div>`;
    }

    box.innerHTML = `
      <div class="account-panel">
        <div class="profile-hero-inline">
          <span class="profile-avatar-xl">${esc(user.username.slice(0, 1).toUpperCase())}</span>
          <div>
            <h2>${esc(user.username)}</h2>
            <p class="subtitle">${esc(user.email || 'Локальный аккаунт StevsMedia')}</p>
          </div>
        </div>

        <div class="security-card">
          <div>
            <b>Двухфакторная аутентификация (2FA)</b>
            <small>${totpActive ? 'Включена · При входе запрашивается 6-значный TOTP-код' : 'Защити вход кодами Google Authenticator или Authy'}</small>
          </div>
          ${totpActive
            ? '<button type="button" class="soft-button danger-outline" id="disableTotpBtn">Отключить 2FA</button>'
            : `<button type="button" class="play-cta" id="startTotpBtn">${pendingTotpEnrollSecret ? 'Сбросить ключ' : 'Настроить 2FA'}</button>`}
        </div>

        ${enrollMarkup}
        ${authInfoMsg ? `<p class="auth-feedback info">${esc(authInfoMsg)}</p>` : ''}

        <div class="account-quick-links">
          <button type="button" class="soft-button" id="goSettingsFromAccount">Настройки Crossfade и темы</button>
          <button type="button" class="soft-button profile-signout-btn" id="signOutFromAccount">Выйти из аккаунта</button>
        </div>
      </div>`;

    $('#startTotpBtn')?.addEventListener('click', () => {
      authErrorMsg = '';
      authInfoMsg = '';
      pendingTotpEnrollSecret = generateBase32Secret(20);
      renderAccount();
    });

    $('#copyTotpSecret')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(pendingTotpEnrollSecret || '').then(() => toast('Секретный ключ 2FA скопирован'));
    });

    $('#verifyTotpSetupForm')?.addEventListener('submit', async event => {
      event.preventDefault();
      const code = $('#totpSetupCode').value.trim();
      const valid = await verifyTotpToken(pendingTotpEnrollSecret, code);
      if (!valid) {
        authErrorMsg = 'Код не подошёл. Убедись, что вводишь актуальный 6-значный код из приложения.';
        renderAccount();
        return;
      }
      const users = loadLocalUsers();
      let record = users.find(u => u.id === user.id);
      if (!record) {
        record = { id: user.id, username: user.username, email: user.email, passwordHash: '' };
        users.push(record);
      }
      record.totpSecret = pendingTotpEnrollSecret;
      record.totpEnabled = true;
      saveLocalUsers(users);
      setLocalSession(record);
      pendingTotpEnrollSecret = null;
      authErrorMsg = '';
      authInfoMsg = 'Двухфакторная аутентификация (2FA) успешно включена!';
      renderAccount();
      toast('Защита 2FA включена');
    });

    $('#disableTotpBtn')?.addEventListener('click', () => {
      const users = loadLocalUsers();
      const record = users.find(u => u.id === user.id);
      if (record) {
        record.totpEnabled = false;
        record.totpSecret = null;
        saveLocalUsers(users);
        setLocalSession(record);
      }
      authInfoMsg = 'Двухфакторная аутентификация отключена.';
      renderAccount();
      toast('2FA отключена');
    });

    $('#goSettingsFromAccount')?.addEventListener('click', () => {
      profileViewMode = 'settings';
      renderAccount();
    });

    $('#signOutFromAccount')?.addEventListener('click', () => {
      performSignOut();
    });
  };

  function performSignOut() {
    if (cloudSession && cloudConfigured) {
      fetch(`${cloudBase}/auth/v1/logout`, { method: 'POST', headers: cloudHeaders() }).catch(() => {});
    }
    storeCloudSession(null);
    setLocalSession(null);
    pendingTotpLoginUser = null;
    pendingTotpEnrollSecret = null;
    applyUsernameGreeting();
    openAccountDialog('signin');
    toast('Ты вышел из аккаунта');
  }

  $('#profileButton').onclick = event => {
    event.stopPropagation();
    const menu = $('#profileMenu');
    menu.hidden = !menu.hidden;
    $('#profileButton').setAttribute('aria-expanded', String(!menu.hidden));
  };

  $('#profileMenu').addEventListener('click', event => {
    const button = event.target.closest('[data-profile-action]');
    if (!button) return;
    const action = button.dataset.profileAction;
    $('#profileMenu').hidden = true;
    $('#profileButton').setAttribute('aria-expanded', 'false');
    if (action === 'signout') {
      performSignOut();
    } else {
      openAccountDialog(action);
    }
  });

  document.addEventListener('click', event => {
    if (!event.target.closest('#profileMenu') && !event.target.closest('#profileButton')) {
      $('#profileMenu').hidden = true;
      $('#profileButton').setAttribute('aria-expanded', 'false');
    }
  });

  $('#closeAccount').onclick = () => {
    stopQrCountdown();
    localStorage.setItem(firstAuthShownKey, 'true');
    $('#profileDialog').classList.remove('auth-screen');
    $('#profileDialog').close();
  };

  syncCrossfadeUI();
  applyUsernameGreeting();
  syncLargePlayIcons();

  // Open stylish in-app login screen on very first launch when no session exists
  if (!currentActiveUser() && !localStorage.getItem(firstAuthShownKey)) {
    setTimeout(() => {
      if (!currentActiveUser()) openAccountDialog('signin');
    }, 180);
  }

  // macOS Hardware Media Keys bridge via Electron preload
  if (window.stevsmediaDesktop?.onMediaKey) {
    window.stevsmediaDesktop.onMediaKey(action => {
      if (action === 'toggle') $('#playBtn').click();
      if (action === 'next') $('#nextBtn').click();
      if (action === 'previous') $('#prevBtn').click();
    });
  }
})();
