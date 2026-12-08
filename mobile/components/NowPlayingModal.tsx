import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import {
  type GestureResponderEvent,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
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
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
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
    setShareSheetTarget,
    play,
    toggle,
    seekTo,
    next,
    cycleShuffle,
    cycleRepeat,
    toggleFavorite,
    playlists,
    addToPlaylist,
  } = useMusic();

  const [pickPlOpen, setPickPlOpen] = useState(false);
  const [detailTab, setDetailTab] = useState<'queue' | 'about' | 'similar'>('queue');
  const [showRemaining, setShowRemaining] = useState(false);

  // Touch/drag scrubbing state so dragging with finger on iOS, Android & Web never snaps back or triggers vertical scroll
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubSec, setScrubSec] = useState<number | null>(null);
  const barRef = useRef<ComponentRef<typeof View>>(null);
  const barMetricsRef = useRef({ pageX: 22, width: Math.max(200, windowWidth - 44) });
  const grantOriginXRef = useRef(0);
  const scrubSecRef = useRef<number | null>(null);
  const holdReleaseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const durationRef = useRef(duration);
  const seekToRef = useRef(seekTo);

  useEffect(() => {
    durationRef.current = duration;
    seekToRef.current = seekTo;
  }, [duration, seekTo]);

  useEffect(() => {
    return () => {
      if (holdReleaseTimerRef.current) clearTimeout(holdReleaseTimerRef.current);
    };
  }, []);

  const refreshBarMetrics = useCallback((onMeasured?: () => void) => {
    try {
      const node = barRef.current as unknown as {
        measureInWindow?: (cb: (x: number, y: number, width: number, height: number) => void) => void;
      } | null;
      if (typeof node?.measureInWindow === 'function') {
        node.measureInWindow((x: number, _y: number, width: number) => {
          if (width > 10) {
            barMetricsRef.current = { pageX: x, width };
          }
          onMeasured?.();
        });
        return;
      }
    } catch {}
    onMeasured?.();
  }, []);

  const computeSecFromPageX = useCallback((pageX: number): number => {
    const dur = durationRef.current;
    const { pageX: barLeft, width } = barMetricsRef.current;
    if (dur <= 0 || width <= 0) return 0;
    const ratio = Math.max(0, Math.min(1, (pageX - barLeft) / width));
    return ratio * dur;
  }, []);

  const handleSeekGrant = (evt: GestureResponderEvent) => {
    if (holdReleaseTimerRef.current) {
      clearTimeout(holdReleaseTimerRef.current);
      holdReleaseTimerRef.current = null;
    }
    setIsScrubbing(true);
    const pageX = evt.nativeEvent.pageX ?? 0;
    grantOriginXRef.current = pageX;
    refreshBarMetrics(() => {
      const target = computeSecFromPageX(pageX);
      scrubSecRef.current = target;
      setScrubSec(target);
    });
  };

  const handleSeekMove = (evt: GestureResponderEvent) => {
    const pageX = evt.nativeEvent.pageX;
    if (!Number.isFinite(pageX) || pageX <= 0) return;
    const target = computeSecFromPageX(pageX);
    scrubSecRef.current = target;
    setScrubSec(target);
  };

  const handleSeekRelease = (evt: GestureResponderEvent) => {
    const pageX = evt.nativeEvent.pageX;
    const target =
      Number.isFinite(pageX) && pageX > 0
        ? computeSecFromPageX(pageX)
        : (scrubSecRef.current ?? computeSecFromPageX(grantOriginXRef.current));
    scrubSecRef.current = target;
    setScrubSec(target);
    seekToRef.current(target);
    setIsScrubbing(false);
    holdReleaseTimerRef.current = setTimeout(() => {
      scrubSecRef.current = null;
      setScrubSec(null);
    }, 220);
  };

  const handleSeekTerminate = () => {
    if (scrubSecRef.current !== null) {
      seekToRef.current(scrubSecRef.current);
    }
    setIsScrubbing(false);
    holdReleaseTimerRef.current = setTimeout(() => {
      scrubSecRef.current = null;
      setScrubSec(null);
    }, 220);
  };

  if (!current) return null;

  const isTablet = windowWidth >= 768;
  const displayProgress = scrubSec !== null ? scrubSec : progress;
  const pct = duration > 0 ? Math.max(0, Math.min(100, (displayProgress / duration) * 100)) : 0;
  const remainingSec = Math.max(0, Math.round(duration - displayProgress));
  const liked = favorites.includes(current.id);
  const activeDev = connectDevices.find((d) => d.id === activeDeviceId);
  const mainArtist = current.artist.split(/,\s*/)[0]?.trim() || current.artist;

  const usableHeight = Math.max(540, windowHeight - insets.top - insets.bottom);
  const artSize = Math.min(
    isTablet ? 390 : 348,
    Math.max(216, Math.round(Math.min(windowWidth - 44, usableHeight * 0.41)))
  );
  const topTint = current.color || '#4a1728';
  const midTint = hexToRgba(topTint, 0.42);

  return (
    <Modal
      visible={playerSheetOpen}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={() => setPlayerSheetOpen(false)}
    >
      <View style={[styles.root, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <LinearGradient
          colors={[topTint, midTint, '#090a0d']}
          locations={[0, 0.48, 1]}
          style={StyleSheet.absoluteFill}
        />

        {/* Pinned Top Header: never overlaps iPhone/Android status bar when scrolling down */}
        <View
          style={[
            styles.header,
            {
              paddingTop: Math.max(insets.top + 4, 14),
              maxWidth: isTablet ? 540 : undefined,
              alignSelf: isTablet ? 'center' : 'stretch',
              width: '100%',
            },
          ]}
        >
          <Pressable onPress={() => setPlayerSheetOpen(false)} style={styles.headBtn} hitSlop={12} accessibilityLabel="Свернуть плеер">
            <AppIcon name="chevron-down" size={24} color="#ffffff" />
          </Pressable>
          <Pressable
            style={styles.headCenter}
            onPress={() => {
              setPlayerSheetOpen(false);
              router.push(`/release/${encodeURIComponent(current.releaseKey)}` as never);
            }}
          >
            <Text numberOfLines={1} style={styles.releaseName}>
              {current.releaseTitle || 'StevsMedia'}
            </Text>
          </Pressable>
          <Pressable onPress={() => setPickPlOpen((v) => !v)} style={styles.headBtn} hitSlop={12} accessibilityLabel="Добавить в плейлист">
            <AppIcon name="more" size={22} color="#ffffff" />
          </Pressable>
        </View>

        <ScrollView
          style={styles.playerScroll}
          contentContainerStyle={[
            styles.playerContent,
            isTablet && styles.playerContentTablet,
          ]}
          scrollEnabled={!isScrubbing}
          showsVerticalScrollIndicator={false}
        >
          {/* Large Clean Spotify-Style Artwork (no waveform clutter) */}
          <View style={styles.artContainer}>
            <View style={[styles.artBox, { width: artSize, height: artSize, backgroundColor: current.color }]}>
              {current.cover ? (
                <Image source={current.cover} style={styles.artImg} />
              ) : (
                <AppIcon name="music" size={64} color={theme.silver} />
              )}
            </View>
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
                style={styles.artistLine}
              >
                {current.explicit && (
                  <View style={styles.explicitTag}>
                    <Text style={styles.explicitText}>E</Text>
                  </View>
                )}
                <Text numberOfLines={1} style={styles.artist}>
                  {current.artist}
                </Text>
              </Pressable>
            </View>
            <Pressable
              onPress={() => toggleFavorite(current.id)}
              style={styles.heartBtn}
              hitSlop={12}
              accessibilityLabel={liked ? 'Убрать из любимых' : 'Добавить в любимые'}
            >
              <AppIcon
                name={liked ? 'check-circle' : 'plus-circle'}
                size={29}
                color={liked ? '#ffffff' : 'rgba(255,255,255,0.88)'}
              />
            </Pressable>
          </View>

          {/* Interactive Touch/Drag Seek Bar */}
          <View style={styles.seekSection}>
            <View
              ref={barRef}
              onLayout={() => refreshBarMetrics()}
              onStartShouldSetResponder={() => duration > 0}
              onMoveShouldSetResponder={() => duration > 0}
              onStartShouldSetResponderCapture={() => duration > 0}
              onMoveShouldSetResponderCapture={() => duration > 0}
              onResponderTerminationRequest={() => false}
              onResponderGrant={handleSeekGrant}
              onResponderMove={handleSeekMove}
              onResponderRelease={handleSeekRelease}
              onResponderTerminate={handleSeekTerminate}
              style={[
                styles.seekHitArea,
                Platform.OS === 'web' ? ({ touchAction: 'none', userSelect: 'none', cursor: 'pointer' } as any) : null,
              ]}
              accessibilityRole="adjustable"
              accessibilityLabel="Перемотка трека"
            >
              <View style={[styles.seekTrack, isScrubbing && styles.seekTrackActive]}>
                <View style={[styles.seekFill, { width: `${pct}%` }]} />
                <View style={[styles.seekThumb, isScrubbing && styles.seekThumbActive, { left: `${pct}%` }]} />
              </View>
            </View>
            <View style={styles.timeRow}>
              <Text style={styles.timeText}>{formatSec(displayProgress)}</Text>
              <Pressable onPress={() => setShowRemaining((v) => !v)} hitSlop={10}>
                <Text style={styles.timeText}>{showRemaining ? `-${formatSec(remainingSec)}` : formatSec(duration)}</Text>
              </Pressable>
            </View>
          </View>

          {/* Spotify-Style Transport Controls */}
          <View style={styles.transport}>
            <Pressable onPress={cycleShuffle} style={styles.subCtrl} hitSlop={10} accessibilityLabel="Перемешивание">
              <AppIcon
                name={shuffleMode === 2 ? 'shuffle-smart' : 'shuffle'}
                size={22}
                color={shuffleMode > 0 ? accentColor : 'rgba(255,255,255,0.72)'}
              />
              {shuffleMode > 0 && <View style={[styles.activeDot, { backgroundColor: accentColor }]} />}
            </Pressable>
            <Pressable onPress={() => next(-1)} style={styles.skipBtn} hitSlop={10} accessibilityLabel="Предыдущий трек">
              <AppIcon name="skip-prev" size={32} color="#ffffff" />
            </Pressable>
            <Pressable
              onPress={toggle}
              style={({ pressed }) => [styles.playCircle, pressed && { transform: [{ scale: 0.95 }] }]}
              accessibilityLabel={playing ? 'Пауза' : 'Воспроизвести'}
            >
              <AppIcon name={playing ? 'pause' : 'play'} size={30} color="#090a0d" />
            </Pressable>
            <Pressable onPress={() => next(1)} style={styles.skipBtn} hitSlop={10} accessibilityLabel="Следующий трек">
              <AppIcon name="skip-next" size={32} color="#ffffff" />
            </Pressable>
            <Pressable onPress={cycleRepeat} style={styles.subCtrl} hitSlop={10} accessibilityLabel="Повтор">
              <AppIcon
                name={repeatMode === 1 ? 'repeat-one' : 'repeat'}
                size={22}
                color={repeatMode > 0 ? accentColor : 'rgba(255,255,255,0.72)'}
              />
              {repeatMode > 0 && <View style={[styles.activeDot, { backgroundColor: accentColor }]} />}
            </Pressable>
          </View>

          {/* Live StevsMedia Connect Banner when another device is actively playing */}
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

          {/* Clean Spotify-Style Bottom Action Strip (Devices left · Share + Queue right — NO Stop button) */}
          <View style={styles.bottomActionsRow}>
            <Pressable
              onPress={() => setConnectSheetOpen(true)}
              style={styles.bottomConnectBtn}
              hitSlop={10}
              accessibilityLabel="Устройства воспроизведения"
            >
              <AppIcon name="devices" size={20} color={isRemoteControlling ? accentColor : 'rgba(255,255,255,0.85)'} />
              {isRemoteControlling && (
                <Text numberOfLines={1} style={[styles.bottomConnectText, { color: accentColor }]}>
                  {activeDev?.label ?? activeDeviceLabel}
                </Text>
              )}
            </Pressable>

            <View style={styles.bottomRightTools}>
              <Pressable
                onPress={() =>
                  setShareSheetTarget({
                    kind: 'track',
                    id: current.id,
                    title: current.title,
                    subtitle: current.artist,
                    cover: current.cover,
                    url: `https://stevsone.github.io/StevsMedia/mobile/?track=${encodeURIComponent(current.id)}`,
                  })
                }
                style={styles.bottomIconBtn}
                hitSlop={10}
                accessibilityLabel="Поделиться треком"
              >
                <AppIcon name="share" size={20} color="rgba(255,255,255,0.85)" />
              </Pressable>
              <Pressable
                onPress={() => setQueueSheetOpen(true)}
                style={styles.bottomIconBtn}
                hitSlop={10}
                accessibilityLabel="Открыть очередь"
              >
                <AppIcon name="queue" size={20} color="rgba(255,255,255,0.85)" />
              </Pressable>
            </View>
          </View>

          {/* Compact Artist / Queue / Similar Section Card below */}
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
          <View style={[styles.playlistPicker, isTablet && { maxWidth: 460, alignSelf: 'center', left: undefined, right: undefined, width: '92%' }]}>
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
  root: { flex: 1, backgroundColor: '#090a0d' },
  playerScroll: { flex: 1 },
  playerContent: { paddingHorizontal: 22, paddingTop: 6, paddingBottom: 34 },
  playerContentTablet: { maxWidth: 540, width: '100%', alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 8,
    zIndex: 10,
  },
  headBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headCenter: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  releaseName: { color: '#ffffff', fontSize: 13.5, fontWeight: '700', letterSpacing: -0.1 },
  artContainer: { alignItems: 'center', marginTop: 10, marginBottom: 26 },
  artBox: {
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.45,
    shadowRadius: 28,
    elevation: 14,
  },
  artImg: { width: '100%', height: '100%' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  metaText: { flex: 1, minWidth: 0 },
  title: { color: '#ffffff', fontSize: 22, fontWeight: '800', letterSpacing: -0.35, lineHeight: 27 },
  artistLine: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  explicitTag: {
    width: 16,
    height: 16,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  explicitText: { color: '#090a0d', fontSize: 10, fontWeight: '900' },
  artist: { color: 'rgba(255,255,255,0.74)', fontSize: 15, fontWeight: '500', flexShrink: 1 },
  heartBtn: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  seekSection: { marginBottom: 12 },
  seekHitArea: { height: 34, justifyContent: 'center' },
  seekTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.24)',
    position: 'relative',
  },
  seekTrackActive: {
    height: 6,
    borderRadius: 3,
  },
  seekFill: { height: '100%', borderRadius: 3, backgroundColor: '#ffffff' },
  seekThumb: {
    position: 'absolute',
    top: -4.5,
    marginLeft: -6.5,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 4,
  },
  seekThumbActive: {
    top: -5,
    marginLeft: -8,
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  timeText: { color: 'rgba(255,255,255,0.68)', fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  transport: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 18,
  },
  subCtrl: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeDot: {
    position: 'absolute',
    bottom: 2,
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
  },
  skipBtn: { width: 50, height: 50, alignItems: 'center', justifyContent: 'center' },
  playCircle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.32,
    shadowRadius: 16,
    elevation: 8,
  },
  bottomActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingHorizontal: 2,
  },
  bottomConnectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 38,
    maxWidth: '62%',
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  bottomConnectText: {
    fontSize: 12.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  bottomRightTools: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bottomIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailTabs: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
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
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  detailTabText: { color: 'rgba(255,255,255,0.68)', fontSize: 12.5, fontWeight: '700' },
  detailTabTextActive: { color: '#ffffff' },
  detailContent: {
    borderRadius: 16,
    backgroundColor: 'rgba(18, 20, 26, 0.56)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    padding: 12,
    gap: 8,
  },
  detailTrackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  detailArt: { width: 42, height: 42, borderRadius: 7, overflow: 'hidden' },
  detailTrackTitle: { color: '#ffffff', fontSize: 13.5, fontWeight: '700' },
  detailTrackArtist: { color: 'rgba(255,255,255,0.65)', fontSize: 12, marginTop: 1 },
  detailDur: { color: 'rgba(255,255,255,0.52)', fontSize: 11.5 },
  detailInfo: { gap: 5 },
  detailInfoTitle: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  detailInfoText: { color: 'rgba(255,255,255,0.82)', fontSize: 13 },
  detailEmpty: { color: 'rgba(255,255,255,0.62)', fontSize: 12.5, textAlign: 'center', paddingVertical: 10 },
  cfHint: { color: 'rgba(255,255,255,0.5)', fontSize: 11.5, textAlign: 'center', marginTop: 14 },
  connectBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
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
