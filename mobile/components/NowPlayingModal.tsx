import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useMusic } from '../src/providers/MusicProvider';
import { formatSec, theme } from '../src/theme';

export function NowPlayingModal() {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const {
    current,
    allTracks,
    queue,
    queueIndex,
    playing,
    progress,
    duration,
    favorites,
    shuffleMode,
    repeatMode,
    crossfadeEnabled,
    crossfadeSeconds,
    connectDevices,
    activeDeviceId,
    playerSheetOpen,
    setPlayerSheetOpen,
    setQueueSheetOpen,
    setConnectSheetOpen,
    play,
    toggle,
    stop,
    seekTo,
    next,
    cycleShuffle,
    cycleRepeat,
    toggleFavorite,
    playlists,
    addToPlaylist,
  } = useMusic();

  const [barWidth, setBarWidth] = useState(280);
  const [pickPlOpen, setPickPlOpen] = useState(false);
  const [detailTab, setDetailTab] = useState<'queue' | 'about' | 'similar'>('queue');

  if (!current) return null;

  const pct = duration > 0 ? Math.min(100, (progress / duration) * 100) : 0;
  const liked = favorites.includes(current.id);
  const activeDev = connectDevices.find((d) => d.id === activeDeviceId);
  const mainArtist = current.artist.split(/,\s*/)[0];

  const handleSeek = (locationX: number) => {
    if (barWidth <= 0 || duration <= 0) return;
    const ratio = Math.max(0, Math.min(1, locationX / barWidth));
    seekTo(ratio * duration);
  };

  return (
    <Modal
      visible={playerSheetOpen}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={() => setPlayerSheetOpen(false)}
    >
      <View style={[styles.root, { paddingTop: Math.max(insets.top, 16), paddingBottom: Math.max(insets.bottom, 20) }]}>
        <LinearGradient
          colors={[current.color || '#22242a', '#0c0d10', '#060709']}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />

        <ScrollView style={styles.playerScroll} contentContainerStyle={styles.playerContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={() => setPlayerSheetOpen(false)} style={styles.headBtn} hitSlop={12}>
            <Text style={styles.headIcon}>⌄</Text>
          </Pressable>
          <Pressable
            style={styles.headCenter}
            onPress={() => {
              setPlayerSheetOpen(false);
              router.push(`/release/${encodeURIComponent(current.releaseKey)}` as never);
            }}
          >
            <Text style={styles.eyebrow}>РЕЛИЗ · ВСЕ ВЕРСИИ</Text>
            <Text numberOfLines={1} style={styles.releaseName}>
              {current.releaseTitle}
            </Text>
          </Pressable>
          <Pressable onPress={() => setPickPlOpen((v) => !v)} style={styles.headBtn} hitSlop={12}>
            <Text style={styles.headIcon}>＋</Text>
          </Pressable>
        </View>

        <View style={styles.artContainer}>
          <View style={[styles.artBox, { backgroundColor: current.color, maxWidth: Math.min(330, Math.max(190, windowHeight * 0.36)) }]}>
            {current.cover ? (
              <Image source={current.cover} style={styles.artImg} />
            ) : (
              <Text style={styles.artFallback}>SM</Text>
            )}
          </View>
        </View>

        <View style={styles.waveform} accessibilityLabel="Визуализация аудио">
          {Array.from({ length: 42 }, (_, index) => {
            const height = 4 + ((index * 17 + Math.floor(progress / 2)) % 22);
            return <View key={index} style={[styles.waveBar, { height, opacity: index / 42 < pct / 100 ? 0.95 : playing ? 0.7 : 0.38 }]} />;
          })}
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaText}>
            <View style={styles.titleWrap}>
              <Text numberOfLines={2} style={styles.title}>
                {current.title}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                setPlayerSheetOpen(false);
                router.push(`/artist/${encodeURIComponent(mainArtist)}` as never);
              }}
            >
              <Text numberOfLines={1} style={styles.artist}>
                {current.artist} ›
              </Text>
            </Pressable>
          </View>
          <Pressable onPress={() => toggleFavorite(current.id)} style={styles.heartBtn} hitSlop={12}>
            <Text style={[styles.heart, liked && styles.hearted]}>{liked ? '♥' : '♡'}</Text>
          </Pressable>
        </View>

        {/* Interactive touch seek bar */}
        <View style={styles.seekSection}>
          <Pressable
            onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
            onPress={(e) => handleSeek(e.nativeEvent.locationX)}
            style={styles.seekHitArea}
          >
            <View style={styles.seekTrack}>
              <View style={[styles.seekFill, { width: `${pct}%` }]} />
              <View style={[styles.seekThumb, { left: `${pct}%` }]} />
            </View>
          </Pressable>
          <View style={styles.timeRow}>
            <Text style={styles.timeText}>{formatSec(progress)}</Text>
            <Text style={styles.versionTag}>{current.versionLabel}</Text>
            <Text style={styles.timeText}>{formatSec(duration)}</Text>
          </View>
        </View>

        {/* Main transport controls */}
        <View style={styles.transport}>
          <Pressable onPress={cycleShuffle} style={styles.subCtrl} hitSlop={10}>
            <Text style={[styles.subCtrlText, shuffleMode > 0 && styles.activeCtrl]}>
              {shuffleMode === 2 ? '⇄✦' : '⇄'}
            </Text>
          </Pressable>
          <Pressable onPress={() => next(-1)} style={styles.skipBtn} hitSlop={10}>
            <Text style={styles.skipIcon}>⏮</Text>
          </Pressable>
          <Pressable onPress={toggle} style={styles.playCircle}>
            <Text style={styles.playIcon}>{playing ? 'Ⅱ' : '▶'}</Text>
          </Pressable>
          <Pressable onPress={() => next(1)} style={styles.skipBtn} hitSlop={10}>
            <Text style={styles.skipIcon}>⏭</Text>
          </Pressable>
          <Pressable onPress={cycleRepeat} style={styles.subCtrl} hitSlop={10}>
            <Text style={[styles.subCtrlText, repeatMode > 0 && styles.activeCtrl]}>
              {repeatMode === 1 ? '↻1' : '↻'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.detailTabs}>
          {(['queue', 'about', 'similar'] as const).map((tab) => (
            <Pressable key={tab} onPress={() => setDetailTab(tab)} style={[styles.detailTab, detailTab === tab && styles.detailTabActive]}>
              <Text style={[styles.detailTabText, detailTab === tab && styles.detailTabTextActive]}>{tab === 'queue' ? 'Очередь' : tab === 'about' ? 'О треке' : 'Похожие'}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.detailContent}>
          {detailTab === 'queue' && (queue.slice(queueIndex + 1, queueIndex + 4).length ? queue.slice(queueIndex + 1, queueIndex + 4).map((item) => (
            <Pressable key={item.id} onPress={() => play(item, queue)} style={styles.detailTrackRow}>
              <Text numberOfLines={1} style={styles.detailTrackTitle}>{item.title}</Text><Text numberOfLines={1} style={styles.detailTrackArtist}>{item.artist}</Text>
            </Pressable>
          )) : <Text style={styles.detailEmpty}>Следующих треков пока нет.</Text>)}
          {detailTab === 'about' && <View style={styles.detailInfo}><Text style={styles.detailInfoTitle}>{current.title}</Text><Text style={styles.detailInfoText}>{current.artist}</Text><Text style={styles.detailInfoText}>{current.releaseTitle}</Text></View>}
          {detailTab === 'similar' && (() => {
            const similar = allTracks.filter((item) => item.id !== current.id && (item.style === current.style || item.artist.split(/,\s*/).some((artist) => current.artist.split(/,\s*/).includes(artist)))).slice(0, 3);
            return similar.length ? similar.map((item) => <Pressable key={item.id} onPress={() => play(item, similar)} style={styles.detailTrackRow}><Text numberOfLines={1} style={styles.detailTrackTitle}>{item.title}</Text><Text numberOfLines={1} style={styles.detailTrackArtist}>{item.artist}</Text></Pressable>) : <Text style={styles.detailEmpty}>Похожие треки не найдены.</Text>;
          })()}
        </View>

        {/* Bottom glass utility bar */}
        <View style={styles.utilityBar}>
          <Pressable onPress={() => setConnectSheetOpen(true)} style={styles.utilPill}>
            <Text style={styles.utilText}>◎ {activeDev?.label ?? 'Connect'}</Text>
          </Pressable>
          <Pressable onPress={stop} style={styles.utilPill}>
            <Text style={styles.utilText}>■ Стоп</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setQueueSheetOpen(true);
            }}
            style={styles.utilPill}
          >
            <Text style={styles.utilText}>≡ Очередь</Text>
          </Pressable>
        </View>
        {crossfadeEnabled && (
          <Text style={styles.cfHint}>Плавный переход Crossfade · {crossfadeSeconds} сек.</Text>
        )}
        </ScrollView>

        {pickPlOpen && (
          <View style={styles.playlistPicker}>
            <View style={styles.pickerHead}>
              <Text style={styles.pickerTitle}>Добавить в плейлист</Text>
              <Pressable onPress={() => setPickPlOpen(false)}>
                <Text style={styles.pickerClose}>×</Text>
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 160 }}>
              {playlists.map((pl) => (
                <Pressable
                  key={pl.id}
                  onPress={() => {
                    addToPlaylist(pl.id, current.id);
                    setPickPlOpen(false);
                  }}
                  style={styles.pickerRow}
                >
                  <Text style={styles.pickerRowText}>{pl.name}</Text>
                  <Text style={styles.pickerRowPlus}>＋</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.bg,
    paddingHorizontal: 22,
    justifyContent: 'space-between',
  },
  playerScroll: { flex: 1 },
  playerContent: { flexGrow: 1, justifyContent: 'space-between', paddingBottom: 8, gap: 8 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headIcon: {
    color: theme.white,
    fontSize: 22,
    lineHeight: 24,
  },
  headCenter: {
    flex: 1,
    alignItems: 'center',
  },
  eyebrow: {
    color: theme.muted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  releaseName: {
    color: theme.white,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  artContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  waveform: { height: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 2, marginVertical: 2, paddingHorizontal: 2 },
  waveBar: { flex: 1, minWidth: 2, borderRadius: 3, backgroundColor: theme.platinum },
  artBox: {
    width: '100%',
    maxWidth: 330,
    aspectRatio: 1,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.65,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 16 },
    elevation: 14,
  },
  artImg: {
    width: '100%',
    height: '100%',
  },
  artFallback: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 64,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  metaText: {
    flex: 1,
    minWidth: 0,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  artist: {
    color: theme.silver,
    fontSize: 15,
    fontWeight: '600',
    marginTop: 4,
  },
  heartBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heart: {
    color: theme.muted,
    fontSize: 24,
  },
  hearted: {
    color: '#ffffff',
  },
  seekSection: {
    marginTop: 6,
  },
  seekHitArea: {
    paddingVertical: 14,
  },
  seekTrack: {
    height: 4,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.22)',
    justifyContent: 'center',
  },
  seekFill: {
    height: 4,
    borderRadius: 4,
    backgroundColor: theme.white,
  },
  seekThumb: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
    backgroundColor: '#ffffff',
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeText: {
    color: theme.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  versionTag: {
    color: theme.silver,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  transport: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    marginVertical: 6,
  },
  detailTabs: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(255,255,255,0.06)' },
  detailTab: { flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  detailTabActive: { backgroundColor: 'rgba(255,255,255,0.16)' },
  detailTabText: { color: theme.muted, fontSize: 12, fontWeight: '700' },
  detailTabTextActive: { color: theme.white },
  detailContent: { minHeight: 66, maxHeight: 118, overflow: 'hidden' },
  detailTrackRow: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(255,255,255,0.1)' },
  detailTrackTitle: { color: theme.white, fontSize: 12, fontWeight: '700' },
  detailTrackArtist: { color: theme.muted, fontSize: 10, marginTop: 2 },
  detailEmpty: { color: theme.muted, fontSize: 12, textAlign: 'center', paddingVertical: 18 },
  detailInfo: { padding: 11, gap: 5, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.06)' },
  detailInfoTitle: { color: theme.white, fontSize: 13, fontWeight: '800' },
  detailInfoText: { color: theme.muted, fontSize: 11 },
  subCtrl: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subCtrlText: {
    color: theme.muted,
    fontSize: 18,
    fontWeight: '700',
  },
  activeCtrl: {
    color: '#ffffff',
  },
  skipBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipIcon: {
    color: '#ffffff',
    fontSize: 26,
  },
  playCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#f5f6f8',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 16,
  },
  playIcon: {
    color: '#090a0d',
    fontSize: 24,
    fontWeight: '900',
  },
  utilityBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  utilPill: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.075)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
  },
  utilText: {
    color: theme.platinum,
    fontSize: 11,
    fontWeight: '700',
  },
  cfHint: {
    textAlign: 'center',
    color: theme.dim,
    fontSize: 10,
    marginTop: 6,
  },
  playlistPicker: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 24,
    borderRadius: 18,
    padding: 16,
    backgroundColor: 'rgba(20, 22, 27, 0.97)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  pickerHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  pickerTitle: {
    color: theme.white,
    fontSize: 15,
    fontWeight: '800',
  },
  pickerClose: {
    color: theme.muted,
    fontSize: 24,
  },
  pickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.line,
  },
  pickerRowText: {
    color: theme.white,
    fontSize: 14,
    fontWeight: '600',
  },
  pickerRowPlus: {
    color: theme.platinum,
    fontSize: 18,
  },
});
