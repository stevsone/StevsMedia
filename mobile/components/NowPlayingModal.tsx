import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useMusic, usePlaybackProgress } from '../src/providers/MusicProvider';
import { accentTextColor, formatSec, hexToRgba, theme } from '../src/theme';
import { AppIcon } from './Icons';

export function NowPlayingModal() {
  const { current, playerSheetOpen } = useMusic();
  if (!current || !playerSheetOpen) return null;
  return <NowPlayingModalBody />;
}

function NowPlayingModalBody() {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { progress, duration } = usePlaybackProgress();
  const {
    current,
    allTracks,
    queue,
    queueIndex,
    playing,
    favorites,
    shuffleMode,
    repeatMode,
    crossfadeEnabled,
    crossfadeSeconds,
    accentColor,
    connectDevices,
    activeDeviceId,
    localDeviceId,
    isRemoteControlling,
    activeDeviceLabel,
    switchConnectDevice,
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
  const mainArtist = current.artist.split(/,\s*/)[0]?.trim() || current.artist;

  const handleSeek = (locationX: number) => {
    if (barWidth <= 0 || duration <= 0) return;
    const ratio = Math.max(0, Math.min(1, locationX / barWidth));
    seekTo(ratio * duration);
  };

  const artSize = Math.min(340, Math.max(220, Math.round(windowHeight * 0.37)));

  return (
    <Modal
      visible={playerSheetOpen}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={() => setPlayerSheetOpen(false)}
    >
      <View style={[styles.root, { paddingTop: Math.max(insets.top, 14), paddingBottom: Math.max(insets.bottom, 18) }]}>
        <LinearGradient
          colors={[current.color || '#282026', '#101218', '#07080b']}
          locations={[0, 0.52, 1]}
          style={StyleSheet.absoluteFill}
        />

        <ScrollView style={styles.playerScroll} contentContainerStyle={styles.playerContent} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={() => setPlayerSheetOpen(false)} style={styles.headBtn} hitSlop={12}>
              <AppIcon name="chevron-down" size={24} color="#ffffff" />
            </Pressable>
            <Pressable
              style={styles.headCenter}
              onPress={() => {
                setPlayerSheetOpen(false);
                router.push(`/release/${encodeURIComponent(current.releaseKey)}` as never);
              }}
            >
              <Text style={styles.eyebrow}>ИГРАЕТ ИЗ АЛЬБОМА</Text>
              <Text numberOfLines={1} style={styles.releaseName}>
                {current.releaseTitle}
              </Text>
            </Pressable>
            <Pressable onPress={() => setPickPlOpen((v) => !v)} style={styles.headBtn} hitSlop={12}>
              <AppIcon name="plus" size={22} color="#ffffff" />
            </Pressable>
          </View>

          {/* Artwork */}
          <View style={styles.artContainer}>
            <View style={[styles.artBox, { width: artSize, height: artSize, backgroundColor: current.color }]}>
              {current.cover ? (
                <Image source={current.cover} style={styles.artImg} />
              ) : (
                <AppIcon name="music" size={64} color={theme.silver} />
              )}
            </View>
          </View>

          {/* Waveform */}
          <View style={styles.waveform} accessibilityLabel="Визуализация аудио">
            {Array.from({ length: 42 }, (_, index) => {
              const env = Math.sin((index / 41) * Math.PI);
              const raw = 5 + ((index * 19 + Math.floor(progress * 2)) % 22);
              const height = Math.max(4, Math.round(raw * (0.45 + 0.55 * env)));
              const played = index / 42 <= pct / 100;
              return (
                <View
                  key={index}
                  style={[
                    styles.waveBar,
                    {
                      height,
                      backgroundColor: played ? '#ffffff' : 'rgba(255,255,255,0.28)',
                    },
                  ]}
                />
              );
            })}
          </View>

          {/* Track Meta + Add/Save */}
          <View style={styles.metaRow}>
            <View style={styles.metaText}>
              <Text numberOfLines={2} style={styles.title}>
                {current.title}
              </Text>
              <Pressable
                onPress={() => {
                  setPlayerSheetOpen(false);
                  router.push(`/artist/${encodeURIComponent(mainArtist)}` as never);
                }}
              >
                <Text numberOfLines={1} style={styles.artist}>
                  {current.artist}
                </Text>
              </Pressable>
            </View>
            <Pressable onPress={() => toggleFavorite(current.id)} style={styles.heartBtn} hitSlop={12}>
              <AppIcon
                name={liked ? 'check-circle' : 'plus-circle'}
                size={28}
                color={liked ? accentColor : 'rgba(255,255,255,0.88)'}
              />
            </Pressable>
          </View>

          {/* Interactive Seek Bar */}
          <View style={styles.seekSection}>
            <Pressable
              onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
              onPress={(e) => handleSeek(e.nativeEvent.locationX)}
              style={styles.seekHitArea}
            >
              <View style={styles.seekTrack}>
                <View style={[styles.seekFill, { width: `${pct}%`, backgroundColor: accentColor }]} />
                <View style={[styles.seekThumb, { left: `${pct}%` }]} />
              </View>
            </Pressable>
            <View style={styles.timeRow}>
              <Text style={styles.timeText}>{formatSec(progress)}</Text>
              {current.year ? <Text style={styles.versionTag}>{current.year}</Text> : null}
              <Text style={styles.timeText}>{formatSec(duration)}</Text>
            </View>
          </View>

          {/* Transport Controls */}
          <View style={styles.transport}>
            <Pressable onPress={cycleShuffle} style={styles.subCtrl} hitSlop={10}>
              <AppIcon
                name={shuffleMode === 2 ? 'shuffle-smart' : 'shuffle'}
                size={22}
                color={shuffleMode > 0 ? accentColor : theme.silver}
              />
              {shuffleMode > 0 && <View style={[styles.activeDot, { backgroundColor: accentColor }]} />}
            </Pressable>
            <Pressable onPress={() => next(-1)} style={styles.skipBtn} hitSlop={10}>
              <AppIcon name="skip-prev" size={30} color="#ffffff" />
            </Pressable>
            <Pressable onPress={toggle} style={[styles.playCircle, { backgroundColor: '#ffffff' }]}>
              <AppIcon name={playing ? 'pause' : 'play'} size={28} color="#08090c" />
            </Pressable>
            <Pressable onPress={() => next(1)} style={styles.skipBtn} hitSlop={10}>
              <AppIcon name="skip-next" size={30} color="#ffffff" />
            </Pressable>
            <Pressable onPress={cycleRepeat} style={styles.subCtrl} hitSlop={10}>
              <AppIcon
                name={repeatMode === 1 ? 'repeat-one' : 'repeat'}
                size={22}
                color={repeatMode > 0 ? accentColor : theme.silver}
              />
              {repeatMode > 0 && <View style={[styles.activeDot, { backgroundColor: accentColor }]} />}
            </Pressable>
          </View>

          {/* Live StevsMedia Connect Banner when another device is playing */}
          {isRemoteControlling && (
            <View
              style={[
                styles.connectBanner,
                {
                  backgroundColor: hexToRgba(accentColor, 0.16),
                  borderColor: hexToRgba(accentColor, 0.45),
                },
              ]}
            >
              <AppIcon name="devices" size={16} color={accentColor} />
              <Text numberOfLines={1} style={styles.connectBannerText}>
                {playing ? `Играет на: ${activeDeviceLabel}` : `Пауза на: ${activeDeviceLabel}`}
              </Text>
              <Pressable
                onPress={() => switchConnectDevice(localDeviceId, { forcePlay: true })}
                style={[styles.connectTakeOver, { backgroundColor: accentColor }]}
              >
                <Text style={[styles.connectTakeOverText, { color: accentTextColor(accentColor) }]}>
                  Слушать здесь
                </Text>
              </Pressable>
            </View>
          )}

          {/* Utility Strip: Connect, Stop, Queue */}
          <View style={styles.utilityBar}>
            <Pressable
              onPress={() => setConnectSheetOpen(true)}
              style={[
                styles.utilPill,
                isRemoteControlling && { borderColor: hexToRgba(accentColor, 0.55) },
              ]}
            >
              <AppIcon name="devices" size={16} color={isRemoteControlling ? accentColor : theme.platinum} />
              <Text
                numberOfLines={1}
                style={[styles.utilText, isRemoteControlling && { color: accentColor }]}
              >
                {activeDev?.label ?? activeDeviceLabel ?? 'Connect'}
              </Text>
            </Pressable>
            <Pressable onPress={stop} style={styles.utilPill}>
              <AppIcon name="stop" size={14} color={theme.platinum} />
              <Text numberOfLines={1} style={styles.utilText}>Стоп</Text>
            </Pressable>
            <Pressable onPress={() => setQueueSheetOpen(true)} style={styles.utilPill}>
              <AppIcon name="queue" size={16} color={theme.platinum} />
              <Text numberOfLines={1} style={styles.utilText}>Очередь</Text>
            </Pressable>
          </View>

          {/* Single Native Tabs Strip: Очередь | О треке | Похожие */}
          <View style={styles.detailTabs}>
            {(['queue', 'about', 'similar'] as const).map((tab) => {
              const active = detailTab === tab;
              return (
                <Pressable
                  key={tab}
                  onPress={() => setDetailTab(tab)}
                  style={[styles.detailTab, active && styles.detailTabActive]}
                >
                  <Text numberOfLines={1} style={[styles.detailTabText, active && styles.detailTabTextActive]}>
                    {tab === 'queue' ? 'Очередь' : tab === 'about' ? 'О треке' : 'Похожие'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.detailContent}>
            {detailTab === 'queue' &&
              (queue.slice(queueIndex + 1, queueIndex + 5).length ? (
                queue.slice(queueIndex + 1, queueIndex + 5).map((item) => (
                  <Pressable key={item.id} onPress={() => play(item, queue)} style={styles.detailTrackRow}>
                    <View style={[styles.detailArt, { backgroundColor: item.color }]}>
                      {item.cover ? <Image source={item.cover} style={styles.artImg} /> : null}
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={styles.detailTrackTitle}>
                        {item.title}
                      </Text>
                      <Text numberOfLines={1} style={styles.detailTrackArtist}>
                        {item.artist}
                      </Text>
                    </View>
                    <Text style={styles.detailDur}>{item.duration}</Text>
                  </Pressable>
                ))
              ) : (
                <Text style={styles.detailEmpty}>После этого трека очередь пуста.</Text>
              ))}

            {detailTab === 'about' && (
              <View style={styles.detailInfo}>
                <Text style={styles.detailInfoTitle}>{current.title}</Text>
                <Text style={styles.detailInfoText}>Исполнитель: {current.artist}</Text>
                <Text style={styles.detailInfoText}>
                  Альбом: {current.releaseTitle}
                  {current.year ? ` (${current.year})` : ''}
                </Text>
                <Text style={styles.detailInfoText}>Стиль: {current.style}</Text>
              </View>
            )}

            {detailTab === 'similar' &&
              (() => {
                const similar = allTracks
                  .filter(
                    (item) =>
                      item.id !== current.id &&
                      (item.style === current.style ||
                        item.artist.split(/,\s*/).some((a) => current.artist.split(/,\s*/).includes(a)))
                  )
                  .slice(0, 4);
                return similar.length ? (
                  similar.map((item) => (
                    <Pressable key={item.id} onPress={() => play(item, similar)} style={styles.detailTrackRow}>
                      <View style={[styles.detailArt, { backgroundColor: item.color }]}>
                        {item.cover ? <Image source={item.cover} style={styles.artImg} /> : null}
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text numberOfLines={1} style={styles.detailTrackTitle}>
                          {item.title}
                        </Text>
                        <Text numberOfLines={1} style={styles.detailTrackArtist}>
                          {item.artist}
                        </Text>
                      </View>
                      <Text style={styles.detailDur}>{item.duration}</Text>
                    </Pressable>
                  ))
                ) : (
                  <Text style={styles.detailEmpty}>Похожие треки не найдены.</Text>
                );
              })()}
          </View>

          {crossfadeEnabled && (
            <Text style={styles.cfHint}>Плавный переход Crossfade · {crossfadeSeconds} сек.</Text>
          )}
        </ScrollView>

        {pickPlOpen && (
          <View style={styles.playlistPicker}>
            <View style={styles.pickerHead}>
              <Text style={styles.pickerTitle}>Добавить в плейлист</Text>
              <Pressable onPress={() => setPickPlOpen(false)} hitSlop={10}>
                <AppIcon name="close" size={19} color={theme.white} />
              </Pressable>
            </View>
            {playlists.length === 0 ? (
              <Text style={styles.pickerEmpty}>Создай плейлист через «＋ Создать».</Text>
            ) : (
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
                    <AppIcon name="plus" size={18} color={accentColor} />
                  </Pressable>
                ))}
              </ScrollView>
            )}
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#07080b' },
  playerScroll: { flex: 1 },
  playerContent: { paddingHorizontal: 22, paddingBottom: 32 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  headBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headCenter: { flex: 1, alignItems: 'center', paddingHorizontal: 10 },
  eyebrow: { color: 'rgba(230,232,240,0.6)', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  releaseName: { color: '#ffffff', fontSize: 13.5, fontWeight: '700', marginTop: 2 },
  artContainer: { alignItems: 'center', marginBottom: 20 },
  artBox: {
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  artImg: { width: '100%', height: '100%' },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 30,
    marginBottom: 18,
    gap: 2,
  },
  waveBar: {
    flex: 1,
    borderRadius: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  metaText: { flex: 1, minWidth: 0 },
  title: { color: '#ffffff', fontSize: 23, fontWeight: '900', letterSpacing: -0.4 },
  artist: { color: 'rgba(218,222,232,0.78)', fontSize: 15, fontWeight: '600', marginTop: 3 },
  heartBtn: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  seekSection: { marginBottom: 18 },
  seekHitArea: { paddingVertical: 10 },
  seekTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    position: 'relative',
  },
  seekFill: { height: 4, borderRadius: 2 },
  seekThumb: {
    position: 'absolute',
    top: -4.5,
    marginLeft: -6.5,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    backgroundColor: '#ffffff',
  },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  timeText: { color: theme.muted, fontSize: 11.5, fontWeight: '600' },
  versionTag: {
    color: theme.silver,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  transport: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  subCtrl: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeDot: {
    position: 'absolute',
    bottom: 2,
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  skipBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  playCircle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
  },
  utilityBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 18,
  },
  utilPill: {
    flex: 1,
    height: 38,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.075)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  utilText: { color: theme.platinum, fontSize: 12, fontWeight: '700', flexShrink: 1 },
  detailTabs: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    marginBottom: 12,
  },
  detailTab: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 9,
    alignItems: 'center',
  },
  detailTabActive: {
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  detailTabText: { color: theme.muted, fontSize: 12.5, fontWeight: '700' },
  detailTabTextActive: { color: '#ffffff' },
  detailContent: {
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 12,
    gap: 8,
  },
  detailTrackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  detailArt: { width: 40, height: 40, borderRadius: 6, overflow: 'hidden' },
  detailTrackTitle: { color: '#ffffff', fontSize: 13.5, fontWeight: '700' },
  detailTrackArtist: { color: theme.muted, fontSize: 12, marginTop: 1 },
  detailDur: { color: theme.dim, fontSize: 11.5 },
  detailInfo: { gap: 5 },
  detailInfoTitle: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  detailInfoText: { color: theme.silver, fontSize: 13 },
  detailEmpty: { color: theme.muted, fontSize: 12.5, textAlign: 'center', paddingVertical: 10 },
  cfHint: { color: theme.dim, fontSize: 11.5, textAlign: 'center', marginTop: 14 },
  connectBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  connectBannerText: {
    flex: 1,
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
  connectTakeOver: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  connectTakeOverText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  playlistPicker: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    backgroundColor: '#161820',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    padding: 16,
  },
  pickerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  pickerTitle: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
  pickerEmpty: { color: theme.muted, fontSize: 13, paddingVertical: 8 },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.09)',
  },
  pickerRowText: { color: '#ffffff', fontSize: 14.5, fontWeight: '600' },
});
