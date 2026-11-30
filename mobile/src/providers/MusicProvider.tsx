import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { MusicTrack, tracks } from '../data/tracks';
import { cloudConfigured, localStore, supabase } from '../lib/supabase';

type Playlist = { id: string; name: string; trackIds: string[] };
type LocalState = { favorites: string[]; playlists: Playlist[]; localTracks?: MusicTrack[] };
type MusicContextValue = {
  current: MusicTrack | null;
  playing: boolean;
  progress: number;
  duration: number;
  favorites: string[];
  playlists: Playlist[];
  play: (track: MusicTrack, queue?: MusicTrack[]) => void;
  toggle: () => void;
  next: (direction?: number) => void;
  toggleFavorite: (id: string) => void;
  createPlaylist: (name: string, firstTrackId?: string) => void;
  addToPlaylist: (playlistId: string, trackId: string) => void;
  cloudReady: boolean;
  allTracks: MusicTrack[];
  importAudio: () => Promise<void>;
};

const KEY = 'stevsmedia-mobile-library-v1';
const MusicContext = createContext<MusicContextValue | null>(null);
export function MusicProvider({ children }: PropsWithChildren) {
  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [queue, setQueue] = useState<MusicTrack[]>(tracks);
  const [queueIndex, setQueueIndex] = useState(0);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [localLoaded, setLocalLoaded] = useState(false);
  const [localTracks, setLocalTracks] = useState<MusicTrack[]>([]);
  const [cloudReadyUserId, setCloudReadyUserId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const cloudReady = Boolean(userId && cloudReadyUserId === userId);
  const allTracks = useMemo(() => [...tracks, ...localTracks], [localTracks]);
  const current = allTracks.find((track) => track.id === currentId) ?? null;

  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' });
    void localStore.getItem(KEY).then((raw) => {
      if (raw) {
        const saved = JSON.parse(raw) as LocalState;
        setFavorites(Array.isArray(saved.favorites) ? saved.favorites : []);
        setPlaylists(Array.isArray(saved.playlists) ? saved.playlists : []);
        setLocalTracks(Array.isArray(saved.localTracks) ? saved.localTracks : []);
      }
    }).catch(() => undefined).finally(() => setLocalLoaded(true));
    if (supabase) {
      void supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
      const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
      return () => data.subscription.unsubscribe();
    }
  }, []);

  useEffect(() => {
    if (!localLoaded) return;
    void localStore.setItem(KEY, JSON.stringify({ favorites, playlists, localTracks }));
  }, [favorites, playlists, localTracks, localLoaded]);

  useEffect(() => {
    if (!userId || !supabase || !cloudConfigured || !localLoaded) return;
    let alive = true;
    void (async () => {
      const { data, error } = await supabase!.from('user_library').select('favorites, playlists').eq('user_id', userId).maybeSingle();
      if (!alive) return;
      if (error) { setCloudReadyUserId(userId); return; }
      if (data) {
        setFavorites((current) => [...new Set([...current, ...(data.favorites ?? [])])]);
        setPlaylists((current) => {
          const merged = new Map<string, Playlist>();
          for (const playlist of [...current, ...(data.playlists ?? [])]) {
            const previous = merged.get(playlist.id);
            merged.set(playlist.id, previous ? { ...playlist, trackIds: [...new Set([...previous.trackIds, ...playlist.trackIds])] } : playlist);
          }
          return [...merged.values()];
        });
      }
      setCloudReadyUserId(userId);
    })();
    return () => { alive = false; };
  }, [userId, localLoaded]);

  useEffect(() => {
    if (!userId || !supabase || !cloudReady) return;
    void supabase.from('user_library').upsert({ user_id: userId, favorites, playlists, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  }, [favorites, playlists, userId, cloudReady]);

  const play = useCallback((track: MusicTrack, sourceQueue: MusicTrack[] = allTracks) => {
    const list = sourceQueue.length ? sourceQueue : [track];
    const index = list.findIndex((item) => item.id === track.id);
    setQueue(list);
    setQueueIndex(index >= 0 ? index : 0);
    setCurrentId(track.id);
    player.replace(track.source);
    player.setActiveForLockScreen(true, { title: track.title, artist: track.artist, albumTitle: track.album });
    player.play();
  }, [allTracks, player]);

  const next = useCallback((direction = 1) => {
    if (!queue.length) return;
    const index = (queueIndex + direction + queue.length) % queue.length;
    setQueueIndex(index);
    setCurrentId(queue[index].id);
    player.replace(queue[index].source);
    player.setActiveForLockScreen(true, { title: queue[index].title, artist: queue[index].artist, albumTitle: queue[index].album });
    player.play();
  }, [player, queue, queueIndex]);

  const toggleFavorite = useCallback((id: string) => setFavorites((value) => value.includes(id) ? value.filter((item) => item !== id) : [...value, id]), []);
  const createPlaylist = useCallback((name: string, firstTrackId?: string) => setPlaylists((value) => [...value, { id: `${Date.now()}`, name, trackIds: firstTrackId ? [firstTrackId] : [] }]), []);
  const addToPlaylist = useCallback((playlistId: string, trackId: string) => setPlaylists((value) => value.map((playlist) => playlist.id === playlistId ? { ...playlist, trackIds: [...new Set([...playlist.trackIds, trackId])] } : playlist)), []);
  const toggle = useCallback(() => status.playing ? player.pause() : player.play(), [player, status.playing]);
  const importAudio = useCallback(async () => {
    const selection = await DocumentPicker.getDocumentAsync({ type: 'audio/*', multiple: true, copyToCacheDirectory: true });
    if (selection.canceled || !FileSystem.documentDirectory) return;
    const folder = `${FileSystem.documentDirectory}music/`;
    if (!(await FileSystem.getInfoAsync(folder)).exists) await FileSystem.makeDirectoryAsync(folder, { intermediates: true });
    const added: MusicTrack[] = [];
    for (const [index, item] of selection.assets.entries()) {
      const safeName = item.name.replace(/[^a-z0-9а-яё._ -]/gi, '_');
      const destination = `${folder}${Date.now()}-${index}-${safeName}`;
      await FileSystem.copyAsync({ from: item.uri, to: destination });
      const title = item.name.replace(/\.[^.]+$/, '');
      const split = title.split(' — ');
      added.push({ id: `local-${Date.now()}-${index}`, title: split.length > 1 ? split[1] : title, artist: split.length > 1 ? split[0] : 'Локальный файл', album: title, source: destination, duration: '—', rights: 'Статус прав не указан', color: '#393b40' });
    }
    setLocalTracks((value) => [...value, ...added]);
  }, []);

  const value = useMemo(() => ({
    current, playing: status.playing, progress: status.currentTime ?? 0, duration: status.duration ?? 0,
    favorites, playlists, play, toggle, next, toggleFavorite, createPlaylist, addToPlaylist, cloudReady, allTracks, importAudio,
  }), [current, status.playing, status.currentTime, status.duration, favorites, playlists, play, toggle, next, toggleFavorite, createPlaylist, addToPlaylist, cloudReady, allTracks, importAudio]);

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}

export function useMusic() {
  const value = useContext(MusicContext);
  if (!value) throw new Error('useMusic must be used within MusicProvider');
  return value;
}
