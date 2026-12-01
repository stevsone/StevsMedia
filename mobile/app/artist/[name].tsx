import { useMemo, useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { TrackRow } from '../../components/TrackRow';
import { MusicTrack } from '../../src/data/tracks';
import { useMusic } from '../../src/providers/MusicProvider';
import { formattedMetric, pluralizeListeners, theme, trackCountLabel } from '../../src/theme';

export default function ArtistDetailScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const artistName = decodeURIComponent(String(name || '')).trim();

  const {
    allTracks,
    current,
    playing,
    favorites,
    playlists,
    followedArtists,
    shuffleMode,
    play,
    toggle,
    cycleShuffle,
    toggleFavorite,
    toggleFollowArtist,
    addToPlaylist,
    addToQueue,
    getArtistListeners,
    getTrackPlays,
    setPlayerSheetOpen,
  } = useMusic();

  const [showAllTracks, setShowAllTracks] = useState(false);
  const [pickTrack, setPickTrack] = useState<MusicTrack | null>(null);
  const [artistMenuOpen, setArtistMenuOpen] = useState(false);

  const artistTracks = useMemo(() => {
    const target = artistName.toLowerCase();
    return allTracks.filter((t) =>
      t.artist
        .split(/,\s*/)
        .map((a) => a.trim().toLowerCase())
        .includes(target)
    );
  }, [allTracks, artistName]);

  const releases = useMemo(() => {
    const seen = new Map<string, MusicTrack>();
    for (const track of artistTracks) {
      if (!seen.has(track.releaseKey)) seen.set(track.releaseKey, track);
    }
    return [...seen.values()];
  }, [artistTracks]);

  const visibleTracks = showAllTracks ? artistTracks : artistTracks.slice(0, 5);
  const heroTrack = artistTracks[0];
  const listeners = getArtistListeners(artistName);
  const isFollowing = followedArtists.includes(artistName);
  const isPlayingArtist = Boolean(current && artistTracks.some((t) => t.id === current.id));

  const onMainPlay = () => {
    if (!artistTracks.length) return;
    if (isPlayingArtist) {
      toggle();
    } else {
      play(artistTracks[0], artistTracks);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={[heroTrack?.color || '#2a2d35', '#121318', theme.bg]}
          locations={[0, 0.58, 1]}
          style={styles.hero}
        >
          <View style={styles.navBar}>
            <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
              <Text style={styles.backText}>← Назад</Text>
            </Pressable>
            <View style={styles.verifiedPill}>
              <Text style={styles.verifiedText}>✓ Подтверждено StevsMedia</Text>
            </View>
          </View>

          <View style={styles.artistBanner}>
            <View style={[styles.avatarWrap, { backgroundColor: heroTrack?.color || '#26282e' }]}>
              {heroTrack?.cover ? (
                <Image source={heroTrack.cover} style={styles.coverImg} />
              ) : (
                <Text style={styles.avatarInitial}>{artistName.slice(0, 2).toUpperCase()}</Text>
              )}
            </View>
            <View style={styles.heroInfo}>
              <Text style={styles.artistTitle}>{artistName}</Text>
              <Text style={styles.listenersText}>
                {formattedMetric(listeners)} {pluralizeListeners(listeners)} за месяц
              </Text>
              <Text style={styles.metaText}>
                {trackCountLabel(artistTracks.length)} · {releases.length} релиз(а)
              </Text>
            </View>
          </View>

          <View style={styles.actionRow}>
            <Pressable onPress={onMainPlay} style={styles.playPill}>
              <Text style={styles.playPillText}>
                {isPlayingArtist && playing ? 'Ⅱ Пауза' : '▶ Слушать'}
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
              onPress={() => toggleFollowArtist(artistName)}
              style={[styles.followBtn, isFollowing && styles.followBtnActive]}
            >
              <Text style={styles.followBtnText}>
                {isFollowing ? '✓ Уже подписаны' : 'Подписаться'}
              </Text>
            </Pressable>
            <Pressable onPress={() => setArtistMenuOpen(true)} style={styles.artistMoreBtn} accessibilityLabel="Другие действия исполнителя">
              <Text style={styles.artistMoreText}>•••</Text>
            </Pressable>
          </View>
        </LinearGradient>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Популярные треки</Text>
            {artistTracks.length > 5 && (
              <Pressable onPress={() => setShowAllTracks((v) => !v)} hitSlop={8}>
                <Text style={styles.toggleMore}>{showAllTracks ? 'Свернуть' : 'Ещё'}</Text>
              </Pressable>
            )}
          </View>

          {visibleTracks.map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              index={idx}
              active={current?.id === track.id}
              playing={playing}
              plays={getTrackPlays(track.id)}
              favorite={favorites.includes(track.id)}
              onPlay={() => play(track, artistTracks)}
              onFavorite={() => toggleFavorite(track.id)}
              onAddPlaylist={() => setPickTrack(track)}
              onAddQueue={() => addToQueue(track)}
            />
          ))}
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { paddingHorizontal: 6, marginBottom: 12 }]}>
            Релизы и версии
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.releaseRail}>
            {releases.map((rel) => (
              <Pressable
                key={rel.releaseKey}
                onPress={() =>
                  router.push(`/release/${encodeURIComponent(rel.releaseKey)}` as never)
                }
                style={styles.releaseCard}
              >
                <View style={[styles.releaseCover, { backgroundColor: rel.color }]}>
                  {rel.cover ? (
                    <Image source={rel.cover} style={styles.coverImg} />
                  ) : (
                    <Text style={styles.releaseMark}>SM</Text>
                  )}
                </View>
                <Text numberOfLines={1} style={styles.releaseTitle}>{rel.releaseTitle}</Text>
                <Text numberOfLines={1} style={styles.releaseSub}>Сингл · 5 версий</Text>
              </Pressable>
            ))}
          </ScrollView>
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
            <Text style={styles.modalSub} numberOfLines={1}>{pickTrack?.title}</Text>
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
      <Modal visible={artistMenuOpen} transparent animationType="fade" onRequestClose={() => setArtistMenuOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setArtistMenuOpen(false)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>{artistName}</Text>
            <Text style={styles.modalSub}>Действия исполнителя</Text>
            <Pressable style={styles.modalRow} onPress={() => { toggleFollowArtist(artistName); setArtistMenuOpen(false); }}>
              <Text style={styles.modalRowText}>{isFollowing ? 'Отписаться' : 'Подписаться'}</Text>
            </Pressable>
            <Pressable style={styles.modalRow} onPress={() => { if (artistTracks.length) play(artistTracks[0], artistTracks); setArtistMenuOpen(false); }}>
              <Text style={styles.modalRowText}>К радио по исполнителю</Text>
            </Pressable>
            <Pressable style={styles.modalRow} onPress={() => { setArtistMenuOpen(false); void Share.share({ message: `${artistName} — StevsMedia` }); }}>
              <Text style={styles.modalRowText}>Поделиться</Text>
            </Pressable>
            <Pressable style={styles.modalRow} onPress={() => { setArtistMenuOpen(false); Alert.alert('Пожаловаться', 'Обращение не отправлено: в приложении пока нет подключённого сервиса поддержки.'); }}>
              <Text style={styles.modalRowText}>Пожаловаться</Text>
            </Pressable>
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
  verifiedPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: theme.glassBorderStrong,
  },
  verifiedText: { color: theme.platinum, fontSize: 10.5, fontWeight: '700' },
  artistBanner: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatarWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  coverImg: { width: '100%', height: '100%' },
  avatarInitial: { color: '#fff', fontSize: 28, fontWeight: '900' },
  heroInfo: { flex: 1, minWidth: 0 },
  artistTitle: { color: theme.white, fontSize: 30, fontWeight: '900', letterSpacing: -0.7 },
  listenersText: { color: theme.platinum, fontSize: 13, fontWeight: '700', marginTop: 4 },
  metaText: { color: theme.muted, fontSize: 12, marginTop: 4 },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 20,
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
  iconCircleActive: { backgroundColor: theme.white, borderColor: theme.white },
  iconCircleText: { color: theme.white, fontSize: 18, fontWeight: '800' },
  iconCircleTextActive: { color: '#08090c' },
  followBtn: {
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.glassBorderStrong,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  followBtnActive: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderColor: theme.white,
  },
  followBtnText: { color: theme.white, fontSize: 12.5, fontWeight: '700' },
  artistMoreBtn: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 21 },
  artistMoreText: { color: theme.platinum, fontSize: 20, fontWeight: '800', letterSpacing: 2 },
  section: { paddingHorizontal: 12, marginTop: 14 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    marginBottom: 8,
  },
  sectionTitle: { color: theme.white, fontSize: 18, fontWeight: '800' },
  toggleMore: { color: theme.platinum, fontSize: 13, fontWeight: '700' },
  releaseRail: { gap: 12, paddingHorizontal: 6, paddingBottom: 8 },
  releaseCard: {
    width: 146,
    padding: 10,
    borderRadius: 16,
    backgroundColor: theme.glass,
    borderWidth: 1,
    borderColor: theme.glassBorder,
  },
  releaseCover: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 11,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  releaseMark: { color: '#fff', fontSize: 20, fontWeight: '900', fontStyle: 'italic' },
  releaseTitle: { color: theme.white, fontSize: 13, fontWeight: '800' },
  releaseSub: { color: theme.muted, fontSize: 11, marginTop: 3 },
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
