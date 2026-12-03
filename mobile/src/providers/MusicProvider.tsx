import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as WebBrowser from 'expo-web-browser';
import {
  allCatalogWithVersions,
  baseArtistMonthlyListeners,
  baseTrackPlayCount,
  MusicTrack,
  tracks,
} from '../data/tracks';
import {
  cloudConfigured,
  fetchSupabaseAuthSettings,
  getMobileRedirectUrl,
  localStore,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  supabase,
  wipeSecureAuthStorage,
} from '../lib/supabase';
import { theme } from '../theme';

export type Playlist = {
  id: string;
  name: string;
  trackIds: string[];
  trackAddedAt?: Record<string, string>;
};

export type ConnectDevice = {
  id: string;
  label: string;
  kind: 'mobile' | 'mac' | 'windows' | 'web';
  subtitle: string;
  isLocal?: boolean;
  isActive?: boolean;
  isPlaying?: boolean;
};

export type AuthGateContext = {
  track?: MusicTrack | null;
  artistName?: string;
  action?: 'play' | 'favorite' | 'follow' | 'playlist' | 'connect';
};

export type LocalUserProfile = {
  id: string;
  username: string;
  email: string;
  avatar?: string;
  provider?: 'email' | 'google';
  totpEnabled: boolean;
  totpSecret: string | null;
};

export type SearchHistoryItem = {
  key: string;
  type: 'artist' | 'track' | 'album' | 'playlist';
  id: string;
  title: string;
  subtitle: string;
  explicit?: boolean;
};

type RemotePlaybackRow = {
  user_id: string;
  active_device_id: string;
  active_device_label: string;
  active_device_kind: string;
  track_id: string;
  track_title: string;
  track_artist: string;
  track_cover: string;
  track_album: string;
  duration_sec: number;
  position_sec: number;
  position_updated_at: string;
  is_playing: boolean;
  volume: number;
  shuffle_mode: number;
  repeat_mode: number;
  queue_ids: string[];
  command_id: string | null;
  command_type: string | null;
  command_payload: Record<string, unknown> | null;
  command_by_device: string | null;
  updated_at: string;
};

type UserDeviceRow = {
  device_id: string;
  user_id: string;
  label: string;
  kind: string;
  last_seen_at: string;
};

type PersistedState = {
  favorites: string[];
  playlists: Playlist[];
  savedReleaseKeys: string[];
  followedArtists: string[];
  hiddenTracks: Record<string, string[]>;
  recentIds: string[];
  localTracks: MusicTrack[];
  artistListenerDeltas: Record<string, number>;
  trackPlayDeltas: Record<string, number>;
  crossfadeEnabled: boolean;
  crossfadeSeconds: number;
  shuffleMode: 0 | 1 | 2;
  repeatMode: 0 | 1 | 2;
  accentColor?: string;
  privateSession?: boolean;
  searchHistory?: SearchHistoryItem[];
  updatesReadVersion?: string;
  localProfile?: LocalUserProfile | null;
};

type MusicContextValue = {
  current: MusicTrack | null;
  playing: boolean;
  progress: number;
  duration: number;
  volume: number;
  queue: MusicTrack[];
  queueIndex: number;
  recentTracks: MusicTrack[];
  favorites: string[];
  playlists: Playlist[];
  savedReleaseKeys: string[];
  followedArtists: string[];
  shuffleMode: 0 | 1 | 2;
  repeatMode: 0 | 1 | 2;
  crossfadeEnabled: boolean;
  crossfadeSeconds: number;
  accentColor: string;
  setAccentColor: (hex: string) => void;
  privateSession: boolean;
  setPrivateSession: (enabled: boolean) => void;
  searchHistory: SearchHistoryItem[];
  addSearchHistory: (item: SearchHistoryItem) => void;
  removeSearchHistory: (key: string) => void;
  clearSearchHistory: () => void;
  updatesUnread: boolean;
  markUpdatesRead: () => void;
  connectDevices: ConnectDevice[];
  activeDeviceId: string;
  localDeviceId: string;
  isRemoteControlling: boolean;
  activeDeviceLabel: string;
  isAuthenticated: boolean;
  authGateContext: AuthGateContext | null;
  setAuthGateContext: (ctx: AuthGateContext | null) => void;
  requireAuth: (ctx?: AuthGateContext) => boolean;
  localProfile: LocalUserProfile | null;
  cloudReady: boolean;
  allTracks: MusicTrack[];
  allSearchableTracks: MusicTrack[];
  totalListeningPlays: number;
  playerSheetOpen: boolean;
  queueSheetOpen: boolean;
  connectSheetOpen: boolean;
  profileDrawerOpen: boolean;
  createSheetOpen: boolean;
  updatesModalOpen: boolean;
  statsModalOpen: boolean;
  recentModalOpen: boolean;
  friendsModalOpen: boolean;
  setPlayerSheetOpen: (open: boolean) => void;
  setQueueSheetOpen: (open: boolean) => void;
  setConnectSheetOpen: (open: boolean) => void;
  setProfileDrawerOpen: (open: boolean) => void;
  setCreateSheetOpen: (open: boolean) => void;
  setUpdatesModalOpen: (open: boolean) => void;
  setStatsModalOpen: (open: boolean) => void;
  setRecentModalOpen: (open: boolean) => void;
  setFriendsModalOpen: (open: boolean) => void;
  play: (
    track: MusicTrack,
    sourceQueue?: MusicTrack[],
    options?: { startAt?: number; autoplay?: boolean; _fromConnect?: boolean }
  ) => void;
  toggle: () => void;
  stop: () => void;
  seekTo: (seconds: number) => void;
  setVolumeLevel: (val: number) => void;
  next: (direction?: number) => void;
  cycleShuffle: () => string;
  cycleRepeat: () => string;
  setCrossfade: (enabled: boolean, seconds?: number) => void;
  toggleFavorite: (id: string) => void;
  toggleSavedRelease: (releaseKey: string) => boolean;
  toggleFollowArtist: (artistName: string) => boolean;
  isTrackHidden: (playlistId: string, trackId: string) => boolean;
  toggleHideTrack: (playlistId: string, trackId: string) => void;
  createPlaylist: (name: string, firstTrackId?: string) => void;
  addToPlaylist: (playlistId: string, trackId: string) => void;
  removeFromPlaylist: (playlistId: string, trackId: string) => void;
  addToQueue: (track: MusicTrack) => void;
  removeFromQueue: (index: number) => void;
  moveQueueItem: (fromIndex: number, toIndex: number) => void;
  clearUpNext: () => void;
  switchConnectDevice: (deviceId: string, options?: { forcePlay?: boolean }) => void;
  refreshConnectNow: () => void;
  getArtistListeners: (artistName: string) => number;
  getTrackPlays: (trackId: string) => number;
  saveLocalProfile: (profile: LocalUserProfile | null) => void;
  signOutAccount: () => Promise<void>;
  panicSignOutAllDevices: () => Promise<void>;
  shieldLockedDown: boolean;
  shieldHardLock: boolean;
  shieldNotice: string;
  recheckShieldStatus: () => Promise<boolean>;
  dismissShieldLockdown: () => void;
  sendEmailOtp: (email: string) => Promise<{ ok: boolean; error?: string }>;
  verifyEmailOtp: (email: string, code: string) => Promise<{ ok: boolean; error?: string }>;
  signInWithGoogle: () => Promise<{ ok: boolean; needsProviderSetup?: boolean; error?: string }>;
  importAudio: () => Promise<void>;
  toastText: string;
  showToast: (msg: string) => void;
};

const STORAGE_KEY = 'stevsmedia-mobile-v2';
const DEVICE_ID_STORAGE_KEY = 'stevsmedia-mobile-device-id-v2';
const CURRENT_VERSION_TAG = '1.5.0';

// Only remove obsolete legacy tracks — keep all BONES & user tracks intact!
const isRemovedBuiltinId = (id: string) => /^(?:import-|emin-nilsen-bastilla)/.test(id);

function genId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function detectMobileLabel(): string {
  if (Platform.OS === 'ios') return 'iPhone · StevsMedia';
  if (Platform.OS === 'android') return 'Android · StevsMedia';
  if (typeof navigator !== 'undefined') {
    const ua = navigator.userAgent || '';
    const browser = /CriOS|Chrome/i.test(ua) ? 'Chrome' : /Safari/i.test(ua) ? 'Safari' : 'Браузер';
    if (/iPhone|iPad|iPod/i.test(ua)) return `iPhone · ${browser}`;
    if (/Android/i.test(ua)) return `Android · ${browser}`;
  }
  return 'Телефон · StevsMedia';
}

function normalizeDeviceKind(kind?: string): 'mobile' | 'mac' | 'windows' | 'web' {
  if (kind === 'mac' || kind === 'windows' || kind === 'mobile' || kind === 'web') return kind;
  return 'web';
}

function interpolatedPosition(row: RemotePlaybackRow | null): number {
  if (!row) return 0;
  const base = Number(row.position_sec) || 0;
  const dur = Number(row.duration_sec) || 0;
  if (!row.is_playing) return base;
  const updatedMs = Date.parse(row.position_updated_at || row.updated_at || '');
  const elapsed = Number.isFinite(updatedMs) ? Math.max(0, (Date.now() - updatedMs) / 1000) : 0;
  return dur > 0 ? Math.min(dur, base + elapsed) : base + elapsed;
}

const MusicContext = createContext<MusicContextValue | null>(null);

export function MusicProvider({ children }: PropsWithChildren) {
  const player = useAudioPlayer(null, { updateInterval: 350 });
  const status = useAudioPlayerStatus(player);

  const [currentId, setCurrentId] = useState<string | null>(null);
  const [queue, setQueue] = useState<MusicTrack[]>(tracks);
  const [queueIndex, setQueueIndex] = useState(0);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [savedReleaseKeys, setSavedReleaseKeys] = useState<string[]>([]);
  const [followedArtists, setFollowedArtists] = useState<string[]>(['BONES']);
  const [hiddenTracks, setHiddenTracks] = useState<Record<string, string[]>>({});
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [localTracks, setLocalTracks] = useState<MusicTrack[]>([]);
  const [artistListenerDeltas, setArtistListenerDeltas] = useState<Record<string, number>>({});
  const [trackPlayDeltas, setTrackPlayDeltas] = useState<Record<string, number>>({});
  const [crossfadeEnabled, setCrossfadeEnabled] = useState(true);
  const [crossfadeSeconds, setCrossfadeSeconds] = useState(5);
  const [shuffleMode, setShuffleMode] = useState<0 | 1 | 2>(0);
  const [repeatMode, setRepeatMode] = useState<0 | 1 | 2>(0);
  const [volume, setVolume] = useState(0.85);
  const [accentColor, setAccentColorState] = useState(theme.accentDefault);
  const [privateSession, setPrivateSessionState] = useState(false);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);
  const [updatesReadVersion, setUpdatesReadVersion] = useState('');
  const [localProfile, setLocalProfile] = useState<LocalUserProfile | null>(null);

  const [playerSheetOpen, setPlayerSheetOpen] = useState(false);
  const [queueSheetOpen, setQueueSheetOpen] = useState(false);
  const [connectSheetOpen, setConnectSheetOpenRaw] = useState(false);
  const [profileDrawerOpen, setProfileDrawerOpen] = useState(false);
  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [updatesModalOpen, setUpdatesModalOpen] = useState(false);
  const [statsModalOpen, setStatsModalOpen] = useState(false);
  const [recentModalOpen, setRecentModalOpen] = useState(false);
  const [friendsModalOpen, setFriendsModalOpen] = useState(false);
  const [authGateContext, setAuthGateContext] = useState<AuthGateContext | null>(null);
  const [shieldLockedDown, setShieldLockedDown] = useState(false);
  const [shieldHardLock, setShieldHardLock] = useState(false);
  const [shieldNotice, setShieldNotice] = useState('');

  const [toastText, setToastText] = useState('');
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Persistent mobile device identity for real StevsMedia Connect
  const [localDeviceId, setLocalDeviceId] = useState<string>(() => genId('mob'));
  const localDeviceLabel = useMemo(() => detectMobileLabel(), []);
  const [onlineDeviceRows, setOnlineDeviceRows] = useState<UserDeviceRow[]>([]);
  const [remoteState, setRemoteState] = useState<RemotePlaybackRow | null>(null);
  const [activeDeviceId, setActiveDeviceId] = useState<string>('');
  const [remotePosSec, setRemotePosSec] = useState<number>(0);

  const [localLoaded, setLocalLoaded] = useState(false);
  const [cloudReadyUserId, setCloudReadyUserId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const cloudReady = Boolean(userId && cloudReadyUserId === userId);
  const autoAdvancedRef = useRef<string>('');

  // Connect refs to prevent stale closures & race flickers
  const localDeviceIdRef = useRef(localDeviceId);
  localDeviceIdRef.current = localDeviceId;
  const userIdRef = useRef(userId);
  userIdRef.current = userId;
  const activeDeviceIdRef = useRef(activeDeviceId);
  activeDeviceIdRef.current = activeDeviceId || localDeviceId;
  const remoteStateRef = useRef<RemotePlaybackRow | null>(remoteState);
  remoteStateRef.current = remoteState;
  const lastHandledCommandIdRef = useRef('');
  const lastSentCommandIdRef = useRef('');
  const lastRemoteCmdAtRef = useRef(0);
  const lastLocalClaimAtRef = useRef(0);
  const lastPushAtRef = useRef(0);

  const isAuthenticated = Boolean(
    userId || (localProfile && localProfile.email && localProfile.email !== 'stevsone@stevsmedia.app')
  );
  const isAuthenticatedRef = useRef(isAuthenticated);
  isAuthenticatedRef.current = isAuthenticated;

  const allTracks = useMemo(() => [...tracks, ...localTracks], [localTracks]);
  const allSearchableTracks = useMemo(() => [...allCatalogWithVersions, ...localTracks], [localTracks]);
  const trackMap = useMemo(() => new Map(allSearchableTracks.map((t) => [t.id, t])), [allSearchableTracks]);

  const effectiveActiveDeviceId = activeDeviceId || localDeviceId;
  const isRemoteControlling = useMemo(() => {
    if (!userId || !remoteState?.active_device_id) return false;
    if (remoteState.active_device_id === localDeviceId) return false;
    const online = onlineDeviceRows.some((d) => d.device_id === remoteState.active_device_id);
    return Boolean(online || remoteState.is_playing);
  }, [userId, remoteState, localDeviceId, onlineDeviceRows]);

  const isRemoteControllingRef = useRef(isRemoteControlling);
  isRemoteControllingRef.current = isRemoteControlling;

  // Synthesize display track when another device plays a custom/local track not in Mobile catalog
  const current = useMemo<MusicTrack | null>(() => {
    if (currentId) {
      const found = trackMap.get(currentId);
      if (found) return found;
    }
    if (isRemoteControlling && remoteState?.track_id) {
      const found = trackMap.get(remoteState.track_id);
      if (found) return found;
      return {
        id: remoteState.track_id,
        title: remoteState.track_title || 'Трек StevsMedia',
        artist: remoteState.track_artist || 'StevsMedia',
        album: remoteState.track_album || 'StevsMedia',
        releaseTitle: remoteState.track_album || 'StevsMedia',
        releaseKey: remoteState.track_id,
        versionLabel: 'Original',
        playbackRate: 1,
        source: '',
        durationSec: Number(remoteState.duration_sec) || 180,
        duration: '',
        rights: 'Статус прав не указан',
        style: 'StevsMedia Connect',
        color: '#22252e',
      };
    }
    return null;
  }, [currentId, trackMap, isRemoteControlling, remoteState]);

  const currentRef = useRef<MusicTrack | null>(current);
  currentRef.current = current;
  const queueRef = useRef(queue);
  queueRef.current = queue;
  const queueIndexRef = useRef(queueIndex);
  queueIndexRef.current = queueIndex;
  const volumeRef = useRef(volume);
  volumeRef.current = volume;
  const shuffleModeRef = useRef(shuffleMode);
  shuffleModeRef.current = shuffleMode;
  const repeatModeRef = useRef(repeatMode);
  repeatModeRef.current = repeatMode;
  const statusRef = useRef(status);
  statusRef.current = status;

  const recentTracks = useMemo(
    () => recentIds.map((id) => trackMap.get(id)).filter((t): t is MusicTrack => Boolean(t)),
    [recentIds, trackMap]
  );

  const totalListeningPlays = useMemo(
    () => Object.values(trackPlayDeltas).reduce((sum, v) => sum + v, 0),
    [trackPlayDeltas]
  );

  const updatesUnread = updatesReadVersion !== CURRENT_VERSION_TAG;

  const activeDeviceLabel = useMemo(() => {
    if (isRemoteControlling) {
      return remoteState?.active_device_label || 'Другое устройство';
    }
    return localDeviceLabel;
  }, [isRemoteControlling, remoteState?.active_device_label, localDeviceLabel]);

  const connectDevices: ConnectDevice[] = useMemo(() => {
    const localActive = !isRemoteControlling;
    const localRow: ConnectDevice = {
      id: localDeviceId,
      label: localDeviceLabel,
      kind: 'mobile',
      isLocal: true,
      isActive: localActive,
      isPlaying: localActive && Boolean(status.playing),
      subtitle: localActive
        ? status.playing
          ? 'Сейчас играет на этом устройстве'
          : 'Текущее устройство · StevsMedia'
        : 'Нажми, чтобы переключить звук сюда',
    };

    const others: ConnectDevice[] = onlineDeviceRows
      .filter((d) => d.device_id !== localDeviceId)
      .map((d) => {
        const active = remoteState?.active_device_id === d.device_id;
        const playingHere = active && Boolean(remoteState?.is_playing);
        return {
          id: d.device_id,
          label: d.label || 'Устройство StevsMedia',
          kind: normalizeDeviceKind(d.kind),
          isLocal: false,
          isActive: active,
          isPlaying: playingHere,
          subtitle: active
            ? playingHere
              ? `Играет: ${remoteState?.track_title || 'трек'}`
              : 'Активно · на паузе'
            : 'В сети · готово к переключению',
        };
      });

    return [localRow, ...others];
  }, [isRemoteControlling, localDeviceId, localDeviceLabel, status.playing, onlineDeviceRows, remoteState]);

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastText(''), 2300);
  }, []);

  const requireAuth = useCallback((ctx?: AuthGateContext): boolean => {
    if (isAuthenticatedRef.current) return true;
    try {
      player.pause();
    } catch {}
    setAuthGateContext(ctx ?? { action: 'play' });
    return false;
  }, [player]);

  // Close auth gate automatically once user signs in; pause audio if signed out
  useEffect(() => {
    if (isAuthenticated) {
      setAuthGateContext(null);
    } else {
      try {
        player.pause();
      } catch {}
    }
  }, [isAuthenticated, player]);

  // Guard Connect sheet opener when logged out
  const setConnectSheetOpen = useCallback(
    (open: boolean) => {
      if (open && !requireAuth({ action: 'connect' })) return;
      setConnectSheetOpenRaw(open);
    },
    [requireAuth]
  );

  // Hydrate persistent device ID + local library state + Supabase auth session
  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {});

    void localStore.getItem(DEVICE_ID_STORAGE_KEY).then((storedId) => {
      if (storedId && storedId.length > 4) {
        setLocalDeviceId(storedId);
        setActiveDeviceId((prev) => prev || storedId);
      } else {
        const freshId = genId('mob');
        setLocalDeviceId(freshId);
        setActiveDeviceId((prev) => prev || freshId);
        void localStore.setItem(DEVICE_ID_STORAGE_KEY, freshId);
      }
    });

    void localStore
      .getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const saved = JSON.parse(raw) as Partial<PersistedState>;
          setFavorites(Array.isArray(saved.favorites) ? saved.favorites.filter((id) => !isRemovedBuiltinId(id)) : []);
          const existing = Array.isArray(saved.playlists) ? saved.playlists : [];
          setPlaylists(
            existing
              .filter((p) => p && p.id !== 'playlist-montagem-curated')
              .map((p) => ({
                ...p,
                trackIds: (Array.isArray(p.trackIds) ? p.trackIds : []).filter((id) => !isRemovedBuiltinId(id)),
              }))
          );
          setSavedReleaseKeys(Array.isArray(saved.savedReleaseKeys) ? saved.savedReleaseKeys : []);
          setFollowedArtists(
            Array.isArray(saved.followedArtists) && saved.followedArtists.length ? saved.followedArtists : ['BONES']
          );
          setHiddenTracks(saved.hiddenTracks && typeof saved.hiddenTracks === 'object' ? saved.hiddenTracks : {});
          setRecentIds(Array.isArray(saved.recentIds) ? saved.recentIds.filter((id) => !isRemovedBuiltinId(id)) : []);
          setLocalTracks(Array.isArray(saved.localTracks) ? saved.localTracks : []);
          setArtistListenerDeltas(saved.artistListenerDeltas ?? {});
          setTrackPlayDeltas(saved.trackPlayDeltas ?? {});
          if (typeof saved.crossfadeEnabled === 'boolean') setCrossfadeEnabled(saved.crossfadeEnabled);
          if (typeof saved.crossfadeSeconds === 'number') setCrossfadeSeconds(Math.max(1, Math.min(12, saved.crossfadeSeconds)));
          if (saved.shuffleMode === 0 || saved.shuffleMode === 1 || saved.shuffleMode === 2) setShuffleMode(saved.shuffleMode);
          if (saved.repeatMode === 0 || saved.repeatMode === 1 || saved.repeatMode === 2) setRepeatMode(saved.repeatMode);
          if (typeof saved.accentColor === 'string' && /^#[0-9a-f]{6}$/i.test(saved.accentColor)) {
            setAccentColorState(saved.accentColor);
          }
          if (typeof saved.privateSession === 'boolean') setPrivateSessionState(saved.privateSession);
          if (Array.isArray(saved.searchHistory)) setSearchHistory(saved.searchHistory.slice(0, 14));
          if (typeof saved.updatesReadVersion === 'string') setUpdatesReadVersion(saved.updatesReadVersion);
          if (saved.localProfile !== undefined) {
            if (saved.localProfile?.email === 'stevsone@stevsmedia.app') {
              setLocalProfile(null);
            } else {
              setLocalProfile(saved.localProfile);
            }
          }
        }
      })
      .catch(() => {})
      .finally(() => setLocalLoaded(true));

    if (supabase) {
      const syncFromSession = (
        session: {
          user?: { id: string; email?: string; app_metadata?: Record<string, unknown>; user_metadata?: Record<string, unknown> };
        } | null
      ) => {
        const u = session?.user;
        setUserId(u?.id ?? null);
        if (u?.email) {
          const meta = u.user_metadata || {};
          const rawName = String(meta.full_name || meta.name || meta.username || '').trim();
          const rawAvatar = String(meta.avatar_url || meta.picture || '').trim();
          const avatarUrl = /^https:\/\//i.test(rawAvatar) ? rawAvatar : undefined;
          const provider = u.app_metadata?.provider === 'google' ? 'google' : 'email';
          setLocalProfile((prev) => {
            const sameUser = prev && prev.email === u.email ? prev : null;
            return {
              id: u.id,
              username: sameUser?.username || rawName || u.email!.split('@')[0],
              email: u.email!,
              avatar: avatarUrl || sameUser?.avatar,
              provider,
              totpEnabled: sameUser ? sameUser.totpEnabled : false,
              totpSecret: sameUser ? sameUser.totpSecret : null,
            };
          });
        }
      };
      void supabase.auth.getSession().then(({ data }) => syncFromSession(data.session));
      const { data } = supabase.auth.onAuthStateChange((_event, session) => syncFromSession(session));
      return () => data.subscription.unsubscribe();
    }
  }, []);

  useEffect(() => {
    if (!localLoaded) return;
    const payload: PersistedState = {
      favorites,
      playlists,
      savedReleaseKeys,
      followedArtists,
      hiddenTracks,
      recentIds,
      localTracks,
      artistListenerDeltas,
      trackPlayDeltas,
      crossfadeEnabled,
      crossfadeSeconds,
      shuffleMode,
      repeatMode,
      accentColor,
      privateSession,
      searchHistory,
      updatesReadVersion,
      localProfile,
    };
    void localStore.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [
    favorites,
    playlists,
    savedReleaseKeys,
    followedArtists,
    hiddenTracks,
    recentIds,
    localTracks,
    artistListenerDeltas,
    trackPlayDeltas,
    crossfadeEnabled,
    crossfadeSeconds,
    shuffleMode,
    repeatMode,
    accentColor,
    privateSession,
    searchHistory,
    updatesReadVersion,
    localProfile,
    localLoaded,
  ]);

  // Sync user library with Supabase
  useEffect(() => {
    if (!userId || !supabase || !cloudConfigured || !localLoaded) return;
    let alive = true;
    void (async () => {
      const { data, error } = await supabase!.from('user_library').select('favorites, playlists').eq('user_id', userId).maybeSingle();
      if (!alive) return;
      if (error) {
        setCloudReadyUserId(userId);
        return;
      }
      if (data) {
        setFavorites((cur) => [...new Set([...cur, ...(data.favorites ?? [])])]);
        setPlaylists((cur) => {
          const merged = new Map<string, Playlist>();
          for (const pl of [...cur, ...(data.playlists ?? [])]) {
            const prev = merged.get(pl.id);
            merged.set(pl.id, prev ? { ...pl, trackIds: [...new Set([...prev.trackIds, ...pl.trackIds])] } : pl);
          }
          return [...merged.values()];
        });
      }
      setCloudReadyUserId(userId);
    })();
    return () => {
      alive = false;
    };
  }, [userId, localLoaded]);

  useEffect(() => {
    if (!userId || !supabase || !cloudReady) return;
    void supabase
      .from('user_library')
      .upsert({ user_id: userId, favorites, playlists, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  }, [favorites, playlists, userId, cloudReady]);

  // =========================================================================
  // REAL CROSS-DEVICE STEVSMEDIA CONNECT (Supabase Realtime + REST fallback)
  // =========================================================================
  const claimLocalPlayback = useCallback(() => {
    const devId = localDeviceIdRef.current;
    lastLocalClaimAtRef.current = Date.now();
    setActiveDeviceId(devId);
    setRemoteState((prev) =>
      prev
        ? {
            ...prev,
            active_device_id: devId,
            active_device_label: localDeviceLabel,
            active_device_kind: 'mobile',
          }
        : prev
    );
  }, [localDeviceLabel]);

  const pushLocalPlayback = useCallback(
    async (
      force = false,
      overrides?: { track?: MusicTrack | null; isPlaying?: boolean; positionSec?: number; queueIds?: string[] }
    ) => {
      const uid = userIdRef.current;
      if (!uid || !supabase || !cloudConfigured) return;
      if (isRemoteControllingRef.current && !force) return;

      const now = Date.now();
      if (!force && now - lastPushAtRef.current < 2800) return;
      lastPushAtRef.current = now;

      const tr = overrides?.track ?? currentRef.current;
      if (!tr) return;

      const devId = localDeviceIdRef.current;
      const rate = tr.playbackRate || 1;
      const dur = (statusRef.current.duration ?? 0) > 0 ? (statusRef.current.duration ?? 0) / rate : tr.durationSec || 0;
      const pos =
        typeof overrides?.positionSec === 'number'
          ? overrides.positionSec
          : (statusRef.current.currentTime ?? 0) / rate;
      const isPlayingNow =
        typeof overrides?.isPlaying === 'boolean' ? overrides.isPlaying : Boolean(statusRef.current.playing);
      const qIds = overrides?.queueIds ?? queueRef.current.slice(0, 40).map((t) => t.id);

      const iso = new Date().toISOString();
      const row: RemotePlaybackRow = {
        user_id: uid,
        active_device_id: devId,
        active_device_label: localDeviceLabel,
        active_device_kind: 'mobile',
        track_id: tr.id,
        track_title: tr.title,
        track_artist: tr.artist,
        track_cover: '',
        track_album: tr.releaseTitle || tr.album || '',
        duration_sec: Number(dur) || 0,
        position_sec: Math.max(0, Number(pos) || 0),
        position_updated_at: iso,
        is_playing: isPlayingNow,
        volume: Number(volumeRef.current) || 0.85,
        shuffle_mode: shuffleModeRef.current,
        repeat_mode: repeatModeRef.current,
        queue_ids: qIds,
        command_id: remoteStateRef.current?.command_id ?? null,
        command_type: null,
        command_payload: null,
        command_by_device: devId,
        updated_at: iso,
      };
      setActiveDeviceId(devId);
      setRemoteState(row);
      try {
        await supabase.from('playback_state').upsert(row, { onConflict: 'user_id' });
      } catch {}
    },
    [localDeviceLabel]
  );

  const sendRemoteCommand = useCallback(async (type: string, payload: Record<string, unknown> = {}) => {
    const uid = userIdRef.current;
    if (!uid || !supabase || !cloudConfigured) return;
    const cmdId = genId('cmd');
    lastSentCommandIdRef.current = cmdId;
    lastRemoteCmdAtRef.current = Date.now();
    const nowIso = new Date().toISOString();

    // Optimistic remote UI update
    const curRemote = remoteStateRef.current;
    if (curRemote) {
      if (type === 'toggle') {
        const posNow = interpolatedPosition(curRemote);
        setRemotePosSec(posNow);
        setRemoteState({
          ...curRemote,
          is_playing: !curRemote.is_playing,
          position_sec: posNow,
          position_updated_at: nowIso,
        });
      } else if (type === 'seek' && typeof payload.position_sec === 'number') {
        setRemotePosSec(payload.position_sec);
        setRemoteState({
          ...curRemote,
          position_sec: payload.position_sec,
          position_updated_at: nowIso,
        });
      }
    }

    try {
      await supabase
        .from('playback_state')
        .update({
          command_id: cmdId,
          command_type: type,
          command_payload: payload,
          command_by_device: localDeviceIdRef.current,
          updated_at: nowIso,
        })
        .eq('user_id', uid);
    } catch {}
  }, []);

  const recordTrackStart = useCallback(
    (track: MusicTrack) => {
      if (!privateSession) {
        setRecentIds((prev) => [track.id, ...prev.filter((id) => id !== track.id)].slice(0, 30));
      }
      setTrackPlayDeltas((prev) => ({ ...prev, [track.id]: (prev[track.id] ?? 0) + 1 }));
      setArtistListenerDeltas((prev) => {
        const nextMap = { ...prev };
        for (const name of track.artist.split(/,\s*/).map((s) => s.trim()).filter(Boolean)) {
          nextMap[name] = (nextMap[name] ?? 0) + 1;
        }
        return nextMap;
      });
    },
    [privateSession]
  );

  const loadAndPlay = useCallback(
    (track: MusicTrack, startAt?: number, autoplay = true, skipPush = false) => {
      autoAdvancedRef.current = '';
      setCurrentId(track.id);
      recordTrackStart(track);
      claimLocalPlayback();
      if (track.source) {
        player.replace(track.source);
        try {
          player.volume = volumeRef.current;
        } catch {}
        try {
          const rate = track.playbackRate || 1;
          if (typeof (player as unknown as { setPlaybackRate?: (r: number, q?: string) => void }).setPlaybackRate === 'function') {
            (player as unknown as { setPlaybackRate: (r: number, q?: string) => void }).setPlaybackRate(rate, 'low');
          }
        } catch {}
        try {
          player.setActiveForLockScreen(true, {
            title: track.title,
            artist: track.artist,
            albumTitle: track.releaseTitle || track.album,
          });
        } catch {}
        if (typeof startAt === 'number' && startAt > 0) {
          setTimeout(() => {
            try {
              void player.seekTo(startAt * (track.playbackRate || 1));
            } catch {}
          }, 150);
        }
        if (autoplay) {
          try {
            player.play();
          } catch {}
        } else {
          try {
            player.pause();
          } catch {}
        }
      }
      if (!skipPush) {
        void pushLocalPlayback(true, {
          track,
          isPlaying: autoplay,
          positionSec: typeof startAt === 'number' ? startAt : 0,
        });
      }
    },
    [player, recordTrackStart, claimLocalPlayback, pushLocalPlayback]
  );

  const play = useCallback(
    (
      track: MusicTrack,
      sourceQueue: MusicTrack[] = allTracks,
      options?: { startAt?: number; autoplay?: boolean; _fromConnect?: boolean }
    ) => {
      if (!options?._fromConnect && !requireAuth({ track, action: 'play' })) return;
      let list = sourceQueue.length ? [...sourceQueue] : [track];
      if (!list.some((item) => item.id === track.id)) list = [track, ...list];
      if (shuffleMode === 2 && !options?._fromConnect) {
        const similar = allTracks
          .filter((x) => !list.some((y) => y.id === x.id) && (x.style === track.style || x.artist === track.artist))
          .slice(0, 2);
        list = [...list, ...similar];
      }
      if (shuffleMode > 0 && !options?._fromConnect) {
        const rest = list.filter((item) => item.id !== track.id).sort(() => Math.random() - 0.5);
        list = [track, ...rest];
        setQueue(list);
        setQueueIndex(0);
      } else {
        const idx = list.findIndex((item) => item.id === track.id);
        setQueue(list);
        setQueueIndex(idx >= 0 ? idx : 0);
      }
      loadAndPlay(track, options?.startAt, options?.autoplay ?? true, Boolean(options?._fromConnect));
    },
    [allTracks, shuffleMode, loadAndPlay, requireAuth]
  );

  const next = useCallback(
    (direction = 1) => {
      if (!requireAuth({ track: currentRef.current, action: 'play' })) return;
      if (isRemoteControllingRef.current) {
        void sendRemoteCommand(direction < 0 ? 'prev' : 'next');
        return;
      }
      const q = queueRef.current;
      if (!q.length) return;
      if (direction < 0 && (statusRef.current.currentTime ?? 0) > 3) {
        try {
          void player.seekTo(0);
        } catch {}
        void pushLocalPlayback(true, { positionSec: 0 });
        return;
      }
      let nextIdx = queueIndexRef.current + direction;
      if (nextIdx < 0) nextIdx = repeatModeRef.current === 2 ? q.length - 1 : 0;
      if (nextIdx >= q.length) {
        if (repeatModeRef.current === 2) nextIdx = 0;
        else {
          player.pause();
          void pushLocalPlayback(true, { isPlaying: false });
          return;
        }
      }
      setQueueIndex(nextIdx);
      loadAndPlay(q[nextIdx]);
    },
    [player, loadAndPlay, requireAuth, sendRemoteCommand, pushLocalPlayback]
  );

  const handleRemotePlaybackRow = useCallback(
    (row: RemotePlaybackRow | null) => {
      if (!row || !isAuthenticatedRef.current) return;
      const myId = localDeviceIdRef.current;

      // Ignore stale remote reads right after we claimed local playback
      if (row.active_device_id !== myId && Date.now() - lastLocalClaimAtRef.current < 1400) {
        return;
      }
      // Ignore our own unacknowledged remote command echo for 1.8s
      if (
        row.active_device_id !== myId &&
        row.command_id &&
        row.command_id === lastSentCommandIdRef.current &&
        row.command_type &&
        Date.now() - lastRemoteCmdAtRef.current < 1800
      ) {
        return;
      }

      const prevActive = activeDeviceIdRef.current;
      setRemoteState(row);
      setActiveDeviceId(row.active_device_id || myId);

      // CASE 1: THIS phone is the active playback device
      if (row.active_device_id === myId) {
        const hasNewCmd = Boolean(
          row.command_id &&
            row.command_id !== lastHandledCommandIdRef.current &&
            row.command_by_device &&
            row.command_by_device !== myId
        );

        if (hasNewCmd && row.command_id) {
          lastHandledCommandIdRef.current = row.command_id;
          const cmd = row.command_type;
          const payload = row.command_payload || {};
          if (cmd === 'toggle') {
            if (statusRef.current.playing) {
              player.pause();
              void pushLocalPlayback(true, { isPlaying: false });
            } else {
              if (currentRef.current) {
                player.play();
                void pushLocalPlayback(true, { isPlaying: true });
              }
            }
          } else if (cmd === 'pause') {
            player.pause();
            void pushLocalPlayback(true, { isPlaying: false });
          } else if (cmd === 'play') {
            player.play();
            void pushLocalPlayback(true, { isPlaying: true });
          } else if (cmd === 'seek' && typeof payload.position_sec === 'number') {
            const rate = currentRef.current?.playbackRate || 1;
            try {
              void player.seekTo(Math.max(0, payload.position_sec) * rate);
            } catch {}
            void pushLocalPlayback(true, { positionSec: Math.max(0, payload.position_sec) });
          } else if (cmd === 'next') {
            next(1);
          } else if (cmd === 'prev') {
            next(-1);
          } else if (cmd === 'volume' && typeof payload.volume === 'number') {
            const clamped = Math.max(0, Math.min(1, payload.volume));
            setVolume(clamped);
            try {
              player.volume = clamped;
            } catch {}
            void pushLocalPlayback(true);
          } else if (cmd === 'transfer' || cmd === 'load') {
            const targetId = String(payload.track_id || row.track_id || '');
            const found = targetId ? trackMap.get(targetId) : undefined;
            const pos = interpolatedPosition(row);
            if (found) {
              const qTracks =
                Array.isArray(row.queue_ids) && row.queue_ids.length
                  ? row.queue_ids.map((id) => trackMap.get(id)).filter((t): t is MusicTrack => Boolean(t))
                  : allTracks;
              play(found, qTracks.length ? qTracks : allTracks, {
                startAt: pos,
                autoplay: Boolean(row.is_playing),
                _fromConnect: true,
              });
              showToast('Воспроизведение переключено на телефон');
              setTimeout(() => void pushLocalPlayback(true, { track: found, isPlaying: Boolean(row.is_playing), positionSec: pos }), 200);
            }
          }
        } else if (prevActive && prevActive !== myId && row.track_id) {
          const found = trackMap.get(row.track_id);
          const pos = interpolatedPosition(row);
          if (found) {
            play(found, allTracks, { startAt: pos, autoplay: Boolean(row.is_playing), _fromConnect: true });
          }
        }
        return;
      }

      // CASE 2: ANOTHER device (MacBook / Web / other phone) is active -> stop local audio & mirror!
      if (statusRef.current.playing) {
        try {
          player.pause();
        } catch {}
      }
      if (row.track_id) {
        setCurrentId(row.track_id);
      }
      setRemotePosSec(interpolatedPosition(row));
    },
    [player, pushLocalPlayback, next, trackMap, allTracks, play, showToast]
  );

  const sendPresence = useCallback(async () => {
    const uid = userIdRef.current;
    if (!uid || !supabase || !cloudConfigured) return;
    try {
      await supabase.from('user_devices').upsert(
        {
          device_id: localDeviceIdRef.current,
          user_id: uid,
          label: localDeviceLabel,
          kind: 'mobile',
          last_seen_at: new Date().toISOString(),
        },
        { onConflict: 'device_id' }
      );
    } catch {}
  }, [localDeviceLabel]);

  const fetchConnectState = useCallback(async () => {
    const uid = userIdRef.current;
    if (!uid || !supabase || !cloudConfigured) return;
    try {
      const [{ data: devRows }, { data: pbRow }] = await Promise.all([
        supabase.from('user_devices').select('*').eq('user_id', uid).order('last_seen_at', { ascending: false }),
        supabase.from('playback_state').select('*').eq('user_id', uid).maybeSingle(),
      ]);
      if (Array.isArray(devRows)) {
        const cutoff = Date.now() - 45000;
        const fresh = (devRows as UserDeviceRow[]).filter((r) => {
          if (r.device_id === localDeviceIdRef.current) return true;
          const seen = Date.parse(r.last_seen_at || '');
          return Number.isFinite(seen) && seen >= cutoff;
        });
        setOnlineDeviceRows(fresh);
      }
      if (pbRow) {
        handleRemotePlaybackRow(pbRow as RemotePlaybackRow);
      }
    } catch {}
  }, [handleRemotePlaybackRow]);

  const refreshConnectNow = useCallback(() => {
    void sendPresence();
    void fetchConnectState();
  }, [sendPresence, fetchConnectState]);

  // Mount Supabase Realtime subscription + 10s presence + 2s fallback poll when signed in
  useEffect(() => {
    if (!userId || !supabase || !cloudConfigured) {
      setOnlineDeviceRows([]);
      setRemoteState(null);
      setActiveDeviceId(localDeviceId);
      return;
    }

    void sendPresence();
    void fetchConnectState();

    const channel = supabase
      .channel(`stevsmedia-connect-mob-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'playback_state', filter: `user_id=eq.${userId}` },
        (payload) => {
          const rec = payload.new as RemotePlaybackRow | undefined;
          if (rec && rec.user_id) handleRemotePlaybackRow(rec);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_devices', filter: `user_id=eq.${userId}` },
        () => {
          void fetchConnectState();
        }
      )
      .subscribe();

    const presenceTimer = setInterval(() => void sendPresence(), 10000);
    const pollTimer = setInterval(() => void fetchConnectState(), 2000);

    const appSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void sendPresence();
        void fetchConnectState();
      }
    });

    const handleBeforeUnload = () => {
      if (supabase && userIdRef.current) {
        void supabase.from('user_devices').delete().eq('device_id', localDeviceIdRef.current);
      }
    };
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('beforeunload', handleBeforeUnload);
    }

    return () => {
      clearInterval(presenceTimer);
      clearInterval(pollTimer);
      appSub.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('beforeunload', handleBeforeUnload);
      }
      void supabase?.removeChannel(channel);
    };
  }, [userId, localDeviceId, sendPresence, fetchConnectState, handleRemotePlaybackRow]);

  // Smooth 250ms remote progress ticker when controlling MacBook / Web
  useEffect(() => {
    if (!isRemoteControlling || !remoteState?.is_playing) return;
    const timer = setInterval(() => {
      setRemotePosSec(interpolatedPosition(remoteStateRef.current));
    }, 250);
    return () => clearInterval(timer);
  }, [isRemoteControlling, remoteState?.is_playing]);

  // Periodic local playback sync heartbeat every 4s while playing locally
  useEffect(() => {
    if (!userId || isRemoteControlling || !status.playing || !current) return;
    const timer = setInterval(() => {
      void pushLocalPlayback(false);
    }, 4000);
    return () => clearInterval(timer);
  }, [userId, isRemoteControlling, status.playing, current, pushLocalPlayback]);

  // Crossfade & auto-advance next track
  useEffect(() => {
    if (!current || isRemoteControlling || !status.playing) return;
    const rawDur = status.duration ?? 0;
    const rawCur = status.currentTime ?? 0;
    if (rawDur < 4) return;
    const remaining = rawDur - rawCur;

    if (crossfadeEnabled && repeatMode !== 1 && remaining > 0.25 && remaining <= crossfadeSeconds) {
      const ratio = Math.max(0.15, remaining / crossfadeSeconds);
      try {
        player.volume = Math.max(0.05, Math.min(1, volume * ratio));
      } catch {}
    } else {
      try {
        if (Math.abs((player.volume ?? volume) - volume) > 0.04) player.volume = volume;
      } catch {}
    }

    const endKey = `${current.id}:${queueIndex}`;
    if (remaining <= 0.4 && autoAdvancedRef.current !== endKey) {
      autoAdvancedRef.current = endKey;
      if (repeatMode === 1) {
        try {
          void player.seekTo(0);
          player.play();
        } catch {}
      } else {
        next(1);
      }
    }
  }, [
    current,
    isRemoteControlling,
    status.playing,
    status.currentTime,
    status.duration,
    crossfadeEnabled,
    crossfadeSeconds,
    repeatMode,
    volume,
    player,
    queueIndex,
    next,
  ]);

  const setAccentColor = useCallback(
    (hex: string) => {
      setAccentColorState(hex);
      showToast('Цвет акцента обновлён');
    },
    [showToast]
  );

  const setPrivateSession = useCallback(
    (enabled: boolean) => {
      setPrivateSessionState(enabled);
      showToast(enabled ? 'Приватный режим включён' : 'Приватный режим выключен');
    },
    [showToast]
  );

  const addSearchHistory = useCallback((item: SearchHistoryItem) => {
    setSearchHistory((prev) => [item, ...prev.filter((x) => x.key !== item.key)].slice(0, 12));
  }, []);

  const removeSearchHistory = useCallback((key: string) => {
    setSearchHistory((prev) => prev.filter((x) => x.key !== key));
  }, []);

  const clearSearchHistory = useCallback(() => {
    setSearchHistory([]);
    showToast('История поиска очищена');
  }, [showToast]);

  const markUpdatesRead = useCallback(() => {
    setUpdatesReadVersion(CURRENT_VERSION_TAG);
  }, []);

  const toggle = useCallback(() => {
    if (!requireAuth({ track: currentRef.current ?? allTracks[0], action: 'play' })) return;
    if (isRemoteControllingRef.current) {
      void sendRemoteCommand('toggle');
      return;
    }
    if (!current) {
      if (allTracks[0]) play(allTracks[0], allTracks);
      return;
    }
    if (status.playing) {
      player.pause();
      void pushLocalPlayback(true, { isPlaying: false });
    } else {
      claimLocalPlayback();
      player.play();
      void pushLocalPlayback(true, { isPlaying: true });
    }
  }, [requireAuth, current, allTracks, play, status.playing, player, sendRemoteCommand, pushLocalPlayback, claimLocalPlayback]);

  const stop = useCallback(() => {
    if (isRemoteControllingRef.current) {
      void sendRemoteCommand('pause');
      return;
    }
    player.pause();
    try {
      void player.seekTo(0);
    } catch {}
    setRemotePosSec(0);
    void pushLocalPlayback(true, { isPlaying: false, positionSec: 0 });
  }, [player, sendRemoteCommand, pushLocalPlayback]);

  const seekTo = useCallback(
    (seconds: number) => {
      if (!requireAuth({ track: currentRef.current, action: 'play' })) return;
      const rate = current?.playbackRate || 1;
      const clamped = Math.max(0, seconds);
      if (isRemoteControllingRef.current) {
        void sendRemoteCommand('seek', { position_sec: clamped });
        return;
      }
      try {
        void player.seekTo(clamped * rate);
      } catch {}
      void pushLocalPlayback(true, { positionSec: clamped });
    },
    [requireAuth, current, player, sendRemoteCommand, pushLocalPlayback]
  );

  const setVolumeLevel = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(1, val));
      setVolume(clamped);
      if (isRemoteControllingRef.current) {
        void sendRemoteCommand('volume', { volume: clamped });
        return;
      }
      try {
        player.volume = clamped;
      } catch {}
    },
    [player, sendRemoteCommand]
  );

  const cycleShuffle = useCallback(() => {
    const nextMode = ((shuffleMode + 1) % 3) as 0 | 1 | 2;
    setShuffleMode(nextMode);
    const label = ['Перемешивание выключено', 'Обычное перемешивание включено', 'Умное перемешивание (Smart Shuffle)'][nextMode];
    showToast(label);
    return label;
  }, [shuffleMode, showToast]);

  const cycleRepeat = useCallback(() => {
    const nextMode = ((repeatMode + 1) % 3) as 0 | 1 | 2;
    setRepeatMode(nextMode);
    const label = ['Повтор выключен', 'Повтор трека', 'Повтор очереди'][nextMode];
    showToast(label);
    return label;
  }, [repeatMode, showToast]);

  const setCrossfade = useCallback((enabled: boolean, seconds?: number) => {
    setCrossfadeEnabled(enabled);
    if (typeof seconds === 'number') setCrossfadeSeconds(Math.max(1, Math.min(12, Math.round(seconds))));
  }, []);

  const toggleFavorite = useCallback(
    (id: string) => {
      const tr = trackMap.get(id);
      if (!requireAuth({ track: tr, action: 'favorite' })) return;
      setFavorites((prev) => {
        const exists = prev.includes(id);
        showToast(exists ? `«${tr?.title ?? 'Трек'}» удалён из любимых` : `«${tr?.title ?? 'Трек'}» добавлен в любимые`);
        return exists ? prev.filter((item) => item !== id) : [...prev, id];
      });
    },
    [trackMap, showToast, requireAuth]
  );

  const toggleSavedRelease = useCallback(
    (releaseKey: string) => {
      if (!requireAuth({ action: 'favorite' })) return false;
      let added = false;
      setSavedReleaseKeys((prev) => {
        const exists = prev.includes(releaseKey);
        added = !exists;
        showToast(exists ? 'Релиз удалён из медиатеки' : 'Релиз добавлен в медиатеку');
        return exists ? prev.filter((k) => k !== releaseKey) : [releaseKey, ...prev];
      });
      return added;
    },
    [showToast, requireAuth]
  );

  const toggleFollowArtist = useCallback(
    (artistName: string) => {
      if (!requireAuth({ artistName, action: 'follow' })) return false;
      let nowFollowing = false;
      setFollowedArtists((prev) => {
        const exists = prev.includes(artistName);
        nowFollowing = !exists;
        showToast(exists ? `Отписка от ${artistName}` : `Теперь ты подписан на ${artistName}`);
        return exists ? prev.filter((a) => a !== artistName) : [artistName, ...prev];
      });
      return nowFollowing;
    },
    [showToast, requireAuth]
  );

  const isTrackHidden = useCallback(
    (playlistId: string, trackId: string) => Boolean(hiddenTracks[playlistId]?.includes(trackId)),
    [hiddenTracks]
  );

  const toggleHideTrack = useCallback(
    (playlistId: string, trackId: string) => {
      setHiddenTracks((prev) => {
        const set = new Set(prev[playlistId] ?? []);
        const wasHidden = set.has(trackId);
        if (wasHidden) set.delete(trackId);
        else set.add(trackId);
        showToast(wasHidden ? 'Трек снова показан в плейлисте' : 'Трек скрыт в этом плейлисте');
        return { ...prev, [playlistId]: [...set] };
      });
    },
    [showToast]
  );

  const createPlaylist = useCallback(
    (name: string, firstTrackId?: string) => {
      if (!requireAuth({ action: 'playlist' })) return;
      const clean = name.trim();
      if (!clean) return;
      const nowIso = new Date().toISOString();
      setPlaylists((prev) => [
        ...prev,
        {
          id: `pl-${Date.now()}`,
          name: clean,
          trackIds: firstTrackId ? [firstTrackId] : [],
          trackAddedAt: firstTrackId ? { [firstTrackId]: nowIso } : {},
        },
      ]);
      showToast(`Плейлист «${clean}» создан`);
    },
    [showToast, requireAuth]
  );

  const addToPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      if (!requireAuth({ action: 'playlist' })) return;
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          if (pl.trackIds.includes(trackId)) {
            showToast(`Уже есть в «${pl.name}»`);
            return pl;
          }
          showToast(`Добавлено в «${pl.name}»`);
          return {
            ...pl,
            trackIds: [...pl.trackIds, trackId],
            trackAddedAt: { ...(pl.trackAddedAt ?? {}), [trackId]: new Date().toISOString() },
          };
        })
      );
    },
    [showToast, requireAuth]
  );

  const removeFromPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((pl) =>
          pl.id === playlistId ? { ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) } : pl
        )
      );
      showToast('Удалено из плейлиста');
    },
    [showToast]
  );

  const addToQueue = useCallback(
    (track: MusicTrack) => {
      if (!requireAuth({ track, action: 'play' })) return;
      setQueue((prev) => [...prev, track]);
      showToast(`«${track.title}» добавлен в очередь`);
    },
    [showToast, requireAuth]
  );

  const removeFromQueue = useCallback(
    (index: number) => {
      setQueue((prev) => prev.filter((_, idx) => idx !== index));
      if (index < queueIndex) setQueueIndex((q) => Math.max(0, q - 1));
    },
    [queueIndex]
  );

  const moveQueueItem = useCallback((fromIndex: number, toIndex: number) => {
    setQueue((prev) => {
      if (fromIndex < 0 || toIndex < 0 || fromIndex >= prev.length || toIndex >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, item);
      return copy;
    });
  }, []);

  const clearUpNext = useCallback(() => {
    setQueue((prev) => prev.slice(0, queueIndex + 1));
    showToast('Очередь очищена');
  }, [queueIndex, showToast]);

  const switchConnectDevice = useCallback(
    (targetDeviceId: string, options?: { forcePlay?: boolean }) => {
      if (!requireAuth({ action: 'connect' })) return;
      const uid = userIdRef.current;
      const myId = localDeviceIdRef.current;
      if (!uid || !supabase || !cloudConfigured) {
        showToast('Войди через Google или Gmail для StevsMedia Connect');
        return;
      }

      const nowIso = new Date().toISOString();

      // Transfer TO THIS phone ("Слушать здесь")
      if (targetDeviceId === myId) {
        const src = remoteStateRef.current;
        const pos = interpolatedPosition(src);
        const shouldPlay = options?.forcePlay ? true : Boolean(src?.is_playing);
        const xferId = genId('xfer');
        lastHandledCommandIdRef.current = xferId;
        claimLocalPlayback();

        const found = src?.track_id ? trackMap.get(src.track_id) : currentRef.current ?? undefined;
        if (found) {
          const qTracks =
            Array.isArray(src?.queue_ids) && src.queue_ids.length
              ? src.queue_ids.map((id) => trackMap.get(id)).filter((t): t is MusicTrack => Boolean(t))
              : allTracks;
          play(found, qTracks.length ? qTracks : allTracks, {
            startAt: pos,
            autoplay: shouldPlay,
            _fromConnect: true,
          });
        }

        const nextRow: RemotePlaybackRow = {
          user_id: uid,
          active_device_id: myId,
          active_device_label: localDeviceLabel,
          active_device_kind: 'mobile',
          track_id: found?.id || src?.track_id || '',
          track_title: found?.title || src?.track_title || '',
          track_artist: found?.artist || src?.track_artist || '',
          track_cover: src?.track_cover || '',
          track_album: found?.releaseTitle || found?.album || src?.track_album || '',
          duration_sec: found?.durationSec || Number(src?.duration_sec) || 0,
          position_sec: pos,
          position_updated_at: nowIso,
          is_playing: shouldPlay,
          volume: volumeRef.current,
          shuffle_mode: shuffleModeRef.current,
          repeat_mode: repeatModeRef.current,
          queue_ids: src?.queue_ids || queueRef.current.slice(0, 40).map((t) => t.id),
          command_id: xferId,
          command_type: null,
          command_payload: { track_id: found?.id || src?.track_id || '', position_sec: pos },
          command_by_device: myId,
          updated_at: nowIso,
        };
        setRemoteState(nextRow);
        void supabase.from('playback_state').upsert(nextRow, { onConflict: 'user_id' });
        showToast(`Звук переключён на «${localDeviceLabel}»`);
        setConnectSheetOpenRaw(false);
        return;
      }

      // Transfer TO ANOTHER online device (e.g., MacBook / Website)
      const target = onlineDeviceRows.find((d) => d.device_id === targetDeviceId);
      if (!target) return;

      const useRemote = isRemoteControllingRef.current && remoteStateRef.current;
      const curTrack = currentRef.current;
      const rate = curTrack?.playbackRate || 1;
      const trackId = useRemote ? remoteStateRef.current!.track_id : curTrack?.id || '';
      const trackTitle = useRemote ? remoteStateRef.current!.track_title : curTrack?.title || '';
      const trackArtist = useRemote ? remoteStateRef.current!.track_artist : curTrack?.artist || '';
      const trackCover = useRemote ? remoteStateRef.current!.track_cover : '';
      const trackAlbum = useRemote ? remoteStateRef.current!.track_album : curTrack?.releaseTitle || curTrack?.album || '';
      const durSec = useRemote
        ? Number(remoteStateRef.current!.duration_sec) || 0
        : (statusRef.current.duration ?? 0) > 0
          ? (statusRef.current.duration ?? 0) / rate
          : curTrack?.durationSec || 0;
      const posSec = useRemote
        ? interpolatedPosition(remoteStateRef.current)
        : (statusRef.current.currentTime ?? 0) / rate;
      const isPlayingNow = useRemote ? Boolean(remoteStateRef.current!.is_playing) : Boolean(statusRef.current.playing);
      const qIds = useRemote
        ? remoteStateRef.current!.queue_ids || []
        : queueRef.current.slice(0, 40).map((t) => t.id);

      try {
        player.pause();
      } catch {}
      setActiveDeviceId(target.device_id);
      setRemotePosSec(posSec);

      const xferId = genId('xfer');
      lastSentCommandIdRef.current = xferId;
      lastRemoteCmdAtRef.current = Date.now();

      const nextRow: RemotePlaybackRow = {
        user_id: uid,
        active_device_id: target.device_id,
        active_device_label: target.label || 'Устройство StevsMedia',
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
        volume: volumeRef.current,
        shuffle_mode: shuffleModeRef.current,
        repeat_mode: repeatModeRef.current,
        queue_ids: qIds,
        command_id: xferId,
        command_type: 'transfer',
        command_payload: { track_id: trackId, position_sec: posSec },
        command_by_device: myId,
        updated_at: nowIso,
      };
      setRemoteState(nextRow);
      void supabase.from('playback_state').upsert(nextRow, { onConflict: 'user_id' });
      showToast(`Звук передан на «${target.label}»`);
      setConnectSheetOpenRaw(false);
    },
    [requireAuth, claimLocalPlayback, trackMap, allTracks, play, localDeviceLabel, onlineDeviceRows, player, showToast]
  );

  const getArtistListeners = useCallback(
    (artistName: string) => baseArtistMonthlyListeners(artistName) + (artistListenerDeltas[artistName] ?? 0),
    [artistListenerDeltas]
  );

  const getTrackPlays = useCallback(
    (trackId: string) => baseTrackPlayCount(trackId) + (trackPlayDeltas[trackId] ?? 0),
    [trackPlayDeltas]
  );

  const saveLocalProfile = useCallback((profile: LocalUserProfile | null) => {
    setLocalProfile(profile);
  }, []);

  const signOutAccount = useCallback(async () => {
    try {
      player.pause();
    } catch {}
    if (supabase && userIdRef.current) {
      try {
        await supabase.from('user_devices').delete().eq('device_id', localDeviceIdRef.current);
      } catch {}
      try {
        await supabase.auth.signOut();
      } catch {}
    }
    setUserId(null);
    setLocalProfile(null);
    setRemoteState(null);
    setOnlineDeviceRows([]);
    setCurrentId(null);
    setPlayerSheetOpen(false);
    setConnectSheetOpenRaw(false);
    showToast('Ты вышел из аккаунта');
  }, [player, showToast]);

  const executeEmergencyLockdown = useCallback(
    async (hardLock: boolean, notice: string) => {
      try {
        player.pause();
      } catch {}
      if (supabase) {
        if (userIdRef.current) {
          try {
            await supabase.from('user_devices').delete().eq('device_id', localDeviceIdRef.current);
          } catch {}
        }
        try {
          await supabase.auth.signOut({ scope: 'global' });
        } catch {}
      }
      await wipeSecureAuthStorage();
      setUserId(null);
      setLocalProfile(null);
      setRemoteState(null);
      setOnlineDeviceRows([]);
      setCurrentId(null);
      setRecentIds([]);
      setPlayerSheetOpen(false);
      setQueueSheetOpen(false);
      setConnectSheetOpenRaw(false);
      setProfileDrawerOpen(false);
      setCreateSheetOpen(false);
      setAuthGateContext(null);
      setShieldHardLock(hardLock);
      setShieldNotice(notice);
      setShieldLockedDown(true);
    },
    [player]
  );

  const evaluateShieldRow = useCallback(
    async (row: { lockdown_active?: boolean; min_valid_iat?: string; notice?: string } | null): Promise<boolean> => {
      if (!row) return true;
      const customNotice = String(row.notice || '').trim();
      if (row.lockdown_active) {
        await executeEmergencyLockdown(
          true,
          customNotice ||
            'Активирован экстренный режим StevsMedia Shield. Все аккаунты автоматически отключены, а токены и почта полностью удалены с устройства.'
        );
        return false;
      }
      setShieldHardLock(false);
      if (row.min_valid_iat && supabase) {
        const minMs = Date.parse(row.min_valid_iat);
        if (Number.isFinite(minMs)) {
          try {
            const { data } = await supabase.auth.getSession();
            const token = data?.session?.access_token;
            if (token) {
              const parts = token.split('.');
              if (parts.length === 3 && typeof atob === 'function') {
                const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
                const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
                const payload = JSON.parse(atob(padded));
                const issuedMs = Number(payload?.iat || 0) * 1000;
                if (issuedMs > 0 && issuedMs < minMs) {
                  await executeEmergencyLockdown(
                    false,
                    customNotice ||
                      'Выполнен глобальный сброс активных сессий StevsMedia Shield. Аккаунт защищён — войди заново через Google.'
                  );
                  return false;
                }
              }
            }
          } catch {}
        }
      }
      return true;
    },
    [executeEmergencyLockdown]
  );

  const recheckShieldStatus = useCallback(async (): Promise<boolean> => {
    if (!cloudConfigured) return true;
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/security_status?id=eq.1&select=lockdown_active,min_valid_iat,min_app_version,notice,updated_at`,
        {
          headers: { apikey: SUPABASE_ANON_KEY, Accept: 'application/json' },
        }
      );
      if (!res.ok) return true;
      const rows = await res.json();
      const row = Array.isArray(rows) ? rows[0] : null;
      const safe = await evaluateShieldRow(row);
      if (safe && !row?.lockdown_active) {
        setShieldLockedDown(false);
        setShieldHardLock(false);
      }
      return safe;
    } catch {
      return true;
    }
  }, [evaluateShieldRow]);

  const dismissShieldLockdown = useCallback(() => {
    if (!shieldHardLock) {
      setShieldLockedDown(false);
    }
  }, [shieldHardLock]);

  const panicSignOutAllDevices = useCallback(async () => {
    await executeEmergencyLockdown(
      false,
      'Выполнен экстренный выход со всех устройств. Все сессии Google и Supabase отозваны, данные Keychain/Keystore и кэш полностью очищены.'
    );
  }, [executeEmergencyLockdown]);

  // StevsMedia Shield: Realtime + Periodic + Foreground Watchdog
  useEffect(() => {
    if (!cloudConfigured || !supabase) return;
    void recheckShieldStatus();
    const timer = setInterval(() => {
      void recheckShieldStatus();
    }, 45000);
    const appSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void recheckShieldStatus();
      }
    });
    const channel = supabase
      .channel('stevsmedia-shield-status')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'security_status' },
        (payload) => {
          const rec = (payload.new || null) as { lockdown_active?: boolean; min_valid_iat?: string; notice?: string } | null;
          if (rec) void evaluateShieldRow(rec);
        }
      )
      .subscribe();

    return () => {
      clearInterval(timer);
      appSub.remove();
      void supabase?.removeChannel(channel);
    };
  }, [recheckShieldStatus, evaluateShieldRow]);

  const sendEmailOtp = useCallback(
    async (rawEmail: string): Promise<{ ok: boolean; error?: string }> => {
      const clean = rawEmail.trim().toLowerCase();
      if (!clean || !clean.includes('@')) {
        return { ok: false, error: 'Введи корректный адрес Gmail или e-mail.' };
      }
      if (!supabase) return { ok: false, error: 'Облако Supabase не настроено.' };
      const { error } = await supabase.auth.signInWithOtp({
        email: clean,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: getMobileRedirectUrl(),
        },
      });
      if (error) return { ok: false, error: error.message };
      showToast(`Письмо отправлено на ${clean}`);
      return { ok: true };
    },
    [showToast]
  );

  const verifyEmailOtp = useCallback(
    async (rawEmail: string, rawCode: string): Promise<{ ok: boolean; error?: string }> => {
      const cleanEmail = rawEmail.trim().toLowerCase();
      const token = rawCode.replace(/\s+/g, '').trim();
      if (!cleanEmail || token.length < 6) {
        return { ok: false, error: 'Введи 6-значный код из письма.' };
      }
      if (!supabase) return { ok: false, error: 'Облако Supabase не настроено.' };
      let res = await supabase.auth.verifyOtp({ email: cleanEmail, token, type: 'email' });
      if (res.error) {
        res = await supabase.auth.verifyOtp({ email: cleanEmail, token, type: 'signup' });
      }
      if (res.error) return { ok: false, error: res.error.message || 'Неверный или устаревший код.' };
      showToast('Почта подтверждена! Добро пожаловать в StevsMedia.');
      return { ok: true };
    },
    [showToast]
  );

  const signInWithGoogle = useCallback(async (): Promise<{
    ok: boolean;
    needsProviderSetup?: boolean;
    error?: string;
  }> => {
    if (!supabase) return { ok: false, error: 'Облако Supabase не настроено.' };
    const settings = await fetchSupabaseAuthSettings();
    if (!settings?.external?.google) {
      return {
        ok: false,
        needsProviderSetup: true,
        error: 'Кнопка Google активируется сразу после добавления ключей Google Cloud в Supabase. А пока можно войти через письмо на Gmail ниже!',
      };
    }
    const redirectTo = getMobileRedirectUrl();
    if (Platform.OS === 'web') {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true },
    });
    if (error || !data?.url) return { ok: false, error: error?.message || 'Не удалось открыть Google.' };
    const authRes = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (authRes.type !== 'success' || !authRes.url) {
      return { ok: false, error: 'Вход через Google отменён.' };
    }
    const hash = authRes.url.split('#')[1] || '';
    const params = new URLSearchParams(hash);
    const access_token = params.get('access_token');
    const refresh_token = params.get('refresh_token');
    if (access_token && refresh_token) {
      const { error: sessErr } = await supabase.auth.setSession({ access_token, refresh_token });
      if (sessErr) return { ok: false, error: sessErr.message };
      showToast('Вход через Google выполнен!');
      return { ok: true };
    }
    return { ok: false, error: 'Не удалось получить сессию Google.' };
  }, [showToast]);

  const importAudio = useCallback(async () => {
    if (!requireAuth({ action: 'playlist' })) return;
    const selection = await DocumentPicker.getDocumentAsync({ type: 'audio/*', multiple: true, copyToCacheDirectory: true });
    if (selection.canceled) return;
    const added: MusicTrack[] = [];
    for (const [index, item] of selection.assets.entries()) {
      let sourceUri = item.uri;
      if (Platform.OS !== 'web' && FileSystem.documentDirectory) {
        const folder = `${FileSystem.documentDirectory}music/`;
        if (!(await FileSystem.getInfoAsync(folder)).exists) {
          await FileSystem.makeDirectoryAsync(folder, { intermediates: true });
        }
        const safeName = item.name.replace(/[^a-z0-9а-яё._ -]/gi, '_');
        const destination = `${folder}${Date.now()}-${index}-${safeName}`;
        await FileSystem.copyAsync({ from: item.uri, to: destination });
        sourceUri = destination;
      }
      const title = item.name.replace(/\.[^.]+$/, '');
      const split = title.split(' — ');
      const cleanTitle = split.length > 1 ? split[1] : title;
      added.push({
        id: `local-${Date.now()}-${index}`,
        title: cleanTitle,
        artist: split.length > 1 ? split[0] : 'Локальный файл',
        album: cleanTitle,
        releaseTitle: cleanTitle,
        releaseKey: cleanTitle.toLowerCase(),
        versionLabel: 'Original',
        playbackRate: 1,
        source: sourceUri,
        durationSec: 120,
        duration: 'ЛОКАЛЬНО',
        rights: 'Статус прав не указан',
        style: 'Локальная музыка',
        color: '#262932',
        skipAutoVersions: true,
      });
    }
    setLocalTracks((prev) => [...prev, ...added]);
    showToast(`Импортировано: ${added.length}`);
  }, [showToast, requireAuth]);

  const effectiveRate = current?.playbackRate || 1;
  const effectiveProgress = isRemoteControlling ? remotePosSec : (status.currentTime ?? 0) / effectiveRate;
  const effectiveDuration = isRemoteControlling
    ? Number(remoteState?.duration_sec) || current?.durationSec || 0
    : (status.duration ?? 0) > 0
      ? (status.duration ?? 0) / effectiveRate
      : current?.durationSec ?? 0;

  const effectivePlaying = isRemoteControlling
    ? Boolean(remoteState?.is_playing)
    : Boolean(status.playing);

  const value = useMemo<MusicContextValue>(
    () => ({
      current,
      playing: effectivePlaying,
      progress: effectiveProgress,
      duration: effectiveDuration,
      volume,
      queue,
      queueIndex,
      recentTracks,
      favorites,
      playlists,
      savedReleaseKeys,
      followedArtists,
      shuffleMode,
      repeatMode,
      crossfadeEnabled,
      crossfadeSeconds,
      accentColor,
      setAccentColor,
      privateSession,
      setPrivateSession,
      searchHistory,
      addSearchHistory,
      removeSearchHistory,
      clearSearchHistory,
      updatesUnread,
      markUpdatesRead,
      connectDevices,
      activeDeviceId: effectiveActiveDeviceId,
      localDeviceId,
      isRemoteControlling,
      activeDeviceLabel,
      isAuthenticated,
      authGateContext,
      setAuthGateContext,
      requireAuth,
      localProfile,
      cloudReady,
      allTracks,
      allSearchableTracks,
      totalListeningPlays,
      playerSheetOpen,
      queueSheetOpen,
      connectSheetOpen,
      profileDrawerOpen,
      createSheetOpen,
      updatesModalOpen,
      statsModalOpen,
      recentModalOpen,
      friendsModalOpen,
      setPlayerSheetOpen,
      setQueueSheetOpen,
      setConnectSheetOpen,
      setProfileDrawerOpen,
      setCreateSheetOpen,
      setUpdatesModalOpen,
      setStatsModalOpen,
      setRecentModalOpen,
      setFriendsModalOpen,
      play,
      toggle,
      stop,
      seekTo,
      setVolumeLevel,
      next,
      cycleShuffle,
      cycleRepeat,
      setCrossfade,
      toggleFavorite,
      toggleSavedRelease,
      toggleFollowArtist,
      isTrackHidden,
      toggleHideTrack,
      createPlaylist,
      addToPlaylist,
      removeFromPlaylist,
      addToQueue,
      removeFromQueue,
      moveQueueItem,
      clearUpNext,
      switchConnectDevice,
      refreshConnectNow,
      getArtistListeners,
      getTrackPlays,
      saveLocalProfile,
      signOutAccount,
      panicSignOutAllDevices,
      shieldLockedDown,
      shieldHardLock,
      shieldNotice,
      recheckShieldStatus,
      dismissShieldLockdown,
      sendEmailOtp,
      verifyEmailOtp,
      signInWithGoogle,
      importAudio,
      toastText,
      showToast,
    }),
    [
      current,
      effectivePlaying,
      effectiveProgress,
      effectiveDuration,
      volume,
      queue,
      queueIndex,
      recentTracks,
      favorites,
      playlists,
      savedReleaseKeys,
      followedArtists,
      shuffleMode,
      repeatMode,
      crossfadeEnabled,
      crossfadeSeconds,
      accentColor,
      setAccentColor,
      privateSession,
      setPrivateSession,
      searchHistory,
      addSearchHistory,
      removeSearchHistory,
      clearSearchHistory,
      updatesUnread,
      markUpdatesRead,
      connectDevices,
      effectiveActiveDeviceId,
      localDeviceId,
      isRemoteControlling,
      activeDeviceLabel,
      isAuthenticated,
      authGateContext,
      requireAuth,
      localProfile,
      cloudReady,
      allTracks,
      allSearchableTracks,
      totalListeningPlays,
      playerSheetOpen,
      queueSheetOpen,
      connectSheetOpen,
      profileDrawerOpen,
      createSheetOpen,
      updatesModalOpen,
      statsModalOpen,
      recentModalOpen,
      friendsModalOpen,
      setConnectSheetOpen,
      play,
      toggle,
      stop,
      seekTo,
      setVolumeLevel,
      next,
      cycleShuffle,
      cycleRepeat,
      setCrossfade,
      toggleFavorite,
      toggleSavedRelease,
      toggleFollowArtist,
      isTrackHidden,
      toggleHideTrack,
      createPlaylist,
      addToPlaylist,
      removeFromPlaylist,
      addToQueue,
      removeFromQueue,
      moveQueueItem,
      clearUpNext,
      switchConnectDevice,
      refreshConnectNow,
      getArtistListeners,
      getTrackPlays,
      saveLocalProfile,
      signOutAccount,
      panicSignOutAllDevices,
      shieldLockedDown,
      shieldHardLock,
      shieldNotice,
      recheckShieldStatus,
      dismissShieldLockdown,
      sendEmailOtp,
      verifyEmailOtp,
      signInWithGoogle,
      importAudio,
      toastText,
      showToast,
    ]
  );

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}

export function useMusic() {
  const value = useContext(MusicContext);
  if (!value) throw new Error('useMusic must be used within MusicProvider');
  return value;
}
