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
  window.stevsGenerateQrSvg = generateQrSvg;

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
  window.stevsTotp = {
    generateSecret: generateBase32Secret,
    compute: computeTotpCode,
    verify: verifyTotpToken,
  };

  async function sha256Hex(input) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(input)));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /* =========================================================================
   * 3. AUTHENTIC CATALOG CLEANUP (Purge deprecated Montagem playlist)
   * ========================================================================= */
  try {
    const beforeLen = state.playlists.length;
    state.playlists = state.playlists.filter(p => p && p.id !== 'playlist-montagem-curated');
    if (state.playlists.length !== beforeLen) save();
  } catch {}
  renderPlaylistNav();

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
            <span class="quick-access-cover favorite-access-cover fav-live-art"></span>
            <span class="quick-access-copy">
              <b>Любимые треки</b>
              <small>${trackCountLabel(favorites.length)}</small>
            </span>
          </button>
          <button class="quick-access-play" data-quick-favorites aria-label="Слушать любимые треки">${playIconSvg}</button>
        </article>`
      : '';

    const weekly = buildWeeklyDiscoveriesPlaylist();
    const weeklyCover = weekly.cover || weekly.trackIds.map(trackById).find(Boolean)?.cover || '';
    const weeklyCard = `<article class="quick-access-card user-playlist-access">
      <button class="quick-access-main" data-open-user-playlist="${weeklyDiscoveriesId}">
        <span class="quick-access-cover" style="${weeklyCover ? `background-image:url('${esc(weeklyCover)}')` : ''}">${weeklyCover ? '' : '✳'}</span>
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
   * 5B. SPOTIFY-STYLE QUEUE & RECENTLY PLAYED PANEL
   * ========================================================================= */
  let activeQueueTab = 'queue';
  let queueCloseTimer = null;
  let draggedQueueIndex = -1;

  function renderQueueCoverHtml(track, isCurrentPlaying) {
    const palette = art[(track.art || 0) % art.length] || art[0];
    const bgStyle = track.cover
      ? `background-image:url('${esc(track.cover)}')`
      : `background:radial-gradient(circle at 68% 25%,${palette[1]}aa,transparent 48%),linear-gradient(145deg,${palette[0]},#15171c)`;
    const glyph = isCurrentPlaying ? 'Ⅱ' : '▶';
    return `<span class="q-row-cover ${track.cover ? 'has-img' : ''}" style="${bgStyle}">
      ${track.cover ? '' : `<i class="q-cover-glyph">${palette[2]}</i>`}
      <span class="q-cover-play" aria-hidden="true">${glyph}</span>
    </span>`;
  }

  function resolveQueueSourceName(upcomingTracks) {
    if (typeof queueSourceLabel === 'string' && queueSourceLabel.trim()) return queueSourceLabel.trim();
    if (queuePlaylistId) {
      const pl = playlistById(queuePlaylistId);
      if (pl?.name) return pl.name;
    }
    const primaryArtists = [...new Set(
      upcomingTracks.map(t => String(t?.artist || '').split(/,\s*/)[0].trim()).filter(Boolean)
    )];
    if (primaryArtists.length === 1 && upcomingTracks.length > 0) return `${primaryArtists[0]} · Популярное`;
    const activeTrack = activeTrackId ? trackById(activeTrackId) : null;
    if (activeTrack?.releaseTitle || activeTrack?.album) return activeTrack.releaseTitle || activeTrack.album;
    return 'Медиатека StevsMedia';
  }

  function buildQueueRowHtml(track, opts = {}) {
    const isCurrent = Boolean(opts.isCurrent);
    const isPlaying = isCurrent && !audio.paused;
    const isDraggable = Boolean(opts.draggable);
    const qIdx = Number.isInteger(opts.qIndex) ? opts.qIndex : -1;
    const verChip = track.versionLabel && track.versionLabel !== 'Original'
      ? `<em class="queue-version-chip">${esc(track.versionLabel)}</em>`
      : '';
    const removeBtn = opts.removable
      ? `<button type="button" class="q-row-remove" data-q-remove="${qIdx}" title="Убрать из очереди" aria-label="Убрать ${esc(track.title)} из очереди"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg></button>`
      : '';
    const dragGrip = isDraggable
      ? `<span class="q-row-grip" aria-hidden="true" title="Перетащи, чтобы изменить порядок"><svg viewBox="0 0 24 24"><circle cx="9" cy="6.5" r="1.4"></circle><circle cx="15" cy="6.5" r="1.4"></circle><circle cx="9" cy="12" r="1.4"></circle><circle cx="15" cy="12" r="1.4"></circle><circle cx="9" cy="17.5" r="1.4"></circle><circle cx="15" cy="17.5" r="1.4"></circle></svg></span>`
      : '';
    return `<div class="q-row ${isCurrent ? 'is-current' : ''} ${isPlaying ? 'is-live' : ''}" role="button" tabindex="0" ${isDraggable ? 'draggable="true"' : ''} data-q-track="${esc(track.id)}" ${qIdx >= 0 ? `data-q-index="${qIdx}"` : ''} ${opts.isManual ? 'data-q-manual="1"' : ''} ${opts.isRecent ? 'data-q-recent="1"' : ''}>
      ${renderQueueCoverHtml(track, isPlaying)}
      <div class="q-row-meta">
        <b class="q-row-title"><span>${esc(track.title)}</span>${verChip}</b>
        <small class="q-row-artist">${artistLinksHtml(track.artist || 'Локальный файл', 'artist-link q-artist-link')}</small>
      </div>
      <div class="q-row-actions">${dragGrip}${removeBtn}</div>
    </div>`;
  }

  function drawQueueDrawer() {
    const queueBox = $('#queueTracks');
    const recentBox = $('#recentTracks');
    if (!queueBox || !recentBox) return;

    // 1. Render 'Очередь' tab
    const activeTrack = activeTrackId ? trackById(activeTrackId) : null;
    let curPos = activeTrackId ? queue.indexOf(activeTrackId) : queueIndex;
    if (curPos < 0 && activeTrack && queue.length) {
      curPos = Math.max(-1, Math.min(queueIndex, queue.length - 1));
    }

    const upcomingEntries = [];
    const startIndex = curPos >= 0 ? curPos + 1 : 0;
    for (let i = startIndex; i < queue.length; i++) {
      const tr = trackById(queue[i]);
      if (tr) upcomingEntries.push({ index: i, track: tr });
    }

    // Separate manually queued items (from "Добавить в очередь") from source queue
    const manualSet = Array.isArray(manualQueueIds) ? [...manualQueueIds] : [];
    const manualEntries = [];
    const sourceEntries = [];
    for (const entry of upcomingEntries) {
      const mPos = manualSet.indexOf(entry.track.id);
      if (mPos >= 0) {
        manualEntries.push(entry);
        manualSet.splice(mPos, 1);
      } else {
        sourceEntries.push(entry);
      }
    }

    let html = '';
    html += `<div class="q-section">
      <div class="q-sec-head"><h3 class="q-sec-title">Сейчас играет</h3></div>
      ${activeTrack
        ? buildQueueRowHtml(activeTrack, { isCurrent: true, qIndex: curPos })
        : '<p class="q-empty-note">Сейчас ничего не играет. Выбери трек из медиатеки.</p>'
      }
    </div>`;

    if (manualEntries.length) {
      html += `<div class="q-section">
        <div class="q-sec-head">
          <h3 class="q-sec-title">Далее в очереди</h3>
          <button type="button" class="q-clear-btn" id="qClearManualBtn">Очистить</button>
        </div>
        <div class="q-list">
          ${manualEntries.map(e => buildQueueRowHtml(e.track, { qIndex: e.index, draggable: true, removable: true, isManual: true })).join('')}
        </div>
      </div>`;
    }

    const sourceName = resolveQueueSourceName(sourceEntries.map(e => e.track));
    const visibleSource = sourceEntries.slice(0, 60);
    html += `<div class="q-section">
      <div class="q-sec-head">
        <h3 class="q-sec-title" title="Далее из: ${esc(sourceName)}">Далее из: ${esc(sourceName)}</h3>
        ${sourceEntries.length ? '<button type="button" class="q-clear-btn" id="qClearUpcomingBtn">Очистить</button>' : ''}
      </div>
      ${visibleSource.length
        ? `<div class="q-list">${visibleSource.map(e => buildQueueRowHtml(e.track, { qIndex: e.index, draggable: true, removable: true })).join('')}</div>${sourceEntries.length > 60 ? `<p class="q-more-note">И ещё ${sourceEntries.length - 60} трек(ов) в очереди</p>` : ''}`
        : '<p class="q-empty-note">После этого трека очередь пуста. Добавь треки через меню «•••» → «Добавить в очередь».</p>'
      }
    </div>`;

    queueBox.innerHTML = html;

    // Bind clear buttons
    queueBox.querySelector('#qClearManualBtn')?.addEventListener('click', () => {
      if (!Array.isArray(manualQueueIds) || !manualQueueIds.length) return;
      const toRemove = [...manualQueueIds];
      const basePos = activeTrackId ? queue.indexOf(activeTrackId) : queueIndex;
      for (let i = queue.length - 1; i > basePos; i--) {
        const mIdx = toRemove.indexOf(queue[i]);
        if (mIdx >= 0) {
          queue.splice(i, 1);
          toRemove.splice(mIdx, 1);
        }
      }
      manualQueueIds.length = 0;
      renderNowPlaying();
      drawQueueDrawer();
      toast('Добавленные в очередь треки очищены');
    });

    queueBox.querySelector('#qClearUpcomingBtn')?.addEventListener('click', () => {
      const basePos = activeTrackId ? queue.indexOf(activeTrackId) : queueIndex;
      if (basePos >= 0) {
        queue.splice(basePos + 1);
      } else {
        queue.length = 0;
      }
      if (Array.isArray(manualQueueIds)) manualQueueIds.length = 0;
      renderNowPlaying();
      drawQueueDrawer();
      toast('Очередь очищена');
    });

    // Bind queue rows (click to play, remove button, drag-and-drop reorder)
    queueBox.querySelectorAll('.q-row').forEach(rowEl => {
      const triggerPlay = () => {
        const tid = rowEl.dataset.qTrack;
        if (!tid) return;
        if (rowEl.classList.contains('is-current')) {
          playOrToggle(tid, queue.map(trackById).filter(Boolean));
          return;
        }
        const idx = Number(rowEl.dataset.qIndex);
        if (Number.isInteger(idx) && idx >= 0 && idx < queue.length) {
          queueIndex = idx;
        }
        playTrack(tid, queue.map(trackById).filter(Boolean), true);
      };

      rowEl.addEventListener('click', event => {
        if (event.target.closest('[data-artist-name]') || event.target.closest('[data-q-remove]')) return;
        triggerPlay();
      });
      rowEl.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          if (event.target.closest('[data-artist-name]') || event.target.closest('[data-q-remove]')) return;
          event.preventDefault();
          triggerPlay();
        }
      });

      if (rowEl.draggable) {
        rowEl.addEventListener('dragstart', event => {
          draggedQueueIndex = Number(rowEl.dataset.qIndex);
          rowEl.classList.add('dragging');
          if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', String(draggedQueueIndex));
          }
        });
        rowEl.addEventListener('dragend', () => {
          draggedQueueIndex = -1;
          queueBox.querySelectorAll('.q-row').forEach(el => el.classList.remove('dragging', 'drop-target'));
        });
        rowEl.addEventListener('dragover', event => {
          if (draggedQueueIndex < 0) return;
          event.preventDefault();
          rowEl.classList.add('drop-target');
        });
        rowEl.addEventListener('dragleave', () => {
          rowEl.classList.remove('drop-target');
        });
        rowEl.addEventListener('drop', event => {
          event.preventDefault();
          rowEl.classList.remove('drop-target');
          const targetIdx = Number(rowEl.dataset.qIndex);
          if (draggedQueueIndex < 0 || !Number.isInteger(targetIdx) || draggedQueueIndex === targetIdx) return;
          if (draggedQueueIndex >= queue.length || targetIdx >= queue.length) return;
          const [movedId] = queue.splice(draggedQueueIndex, 1);
          queue.splice(targetIdx, 0, movedId);
          if (activeTrackId) queueIndex = queue.indexOf(activeTrackId);
          draggedQueueIndex = -1;
          renderNowPlaying();
          drawQueueDrawer();
        });
      }
    });

    queueBox.querySelectorAll('[data-q-remove]').forEach(btn => {
      btn.addEventListener('click', event => {
        event.stopPropagation();
        const idx = Number(btn.dataset.qRemove);
        if (!Number.isInteger(idx) || idx < 0 || idx >= queue.length) return;
        const [removedId] = queue.splice(idx, 1);
        if (Array.isArray(manualQueueIds)) {
          const mIdx = manualQueueIds.indexOf(removedId);
          if (mIdx >= 0) manualQueueIds.splice(mIdx, 1);
        }
        if (activeTrackId) queueIndex = queue.indexOf(activeTrackId);
        renderNowPlaying();
        drawQueueDrawer();
      });
    });

    // 2. Render 'Недавно прослушано' tab
    const recentIds = safeStoredArray('stevsmedia-recently-played-v1');
    const recentTracks = recentIds.map(trackById).filter(Boolean);
    if (!recentTracks.length) {
      recentBox.innerHTML = `<div class="q-section">
        <p class="q-empty-note">История пуста — здесь появятся треки, которые ты недавно слушал.</p>
      </div>`;
    } else {
      recentBox.innerHTML = `<div class="q-section">
        <div class="q-list">
          ${recentTracks.map(t => buildQueueRowHtml(t, { isCurrent: t.id === activeTrackId, isRecent: true })).join('')}
        </div>
      </div>`;
      recentBox.querySelectorAll('.q-row').forEach(rowEl => {
        const triggerRecentPlay = () => {
          const tid = rowEl.dataset.qTrack;
          if (!tid) return;
          if (tid === activeTrackId && audio.src) {
            playOrToggle(tid, recentTracks);
          } else {
            playTrack(tid, recentTracks, false, { sourceLabel: 'Недавно прослушано' });
          }
        };
        rowEl.addEventListener('click', event => {
          if (event.target.closest('[data-artist-name]')) return;
          triggerRecentPlay();
        });
        rowEl.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') {
            if (event.target.closest('[data-artist-name]')) return;
            event.preventDefault();
            triggerRecentPlay();
          }
        });
      });
    }
  }

  function setQueueDrawerTab(tab = 'queue') {
    activeQueueTab = tab === 'recent' ? 'recent' : 'queue';
    const qTab = $('#queueTab');
    const rTab = $('#recentTab');
    const qBox = $('#queueTracks');
    const rBox = $('#recentTracks');
    if (qTab) {
      qTab.classList.toggle('selected', activeQueueTab === 'queue');
      qTab.setAttribute('aria-selected', String(activeQueueTab === 'queue'));
    }
    if (rTab) {
      rTab.classList.toggle('selected', activeQueueTab === 'recent');
      rTab.setAttribute('aria-selected', String(activeQueueTab === 'recent'));
    }
    if (qBox) qBox.hidden = activeQueueTab !== 'queue';
    if (rBox) rBox.hidden = activeQueueTab !== 'recent';
    drawQueueDrawer();
  }

  function openQueueDrawer(tab = activeQueueTab) {
    const drawer = $('#queueDrawer');
    const btn = $('#queueButton');
    if (!drawer) return;
    if (queueCloseTimer) {
      clearTimeout(queueCloseTimer);
      queueCloseTimer = null;
    }
    const connectPop = $('#connectPopover');
    if (connectPop && !connectPop.hidden) {
      connectPop.hidden = true;
      $('#connectButton')?.setAttribute('aria-expanded', 'false');
    }
    drawer.hidden = false;
    drawer.setAttribute('aria-hidden', 'false');
    btn?.classList.add('selected');
    btn?.setAttribute('aria-pressed', 'true');
    setQueueDrawerTab(tab);
    requestAnimationFrame(() => drawer.classList.add('open'));
  }

  function closeQueueDrawer() {
    const drawer = $('#queueDrawer');
    const btn = $('#queueButton');
    if (!drawer || drawer.hidden) return;
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    btn?.classList.remove('selected');
    btn?.setAttribute('aria-pressed', 'false');
    if (queueCloseTimer) clearTimeout(queueCloseTimer);
    queueCloseTimer = setTimeout(() => {
      if (!drawer.classList.contains('open')) drawer.hidden = true;
      queueCloseTimer = null;
    }, 190);
  }

  function toggleQueueDrawer() {
    const drawer = $('#queueDrawer');
    if (!drawer) return;
    if (drawer.hidden || !drawer.classList.contains('open')) openQueueDrawer(activeQueueTab);
    else closeQueueDrawer();
  }

  window.drawQueueDrawer = drawQueueDrawer;
  window.openQueueDrawer = openQueueDrawer;
  window.closeQueueDrawer = closeQueueDrawer;
  window.toggleQueueDrawer = toggleQueueDrawer;

  $('#queueButton')?.addEventListener('click', event => {
    event.stopPropagation();
    toggleQueueDrawer();
  });
  $('#queueClose')?.addEventListener('click', closeQueueDrawer);
  $('#queueTab')?.addEventListener('click', () => setQueueDrawerTab('queue'));
  $('#recentTab')?.addEventListener('click', () => setQueueDrawerTab('recent'));

  window.addEventListener('stevsmedia:track-changed', () => {
    const drawer = $('#queueDrawer');
    if (drawer && !drawer.hidden) drawQueueDrawer();
  });
  window.addEventListener('stevsmedia:playback-ui', () => {
    const drawer = $('#queueDrawer');
    if (drawer && !drawer.hidden) drawQueueDrawer();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const fs = $('#fullscreenPlayer');
    const menu = $('#trackActionMenu');
    const drawer = $('#queueDrawer');
    if (fs && !fs.hidden) return;
    if (menu && !menu.hidden) return;
    if (drawer && !drawer.hidden) {
      event.preventDefault();
      closeQueueDrawer();
    }
  });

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
  window.stevsCrossfadeApi = {
    get: () => ({ ...crossfadeSettings }),
    set: (patch = {}) => {
      if (typeof patch.enabled === 'boolean') {
        crossfadeSettings.enabled = patch.enabled;
        if (!patch.enabled) cancelCrossfade();
      }
      if (Number.isFinite(Number(patch.seconds))) {
        crossfadeSettings.seconds = Math.max(1, Math.min(12, Number(patch.seconds)));
      }
      saveCrossfadeSettings();
      return { ...crossfadeSettings };
    }
  };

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
        if (shuffleMode === 2 && window.extendSmartShuffleQueue?.(12)) {
          // queue extended dynamically with taste-matched tracks
        } else if (repeatMode === 2 && queue.length > 1) {
          nextIndex = 0;
        } else {
          return;
        }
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
    const sortIcon = $('#librarySortIcon');
    if (sortIcon) {
      sortIcon.innerHTML = expanded
        ? '<rect x="3.5" y="4" width="6.5" height="6.5" rx="1.2"></rect><rect x="14" y="4" width="6.5" height="6.5" rx="1.2"></rect><rect x="3.5" y="13.5" width="6.5" height="6.5" rx="1.2"></rect><rect x="14" y="13.5" width="6.5" height="6.5" rx="1.2"></rect>'
        : '<path d="M4 7h16M4 12h11M4 17h7"></path>';
    }
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(expanded));
    btn.title = expanded ? 'Свернуть сетку медиатеки' : 'Развернуть медиатеку';
    btn.setAttribute('aria-label', btn.title);
    btn.innerHTML = expanded
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"></path></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-6.5 6.5M10 20H4v-6M4 20l6.5-6.5"></path></svg>';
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
  window.setSidebarExpanded = setSidebarExpanded;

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

  /* =========================================================================
   * 7C. TRUE 100vw x 100vh FULLSCREEN IMMERSIVE PLAYER
   * ========================================================================= */
  let fsVisualizerFrame = 0;
  let fsEnteredOsFullscreen = false;
  let fsLastTrackId = null;
  let fsLastNextId = null;
  let fsBins = null;
  let fsSmooth = new Float32Array(44);
  let fsCachedAccent = '#e11d48';
  let fsLastVizDraw = 0;

  function refreshFsAccentCache() {
    fsCachedAccent = getComputedStyle(document.documentElement).getPropertyValue('--sm-accent').trim() || '#e11d48';
  }

  function syncFsFavoriteButton(isSaved) {
    const btn = $('#fsFavorite');
    if (!btn) return;
    const saved = Boolean(isSaved);
    btn.classList.toggle('favorited', saved);
    btn.setAttribute('aria-pressed', String(saved));
    btn.setAttribute('aria-label', saved ? 'Убрать из любимых' : 'Добавить в любимые');
    btn.title = saved ? 'Убрать из любимых' : 'Добавить в любимые';
    btn.innerHTML = saved
      ? '<svg class="player-save-svg is-saved" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"></circle><path d="M8.2 12.4 10.9 15.1 16.2 9.4" fill="none" stroke="#090a0e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path></svg>'
      : '<svg class="player-save-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2"></circle><path d="M12 8v8M8 12h8"></path></svg>';
  }

  function drawFsVisualizer() {
    const overlay = $('#fullscreenPlayer');
    const canvas = $('#fsVisualizer');
    if (!overlay || overlay.hidden || !canvas) return;
    if (window.innerWidth <= 960) {
      cancelAnimationFrame(fsVisualizerFrame);
      fsVisualizerFrame = 0;
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    cancelAnimationFrame(fsVisualizerFrame);
    fsVisualizerFrame = 0;
    refreshFsAccentCache();
    const bars = 44;
    const gap = 4;
    if (fsSmooth.length !== bars) fsSmooth = new Float32Array(bars);

    const drawFrame = (now) => {
      if (overlay.hidden || !canvas.isConnected || document.hidden) {
        fsVisualizerFrame = 0;
        return;
      }
      if (now && now - fsLastVizDraw < 32) {
        fsVisualizerFrame = requestAnimationFrame(drawFrame);
        return;
      }
      fsLastVizDraw = now || performance.now();

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, canvas.clientWidth);
      const h = Math.max(1, canvas.clientHeight);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const bw = Math.max(2.5, (w - gap * (bars - 1)) / bars);
      const livePlaying = Boolean(analyser && audioContext?.state === 'running' && !audio.paused);
      if (livePlaying) {
        if (!fsBins || fsBins.length !== analyser.frequencyBinCount) {
          fsBins = new Uint8Array(analyser.frequencyBinCount);
        }
        analyser.getByteFrequencyData(fsBins);
      }

      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.26, fsCachedAccent);
      grad.addColorStop(1, fsCachedAccent);
      ctx.fillStyle = grad;

      for (let i = 0; i < bars; i++) {
        let target = 0.09 + 0.04 * Math.sin(i * 0.45);
        if (livePlaying && fsBins) {
          const binIdx = Math.min(fsBins.length - 1, Math.floor((i * fsBins.length * 0.78) / bars));
          target = Math.max(0.08, fsBins[binIdx] / 255);
        }
        fsSmooth[i] = livePlaying ? fsSmooth[i] * 0.62 + target * 0.38 : target;
        const bh = Math.max(4, fsSmooth[i] * (h - 4));
        const x = i * (bw + gap);
        const y = h - bh;
        const r = Math.min(bw / 2, bh / 2, 4);
        ctx.globalAlpha = livePlaying ? 0.55 + fsSmooth[i] * 0.45 : 0.28;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, bw, bh, r);
        else ctx.rect(x, y, bw, bh);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!audio.paused && !overlay.hidden && !document.hidden) {
        fsVisualizerFrame = requestAnimationFrame(drawFrame);
      } else {
        fsVisualizerFrame = 0;
      }
    };
    drawFrame(0);
  }

  let isFsSeeking = false;
  function getFsSeekDuration() {
    if (window.playbackSyncService?.isRemoteControlling?.()) {
      return Number(window.playbackSyncService?.getRemoteDuration?.() || 0);
    }
    return effectiveDuration(audio);
  }
  function syncFullscreenTimeUI() {
    const overlay = $('#fullscreenPlayer');
    if (!overlay || overlay.hidden) return;
    const remote = window.playbackSyncService?.isRemoteControlling?.();
    const dur = getFsSeekDuration();
    const cur = remote ? (Number($('#seekBar')?.value || 0) / 100) * dur : effectiveCurrentTime(audio);
    if (!isFsSeeking) {
      $('#fsCurrentTime').textContent = formatTime(cur);
      const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
      const seek = $('#fsSeekBar');
      if (seek) {
        seek.value = String(pct);
        seek.style.setProperty('--seek-progress', `${pct}%`);
      }
    }
    $('#fsDuration').textContent = formatTime(dur);
  }

  function syncFullscreenPlayerUI(forceTrackVisuals = false) {
    const overlay = $('#fullscreenPlayer');
    if (!overlay || overlay.hidden) return;
    const track = activeTrackId ? trackById(activeTrackId) : allTracks()[0];
    const isPlaying = Boolean(!audio.paused && audio.currentSrc);
    overlay.classList.toggle('is-playing', isPlaying);

    if (track) {
      if (forceTrackVisuals || fsLastTrackId !== track.id) {
        fsLastTrackId = track.id;
        const palette = art[(track.art || 0) % art.length] || art[0];
        $('#fsTitle').textContent = track.title;
        $('#fsArtist').textContent = track.artist || 'StevsMedia';
        $('#fsAlbumEyebrow').textContent = `${(track.releaseTitle || track.album || 'STEVSMEDIA').toUpperCase()} · ${track.versionLabel || 'ORIGINAL'}`;
        const coverEl = $('#fsCover');
        coverEl.innerHTML = track.cover ? '' : `<span>${palette[2]}</span>`;
        coverEl.style.background = track.cover
          ? `center / cover no-repeat url("${track.cover}")`
          : `radial-gradient(circle at 68% 26%,${palette[1]},transparent 44%),linear-gradient(145deg,${palette[0]},#101114)`;
        const vinylLabel = $('#fsVinylLabel');
        if (vinylLabel) {
          vinylLabel.style.backgroundImage = track.cover ? `url("${track.cover}")` : '';
          vinylLabel.classList.toggle('has-art', Boolean(track.cover));
        }
        const aura = $('#fsAmbientAura');
        if (aura) {
          aura.style.backgroundImage = track.cover ? `url("${track.cover}")` : '';
        }
        $('#fsBackdrop').style.backgroundImage = track.cover
          ? `linear-gradient(180deg,rgba(8,9,11,.5),rgba(8,9,11,.88)),url("${track.cover}")`
          : 'radial-gradient(ellipse at 50% 25%,rgba(220,224,232,.14),#08090b 68%)';
      }
      syncFsFavoriteButton(state.favorites.includes(track.id));
    }

    // Sync interactive Next-Up pill
    const upNextPill = $('#fsUpNextPill');
    if (upNextPill) {
      const curIdx = activeTrackId ? queue.indexOf(activeTrackId) : queueIndex;
      const nextId = curIdx >= 0 && curIdx + 1 < queue.length ? queue[curIdx + 1] : null;
      const nextTrack = nextId ? trackById(nextId) : null;
      if (nextTrack && nextTrack.id !== activeTrackId) {
        upNextPill.hidden = false;
        if (forceTrackVisuals || fsLastNextId !== nextTrack.id) {
          fsLastNextId = nextTrack.id;
          upNextPill.dataset.nextTrackId = nextTrack.id;
          const ntTitle = $('#fsUpNextTitle');
          if (ntTitle) ntTitle.textContent = `${nextTrack.title} · ${nextTrack.artist || 'StevsMedia'}`;
          const ntThumb = $('#fsUpNextThumb');
          if (ntThumb) {
            ntThumb.style.backgroundImage = nextTrack.cover ? `url("${nextTrack.cover}")` : '';
            ntThumb.textContent = nextTrack.cover ? '' : '♫';
          }
        }
      } else {
        fsLastNextId = null;
        upNextPill.hidden = true;
      }
    }

    $('#fsPlay').innerHTML = audio.paused ? playIconSvg : pauseIconSvg;
    window.syncShuffleButton?.();
    window.syncRepeatButton?.();
    $('#fsVolume').value = $('#volumeBar').value;
    syncFullscreenTimeUI();
    if (isPlaying && !fsVisualizerFrame) drawFsVisualizer();
    else if (!isPlaying) drawFsVisualizer();
  }

  function syncFullscreenBtn(isFs) {
    const btn = $('#fullscreenButton');
    const svg = $('#fullscreenIconSvg');
    if (!btn || !svg) return;
    btn.classList.toggle('selected', Boolean(isFs));
    btn.setAttribute('aria-pressed', String(Boolean(isFs)));
    btn.title = isFs ? 'Выйти из полноэкранного режима' : 'Открыть полноэкранный режим';
    btn.setAttribute('aria-label', btn.title);
    svg.innerHTML = isFs
      ? '<path d="M9 4v3.5A1.5 1.5 0 0 1 7.5 9H4M15 4v3.5A1.5 1.5 0 0 0 16.5 9H20M20 15h-3.5a1.5 1.5 0 0 0-1.5 1.5V20M9 20v-3.5A1.5 1.5 0 0 0 7.5 15H4"></path>'
      : '<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"></path>';
  }

  async function openFullscreenPlayer() {
    const overlay = $('#fullscreenPlayer');
    if (!overlay) return;
    const isMobileOrTablet = window.innerWidth <= 960 || window.matchMedia?.('(pointer: coarse)')?.matches;
    const alreadyOsFs = isMobileOrTablet || (window.innerWidth >= (window.screen?.width || 0) - 2 && window.innerHeight >= (window.screen?.height || 0) - 2);
    fsEnteredOsFullscreen = !alreadyOsFs;
    overlay.style.pointerEvents = '';
    overlay.hidden = false;
    document.body.classList.add('fullscreen-overlay-open');
    requestAnimationFrame(() => overlay.classList.add('open'));
    syncFullscreenBtn(true);
    syncFullscreenPlayerUI(true);
    drawFsVisualizer();
    if (window.stevsmediaDesktop?.setFullscreen) {
      await window.stevsmediaDesktop.setFullscreen(true).catch(() => {});
    } else if (!isMobileOrTablet && !document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }

  function closeFullscreenPlayer() {
    const overlay = $('#fullscreenPlayer');
    if (!overlay || overlay.hidden) return;
    cancelAnimationFrame(fsVisualizerFrame);
    fsVisualizerFrame = 0;
    overlay.style.pointerEvents = 'none';
    overlay.classList.remove('open', 'is-playing');
    document.body.classList.remove('fullscreen-overlay-open');
    setTimeout(() => {
      if (!overlay.classList.contains('open')) {
        overlay.hidden = true;
        overlay.style.pointerEvents = '';
      }
    }, 190);
    syncFullscreenBtn(false);
    if (fsEnteredOsFullscreen) {
      fsEnteredOsFullscreen = false;
      if (window.stevsmediaDesktop?.setFullscreen) {
        window.stevsmediaDesktop.setFullscreen(false).catch(() => {});
      } else if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    }
  }

  const fsBtn = $('#fullscreenButton');
  if (fsBtn) {
    fsBtn.onclick = () => {
      const overlay = $('#fullscreenPlayer');
      if (overlay && overlay.hidden) openFullscreenPlayer();
      else closeFullscreenPlayer();
    };
  }
  $('#fsExitBtn')?.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    closeFullscreenPlayer();
  });
  $('#fsUpNextPill')?.addEventListener('click', e => {
    e.stopPropagation();
    const nextId = e.currentTarget.dataset.nextTrackId;
    if (nextId) {
      playTrack(nextId, queue.map(trackById).filter(Boolean), true);
      syncFullscreenPlayerUI(true);
    }
  });
  $('#fsPlay')?.addEventListener('click', () => $('#playBtn')?.click());
  $('#fsPrev')?.addEventListener('click', () => $('#prevBtn')?.click());
  $('#fsNext')?.addEventListener('click', () => $('#nextBtn')?.click());
  $('#fsShuffle')?.addEventListener('click', () => { $('#shuffleBtn')?.click(); syncFullscreenPlayerUI(); });
  $('#fsRepeat')?.addEventListener('click', () => { $('#repeatBtn')?.click(); syncFullscreenPlayerUI(); });
  $('#fsFavorite')?.addEventListener('click', () => { $('#playerFavorite')?.click(); syncFullscreenPlayerUI(); });
  $('#fsQueueBtn')?.addEventListener('click', () => {
    closeFullscreenPlayer();
    setTimeout(() => openQueueDrawer('queue'), 90);
  });
  $('#fsConnectBtn')?.addEventListener('click', () => {
    closeFullscreenPlayer();
    setTimeout(() => $('#connectButton')?.click(), 90);
  });

  /* =========================================================================
   * 7D. MOBILE & TABLET NAVIGATION DRAWER + MINI-PLAYER TAP GESTURE
   * ========================================================================= */
  function setMobileSidebarOpen(open) {
    const isPhone = window.innerWidth <= 767;
    const active = Boolean(open) && isPhone;
    document.body.classList.toggle('mobile-sidebar-open', active);
    const backdrop = $('#mobileSidebarBackdrop');
    if (backdrop) backdrop.hidden = !active;
    const libBtn = $('#mobileLibraryBtn');
    if (libBtn) {
      libBtn.classList.toggle('active', active);
      libBtn.setAttribute('aria-expanded', String(active));
    }
    if (active) {
      closeQueueDrawer();
      const connectPop = $('#connectPopover');
      if (connectPop && !connectPop.hidden) {
        connectPop.hidden = true;
        $('#connectButton')?.setAttribute('aria-expanded', 'false');
      }
    }
  }
  window.setMobileSidebarOpen = setMobileSidebarOpen;

  $('#mobileLibraryBtn')?.addEventListener('click', event => {
    event.stopPropagation();
    if (window.innerWidth <= 767) {
      setMobileSidebarOpen(!document.body.classList.contains('mobile-sidebar-open'));
    } else if (typeof setPage === 'function') {
      setPage('library');
    }
  });
  $('#mobileSidebarBackdrop')?.addEventListener('click', () => setMobileSidebarOpen(false));
  $('#playlistNav')?.addEventListener('click', event => {
    if (window.innerWidth <= 767 && event.target.closest('button')) {
      setMobileSidebarOpen(false);
    }
  });
  $('.mobile-nav')?.addEventListener('click', event => {
    const pageBtn = event.target.closest('button[data-page]');
    if (pageBtn) {
      setMobileSidebarOpen(false);
      closeQueueDrawer();
    }
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 767 && document.body.classList.contains('mobile-sidebar-open')) {
      setMobileSidebarOpen(false);
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.body.classList.contains('mobile-sidebar-open')) {
      setMobileSidebarOpen(false);
    }
  });

  // On phones & compact tablets, tapping the mini-player cover/title opens Fullscreen Now Playing
  $('.player-bar .now-playing')?.addEventListener('click', event => {
    if (window.innerWidth > 900) return;
    if (event.target.closest('button') || event.target.closest('[data-artist-name]')) return;
    if (!activeTrackId) return;
    openFullscreenPlayer();
  });
  $('#fsVolume')?.addEventListener('input', event => {
    $('#volumeBar').value = event.currentTarget.value;
    $('#volumeBar').dispatchEvent(new Event('input'));
  });
  window.stevsBindRangeSeek?.($('#fsSeekBar'), {
    getDuration: getFsSeekDuration,
    setSeekingFlag: (v) => { isFsSeeking = v; },
    onPreview: (pct, dur, fromInput) => {
      $('#fsCurrentTime').textContent = formatTime(dur * (pct / 100));
      if (fromInput && !window.playbackSyncService?.isRemoteControlling?.()) {
        const rate = Number(audio.playbackRate) || 1;
        try { audio.currentTime = Math.max(0, Math.min(dur - 0.05, dur * (pct / 100)) * rate); } catch {}
      }
    },
    onCommit: (pct, dur) => {
      const targetSec = Math.max(0, Math.min(dur - 0.05, dur * (pct / 100)));
      if (window.playbackSyncService?.isRemoteControlling?.()) {
        window.playbackSyncService.sendRemoteCommand('seek', { position_sec: targetSec });
      } else {
        const rate = Number(audio.playbackRate) || 1;
        try { audio.currentTime = Math.max(0, targetSec * rate); } catch {}
        $('#fsCurrentTime').textContent = formatTime(effectiveCurrentTime(audio));
        window.syncPlaybackState?.(true);
      }
    },
  });
  document.addEventListener('keydown', event => {
    const overlay = $('#fullscreenPlayer');
    if (event.key === 'Escape' && overlay && !overlay.hidden) {
      event.preventDefault();
      closeFullscreenPlayer();
    }
  });
  let lastMenuBarPush = 0;
  function pushMenuBarPlaybackState(force = false) {
    if (!window.stevsmediaDesktop?.updateMenuBarState) return;
    const now = Date.now();
    if (!force && now - lastMenuBarPush < 350) return;
    lastMenuBarPush = now;
    const track = activeTrackId ? trackById(activeTrackId) : null;
    const dur = effectiveDuration(audio, track);
    const cur = effectiveCurrentTime(audio, track);
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--sm-accent').trim() || '#e11d48';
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
      isFavorite: Boolean(track && state.favorites.includes(track.id)),
      shuffle: shuffleMode > 0,
      shuffleMode,
      repeat: repeatMode > 0,
      repeatMode,
      accent
    });
  }

  window.addEventListener('stevsmedia:playback-ui', () => {
    const overlay = $('#fullscreenPlayer');
    if (overlay && !overlay.hidden) syncFullscreenPlayerUI(false);
    pushMenuBarPlaybackState(true);
  });
  window.addEventListener('stevsmedia:track-changed', () => {
    const overlay = $('#fullscreenPlayer');
    if (overlay && !overlay.hidden) syncFullscreenPlayerUI(true);
  });
  window.addEventListener('stevsmedia:timeupdate', () => {
    const overlay = $('#fullscreenPlayer');
    if (overlay && !overlay.hidden) syncFullscreenTimeUI();
    pushMenuBarPlaybackState(false);
  });

  if (window.stevsmediaDesktop?.onMenuBarCommand) {
    window.stevsmediaDesktop.onMenuBarCommand(cmd => {
      if (!cmd || !cmd.type) return;
      if (cmd.type === 'request-state') {
        pushMenuBarPlaybackState(true);
        return;
      }
      if (cmd.type === 'toggle') {
        $('#playBtn')?.click();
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
        $('#nextBtn')?.click();
      } else if (cmd.type === 'previous') {
        $('#prevBtn')?.click();
      } else if (cmd.type === 'favorite') {
        $('#playerFavorite')?.click();
      } else if (cmd.type === 'shuffle') {
        $('#shuffleBtn')?.click();
      } else if (cmd.type === 'repeat') {
        $('#repeatBtn')?.click();
      } else if (cmd.type === 'mute') {
        $('#volumeMuteBtn')?.click();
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
        const vol = Math.max(0, Math.min(1, Number(cmd.value)));
        const bar = $('#volumeBar');
        if (bar) {
          bar.value = String(vol);
          bar.dispatchEvent(new Event('input'));
        }
      }
      setTimeout(() => pushMenuBarPlaybackState(true), 40);
    });
  }

  setTimeout(() => pushMenuBarPlaybackState(true), 250);
  setTimeout(() => pushMenuBarPlaybackState(true), 1200);

  window.stevsmediaDesktop?.onUpdateProgress?.(progress => {
    const progWrap = $('#appUpdateProgressWrap');
    const progFill = $('#appUpdateProgressFill');
    const progLabel = $('#appUpdateProgressLabel');
    if (progWrap) progWrap.hidden = false;
    const pct = Math.max(0, Math.min(100, Number(progress?.percent) || 0));
    if (progFill) progFill.style.width = `${pct}%`;
    if (progLabel) {
      const done = formatMb(progress?.receivedBytes);
      const total = formatMb(progress?.totalBytes);
      progLabel.textContent = total ? `${pct}% · ${done} / ${total}` : `${pct}%`;
    }
  });

  window.stevsmediaDesktop?.onMenuCheckUpdates?.(() => {
    setPage('settings');
    setTimeout(() => window.stevsTriggerUpdateCheck?.(), 120);
  });

  /* =========================================================================
   * 7E. SPOTIFY-STYLE EXPANDED THEATER VIEW (Between Topbar & Player Bar)
   * ========================================================================= */
  let theaterShowArtist = false;

  function renderTheaterView() {
    const stage = $('#theaterView');
    if (!stage || stage.hidden) return;
    const track = activeTrackId ? trackById(activeTrackId) : allTracks()[0];
    if (!track) return;
    const palette = art[(track.art || 0) % art.length] || art[0];
    const ctxTitle = typeof resolveCurrentContextTitle === 'function' ? resolveCurrentContextTitle(track) : (track.releaseTitle || track.album || 'Сейчас играет');
    const primaryArtist = String(track.artist || 'StevsMedia').split(/,\s*/)[0].trim();
    const artistProf = window.STEVSMEDIA_ARTIST_PROFILES?.[primaryArtist];
    const artistImg = artistProf?.banner || artistProf?.avatar || track.cover || '';
    const listeners = typeof getLiveArtistListeners === 'function' ? getLiveArtistListeners(primaryArtist) : 0;
    const coverStyle = track.cover
      ? `background-image:url('${esc(track.cover)}')`
      : `background:radial-gradient(circle at 68% 25%,${palette[1]},transparent 48%),linear-gradient(145deg,${palette[0]},#121318)`;

    stage.style.setProperty('--tv-bg-img', track.cover ? `url("${track.cover}")` : 'none');

    stage.innerHTML = `
      <div class="tv-ambient" aria-hidden="true"></div>
      <header class="tv-topbar">
        <button type="button" class="tv-context-btn" id="tvContextBtn" title="${esc(ctxTitle)}">${esc(ctxTitle)}</button>
        <div class="tv-toolbar">
          <button type="button" class="tv-icon-btn ${!theaterShowArtist ? 'active' : ''}" id="tvArtFocusBtn" title="Режим обложки" aria-label="Режим обложки">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"></circle><circle cx="12" cy="12" r="2.4"></circle></svg>
          </button>
          <button type="button" class="tv-icon-btn ${theaterShowArtist ? 'active' : ''}" id="tvArtistBtn" title="Об исполнителе" aria-label="Об исполнителе">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.4"></circle><path d="M5 20a7 7 0 0 1 14 0"></path></svg>
          </button>
          <button type="button" class="tv-icon-btn" id="tvQueueBtn" title="Очередь" aria-label="Очередь">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h11M4 18h7"></path><path d="m17 14.5 3.5 2.5-3.5 2.5v-5Z"></path></svg>
          </button>
          <span class="tv-divider" aria-hidden="true"></span>
          <button type="button" class="tv-icon-btn" id="tvMoreBtn" title="Другие действия" aria-label="Другие действия">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"></circle><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"></circle><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"></circle></svg>
          </button>
          <button type="button" class="tv-icon-btn" id="tvFsBtn" title="На весь экран" aria-label="На весь экран">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"></path></svg>
          </button>
          <button type="button" class="tv-icon-btn" id="tvCollapseBtn" title="Свернуть режим просмотра (Esc)" aria-label="Свернуть режим просмотра">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 14.5 4.5 19.5M9.5 14.5h-4.5M9.5 14.5v4.5M14.5 9.5l5-5M14.5 9.5h4.5M14.5 9.5V5"></path></svg>
          </button>
        </div>
      </header>
      <div class="tv-stage ${theaterShowArtist ? 'with-artist' : ''}">
        <div class="tv-art-col">
          <div class="tv-cover-frame ${track.cover ? 'has-img' : ''}" style="${coverStyle}">
            ${track.cover ? '' : `<span>${palette[2]}</span>`}
          </div>
          <div class="tv-caption">
            <h2>${esc(track.title)}</h2>
            <p>${artistLinksHtml(track.artist || 'StevsMedia')}</p>
          </div>
        </div>
        ${theaterShowArtist ? `
          <aside class="tv-artist-card">
            <div class="tv-artist-photo" style="${artistImg ? `background-image:url('${esc(artistImg)}')` : ''}">
              <span>Об исполнителе</span>
            </div>
            <div class="tv-artist-body">
              <strong class="tv-artist-name">${esc(primaryArtist)}</strong>
              <small>${formattedMetric(listeners)} ${pluralizeListeners(listeners)} за месяц</small>
              <p>${esc(artistProf?.bio || 'Слушай треки и альбомы исполнителя в StevsMedia.')}</p>
              <button type="button" class="soft-button tv-open-artist-btn" id="tvOpenArtistBtn">Открыть исполнителя</button>
            </div>
          </aside>
        ` : ''}
      </div>
    `;

    stage.querySelector('#tvContextBtn')?.addEventListener('click', () => {
      closeTheaterView(false);
      if (typeof openCurrentPlaybackContext === 'function') openCurrentPlaybackContext(track);
    });
    stage.querySelector('#tvArtFocusBtn')?.addEventListener('click', () => {
      theaterShowArtist = false;
      renderTheaterView();
    });
    stage.querySelector('#tvArtistBtn')?.addEventListener('click', () => {
      theaterShowArtist = !theaterShowArtist;
      renderTheaterView();
    });
    stage.querySelector('#tvQueueBtn')?.addEventListener('click', () => toggleQueueDrawer());
    stage.querySelector('#tvMoreBtn')?.addEventListener('click', e => {
      e.stopPropagation();
      if (typeof openTrackActionMenu === 'function') openTrackActionMenu(track.id, e.currentTarget);
    });
    stage.querySelector('#tvFsBtn')?.addEventListener('click', () => openFullscreenPlayer());
    stage.querySelector('#tvCollapseBtn')?.addEventListener('click', () => closeTheaterView(true));
    stage.querySelector('#tvOpenArtistBtn')?.addEventListener('click', () => {
      closeTheaterView(false);
      openArtist(primaryArtist);
    });
  }

  function openTheaterView() {
    const stage = $('#theaterView');
    if (!stage) return;
    if (!activeTrackId && allTracks()[0]) {
      setCurrentTrack(allTracks()[0]);
    }
    stage.hidden = false;
    document.body.classList.add('theater-open');
    renderTheaterView();
    requestAnimationFrame(() => stage.classList.add('open'));
  }

  function closeTheaterView(animate = true) {
    const stage = $('#theaterView');
    if (!stage || stage.hidden) return;
    stage.classList.remove('open');
    document.body.classList.remove('theater-open');
    if (animate) {
      setTimeout(() => {
        if (!stage.classList.contains('open')) stage.hidden = true;
      }, 180);
    } else {
      stage.hidden = true;
    }
  }

  function toggleTheaterView() {
    const stage = $('#theaterView');
    if (!stage) return;
    if (stage.hidden || !document.body.classList.contains('theater-open')) openTheaterView();
    else closeTheaterView(true);
  }

  window.openTheaterView = openTheaterView;
  window.closeTheaterView = closeTheaterView;
  window.toggleTheaterView = toggleTheaterView;
  window.renderTheaterView = renderTheaterView;

  window.addEventListener('stevsmedia:track-changed', () => {
    if (document.body.classList.contains('theater-open')) renderTheaterView();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const fs = $('#fullscreenPlayer');
    const menu = $('#trackActionMenu');
    if ((fs && !fs.hidden) || (menu && !menu.hidden)) return;
    if (document.body.classList.contains('theater-open')) {
      event.preventDefault();
      closeTheaterView(true);
    }
  });

  /* =========================================================================
   * 7F. WORKING SLEEP TIMER (5 / 15 / 30 / 45 / 60 min or End of Track)
   * ========================================================================= */
  let sleepTimeout = null;
  let sleepEndsAt = 0;
  let sleepEndOfTrack = false;

  function clearSleepTimer(silent = false) {
    if (sleepTimeout) {
      clearTimeout(sleepTimeout);
      sleepTimeout = null;
    }
    sleepEndsAt = 0;
    sleepEndOfTrack = false;
    if (!silent) toast('Таймер сна выключен');
  }

  function triggerSleepPause() {
    clearSleepTimer(true);
    cancelCrossfade();
    const startVol = masterVolume();
    let step = 0;
    const fade = setInterval(() => {
      step++;
      const next = Math.max(0, startVol * (1 - step / 14));
      setChannelGain(audio, next);
      if (step >= 14) {
        clearInterval(fade);
        audio.pause();
        setChannelGain(audio, startVol);
        syncMainPlayBtn(false);
        window.dispatchEvent(new CustomEvent('stevsmedia:playback-ui'));
        toast('Таймер сна: воспроизведение остановлено');
      }
    }, 110);
  }

  function setSleepTimer(mode) {
    clearSleepTimer(true);
    if (mode === '0' || mode === 0 || !mode) {
      toast('Таймер сна выключен');
      return;
    }
    if (mode === 'track') {
      sleepEndOfTrack = true;
      toast('Таймер сна: остановится в конце трека');
      return;
    }
    const mins = Number(mode);
    if (!Number.isFinite(mins) || mins <= 0) return;
    sleepEndsAt = Date.now() + mins * 60000;
    sleepTimeout = setTimeout(triggerSleepPause, mins * 60000);
    toast(`Таймер сна установлен на ${mins === 60 ? '1 час' : `${mins} мин.`}`);
  }

  window.addEventListener('stevsmedia:track-changed', () => {
    if (sleepEndOfTrack) {
      sleepEndOfTrack = false;
      setTimeout(() => {
        audio.pause();
        syncMainPlayBtn(false);
        window.dispatchEvent(new CustomEvent('stevsmedia:playback-ui'));
        toast('Таймер сна: трек завершён, музыка на паузе');
      }, 60);
    }
  });

  window.stevsSleepTimer = {
    set: setSleepTimer,
    clear: clearSleepTimer,
    getLabel: () => {
      if (sleepEndOfTrack) return 'конец трека';
      if (sleepEndsAt > Date.now()) {
        const rem = Math.max(1, Math.ceil((sleepEndsAt - Date.now()) / 60000));
        return `${rem} мин`;
      }
      return '';
    }
  };
})();
