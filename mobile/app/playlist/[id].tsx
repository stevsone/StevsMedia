import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { TrackRow } from '../../components/TrackRow';
import { MusicTrack } from '../../src/data/tracks';
import { useMusic } from '../../src/providers/MusicProvider';
import { theme, trackCountLabel } from '../../src/theme';

export default function PlaylistDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const playlistId = decodeURIComponent(String(id || ''));

  const {
    playlists,
    allSearchableTracks,
    current,
    playing,
    favorites,
    shuffleMode,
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
  } = useMusic();

  const [finderQuery, setFinderQuery] = useState('');
  const [showFinder, setShowFinder] = useState(false);

  const playlist = playlists.find((p) => p.id === playlistId);

  const trackMap = useMemo(
    () => new Map(allSearchableTracks.map((t) => [t.id, t])),
    [allSearchableTracks]
  );

  const playlistTracks = useMemo(() => {
    if (!playlist) return [];
    return playlist.trackIds
      .map((tid) => trackMap.get(tid))
      .filter((t): t is MusicTrack => Boolean(t));
  }, [playlist, trackMap]);

  const playableTracks = useMemo(
    () => playlistTracks.filter((t) => !isTrackHidden(playlistId, t.id)),
    [playlistTracks, isTrackHidden, playlistId]
  );

  const finderResults = useMemo(() => {
    if (!showFinder) return [];
    const q = finderQuery.trim().toLowerCase();
    const existing = new Set(playlist?.trackIds || []);
    return allSearchableTracks
      .filter((t) => !existing.has(t.id))
      .filter((t) => !q || `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(q))
      .slice(0, 12);
  }, [showFinder, finderQuery, playlist, allSearchableTracks]);

  const heroTrack = playlistTracks[0];
  const isPlayingPlaylist = Boolean(current && playableTracks.some((t) => t.id === current.id));

  const onMainPlay = () => {
    if (!playableTracks.length) return;
    if (isPlayingPlaylist) {
      toggle();
    } else {
      play(playableTracks[0], playableTracks);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={[heroTrack?.color || '#2b2d34', '#121318', theme.bg]}
          locations={[0, 0.55, 1]}
          style={styles.hero}
        >
          <View style={styles.navBar}>
            <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
              <Text style={styles.backText}>← Назад</Text>
            </Pressable>
            <View style={styles.badgePill}>
              <Text style={styles.badgeText}>ПЛЕЙЛИСТ</Text>
            </View>
          </View>

          <View style={[styles.coverWrap, { backgroundColor: heroTrack?.color || '#22242a' }]}>
            {heroTrack?.cover ? (
              <Image source={heroTrack.cover} style={styles.coverImg} />
            ) : (
              <Text style={styles.coverMark}>SM</Text>
            )}
          </View>

          <Text style={styles.title}>{playlist?.name || 'Плейлист'}</Text>
          <Text style={styles.meta}>
            {trackCountLabel(playlistTracks.length)} · Лайки и состав плейлиста независимы
          </Text>

          <View style={styles.actionRow}>
            <Pressable onPress={onMainPlay} style={styles.playPill}>
              <Text style={styles.playPillText}>
                {isPlayingPlaylist && playing ? 'Ⅱ Пауза' : '▶ Слушать'}
              </Text>
            </Pressable>

            <Pressable
              onPress={cycleShuffle}
              style={[styles.iconCircle, shuffleMode > 0 && styles.iconCircleActive]}
            >
              <Text style={[styles.iconCircleText, shuffleMode > 0 && styles.iconCircleTextActive]}>
                {shuffleMode === 2 ? '✦' : '⇄'}
              </Text>
            </Pressable>

            <Pressable onPress={() => setShowFinder((v) => !v)} style={styles.addBtn}>
              <Text style={styles.addBtnText}>{showFinder ? 'Скрыть поиск' : '＋ Добавить треки'}</Text>
            </Pressable>
          </View>
        </LinearGradient>

        {showFinder && (
          <View style={styles.finderBox}>
            <TextInput
              value={finderQuery}
              onChangeText={setFinderQuery}
              placeholder="Найти трек или версию (Sped Up, Slowed...)"
              placeholderTextColor={theme.dim}
              style={styles.finderInput}
            />
            {finderResults.map((item) => (
              <View key={item.id} style={styles.finderRow}>
                <View style={styles.finderInfo}>
                  <Text numberOfLines={1} style={styles.finderTitle}>{item.title}</Text>
                  <Text numberOfLines={1} style={styles.finderArtist}>{item.artist}</Text>
                </View>
                <Pressable
                  onPress={() => addToPlaylist(playlistId, item.id)}
                  style={styles.finderAddBtn}
                >
                  <Text style={styles.finderAddText}>Добавить</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <View style={styles.listWrap}>
          {playlistTracks.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>В этом плейлисте пока нет треков.</Text>
              <Text style={styles.emptySub}>Нажми «＋ Добавить треки», чтобы собрать подборку.</Text>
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
                  <Pressable
                    onPress={() => removeFromPlaylist(playlistId, track.id)}
                    hitSlop={8}
                    style={styles.removeBtn}
                  >
                    <Text style={styles.removeGlyph}>✕</Text>
                  </Pressable>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {current && (
        <Pressable onPress={() => setPlayerSheetOpen(true)} style={styles.miniDock}>
          <View style={[styles.miniCover, { backgroundColor: current.color }]}>
            {current.cover ? <Image source={current.cover} style={styles.coverImg} /> : <Text style={styles.miniBrand}>SM</Text>}
          </View>
          <View style={styles.miniMeta}>
            <Text numberOfLines={1} style={styles.miniTitle}>{current.title}</Text>
            <Text numberOfLines={1} style={styles.miniArtist}>{current.artist}</Text>
          </View>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              toggle();
            }}
            style={styles.miniPlayBtn}
          >
            <Text style={styles.miniPlayGlyph}>{playing ? 'Ⅱ' : '▶'}</Text>
          </Pressable>
        </Pressable>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  scroll: { paddingBottom: 110 },
  hero: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 22 },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  backBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(12, 13, 17, 0.72)',
    borderWidth: 1,
    borderColor: theme.glassBorder,
  },
  backText: { color: theme.white, fontSize: 13, fontWeight: '700' },
  badgePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: theme.glassBorder,
  },
  badgeText: { color: theme.silver, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  coverWrap: {
    width: 196,
    height: 196,
    borderRadius: 18,
    overflow: 'hidden',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    marginBottom: 16,
  },
  coverImg: { width: '100%', height: '100%' },
  coverMark: { color: '#fff', fontSize: 38, fontWeight: '900', fontStyle: 'italic' },
  title: { color: theme.white, fontSize: 28, fontWeight: '900', letterSpacing: -0.6 },
  meta: { color: theme.muted, fontSize: 12, marginTop: 6 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18, flexWrap: 'wrap' },
  playPill: {
    paddingHorizontal: 22,
    height: 44,
    borderRadius: 999,
    backgroundColor: theme.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playPillText: { color: '#08090c', fontSize: 14, fontWeight: '900' },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: theme.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleActive: { backgroundColor: theme.white, borderColor: theme.white },
  iconCircleText: { color: theme.white, fontSize: 18, fontWeight: '800' },
  iconCircleTextActive: { color: '#08090c' },
  addBtn: {
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.glassBorderStrong,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: { color: theme.white, fontSize: 12.5, fontWeight: '700' },
  finderBox: {
    marginHorizontal: 14,
    marginBottom: 14,
    padding: 12,
    borderRadius: 16,
    backgroundColor: theme.glass,
    borderWidth: 1,
    borderColor: theme.glassBorderStrong,
    gap: 8,
  },
  finderInput: {
    height: 42,
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    color: theme.white,
    fontSize: 13,
  },
  finderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 6,
  },
  finderInfo: { flex: 1, minWidth: 0 },
  finderTitle: { color: theme.white, fontSize: 13, fontWeight: '700' },
  finderArtist: { color: theme.muted, fontSize: 11, marginTop: 2 },
  finderAddBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: theme.glassBorder,
  },
  finderAddText: { color: theme.white, fontSize: 11.5, fontWeight: '700' },
  listWrap: { paddingHorizontal: 10, paddingTop: 4 },
  trackRowWrap: { flexDirection: 'row', alignItems: 'center' },
  removeBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
  },
  removeGlyph: { color: theme.dim, fontSize: 12, fontWeight: '700' },
  emptyBox: {
    marginHorizontal: 8,
    padding: 22,
    borderRadius: 16,
    backgroundColor: theme.glass,
    borderWidth: 1,
    borderColor: theme.glassBorder,
    alignItems: 'center',
    gap: 6,
  },
  emptyText: { color: theme.white, fontSize: 14, fontWeight: '700' },
  emptySub: { color: theme.muted, fontSize: 12, textAlign: 'center' },
  miniDock: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 18,
    height: 60,
    borderRadius: 16,
    backgroundColor: 'rgba(22, 24, 30, 0.96)',
    borderWidth: 1,
    borderColor: theme.glassBorderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 10,
  },
  miniCover: { width: 42, height: 42, borderRadius: 8, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  miniBrand: { color: '#fff', fontSize: 10, fontWeight: '900', fontStyle: 'italic' },
  miniMeta: { flex: 1, minWidth: 0 },
  miniTitle: { color: theme.white, fontSize: 13, fontWeight: '700' },
  miniArtist: { color: theme.muted, fontSize: 11, marginTop: 2 },
  miniPlayBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: theme.white, alignItems: 'center', justifyContent: 'center' },
  miniPlayGlyph: { color: '#08090c', fontSize: 13, fontWeight: '900' },
});
