import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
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
  supabase,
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
  kind: 'mobile' | 'mac' | 'web';
  subtitle: string;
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
  play: (track: MusicTrack, sourceQueue?: MusicTrack[], options?: { startAt?: number }) => void;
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
  switchConnectDevice: (deviceId: string) => void;
  getArtistListeners: (artistName: string) => number;
  getTrackPlays: (trackId: string) => number;
  saveLocalProfile: (profile: LocalUserProfile | null) => void;
  sendEmailOtp: (email: string) => Promise<{ ok: boolean; error?: string }>;
  verifyEmailOtp: (email: string, code: string) => Promise<{ ok: boolean; error?: string }>;
  signInWithGoogle: () => Promise<{ ok: boolean; needsProviderSetup?: boolean; error?: string }>;
  importAudio: () => Promise<void>;
  toastText: string;
  showToast: (msg: string) => void;
};

const STORAGE_KEY = 'stevsmedia-mobile-v2';
const CURRENT_VERSION_TAG = '1.1.0';

// Only remove obsolete legacy tracks — keep all BONES & user tracks intact!
const isRemovedBuiltinId = (id: string) => /^(?:import-|emin-nilsen-bastilla)/.test(id);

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
  const [connectSheetOpen, setConnectSheetOpen] = useState(false);
  const [profileDrawerOpen, setProfileDrawerOpen] = useState(false);
  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [updatesModalOpen, setUpdatesModalOpen] = useState(false);
  const [statsModalOpen, setStatsModalOpen] = useState(false);
  const [recentModalOpen, setRecentModalOpen] = useState(false);
  const [friendsModalOpen, setFriendsModalOpen] = useState(false);

  const [toastText, setToastText] = useState('');
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const localDeviceId = Platform.OS === 'ios' ? 'this-iphone' : Platform.OS === 'android' ? 'this-android' : 'this-mobile-web';
  const [activeDeviceId, setActiveDeviceId] = useState<string>(localDeviceId);
  const [remotePosSec, setRemotePosSec] = useState<number>(0);

  const [localLoaded, setLocalLoaded] = useState(false);
  const [cloudReadyUserId, setCloudReadyUserId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const cloudReady = Boolean(userId && cloudReadyUserId === userId);
  const autoAdvancedRef = useRef<string>('');

  const allTracks = useMemo(() => [...tracks, ...localTracks], [localTracks]);
  const allSearchableTracks = useMemo(() => [...allCatalogWithVersions, ...localTracks], [localTracks]);
  const trackMap = useMemo(() => new Map(allSearchableTracks.map((t) => [t.id, t])), [allSearchableTracks]);

  const current = currentId ? (trackMap.get(currentId) ?? null) : null;
  const recentTracks = useMemo(
    () => recentIds.map((id) => trackMap.get(id)).filter((t): t is MusicTrack => Boolean(t)),
    [recentIds, trackMap]
  );

  const totalListeningPlays = useMemo(
    () => Object.values(trackPlayDeltas).reduce((sum, v) => sum + v, 0),
    [trackPlayDeltas]
  );

  const updatesUnread = updatesReadVersion !== CURRENT_VERSION_TAG;

  const connectDevices: ConnectDevice[] = useMemo(
    () => [
      {
        id: localDeviceId,
        label: Platform.OS === 'ios' ? 'Этот iPhone' : Platform.OS === 'android' ? 'Этот Android' : 'Этот телефон',
        kind: 'mobile',
        subtitle: activeDeviceId === localDeviceId ? 'Текущее устройство · StevsMedia Mobile' : 'Переключить звук сюда',
      },
      {
        id: 'macbook-stevsmedia',
        label: 'MacBook · StevsMedia Desktop',
        kind: 'mac',
        subtitle: activeDeviceId === 'macbook-stevsmedia' ? 'Сейчас играет через Connect' : 'macOS приложение · в сети',
      },
      {
        id: 'web-stevsmedia',
        label: 'Веб-плеер · Браузер',
        kind: 'web',
        subtitle: activeDeviceId === 'web-stevsmedia' ? 'Сейчас играет через Connect' : 'Браузер · StevsMedia Connect',
      },
    ],
    [localDeviceId, activeDeviceId]
  );

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastText(''), 2300);
  }, []);

  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {});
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
          if (saved.localProfile !== undefined) setLocalProfile(saved.localProfile);
        }
      })
      .catch(() => {})
      .finally(() => setLocalLoaded(true));

    if (supabase) {
      const syncFromSession = (session: { user?: { id: string; email?: string; app_metadata?: Record<string, unknown>; user_metadata?: Record<string, unknown> } } | null) => {
        const u = session?.user;
        setUserId(u?.id ?? null);
        if (u?.email) {
          const meta = u.user_metadata || {};
          const rawName = String(meta.full_name || meta.name || meta.username || '').trim();
          const avatarUrl = String(meta.avatar_url || meta.picture || '').trim() || undefined;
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

  useEffect(() => {
    if (activeDeviceId === localDeviceId || !current) return;
    const timer = setInterval(() => {
      setRemotePosSec((prev) => (prev + 1) % Math.max(1, current.durationSec || 120));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeDeviceId, localDeviceId, current]);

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
    (track: MusicTrack, startAt?: number) => {
      autoAdvancedRef.current = '';
      setCurrentId(track.id);
      recordTrackStart(track);
      setActiveDeviceId(localDeviceId);
      player.replace(track.source);
      try {
        player.volume = volume;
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
        }, 120);
      }
      player.play();
    },
    [player, recordTrackStart, localDeviceId, volume]
  );

  const play = useCallback(
    (track: MusicTrack, sourceQueue: MusicTrack[] = allTracks, options?: { startAt?: number }) => {
      let list = sourceQueue.length ? [...sourceQueue] : [track];
      if (!list.some((item) => item.id === track.id)) list = [track, ...list];
      if (shuffleMode === 2) {
        const similar = allTracks
          .filter((x) => !list.some((y) => y.id === x.id) && (x.style === track.style || x.artist === track.artist))
          .slice(0, 2);
        list = [...list, ...similar];
      }
      if (shuffleMode > 0) {
        const rest = list.filter((item) => item.id !== track.id).sort(() => Math.random() - 0.5);
        list = [track, ...rest];
        setQueue(list);
        setQueueIndex(0);
      } else {
        const idx = list.findIndex((item) => item.id === track.id);
        setQueue(list);
        setQueueIndex(idx >= 0 ? idx : 0);
      }
      loadAndPlay(track, options?.startAt);
    },
    [allTracks, shuffleMode, loadAndPlay]
  );

  const next = useCallback(
    (direction = 1) => {
      if (!queue.length) return;
      if (direction < 0 && (status.currentTime ?? 0) > 3) {
        try {
          void player.seekTo(0);
        } catch {}
        return;
      }
      let nextIdx = queueIndex + direction;
      if (nextIdx < 0) nextIdx = repeatMode === 2 ? queue.length - 1 : 0;
      if (nextIdx >= queue.length) {
        if (repeatMode === 2) nextIdx = 0;
        else {
          player.pause();
          return;
        }
      }
      setQueueIndex(nextIdx);
      loadAndPlay(queue[nextIdx]);
    },
    [queue, queueIndex, repeatMode, status.currentTime, player, loadAndPlay]
  );

  useEffect(() => {
    if (!current || activeDeviceId !== localDeviceId || !status.playing) return;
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
    activeDeviceId,
    localDeviceId,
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

  const toggle = useCallback(() => {
    if (!current) {
      if (allTracks[0]) play(allTracks[0], allTracks);
      return;
    }
    if (activeDeviceId !== localDeviceId) {
      setActiveDeviceId(localDeviceId);
      loadAndPlay(current, remotePosSec);
      return;
    }
    if (status.playing) player.pause();
    else player.play();
  }, [current, allTracks, play, activeDeviceId, localDeviceId, loadAndPlay, remotePosSec, status.playing, player]);

  const stop = useCallback(() => {
    player.pause();
    try {
      void player.seekTo(0);
    } catch {}
    setRemotePosSec(0);
  }, [player]);

  const seekTo = useCallback(
    (seconds: number) => {
      const rate = current?.playbackRate || 1;
      const clamped = Math.max(0, seconds);
      if (activeDeviceId !== localDeviceId) {
        setRemotePosSec(clamped);
        return;
      }
      try {
        void player.seekTo(clamped * rate);
      } catch {}
    },
    [current, activeDeviceId, localDeviceId, player]
  );

  const setVolumeLevel = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(1, val));
      setVolume(clamped);
      try {
        player.volume = clamped;
      } catch {}
    },
    [player]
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
      setFavorites((prev) => {
        const exists = prev.includes(id);
        showToast(exists ? `«${tr?.title ?? 'Трек'}» удалён из любимых` : `«${tr?.title ?? 'Трек'}» добавлен в любимые`);
        return exists ? prev.filter((item) => item !== id) : [...prev, id];
      });
    },
    [trackMap, showToast]
  );

  const toggleSavedRelease = useCallback(
    (releaseKey: string) => {
      let added = false;
      setSavedReleaseKeys((prev) => {
        const exists = prev.includes(releaseKey);
        added = !exists;
        showToast(exists ? 'Релиз удалён из медиатеки' : 'Релиз добавлен в медиатеку');
        return exists ? prev.filter((k) => k !== releaseKey) : [releaseKey, ...prev];
      });
      return added;
    },
    [showToast]
  );

  const toggleFollowArtist = useCallback(
    (artistName: string) => {
      let nowFollowing = false;
      setFollowedArtists((prev) => {
        const exists = prev.includes(artistName);
        nowFollowing = !exists;
        showToast(exists ? `Отписка от ${artistName}` : `Теперь ты подписан на ${artistName}`);
        return exists ? prev.filter((a) => a !== artistName) : [artistName, ...prev];
      });
      return nowFollowing;
    },
    [showToast]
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
    [showToast]
  );

  const addToPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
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
    [showToast]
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
      setQueue((prev) => [...prev, track]);
      showToast(`«${track.title}» добавлен в очередь`);
    },
    [showToast]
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
    (deviceId: string) => {
      if (deviceId === activeDeviceId) return;
      const curPos = activeDeviceId === localDeviceId ? (status.currentTime ?? 0) / (current?.playbackRate || 1) : remotePosSec;
      if (deviceId === localDeviceId) {
        setActiveDeviceId(localDeviceId);
        if (current) loadAndPlay(current, curPos);
        showToast('Воспроизведение возвращено на телефон');
      } else {
        player.pause();
        setRemotePosSec(curPos);
        setActiveDeviceId(deviceId);
        const target = connectDevices.find((d) => d.id === deviceId);
        showToast(`Передано на «${target?.label ?? deviceId}»`);
      }
    },
    [activeDeviceId, localDeviceId, status.currentTime, current, remotePosSec, loadAndPlay, player, connectDevices, showToast]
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
  }, [showToast]);

  const effectiveRate = current?.playbackRate || 1;
  const effectiveProgress =
    activeDeviceId === localDeviceId ? (status.currentTime ?? 0) / effectiveRate : remotePosSec;
  const effectiveDuration =
    (status.duration ?? 0) > 0 ? (status.duration ?? 0) / effectiveRate : current?.durationSec ?? 0;

  const value = useMemo<MusicContextValue>(
    () => ({
      current,
      playing: activeDeviceId === localDeviceId ? Boolean(status.playing) : Boolean(current),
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
      activeDeviceId,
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
      getArtistListeners,
      getTrackPlays,
      saveLocalProfile,
      sendEmailOtp,
      verifyEmailOtp,
      signInWithGoogle,
      importAudio,
      toastText,
      showToast,
    }),
    [
      current,
      activeDeviceId,
      localDeviceId,
      status.playing,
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
      getArtistListeners,
      getTrackPlays,
      saveLocalProfile,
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
