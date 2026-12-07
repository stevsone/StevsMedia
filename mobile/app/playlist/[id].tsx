import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { TrackRow } from '../../components/TrackRow';
import { AppIcon } from '../../components/Icons';
import {
  getYearRecapTargetYear,
  MusicTrack,
  RELEASE_RADAR_BANNER,
  RELEASE_RADAR_COVER,
  RELEASE_RADAR_ID,
  WEEKLY_COVER,
  WEEKLY_DISCOVERIES_ID,
} from '../../src/data/tracks';
import { useMusic } from '../../src/providers/MusicProvider';
import { accentTextColor, theme, trackCountLabel } from '../../src/theme';

export default function PlaylistDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const playlistId = decodeURIComponent(String(id || ''));
  const isWeekly = playlistId === WEEKLY_DISCOVERIES_ID;
  const isRadar = playlistId === RELEASE_RADAR_ID;
  const isTopYear = playlistId === 'curated:top-year';
  const isEditorial = isWeekly || isRadar || isTopYear;

  const {
    playlists,
    allSearchableTracks,
    current,
    playing,
    favorites,
    shuffleMode,
    accentColor,
    play,
    toggle,
    cycleShuffle,
    toggleFavorite,
    isTrackHidden,
    toggleHideTrack,
    addToPlaylist,
    removeFromPlaylist,
    addToQueue,
    getTrackPlays,
    setPlayerSheetOpen,
    offlineTrackIds,
    toggleOfflineCollection,
    weeklyTracks,
    weeklyResetLabel,
    weeklyNeedsInterests,
    weeklyExhausted,
    weeklySeenCount,
    radarTracks,
    radarResetLabel,
    radarExhausted,
    radarSeenCount,
    recentTracks,
    localProfile,
    setShareSheetTarget,
  } = useMusic();

  const [finderQuery, setFinderQuery] = useState('');
  const [showFinder, setShowFinder] = useState(false);

  const playlist = playlists.find((p) => p.id === playlistId);

  const trackMap = useMemo(
    () => new Map(allSearchableTracks.map((t) => [t.id, t])),
    [allSearchableTracks]
  );

  const playlistTracks = useMemo(() => {
    if (isWeekly) return weeklyTracks;
    if (isRadar) return radarTracks;
    if (isTopYear) {
      const seen = new Set<string>();
      const out: MusicTrack[] = [];
      for (const tr of [...recentTracks, ...favorites.map((fid) => trackMap.get(fid)).filter((t): t is MusicTrack => Boolean(t)), ...allSearchableTracks]) {
        if (!seen.has(tr.id)) {
          seen.add(tr.id);
          out.push(tr);
        }
        if (out.length >= 30) break;
      }
      return out;
    }
    if (!playlist) return [];
    return playlist.trackIds
      .map((tid) => trackMap.get(tid))
      .filter((t): t is MusicTrack => Boolean(t));
  }, [isWeekly, isRadar, isTopYear, weeklyTracks, radarTracks, recentTracks, favorites, allSearchableTracks, playlist, trackMap]);

  const playableTracks = useMemo(
    () => playlistTracks.filter((t) => !isTrackHidden(playlistId, t.id)),
    [playlistTracks, isTrackHidden, playlistId]
  );

  const allOffline =
    playableTracks.length > 0 && playableTracks.every((t) => offlineTrackIds.includes(t.id));

  const finderResults = useMemo(() => {
    if (!showFinder || isEditorial) return [];
    const q = finderQuery.trim().toLowerCase();
    const existing = new Set(playlist?.trackIds || []);
    return allSearchableTracks
      .filter((t) => !existing.has(t.id))
      .filter((t) => !q || `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(q))
      .slice(0, 14);
  }, [showFinder, isEditorial, finderQuery, playlist, allSearchableTracks]);

  const heroTrack = playlistTracks[0];
  const heroCover = isRadar ? RELEASE_RADAR_COVER : isWeekly ? WEEKLY_COVER : heroTrack?.cover;
  const heroTitle = isRadar
    ? 'Радар новинок'
    : isWeekly
      ? 'Открытия недели'
      : isTopYear
        ? `Твой топ треков — ${getYearRecapTargetYear()}`
        : playlist?.name || 'Плейлист';
  const heroMeta = isRadar
    ? `${trackCountLabel(playlistTracks.length)} · без повторов · ${radarResetLabel}`
    : isWeekly
      ? `${trackCountLabel(playlistTracks.length)} · без повторов · ${weeklyResetLabel}`
      : isTopYear
        ? `${trackCountLabel(playlistTracks.length)} · Итоги года · 1 дек — 1 янв`
        : `${trackCountLabel(playlistTracks.length)} · Плейлист StevsMedia`;
  const isPlayingPlaylist = Boolean(current && playableTracks.some((t) => t.id === current.id));

  const onMainPlay = () => {
    if (!playableTracks.length) return;
    if (isPlayingPlaylist) toggle();
    else play(playableTracks[0], playableTracks);
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={[isRadar ? '#23162f' : isWeekly ? '#242731' : isTopYear ? '#1a1e38' : heroTrack?.color || '#2b2d34', '#111218', theme.bg]}
          locations={[0, 0.58, 1]}
          style={[styles.hero, { paddingTop: Math.max(insets.top + 8, 16) }]}
        >
          {isRadar && (
            <Image
              source={RELEASE_RADAR_BANNER}
              style={[StyleSheet.absoluteFill, { opacity: 0.34 }]}
              resizeMode="cover"
            />
          )}
          <View style={styles.navBar}>
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)' as never))} style={styles.backBtn} hitSlop={10}>
              <AppIcon name="back" size={20} color="#ffffff" />
            </Pressable>
            <View style={styles.badgePill}>
              <Text style={styles.badgeText}>
                {isRadar
                  ? 'STEVSMEDIA · КАЖДУЮ СРЕДУ'
                  : isWeekly
                    ? 'STEVSMEDIA · ПОДБОРКА'
                    : isTopYear
                      ? `ИТОГИ ${getYearRecapTargetYear()}`
                      : 'ПЛЕЙЛИСТ'}
              </Text>
            </View>
          </View>

          <View style={[styles.coverWrap, { backgroundColor: heroTrack?.color || '#1c1e26' }]}>
            {heroCover ? (
              <Image source={heroCover} style={styles.coverImg} />
            ) : (
              <AppIcon name="music" size={52} color={theme.silver} />
            )}
          </View>

          <Text style={styles.title}>{heroTitle}</Text>
          <Text style={styles.meta}>{heroMeta}</Text>

          <View style={styles.actionRow}>
            {!isEditorial && (
              <Pressable onPress={() => setShowFinder((v) => !v)} style={styles.addBtn}>
                <AppIcon name="plus" size={16} color="#ffffff" />
                <Text style={styles.addBtnText}>{showFinder ? 'Скрыть поиск' : 'Добавить треки'}</Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => void toggleOfflineCollection(playableTracks)}
              style={[styles.iconCircle, allOffline && { borderColor: accentColor }]}
              accessibilityLabel={allOffline ? 'Удалить офлайн-копии' : 'Скачать плейлист офлайн'}
            >
              <AppIcon
                name={allOffline ? 'download-circle-filled' : 'download-circle'}
                size={21}
                color={allOffline ? accentColor : '#ffffff'}
              />
            </Pressable>

            <Pressable
              onPress={() =>
                setShareSheetTarget({
                  kind: 'playlist',
                  id: playlistId,
                  playlistId: !isEditorial ? playlistId : undefined,
                  title: heroTitle,
                  author: localProfile?.username || 'StevsMedia',
                  cover: heroCover || WEEKLY_COVER,
                  tracks: playableTracks.slice(0, 4),
                  collaborative: Boolean(playlist?.collaborative),
                  url: 'https://stevsone.github.io/StevsMedia/mobile/',
                })
              }
              style={styles.iconCircle}
              accessibilityLabel="Поделиться плейлистом"
            >
              <AppIcon name="share" size={20} color="#ffffff" />
            </Pressable>

            <View style={{ flex: 1 }} />

            <Pressable
              onPress={cycleShuffle}
              style={[styles.iconCircle, shuffleMode > 0 && { borderColor: accentColor }]}
            >
              <AppIcon
                name={shuffleMode === 2 ? 'shuffle-smart' : 'shuffle'}
                size={20}
                color={shuffleMode > 0 ? accentColor : '#ffffff'}
              />
            </Pressable>

            <Pressable onPress={onMainPlay} style={[styles.playCircle, { backgroundColor: accentColor }]}>
              <AppIcon
                name={isPlayingPlaylist && playing ? 'pause' : 'play'}
                size={22}
                color={accentTextColor(accentColor)}
              />
            </Pressable>
          </View>
        </LinearGradient>

        {showFinder && !isEditorial && (
          <View style={styles.finderBox}>
            <TextInput
              value={finderQuery}
              onChangeText={setFinderQuery}
              placeholder="Найти трек или альбом…"
              placeholderTextColor={theme.dim}
              style={styles.finderInput}
            />
            {finderResults.map((item) => (
              <View key={item.id} style={styles.finderRow}>
                <View style={styles.finderInfo}>
                  <Text numberOfLines={1} style={styles.finderTitle}>
                    {item.title}
                  </Text>
                  <Text numberOfLines={1} style={styles.finderArtist}>
                    {item.artist}
                  </Text>
                </View>
                <Pressable
                  onPress={() => addToPlaylist(playlistId, item.id)}
                  style={[styles.finderAddBtn, { backgroundColor: accentColor }]}
                >
                  <Text style={[styles.finderAddText, { color: accentTextColor(accentColor) }]}>
                    Добавить
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <View style={styles.listWrap}>
          {playlistTracks.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                {isRadar
                  ? radarExhausted
                    ? `Все треки текущего каталога (${radarSeenCount}) уже прозвучали в «Радаре новинок».`
                    : 'Собираем свежий «Радар новинок»…'
                  : isWeekly
                    ? weeklyExhausted
                      ? `Все треки текущего каталога (${weeklySeenCount}) уже открыты без повторов.`
                      : weeklyNeedsInterests
                        ? 'Выбери интерес — и мы соберём «Открытия недели»'
                        : 'Собираем персональную подборку…'
                    : 'В этом плейлисте пока нет треков.'}
              </Text>
              <Text style={styles.emptySub}>
                {isRadar
                  ? '20 треков обновляются каждую среду в 00:00 и никогда не повторяются.'
                  : isWeekly
                    ? weeklyExhausted
                      ? 'Мы никогда не повторяем треки. Как только появятся новые релизы, они попадут сюда в пн 00:00 (США).'
                      : 'Послушай пару треков, поставь лайк или подпишись на исполнителя — треки не повторяются и обновляются каждый понедельник в 00:00 по времени США.'
                    : 'Нажми «Добавить треки», чтобы собрать подборку.'}
              </Text>
            </View>
          ) : (
            playlistTracks.map((track, idx) => {
              const hidden = isTrackHidden(playlistId, track.id);
              return (
                <View key={`${playlistId}-${track.id}-${idx}`} style={styles.trackRowWrap}>
                  <View style={{ flex: 1 }}>
                    <TrackRow
                      track={track}
                      index={idx}
                      active={current?.id === track.id}
                      playing={playing}
                      hidden={hidden}
                      plays={getTrackPlays(track.id)}
                      favorite={favorites.includes(track.id)}
                      onPlay={() => play(track, playableTracks)}
                      onFavorite={() => toggleFavorite(track.id)}
                      onToggleHide={() => toggleHideTrack(playlistId, track.id)}
                      onAddQueue={() => addToQueue(track)}
                    />
                  </View>
                  {!isEditorial && (
                    <Pressable
                      onPress={() => removeFromPlaylist(playlistId, track.id)}
                      hitSlop={8}
                      style={styles.removeBtn}
                    >
                      <AppIcon name="close" size={16} color={theme.dim} />
                    </Pressable>
                  )}
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {current && (
        <Pressable
          onPress={() => setPlayerSheetOpen(true)}
          style={[styles.miniDock, { bottom: Math.max(insets.bottom + 10, 14) }]}
        >
          <LinearGradient
            colors={[current.color || '#2c2018', '#15171d']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.miniCover, { backgroundColor: current.color }]}>
            {current.cover ? <Image source={current.cover} style={styles.coverImg} /> : null}
          </View>
          <View style={styles.miniMeta}>
            <Text numberOfLines={1} style={styles.miniTitle}>
              {current.title}
            </Text>
            <Text numberOfLines={1} style={styles.miniArtist}>
              {current.artist}
            </Text>
          </View>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              toggle();
            }}
            style={styles.miniPlayBtn}
          >
            <AppIcon name={playing ? 'pause' : 'play'} size={20} color="#ffffff" />
          </Pressable>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  scroll: { paddingBottom: 110 },
  hero: { paddingHorizontal: 18, paddingBottom: 18 },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(10,11,15,0.68)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  badgeText: { color: theme.platinum, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.9 },
  coverWrap: {
    width: 224,
    height: 224,
    borderRadius: 14,
    overflow: 'hidden',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    marginBottom: 18,
  },
  coverImg: { width: '100%', height: '100%' },
  title: { color: '#ffffff', fontSize: 28, fontWeight: '900', letterSpacing: -0.6 },
  meta: { color: theme.muted, fontSize: 12.5, marginTop: 6 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  addBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
  },
  finderBox: {
    marginHorizontal: 14,
    marginBottom: 14,
    padding: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  finderInput: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#ffffff',
    fontSize: 14,
    marginBottom: 10,
  },
  finderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 7,
  },
  finderInfo: { flex: 1, minWidth: 0 },
  finderTitle: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  finderArtist: { color: theme.muted, fontSize: 12 },
  finderAddBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  finderAddText: { fontSize: 12, fontWeight: '800' },
  listWrap: { paddingHorizontal: 14 },
  trackRowWrap: { flexDirection: 'row', alignItems: 'center' },
  removeBtn: { width: 32, height: 36, alignItems: 'center', justifyContent: 'center' },
  emptyBox: { alignItems: 'center', paddingVertical: 32, gap: 6 },
  emptyText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  emptySub: { color: theme.muted, fontSize: 13 },
  miniDock: {
    position: 'absolute',
    left: 10,
    right: 10,
    height: 60,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 10,
  },
  miniCover: { width: 42, height: 42, borderRadius: 7, overflow: 'hidden' },
  miniMeta: { flex: 1, minWidth: 0 },
  miniTitle: { color: '#ffffff', fontSize: 13.5, fontWeight: '700' },
  miniArtist: { color: 'rgba(230,232,238,0.75)', fontSize: 12, marginTop: 1 },
  miniPlayBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
});
