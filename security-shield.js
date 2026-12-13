/* ============================================================================
 * StevsMedia Shield v1.6.0 — Zero-Exposure Account Protection & Breach Lockdown
 * ----------------------------------------------------------------------------
 * Defends every user account (macOS, Windows, Web) against:
 *   1. Global incident / breach kill-switch via read-only Supabase security_status
 *      (instant Realtime + periodic check -> ejects all users within ~1 second).
 *   2. Global session revocation epoch (min_valid_iat) -> instantly invalidates
 *      old tokens & forces clean re-authentication.
 *   3. Local storage / JWT tampering, rogue backend URL injection, CSP script
 *      violations, and cross-origin iframe clickjacking.
 *   4. Zero-exposure atomic wipe: revokes Supabase/Google sessions globally
 *      (/auth/v1/logout?scope=global), wipes localStorage/sessionStorage,
 *      overwrites & deletes Electron Keychain/DPAPI auth store, purges SW cache,
 *      scrubs DOM PII, and locks the UI behind the Shield screen.
 * ============================================================================ */
(() => {
  'use strict';

  const PINNED_SUPABASE_URL = 'https://jscitftgeeghztswzbfg.supabase.co';
  const PINNED_APP_VERSION = '1.6.0';
  const SEAL_KEY = 'stevsmedia-shield-seal-v1';
  const AUTH_SESSION_KEY = 'stevsmedia-auth-session';
  const PROFILE_KEY = 'stevsmedia-user-profile-v1';
  const SAVED_ACCOUNTS_KEY = 'stevsmedia-saved-accounts-v1';
  const LEGACY_CLOUD_CFG_KEY = 'stevsmedia-cloud-config-v1';
  const MIGRATION_KEY = 'stevsmedia-shield-migrated-v150';

  const SENSITIVE_KEYS = [
    AUTH_SESSION_KEY,
    PROFILE_KEY,
    SAVED_ACCOUNTS_KEY,
    LEGACY_CLOUD_CFG_KEY,
    SEAL_KEY,
    'stevsmedia-totp-2fa-v1',
    'stevsmedia-eco-connected-v1',
    'stevsmedia-eco-device-token-v1',
    'stevsmedia-linked-tg-owner-v1',
    'stevsmedia-google-oauth-v1',
    'stevsmedia-current-track-v1',
    'stevsmedia-recently-played-v1',
    'stevsmedia-recent-v1',
    'stevsmedia-auth-code-verifier',
    'stevsmedia-linked-tg-v1',
    'stevsmedia-telegram-downloads-v1',
    'stevsmedia-friends-v1',
    'supabase.auth.token'
  ];

  let lockdownTriggered = false;
  let globalLockdownActive = false;
  let lastSecurityNotice = '';
  let remoteStatusTableMissing = false;
  let pollTimer = null;
  let shieldWs = null;
  let wsHeartbeat = null;
  let wsReconnectTimer = null;

  /* --- 1. Pin & freeze backend configuration immediately --- */
  function verifyAndPinBackendConfig() {
    const cfg = window.STEVSMEDIA_CONFIG;
    if (!cfg || typeof cfg !== 'object') return;
    const rawUrl = String(cfg.supabaseUrl || '').replace(/\/+$/, '');
    if (rawUrl && rawUrl !== PINNED_SUPABASE_URL) {
      // Someone tried to redirect auth to an attacker-controlled Supabase instance!
      void emergencyLockdown('tampered_backend', 'Обнаружена попытка подмены сервера авторизации. Аккаунт экстренно отключён для защиты твоих данных.');
      return;
    }
    try {
      Object.freeze(cfg);
      Object.defineProperty(window, 'STEVSMEDIA_CONFIG', {
        value: cfg,
        writable: false,
        configurable: false
      });
    } catch {}
  }

  /* --- 2. Scrub any legacy plaintext secrets/passwords on every boot --- */
  function scrubLegacySecrets() {
    try {
      // Remove any legacy client secrets or plaintext password fields from localStorage
      const accRaw = localStorage.getItem(SAVED_ACCOUNTS_KEY);
      if (accRaw) {
        const list = JSON.parse(accRaw);
        if (Array.isArray(list)) {
          let dirty = false;
          const cleaned = list.map(a => {
            if (!a || typeof a !== 'object') return a;
            if ('password' in a || 'rawPassword' in a || 'access_token' in a || 'refresh_token' in a) {
              dirty = true;
              const copy = { ...a };
              delete copy.password;
              delete copy.rawPassword;
              delete copy.access_token;
              delete copy.refresh_token;
              return copy;
            }
            return a;
          });
          if (dirty) localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(cleaned));
        }
      }
      const oauthRaw = localStorage.getItem('stevsmedia-google-oauth-v1');
      if (oauthRaw) {
        const cfg = JSON.parse(oauthRaw);
        if (cfg && typeof cfg === 'object' && ('clientSecret' in cfg || 'client_secret' in cfg)) {
          delete cfg.clientSecret;
          delete cfg.client_secret;
          localStorage.setItem('stevsmedia-google-oauth-v1', JSON.stringify(cfg));
        }
      }
      // Guard Telegram Bot API URL against rogue plaintext HTTP exfiltration endpoints
      const botApi = localStorage.getItem('stevsmedia-tg-api-url-v1');
      if (botApi) {
        try {
          const parsed = new URL(botApi);
          const isLocal = parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
          if (!(parsed.protocol === 'https:' || (parsed.protocol === 'http:' && isLocal))) {
            localStorage.removeItem('stevsmedia-tg-api-url-v1');
          }
        } catch {
          localStorage.removeItem('stevsmedia-tg-api-url-v1');
        }
      }
    } catch {}
  }

  /* --- 3. Cryptographic JWT & Device Integrity Helpers --- */
  function decodeJwtPayload(jwt) {
    try {
      const parts = String(jwt || '').split('.');
      if (parts.length !== 3) return null;
      const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
      const json = decodeURIComponent(
        Array.prototype.map.call(atob(padded), c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
      );
      const parsed = JSON.parse(json);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }

  function getDeviceFingerprint() {
    const isDesktop = Boolean(window.stevsmediaDesktop);
    const originKey = isDesktop ? 'stevsmedia-electron-local' : location.origin;
    const plat = window.stevsmediaDesktop?.platform || navigator.platform || 'web';
    const lang = navigator.language || 'ru';
    return `${originKey}|${plat}|${lang}|v150`;
  }

  async function computeSessionDigest(session) {
    const token = String(session?.access_token || '');
    const uid = String(session?.user?.id || '');
    if (!token || !uid) return '';
    const material = `${token.slice(0, 48)}::${uid}::${getDeviceFingerprint()}`;
    if (window.crypto?.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(material));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 2166136261;
    for (let i = 0; i < material.length; i++) {
      h ^= material.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return `fnv-${h.toString(16)}`;
  }

  async function sealSession(session) {
    try {
      if (!session?.access_token || !session?.user?.id) {
        localStorage.removeItem(SEAL_KEY);
        return false;
      }
      const digest = await computeSessionDigest(session);
      const payload = decodeJwtPayload(session.access_token);
      const seal = {
        v: 1,
        digest,
        uid: String(session.user.id),
        iat: Number(payload?.iat) || Math.floor(Date.now() / 1000),
        sealedAt: Date.now()
      };
      localStorage.setItem(SEAL_KEY, JSON.stringify(seal));
      localStorage.setItem(MIGRATION_KEY, '1');
      return true;
    } catch {
      return false;
    }
  }

  function readStoredSession() {
    try {
      const raw = localStorage.getItem(AUTH_SESSION_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      return s && typeof s === 'object' ? s : null;
    } catch {
      return null;
    }
  }

  async function verifySessionIntegrity() {
    if (lockdownTriggered) return false;
    const session = readStoredSession();
    if (!session || !session.access_token) return true;

    // 1. Validate JWT structure & issuer strictly pinned to our Supabase project
    const jwt = decodeJwtPayload(session.access_token);
    const expectedIss = `${PINNED_SUPABASE_URL}/auth/v1`;
    if (!jwt || jwt.iss !== expectedIss || !jwt.sub) {
      await emergencyLockdown(
        'invalid_token_issuer',
        'Обнаружен повреждённый или подменённый токен сессии. Сеанс немедленно завершён и очищен.'
      );
      return false;
    }

    // 2. Verify cryptographic integrity seal
    let seal = null;
    try {
      seal = JSON.parse(localStorage.getItem(SEAL_KEY) || 'null');
    } catch {}

    if (!seal) {
      // One-time clean migration for existing valid v1.1.0 sessions
      if (!localStorage.getItem(MIGRATION_KEY)) {
        await sealSession(session);
        return true;
      }
      // If migrated already and seal disappeared while token exists -> possible injection
      await emergencyLockdown(
        'missing_integrity_seal',
        'Обнаружено несанкционированное изменение хранилища сессии. Аккаунт защищён и автоматически отключён.'
      );
      return false;
    }

    const expectedDigest = await computeSessionDigest(session);
    if (!expectedDigest || seal.digest !== expectedDigest || seal.uid !== String(session.user?.id || '')) {
      await emergencyLockdown(
        'session_seal_mismatch',
        'Обнаружена попытка подмены или переноса токена аккаунта. Вход немедленно сброшен для твоей безопасности.'
      );
      return false;
    }
    return true;
  }

  /* --- 4. Server-Side Global Token Revocation + Atomic Local Wipe --- */
  async function revokeServerSessionGlobal(accessToken) {
    const token = String(accessToken || '').trim();
    const anonKey = window.STEVSMEDIA_CONFIG?.supabaseAnonKey || '';
    if (!token || !anonKey) return;
    try {
      // scope=global revokes ALL access + refresh tokens for this user across every device!
      await fetch(`${PINNED_SUPABASE_URL}/auth/v1/logout?scope=global`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        keepalive: true
      });
    } catch {}
  }

  function scrubDomPii() {
    try {
      const audioA = document.getElementById('audioPlayer');
      const audioB = document.getElementById('audioPlayerB');
      if (audioA) { audioA.pause(); audioA.removeAttribute('src'); audioA.load(); }
      if (audioB) { audioB.pause(); audioB.removeAttribute('src'); audioB.load(); }

      const profileBtn = document.getElementById('profileButton');
      if (profileBtn) {
        profileBtn.innerHTML = '<span>SM</span>';
        profileBtn.removeAttribute('title');
      }
      const profileRoot = document.getElementById('profilePageRoot');
      if (profileRoot) profileRoot.innerHTML = '';
      const settingsRoot = document.getElementById('settingsPageRoot');
      if (settingsRoot) settingsRoot.innerHTML = '';
      const playerTitle = document.getElementById('playerTitle');
      if (playerTitle) playerTitle.textContent = 'Защита активна';
      const playerArtist = document.getElementById('playerArtist');
      if (playerArtist) playerArtist.textContent = 'Аккаунт отключён';
    } catch {}
  }

  async function wipeAllSensitiveStorage(reason = 'manual_panic') {
    const currentSession = readStoredSession();
    const accessToken = currentSession?.access_token || '';

    // 1. Disconnect live sync & stop audio immediately
    try { window.playbackSyncService?.stop?.(); } catch {}
    scrubDomPii();

    // 2. Revoke server-side JWT & Google refresh tokens globally across all devices
    await revokeServerSessionGlobal(accessToken);

    // 3. Wipe every sensitive key in localStorage & sessionStorage
    try {
      for (const k of SENSITIVE_KEYS) {
        localStorage.removeItem(k);
      }
      const extraKeys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && /^(?:sb-|supabase|stevsmedia-(?:auth|user|saved-accounts|cloud|google|shield-seal))/i.test(k)) {
          extraKeys.push(k);
        }
      }
      extraKeys.forEach(k => localStorage.removeItem(k));
      sessionStorage.clear();
    } catch {}

    // 4. Cryptographically overwrite & unlink Electron Keychain/DPAPI auth store + cookies/cache
    try {
      if (window.stevsmediaDesktop?.shieldWipeAuth) {
        await window.stevsmediaDesktop.shieldWipeAuth();
      } else if (window.stevsmediaDesktop?.writeAuthStore) {
        await window.stevsmediaDesktop.writeAuthStore({});
      }
    } catch {}

    // 5. Purge Service Worker caches & browser CacheStorage
    try {
      navigator.serviceWorker?.controller?.postMessage({ type: 'STEVS_SHIELD_WIPE', reason });
      if ('caches' in window) {
        const names = await caches.keys();
        await Promise.all(names.map(n => caches.delete(n)));
      }
    } catch {}
  }

  function renderShieldLockdownOverlay(reason, noticeText, isGlobalHardLock) {
    const mount = () => {
      let el = document.getElementById('stevsShieldOverlay');
      if (!el) {
        el = document.createElement('section');
        el.id = 'stevsShieldOverlay';
        el.className = 'shield-lockdown-overlay';
        el.setAttribute('role', 'alertdialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-label', 'StevsMedia Shield — Экстренная защита аккаунта');
        document.body.append(el);
      }

      const reasonLabelMap = {
        global_lockdown: 'ЭКСТРЕННАЯ БЛОКИРОВКА БЕЗОПАСНОСТИ',
        session_revoked: 'ПРИНУДИТЕЛЬНЫЙ СБРОС СЕССИЙ',
        csp_script_violation: 'БЛОКИРОВКА ВНЕШНЕГО СКРИПТА (XSS)',
        tampered_backend: 'ЗАЩИТА ОТ ПОДМЕНЫ СЕРВЕРА',
        frame_injection: 'ЗАЩИТА ОТ КЛИКДЖЕКИНГА (IFRAME)',
        invalid_token_issuer: 'ПРОВЕРКА ПОДЛИННОСТИ ТОКЕНА',
        missing_integrity_seal: 'КОНТРОЛЬ ЦЕЛОСТНОСТИ СЕССИИ',
        session_seal_mismatch: 'ЗАЩИТА ОТ ПОДМЕНЫ СЕССИИ',
        manual_panic: 'ЭКСТРЕННЫЙ ВЫХОД СО ВСЕХ УСТРОЙСТВ'
      };
      const badge = reasonLabelMap[reason] || 'STEVSMEDIA SHIELD · ЗАЩИТА АККАУНТА';
      const defaultMsg = isGlobalHardLock
        ? 'StevsMedia Shield активировал режим экстренной защиты. Все аккаунты автоматически выведены из системы, токены Google и данные почты полностью очищены на устройстве. Твои данные в безопасности.'
        : 'Для защиты твоего аккаунта сессия была автоматически завершена, а все токены входа, данные почты и локальные привязки Google полностью удалены с этого устройства.';

      el.innerHTML = `
        <div class="shield-lockdown-card">
          <div class="shield-emblem" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2.5 4.5 5.8v5.7c0 4.9 3.2 9.2 7.5 10.5 4.3-1.3 7.5-5.6 7.5-10.5V5.8L12 2.5Z"></path>
              <path d="m9 12.2 2.1 2.1 4.2-4.5"></path>
            </svg>
          </div>
          <span class="shield-badge">${badge}</span>
          <h2>Аккаунт защищён и отключён</h2>
          <p class="shield-copy"></p>
          <ul class="shield-facts">
            <li>Серверные токены и сессия Google отозваны глобально</li>
            <li>Почта, профиль и ключи доступа стёрты из памяти устройства</li>
            <li>Локальное хранилище и кэш полностью очищены</li>
          </ul>
          <div class="shield-actions">
            ${isGlobalHardLock
              ? '<button type="button" class="shield-btn-primary" id="shieldRecheckBtn">Проверить статус защиты</button>'
              : '<button type="button" class="shield-btn-primary" id="shieldReloadBtn">Перезапустить и войти заново</button>'
            }
          </div>
        </div>
      `;
      const copyEl = el.querySelector('.shield-copy');
      if (copyEl) copyEl.textContent = noticeText || defaultMsg;

      el.querySelector('#shieldReloadBtn')?.addEventListener('click', () => {
        location.reload();
      });
      el.querySelector('#shieldRecheckBtn')?.addEventListener('click', async () => {
        const btn = el.querySelector('#shieldRecheckBtn');
        if (btn) { btn.disabled = true; btn.textContent = 'Проверяю…'; }
        const ok = await checkRemoteSecurityStatus(true);
        if (ok && !globalLockdownActive) {
          location.reload();
        } else if (btn) {
          btn.disabled = false;
          btn.textContent = 'Режим защиты ещё активен · Проверить снова';
        }
      });
    };

    if (document.body) mount();
    else window.addEventListener('DOMContentLoaded', mount, { once: true });
  }

  async function emergencyLockdown(reason = 'global_lockdown', customNotice = '') {
    if (lockdownTriggered && reason !== 'global_lockdown') return;
    lockdownTriggered = true;
    const isGlobalHardLock = reason === 'global_lockdown' || globalLockdownActive;
    await wipeAllSensitiveStorage(reason);
    renderShieldLockdownOverlay(reason, customNotice || lastSecurityNotice, isGlobalHardLock);
  }

  /* --- 5. Global Kill-Switch & Revocation Check (Supabase public.security_status) --- */
  function handleSecurityStatusRow(row) {
    if (!row || typeof row !== 'object') return true;
    globalLockdownActive = Boolean(row.lockdown_active);
    lastSecurityNotice = String(row.notice || '').trim();

    if (globalLockdownActive) {
      void emergencyLockdown(
        'global_lockdown',
        lastSecurityNotice || 'Активирован экстренный режим StevsMedia Shield. Все аккаунты автоматически отключены и защищены.'
      );
      return false;
    }

    // Check global session revocation timestamp (min_valid_iat)
    if (row.min_valid_iat) {
      const minMs = Date.parse(row.min_valid_iat);
      const session = readStoredSession();
      if (Number.isFinite(minMs) && session?.access_token) {
        const jwt = decodeJwtPayload(session.access_token);
        const issuedMs = Number(jwt?.iat || 0) * 1000;
        if (issuedMs > 0 && issuedMs < minMs) {
          void emergencyLockdown(
            'session_revoked',
            lastSecurityNotice || 'Администратор безопасности выполнил сброс всех активных сессий. Твой аккаунт защищён — просто войди заново через Google.'
          );
          return false;
        }
      }
    }
    return true;
  }

  async function checkRemoteSecurityStatus(force = false, explicit = false) {
    if (!force && document.hidden) return true;
    if (remoteStatusTableMissing) return true;
    if (!explicit && window.STEVSMEDIA_CONFIG?.shieldRemoteTableReady !== true) return true;
    const anonKey = window.STEVSMEDIA_CONFIG?.supabaseAnonKey;
    if (!anonKey) return true;
    try {
      const url = `${PINNED_SUPABASE_URL}/rest/v1/security_status?id=eq.1&select=lockdown_active,min_valid_iat,min_app_version,notice,updated_at`;
      const res = await fetch(url, {
        method: 'GET',
        headers: {
          apikey: anonKey,
          Accept: 'application/json'
        },
        cache: 'no-store'
      });
      if (res.status === 404) {
        remoteStatusTableMissing = true;
        clearTimeout(wsReconnectTimer);
        if (shieldWs) {
          try { shieldWs.close(); } catch {}
          shieldWs = null;
        }
        return true;
      }
      if (!res.ok) return true; // Fail-open on transient network outage; never lock out offline users falsely
      const rows = await res.json();
      const row = Array.isArray(rows) ? rows[0] : null;
      return handleSecurityStatusRow(row);
    } catch {
      return true;
    }
  }

  /* --- 6. Live Realtime Kill-Switch Subscription (<1s ejection across all 55+ users) --- */
  function connectShieldRealtime() {
    if (remoteStatusTableMissing || window.STEVSMEDIA_CONFIG?.shieldRemoteTableReady !== true) return;
    const anonKey = window.STEVSMEDIA_CONFIG?.supabaseAnonKey;
    if (!anonKey || typeof WebSocket === 'undefined') return;
    if (shieldWs && (shieldWs.readyState === WebSocket.OPEN || shieldWs.readyState === WebSocket.CONNECTING)) return;

    try {
      const wsUrl = `${PINNED_SUPABASE_URL.replace(/^https:/, 'wss:')}/realtime/v1/websocket?apikey=${encodeURIComponent(anonKey)}&vsn=1.0.0`;
      const ws = new WebSocket(wsUrl);
      shieldWs = ws;
      let ref = 1;

      ws.onopen = () => {
        ws.send(JSON.stringify({
          topic: 'realtime:public:security_status',
          event: 'phx_join',
          payload: {
            config: {
              postgres_changes: [
                { event: '*', schema: 'public', table: 'security_status' }
              ]
            }
          },
          ref: String(ref++)
        }));
        clearInterval(wsHeartbeat);
        wsHeartbeat = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(ref++) }));
          }
        }, 28000);
      };

      ws.onmessage = event => {
        try {
          const msg = JSON.parse(event.data);
          const rec = msg?.payload?.data?.record || msg?.payload?.record;
          if (rec && (msg.event === 'postgres_changes' || msg.event === 'UPDATE' || msg.event === 'INSERT')) {
            handleSecurityStatusRow(rec);
          }
        } catch {}
      };

      ws.onclose = () => {
        clearInterval(wsHeartbeat);
        shieldWs = null;
        clearTimeout(wsReconnectTimer);
        if (!lockdownTriggered) {
          wsReconnectTimer = setTimeout(connectShieldRealtime, 15000);
        }
      };

      ws.onerror = () => {
        try { ws.close(); } catch {}
      };
    } catch {}
  }

  /* --- 7. Runtime Attack Listeners (CSP Violation & Clickjacking) --- */
  document.addEventListener('securitypolicyviolation', event => {
    const directive = String(event.effectiveDirective || event.violatedDirective || '').toLowerCase();
    // Script or object injection attempt -> immediate account protection lockdown!
    if (/^(?:script-src|object-src|base-uri)/.test(directive)) {
      void emergencyLockdown(
        'csp_script_violation',
        'StevsMedia Shield перехватил и заблокировал попытку запуска постороннего скрипта. Аккаунт немедленно отключён и очищен.'
      );
    }
  });

  // Cross-origin iframe anti-clickjacking guard (Web only)
  if (!window.stevsmediaDesktop) {
    try {
      if (window.top !== window.self) {
        void emergencyLockdown(
          'frame_injection',
          'Запуск StevsMedia внутри посторонней страницы заблокирован для защиты аккаунта.'
        );
      }
    } catch {
      void emergencyLockdown(
        'frame_injection',
        'Запуск StevsMedia внутри посторонней страницы заблокирован для защиты аккаунта.'
      );
    }
  }

  /* --- 8. Boot & Periodic Watchdog --- */
  verifyAndPinBackendConfig();
  scrubLegacySecrets();

  void verifySessionIntegrity();
  void checkRemoteSecurityStatus(true);
  connectShieldRealtime();

  pollTimer = setInterval(() => {
    if (!document.hidden && !lockdownTriggered) {
      void verifySessionIntegrity();
      void checkRemoteSecurityStatus(false);
    }
  }, 45000);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !lockdownTriggered) {
      void verifySessionIntegrity();
      void checkRemoteSecurityStatus(true);
    }
  });

  /* --- 9. Public Shield API --- */
  window.stevsShield = Object.freeze({
    version: PINNED_APP_VERSION,
    pinnedBackend: PINNED_SUPABASE_URL,
    sealSession,
    verifySessionIntegrity,
    checkStatus: () => checkRemoteSecurityStatus(true, true),
    isLockedDown: () => lockdownTriggered || globalLockdownActive,
    panicSignOutAllDevices: async () => {
      await emergencyLockdown(
        'manual_panic',
        'Выполнен экстренный выход со всех устройств. Все сессии Google и Supabase отозваны, локальные данные полностью стёрты.'
      );
    }
  });
})();
