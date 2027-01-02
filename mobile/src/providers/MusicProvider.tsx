import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { preload, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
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
  clearEmailAuthToken,
  cloudConfigured,
  discoverLiveBotApiUrl,
  fetchSupabaseAuthSettings,
  getEmailAuthToken,
  getMobileRedirectUrl,
  localStore,
  storeEmailAuthToken,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  supabase,
  wipeSecureAuthStorage,
} from '../lib/supabase';
import { theme } from '../theme';
import {
  buildGlobalStreamUrl,
  fetchGlobalRecommendations,
  getCachedGlobalApiBase,
  importExternalMusicCollection,
  prefetchGlobalTrackStream,
  resolveGlobalApiBase,
} from '../services/globalMusic';

export type Playlist = {
  id: string;
  name: string;
  trackIds: string[];
  trackAddedAt?: Record<string, string>;
  tracks?: Array<Record<string, unknown>>;
  isBot?: boolean;
  isPrivate?: boolean;
  hiddenFromProfile?: boolean;
  collaborative?: boolean;
};

export type EcoTgUser = {
  id: number;
  username?: string;
  firstName?: string;
};

export type ProfileVisibility = {
  showFollowers: boolean;
  showPlaylists: boolean;
  showRecentArtists: boolean;
};

export type ListeningActivityPrefs = {
  enabled: boolean;
  promptSeen: boolean;
  audience: 'nobody' | 'followers' | 'everyone';
  privateSessionUntil: number | null;
  hidePrivateInfo: boolean;
};

export type ShareSheetTarget = {
  kind: 'playlist' | 'track' | 'artist' | 'profile';
  id: string;
  title: string;
  subtitle?: string;
  author?: string;
  cover?: any;
  tracks?: MusicTrack[];
  url: string;
  playlistId?: string;
  collaborative?: boolean;
};

export type ConnectDevice = {
  id: string;
  label: string;
  kind: 'mobile' | 'mac' | 'windows' | 'web' | 'telegram';
  subtitle: string;
  isLocal?: boolean;
  isActive?: boolean;
  isPlaying?: boolean;
  isOnline?: boolean;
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

export type PlayLogEntry = {
  id: string;
  ts: number;
  dur: number;
};

export type RecapPeriod = 'month' | 'quarter' | 'year';

type WeeklyUserState = {
  weekKey: string;
  trackIds: string[];
  seenTrackIds: string[];
  seenKeys?: string[];
  globalSynced?: boolean;
  generatedAt?: number;
};

type PersistedState = {
  favorites: string[];
  playlists: Playlist[];
  savedReleaseKeys: string[];
  followedArtists: string[];
  hiddenTracks: Record<string, string[]>;
  recentIds: string[];
  localTracks: MusicTrack[];
  globalTracks?: MusicTrack[];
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
  offlineTrackMap?: Record<string, string>;
  weeklyByUser?: Record<string, WeeklyUserState>;
  radarByUser?: Record<string, WeeklyUserState>;
  playLog?: PlayLogEntry[];
  recapStoriesEnabled?: boolean;
  profileVisibility?: ProfileVisibility;
  listeningActivity?: ListeningActivityPrefs;
  appLanguage?: string;
  explicitEnabled?: boolean;
  autoplaySimilar?: boolean;
  ecoConnected?: boolean;
  ecoApiUrl?: string;
  ecoTgUser?: EcoTgUser | null;
  ecoDeviceToken?: string;
};

type MusicContextValue = {
  current: MusicTrack | null;
  playing: boolean;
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
  profileVisibility: ProfileVisibility;
  updateProfileVisibility: (patch: Partial<ProfileVisibility>) => void;
  listeningActivity: ListeningActivityPrefs;
  updateListeningActivity: (patch: Partial<ListeningActivityPrefs>) => void;
  togglePrivateSession6h: (enabled: boolean) => void;
  addAccountModalOpen: boolean;
  setAddAccountModalOpen: (open: boolean) => void;
  listeningActivityModalOpen: boolean;
  setListeningActivityModalOpen: (open: boolean) => void;
  shareSheetTarget: ShareSheetTarget | null;
  setShareSheetTarget: (target: ShareSheetTarget | null) => void;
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
  registerGlobalTracks: (list: MusicTrack[]) => void;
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
  createPlaylist: (name: string, firstTrackId?: string | string[]) => void;
  updatePlaylistMeta: (
    playlistId: string,
    patch: Partial<Pick<Playlist, 'name' | 'isPrivate' | 'hiddenFromProfile' | 'collaborative'>>
  ) => void;
  deletePlaylist: (playlistId: string) => void;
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
  pickProfileAvatar: () => Promise<string | null>;
  signInWithPassword: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUpWithPassword: (email: string, password: string, name?: string) => Promise<{ ok: boolean; error?: string }>;
  signOutAccount: () => Promise<void>;
  panicSignOutAllDevices: () => Promise<void>;
  shieldLockedDown: boolean;
  shieldHardLock: boolean;
  shieldNotice: string;
  recheckShieldStatus: () => Promise<boolean>;
  dismissShieldLockdown: () => void;
  sendEmailOtp: (email: string) => Promise<{ ok: boolean; error?: string }>;
  verifyEmailOtp: (email: string, code: string) => Promise<{ ok: boolean; isNewAccount?: boolean; error?: string }>;
  updateEmailProfileName: (name: string) => Promise<void>;
  signInWithGoogle: () => Promise<{ ok: boolean; needsProviderSetup?: boolean; error?: string }>;
  telegramTracks: MusicTrack[];
  uploadedTracks: MusicTrack[];
  importAudio: () => Promise<void>;
  removeLocalTrack: (trackId: string) => Promise<void>;
  importExternalCollection: (opts: {
    url?: string;
    textList?: string;
    service?: string;
    addToFavorites?: boolean;
    createPlaylist?: boolean;
  }) => Promise<{ ok: boolean; importedCount: number; title?: string; error?: string }>;
  isOnline: boolean;
  offlineTrackIds: string[];
  offlineDownloadingIds: string[];
  isTrackOffline: (trackId: string) => boolean;
  toggleOfflineTrack: (track: MusicTrack) => Promise<void>;
  toggleOfflineCollection: (items: MusicTrack[]) => Promise<void>;
  weeklyTracks: MusicTrack[];
  weeklyResetLabel: string;
  weeklyNeedsInterests: boolean;
  weeklyExhausted: boolean;
  weeklySeenCount: number;
  radarTracks: MusicTrack[];
  radarResetLabel: string;
  radarExhausted: boolean;
  radarSeenCount: number;
  playLog: PlayLogEntry[];
  recapStoriesEnabled: boolean;
  setRecapStoriesEnabled: (enabled: boolean) => void;
  recapModalPeriod: RecapPeriod | null;
  setRecapModalPeriod: (period: RecapPeriod | null) => void;
  toastText: string;
  showToast: (msg: string) => void;
  appLanguage: string;
  setAppLanguage: (code: string) => void;
  explicitEnabled: boolean;
  setExplicitEnabled: (enabled: boolean) => void;
  autoplaySimilar: boolean;
  setAutoplaySimilar: (enabled: boolean) => void;
  ecoConnected: boolean;
  ecoApiUrl: string;
  ecoTgUser: EcoTgUser | null;
  ecoDeviceToken: string;
  connectToEcosystem: () => Promise<void>;
  disconnectFromEcosystem: () => Promise<void>;
  refreshEcosystemLibrary: () => Promise<void>;
};

const STORAGE_KEY = 'stevsmedia-mobile-v2';
const DEVICE_ID_STORAGE_KEY = 'stevsmedia-mobile-device-id-v2';
const CURRENT_VERSION_TAG = '1.7.1';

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

const MOBILE_OFFLINE_CACHE_NAME = 'stevsmedia-mobile-offline-v1';

function getUsWeeklyClockMobile(now = new Date()): { weekKey: string; label: string } {
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const parts: Record<string, string> = {};
    for (const p of fmt.formatToParts(now)) {
      if (p.type !== 'literal') parts[p.type] = p.value;
    }
    const y = Number(parts.year) || now.getUTCFullYear();
    const m = Number(parts.month) || now.getUTCMonth() + 1;
    const d = Number(parts.day) || now.getUTCDate();
    const h = (Number(parts.hour) || 0) % 24;
    const min = Number(parts.minute) || 0;
    const wdMap: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
    const daysSinceMonday = wdMap[parts.weekday] ?? (now.getUTCDay() + 6) % 7;
    const monUtc = new Date(Date.UTC(y, m - 1, d - daysSinceMonday));
    const weekKey = `${monUtc.getUTCFullYear()}-${String(monUtc.getUTCMonth() + 1).padStart(2, '0')}-${String(monUtc.getUTCDate()).padStart(2, '0')}`;
    const totalMins = 7 * 24 * 60;
    const elapsed = daysSinceMonday * 24 * 60 + h * 60 + min;
    const rem = Math.max(1, totalMins - elapsed);
    const rd = Math.floor(rem / (24 * 60));
    const rh = Math.floor((rem % (24 * 60)) / 60);
    const rm = rem % 60;
    const countdown = rd > 0 ? `${rd} дн. ${rh} ч.` : rh > 0 ? `${rh} ч. ${rm} мин.` : `${rm} мин.`;
    return { weekKey, label: `Обновление: пн 00:00 (США · ET) · через ${countdown}` };
  } catch {
    const utcDay = (now.getUTCDay() + 6) % 7;
    const mon = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - utcDay));
    const weekKey = `${mon.getUTCFullYear()}-${String(mon.getUTCMonth() + 1).padStart(2, '0')}-${String(mon.getUTCDate()).padStart(2, '0')}`;
    return { weekKey, label: 'Обновление: пн 00:00 (США · ET)' };
  }
}

function getRadarWeeklyClockMobile(now = new Date()): { weekKey: string; label: string } {
  const daysSinceWed = (now.getDay() + 4) % 7;
  const wed = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysSinceWed);
  const weekKey = `${wed.getFullYear()}-${String(wed.getMonth() + 1).padStart(2, '0')}-${String(wed.getDate()).padStart(2, '0')}`;
  const totalMins = 7 * 24 * 60;
  const elapsed = daysSinceWed * 24 * 60 + now.getHours() * 60 + now.getMinutes();
  const rem = Math.max(1, totalMins - elapsed);
  const rd = Math.floor(rem / (24 * 60));
  const rh = Math.floor((rem % (24 * 60)) / 60);
  const rm = rem % 60;
  const countdown = rd > 0 ? `${rd} дн. ${rh} ч.` : rh > 0 ? `${rh} ч. ${rm} мин.` : `${rm} мин.`;
  return { weekKey, label: `Обновление: каждую среду в 00:00 · через ${countdown}` };
}

function weeklyHashMobile(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h >>> 0) / 4294967295;
}

const MusicContext = createContext<MusicContextValue | null>(null);
const PlaybackProgressContext = createContext<{ progress: number; duration: number }>({
  progress: 0,
  duration: 0,
});

export function MusicProvider({ children }: PropsWithChildren) {
  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);

  const [currentId, setCurrentId] = useState<string | null>(null);
  const [queue, setQueue] = useState<MusicTrack[]>(tracks);
  const [queueIndex, setQueueIndex] = useState(0);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [savedReleaseKeys, setSavedReleaseKeys] = useState<string[]>([]);
  const [followedArtists, setFollowedArtists] = useState<string[]>([]);
  const [hiddenTracks, setHiddenTracks] = useState<Record<string, string[]>>({});
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [localTracks, setLocalTracks] = useState<MusicTrack[]>([]);
  const [globalTracks, setGlobalTracks] = useState<MusicTrack[]>([]);
  const [offlineTrackMap, setOfflineTrackMap] = useState<Record<string, string>>({});
  const [offlineDownloadingIds, setOfflineDownloadingIds] = useState<string[]>([]);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    Platform.OS === 'web' && typeof navigator !== 'undefined' ? navigator.onLine !== false : true
  );
  const [weeklyByUser, setWeeklyByUser] = useState<Record<string, WeeklyUserState>>({});
  const [weeklyClockTick, setWeeklyClockTick] = useState<string>(() => getUsWeeklyClockMobile().weekKey);
  const [radarByUser, setRadarByUser] = useState<Record<string, WeeklyUserState>>({});
  const [radarClockTick, setRadarClockTick] = useState<string>(() => getRadarWeeklyClockMobile().weekKey);
  const [playLog, setPlayLog] = useState<PlayLogEntry[]>([]);
  const [recapStoriesEnabled, setRecapStoriesEnabledState] = useState<boolean>(true);
  const [recapModalPeriod, setRecapModalPeriod] = useState<RecapPeriod | null>(null);
  const [appLanguage, setAppLanguageState] = useState<string>('ru');
  const [explicitEnabled, setExplicitEnabledState] = useState<boolean>(true);
  const [autoplaySimilar, setAutoplaySimilarState] = useState<boolean>(true);
  const [ecoConnected, setEcoConnected] = useState<boolean>(false);
  const [ecoApiUrl, setEcoApiUrl] = useState<string>('');
  const [ecoTgUser, setEcoTgUser] = useState<EcoTgUser | null>(null);
  const [ecoDeviceToken, setEcoDeviceToken] = useState<string>('');
  const lastPlayLogRef = useRef<{ id: string; ts: number }>({ id: '', ts: 0 });
  const [artistListenerDeltas, setArtistListenerDeltas] = useState<Record<string, number>>({});
  const [trackPlayDeltas, setTrackPlayDeltas] = useState<Record<string, number>>({});
  const [crossfadeEnabled, setCrossfadeEnabled] = useState(true);
  const [crossfadeSeconds, setCrossfadeSeconds] = useState(5);
  const [shuffleMode, setShuffleMode] = useState<0 | 1 | 2>(0);
  const [repeatMode, setRepeatMode] = useState<0 | 1 | 2>(0);
  const [volume, setVolume] = useState(0.85);
  const [accentColor, setAccentColorState] = useState(theme.accentDefault);
  const [privateSession, setPrivateSessionState] = useState(false);
  const [profileVisibility, setProfileVisibility] = useState<ProfileVisibility>({
    showFollowers: true,
    showPlaylists: true,
    showRecentArtists: false,
  });
  const [listeningActivity, setListeningActivity] = useState<ListeningActivityPrefs>({
    enabled: false,
    promptSeen: false,
    audience: 'nobody',
    privateSessionUntil: null,
    hidePrivateInfo: false,
  });
  const [addAccountModalOpen, setAddAccountModalOpen] = useState(false);
  const [listeningActivityModalOpen, setListeningActivityModalOpen] = useState(false);
  const [shareSheetTarget, setShareSheetTarget] = useState<ShareSheetTarget | null>(null);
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
  const tabSessionIdRef = useRef<string>(genId('mobtab'));
  const exclusiveChannelRef = useRef<BroadcastChannel | null>(null);
  const localDeviceLabel = useMemo(() => detectMobileLabel(), []);
  const [onlineDeviceRows, setOnlineDeviceRows] = useState<UserDeviceRow[]>([]);
  const [backendDevices, setBackendDevices] = useState<Array<{ deviceId: string; label: string; kind: string; online: boolean; isPlaying?: boolean; trackTitle?: string; lastSeenAt?: number }>>([]);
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
  const playSeqRef = useRef(0);
  const lastTrackReplaceAtRef = useRef(0);
  const intendedPlayingRef = useRef(false);
  const onlineDeviceRowsRef = useRef<UserDeviceRow[]>([]);
  onlineDeviceRowsRef.current = onlineDeviceRows;
  const localLoadedRef = useRef(false);
  localLoadedRef.current = localLoaded;

  const isAuthenticated = Boolean(
    userId || (localProfile && localProfile.email && localProfile.email !== 'stevsone@stevsmedia.app') || ecoConnected
  );
  const isAuthenticatedRef = useRef(isAuthenticated);
  isAuthenticatedRef.current = isAuthenticated;

  const customPlaylistTracks = useMemo<MusicTrack[]>(() => {
    const out: MusicTrack[] = [];
    const seen = new Set<string>();
    const cleanBase = ecoApiUrl ? ecoApiUrl.replace(/\/+$/, '') : '';
    for (const pl of playlists) {
      if (!Array.isArray(pl?.tracks)) continue;
      for (const raw of pl.tracks) {
        if (!raw || typeof raw !== 'object') continue;
        const r = raw as Record<string, unknown>;
        const id = String(r.catalogId || r.id || r.audioId || '').trim();
        if (!id || seen.has(id)) continue;
        seen.add(id);
        const covUrl = String(r.thumbUrl || r.cover || '');
        const audioId = String(r.audioId || '');
        const resolvedSrc =
          (audioId && cleanBase ? `${cleanBase}/api/audio/${encodeURIComponent(audioId)}` : '') ||
          String(r.streamUrl || r.src || '');
        out.push({
          id,
          title: String(r.title || 'Трек'),
          artist: String(r.artist || 'StevsMedia'),
          album: String(r.album || pl.name || 'Telegram'),
          releaseTitle: String(r.album || pl.name || 'Telegram'),
          releaseKey: `bot-pl:${id}`,
          versionLabel: 'Original',
          playbackRate: 1,
          source: resolvedSrc,
          cover: covUrl ? { uri: covUrl } : undefined,
          durationSec: Number(r.duration) || 0,
          duration: '',
          rights: 'Статус прав не указан',
          style: 'Telegram',
          color: '#1b1d26',
          explicit: Boolean(r.explicit),
        });
      }
    }
    return out;
  }, [playlists, ecoApiUrl]);

  const registerGlobalTracks = useCallback((list: MusicTrack[]) => {
    if (!Array.isArray(list) || !list.length) return;
    setGlobalTracks((prev) => {
      const map = new Map<string, MusicTrack>();
      for (const t of prev) if (t?.id) map.set(t.id, t);
      let changed = false;
      for (const t of list) {
        if (!t?.id) continue;
        const old = map.get(t.id);
        if (!old || old.source !== t.source || old.title !== t.title) {
          map.set(t.id, t);
          changed = true;
        }
      }
      if (!changed) return prev;
      return [...map.values()].slice(-160);
    });
  }, []);

  const allTracks = useMemo(() => {
    const map = new Map<string, MusicTrack>();
    for (const t of [...tracks, ...localTracks, ...customPlaylistTracks, ...globalTracks]) {
      if (t?.id && !map.has(t.id)) map.set(t.id, t);
    }
    return [...map.values()];
  }, [localTracks, customPlaylistTracks, globalTracks]);
  const allSearchableTracks = useMemo(() => {
    const map = new Map<string, MusicTrack>();
    for (const t of [...allCatalogWithVersions, ...localTracks, ...customPlaylistTracks, ...globalTracks]) {
      if (t?.id && !map.has(t.id)) map.set(t.id, t);
    }
    return [...map.values()];
  }, [localTracks, customPlaylistTracks, globalTracks]);
  const trackMap = useMemo(() => new Map(allSearchableTracks.map((t) => [t.id, t])), [allSearchableTracks]);

  const effectiveActiveDeviceId = activeDeviceId || localDeviceId;
  const isRemoteControlling = useMemo(() => {
    if (!userId || !remoteState?.active_device_id) return false;
    if (remoteState.active_device_id === localDeviceId) return false;
    if (status.playing) return false;
    return onlineDeviceRows.some((d) => d.device_id === remoteState.active_device_id);
  }, [userId, remoteState, localDeviceId, onlineDeviceRows, status.playing]);

  const explicitEnabledRef = useRef(explicitEnabled);
  explicitEnabledRef.current = explicitEnabled;
  const autoplaySimilarRef = useRef(autoplaySimilar);
  autoplaySimilarRef.current = autoplaySimilar;
  const ecoApiUrlRef = useRef(ecoApiUrl);
  ecoApiUrlRef.current = ecoApiUrl;
  const ecoTgUserRef = useRef(ecoTgUser);
  ecoTgUserRef.current = ecoTgUser;
  const ecoDeviceTokenRef = useRef(ecoDeviceToken);
  ecoDeviceTokenRef.current = ecoDeviceToken;

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastText(''), 2300);
  }, []);

  const setAppLanguage = useCallback(
    (code: string) => {
      const clean = String(code || 'ru').trim().toLowerCase() || 'ru';
      setAppLanguageState(clean);
      const apiBase = ecoApiUrlRef.current;
      const tgUser = ecoTgUserRef.current;
      if (apiBase && tgUser?.id) {
        void fetch(`${apiBase.replace(/\/+$/, '')}/api/profile`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tgId: tgUser.id, lang: clean }),
        }).catch(() => {});
      }
    },
    []
  );

  const setExplicitEnabled = useCallback(
    (enabled: boolean) => {
      setExplicitEnabledState(enabled);
      showToast(enabled ? 'Контент Explicit разрешён' : 'Треки с пометкой E скрываются');
    },
    [showToast]
  );

  const setAutoplaySimilar = useCallback(
    (enabled: boolean) => {
      setAutoplaySimilarState(enabled);
      showToast(enabled ? 'Музыка нон-стоп включена' : 'Музыка нон-стоп выключена');
    },
    [showToast]
  );

  const mergeBotPlaylists = useCallback((botPls: Array<Record<string, unknown>>) => {
    if (!Array.isArray(botPls) || !botPls.length) return;
    setPlaylists((prev) => {
      const next = [...prev];
      for (const bp of botPls) {
        if (!bp || typeof bp !== 'object' || !bp.id) continue;
        const pid = String(bp.id);
        const pname = String(bp.name || 'Плейлист');
        const rawTracks = Array.isArray(bp.tracks) ? (bp.tracks as Array<Record<string, unknown>>) : [];
        const normIds = rawTracks
          .map((tr) => String(tr?.catalogId || tr?.id || tr?.audioId || '').trim())
          .filter(Boolean);
        const normLower = pname.trim().toLowerCase();
        const existingIdx = next.findIndex(
          (p) => p.id === pid || (p.isBot && p.name.trim().toLowerCase() === normLower)
        );
        const mergedPl: Playlist = {
          id: pid,
          name: pname,
          trackIds: [...new Set([...(existingIdx >= 0 ? next[existingIdx].trackIds : []), ...normIds])],
          tracks: rawTracks,
          isBot: true,
        };
        if (existingIdx >= 0) next[existingIdx] = { ...next[existingIdx], ...mergedPl };
        else next.push(mergedPl);
      }
      return next;
    });
  }, []);

  const mergeTelegramLocalTracks = useCallback((items: Array<Record<string, unknown>>, apiBase: string) => {
    if (!Array.isArray(items) || !items.length) return;
    const cleanBase = apiBase.replace(/\/+$/, '');
    setLocalTracks((prev) => {
      const map = new Map<string, MusicTrack>();
      for (const existing of prev) map.set(existing.id, existing);
      for (const d of items) {
        const id = String(d?.catalogId || d?.id || d?.audioId || '').trim();
        if (!id) continue;
        const cov = String(d?.thumbUrl || d?.cover || '');
        const audioId = String(d?.audioId || '');
        const titleStr = String(d?.title || 'Трек из Telegram');
        const artistStr = String(d?.artist || 'StevsMedia');
        const durSec = Number(d?.duration) || 0;
        const streamFallback =
          cleanBase && (titleStr || artistStr)
            ? buildGlobalStreamUrl(
                {
                  id: /^(dz:|it:|au:)/i.test(id) ? id : '',
                  title: titleStr,
                  artist: artistStr,
                  duration: durSec,
                },
                cleanBase
              )
            : String(d?.streamUrl || '');
        const src = (audioId && cleanBase ? `${cleanBase}/api/audio/${encodeURIComponent(audioId)}` : '') || streamFallback;
        map.set(id, {
          id,
          title: titleStr,
          artist: artistStr,
          album: String(d?.album || 'Плейлист Telegram'),
          releaseTitle: String(d?.album || 'Плейлист Telegram'),
          releaseKey: `tg-dl:${id}`,
          versionLabel: 'Original',
          playbackRate: 1,
          source: src,
          cover: cov ? { uri: cov } : undefined,
          durationSec: durSec,
          duration: '',
          rights: 'Статус прав не указан',
          style: 'Telegram',
          color: '#1b1d26',
          explicit: Boolean(d?.explicit),
        });
      }
      return [...map.values()];
    });
  }, []);

  const resolveBotApi = useCallback((): string => {
    if (ecoApiUrlRef.current && /^https?:\/\//i.test(ecoApiUrlRef.current)) {
      return ecoApiUrlRef.current.replace(/\/+$/, '');
    }
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (/^(127\.0\.0\.1|localhost)$/i.test(window.location?.hostname || '')) {
        return 'http://127.0.0.1:4380';
      }
      try {
        const saved = localStorage.getItem('stevsmedia-tg-api-url-v1') || '';
        if (saved && /^https?:\/\//i.test(saved)) return saved.replace(/\/+$/, '');
      } catch {}
    }
    return '';
  }, []);

  const ecoApiFetch = useCallback(async (path: string, init: RequestInit = {}) => {
    const base = resolveBotApi();
    if (!base) throw new Error('Экосистема недоступна');
    const url = new URL(`${base}${path}`);
    const tgId = ecoTgUserRef.current?.id;
    if (tgId && !url.searchParams.has('tgId')) url.searchParams.set('tgId', String(tgId));
    const session = await supabase?.auth.getSession().catch(() => null);
    const bearer = session?.data.session?.access_token || ecoDeviceTokenRef.current;
    return fetch(url.toString(), {
      ...init,
      headers: {
        ...(init.headers as Record<string, string> | undefined),
        ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
      },
    });
  }, [resolveBotApi]);

  const completeEcoToken = useCallback(
    async (token: string, apiOverride = '') => {
      if (!token) return false;
      const base = (apiOverride || resolveBotApi()).replace(/\/+$/, '');
      if (!base) return false;
      try {
        const res = await fetch(`${base}/api/ecosystem/complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token,
            email: localProfile?.email || '',
            displayName: localProfile?.username || detectMobileLabel(),
            device: detectMobileLabel(),
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          apiUrl?: string;
          appLanguage?: string;
          deviceToken?: string;
          telegramUser?: EcoTgUser | null;
          telegramDownloads?: Array<Record<string, unknown>>;
          playlists?: Array<Record<string, unknown>>;
        };
        if (!res.ok || !data?.ok) return false;
        const resolvedBase = (data.apiUrl || base).replace(/\/+$/, '');
        setEcoConnected(true);
        setEcoApiUrl(resolvedBase);
        if (typeof data.deviceToken === 'string') setEcoDeviceToken(data.deviceToken);
        if (data.telegramUser?.id) setEcoTgUser(data.telegramUser);
        if (data.appLanguage) setAppLanguageState(data.appLanguage);
        if (Array.isArray(data.telegramDownloads)) mergeTelegramLocalTracks(data.telegramDownloads, resolvedBase);
        if (Array.isArray(data.playlists)) mergeBotPlaylists(data.playlists);
        showToast('✅ Экосистема StevsMedia подключена!');
        return true;
      } catch {
        return false;
      }
    },
    [resolveBotApi, localProfile, mergeTelegramLocalTracks, mergeBotPlaylists, showToast]
  );

  const refreshEcosystemLibrary = useCallback(async () => {
    let base = resolveBotApi();
    if (!base) {
      base = await discoverLiveBotApiUrl(ecoApiUrlRef.current);
      if (base) setEcoApiUrl(base);
    }
    const tgU = ecoTgUserRef.current;
    if (!base || (!userIdRef.current && !tgU?.id)) return;
    try {
      const qs = new URLSearchParams();
      if (userIdRef.current) qs.set('userId', userIdRef.current);
      if (tgU?.id) qs.set('tgId', String(tgU.id));
      const session = await supabase?.auth.getSession().catch(() => null);
      const bearer = session?.data.session?.access_token || ecoDeviceTokenRef.current;
      const res = await fetch(`${base}/api/linked-downloads?${qs.toString()}`, {
        headers: bearer ? { Authorization: `Bearer ${bearer}` } : {},
      });
      const data = await res.json().catch(() => null);
      if (data?.ok && data.linked) {
        if (data.apiUrl) setEcoApiUrl(String(data.apiUrl).replace(/\/+$/, ''));
        if (data.telegramUser?.id) setEcoTgUser(data.telegramUser);
        if (Array.isArray(data.telegramDownloads)) mergeTelegramLocalTracks(data.telegramDownloads, data.apiUrl || base);
        if (Array.isArray(data.playlists)) mergeBotPlaylists(data.playlists);
      }
    } catch {}
  }, [resolveBotApi, mergeTelegramLocalTracks, mergeBotPlaylists]);

  const connectToEcosystem = useCallback(async () => {
    if (ecoConnected) {
      await refreshEcosystemLibrary();
      showToast('✓ Экосистема уже подключена');
      return;
    }
    let base = resolveBotApi();
    if (!base) {
      base = await discoverLiveBotApiUrl(ecoApiUrlRef.current);
      if (base) setEcoApiUrl(base);
    }
    if (!base) {
      void Linking.openURL('https://t.me/StevsMedia_bot?start=connect_eco').catch(() => {});
      showToast('Откройте @StevsMedia_bot для подключения экосистемы');
      return;
    }
    try {
      showToast('⏳ Подключаю к экосистеме…');
      const res = await fetch(`${base}/api/ecosystem/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform: Platform.OS, lang: appLanguage }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; token?: string; botDeepLink?: string };
      if (!res.ok || !data?.token) throw new Error('start failed');
      if (data.botDeepLink) {
        void Linking.openURL(data.botDeepLink).catch(() => {});
      }
      let tries = 0;
      const timer = setInterval(() => {
        tries += 1;
        if (tries > 60) { clearInterval(timer); return; }
        void fetch(`${base}/api/ecosystem/status?token=${encodeURIComponent(data.token!)}`)
          .then((r) => r.json())
          .then((st) => {
            if (st?.status === 'linked' || st?.status === 'connected') {
              clearInterval(timer);
              setEcoConnected(true);
              if (typeof st.deviceToken === 'string') setEcoDeviceToken(st.deviceToken);
              if (st.apiUrl) setEcoApiUrl(String(st.apiUrl).replace(/\/+$/, ''));
              if (st.telegramUser?.id) setEcoTgUser(st.telegramUser);
              if (Array.isArray(st.telegramDownloads)) mergeTelegramLocalTracks(st.telegramDownloads, st.apiUrl || base);
              if (Array.isArray(st.playlists)) mergeBotPlaylists(st.playlists);
              showToast('✅ Экосистема StevsMedia подключена!');
            } else if (st?.status === 'expired') {
              clearInterval(timer);
            }
          })
          .catch(() => {});
      }, 1600);
    } catch {
      void Linking.openURL('https://t.me/StevsMedia_bot?start=connect_eco').catch(() => {});
    }
  }, [ecoConnected, resolveBotApi, appLanguage, refreshEcosystemLibrary, mergeTelegramLocalTracks, mergeBotPlaylists, showToast]);

  const disconnectFromEcosystem = useCallback(async () => {
    const base = resolveBotApi();
    const tgId = ecoTgUserRef.current?.id;
    if (base && (tgId || ecoDeviceTokenRef.current)) {
      const session = await supabase?.auth.getSession().catch(() => null);
      const bearer = session?.data.session?.access_token || ecoDeviceTokenRef.current;
      await fetch(`${base}/api/ecosystem/disconnect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) },
        body: JSON.stringify({}),
      }).catch(() => {});
    }
    setEcoConnected(false);
    setEcoTgUser(null);
    setEcoDeviceToken('');
    showToast('Отключено от экосистемы StevsMedia');
  }, [resolveBotApi, showToast]);

  // Handle incoming ?eco_connect= (Mobile Web/PWA) and stevsmedia://eco-connect (iOS/Android App)
  useEffect(() => {
    if (!localLoaded) return;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const sp = new URLSearchParams(window.location.search);
        const tok = sp.get('eco_connect');
        const api = sp.get('api') || '';
        const lang = sp.get('eco_lang') || '';
        if (lang) setAppLanguageState(lang);
        if (tok) {
          sp.delete('eco_connect');
          const rest = sp.toString();
          window.history.replaceState(null, '', window.location.pathname + (rest ? `?${rest}` : '') + window.location.hash);
          void completeEcoToken(tok, api);
        }
      } catch {}
    }
    const handleNativeUrl = (url?: string | null) => {
      if (!url) return;
      try {
        const u = new URL(url);
        if (u.hostname === 'eco-connect' || u.pathname.includes('eco-connect')) {
          const tok = u.searchParams.get('token') || u.searchParams.get('eco_connect') || '';
          const api = u.searchParams.get('api') || '';
          if (tok) void completeEcoToken(tok, api);
        }
      } catch {}
    };
    void Linking.getInitialURL().then(handleNativeUrl).catch(() => {});
    const sub = Linking.addEventListener('url', (ev) => handleNativeUrl(ev.url));
    return () => sub.remove();
  }, [localLoaded, completeEcoToken]);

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
  const queueBaseRef = useRef<MusicTrack[]>([]);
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
    const map = new Map<string, ConnectDevice>();
    map.set(localDeviceId, {
      id: localDeviceId,
      label: localDeviceLabel,
      kind: 'mobile',
      isLocal: true,
      isActive: localActive,
      isPlaying: localActive && Boolean(status.playing),
      isOnline: true,
      subtitle: localActive
        ? status.playing
          ? 'Сейчас играет на этом устройстве'
          : 'Текущее устройство · StevsMedia'
        : 'Нажми, чтобы переключить звук сюда',
    });

    for (const d of onlineDeviceRows) {
      if (d.device_id === localDeviceId) continue;
      const active = remoteState?.active_device_id === d.device_id;
      const playingHere = active && Boolean(remoteState?.is_playing);
      const seenMs = Date.parse(d.last_seen_at || '') || 0;
      const isOnline = Date.now() - seenMs <= 300000;
      map.set(d.device_id, {
        id: d.device_id,
        label: d.label || 'Устройство StevsMedia',
        kind: normalizeDeviceKind(d.kind),
        isLocal: false,
        isActive: active,
        isPlaying: playingHere,
        isOnline,
        subtitle: active
          ? playingHere
            ? `Играет: ${remoteState?.track_title || 'трек'}`
            : 'Активно · на паузе'
          : isOnline
            ? 'В сети · готово к переключению'
            : 'Подключено к аккаунту',
      });
    }

    for (const bd of backendDevices) {
      if (!bd?.deviceId || bd.deviceId === localDeviceId || map.has(bd.deviceId)) continue;
      const isTg = bd.kind === 'telegram' || bd.deviceId.startsWith('tg');
      map.set(bd.deviceId, {
        id: bd.deviceId,
        label: bd.label || (isTg ? 'Telegram · @StevsMedia_bot' : 'Устройство StevsMedia'),
        kind: isTg ? 'telegram' : normalizeDeviceKind(bd.kind),
        isLocal: false,
        isActive: false,
        isPlaying: Boolean(bd.isPlaying),
        isOnline: Boolean(bd.online),
        subtitle: isTg
          ? 'Telegram подключён · синхронизация'
          : bd.online
            ? 'В сети · синхронизирован'
            : 'Подключено к аккаунту',
      });
    }

    if (ecoConnected && ecoTgUser?.id && ![...map.values()].some((x) => x.kind === 'telegram')) {
      map.set(`tg-${ecoTgUser.id}`, {
        id: `tg-${ecoTgUser.id}`,
        label: `Telegram · ${ecoTgUser.username ? `@${ecoTgUser.username}` : '@StevsMedia_bot'}`,
        kind: 'telegram',
        isLocal: false,
        isActive: false,
        isPlaying: false,
        isOnline: true,
        subtitle: 'Telegram подключён · синхронизация',
      });
    }

    return [...map.values()];
  }, [isRemoteControlling, localDeviceId, localDeviceLabel, status.playing, onlineDeviceRows, backendDevices, ecoConnected, ecoTgUser, remoteState]);

  const requireAuth = useCallback((ctx?: AuthGateContext): boolean => {
    if (isAuthenticatedRef.current) return true;
    try {
      player.pause();
    } catch {}
    setAuthGateContext(ctx ?? { action: 'play' });
    return false;
  }, [player]);

  // Close auth gate automatically once user signs in; only pause if explicitly signed out after boot
  useEffect(() => {
    if (isAuthenticated) {
      setAuthGateContext(null);
    } else if (localLoadedRef.current && (statusRef.current.playing || intendedPlayingRef.current)) {
      intendedPlayingRef.current = false;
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
          setFollowedArtists(Array.isArray(saved.followedArtists) ? saved.followedArtists : []);
          setHiddenTracks(saved.hiddenTracks && typeof saved.hiddenTracks === 'object' ? saved.hiddenTracks : {});
          setRecentIds(Array.isArray(saved.recentIds) ? saved.recentIds.filter((id) => !isRemovedBuiltinId(id)) : []);
          setLocalTracks(Array.isArray(saved.localTracks) ? saved.localTracks : []);
          setGlobalTracks(Array.isArray(saved.globalTracks) ? saved.globalTracks.slice(-160) : []);
          if (saved.offlineTrackMap && typeof saved.offlineTrackMap === 'object') {
            setOfflineTrackMap(saved.offlineTrackMap);
          }
          if (saved.weeklyByUser && typeof saved.weeklyByUser === 'object') {
            setWeeklyByUser(saved.weeklyByUser);
          }
          if (saved.radarByUser && typeof saved.radarByUser === 'object') {
            setRadarByUser(saved.radarByUser);
          }
          if (Array.isArray(saved.playLog)) {
            setPlayLog(saved.playLog.slice(-1500));
          }
          if (typeof saved.recapStoriesEnabled === 'boolean') {
            setRecapStoriesEnabledState(saved.recapStoriesEnabled);
          }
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
          if (saved.profileVisibility) {
            setProfileVisibility({
              showFollowers: saved.profileVisibility.showFollowers !== false,
              showPlaylists: saved.profileVisibility.showPlaylists !== false,
              showRecentArtists: Boolean(saved.profileVisibility.showRecentArtists),
            });
          }
          if (saved.listeningActivity) {
            const until =
              typeof saved.listeningActivity.privateSessionUntil === 'number' &&
              saved.listeningActivity.privateSessionUntil > Date.now()
                ? saved.listeningActivity.privateSessionUntil
                : null;
            if (saved.listeningActivity.privateSessionUntil && !until) {
              setPrivateSessionState(false);
            }
            setListeningActivity({
              enabled: Boolean(saved.listeningActivity.enabled),
              promptSeen: Boolean(saved.listeningActivity.promptSeen),
              audience:
                saved.listeningActivity.audience === 'followers' || saved.listeningActivity.audience === 'everyone'
                  ? saved.listeningActivity.audience
                  : 'nobody',
              privateSessionUntil: until,
              hidePrivateInfo: Boolean(saved.listeningActivity.hidePrivateInfo),
            });
          }
          if (Array.isArray(saved.searchHistory)) setSearchHistory(saved.searchHistory.slice(0, 14));
          if (typeof saved.updatesReadVersion === 'string') setUpdatesReadVersion(saved.updatesReadVersion);
          if (typeof saved.appLanguage === 'string' && saved.appLanguage.trim()) setAppLanguageState(saved.appLanguage.trim());
          if (typeof saved.explicitEnabled === 'boolean') setExplicitEnabledState(saved.explicitEnabled);
          if (typeof saved.autoplaySimilar === 'boolean') setAutoplaySimilarState(saved.autoplaySimilar);
          if (typeof saved.ecoConnected === 'boolean') setEcoConnected(saved.ecoConnected);
          if (typeof saved.ecoApiUrl === 'string') setEcoApiUrl(saved.ecoApiUrl);
          if (saved.ecoTgUser && typeof saved.ecoTgUser.id === 'number') setEcoTgUser(saved.ecoTgUser);
          if (typeof saved.ecoDeviceToken === 'string') setEcoDeviceToken(saved.ecoDeviceToken);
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
      globalTracks: globalTracks.slice(-160),
      artistListenerDeltas,
      trackPlayDeltas,
      crossfadeEnabled,
      crossfadeSeconds,
      shuffleMode,
      repeatMode,
      accentColor,
      privateSession,
      profileVisibility,
      listeningActivity,
      searchHistory,
      updatesReadVersion,
      localProfile,
      offlineTrackMap,
      weeklyByUser,
      radarByUser,
      playLog,
      recapStoriesEnabled,
      appLanguage,
      explicitEnabled,
      autoplaySimilar,
      ecoConnected,
      ecoApiUrl,
      ecoTgUser,
      ecoDeviceToken,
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
    globalTracks,
    artistListenerDeltas,
    trackPlayDeltas,
    crossfadeEnabled,
    crossfadeSeconds,
    shuffleMode,
    repeatMode,
    accentColor,
    privateSession,
    profileVisibility,
    listeningActivity,
    searchHistory,
    updatesReadVersion,
    localProfile,
    offlineTrackMap,
    weeklyByUser,
    radarByUser,
    playLog,
    recapStoriesEnabled,
    appLanguage,
    explicitEnabled,
    autoplaySimilar,
    ecoConnected,
    ecoApiUrl,
    ecoTgUser,
    ecoDeviceToken,
    localLoaded,
  ]);

  // Sync full user library with Supabase (favorites, playlists, followedArtists, savedReleases, hiddenTracks + live poll)
  const CLOUD_SYNC_META_ID = '__stevsmedia_sync_meta_v1__';
  const lastRemoteLibUpdatedRef = useRef<string>('');
  const lastLocalLibPushRef = useRef<number>(0);
  const remoteMetaExtraRef = useRef<Record<string, unknown>>({});
  const skipNextCloudPushRef = useRef<boolean>(false);

  useEffect(() => {
    if (!userId || !supabase || !cloudConfigured || !localLoaded) return;
    let alive = true;

    const pullLibrary = async (isInitial: boolean) => {
      const { data, error } = await supabase!
        .from('user_library')
        .select('favorites, playlists, updated_at')
        .eq('user_id', userId)
        .maybeSingle();
      if (!alive) return;
      if (error) {
        if (isInitial) setCloudReadyUserId(userId);
        return;
      }

      const remoteUpdatedAt = String((data as { updated_at?: string } | null)?.updated_at || '');
      const remoteUpdatedMs = remoteUpdatedAt ? Date.parse(remoteUpdatedAt) || 0 : 0;

      if (!isInitial) {
        if (!data || !remoteUpdatedAt || remoteUpdatedAt === lastRemoteLibUpdatedRef.current) return;
        if (lastLocalLibPushRef.current && remoteUpdatedMs && remoteUpdatedMs <= lastLocalLibPushRef.current + 500) return;
      }

      if (data) {
        const rawPl = Array.isArray(data.playlists) ? (data.playlists as Array<Record<string, unknown>>) : [];
        const meta = rawPl.find((p) => p && (p.id === CLOUD_SYNC_META_ID || p.kind === '__sync_meta__')) || null;
        const realRemotePlaylists = rawPl.filter(
          (p) => p && typeof p.id === 'string' && p.id !== CLOUD_SYNC_META_ID && p.kind !== '__sync_meta__'
        ) as unknown as Playlist[];

        if (meta) {
          remoteMetaExtraRef.current = {
            pinnedKeys: Array.isArray(meta.pinnedKeys) ? meta.pinnedKeys : [],
            weeklySaved: typeof meta.weeklySaved === 'boolean' ? meta.weeklySaved : undefined,
            radarSaved: typeof meta.radarSaved === 'boolean' ? meta.radarSaved : undefined,
            ecoConnected: typeof meta.ecoConnected === 'boolean' ? meta.ecoConnected : undefined,
            appLanguage: typeof meta.appLanguage === 'string' ? meta.appLanguage : undefined,
            tombstones: meta.tombstones && typeof meta.tombstones === 'object' ? meta.tombstones : {},
          };
          if (typeof meta.ecoConnected === 'boolean') setEcoConnected(meta.ecoConnected);
          if (typeof meta.appLanguage === 'string' && meta.appLanguage.trim()) setAppLanguageState(meta.appLanguage);
          if (typeof meta.botApiUrl === 'string' && /^https?:\/\//i.test(meta.botApiUrl)) setEcoApiUrl(meta.botApiUrl.replace(/\/+$/, ''));
          if (meta.telegramUser && typeof (meta.telegramUser as EcoTgUser).id === 'number') setEcoTgUser(meta.telegramUser as EcoTgUser);
          if (Array.isArray(meta.telegramDownloads) && meta.telegramDownloads.length) {
            mergeTelegramLocalTracks(meta.telegramDownloads as Array<Record<string, unknown>>, String(meta.botApiUrl || ecoApiUrlRef.current || ''));
          }
        }

        const remoteFavs = Array.isArray(data.favorites) ? (data.favorites as string[]) : [];
        const remoteFollowed = Array.isArray(meta?.followedArtists) ? (meta!.followedArtists as string[]) : [];
        const remoteRelKeys = Array.isArray(meta?.savedReleaseKeys) ? (meta!.savedReleaseKeys as string[]) : [];
        const remoteRelIds = Array.isArray(meta?.savedReleases) ? (meta!.savedReleases as string[]) : [];
        const resolvedRelKeysFromIds = remoteRelIds
          .map((id) => trackMap.get(id)?.releaseKey)
          .filter((rk): rk is string => Boolean(rk));
        const allRemoteRelKeys = [...new Set([...remoteRelKeys, ...resolvedRelKeysFromIds])];
        const remoteHidden =
          meta?.hiddenTracks && typeof meta.hiddenTracks === 'object'
            ? (meta.hiddenTracks as Record<string, string[]>)
            : null;

        skipNextCloudPushRef.current = !isInitial;

        if (!isInitial) {
          setFavorites([...new Set(remoteFavs.filter((id) => !isRemovedBuiltinId(id)))]);
          setPlaylists(realRemotePlaylists);
          if (meta) {
            setFollowedArtists([...new Set(remoteFollowed)]);
            setSavedReleaseKeys(allRemoteRelKeys);
            if (remoteHidden) setHiddenTracks(remoteHidden);
          }
        } else {
          const tomb = (meta?.tombstones as Record<string, Record<string, number>> | undefined) || {};
          const delFav = tomb.favorites || {};
          const delPl = tomb.playlists || {};
          const delArt = tomb.artists || {};
          const delRel = tomb.releases || {};

          setFavorites((cur) => [...new Set([...cur, ...remoteFavs])].filter((id) => !isRemovedBuiltinId(id) && !delFav[id]));
          setPlaylists((cur) => {
            const merged = new Map<string, Playlist>();
            for (const pl of [...realRemotePlaylists, ...cur]) {
              if (!pl || typeof pl.id !== 'string' || pl.id === CLOUD_SYNC_META_ID || delPl[pl.id]) continue;
              const prev = merged.get(pl.id);
              merged.set(pl.id, prev ? { ...prev, ...pl, trackIds: [...new Set([...prev.trackIds, ...pl.trackIds])] } : pl);
            }
            return [...merged.values()];
          });
          setFollowedArtists((cur) => [...new Set([...cur, ...remoteFollowed])].filter((a) => a && !delArt[a]));
          setSavedReleaseKeys((cur) => [...new Set([...cur, ...allRemoteRelKeys])].filter((k) => k && !delRel[k]));
          if (remoteHidden) {
            setHiddenTracks((cur) => {
              const next: Record<string, string[]> = { ...cur };
              for (const [pid, ids] of Object.entries(remoteHidden)) {
                next[pid] = [...new Set([...(next[pid] || []), ...(Array.isArray(ids) ? ids : [])])];
              }
              return next;
            });
          }
        }
        if (remoteUpdatedAt) lastRemoteLibUpdatedRef.current = remoteUpdatedAt;
      }
      if (isInitial) setCloudReadyUserId(userId);
    };

    void pullLibrary(true);
    const timer = setInterval(() => {
      if (isOnlineRef.current) void pullLibrary(false);
    }, 12000);

    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [userId, localLoaded, trackMap, mergeTelegramLocalTracks]);

  useEffect(() => {
    if (!userId || !supabase || !cloudReady) return;
    if (skipNextCloudPushRef.current) {
      skipNextCloudPushRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      const savedRelIds = savedReleaseKeys
        .map((rk) => allTracks.find((t) => t.releaseKey === rk)?.id)
        .filter((id): id is string => Boolean(id));
      const cleanPlaylists = playlists.filter((p) => p && p.id !== CLOUD_SYNC_META_ID);
      const syncMeta = {
        id: CLOUD_SYNC_META_ID,
        kind: '__sync_meta__',
        name: '__sync_meta__',
        trackIds: [],
        v: 2,
        ...remoteMetaExtraRef.current,
        ecoConnected,
        appLanguage,
        followedArtists,
        savedReleases: savedRelIds,
        savedReleaseKeys,
        hiddenTracks,
        updatedAt: Date.now(),
      };
      const nowIso = new Date().toISOString();
      lastLocalLibPushRef.current = Date.now();
      lastRemoteLibUpdatedRef.current = nowIso;
      void supabase!
        .from('user_library')
        .upsert(
          {
            user_id: userId,
            favorites,
            playlists: [...cleanPlaylists, syncMeta],
            updated_at: nowIso,
          },
          { onConflict: 'user_id' }
        );
    }, 550);
    return () => clearTimeout(timer);
  }, [favorites, playlists, followedArtists, savedReleaseKeys, hiddenTracks, userId, cloudReady, allTracks, ecoConnected, appLanguage]);

  // =========================================================================
  // REAL CROSS-DEVICE STEVSMEDIA CONNECT (Supabase Realtime + BroadcastChannel)
  // =========================================================================
  const broadcastExclusiveWebClaim = useCallback(
    (trackMeta?: { id?: string; title?: string; artist?: string }) => {
      if (Platform.OS !== 'web' || typeof window === 'undefined') return;
      const payload = {
        type: 'playback_claim',
        sessionId: tabSessionIdRef.current,
        deviceId: localDeviceIdRef.current,
        deviceLabel: localDeviceLabel,
        trackId: trackMeta?.id || currentRef.current?.id || '',
        title: trackMeta?.title || currentRef.current?.title || '',
        artist: trackMeta?.artist || currentRef.current?.artist || '',
        ts: Date.now(),
      };
      try {
        exclusiveChannelRef.current?.postMessage(payload);
      } catch {}
      try {
        window.localStorage?.setItem('stevsmedia-exclusive-playback-claim-v1', JSON.stringify(payload));
      } catch {}
    },
    [localDeviceLabel]
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handleForeignClaim = (claim: { sessionId?: string; ts?: number }) => {
      if (!claim || !claim.sessionId || claim.sessionId === tabSessionIdRef.current) return;
      if ((Number(claim.ts) || Date.now()) < lastLocalClaimAtRef.current - 80) return;
      const wasPlaying = Boolean(statusRef.current.playing);
      try {
        player.pause();
      } catch {}
      try {
        document.querySelectorAll('audio').forEach((el) => {
          if (!el.paused) el.pause();
        });
      } catch {}
      if (wasPlaying) {
        showToast('Воспроизведение на другом устройстве');
      }
    };

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('stevsmedia-exclusive-playback-v1');
        exclusiveChannelRef.current = bc;
        bc.onmessage = (ev) => {
          if (ev?.data?.type === 'playback_claim') handleForeignClaim(ev.data);
        };
      }
    } catch {}

    const onStorage = (ev: StorageEvent) => {
      if (ev.key !== 'stevsmedia-exclusive-playback-claim-v1' || !ev.newValue) return;
      try {
        const parsed = JSON.parse(ev.newValue);
        if (parsed?.type === 'playback_claim') handleForeignClaim(parsed);
      } catch {}
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
      try {
        bc?.close();
      } catch {}
      if (exclusiveChannelRef.current === bc) exclusiveChannelRef.current = null;
    };
  }, [player, showToast]);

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
    broadcastExclusiveWebClaim();
  }, [localDeviceLabel, broadcastExclusiveWebClaim]);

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
        const now = Date.now();
        if (lastPlayLogRef.current.id !== track.id || now - lastPlayLogRef.current.ts > 15000) {
          lastPlayLogRef.current = { id: track.id, ts: now };
          setPlayLog((prev) => [
            ...prev.slice(-1499),
            { id: track.id, ts: now, dur: Math.max(30, Math.round(track.durationSec || 150)) },
          ]);
        }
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

  const setRecapStoriesEnabled = useCallback(
    (enabled: boolean) => {
      setRecapStoriesEnabledState(enabled);
      showToast(enabled ? 'Итоги для сторис включены' : 'Итоги для сторис выключены');
    },
    [showToast]
  );

  const isOnlineRef = useRef(isOnline);
  isOnlineRef.current = isOnline;
  const offlineTrackMapRef = useRef(offlineTrackMap);
  offlineTrackMapRef.current = offlineTrackMap;
  const localTracksRef = useRef(localTracks);
  localTracksRef.current = localTracks;
  const webOfflineBlobUrlsRef = useRef<Record<string, string>>({});

  const isTrackOffline = useCallback((trackId: string): boolean => {
    if (!trackId) return false;
    if (Boolean(offlineTrackMapRef.current[trackId])) return true;
    return localTracksRef.current.some((t) => t.id === trackId);
  }, []);

  const offlineTrackIds = useMemo(() => Object.keys(offlineTrackMap), [offlineTrackMap]);

  // Monitor browser online/offline state on PWA
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handleOffline = () => {
      setIsOnline(false);
      const cur = currentRef.current;
      if (cur && statusRef.current.playing && !isTrackOffline(cur.id)) {
        try {
          player.pause();
        } catch {}
        showToast(`Нет интернета — «${cur.title}» не скачан для офлайн.`);
      } else if (cur && statusRef.current.playing && isTrackOffline(cur.id)) {
        showToast(`Офлайн-режим: «${cur.title}» скачан и продолжает играть.`);
      } else {
        showToast('Офлайн-режим: доступны только скачанные треки.');
      }
    };
    const handleOnline = () => {
      setIsOnline(true);
      showToast('Интернет подключён — вся музыка снова доступна.');
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [isTrackOffline, player, showToast]);

  // Native Android & iOS online/offline reachability probe (detects Airplane Mode & network restore)
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let alive = true;
    const checkReachability = async () => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3200);
      try {
        const res = await fetch('https://stevsone.github.io/StevsMedia/icon.svg', {
          method: 'HEAD',
          signal: ctrl.signal,
        });
        clearTimeout(timer);
        if (!alive) return;
        const ok = Boolean(res.ok || res.status === 304 || res.status === 200);
        if (ok && !isOnlineRef.current) {
          setIsOnline(true);
          showToast('Интернет подключён — вся музыка снова доступна.');
        } else if (!ok && isOnlineRef.current) {
          setIsOnline(false);
        }
      } catch {
        clearTimeout(timer);
        if (!alive) return;
        if (isOnlineRef.current) {
          setIsOnline(false);
          const cur = currentRef.current;
          if (cur && statusRef.current.playing && !isTrackOffline(cur.id)) {
            try { player.pause(); } catch {}
            showToast('Офлайн-режим: доступны скачанные треки.');
          }
        }
      }
    };
    void checkReachability();
    const appSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') void checkReachability();
    });
    const iv = setInterval(() => void checkReachability(), 25000);
    return () => {
      alive = false;
      appSub.remove();
      clearInterval(iv);
    };
  }, [isTrackOffline, player, showToast]);

  const preloadedUrisRef = useRef<Set<string>>(new Set());

  const preloadTracks = useCallback((candidates: (MusicTrack | null | undefined)[]) => {
    if (!isOnlineRef.current) return;
    candidates.forEach((candidate) => {
      if (!candidate) return;
      const saved = offlineTrackMapRef.current[candidate.id];
      const uri =
        saved && Platform.OS !== 'web' && saved.startsWith('file://')
          ? saved
          : typeof candidate.source === 'string' && /^https?:\/\//i.test(candidate.source)
            ? candidate.source
            : '';
      if (!uri || preloadedUrisRef.current.has(uri)) return;
      if (preloadedUrisRef.current.size > 32) preloadedUrisRef.current.clear();
      preloadedUrisRef.current.add(uri);
      try {
        void preload(uri, { preferredForwardBufferDuration: 15 }).catch(() => {});
      } catch {}
    });
  }, []);

  const bootedPreloadRef = useRef(false);
  useEffect(() => {
    if (!localLoaded || !allTracks.length || bootedPreloadRef.current) return;
    bootedPreloadRef.current = true;
    const timer = setTimeout(() => {
      preloadTracks(allTracks.slice(0, 3));
    }, 650);
    return () => clearTimeout(timer);
  }, [localLoaded, allTracks, preloadTracks]);

  const getSyncPlayableSource = useCallback((track: MusicTrack): number | string | null => {
    const saved = offlineTrackMapRef.current[track.id];
    if (saved) {
      if (Platform.OS !== 'web' && saved.startsWith('file://')) {
        return saved;
      }
      if (Platform.OS === 'web' && saved.startsWith('cached:')) {
        if (webOfflineBlobUrlsRef.current[track.id]) {
          return webOfflineBlobUrlsRef.current[track.id];
        }
        return null;
      }
    }
    const rawSrc = track.source;
    if (typeof rawSrc === 'string') {
      const needsGlobalResolve =
        !rawSrc ||
        rawSrc.includes('/assets/audio/') ||
        rawSrc.includes('/audio/bones/') ||
        rawSrc.includes('/audio/qmiir/') ||
        ((track.style === 'Global Catalog' || track.style === 'Telegram') &&
          !rawSrc.includes('/api/music/stream') &&
          !rawSrc.includes('/api/audio/'));
      if (needsGlobalResolve && isOnlineRef.current) {
        const cachedBase = getCachedGlobalApiBase();
        if (cachedBase) {
          return buildGlobalStreamUrl(
            {
              id: /^(dz:|it:|au:)/i.test(track.id) ? track.id : '',
              title: track.title,
              artist: track.artist,
              duration: track.durationSec,
              previewUrl: rawSrc,
            },
            cachedBase
          );
        }
        return null;
      }
    }
    return rawSrc;
  }, []);

  const resolvePlayableSource = useCallback(async (track: MusicTrack): Promise<number | string> => {
    const saved = offlineTrackMapRef.current[track.id];
    if (saved) {
      if (Platform.OS !== 'web' && saved.startsWith('file://')) {
        return saved;
      }
      if (Platform.OS === 'web' && saved.startsWith('cached:')) {
        if (webOfflineBlobUrlsRef.current[track.id]) {
          return webOfflineBlobUrlsRef.current[track.id];
        }
        try {
          if (typeof caches !== 'undefined') {
            const cache = await caches.open(MOBILE_OFFLINE_CACHE_NAME);
            const resp = await cache.match(saved.slice('cached:'.length));
            if (resp) {
              const blob = await resp.blob();
              const url = URL.createObjectURL(blob);
              webOfflineBlobUrlsRef.current[track.id] = url;
              return url;
            }
          }
        } catch {}
      }
    }
    const rawSrc = track.source;
    if (typeof rawSrc === 'string') {
      const needsGlobalResolve =
        !rawSrc ||
        rawSrc.includes('/assets/audio/') ||
        rawSrc.includes('/audio/bones/') ||
        rawSrc.includes('/audio/qmiir/') ||
        ((track.style === 'Global Catalog' || track.style === 'Telegram') &&
          !rawSrc.includes('/api/music/stream') &&
          !rawSrc.includes('/api/audio/'));
      if (needsGlobalResolve && isOnlineRef.current) {
        const apiBase = getCachedGlobalApiBase() || (await resolveGlobalApiBase(ecoApiUrlRef.current));
        if (apiBase) {
          return buildGlobalStreamUrl(
            {
              id: /^(dz:|it:|au:)/i.test(track.id) ? track.id : '',
              title: track.title,
              artist: track.artist,
              duration: track.durationSec,
              previewUrl: rawSrc,
            },
            apiBase
          );
        }
      }
    }
    return rawSrc;
  }, []);

  const downloadSingleTrackOffline = useCallback(
    async (track: MusicTrack, silent = false): Promise<boolean> => {
      if (offlineTrackMapRef.current[track.id]) {
        if (!silent) showToast(`«${track.title}» уже скачан офлайн.`);
        return true;
      }
      if (!isOnlineRef.current) {
        if (!silent) showToast('Для скачивания нужно подключение к интернету.');
        return false;
      }
      if (typeof track.source !== 'string' || !/^https?:\/\//i.test(track.source)) {
        setOfflineTrackMap((prev) => ({ ...prev, [track.id]: String(track.source || 'local') }));
        if (!silent) showToast(`«${track.title}» доступен офлайн.`);
        return true;
      }
      setOfflineDownloadingIds((prev) => (prev.includes(track.id) ? prev : [...prev, track.id]));
      try {
        if (Platform.OS === 'web') {
          const resp = await fetch(track.source);
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          if (typeof caches !== 'undefined') {
            const cache = await caches.open(MOBILE_OFFLINE_CACHE_NAME);
            await cache.put(track.source, resp.clone());
          }
          const blob = await resp.blob();
          webOfflineBlobUrlsRef.current[track.id] = URL.createObjectURL(blob);
          setOfflineTrackMap((prev) => ({ ...prev, [track.id]: `cached:${track.source}` }));
        } else {
          const dir = `${FileSystem.documentDirectory ?? ''}offline/`;
          await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
          const safeId = track.id.replace(/[^a-zA-Z0-9_-]/g, '_');
          const localUri = `${dir}${safeId}.mp3`;
          const res = await FileSystem.downloadAsync(track.source, localUri);
          if (res.status < 200 || res.status >= 300) throw new Error(`HTTP ${res.status}`);
          setOfflineTrackMap((prev) => ({ ...prev, [track.id]: res.uri }));
        }
        if (!silent) showToast(`«${track.title}» скачан для офлайн.`);
        return true;
      } catch {
        if (!silent) showToast(`Не удалось скачать «${track.title}».`);
        return false;
      } finally {
        setOfflineDownloadingIds((prev) => prev.filter((x) => x !== track.id));
      }
    },
    [showToast]
  );

  const removeSingleTrackOffline = useCallback(
    async (track: MusicTrack, silent = false): Promise<void> => {
      const saved = offlineTrackMapRef.current[track.id];
      if (!saved) return;
      try {
        if (Platform.OS === 'web') {
          if (saved.startsWith('cached:') && typeof caches !== 'undefined') {
            const cache = await caches.open(MOBILE_OFFLINE_CACHE_NAME);
            await cache.delete(saved.slice('cached:'.length));
          }
          if (webOfflineBlobUrlsRef.current[track.id]) {
            URL.revokeObjectURL(webOfflineBlobUrlsRef.current[track.id]);
            delete webOfflineBlobUrlsRef.current[track.id];
          }
        } else if (saved.startsWith('file://')) {
          await FileSystem.deleteAsync(saved, { idempotent: true }).catch(() => {});
        }
      } catch {}
      setOfflineTrackMap((prev) => {
        const nextMap = { ...prev };
        delete nextMap[track.id];
        return nextMap;
      });
      if (!silent) showToast(`Офлайн-копия «${track.title}» удалена.`);
    },
    [showToast]
  );

  const toggleOfflineTrack = useCallback(
    async (track: MusicTrack) => {
      if (offlineTrackMapRef.current[track.id]) {
        await removeSingleTrackOffline(track);
      } else {
        await downloadSingleTrackOffline(track);
      }
    },
    [downloadSingleTrackOffline, removeSingleTrackOffline]
  );

  const toggleOfflineCollection = useCallback(
    async (items: MusicTrack[]) => {
      if (!items.length) {
        showToast('Нет треков для скачивания.');
        return;
      }
      const allSaved = items.every((t) => Boolean(offlineTrackMapRef.current[t.id]));
      if (allSaved) {
        for (const t of items) {
          await removeSingleTrackOffline(t, true);
        }
        showToast(`Удалено из офлайн-доступа: ${items.length}`);
        return;
      }
      if (!isOnlineRef.current) {
        showToast('Для скачивания нужно подключение к интернету.');
        return;
      }
      const missing = items.filter((t) => !offlineTrackMapRef.current[t.id]);
      showToast(`Скачиваю офлайн (${missing.length})…`);
      let ok = 0;
      for (const t of missing) {
        if (!isOnlineRef.current) break;
        if (await downloadSingleTrackOffline(t, true)) ok++;
      }
      showToast(`Скачано для офлайн: ${ok}/${missing.length}`);
    },
    [downloadSingleTrackOffline, removeSingleTrackOffline, showToast]
  );

  // Personalized Zero-Repeat Weekly Discoveries (Mon 00:00 ET) & Release Radar (Wed 00:00)
  useEffect(() => {
    const timer = setInterval(() => {
      const nextKey = getUsWeeklyClockMobile().weekKey;
      setWeeklyClockTick((prev) => {
        if (prev !== nextKey) {
          showToast('Открытия недели обновились! Новые треки без повторов уже ждут.');
          return nextKey;
        }
        return prev;
      });
      const nextRadarKey = getRadarWeeklyClockMobile().weekKey;
      setRadarClockTick((prev) => {
        if (prev !== nextRadarKey) {
          showToast('Радар новинок обновился! 20 свежих треков без повторов.');
          return nextRadarKey;
        }
        return prev;
      });
    }, 60000);
    return () => clearInterval(timer);
  }, [showToast]);

  const weeklyUserKey = useMemo(
    () => (userId || localProfile?.email || 'guest').trim().toLowerCase() || 'guest',
    [userId, localProfile?.email]
  );

  const hasMusicalInterests = useMemo(
    () =>
      favorites.length > 0 ||
      recentIds.length > 0 ||
      followedArtists.length > 0 ||
      playlists.some((p) => p.trackIds.length > 0) ||
      searchHistory.length > 0,
    [favorites.length, recentIds.length, followedArtists.length, playlists, searchHistory.length]
  );

  // Ensure current week's zero-repeat personalized selection is generated & persisted per user
  useEffect(() => {
    if (!localLoaded) return;
    const clock = getUsWeeklyClockMobile();
    const cur = weeklyByUser[weeklyUserKey];
    if (cur?.globalSynced && cur.weekKey === clock.weekKey && cur.trackIds.length > 0) {
      return;
    }
    const catalogIds = new Set(allTracks.map((t) => t.id));
    const validSeen = (cur?.seenTrackIds || []).filter((id) => catalogIds.has(id));
    const targetSize = 30;
    const priorSeenSet = new Set(validSeen);

    const existingValidIds =
      cur && cur.weekKey === clock.weekKey
        ? cur.trackIds.filter((id) => catalogIds.has(id))
        : [];
    const existingSet = new Set(existingValidIds);
    const remainingUnseen = allTracks.filter((t) => !priorSeenSet.has(t.id) && !existingSet.has(t.id));

    if (existingValidIds.length >= targetSize) {
      return;
    }
    if (existingValidIds.length > 0 && remainingUnseen.length === 0) {
      return;
    }

    if (existingValidIds.length === 0 && !hasMusicalInterests) {
      if (!cur || cur.weekKey !== clock.weekKey || cur.trackIds.length > 0) {
        setWeeklyByUser((prev) => ({
          ...prev,
          [weeklyUserKey]: { weekKey: clock.weekKey, trackIds: [], seenTrackIds: validSeen, generatedAt: Date.now() },
        }));
      }
      return;
    }

    const candidates = existingValidIds.length > 0 ? remainingUnseen : allTracks.filter((t) => !priorSeenSet.has(t.id));
    if (!candidates.length) {
      if (!cur || cur.weekKey !== clock.weekKey || cur.trackIds.length > 0) {
        setWeeklyByUser((prev) => ({
          ...prev,
          [weeklyUserKey]: { weekKey: clock.weekKey, trackIds: [], seenTrackIds: validSeen, generatedAt: Date.now() },
        }));
      }
      return;
    }

    const artistWeights = new Map<string, number>();
    const styleWeights = new Map<string, number>();
    const albumWeights = new Map<string, number>();
    const years: number[] = [];
    const bump = (map: Map<string, number>, key: string, w: number) => {
      const k = key.trim().toLowerCase();
      if (k) map.set(k, (map.get(k) || 0) + w);
    };
    const ingest = (t: MusicTrack | undefined, w: number) => {
      if (!t) return;
      t.artist.split(/,\s*/).forEach((a) => bump(artistWeights, a, w));
      if (t.style) t.style.split(/[;,/|]/).forEach((s) => bump(styleWeights, s, w * 0.65));
      if (t.releaseTitle || t.album) bump(albumWeights, t.releaseTitle || t.album, w * 0.45);
      if (t.year && t.year > 1990) years.push(t.year);
    };
    followedArtists.forEach((a) => bump(artistWeights, a, 7));
    favorites.forEach((id) => ingest(trackMap.get(id), 4.5));
    playlists.forEach((p) => p.trackIds.forEach((id) => ingest(trackMap.get(id), 3.2)));
    recentIds.forEach((id, idx) => ingest(trackMap.get(id), Math.max(1.2, 3.6 - idx * 0.12)));
    searchHistory.forEach((item) => {
      if (item.type === 'artist') bump(artistWeights, item.id, 2.5);
      else if (item.type === 'track') ingest(trackMap.get(item.id), 1.8);
    });
    const avgYear = years.length ? years.reduce((s, y) => s + y, 0) / years.length : 0;
    const favSet = new Set(favorites);
    const recentTopSet = new Set(recentIds.slice(0, 6));

    const scored = candidates
      .map((t) => {
        let score = weeklyHashMobile(`${weeklyUserKey}::${clock.weekKey}::${t.id}`) * 3.2;
        t.artist.split(/,\s*/).forEach((a) => {
          score += artistWeights.get(a.trim().toLowerCase()) || 0;
        });
        if (t.style) {
          t.style.split(/[;,/|]/).forEach((s) => {
            score += styleWeights.get(s.trim().toLowerCase()) || 0;
          });
        }
        score += albumWeights.get((t.releaseTitle || t.album).trim().toLowerCase()) || 0;
        if (avgYear && t.year && t.year > 1990 && Math.abs(t.year - avgYear) <= 3) score += 1.8;
        if (!favSet.has(t.id)) score += 2.4;
        if (!recentTopSet.has(t.id)) score += 1.8;
        return { track: t, score };
      })
      .sort((a, b) => b.score - a.score);

    const needed = Math.max(0, targetSize - existingValidIds.length);
    const extraIds = scored.slice(0, Math.min(needed, scored.length)).map((x) => x.track.id);
    const pickedIds = [...existingValidIds, ...extraIds];
    const updatedSeen = [...new Set([...validSeen, ...pickedIds])];
    setWeeklyByUser((prev) => ({
      ...prev,
      [weeklyUserKey]: {
        weekKey: clock.weekKey,
        trackIds: pickedIds,
        seenTrackIds: updatedSeen,
        generatedAt: cur?.weekKey === clock.weekKey && cur.generatedAt ? cur.generatedAt : Date.now(),
      },
    }));
  }, [
    localLoaded,
    weeklyClockTick,
    weeklyUserKey,
    weeklyByUser,
    hasMusicalInterests,
    allTracks,
    trackMap,
    favorites,
    recentIds,
    followedArtists,
    playlists,
    searchHistory,
  ]);

  const weeklyMeta = useMemo(() => {
    const clock = getUsWeeklyClockMobile();
    const cur = weeklyByUser[weeklyUserKey];
    const items = (cur?.weekKey === clock.weekKey ? cur.trackIds : [])
      .map((id) => trackMap.get(id))
      .filter((t): t is MusicTrack => Boolean(t));
    const seenCount = cur?.seenTrackIds?.length || 0;
    const needsInterests = !hasMusicalInterests && items.length === 0;
    const exhausted = hasMusicalInterests && items.length === 0 && seenCount > 0;
    return {
      weeklyTracks: items,
      weeklyResetLabel: clock.label,
      weeklyNeedsInterests: needsInterests,
      weeklyExhausted: exhausted,
      weeklySeenCount: seenCount,
    };
  }, [weeklyByUser, weeklyUserKey, weeklyClockTick, trackMap, hasMusicalInterests]);

  // Release Radar: 20 fresh tracks, updates every Wednesday at 00:00, STRICT zero-repeat per user
  useEffect(() => {
    if (!localLoaded) return;
    const clock = getRadarWeeklyClockMobile();
    const cur = radarByUser[weeklyUserKey];
    if (cur?.globalSynced && cur.weekKey === clock.weekKey && cur.trackIds.length > 0) {
      return;
    }
    const catalogIds = new Set(allTracks.map((t) => t.id));
    const validSeen = (cur?.seenTrackIds || []).filter((id) => catalogIds.has(id));
    const targetSize = 20;
    const priorSeenSet = new Set(validSeen);

    const existingValidIds =
      cur && cur.weekKey === clock.weekKey
        ? cur.trackIds.filter((id) => catalogIds.has(id))
        : [];
    const existingSet = new Set(existingValidIds);
    const remainingUnseen = allTracks.filter((t) => !priorSeenSet.has(t.id) && !existingSet.has(t.id));

    if (existingValidIds.length >= targetSize) return;
    if (existingValidIds.length > 0 && remainingUnseen.length === 0) return;

    const candidates = existingValidIds.length > 0 ? remainingUnseen : allTracks.filter((t) => !priorSeenSet.has(t.id));
    if (!candidates.length) {
      if (!cur || cur.weekKey !== clock.weekKey || cur.trackIds.length > 0) {
        setRadarByUser((prev) => ({
          ...prev,
          [weeklyUserKey]: { weekKey: clock.weekKey, trackIds: [], seenTrackIds: validSeen, generatedAt: Date.now() },
        }));
      }
      return;
    }

    const weeklyCurIds = new Set(weeklyByUser[weeklyUserKey]?.trackIds || []);
    const followedSet = new Set(followedArtists.map((a) => a.toLowerCase()));
    const favSet = new Set(favorites);
    const artistWeights = new Map<string, number>();
    followedArtists.forEach((a) => artistWeights.set(a.toLowerCase(), 7));
    favorites.forEach((id) => {
      const t = trackMap.get(id);
      if (t) t.artist.split(/,\s*/).forEach((a) => artistWeights.set(a.toLowerCase(), (artistWeights.get(a.toLowerCase()) || 0) + 3));
    });
    recentIds.slice(0, 12).forEach((id) => {
      const t = trackMap.get(id);
      if (t) t.artist.split(/,\s*/).forEach((a) => artistWeights.set(a.toLowerCase(), (artistWeights.get(a.toLowerCase()) || 0) + 2));
    });

    const scored = candidates
      .map((t) => {
        let score = weeklyHashMobile(`radar::${weeklyUserKey}::${clock.weekKey}::${t.id}`) * 3.5;
        const yr = Number(t.year) || 2020;
        if (yr >= 2026) score += 9;
        else if (yr >= 2025) score += 6.5;
        else if (yr >= 2023) score += 3.5;
        t.artist.split(/,\s*/).forEach((a) => {
          const low = a.trim().toLowerCase();
          if (followedSet.has(low)) score += 6;
          score += artistWeights.get(low) || 0;
        });
        if (!favSet.has(t.id)) score += 2.2;
        if (!weeklyCurIds.has(t.id)) score += 3.0;
        return { track: t, score };
      })
      .sort((a, b) => b.score - a.score);

    const needed = Math.max(0, targetSize - existingValidIds.length);
    const extraIds = scored.slice(0, Math.min(needed, scored.length)).map((x) => x.track.id);
    const pickedIds = [...existingValidIds, ...extraIds];
    const updatedSeen = [...new Set([...validSeen, ...pickedIds])];

    setRadarByUser((prev) => ({
      ...prev,
      [weeklyUserKey]: {
        weekKey: clock.weekKey,
        trackIds: pickedIds,
        seenTrackIds: updatedSeen,
        generatedAt: cur?.weekKey === clock.weekKey && cur.generatedAt ? cur.generatedAt : Date.now(),
      },
    }));
  }, [
    localLoaded,
    radarClockTick,
    weeklyUserKey,
    radarByUser,
    weeklyByUser,
    allTracks,
    trackMap,
    favorites,
    recentIds,
    followedArtists,
  ]);

  const radarMeta = useMemo(() => {
    const clock = getRadarWeeklyClockMobile();
    const cur = radarByUser[weeklyUserKey];
    const items = (cur?.weekKey === clock.weekKey ? cur.trackIds : [])
      .map((id) => trackMap.get(id))
      .filter((t): t is MusicTrack => Boolean(t));
    const seenCount = cur?.seenTrackIds?.length || 0;
    const exhausted = items.length === 0 && seenCount > 0;
    return {
      radarTracks: items,
      radarResetLabel: clock.label,
      radarExhausted: exhausted,
      radarSeenCount: seenCount,
    };
  }, [radarByUser, weeklyUserKey, radarClockTick, trackMap]);

  const globalRecSyncedRef = useRef<string>('');
  useEffect(() => {
    if (!localLoaded || !isOnlineRef.current) return;
    const wClock = getUsWeeklyClockMobile();
    const rClock = getRadarWeeklyClockMobile();
    const wCur = weeklyByUser[weeklyUserKey];
    const rCur = radarByUser[weeklyUserKey];
    const wReady = Boolean(wCur?.globalSynced && wCur.weekKey === wClock.weekKey && wCur.trackIds.length >= 15);
    const rReady = Boolean(rCur?.globalSynced && rCur.weekKey === rClock.weekKey && rCur.trackIds.length >= 10);
    if (wReady && rReady) return;
    const runKey = `${weeklyUserKey}::${wClock.weekKey}::${rClock.weekKey}`;
    if (globalRecSyncedRef.current === runKey) return;
    globalRecSyncedRef.current = runKey;

    const normKey = (t: MusicTrack | undefined) => {
      if (!t) return '';
      const a = t.artist.split(/,\s*/)[0].toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '').trim();
      const tt = t.title.replace(/\s*[\[(][^\])]+[\])]/g, '').toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '').trim();
      return a && tt ? `${a}::${tt}` : '';
    };

    const weights = new Map<string, number>();
    const bumpA = (name: string, w: number) => {
      const k = name.trim();
      if (k) weights.set(k, (weights.get(k) || 0) + w);
    };
    followedArtists.forEach((a) => bumpA(a, 7));
    favorites.forEach((id) => {
      const tr = trackMap.get(id);
      if (tr) tr.artist.split(/,\s*/).forEach((a) => bumpA(a, 4));
    });
    recentIds.slice(0, 15).forEach((id) => {
      const tr = trackMap.get(id);
      if (tr) tr.artist.split(/,\s*/).forEach((a) => bumpA(a, 2.5));
    });
    const seedArtists = [...weights.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]).slice(0, 8);

    let cancelled = false;
    void (async () => {
      let weeklyActiveTracks: MusicTrack[] = [];
      if (!wReady) {
        const excludeIds = [...new Set(wCur?.seenTrackIds || [])].slice(-4000);
        const excludeKeys = [
          ...new Set([
            ...(wCur?.seenKeys || []),
            ...(wCur?.seenTrackIds || []).map((id) => normKey(trackMap.get(id))).filter(Boolean),
          ]),
        ].slice(-4000);
        const wTracks = await fetchGlobalRecommendations(
          { mode: 'weekly', seedArtists, excludeIds, excludeKeys, limit: 30 },
          ecoApiUrlRef.current
        );
        if (!cancelled && wTracks.length) {
          weeklyActiveTracks = wTracks;
          registerGlobalTracks(wTracks);
          const ids = wTracks.map((t) => t.id);
          const keys = wTracks.map(normKey).filter(Boolean);
          setWeeklyByUser((prev) => {
            const p = prev[weeklyUserKey];
            return {
              ...prev,
              [weeklyUserKey]: {
                weekKey: wClock.weekKey,
                trackIds: ids,
                seenTrackIds: [...new Set([...(p?.seenTrackIds || []), ...ids])].slice(-5000),
                seenKeys: [...new Set([...(p?.seenKeys || []), ...keys])].slice(-5000),
                globalSynced: true,
                generatedAt: Date.now(),
              },
            };
          });
        }
      } else {
        weeklyActiveTracks = (wCur?.trackIds || []).map((id) => trackMap.get(id)).filter((t): t is MusicTrack => Boolean(t));
      }

      if (!cancelled && !rReady) {
        const wIds = weeklyActiveTracks.map((t) => t.id);
        const wKeys = weeklyActiveTracks.map(normKey).filter(Boolean);
        const excludeIds = [...new Set([...(rCur?.seenTrackIds || []), ...wIds])].slice(-4000);
        const excludeKeys = [
          ...new Set([
            ...(rCur?.seenKeys || []),
            ...wKeys,
            ...(rCur?.seenTrackIds || []).map((id) => normKey(trackMap.get(id))).filter(Boolean),
          ]),
        ].slice(-4000);
        const rTracks = await fetchGlobalRecommendations(
          { mode: 'radar', seedArtists, excludeIds, excludeKeys, limit: 20 },
          ecoApiUrlRef.current
        );
        if (!cancelled && rTracks.length) {
          registerGlobalTracks(rTracks);
          const ids = rTracks.map((t) => t.id);
          const keys = rTracks.map(normKey).filter(Boolean);
          setRadarByUser((prev) => {
            const p = prev[weeklyUserKey];
            return {
              ...prev,
              [weeklyUserKey]: {
                weekKey: rClock.weekKey,
                trackIds: ids,
                seenTrackIds: [...new Set([...(p?.seenTrackIds || []), ...ids])].slice(-5000),
                seenKeys: [...new Set([...(p?.seenKeys || []), ...keys])].slice(-5000),
                globalSynced: true,
                generatedAt: Date.now(),
              },
            };
          });
        }
      }
    })();
    return () => { cancelled = true; };
  }, [
    localLoaded,
    weeklyUserKey,
    weeklyClockTick,
    radarClockTick,
    weeklyByUser,
    radarByUser,
    followedArtists,
    favorites,
    recentIds,
    trackMap,
    registerGlobalTracks,
  ]);

  const loadAndPlay = useCallback(
    (track: MusicTrack, startAt?: number, autoplay = true, skipPush = false) => {
      if (!skipPush && !isOnlineRef.current && !isTrackOffline(track.id)) {
        intendedPlayingRef.current = false;
        try {
          player.pause();
        } catch {}
        showToast(`Нет интернета. Скачай «${track.title}» заранее для офлайн-прослушивания.`);
        return;
      }
      const seq = ++playSeqRef.current;
      intendedPlayingRef.current = Boolean(autoplay);
      autoAdvancedRef.current = '';
      lastTrackReplaceAtRef.current = Date.now();
      setCurrentId(track.id);
      recordTrackStart(track);
      claimLocalPlayback();

      const applyResolvedSource = (resolvedSource: number | string, isFallbackAttempt = false) => {
        if (seq !== playSeqRef.current || !resolvedSource) return;
        lastTrackReplaceAtRef.current = Date.now();
        if (Platform.OS !== 'web') {
          try {
            void setAudioModeAsync({
              playsInSilentMode: true,
              shouldPlayInBackground: true,
              interruptionMode: 'doNotMix',
            }).catch(() => {});
          } catch {}
          try {
            player.setActiveForLockScreen(true, {
              title: track.title,
              artist: track.artist,
              albumTitle: track.releaseTitle || track.album,
            });
          } catch {}
        }
        player.replace(resolvedSource);
        try {
          player.volume = volumeRef.current;
        } catch {}
        try {
          const rate = track.playbackRate || 1;
          if (typeof (player as unknown as { setPlaybackRate?: (r: number, q?: string) => void }).setPlaybackRate === 'function') {
            (player as unknown as { setPlaybackRate: (r: number, q?: string) => void }).setPlaybackRate(rate, 'low');
          }
        } catch {}
        if (typeof startAt === 'number' && startAt > 0) {
          setTimeout(() => {
            if (seq !== playSeqRef.current) return;
            try {
              void player.seekTo(startAt * (track.playbackRate || 1));
            } catch {}
          }, 220);
        }
        if (autoplay) {
          intendedPlayingRef.current = true;
          try {
            player.play();
          } catch {}
          // Auto-recover via Global Music Aggregator if a local test file was deleted or codec failed
          if (!isFallbackAttempt && isOnlineRef.current && (track.title || track.artist)) {
            setTimeout(() => {
              if (seq !== playSeqRef.current || !intendedPlayingRef.current) return;
              if (statusRef.current.playing || (statusRef.current.duration ?? 0) > 0) return;
              void resolveGlobalApiBase(ecoApiUrlRef.current, true).then((apiBase) => {
                if (!apiBase || seq !== playSeqRef.current || statusRef.current.playing) return;
                const alreadyStream = typeof resolvedSource === 'string' && resolvedSource.includes('/api/music/stream');
                const nextUrl = buildGlobalStreamUrl(
                  {
                    id: /^(dz:|it:|au:)/i.test(track.id) ? track.id : '',
                    title: track.title,
                    artist: track.artist,
                    duration: track.durationSec,
                  },
                  apiBase,
                  alreadyStream ? 'mp3' : undefined
                );
                if (nextUrl && nextUrl !== resolvedSource) {
                  applyResolvedSource(nextUrl, true);
                }
              });
            }, 2600);
          }
        } else {
          intendedPlayingRef.current = false;
          try {
            player.pause();
          } catch {}
        }
      };

      const syncSource = getSyncPlayableSource(track);
      if (syncSource !== null) {
        applyResolvedSource(syncSource);
      } else {
        void resolvePlayableSource(track).then((resolvedSource) => {
          applyResolvedSource(resolvedSource);
        });
      }

      if (!skipPush) {
        void pushLocalPlayback(true, {
          track,
          isPlaying: autoplay,
          positionSec: typeof startAt === 'number' ? startAt : 0,
        });
      }
    },
    [player, recordTrackStart, claimLocalPlayback, pushLocalPlayback, isTrackOffline, getSyncPlayableSource, resolvePlayableSource, showToast]
  );

  const pickSmartTasteTracks = useCallback(
    (excludeIds: Set<string>, anchorTrack: MusicTrack | null, limit = 16): MusicTrack[] => {
      const poolAll = allTracks.filter((t) => isOnlineRef.current || isTrackOffline(t.id));
      if (!poolAll.length) return [];
      const favSet = new Set(favorites);
      const favArtists = new Set<string>();
      const favStyles = new Set<string>();
      for (const fid of favorites) {
        const ft = trackMap.get(fid);
        if (!ft) continue;
        if (ft.style) favStyles.add(ft.style);
        ft.artist.split(/,\s*/).forEach((n) => {
          const c = n.trim().toLowerCase();
          if (c) favArtists.add(c);
        });
      }
      for (const fn of followedArtists) {
        const c = fn.trim().toLowerCase();
        if (c) favArtists.add(c);
      }
      const anchorArtists = new Set(
        (anchorTrack?.artist || '')
          .split(/,\s*/)
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      );
      const anchorStyle = anchorTrack?.style || '';
      let pool = poolAll.filter((t) => !excludeIds.has(t.id) && t.id !== currentRef.current?.id);
      if (!pool.length) pool = poolAll.filter((t) => t.id !== currentRef.current?.id);
      if (!pool.length) return [];
      const scored = pool.map((t) => {
        let score = Math.random() * 2.6;
        const creators = t.artist
          .split(/,\s*/)
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        if (favSet.has(t.id)) score += 2.4;
        if (creators.some((c) => favArtists.has(c))) score += 2.0;
        if (anchorStyle && t.style === anchorStyle) score += 1.5;
        if (creators.some((c) => anchorArtists.has(c))) score += 1.1;
        if (t.style && favStyles.has(t.style)) score += 1.2;
        return { t, score };
      });
      scored.sort((a, b) => b.score - a.score);
      const topSlice = scored.slice(0, Math.max(limit * 2, 24));
      for (let i = topSlice.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [topSlice[i], topSlice[j]] = [topSlice[j], topSlice[i]];
      }
      return topSlice.slice(0, limit).map((x) => x.t);
    },
    [allTracks, favorites, followedArtists, trackMap, isTrackOffline]
  );

  const play = useCallback(
    (
      track: MusicTrack,
      sourceQueue: MusicTrack[] = allTracks,
      options?: { startAt?: number; autoplay?: boolean; _fromConnect?: boolean }
    ) => {
      if (track.explicit && !explicitEnabledRef.current && !options?._fromConnect) {
        showToast('Трек скрыт настройкой «Контент для взрослых (Explicit)»');
        return;
      }
      if (!options?._fromConnect && !requireAuth({ track, action: 'play' })) return;
      if (!options?._fromConnect && !isOnlineRef.current && !isTrackOffline(track.id)) {
        showToast(`Нет интернета. Скачай «${track.title}» заранее для офлайн-прослушивания.`);
        return;
      }
      let list = sourceQueue.length ? [...sourceQueue] : [track];
      if (!list.some((item) => item.id === track.id)) list = [track, ...list];
      queueBaseRef.current = [...list];
      if (shuffleMode === 2 && !options?._fromConnect) {
        const recCount = Math.max(8, Math.min(18, Math.ceil(list.length * 0.6)));
        const similar = pickSmartTasteTracks(new Set(list.map((y) => y.id)), track, recCount);
        list = [...list, ...similar];
      }
      let activeIdx = 0;
      if (shuffleMode > 0 && !options?._fromConnect) {
        const rest = list.filter((item) => item.id !== track.id).sort(() => Math.random() - 0.5);
        list = [track, ...rest];
        setQueue(list);
        setQueueIndex(0);
      } else {
        const idx = list.findIndex((item) => item.id === track.id);
        activeIdx = idx >= 0 ? idx : 0;
        setQueue(list);
        setQueueIndex(activeIdx);
      }
      if (track.style === 'Global Catalog') {
        registerGlobalTracks([track]);
      }
      loadAndPlay(track, options?.startAt, options?.autoplay ?? true, Boolean(options?._fromConnect));
      const nextTrack = list[activeIdx + 1];
      if (nextTrack?.style === 'Global Catalog') {
        prefetchGlobalTrackStream(nextTrack, ecoApiUrlRef.current);
      } else {
        preloadTracks([list[activeIdx + 1], list[activeIdx + 2]]);
      }
    },
    [allTracks, shuffleMode, pickSmartTasteTracks, loadAndPlay, preloadTracks, requireAuth, isTrackOffline, showToast, registerGlobalTracks]
  );

  const next = useCallback(
    (direction = 1) => {
      if (!requireAuth({ track: currentRef.current, action: 'play' })) return;
      if (isRemoteControllingRef.current) {
        void sendRemoteCommand(direction < 0 ? 'prev' : 'next');
        return;
      }
      let q = queueRef.current;
      if (!q.length) return;
      if (direction < 0 && (statusRef.current.currentTime ?? 0) > 3) {
        try {
          void player.seekTo(0);
        } catch {}
        void pushLocalPlayback(true, { positionSec: 0 });
        return;
      }
      const step = direction < 0 ? -1 : 1;
      let cand = queueIndexRef.current;
      for (let tries = 0; tries < q.length + 12; tries++) {
        cand += step;
        if (cand < 0) {
          if (repeatModeRef.current === 2) cand = q.length - 1;
          else {
            try {
              void player.seekTo(0);
            } catch {}
            return;
          }
        }
        if (cand >= q.length) {
          if (autoplaySimilarRef.current || shuffleModeRef.current === 2) {
            const recentExclude = new Set(q.slice(-Math.min(q.length, 45)).map((x) => x.id));
            const fresh = pickSmartTasteTracks(recentExclude, currentRef.current, 12);
            if (fresh.length) {
              q = [...q, ...fresh];
              queueRef.current = q;
              setQueue(q);
            } else if (repeatModeRef.current === 2) {
              cand = 0;
            } else {
              player.pause();
              void pushLocalPlayback(true, { isPlaying: false });
              return;
            }
          } else if (repeatModeRef.current === 2) {
            cand = 0;
          } else {
            player.pause();
            void pushLocalPlayback(true, { isPlaying: false });
            return;
          }
        }
        if (q[cand] && (isOnlineRef.current || isTrackOffline(q[cand].id))) {
          setQueueIndex(cand);
          loadAndPlay(q[cand]);
          preloadTracks([q[cand + 1], q[cand + 2]]);
          return;
        }
      }
      player.pause();
      showToast('Нет интернета — в очереди нет скачанных треков.');
    },
    [player, loadAndPlay, preloadTracks, pickSmartTasteTracks, requireAuth, sendRemoteCommand, pushLocalPlayback, isTrackOffline, showToast]
  );

  const handleRemotePlaybackRow = useCallback(
    (row: RemotePlaybackRow | null) => {
      if (!row || !isAuthenticatedRef.current) return;
      const myId = localDeviceIdRef.current;

      // Ignore stale remote reads within 10s of our own local playback claim on this phone
      if (row.active_device_id !== myId && Date.now() - lastLocalClaimAtRef.current < 10000) {
        return;
      }

      const rowUpdatedMs = Date.parse(row.updated_at || row.position_updated_at || '');
      const otherIsOnline =
        row.active_device_id !== myId &&
        onlineDeviceRowsRef.current.some((d) => d.device_id === row.active_device_id);
      const isFreshTakeover =
        row.active_device_id !== myId &&
        otherIsOnline &&
        Boolean(row.is_playing) &&
        Number.isFinite(rowUpdatedMs) &&
        rowUpdatedMs > lastLocalClaimAtRef.current + 3500 &&
        Date.now() - rowUpdatedMs < 25000;

      // Never let a paused/offline/stale remote row interrupt active local playback on this device!
      if (row.active_device_id !== myId && (statusRef.current.playing || intendedPlayingRef.current) && !isFreshTakeover) {
        void pushLocalPlayback(true, { isPlaying: true });
        return;
      }
      // If another device isn't even online or playing and we have a local track loaded, ignore stale remote metadata
      if (row.active_device_id !== myId && !otherIsOnline && !row.is_playing && currentRef.current) {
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
              intendedPlayingRef.current = false;
              player.pause();
              void pushLocalPlayback(true, { isPlaying: false });
            } else if (currentRef.current) {
              intendedPlayingRef.current = true;
              player.play();
              void pushLocalPlayback(true, { isPlaying: true });
            }
          } else if (cmd === 'pause') {
            intendedPlayingRef.current = false;
            player.pause();
            void pushLocalPlayback(true, { isPlaying: false });
          } else if (cmd === 'play') {
            intendedPlayingRef.current = true;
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
        } else if (prevActive && prevActive !== myId && row.track_id && !currentRef.current) {
          const found = trackMap.get(row.track_id);
          const pos = interpolatedPosition(row);
          if (found) {
            play(found, allTracks, { startAt: pos, autoplay: Boolean(row.is_playing), _fromConnect: true });
          }
        }
        return;
      }

      // CASE 2: ANOTHER online device actively claimed playback -> pause local audio & mirror
      const wasPlayingLocally = Boolean(statusRef.current.playing || intendedPlayingRef.current);
      if (isFreshTakeover && wasPlayingLocally) {
        intendedPlayingRef.current = false;
        try {
          player.pause();
        } catch {}
        showToast('Воспроизведение на другом устройстве');
      }
      if (otherIsOnline && row.track_id && !statusRef.current.playing) {
        setCurrentId(row.track_id);
        setRemotePosSec(interpolatedPosition(row));
      }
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
        const cutoff = Date.now() - 14 * 86400 * 1000;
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

    const presenceTimer = setInterval(() => void sendPresence(), 15000);
    const pollTimer = setInterval(() => void fetchConnectState(), 6000);

    const appSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void sendPresence();
        void fetchConnectState();
      }
    });

    return () => {
      clearInterval(presenceTimer);
      clearInterval(pollTimer);
      appSub.remove();
      void supabase?.removeChannel(channel);
    };
  }, [userId, localDeviceId, sendPresence, fetchConnectState, handleRemotePlaybackRow]);

  // Unified Backend Multi-Device Heartbeat (syncs iPhone/Android + MacBook + Browser + Telegram for BOTH Google & Resend Gmail OTP accounts!)
  useEffect(() => {
    const email = (localProfile?.email || '').trim().toLowerCase();
    const uid = userId || '';
    const tgId = ecoTgUser?.id ? String(ecoTgUser.id) : '';
    if (!uid && !email && !tgId) {
      setBackendDevices([]);
      return;
    }
    let alive = true;
    const syncOnce = async () => {
      try {
        const base = await resolveGlobalApiBase(ecoApiUrl);
        if (!base || !alive) return;
        const r = await fetch(`${base}/api/devices/heartbeat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: uid,
            email,
            tgId,
            deviceId: localDeviceIdRef.current,
            label: localDeviceLabel,
            kind: 'mobile',
            platform: Platform.OS,
            isPlaying: Boolean(statusRef.current.playing),
            trackTitle: currentRef.current?.title || '',
          }),
        });
        if (!r.ok || !alive) return;
        const d = await r.json().catch(() => null);
        if (d?.ok && Array.isArray(d.devices) && alive) {
          setBackendDevices(d.devices);
        }
      } catch {}
    };
    void syncOnce();
    const timer = setInterval(() => void syncOnce(), 25000);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void syncOnce();
    });
    return () => {
      alive = false;
      clearInterval(timer);
      sub.remove();
    };
  }, [userId, localProfile?.email, ecoTgUser?.id, ecoApiUrl, localDeviceLabel]);

  // Smooth 500ms remote progress ticker when controlling MacBook / Web
  useEffect(() => {
    if (!isRemoteControlling || !remoteState?.is_playing) return;
    const timer = setInterval(() => {
      setRemotePosSec(interpolatedPosition(remoteStateRef.current));
    }, 500);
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

  // Crossfade & guarded auto-advance next track (prevents Android ExoPlayer mid-track cutoffs)
  useEffect(() => {
    if (!current || isRemoteControlling) return;
    const msSinceReplace = Date.now() - lastTrackReplaceAtRef.current;
    const rawDur = status.duration ?? 0;
    const rawCur = status.currentTime ?? 0;

    if (status.didJustFinish && msSinceReplace > 2500) {
      const endKey = `${current.id}:${queueIndex}:fin`;
      if (autoAdvancedRef.current !== endKey) {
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
      return;
    }

    if (!status.playing || msSinceReplace < 2500 || rawDur < 5 || rawCur < 1.5) return;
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
    status.didJustFinish,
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
      setListeningActivity((prev) => ({
        ...prev,
        privateSessionUntil: enabled ? Date.now() + 6 * 3600 * 1000 : null,
      }));
      showToast(enabled ? 'Приватный режим включён (на 6 часов)' : 'Приватный режим выключен');
    },
    [showToast]
  );

  const togglePrivateSession6h = useCallback(
    (enabled: boolean) => {
      setPrivateSession(enabled);
    },
    [setPrivateSession]
  );

  useEffect(() => {
    if (!privateSession || !listeningActivity.privateSessionUntil) return;
    const remaining = listeningActivity.privateSessionUntil - Date.now();
    if (remaining <= 0) {
      setPrivateSessionState(false);
      setListeningActivity((prev) => ({ ...prev, privateSessionUntil: null }));
      return;
    }
    const timer = setTimeout(() => {
      setPrivateSessionState(false);
      setListeningActivity((prev) => ({ ...prev, privateSessionUntil: null }));
    }, Math.min(remaining, 2147483647));
    return () => clearTimeout(timer);
  }, [privateSession, listeningActivity.privateSessionUntil]);

  const updateProfileVisibility = useCallback(
    (patch: Partial<ProfileVisibility>) => {
      setProfileVisibility((prev) => ({ ...prev, ...patch }));
      showToast('Настройки видимости обновлены');
    },
    [showToast]
  );

  const updateListeningActivity = useCallback((patch: Partial<ListeningActivityPrefs>) => {
    setListeningActivity((prev) => ({ ...prev, ...patch }));
  }, []);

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
    const curTrack = currentRef.current;
    if (!curTrack) {
      if (allTracks[0]) play(allTracks[0], allTracks);
      return;
    }
    const isActuallyPlaying = Boolean(statusRef.current.playing || player.playing);
    if (isActuallyPlaying) {
      intendedPlayingRef.current = false;
      try {
        player.pause();
      } catch {}
      void pushLocalPlayback(true, { isPlaying: false });
    } else {
      intendedPlayingRef.current = true;
      claimLocalPlayback();
      if (Platform.OS !== 'web') {
        void setAudioModeAsync({
          playsInSilentMode: true,
          shouldPlayInBackground: true,
          interruptionMode: 'doNotMix',
        }).catch(() => {});
        try {
          player.setActiveForLockScreen(true, {
            title: curTrack.title,
            artist: curTrack.artist,
            albumTitle: curTrack.releaseTitle || curTrack.album,
          });
        } catch {}
      }
      try {
        player.play();
      } catch {}
      void pushLocalPlayback(true, { isPlaying: true });
    }
  }, [requireAuth, allTracks, play, player, sendRemoteCommand, pushLocalPlayback, claimLocalPlayback]);

  const stop = useCallback(() => {
    if (isRemoteControllingRef.current) {
      void sendRemoteCommand('pause');
      return;
    }
    intendedPlayingRef.current = false;
    try {
      player.pause();
      void player.seekTo(0);
    } catch {}
    setRemotePosSec(0);
    void pushLocalPlayback(true, { isPlaying: false, positionSec: 0 });
  }, [player, sendRemoteCommand, pushLocalPlayback]);

  const seekTo = useCallback(
    (seconds: number) => {
      if (!requireAuth({ track: currentRef.current, action: 'play' })) return;
      const curTrack = currentRef.current;
      const rate = curTrack?.playbackRate || 1;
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
    [requireAuth, player, sendRemoteCommand, pushLocalPlayback]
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
    shuffleModeRef.current = nextMode;
    setShuffleMode(nextMode);
    const cur = currentRef.current;
    const base = queueBaseRef.current.length ? queueBaseRef.current : queueRef.current;
    if (base.length) {
      if (nextMode === 0) {
        setQueue(base);
        queueRef.current = base;
        const idx = cur ? base.findIndex((x) => x.id === cur.id) : 0;
        setQueueIndex(idx >= 0 ? idx : 0);
      } else {
        const anchor = cur && base.some((x) => x.id === cur.id) ? cur : base[0];
        let rest = base.filter((x) => x.id !== anchor.id);
        if (nextMode === 2) {
          const recCount = Math.max(8, Math.min(18, Math.ceil(base.length * 0.6)));
          const fresh = pickSmartTasteTracks(new Set([anchor.id, ...rest.map((x) => x.id)]), anchor, recCount);
          rest = [...rest, ...fresh];
        }
        rest.sort(() => Math.random() - 0.5);
        const rebuilt = [anchor, ...rest];
        setQueue(rebuilt);
        queueRef.current = rebuilt;
        setQueueIndex(0);
      }
    }
    void pushLocalPlayback(true);
    const label = [
      'Перемешивание выключено',
      'Обычное перемешивание включено',
      'Умное перемешивание: играет по твоему вкусу из всего каталога',
    ][nextMode];
    showToast(label);
    return label;
  }, [shuffleMode, pickSmartTasteTracks, pushLocalPlayback, showToast]);

  const cycleRepeat = useCallback(() => {
    const nextMode = ((repeatMode + 1) % 3) as 0 | 1 | 2;
    repeatModeRef.current = nextMode;
    setRepeatMode(nextMode);
    void pushLocalPlayback(true);
    const label = [
      'Повтор выключен',
      'Повтор трека — композиция играет бесконечно',
      shuffleModeRef.current === 2
        ? 'Повтор включён — при умном перемешивании играет по твоему вкусу'
        : 'Повтор плейлиста включён',
    ][nextMode];
    showToast(label);
    return label;
  }, [repeatMode, pushLocalPlayback, showToast]);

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
    (name: string, firstTrackId?: string | string[]) => {
      if (!requireAuth({ action: 'playlist' })) return;
      const clean = name.trim();
      if (!clean) return;
      const nowIso = new Date().toISOString();
      const seedIds = Array.isArray(firstTrackId)
        ? [...new Set(firstTrackId.filter(Boolean))]
        : firstTrackId
          ? [firstTrackId]
          : [];
      const addedMap: Record<string, string> = {};
      for (const tid of seedIds) addedMap[tid] = nowIso;
      setPlaylists((prev) => [
        ...prev,
        {
          id: `pl-${Date.now()}`,
          name: clean,
          trackIds: seedIds,
          trackAddedAt: addedMap,
        },
      ]);
      const apiBase = resolveBotApi();
      if (apiBase && ecoTgUserRef.current?.id) {
        const syncedTracks = seedIds
          .map((tid) => trackMap.get(tid))
          .filter((t): t is MusicTrack => Boolean(t))
          .map((trObj) => ({ id: trObj.id, title: trObj.title, artist: trObj.artist, duration: trObj.durationSec }));
        void ecoApiFetch('/api/playlists', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tgId: ecoTgUserRef.current.id,
            name: clean,
            tracks: syncedTracks,
          }),
        }).catch(() => {});
      }
      showToast(`Плейлист «${clean}» создан`);
    },
    [showToast, requireAuth, ecoApiFetch, trackMap]
  );

  const updatePlaylistMeta = useCallback(
    (
      playlistId: string,
      patch: Partial<Pick<Playlist, 'name' | 'isPrivate' | 'hiddenFromProfile' | 'collaborative'>>
    ) => {
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          const nextName = typeof patch.name === 'string' && patch.name.trim() ? patch.name.trim() : pl.name;
          return { ...pl, ...patch, name: nextName };
        })
      );
      if (patch.name?.trim()) {
        const apiBase = resolveBotApi();
        if (apiBase && ecoTgUserRef.current?.id) {
          void ecoApiFetch('/api/playlists/rename', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tgId: ecoTgUserRef.current.id, playlistId, name: patch.name.trim() }),
          }).catch(() => {});
        }
      }
      if (patch.isPrivate === true) showToast('Плейлист стал закрытым');
      else if (patch.isPrivate === false) showToast('Плейлист стал открытым');
      else if (patch.hiddenFromProfile === true) showToast('Плейлист скрыт из профиля');
      else if (patch.hiddenFromProfile === false) showToast('Плейлист снова виден в профиле');
      else if (patch.collaborative === true) showToast('Режим соавтора включён');
      else if (patch.collaborative === false) showToast('Режим соавтора выключен');
      else if (patch.name) showToast('Название плейлиста обновлено');
    },
    [showToast, ecoApiFetch]
  );

  const deletePlaylist = useCallback(
    (playlistId: string) => {
      setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
      const apiBase = resolveBotApi();
      if (apiBase && ecoTgUserRef.current?.id) {
        const tgId = ecoTgUserRef.current.id;
        const params = new URLSearchParams({ id: playlistId, tgId: String(tgId) });
        void ecoApiFetch(`/api/playlists?${params.toString()}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tgId: ecoTgUserRef.current.id, playlistId }),
        }).catch(() => {});
      }
      showToast('Плейлист удалён');
    },
    [showToast, ecoApiFetch]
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
      const apiBase = resolveBotApi();
      if (apiBase && ecoTgUserRef.current?.id) {
        const trObj = trackMap.get(trackId);
        if (trObj) {
          void ecoApiFetch('/api/playlists/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              tgId: ecoTgUserRef.current.id,
              playlistId,
              track: { id: trObj.id, title: trObj.title, artist: trObj.artist, duration: trObj.durationSec },
            }),
          }).catch(() => {});
        }
      }
    },
    [showToast, requireAuth, ecoApiFetch, trackMap]
  );

  const removeFromPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((pl) =>
          pl.id === playlistId
            ? {
                ...pl,
                trackIds: pl.trackIds.filter((id) => id !== trackId),
                tracks: Array.isArray(pl.tracks)
                  ? pl.tracks.filter((x) => String(x?.catalogId || x?.id || x?.audioId) !== trackId)
                  : pl.tracks,
              }
            : pl
        )
      );
      const apiBase = resolveBotApi();
      if (apiBase && ecoTgUserRef.current?.id) {
        void ecoApiFetch('/api/playlists/remove-track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tgId: ecoTgUserRef.current.id, playlistId, trackId }),
        }).catch(() => {});
      }
      showToast('Удалено из плейлиста');
    },
    [showToast, ecoApiFetch]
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

  const pickProfileAvatar = useCallback(async (): Promise<string | null> => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        multiple: false,
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.[0]?.uri) return null;
      const asset = res.assets[0];
      if (Platform.OS === 'web') {
        const resp = await fetch(asset.uri);
        const blob = await resp.blob();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('read failed'));
          reader.readAsDataURL(blob);
        });
        if (dataUrl) return dataUrl;
        return asset.uri;
      }
      if (FileSystem.documentDirectory) {
        const folder = `${FileSystem.documentDirectory}avatars/`;
        if (!(await FileSystem.getInfoAsync(folder)).exists) {
          await FileSystem.makeDirectoryAsync(folder, { intermediates: true });
        }
        const dest = `${folder}avatar-${Date.now()}.jpg`;
        await FileSystem.copyAsync({ from: asset.uri, to: dest });
        return dest;
      }
      return asset.uri;
    } catch {
      showToast('Не удалось загрузить фото');
      return null;
    }
  }, [showToast]);

  const signInWithPassword = useCallback(
    async (rawEmail: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const clean = rawEmail.trim().toLowerCase();
      if (!clean || !clean.includes('@')) {
        return { ok: false, error: 'Введи корректный адрес эл. почты.' };
      }
      if (!password || password.length < 6) {
        return { ok: false, error: 'Пароль должен содержать минимум 6 символов.' };
      }
      if (!supabase) return { ok: false, error: 'Облако Supabase не настроено.' };
      const { error } = await supabase.auth.signInWithPassword({ email: clean, password });
      if (error) return { ok: false, error: error.message || 'Неверный логин или пароль.' };
      showToast('Вход выполнен! Добро пожаловать в StevsMedia.');
      return { ok: true };
    },
    [showToast]
  );

  const signUpWithPassword = useCallback(
    async (rawEmail: string, password: string, name?: string): Promise<{ ok: boolean; error?: string }> => {
      const clean = rawEmail.trim().toLowerCase();
      if (!clean || !clean.includes('@')) {
        return { ok: false, error: 'Введи корректный адрес эл. почты.' };
      }
      if (!password || password.length < 6) {
        return { ok: false, error: 'Пароль должен содержать минимум 6 символов.' };
      }
      if (!supabase) return { ok: false, error: 'Облако Supabase не настроено.' };
      const cleanName = (name || clean.split('@')[0]).trim();
      const { data, error } = await supabase.auth.signUp({
        email: clean,
        password,
        options: {
          emailRedirectTo: getMobileRedirectUrl(),
          data: { full_name: cleanName, username: cleanName },
        },
      });
      if (error) return { ok: false, error: error.message || 'Не удалось зарегистрироваться.' };
      if (!data.session) {
        showToast(`Письмо подтверждения отправлено на ${clean}`);
      } else {
        showToast('Аккаунт создан! Добро пожаловать в StevsMedia.');
      }
      return { ok: true };
    },
    [showToast]
  );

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
    await clearEmailAuthToken().catch(() => {});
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

  const shieldTableMissingRef = useRef(false);

  const recheckShieldStatus = useCallback(async (): Promise<boolean> => {
    if (!cloudConfigured || shieldTableMissingRef.current) return true;
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/security_status?id=eq.1&select=lockdown_active,min_valid_iat,min_app_version,notice,updated_at`,
        {
          headers: { apikey: SUPABASE_ANON_KEY, Accept: 'application/json' },
        }
      );
      if (res.status === 404) {
        shieldTableMissingRef.current = true;
        return true;
      }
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

  const lastOtpProviderRef = useRef<'resend' | 'supabase'>('resend');

  const sendEmailOtp = useCallback(
    async (rawEmail: string): Promise<{ ok: boolean; error?: string }> => {
      const clean = rawEmail.trim().toLowerCase();
      if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
        return { ok: false, error: 'Введи корректный адрес Gmail или e-mail.' };
      }

      // 1. Primary: Resend Gmail-only 6-digit OTP via live StevsMedia API
      let resendErr = '';
      let resendNotConfigured = false;
      const apiBase = await discoverLiveBotApiUrl(ecoApiUrlRef.current);
      if (apiBase) {
        setEcoApiUrl(apiBase);
        try {
          const r = await fetch(`${apiBase}/api/auth/email-otp/send`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: clean }),
          });
          const j = await r.json().catch(() => null);
          if (r.ok && j?.ok && Array.isArray(j.deliveredVia) && j.deliveredVia.includes('email')) {
            lastOtpProviderRef.current = 'resend';
            showToast(`6-значный код отправлен на ${clean}`);
            return { ok: true };
          }
          resendNotConfigured = j?.mailConfigured === false;
          resendErr = String(j?.error || '');
        } catch (err) {
          resendErr = err instanceof Error ? err.message : '';
        }
      }

      // 2. Fallback: Supabase OTP only when Resend API is unreachable or not configured
      if ((!apiBase || resendNotConfigured) && supabase) {
        const { error } = await supabase.auth.signInWithOtp({
          email: clean,
          options: {
            shouldCreateUser: true,
            emailRedirectTo: getMobileRedirectUrl(),
          },
        });
        if (!error) {
          lastOtpProviderRef.current = 'supabase';
          showToast(`Код отправлен на ${clean}`);
          return { ok: true };
        }
        resendErr = resendErr || error.message;
      }

      return { ok: false, error: resendErr || 'Не удалось отправить код на почту. Проверь подключение и попробуй снова.' };
    },
    [showToast]
  );

  const verifyEmailOtp = useCallback(
    async (rawEmail: string, rawCode: string): Promise<{ ok: boolean; isNewAccount?: boolean; error?: string }> => {
      const cleanEmail = rawEmail.trim().toLowerCase();
      const token = rawCode.replace(/\D+/g, '').slice(0, 6);
      if (!cleanEmail || token.length < 6) {
        return { ok: false, error: 'Введи 6-значный код из письма на Gmail.' };
      }

      const verifyViaResendApi = async (): Promise<{ ok: boolean; isNewAccount?: boolean; error?: string }> => {
        const apiBase = await discoverLiveBotApiUrl(ecoApiUrlRef.current);
        if (!apiBase) return { ok: false, error: 'Сервер авторизации недоступен.' };
        setEcoApiUrl(apiBase);
        const r = await fetch(`${apiBase}/api/auth/email-otp/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, code: token }),
        });
        const j = await r.json().catch(() => null);
        if (!r.ok || !j?.ok || !j?.user) {
          return { ok: false, error: String(j?.error || 'Неверный или истёкший 6-значный код.') };
        }
        if (typeof j.authToken === 'string' && j.authToken) {
          await storeEmailAuthToken(j.authToken).catch(() => {});
        }
        if (j.session?.access_token && j.session?.refresh_token && supabase) {
          await supabase.auth.setSession({
            access_token: j.session.access_token,
            refresh_token: j.session.refresh_token,
          }).catch(() => {});
        }
        const meta = j.user.user_metadata || {};
        const resolvedName = String(meta.full_name || meta.display_name || cleanEmail.split('@')[0]).trim();
        const profileObj: LocalUserProfile = {
          id: String(j.user.id || `em_${cleanEmail}`),
          username: resolvedName,
          email: cleanEmail,
          avatar: String(meta.avatar_url || '') || undefined,
          provider: 'email',
          totpEnabled: Boolean(localProfile?.email === cleanEmail && localProfile?.totpEnabled),
          totpSecret: localProfile?.email === cleanEmail ? localProfile?.totpSecret || null : null,
        };
        setLocalProfile(profileObj);
        showToast(j.isNewAccount ? 'Почта подтверждена! Добро пожаловать в StevsMedia.' : `С возвращением, ${resolvedName}!`);
        return { ok: true, isNewAccount: Boolean(j.isNewAccount) };
      };

      if (lastOtpProviderRef.current === 'supabase' && supabase) {
        let res = await supabase.auth.verifyOtp({ email: cleanEmail, token, type: 'email' });
        if (res.error) res = await supabase.auth.verifyOtp({ email: cleanEmail, token, type: 'signup' });
        if (!res.error) {
          showToast('Почта подтверждена! Добро пожаловать в StevsMedia.');
          return { ok: true, isNewAccount: false };
        }
        const fallbackRes = await verifyViaResendApi();
        if (fallbackRes.ok) return fallbackRes;
        return { ok: false, error: res.error.message || fallbackRes.error || 'Неверный или устаревший код.' };
      }

      const resendRes = await verifyViaResendApi();
      if (resendRes.ok) return resendRes;

      if (supabase) {
        let sbRes = await supabase.auth.verifyOtp({ email: cleanEmail, token, type: 'email' });
        if (sbRes.error) sbRes = await supabase.auth.verifyOtp({ email: cleanEmail, token, type: 'signup' });
        if (!sbRes.error) {
          showToast('Почта подтверждена! Добро пожаловать в StevsMedia.');
          return { ok: true, isNewAccount: false };
        }
      }
      return resendRes;
    },
    [localProfile, showToast]
  );

  const updateEmailProfileName = useCallback(
    async (rawName: string): Promise<void> => {
      const cleanName = rawName.trim().slice(0, 36);
      if (!cleanName) return;
      setLocalProfile((prev) => (prev ? { ...prev, username: cleanName } : prev));
      try {
        const emTok = await getEmailAuthToken();
        const apiBase = await discoverLiveBotApiUrl(ecoApiUrlRef.current);
        if (emTok && apiBase) {
          await fetch(`${apiBase}/api/auth/email-profile`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${emTok}` },
            body: JSON.stringify({ displayName: cleanName }),
          });
        }
        if (supabase) {
          await supabase.auth.updateUser({ data: { full_name: cleanName, display_name: cleanName } }).catch(() => {});
        }
      } catch {}
    },
    []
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

  const telegramTracks = useMemo(
    () => (ecoConnected ? localTracks.filter((t) => t.style === 'Telegram' || t.releaseKey?.startsWith('tg-dl:')) : []),
    [ecoConnected, localTracks]
  );

  const uploadedTracks = useMemo(
    () => localTracks.filter((t) => t.style !== 'Telegram' && !t.releaseKey?.startsWith('tg-dl:')),
    [localTracks]
  );

  const removeLocalTrack = useCallback(
    async (trackId: string) => {
      const target = localTracks.find((t) => t.id === trackId);
      setLocalTracks((prev) => prev.filter((t) => t.id !== trackId));
      setFavorites((prev) => prev.filter((id) => id !== trackId));
      if (target && typeof target.source === 'string' && Platform.OS !== 'web' && target.source.startsWith('file://')) {
        await FileSystem.deleteAsync(target.source, { idempotent: true }).catch(() => {});
      }
      showToast(target ? `Удалён файл «${target.title}»` : 'Файл удалён');
    },
    [localTracks, showToast]
  );

  const importExternalCollection = useCallback(
    async (opts: {
      url?: string;
      textList?: string;
      service?: string;
      addToFavorites?: boolean;
      createPlaylist?: boolean;
    }) => {
      if (!requireAuth({ action: 'playlist' })) {
        return { ok: false, importedCount: 0, error: 'Сначала войди в аккаунт.' };
      }
      const res = await importExternalMusicCollection(
        { url: opts.url, textList: opts.textList, service: opts.service },
        ecoApiUrl
      );
      if (!res.ok || !res.tracks.length) {
        return { ok: false, importedCount: 0, error: res.error || 'Не удалось найти треки.' };
      }
      registerGlobalTracks(res.tracks);
      const ids = res.tracks.map((t) => t.id);
      if (opts.addToFavorites !== false) {
        setFavorites((prev) => [...new Set([...prev, ...ids])]);
      }
      if (opts.createPlaylist !== false) {
        const nowIso = new Date().toISOString();
        const pl: Playlist = {
          id: `import-${String(opts.service || 'music').replace(/[^a-z0-9]/gi, '')}-${Date.now().toString(36)}`,
          name: res.title || `Импорт (${res.platform})`,
          trackIds: ids,
          trackAddedAt: Object.fromEntries(ids.map((id) => [id, nowIso])),
        };
        setPlaylists((prev) => [pl, ...prev]);
      }
      const topNames = res.topArtists.slice(0, 6).map((a) => a.name).filter(Boolean);
      if (topNames.length) {
        setFollowedArtists((prev) => [...new Set([...prev, ...topNames])]);
      }
      showToast(`Перенесено ${ids.length} треков из ${res.platform}!`);
      return { ok: true, importedCount: ids.length, title: res.title };
    },
    [ecoApiUrl, registerGlobalTracks, requireAuth, showToast]
  );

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

  const progressValue = useMemo(
    () => ({ progress: effectiveProgress, duration: effectiveDuration }),
    [effectiveProgress, effectiveDuration]
  );

  const value = useMemo<MusicContextValue>(
    () => ({
      current,
      playing: effectivePlaying,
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
      profileVisibility,
      updateProfileVisibility,
      listeningActivity,
      updateListeningActivity,
      togglePrivateSession6h,
      addAccountModalOpen,
      setAddAccountModalOpen,
      listeningActivityModalOpen,
      setListeningActivityModalOpen,
      shareSheetTarget,
      setShareSheetTarget,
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
      registerGlobalTracks,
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
      updatePlaylistMeta,
      deletePlaylist,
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
      pickProfileAvatar,
      signInWithPassword,
      signUpWithPassword,
      signOutAccount,
      panicSignOutAllDevices,
      shieldLockedDown,
      shieldHardLock,
      shieldNotice,
      recheckShieldStatus,
      dismissShieldLockdown,
      sendEmailOtp,
      verifyEmailOtp,
      updateEmailProfileName,
      signInWithGoogle,
      telegramTracks,
      uploadedTracks,
      importAudio,
      removeLocalTrack,
      importExternalCollection,
      isOnline,
      offlineTrackIds,
      offlineDownloadingIds,
      isTrackOffline,
      toggleOfflineTrack,
      toggleOfflineCollection,
      weeklyTracks: weeklyMeta.weeklyTracks,
      weeklyResetLabel: weeklyMeta.weeklyResetLabel,
      weeklyNeedsInterests: weeklyMeta.weeklyNeedsInterests,
      weeklyExhausted: weeklyMeta.weeklyExhausted,
      weeklySeenCount: weeklyMeta.weeklySeenCount,
      radarTracks: radarMeta.radarTracks,
      radarResetLabel: radarMeta.radarResetLabel,
      radarExhausted: radarMeta.radarExhausted,
      radarSeenCount: radarMeta.radarSeenCount,
      playLog,
      recapStoriesEnabled,
      setRecapStoriesEnabled,
      recapModalPeriod,
      setRecapModalPeriod,
      toastText,
      showToast,
      appLanguage,
      setAppLanguage,
      explicitEnabled,
      setExplicitEnabled,
      autoplaySimilar,
      setAutoplaySimilar,
      ecoConnected,
      ecoApiUrl,
      ecoTgUser,
      ecoDeviceToken,
      connectToEcosystem,
      disconnectFromEcosystem,
      refreshEcosystemLibrary,
    }),
    [
      current,
      effectivePlaying,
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
      profileVisibility,
      updateProfileVisibility,
      listeningActivity,
      updateListeningActivity,
      togglePrivateSession6h,
      addAccountModalOpen,
      setAddAccountModalOpen,
      listeningActivityModalOpen,
      setListeningActivityModalOpen,
      shareSheetTarget,
      setShareSheetTarget,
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
      registerGlobalTracks,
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
      updatePlaylistMeta,
      deletePlaylist,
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
      pickProfileAvatar,
      signInWithPassword,
      signUpWithPassword,
      signOutAccount,
      panicSignOutAllDevices,
      shieldLockedDown,
      shieldHardLock,
      shieldNotice,
      recheckShieldStatus,
      dismissShieldLockdown,
      sendEmailOtp,
      verifyEmailOtp,
      updateEmailProfileName,
      signInWithGoogle,
      telegramTracks,
      uploadedTracks,
      importAudio,
      removeLocalTrack,
      importExternalCollection,
      isOnline,
      offlineTrackIds,
      offlineDownloadingIds,
      isTrackOffline,
      toggleOfflineTrack,
      toggleOfflineCollection,
      weeklyMeta,
      radarMeta,
      playLog,
      recapStoriesEnabled,
      setRecapStoriesEnabled,
      recapModalPeriod,
      toastText,
      showToast,
      appLanguage,
      setAppLanguage,
      explicitEnabled,
      setExplicitEnabled,
      autoplaySimilar,
      setAutoplaySimilar,
      ecoConnected,
      ecoApiUrl,
      ecoTgUser,
      ecoDeviceToken,
      connectToEcosystem,
      disconnectFromEcosystem,
      refreshEcosystemLibrary,
    ]
  );

  return (
    <MusicContext.Provider value={value}>
      <PlaybackProgressContext.Provider value={progressValue}>
        {children}
      </PlaybackProgressContext.Provider>
    </MusicContext.Provider>
  );
}

export function useMusic() {
  const value = useContext(MusicContext);
  if (!value) throw new Error('useMusic must be used within MusicProvider');
  return value;
}

export function usePlaybackProgress() {
  return useContext(PlaybackProgressContext);
}
