/* ============================================================================
 * StevsMedia Connect — Real Cross-Device Playback Sync & Remote Control
 * Works across macOS, Windows, Website, iPhone PWA & Android APK on one account
 * via Supabase REST + Realtime WebSocket (public.user_devices & public.playback_state).
 * ============================================================================ */
(function initStevsMediaConnect() {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const DEVICE_ID_KEY = 'stevsmedia-connect-device-id-v2';
  const EXCLUSIVE_CHANNEL = 'stevsmedia-exclusive-playback-v1';
  const EXCLUSIVE_STORAGE_KEY = 'stevsmedia-exclusive-playback-claim-v1';
  const BOT_API_URL_KEY = 'stevsmedia-tg-api-url-v1';
  const LINKED_TG_KEY = 'stevsmedia-linked-tg-v1';

  function genId(prefix = 'cmd') {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}-${crypto.randomUUID()}`;
    }
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function detectDeviceInfo() {
    const isDesktop = Boolean(window.stevsmediaDesktop);
    const ua = navigator.userAgent || '';
    if (isDesktop) {
      const plat = window.stevsmediaDesktop.platform || '';
      if (plat === 'win32') return { kind: 'windows', label: 'Windows · StevsMedia' };
      return { kind: 'mac', label: 'MacBook · StevsMedia' };
    }
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    const isAndroid = /Android/i.test(ua);
    const browser = /Edg\//i.test(ua)
      ? 'Edge'
      : /Chrome|CriOS/i.test(ua)
        ? 'Chrome'
        : /Firefox|FxiOS/i.test(ua)
          ? 'Firefox'
          : /Safari/i.test(ua)
            ? 'Safari'
            : 'Браузер';
    if (isIOS) return { kind: 'mobile', label: `iPhone · ${browser}` };
    if (isAndroid) return { kind: 'mobile', label: `Android · ${browser}` };
    return { kind: 'web', label: `Веб-плеер · ${browser}` };
  }

  function escHtml(s = '') {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function deviceIconSvg(kind) {
    if (kind === 'mobile') {
      return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="2.4"></rect><path d="M10.5 18.5h3"></path></svg>';
    }
    if (kind === 'telegram') {
      return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 4.5 3.8 11.4c-.7.3-.7 1.3.1 1.5l4.4 1.4 1.7 5.1c.2.7 1.1.8 1.6.3l2.5-2.6 4.4 3.2c.6.4 1.5.1 1.7-.7L22.2 5.7c.2-.9-.6-1.6-1.2-1.2Z"></path><path d="M8.3 14.3 18.5 7.5"></path></svg>';
    }
    if (kind === 'mac' || kind === 'windows') {
      return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"></rect><path d="M2 19h20"></path></svg>';
    }
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M3.5 12h17M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"></path></svg>';
  }

  function formatSeenAgo(tsMs) {
    const ms = Date.now() - Number(tsMs || 0);
    if (!Number.isFinite(ms) || ms < 300000) return 'В сети · сейчас';
    const mins = Math.max(1, Math.round(ms / 60000));
    if (mins < 60) return `Подключено · ${mins} мин назад`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `Подключено · ${hrs} ч назад`;
    const days = Math.round(hrs / 24);
    return `Подключено · ${days} дн. назад`;
  }

  class CloudConnectService extends EventTarget {
    constructor() {
      super();
      let stored = '';
      try { stored = localStorage.getItem(DEVICE_ID_KEY) || ''; } catch {}
      if (!stored) {
        stored = genId(window.stevsmediaDesktop ? 'desk' : 'web');
        try { localStorage.setItem(DEVICE_ID_KEY, stored); } catch {}
      }
      this.deviceId = stored;
      this.sessionId = genId('tab'); // Unique per tab/window — prevents same-browser double audio!
      const info = detectDeviceInfo();
      this.kind = info.kind;
      this.label = info.label;

      this.activeDeviceId = this.deviceId;
      this.remoteState = null;
      this.foreignSession = null; // Non-null when paused by another tab or SSE device
      this.onlineDevices = [];
      this.knownCloudDevices = [];
      this.backendDevices = [];
      this.backendHeartbeatTimer = null;
      this.lastHandledCommandId = '';
      this.lastSentCommandId = '';
      this.lastRemoteCmdAt = 0;
      this.lastPushAt = 0;
      this.lastLocalClaimAt = 0;
      this.lastAuth = null;

      this.bc = null;
      this.sse = null;
      this.sseAccountKey = '';
      this.botApiReachable = false;
      this.botApiCheckedAt = 0;

      this.ws = null;
      this.wsHeartbeat = null;
      this.wsReconnectTimer = null;
      this.wsRef = 1;
      this.presenceTimer = null;
      this.pollTimer = null;
      this.remoteTickTimer = null;
      this.runningForUserId = null;

      this.initExclusiveChannel();
      window.addEventListener('stevsmedia:auth-changed', () => {
        this.reconcileAuth();
        void this.reconcileBotSse();
        void this.syncBackendDevices();
      });
      window.addEventListener('stevsmedia:telegram-linked', () => {
        void this.reconcileBotSse(true);
        void this.syncBackendDevices();
      });
      window.addEventListener('stevsmedia:ecosystem-updated', () => {
        void this.syncBackendDevices();
        this.renderConnectUI();
      });
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          if (this.runningForUserId) {
            void this.sendPresence();
            void this.fetchAll();
          }
          void this.syncBackendDevices();
        }
      });

      setTimeout(() => {
        this.bindUI();
        this.reconcileAuth();
        void this.reconcileBotSse();
        void this.syncBackendDevices();
        this.backendHeartbeatTimer = setInterval(() => {
          if (!document.hidden) void this.syncBackendDevices();
        }, 25000);
      }, 150);
    }

    getBotApiUrl() {
      const isLocalOrigin = Boolean(window.stevsmediaDesktop) || /^(127\.0\.0\.1|localhost)$/i.test(location.hostname || '');
      if (isLocalOrigin) return 'http://127.0.0.1:4380';
      try {
        const saved = localStorage.getItem(BOT_API_URL_KEY) || '';
        if (saved && /^https?:\/\//i.test(saved)) return saved.replace(/\/+$/, '');
      } catch {}
      return '';
    }

    getIdentity() {
      const auth = this.getAuth();
      let email = '';
      let userId = auth?.userId || '';
      let tgId = '';
      try {
        const session = window.stevsCloudAuth?.getSession?.();
        email = String(session?.user?.email || '').trim().toLowerCase();
      } catch {}
      if (!email) {
        try {
          const prof = JSON.parse(localStorage.getItem('stevsmedia-user-profile-v1') || 'null');
          if (prof?.signedIn && prof?.email) email = String(prof.email).trim().toLowerCase();
        } catch {}
      }
      try {
        const linked = JSON.parse(localStorage.getItem(LINKED_TG_KEY) || 'null');
        if (linked?.id && localStorage.getItem('stevsmedia-eco-connected-v1') !== 'false') {
          tgId = String(linked.id);
        }
      } catch {}
      return { userId, email, tgId, signedIn: Boolean(userId || email || tgId) };
    }

    async resolveLiveApiBaseForDevices() {
      const direct = this.getBotApiUrl();
      if (direct) return direct;
      if (typeof window.stevsDiscoverLiveApiBase === 'function') {
        try {
          const found = await window.stevsDiscoverLiveApiBase();
          if (found) return found.replace(/\/+$/, '');
        } catch {}
      }
      return '';
    }

    async syncBackendDevices() {
      const id = this.getIdentity();
      if (!id.signedIn) {
        this.backendDevices = [];
        this.renderConnectUI();
        return;
      }
      const apiUrl = await this.resolveLiveApiBaseForDevices();
      if (!apiUrl) return;
      try {
        const snap = window.stevsPlayerApi?.getSnapshot?.() || {};
        const res = await fetch(`${apiUrl}/api/devices/heartbeat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: id.userId,
            email: id.email,
            tgId: id.tgId,
            deviceId: this.deviceId,
            label: this.label,
            kind: this.kind,
            platform: window.stevsmediaDesktop ? (window.stevsmediaDesktop.platform || 'desktop') : 'web',
            isPlaying: Boolean(snap.isPlaying),
            trackTitle: snap.track?.title || ''
          })
        });
        if (!res.ok) return;
        const data = await res.json().catch(() => null);
        if (data?.ok && Array.isArray(data.devices)) {
          this.backendDevices = data.devices;
          this.renderConnectUI();
        }
      } catch {}
    }

    getAccountKeys() {
      const keys = [];
      const auth = this.getAuth();
      if (auth?.userId) keys.push(`sb:${auth.userId}`);
      try {
        const linked = JSON.parse(localStorage.getItem(LINKED_TG_KEY) || 'null');
        if (linked?.id) keys.push(`tg:${linked.id}`);
      } catch {}
      if (!keys.length) keys.push('default');
      return keys;
    }

    initExclusiveChannel() {
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          this.bc = new BroadcastChannel(EXCLUSIVE_CHANNEL);
          this.bc.onmessage = (ev) => {
            if (ev?.data?.type === 'playback_claim') {
              this.handleForeignClaim(ev.data);
            }
          };
        }
      } catch {}
      window.addEventListener('storage', (ev) => {
        if (ev.key !== EXCLUSIVE_STORAGE_KEY || !ev.newValue) return;
        try {
          const payload = JSON.parse(ev.newValue);
          if (payload?.type === 'playback_claim') {
            this.handleForeignClaim(payload);
          }
        } catch {}
      });
    }

    async reconcileBotSse(force = false) {
      const apiUrl = this.getBotApiUrl();
      if (!apiUrl) {
        if (this.sse) {
          try { this.sse.close(); } catch {}
          this.sse = null;
        }
        return;
      }
      const primaryKey = this.getAccountKeys()[0] || 'default';
      if (!force && this.sse && this.sseAccountKey === primaryKey) return;

      // Probe health silently first so we don't spam EventSource errors if local bot isn't running
      if (!this.botApiReachable || force || Date.now() - this.botApiCheckedAt > 60000) {
        this.botApiCheckedAt = Date.now();
        try {
          const ctrl = new AbortController();
          const t = setTimeout(() => ctrl.abort(), 1600);
          const res = await fetch(`${apiUrl}/api/health`, { signal: ctrl.signal });
          clearTimeout(t);
          this.botApiReachable = res.ok;
        } catch {
          this.botApiReachable = false;
          return;
        }
      }
      if (!this.botApiReachable) return;

      if (this.sse) {
        try { this.sse.close(); } catch {}
        this.sse = null;
      }
      try {
        this.sseAccountKey = primaryKey;
        const url = `${apiUrl}/api/events?account=${encodeURIComponent(primaryKey)}&sessionId=${encodeURIComponent(this.sessionId)}&deviceId=${encodeURIComponent(this.deviceId)}`;
        const es = new EventSource(url);
        this.sse = es;
        es.addEventListener('playback_claim', (ev) => {
          try {
            const payload = JSON.parse(ev.data);
            this.handleForeignClaim(payload);
          } catch {}
        });
        es.addEventListener('library_updated', () => {
          window.dispatchEvent(new CustomEvent('stevsmedia:telegram-library-updated'));
        });
        es.addEventListener('ecosystem_updated', (ev) => {
          try {
            const payload = JSON.parse(ev.data || '{}');
            window.dispatchEvent(new CustomEvent('stevsmedia:ecosystem-updated', { detail: payload }));
          } catch {}
        });
        es.onerror = () => {
          try { es.close(); } catch {}
          if (this.sse === es) this.sse = null;
          this.botApiReachable = false;
        };
      } catch {}
    }

    forceSilenceAllLocalAudio() {
      try {
        window.stevsPlayerApi?.pauseLocal?.();
      } catch {}
      try {
        document.querySelectorAll('audio').forEach((el) => {
          if (!el.paused) el.pause();
        });
      } catch {}
    }

    handleForeignClaim(claim) {
      if (!claim || !claim.sessionId || claim.sessionId === this.sessionId) return;
      const claimTs = Number(claim.ts) || Date.now();
      if (claimTs < this.lastLocalClaimAt - 80) return;

      const wasPlaying = Array.from(document.querySelectorAll('audio')).some((el) => !el.paused);
      this.forceSilenceAllLocalAudio();
      this.foreignSession = {
        sessionId: claim.sessionId,
        deviceId: claim.deviceId || '',
        deviceLabel: claim.deviceLabel || 'Другое устройство',
        title: claim.title || '',
        ts: claimTs
      };
      this.renderConnectUI();
      if (wasPlaying && typeof toast === 'function') {
        toast('Воспроизведение на другом устройстве');
      }
    }

    broadcastExclusiveClaim(meta = {}) {
      const now = Date.now();
      this.lastLocalClaimAt = now;
      this.foreignSession = null;
      const snap = window.stevsPlayerApi?.getSnapshot?.() || {};
      const payload = {
        type: 'playback_claim',
        sessionId: this.sessionId,
        deviceId: this.deviceId,
        deviceLabel: this.label,
        trackId: meta.trackId || snap.track?.id || '',
        title: meta.title || snap.track?.title || '',
        artist: meta.artist || snap.track?.artist || '',
        ts: now
      };
      try { this.bc?.postMessage(payload); } catch {}
      try { localStorage.setItem(EXCLUSIVE_STORAGE_KEY, JSON.stringify(payload)); } catch {}

      const apiUrl = this.getBotApiUrl();
      if (apiUrl && this.botApiReachable) {
        fetch(`${apiUrl}/api/playback-claim`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, accountKeys: this.getAccountKeys() })
        }).catch(() => {});
      }
      this.renderConnectUI();
    }

    takeOverLocalSession() {
      this.foreignSession = null;
      this.claimLocalPlayback();
      const api = window.stevsPlayerApi;
      if (api) {
        api.resumeLocal();
      }
      this.renderConnectUI();
    }

    getAuth() {
      const cloud = window.stevsCloudAuth;
      if (!cloud?.configured) return null;
      const session = cloud.getSession?.();
      const user = cloud.getUser?.() || session?.user;
      if (!session?.access_token || !user?.id) return null;
      return {
        url: cloud.url,
        anonKey: cloud.anonKey,
        token: session.access_token,
        userId: user.id
      };
    }

    async rest(path, { method = 'GET', body = null, headers = {} } = {}) {
      const auth = this.getAuth();
      if (!auth) return null;
      const res = await fetch(`${auth.url}${path}`, {
        method,
        headers: {
          apikey: auth.anonKey,
          Authorization: `Bearer ${auth.token}`,
          'Content-Type': 'application/json',
          ...headers
        },
        body: body !== null ? JSON.stringify(body) : undefined
      });
      if (res.status === 401) {
        const refreshed = await window.stevsCloudAuth?.refreshSession?.();
        if (refreshed) return this.rest(path, { method, body, headers });
        return null;
      }
      if (res.status === 204) return null;
      const text = await res.text();
      try { return text ? JSON.parse(text) : null; } catch { return null; }
    }

    reconcileAuth() {
      const auth = this.getAuth();
      if (!auth) {
        if (this.lastAuth) this.cleanupOffline(this.lastAuth);
        this.lastAuth = null;
        this.stop();
        return;
      }
      this.lastAuth = auth;
      if (this.runningForUserId === auth.userId) return;
      this.stop();
      this.runningForUserId = auth.userId;
      void this.sendPresence();
      void this.fetchAll();
      this.connectRealtime(auth);
      this.presenceTimer = setInterval(() => void this.sendPresence(), 10000);
      this.pollTimer = setInterval(() => {
        if (!document.hidden) void this.fetchAll();
      }, 2000);
      this.remoteTickTimer = setInterval(() => this.tickRemoteProgress(), 250);
    }

    stop() {
      this.runningForUserId = null;
      this.remoteState = null;
      this.onlineDevices = [];
      this.knownCloudDevices = [];
      this.activeDeviceId = this.deviceId;
      clearInterval(this.presenceTimer);
      clearInterval(this.pollTimer);
      clearInterval(this.remoteTickTimer);
      clearInterval(this.wsHeartbeat);
      clearTimeout(this.wsReconnectTimer);
      this.presenceTimer = this.pollTimer = this.remoteTickTimer = this.wsHeartbeat = this.wsReconnectTimer = null;
      if (this.ws) {
        try { this.ws.close(); } catch {}
        this.ws = null;
      }
      this.renderConnectUI();
    }

    cleanupOffline(explicitAuth = null) {
      const auth = explicitAuth || this.getAuth() || this.lastAuth;
      if (!auth) return;
      try {
        fetch(`${auth.url}/rest/v1/user_devices?device_id=eq.${encodeURIComponent(this.deviceId)}`, {
          method: 'DELETE',
          keepalive: true,
          headers: {
            apikey: auth.anonKey,
            Authorization: `Bearer ${auth.token}`
          }
        }).catch(() => {});
      } catch {}
    }

    connectRealtime(auth) {
      if (this.ws) {
        try { this.ws.close(); } catch {}
        this.ws = null;
      }
      clearInterval(this.wsHeartbeat);
      clearTimeout(this.wsReconnectTimer);
      const wsBase = auth.url.replace(/^http/i, 'ws');
      const wsUrl = `${wsBase}/realtime/v1/websocket?apikey=${encodeURIComponent(auth.anonKey)}&vsn=1.0.0`;
      try {
        const ws = new WebSocket(wsUrl);
        this.ws = ws;
        ws.onopen = () => {
          if (this.ws !== ws) return;
          const joinPayload = {
            config: {
              postgres_changes: [
                { event: '*', schema: 'public', table: 'playback_state', filter: `user_id=eq.${auth.userId}` },
                { event: '*', schema: 'public', table: 'user_devices', filter: `user_id=eq.${auth.userId}` }
              ]
            },
            access_token: auth.token
          };
          ws.send(JSON.stringify({
            topic: `realtime:stevsmedia-connect-${auth.userId}`,
            event: 'phx_join',
            payload: joinPayload,
            ref: String(this.wsRef++)
          }));
          this.wsHeartbeat = setInterval(() => {
            if (ws.readyState === 1) {
              ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(this.wsRef++) }));
            }
          }, 25000);
        };
        ws.onmessage = ev => {
          try {
            const msg = JSON.parse(ev.data);
            if (msg?.event === 'postgres_changes') {
              const rec = msg?.payload?.data?.record;
              const table = msg?.payload?.data?.table;
              if (table === 'playback_state' && rec) {
                this.handleRemotePlaybackRow(rec);
              } else if (table === 'user_devices') {
                void this.fetchDevices();
              }
            }
          } catch {}
        };
        ws.onclose = () => {
          clearInterval(this.wsHeartbeat);
          if (this.ws === ws) this.ws = null;
          if (this.runningForUserId) {
            this.wsReconnectTimer = setTimeout(() => {
              const fresh = this.getAuth();
              if (fresh) this.connectRealtime(fresh);
            }, 5000);
          }
        };
        ws.onerror = () => {
          try { ws.close(); } catch {}
        };
      } catch {}
    }

    async sendPresence() {
      const auth = this.getAuth();
      if (!auth) return;
      try {
        await this.rest('/rest/v1/user_devices?on_conflict=device_id', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: {
            device_id: this.deviceId,
            user_id: auth.userId,
            label: this.label,
            kind: this.kind,
            last_seen_at: new Date().toISOString()
          }
        });
      } catch {}
    }

    async fetchDevices() {
      const auth = this.getAuth();
      if (!auth) return;
      try {
        const rows = await this.rest(`/rest/v1/user_devices?user_id=eq.${encodeURIComponent(auth.userId)}&order=last_seen_at.desc`);
        if (Array.isArray(rows)) {
          const onlineCutoff = Date.now() - 300000; // 5 minutes live presence (survives iOS sleep & throttled tabs)
          const knownCutoff = Date.now() - 14 * 86400 * 1000; // 14 days connected account devices
          this.knownCloudDevices = rows.filter(r => {
            if (r.device_id === this.deviceId) return true;
            const seen = Date.parse(r.last_seen_at || '');
            return Number.isFinite(seen) && seen >= knownCutoff;
          });
          this.onlineDevices = this.knownCloudDevices.filter(r => {
            if (r.device_id === this.deviceId) return true;
            const seen = Date.parse(r.last_seen_at || '');
            return Number.isFinite(seen) && seen >= onlineCutoff;
          });
          this.renderConnectUI();
        }
      } catch {}
    }

    async fetchPlaybackState() {
      const auth = this.getAuth();
      if (!auth) return;
      try {
        const rows = await this.rest(`/rest/v1/playback_state?user_id=eq.${encodeURIComponent(auth.userId)}&limit=1`);
        if (Array.isArray(rows) && rows[0]) {
          this.handleRemotePlaybackRow(rows[0]);
        }
      } catch {}
    }

    async fetchAll() {
      await Promise.all([this.fetchDevices(), this.fetchPlaybackState()]);
    }

    interpolatedPosition(row = this.remoteState) {
      if (!row) return 0;
      const base = Number(row.position_sec) || 0;
      const dur = Number(row.duration_sec) || 0;
      if (!row.is_playing) return base;
      const updatedMs = Date.parse(row.position_updated_at || row.updated_at || '');
      const elapsed = Number.isFinite(updatedMs) ? Math.max(0, (Date.now() - updatedMs) / 1000) : 0;
      return dur > 0 ? Math.min(dur, base + elapsed) : base + elapsed;
    }

    isRemoteControlling() {
      if (!this.runningForUserId) return false;
      if (!this.remoteState?.active_device_id) return false;
      if (this.remoteState.active_device_id === this.deviceId) return false;
      const isPlayingLocally = Array.from(document.querySelectorAll('audio')).some((el) => !el.paused);
      if (isPlayingLocally) return false;
      return this.onlineDevices.some(d => d.device_id === this.remoteState.active_device_id);
    }

    getRemoteDuration() {
      return Number(this.remoteState?.duration_sec) || 0;
    }

    claimLocalPlayback() {
      this.activeDeviceId = this.deviceId;
      this.lastLocalClaimAt = Date.now();
      this.foreignSession = null;
      if (this.remoteState) {
        this.remoteState = {
          ...this.remoteState,
          active_device_id: this.deviceId,
          active_device_label: this.label,
          active_device_kind: this.kind
        };
      }
      this.broadcastExclusiveClaim();
      this.renderConnectUI();
    }

    handleRemotePlaybackRow(row) {
      if (!row) return;
      // Ignore stale reads within 10s of our own local claim
      if (
        row.active_device_id !== this.deviceId &&
        Date.now() - this.lastLocalClaimAt < 10000
      ) {
        return;
      }

      const rowUpdatedMs = Date.parse(row.updated_at || row.position_updated_at || '');
      const otherIsOnline =
        row.active_device_id !== this.deviceId &&
        this.onlineDevices.some(d => d.device_id === row.active_device_id);
      const isFreshTakeover =
        row.active_device_id !== this.deviceId &&
        otherIsOnline &&
        Boolean(row.is_playing) &&
        Number.isFinite(rowUpdatedMs) &&
        rowUpdatedMs > this.lastLocalClaimAt + 3500 &&
        Date.now() - rowUpdatedMs < 25000;

      const isPlayingLocally = Array.from(document.querySelectorAll('audio')).some((el) => !el.paused);
      if (row.active_device_id !== this.deviceId && isPlayingLocally && !isFreshTakeover) {
        void this.pushLocalState(true);
        return;
      }
      if (row.active_device_id !== this.deviceId && !otherIsOnline && !row.is_playing && window.stevsPlayerApi?.getSnapshot?.()?.track) {
        return;
      }

      // Ignore our own unacknowledged remote command echo for 1.8s so UI stays snappy
      if (
        row.active_device_id !== this.deviceId &&
        row.command_id &&
        row.command_id === this.lastSentCommandId &&
        row.command_type &&
        Date.now() - this.lastRemoteCmdAt < 1800
      ) {
        return;
      }

      const prevActive = this.activeDeviceId;
      this.remoteState = row;
      this.activeDeviceId = row.active_device_id || this.deviceId;

      const api = window.stevsPlayerApi;
      if (!api) return;

      // CASE 1: THIS device is the active player
      if (row.active_device_id === this.deviceId) {
        const hasNewCmd = Boolean(
          row.command_id &&
          row.command_id !== this.lastHandledCommandId &&
          row.command_by_device &&
          row.command_by_device !== this.deviceId
        );

        if (hasNewCmd) {
          this.lastHandledCommandId = row.command_id;
          const cmd = row.command_type;
          const payload = row.command_payload || {};
          if (cmd === 'toggle') {
            const snap = api.getSnapshot();
            if (snap.isPlaying) api.pauseLocal();
            else api.resumeLocal();
            setTimeout(() => void this.pushLocalState(true), 120);
          } else if (cmd === 'pause') {
            api.pauseLocal();
            setTimeout(() => void this.pushLocalState(true), 120);
          } else if (cmd === 'play') {
            api.resumeLocal();
            setTimeout(() => void this.pushLocalState(true), 120);
          } else if (cmd === 'seek' && Number.isFinite(Number(payload.position_sec))) {
            api.seekLocal(Number(payload.position_sec));
            setTimeout(() => void this.pushLocalState(true), 120);
          } else if (cmd === 'next') {
            api.skipLocal(1);
          } else if (cmd === 'prev') {
            api.skipLocal(-1);
          } else if (cmd === 'volume' && Number.isFinite(Number(payload.volume))) {
            api.setVolumeLocal(Number(payload.volume));
            setTimeout(() => void this.pushLocalState(true), 120);
          } else if (cmd === 'transfer' || cmd === 'load') {
            const targetId = payload.track_id || row.track_id;
            const pos = this.interpolatedPosition(row);
            if (targetId) {
              const qTracks = Array.isArray(row.queue_ids) && row.queue_ids.length
                ? row.queue_ids.map(id => api.trackById(id)).filter(Boolean)
                : api.allTracks();
              api.playTrack(targetId, qTracks.length ? qTracks : api.allTracks(), false, {
                startAt: pos,
                autoplay: Boolean(row.is_playing),
                _fromConnect: true
              });
              if (typeof toast === 'function') toast('Воспроизведение переключено на это устройство');
            }
          }
        } else if (prevActive !== this.deviceId && row.track_id && !api.getSnapshot()?.track) {
          // Ownership just transferred to us when idle
          const pos = this.interpolatedPosition(row);
          const qTracks = Array.isArray(row.queue_ids) && row.queue_ids.length
            ? row.queue_ids.map(id => api.trackById(id)).filter(Boolean)
            : api.allTracks();
          api.playTrack(row.track_id, qTracks.length ? qTracks : api.allTracks(), false, {
            startAt: pos,
            autoplay: Boolean(row.is_playing),
            _fromConnect: true
          });
        }
        this.renderConnectUI();
        return;
      }

      // CASE 2: ANOTHER online device actively started playing -> stop local audio & mirror UI
      if (isFreshTakeover && isPlayingLocally) {
        this.forceSilenceAllLocalAudio();
        if (typeof toast === 'function') {
          toast('Воспроизведение на другом устройстве');
        }
      }
      if (otherIsOnline) {
        api.mirrorRemote({
          ...row,
          position_sec: this.interpolatedPosition(row)
        });
      }
      this.renderConnectUI();
    }

    tickRemoteProgress() {
      if (!this.isRemoteControlling() || !this.remoteState?.is_playing) return;
      const api = window.stevsPlayerApi;
      if (!api) return;
      api.mirrorRemote({
        ...this.remoteState,
        position_sec: this.interpolatedPosition(this.remoteState)
      });
    }

    async pushLocalState(force = false) {
      const auth = this.getAuth();
      const api = window.stevsPlayerApi;
      if (!auth || !api) return;
      if (this.isRemoteControlling()) return;

      const now = Date.now();
      if (!force && now - this.lastPushAt < 2800) return;
      this.lastPushAt = now;

      const snap = api.getSnapshot();
      if (!snap.track) return;

      this.activeDeviceId = this.deviceId;
      const iso = new Date().toISOString();
      const row = {
        user_id: auth.userId,
        active_device_id: this.deviceId,
        active_device_label: this.label,
        active_device_kind: this.kind,
        track_id: snap.track.id,
        track_title: snap.track.title || '',
        track_artist: snap.track.artist || '',
        track_cover: snap.track.cover || '',
        track_album: snap.track.releaseTitle || snap.track.album || '',
        duration_sec: Number(snap.durationSec) || 0,
        position_sec: Number(snap.positionSec) || 0,
        position_updated_at: iso,
        is_playing: Boolean(snap.isPlaying),
        volume: Number(snap.volume) || 0.8,
        shuffle_mode: Number(snap.shuffleMode) || 0,
        repeat_mode: Number(snap.repeatMode) || 0,
        queue_ids: snap.queueIds || [],
        command_type: null,
        updated_at: iso
      };
      this.remoteState = { ...(this.remoteState || {}), ...row };
      try {
        await this.rest('/rest/v1/playback_state?on_conflict=user_id', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: row
        });
      } catch {}
      this.renderConnectUI();
    }

    async sendRemoteCommand(type, payload = {}) {
      const auth = this.getAuth();
      if (!auth) return;
      const cmdId = genId('cmd');
      this.lastSentCommandId = cmdId;
      this.lastRemoteCmdAt = Date.now();
      const nowIso = new Date().toISOString();

      // Optimistic local mirror for instant snappy feel
      if (this.remoteState) {
        if (type === 'toggle') {
          const curPos = this.interpolatedPosition(this.remoteState);
          this.remoteState = {
            ...this.remoteState,
            is_playing: !this.remoteState.is_playing,
            position_sec: curPos,
            position_updated_at: nowIso
          };
          window.stevsPlayerApi?.mirrorRemote(this.remoteState);
        } else if (type === 'seek' && Number.isFinite(Number(payload.position_sec))) {
          this.remoteState = {
            ...this.remoteState,
            position_sec: Number(payload.position_sec),
            position_updated_at: nowIso
          };
          window.stevsPlayerApi?.mirrorRemote(this.remoteState);
        }
      }

      try {
        await this.rest(`/rest/v1/playback_state?user_id=eq.${encodeURIComponent(auth.userId)}`, {
          method: 'PATCH',
          headers: { Prefer: 'return=minimal' },
          body: {
            command_id: cmdId,
            command_type: type,
            command_payload: payload,
            command_by_device: this.deviceId,
            updated_at: nowIso
          }
        });
      } catch {}
    }

    async transferTo(targetDeviceId, { forcePlay = false } = {}) {
      const auth = this.getAuth();
      const api = window.stevsPlayerApi;
      if (!auth || !api) {
        window.requireStevsAuth?.({ action: 'connect' });
        return;
      }

      const nowIso = new Date().toISOString();

      // Transfer TO THIS device ("Слушать здесь")
      if (targetDeviceId === this.deviceId) {
        const source = this.remoteState;
        const pos = this.interpolatedPosition(source);
        const shouldPlay = forcePlay ? true : (source ? Boolean(source.is_playing) : false);
        const xferId = genId('xfer');
        this.lastHandledCommandId = xferId;
        this.claimLocalPlayback();

        if (source?.track_id) {
          const qTracks = Array.isArray(source.queue_ids) && source.queue_ids.length
            ? source.queue_ids.map(id => api.trackById(id)).filter(Boolean)
            : api.allTracks();
          api.playTrack(source.track_id, qTracks.length ? qTracks : api.allTracks(), false, {
            startAt: pos,
            autoplay: shouldPlay,
            _fromConnect: true
          });
        }
        await this.rest('/rest/v1/playback_state?on_conflict=user_id', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: {
            ...(source || {}),
            user_id: auth.userId,
            active_device_id: this.deviceId,
            active_device_label: this.label,
            active_device_kind: this.kind,
            position_sec: pos,
            position_updated_at: nowIso,
            is_playing: shouldPlay,
            command_id: xferId,
            command_type: null,
            command_payload: { track_id: source?.track_id || '', position_sec: pos },
            command_by_device: this.deviceId,
            updated_at: nowIso
          }
        });
        this.renderConnectUI();
        if (typeof toast === 'function') toast(`Звук переключён на «${this.label}»`);
        return;
      }

      // Transfer TO ANOTHER online device (e.g. iPhone or Website)
      const target = this.onlineDevices.find(d => d.device_id === targetDeviceId);
      if (!target) return;

      const localSnap = api.getSnapshot();
      const useRemote = this.isRemoteControlling() && this.remoteState;
      const trackId = useRemote ? this.remoteState.track_id : (localSnap.track?.id || '');
      const trackTitle = useRemote ? this.remoteState.track_title : (localSnap.track?.title || '');
      const trackArtist = useRemote ? this.remoteState.track_artist : (localSnap.track?.artist || '');
      const trackCover = useRemote ? this.remoteState.track_cover : (localSnap.track?.cover || '');
      const trackAlbum = useRemote ? this.remoteState.track_album : (localSnap.track?.releaseTitle || localSnap.track?.album || '');
      const durSec = useRemote ? (Number(this.remoteState.duration_sec) || 0) : (Number(localSnap.durationSec) || 0);
      const posSec = useRemote ? this.interpolatedPosition(this.remoteState) : (Number(localSnap.positionSec) || 0);
      const isPlayingNow = useRemote ? Boolean(this.remoteState.is_playing) : Boolean(localSnap.isPlaying);
      const queueIds = useRemote ? (this.remoteState.queue_ids || []) : (localSnap.queueIds || []);

      api.pauseLocal();
      this.activeDeviceId = target.device_id;
      const nextRow = {
        user_id: auth.userId,
        active_device_id: target.device_id,
        active_device_label: target.label,
        active_device_kind: target.kind || 'web',
        track_id: trackId,
        track_title: trackTitle,
        track_artist: trackArtist,
        track_cover: trackCover,
        track_album: trackAlbum,
        duration_sec: durSec,
        position_sec: posSec,
        position_updated_at: nowIso,
        is_playing: isPlayingNow,
        volume: Number(localSnap.volume) || 0.8,
        shuffle_mode: Number(localSnap.shuffleMode) || 0,
        repeat_mode: Number(localSnap.repeatMode) || 0,
        queue_ids: queueIds,
        command_id: genId('xfer'),
        command_type: 'transfer',
        command_payload: { track_id: trackId, position_sec: posSec },
        command_by_device: this.deviceId,
        updated_at: nowIso
      };
      this.remoteState = nextRow;

      try {
        await this.rest('/rest/v1/playback_state?on_conflict=user_id', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: nextRow
        });
      } catch {}

      if (trackId) api.mirrorRemote(nextRow);
      this.renderConnectUI();
      if (typeof toast === 'function') toast(`Звук передан на «${target.label}»`);
    }

    getDevicesList() {
      const remoteControlling = this.isRemoteControlling();
      const localSnap = window.stevsPlayerApi?.getSnapshot?.() || {};
      const localActive = !remoteControlling;

      const merged = new Map();
      merged.set(this.deviceId, {
        id: this.deviceId,
        label: this.label,
        kind: this.kind,
        isLocal: true,
        isActive: localActive,
        isPlaying: localActive && Boolean(localSnap.isPlaying),
        isOnline: true,
        canTransfer: Boolean(this.runningForUserId),
        lastSeenAt: Date.now(),
        subtitle: localActive
          ? (localSnap.isPlaying ? 'Сейчас играет на этом устройстве' : 'Текущее устройство · в сети')
          : 'Нажми, чтобы переключить звук сюда'
      });

      const onlineSet = new Set(this.onlineDevices.map(d => d.device_id));
      for (const d of (this.knownCloudDevices.length ? this.knownCloudDevices : this.onlineDevices)) {
        if (!d?.device_id || d.device_id === this.deviceId) continue;
        const active = this.remoteState?.active_device_id === d.device_id;
        const playing = active && Boolean(this.remoteState?.is_playing);
        const isOnline = onlineSet.has(d.device_id);
        const seenMs = Date.parse(d.last_seen_at || '') || 0;
        merged.set(d.device_id, {
          id: d.device_id,
          label: d.label || 'Устройство StevsMedia',
          kind: d.kind || 'web',
          isLocal: false,
          isActive: active,
          isPlaying: playing,
          isOnline,
          canTransfer: isOnline,
          lastSeenAt: seenMs,
          subtitle: active
            ? (playing ? `Играет: ${this.remoteState?.track_title || 'трек'}` : 'Активно · на паузе')
            : isOnline
              ? 'В сети · готово к переключению'
              : formatSeenAgo(seenMs)
        });
      }

      // Merge unified backend device registry (covers Resend Gmail OTP, Desktop, Browser, iPhone & Telegram!)
      for (const bd of (this.backendDevices || [])) {
        if (!bd?.deviceId || bd.deviceId === this.deviceId) continue;
        const existing = merged.get(bd.deviceId);
        if (existing) {
          if (bd.online) existing.isOnline = true;
          if (Number(bd.lastSeenAt || 0) > Number(existing.lastSeenAt || 0)) {
            existing.lastSeenAt = Number(bd.lastSeenAt);
          }
          continue;
        }
        const isTg = bd.kind === 'telegram' || String(bd.deviceId).startsWith('tg');
        merged.set(bd.deviceId, {
          id: bd.deviceId,
          label: bd.label || (isTg ? 'Telegram · @StevsMedia_bot' : 'Устройство StevsMedia'),
          kind: bd.kind || (isTg ? 'telegram' : 'web'),
          isLocal: false,
          isActive: false,
          isPlaying: Boolean(bd.isPlaying),
          isOnline: Boolean(bd.online),
          canTransfer: false,
          isTelegram: isTg,
          lastSeenAt: Number(bd.lastSeenAt) || 0,
          subtitle: isTg
            ? 'Telegram подключён · синхронизация библиотеки'
            : bd.isPlaying && bd.trackTitle
              ? `Играет: ${bd.trackTitle}`
              : bd.online
                ? 'В сети · синхронизирован'
                : formatSeenAgo(bd.lastSeenAt)
        });
      }

      // Ensure locally linked Telegram always appears even if backend heartbeat is still connecting
      try {
        const linked = JSON.parse(localStorage.getItem(LINKED_TG_KEY) || 'null');
        const ecoOn = localStorage.getItem('stevsmedia-eco-connected-v1') === 'true';
        if (linked?.id && ecoOn) {
          const alreadyHasTg = [...merged.values()].some(x => x.kind === 'telegram' || x.isTelegram);
          if (!alreadyHasTg) {
            const handle = linked.username ? `@${linked.username}` : '@StevsMedia_bot';
            merged.set(`tg-${linked.id}`, {
              id: `tg-${linked.id}`,
              label: `Telegram · ${handle}`,
              kind: 'telegram',
              isLocal: false,
              isActive: false,
              isPlaying: false,
              isOnline: true,
              canTransfer: false,
              isTelegram: true,
              lastSeenAt: Date.now(),
              subtitle: 'Telegram подключён · синхронизация библиотеки'
            });
          }
        }
      } catch {}

      return [...merged.values()].sort((a, b) => {
        if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
        if (a.isLocal !== b.isLocal) return a.isLocal ? -1 : 1;
        if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
        return Number(b.lastSeenAt || 0) - Number(a.lastSeenAt || 0);
      });
    }

    renderConnectUI() {
      const btn = $('#connectButton');
      const strip = $('#connectActiveStrip');
      const stripText = $('#connectStripText');
      const banner = $('#connectRemoteBanner');
      const listEl = $('#connectDevices');
      const statusPill = $('#connectStatusPill');

      const identity = this.getIdentity();
      const isSignedInAny = Boolean(this.runningForUserId || identity.signedIn);
      const devices = isSignedInAny ? this.getDevicesList() : [];
      const totalCount = devices.length;
      const onlineCount = devices.filter(d => d.isOnline).length;

      const remote = this.isRemoteControlling();
      const hasForeign = Boolean(this.foreignSession && !remote);
      const showNotice = remote || hasForeign;
      const activeLabel = remote
        ? (this.remoteState?.active_device_label || 'Другое устройство')
        : (this.foreignSession?.deviceLabel || 'Другая вкладка');

      if (btn) {
        btn.classList.toggle('connect-remote-active', showNotice);
        btn.classList.toggle('selected', showNotice);
      }

      if (strip) {
        strip.hidden = !showNotice;
        document.body.classList.toggle('has-connect-bottom-bar', showNotice);
        if (showNotice && stripText) {
          if (hasForeign || this.remoteState?.is_playing) {
            stripText.textContent = `Играет здесь: ${activeLabel}`;
          } else {
            stripText.textContent = `На паузе: ${activeLabel}`;
          }
        }
      }

      if (banner) {
        banner.hidden = !showNotice;
        if (showNotice) {
          banner.textContent = hasForeign ? 'Воспроизведение на другом устройстве' : `Connect · ${activeLabel}`;
        }
      }

      if (statusPill) {
        statusPill.innerHTML = isSignedInAny
          ? `<i class="connect-live-dot" aria-hidden="true"></i><span>${totalCount > 1 ? `Подключено · ${totalCount}` : 'В сети'}</span>`
          : '<span>Нужен вход</span>';
      }

      window.dispatchEvent(new CustomEvent('stevsmedia:devices-updated', {
        detail: { devices, totalCount, onlineCount }
      }));

      if (!listEl) return;

      if (!isSignedInAny) {
        listEl.innerHTML = `<div class="connect-empty-card">
          <p>Войди через <b>Google</b> или по <b>коду на почту</b> на телефоне и компьютере, чтобы мгновенно переключать звук между устройствами.</p>
          <button type="button" class="auth-primary-btn" id="connectSignInCta">Войти в аккаунт</button>
        </div>`;
        listEl.querySelector('#connectSignInCta')?.addEventListener('click', () => {
          $('#connectPopover').hidden = true;
          window.openAuthModal?.('signin');
        });
        return;
      }

      const activeDev = devices.find(d => d.isActive) || devices[0];
      const otherDevs = devices.filter(d => d !== activeDev);

      const renderDevCard = (dev, featured = false) => `
        <button type="button" class="connect-device-row ${dev.isActive ? 'active' : ''} ${featured ? 'is-featured' : ''} ${dev.isOnline ? 'is-online' : 'is-recent'}" data-connect-target="${escHtml(dev.id)}" data-can-transfer="${dev.canTransfer ? '1' : '0'}" data-is-tg="${dev.isTelegram ? '1' : '0'}">
          <span class="connect-device-ico">${deviceIconSvg(dev.kind)}</span>
          <span class="connect-device-meta">
            <b>${escHtml(dev.label)}${dev.isLocal ? ' <em class="connect-this-tag">это</em>' : ''}</b>
            <small>${escHtml(dev.subtitle)}</small>
          </span>
          <span class="connect-device-state">
            ${dev.isPlaying
              ? '<span class="connect-eq" aria-hidden="true"><i></i><i></i><i></i></span>'
              : dev.isActive
                ? '<span class="connect-active-check">✓</span>'
                : dev.canTransfer
                  ? '<span class="connect-switch-pill">Выбрать</span>'
                  : dev.isOnline
                    ? '<span class="connect-online-badge">В сети</span>'
                    : '<span class="connect-recent-badge">Связано</span>'}
          </span>
        </button>`;

      listEl.innerHTML =
        (activeDev ? `<div class="connect-group-label">Активное устройство</div>${renderDevCard(activeDev, true)}` : '') +
        (otherDevs.length
          ? `<div class="connect-group-label">Подключённые устройства (${otherDevs.length})</div>${otherDevs.map(d => renderDevCard(d, false)).join('')}`
          : `<div class="connect-hint-box">
              <small>Открой <b>StevsMedia</b> на iPhone, Android или в другом браузере под тем же аккаунтом — устройство сразу появится здесь.</small>
              <button type="button" class="connect-copy-mobile" id="connectCopyMobileBtn">Скопировать ссылку для телефона</button>
            </div>`);

      listEl.querySelectorAll('[data-connect-target]').forEach(rowBtn => {
        rowBtn.onclick = () => {
          const targetId = rowBtn.dataset.connectTarget;
          if (!targetId) return;
          if (rowBtn.dataset.isTg === '1') {
            if (typeof toast === 'function') toast('Telegram синхронизирован с твоим аккаунтом StevsMedia.');
            return;
          }
          if (rowBtn.dataset.canTransfer !== '1' && targetId !== this.deviceId) {
            if (typeof toast === 'function') toast('Устройство сейчас в фоне — открой StevsMedia на нём для передачи звука.');
            return;
          }
          void this.transferTo(targetId);
          $('#connectPopover').hidden = true;
          $('#connectButton')?.setAttribute('aria-expanded', 'false');
        };
      });

      listEl.querySelector('#connectCopyMobileBtn')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText('https://stevsone.github.io/StevsMedia/mobile/');
          if (typeof toast === 'function') toast('Ссылка для iPhone/Android скопирована!');
        } catch {
          if (typeof toast === 'function') toast('https://stevsone.github.io/StevsMedia/mobile/');
        }
      });
    }

    bindUI() {
      const btn = $('#connectButton');
      const pop = $('#connectPopover');
      if (btn && pop) {
        btn.onclick = e => {
          e.stopPropagation();
          if (typeof window.requireStevsAuth === 'function' && !window.requireStevsAuth({ action: 'connect' })) return;
          const willOpen = pop.hidden;
          pop.hidden = !willOpen;
          btn.setAttribute('aria-expanded', String(willOpen));
          if (willOpen) {
            void this.sendPresence();
            void this.fetchAll();
            this.renderConnectUI();
          }
        };
        document.addEventListener('click', e => {
          if (!pop.hidden && !e.target.closest('#connectPopover') && !e.target.closest('#connectButton')) {
            pop.hidden = true;
            btn.setAttribute('aria-expanded', 'false');
          }
        });
        document.addEventListener('keydown', e => {
          if (e.key === 'Escape' && !pop.hidden) {
            pop.hidden = true;
            btn.setAttribute('aria-expanded', 'false');
          }
        });
      }

      $('#connectActiveStrip')?.addEventListener('click', (e) => {
        if (e.target.closest('#connectTakeOverBtn')) return;
        const p = $('#connectPopover');
        const b = $('#connectButton');
        if (p) {
          p.hidden = !p.hidden;
          b?.setAttribute('aria-expanded', String(!p.hidden));
          if (!p.hidden) { void this.sendPresence(); void this.fetchAll(); this.renderConnectUI(); }
        }
      });

      $('#connectTakeOverBtn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.isRemoteControlling()) {
          void this.transferTo(this.deviceId, { forcePlay: true });
        } else {
          this.takeOverLocalSession();
        }
      });

      // Hook native <audio> play events directly so EVERY local play enforces single-device exclusivity
      document.querySelectorAll('audio').forEach((el) => {
        if (el.dataset.exclusiveHooked === '1') return;
        el.dataset.exclusiveHooked = '1';
        el.addEventListener('play', () => {
          this.broadcastExclusiveClaim();
        });
      });

      this.renderConnectUI();
    }
  }

  window.PlaybackSyncService = CloudConnectService;
  window.playbackSyncService = new CloudConnectService();
  window.syncPlaybackState = (force = false) => {
    void window.playbackSyncService?.pushLocalState?.(force);
  };
})();
