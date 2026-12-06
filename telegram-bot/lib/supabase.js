import { config } from './env.js';

function supabaseHeaders(accessToken = null, extra = {}) {
  const h = {
    apikey: config.supabaseAnonKey,
    'Content-Type': 'application/json',
    ...extra,
  };
  if (accessToken) h.Authorization = `Bearer ${accessToken}`;
  return h;
}

export async function sendEmailOtp(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    return { ok: false, error: 'Некорректный адрес электронной почты.' };
  }
  const res = await fetch(`${config.supabaseUrl}/auth/v1/otp`, {
    method: 'POST',
    headers: supabaseHeaders(),
    body: JSON.stringify({ email: clean, create_user: true }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, error: data.msg || data.error_description || data.message || `HTTP ${res.status}` };
  }
  return { ok: true, email: clean };
}

export async function signInWithPassword(email, password) {
  const clean = String(email || '').trim().toLowerCase();
  const pass = String(password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    return { ok: false, error: 'Некорректный адрес электронной почты.' };
  }
  if (pass.length < 6) {
    return { ok: false, error: 'Пароль должен содержать минимум 6 символов.' };
  }
  const res = await fetch(`${config.supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: supabaseHeaders(),
    body: JSON.stringify({ email: clean, password: pass }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token || !data.user?.id) {
    const rawMsg = String(data.error_description || data.msg || data.message || '');
    if (/invalid login credentials/i.test(rawMsg)) {
      return { ok: false, error: 'Неверный e-mail или пароль. Если ты входил через Google, используй вход по коду Gmail.' };
    }
    if (/email not confirmed/i.test(rawMsg)) {
      return { ok: false, error: 'Почта ещё не подтверждена. Проверь входящие или войди по коду Gmail.' };
    }
    return { ok: false, error: rawMsg || `HTTP ${res.status}` };
  }
  return {
    ok: true,
    session: {
      email: data.user.email || clean,
      userId: data.user.id,
      accessToken: data.access_token,
      refreshToken: data.refresh_token || '',
      expiresAt: Number(data.expires_at) || Math.floor(Date.now() / 1000) + 3500,
    },
  };
}

export async function signUpWithPassword(email, password, displayName = '') {
  const clean = String(email || '').trim().toLowerCase();
  const pass = String(password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    return { ok: false, error: 'Некорректный адрес электронной почты.' };
  }
  if (pass.length < 6) {
    return { ok: false, error: 'Пароль должен содержать минимум 6 символов.' };
  }
  const res = await fetch(`${config.supabaseUrl}/auth/v1/signup`, {
    method: 'POST',
    headers: supabaseHeaders(),
    body: JSON.stringify({
      email: clean,
      password: pass,
      data: { full_name: String(displayName || clean.split('@')[0]).slice(0, 48) },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, error: data.msg || data.error_description || data.message || `HTTP ${res.status}` };
  }
  if (data.access_token && data.user?.id) {
    return {
      ok: true,
      needsConfirm: false,
      session: {
        email: data.user.email || clean,
        userId: data.user.id,
        accessToken: data.access_token,
        refreshToken: data.refresh_token || '',
        expiresAt: Number(data.expires_at) || Math.floor(Date.now() / 1000) + 3500,
      },
    };
  }
  return { ok: true, needsConfirm: true, email: clean };
}

export async function verifyEmailOtp(email, code) {
  const clean = String(email || '').trim().toLowerCase();
  const token = String(code || '').replace(/\s+/g, '');
  if (!/^\d{6,8}$/.test(token)) {
    return { ok: false, error: 'Введи 6-значный код из письма.' };
  }
  for (const type of ['email', 'magiclink', 'signup']) {
    const res = await fetch(`${config.supabaseUrl}/auth/v1/verify`, {
      method: 'POST',
      headers: supabaseHeaders(),
      body: JSON.stringify({ email: clean, token, type }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.access_token && data.user?.id) {
      return {
        ok: true,
        session: {
          email: data.user.email || clean,
          userId: data.user.id,
          accessToken: data.access_token,
          refreshToken: data.refresh_token || '',
          expiresAt: Number(data.expires_at) || Math.floor(Date.now() / 1000) + 3500,
        },
      };
    }
  }
  return { ok: false, error: 'Код неверный или устарел. Запроси новый через /login.' };
}

export async function refreshCloudSession(cloud) {
  if (!cloud?.refreshToken) return null;
  const res = await fetch(`${config.supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: supabaseHeaders(),
    body: JSON.stringify({ refresh_token: cloud.refreshToken }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token || !data.user?.id) return null;
  return {
    email: data.user.email || cloud.email,
    userId: data.user.id,
    accessToken: data.access_token,
    refreshToken: data.refresh_token || cloud.refreshToken,
    expiresAt: Number(data.expires_at) || Math.floor(Date.now() / 1000) + 3500,
  };
}

async function ensureFreshCloud(cloud) {
  if (!cloud?.accessToken || !cloud?.userId) return null;
  if (Number(cloud.expiresAt || 0) < Math.floor(Date.now() / 1000) + 90) {
    const refreshed = await refreshCloudSession(cloud);
    return refreshed || cloud;
  }
  return cloud;
}

const CLOUD_SYNC_META_ID = '__stevsmedia_sync_meta_v1__';

export async function fetchCloudLibrary(cloud) {
  const session = await ensureFreshCloud(cloud);
  if (!session) return { ok: false, error: 'Не выполнен вход в StevsMedia.' };
  const url = `${config.supabaseUrl}/rest/v1/user_library?select=favorites,playlists&user_id=eq.${encodeURIComponent(session.userId)}`;
  const res = await fetch(url, { headers: supabaseHeaders(session.accessToken) });
  if (!res.ok) return { ok: false, session, error: `Supabase HTTP ${res.status}` };
  const rows = await res.json().catch(() => []);
  const row = Array.isArray(rows) ? rows[0] : null;
  const rawPl = Array.isArray(row?.playlists) ? row.playlists : [];
  const syncMeta = rawPl.find((p) => p && (p.id === CLOUD_SYNC_META_ID || p.kind === '__sync_meta__')) || null;
  const playlists = rawPl.filter((p) => p && p.id !== CLOUD_SYNC_META_ID && p.kind !== '__sync_meta__');
  return {
    ok: true,
    session,
    favorites: Array.isArray(row?.favorites) ? row.favorites : [],
    playlists,
    followedArtists: Array.isArray(syncMeta?.followedArtists) ? syncMeta.followedArtists : [],
    syncMeta,
  };
}

export async function pushCloudLibrary(cloud, favorites, playlists, extraMeta = null) {
  const session = await ensureFreshCloud(cloud);
  if (!session) return { ok: false, error: 'Не выполнен вход в StevsMedia.' };
  const cleanPl = (Array.isArray(playlists) ? playlists : []).filter(
    (p) => p && p.id !== CLOUD_SYNC_META_ID && p.kind !== '__sync_meta__'
  );
  let payloadPl = cleanPl;
  if (extraMeta && typeof extraMeta === 'object') {
    payloadPl = [
      ...cleanPl,
      {
        id: CLOUD_SYNC_META_ID,
        kind: '__sync_meta__',
        name: '__sync_meta__',
        trackIds: [],
        v: 2,
        ...extraMeta,
        updatedAt: Date.now(),
      },
    ];
  }
  const res = await fetch(`${config.supabaseUrl}/rest/v1/user_library?on_conflict=user_id`, {
    method: 'POST',
    headers: supabaseHeaders(session.accessToken, {
      Prefer: 'resolution=merge-duplicates,return=minimal',
    }),
    body: JSON.stringify({
      user_id: session.userId,
      favorites: Array.isArray(favorites) ? favorites : [],
      playlists: payloadPl,
      updated_at: new Date().toISOString(),
    }),
  });
  return { ok: res.ok, session, status: res.status };
}
