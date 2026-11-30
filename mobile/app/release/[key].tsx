import { useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { TrackRow } from '../../components/TrackRow';
import { getReleaseVersions, MusicTrack } from '../../src/data/tracks';
import { useMusic } from '../../src/providers/MusicProvider';
import { theme, trackCountLabel } from '../../src/theme';

export default function ReleaseDetailScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const decodedKey = decodeURIComponent(String(key || ''));
  const {
    allTracks,
    current,
    playing,
    favorites,
    playlists,
    savedReleaseKeys,
    followedArtists,
    shuffleMode,
    play,
    toggle,
    cycleShuffle,
    toggleFavorite,
    toggleSavedRelease,
    toggleFollowArtist,
    addToPlaylist,
    addToQueue,
    getTrackPlays,
    setPlayerSheetOpen,
  } = useMusic();

  const [pickTrack, setPickTrack] = useState<MusicTrack | null>(null);

  const versions = useMemo(() => {
    const found = getReleaseVersions(decodedKey, allTracks);
    if (found.length) return found;
    return allTracks.filter((t) => t.releaseKey === decodedKey.toLowerCase());
  }, [decodedKey, allTracks]);

  const primary = versions[0];
  const primaryArtist = primary ? primary.artist.split(/,\s*/)[0].trim() : '';
  const releaseKey = primary?.releaseKey || decodedKey.toLowerCase();
  const isSaved = savedReleaseKeys.includes(releaseKey);
  const isFollowing = Boolean(primaryArtist && followedArtists.includes(primaryArtist));
  const isPlayingThisRelease = Boolean(current && versions.some((v) => v.id === current.id));

  const onMainPlay = () => {
    if (!versions.length) return;
    if (isPlayingThisRelease) {
      toggle();
    } else {
      play(versions[0], versions);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={[primary?.color || '#2b2d34', '#111216', theme.bg]}
          locations={[0, 0.55, 1]}
          style={styles.hero}
        >
          <View style={styles.navBar}>
            <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
              <Text style={styles.backText}>← Назад</Text>
            </Pressable>
            <View style={styles.badgePill}>
              <Text style={styles.badgeText}>SM · RELEASE</Text>
            </View>
          </View>

          <View style={[styles.coverWrap, { backgroundColor: primary?.color || '#25272d' }]}>
            {primary?.cover ? (
              <Image source={primary.cover} style={styles.coverImg} />
            ) : (
              <Text style={styles.coverMark}>SM</Text>
            )}
          </View>

          <Text style={styles.kicker}>СИНГЛ · ВСЕ ВЕРСИИ РЕЛИЗА</Text>
          <Text style={styles.title}>{primary?.releaseTitle || decodedKey}</Text>

          {Boolean(primaryArtist) && (
            <Pressable
              onPress={() =>
                router.push(`/artist/${encodeURIComponent(primaryArtist)}` as never)
              }
              style={styles.artistLinkRow}
            >
              <View style={styles.artistMiniAvatar}>
                <Text style={styles.artistMiniInitial}>{primaryArtist.slice(0, 1).toUpperCase()}</Text>
              </View>
              <Text style={styles.artistLinkText}>{primary?.artist}</Text>
              <Text style={styles.artistChevron}>›</Text>
            </Pressable>
          )}

          <Text style={styles.meta}>
            {trackCountLabel(versions.length)} · {primary?.style || 'StevsMedia'}
          </Text>

          <View style={styles.actionRow}>
            <Pressable onPress={onMainPlay} style={styles.playPill}>
              <Text style={styles.playPillText}>
                {isPlayingThisRelease && playing ? 'Ⅱ Пауза' : '▶ Слушать'}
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

            <Pressable
              onPress={() => toggleSavedRelease(releaseKey)}
              style={[styles.iconCircle, isSaved && styles.iconCircleActive]}
            >
              <Text style={[styles.iconCircleText, isSaved && styles.iconCircleTextActive]}>
                {isSaved ? '✓' : '＋'}
              </Text>
            </Pressable>

            {Boolean(primaryArtist) && (
              <Pressable
                onPress={() => toggleFollowArtist(primaryArtist)}
                style={[styles.followBtn, isFollowing && styles.followBtnActive]}
              >
                <Text style={[styles.followBtnText, isFollowing && styles.followBtnTextActive]}>
                  {isFollowing ? '✓ Подписка' : 'Подписаться'}
                </Text>
              </Pressable>
            )}
          </View>
        </LinearGradient>

        <View style={styles.listWrap}>
          <View style={styles.listHeader}>
            <Text style={styles.sectionTitle}>Версии релиза</Text>
            <Text style={styles.sectionHint}>Скорость и тон синхронизированы</Text>
          </View>

          {versions.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>Версии для этого релиза не найдены.</Text>
            </View>
          ) : (
            versions.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                active={current?.id === track.id}
                playing={playing}
                plays={getTrackPlays(track.id)}
                favorite={favorites.includes(track.id)}
                onPlay={() => play(track, versions)}
                onFavorite={() => toggleFavorite(track.id)}
                onAddPlaylist={() => setPickTrack(track)}
                onAddQueue={() => addToQueue(track)}
              />
            ))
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

      <Modal visible={Boolean(pickTrack)} transparent animationType="fade" onRequestClose={() => setPickTrack(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setPickTrack(null)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>Добавить в плейлист</Text>
            <Text style={styles.modalSub} numberOfLines={1}>
              {pickTrack?.title}
            </Text>
            {playlists.length === 0 ? (
              <Text style={styles.modalEmpty}>Создай плейлист во вкладке «Медиатека».</Text>
            ) : (
              playlists.map((pl) => (
                <Pressable
                  key={pl.id}
                  onPress={() => {
                    if (pickTrack) addToPlaylist(pl.id, pickTrack.id);
                    setPickTrack(null);
                  }}
                  style={styles.modalRow}
                >
                  <Text style={styles.modalRowText}>{pl.name}</Text>
                  <Text style={styles.modalRowCount}>{trackCountLabel(pl.trackIds.length)}</Text>
                </Pressable>
              ))
            )}
          </Pressable>
        </Pressable>
      </Modal>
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
    width: 210,
    height: 210,
    borderRadius: 18,
    overflow: 'hidden',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    marginBottom: 18,
  },
  coverImg: { width: '100%', height: '100%' },
  coverMark: { color: '#fff', fontSize: 40, fontWeight: '900', fontStyle: 'italic' },
  kicker: {
    color: theme.silver,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  title: {
    color: theme.white,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  artistLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  artistMiniAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  artistMiniInitial: { color: theme.white, fontSize: 11, fontWeight: '900' },
  artistLinkText: { color: theme.platinum, fontSize: 14, fontWeight: '700' },
  artistChevron: { color: theme.muted, fontSize: 18, marginTop: -1 },
  meta: { color: theme.muted, fontSize: 12, marginTop: 8 },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
    flexWrap: 'wrap',
  },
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
  iconCircleActive: {
    backgroundColor: theme.white,
    borderColor: theme.white,
  },
  iconCircleText: { color: theme.white, fontSize: 18, fontWeight: '800' },
  iconCircleTextActive: { color: '#08090c' },
  followBtn: {
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.glassBorderStrong,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  followBtnActive: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderColor: theme.white,
  },
  followBtnText: { color: theme.white, fontSize: 12, fontWeight: '700' },
  followBtnTextActive: { color: theme.white },
  listWrap: { paddingHorizontal: 12, paddingTop: 6 },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    marginBottom: 8,
  },
  sectionTitle: { color: theme.white, fontSize: 18, fontWeight: '800' },
  sectionHint: { color: theme.dim, fontSize: 11 },
  emptyBox: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: theme.glass,
    borderWidth: 1,
    borderColor: theme.glassBorder,
    alignItems: 'center',
  },
  emptyText: { color: theme.muted, fontSize: 13 },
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
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'center', padding: 20 },
  modalCard: {
    backgroundColor: '#15171d',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.glassBorderStrong,
    padding: 18,
    gap: 10,
  },
  modalTitle: { color: theme.white, fontSize: 17, fontWeight: '800' },
  modalSub: { color: theme.muted, fontSize: 12, marginBottom: 4 },
  modalEmpty: { color: theme.muted, fontSize: 13, paddingVertical: 8 },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  modalRowText: { color: theme.white, fontSize: 14, fontWeight: '700' },
  modalRowCount: { color: theme.muted, fontSize: 12 },
});
