import { useEffect, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMusic, usePlaybackProgress } from '../src/providers/MusicProvider';
import { formatSec, hexToRgba, theme } from '../src/theme';
import { AppIcon, IconName } from './Icons';

function iconForKind(kind: 'mobile' | 'mac' | 'windows' | 'web' | 'telegram'): IconName {
  if (kind === 'mobile') return 'phone';
  if (kind === 'telegram') return 'share';
  if (kind === 'mac' || kind === 'windows') return 'laptop';
  return 'globe';
}

export function QueueAndConnectModals() {
  const { queueSheetOpen, connectSheetOpen } = useMusic();
  if (!queueSheetOpen && !connectSheetOpen) return null;
  return <QueueAndConnectModalsBody />;
}

function QueueAndConnectModalsBody() {
  const { progress } = usePlaybackProgress();
  const {
    current,
    playing,
    queue,
    queueIndex,
    recentTracks,
    queueSheetOpen,
    connectSheetOpen,
    setQueueSheetOpen,
    setConnectSheetOpen,
    play,
    removeFromQueue,
    moveQueueItem,
    clearUpNext,
    connectDevices,
    activeDeviceId,
    localDeviceId,
    switchConnectDevice,
    refreshConnectNow,
    volume,
    setVolumeLevel,
    accentColor,
  } = useMusic();

  const [queueTab, setQueueTab] = useState<'queue' | 'recent'>('queue');
  const [volWidth, setVolWidth] = useState(220);
  const upcoming = queue.slice(queueIndex + 1);
  const activeDev = connectDevices.find((d) => d.id === activeDeviceId) || connectDevices[0];
  const otherDevices = connectDevices.filter((d) => d.id !== activeDev?.id);

  useEffect(() => {
    if (connectSheetOpen) {
      refreshConnectNow();
    }
  }, [connectSheetOpen, refreshConnectNow]);

  return (
    <>
      {/* Queue Modal */}
      <Modal
        visible={queueSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setQueueSheetOpen(false)}
      >
        <View style={styles.scrim}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setQueueSheetOpen(false)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHead}>
              <View>
                <Text style={styles.eyebrow}>ТВОЯ МУЗЫКА</Text>
                <Text style={styles.sheetTitle}>Очередь</Text>
              </View>
              <Pressable onPress={() => setQueueSheetOpen(false)} style={styles.closeBtn}>
                <AppIcon name="close" size={18} color="#ffffff" />
              </Pressable>
            </View>

            <View style={styles.tabs}>
              <Pressable
                onPress={() => setQueueTab('queue')}
                style={[styles.tabPill, queueTab === 'queue' && styles.tabPillActive]}
              >
                <Text numberOfLines={1} style={[styles.tabText, queueTab === 'queue' && styles.tabTextActive]}>
                  Очередь
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setQueueTab('recent')}
                style={[styles.tabPill, queueTab === 'recent' && styles.tabPillActive]}
              >
                <Text numberOfLines={1} style={[styles.tabText, queueTab === 'recent' && styles.tabTextActive]}>
                  Недавно прослушано
                </Text>
              </Pressable>
            </View>

            <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
              {queueTab === 'queue' ? (
                <>
                  {current && (
                    <>
                      <Text style={styles.sectionLabel}>СЕЙЧАС ИГРАЕТ</Text>
                      <View style={[styles.row, styles.currentRow]}>
                        <View style={[styles.thumb, { backgroundColor: current.color }]}>
                          {current.cover ? <Image source={current.cover} style={styles.thumbImg} /> : <Text style={styles.sm}>SM</Text>}
                        </View>
                        <View style={styles.meta}>
                          <Text numberOfLines={1} style={styles.trackTitle}>{current.title}</Text>
                          <Text numberOfLines={1} style={styles.trackArtist}>{current.artist}</Text>
                        </View>
                        <AppIcon name={playing ? 'play' : 'pause'} size={16} color={accentColor} />
                      </View>
                    </>
                  )}

                  <View style={styles.upNextHead}>
                    <Text style={styles.sectionLabel}>ДАЛЕЕ В ОЧЕРЕДИ · {upcoming.length}</Text>
                    {upcoming.length > 0 && (
                      <Pressable onPress={clearUpNext}>
                        <Text style={styles.clearText}>Очистить</Text>
                      </Pressable>
                    )}
                  </View>

                  {upcoming.length ? (
                    upcoming.map((track, offset) => {
                      const realIdx = queueIndex + 1 + offset;
                      return (
                        <Pressable
                          key={`${track.id}-${realIdx}`}
                          onPress={() => play(track, queue)}
                          style={styles.row}
                        >
                          <View style={[styles.thumb, { backgroundColor: track.color }]}>
                            {track.cover ? <Image source={track.cover} style={styles.thumbImg} /> : <Text style={styles.sm}>SM</Text>}
                          </View>
                          <View style={styles.meta}>
                            <Text numberOfLines={1} style={styles.trackTitle}>{track.title}</Text>
                            <Text numberOfLines={1} style={styles.trackArtist}>{track.artist}</Text>
                          </View>
                          {offset > 0 && (
                            <Pressable
                              onPress={(e) => {
                                e.stopPropagation();
                                moveQueueItem(realIdx, realIdx - 1);
                              }}
                              style={styles.smallAction}
                            >
                              <AppIcon name="chevron-up" size={16} color={theme.silver} />
                            </Pressable>
                          )}
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              removeFromQueue(realIdx);
                            }}
                            style={styles.smallAction}
                          >
                            <AppIcon name="close" size={15} color={theme.silver} />
                          </Pressable>
                        </Pressable>
                      );
                    })
                  ) : (
                    <Text style={styles.empty}>Очередь пуста. Включи плейлист или релиз.</Text>
                  )}
                </>
              ) : recentTracks.length ? (
                recentTracks.map((track) => (
                  <Pressable
                    key={track.id}
                    onPress={() => play(track, recentTracks)}
                    style={styles.row}
                  >
                    <View style={[styles.thumb, { backgroundColor: track.color }]}>
                      {track.cover ? <Image source={track.cover} style={styles.thumbImg} /> : <Text style={styles.sm}>SM</Text>}
                    </View>
                    <View style={styles.meta}>
                      <Text numberOfLines={1} style={styles.trackTitle}>{track.title}</Text>
                      <Text numberOfLines={1} style={styles.trackArtist}>{track.artist}</Text>
                    </View>
                    <Text style={styles.durText}>{track.duration}</Text>
                  </Pressable>
                ))
              ) : (
                <Text style={styles.empty}>История появится после первых прослушиваний.</Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Real Live StevsMedia Connect Modal */}
      <Modal
        visible={connectSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setConnectSheetOpen(false)}
      >
        <View style={styles.scrim}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setConnectSheetOpen(false)} />
          <View style={styles.sheetSmall}>
            <View style={styles.sheetHead}>
              <View>
                <Text style={styles.eyebrow}>STEVSMEDIA CONNECT</Text>
                <Text style={styles.sheetTitle}>Connect</Text>
              </View>
              <View style={styles.headRight}>
                <View style={[styles.liveBadge, { borderColor: hexToRgba(accentColor, 0.5) }]}>
                  <View style={[styles.liveDot, { backgroundColor: accentColor }]} />
                  <Text style={styles.liveBadgeText}>
                    {connectDevices.length > 1 ? `${connectDevices.length} в сети` : 'В сети'}
                  </Text>
                </View>
                <Pressable onPress={() => setConnectSheetOpen(false)} style={styles.closeBtn}>
                  <AppIcon name="close" size={18} color="#ffffff" />
                </Pressable>
              </View>
            </View>

            {/* Spotify-Style Active Device Hero Card + Live Volume Slider (Photo 15) */}
            {activeDev && (
              <View style={[styles.activeHeroCard, { borderColor: hexToRgba(accentColor, 0.48), backgroundColor: hexToRgba(accentColor, 0.13) }]}>
                <View style={styles.activeHeroTop}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={styles.activeHeroTitleRow}>
                      <Text numberOfLines={1} style={styles.activeHeroName}>{activeDev.label}</Text>
                      <View style={styles.qualityPill}>
                        <Text style={styles.qualityPillText}>Высокое</Text>
                      </View>
                    </View>
                    <Text numberOfLines={1} style={[styles.activeHeroTrack, { color: accentColor }]}>
                      {current ? `${current.title} — ${current.artist}` : activeDev.subtitle}
                    </Text>
                  </View>
                  <View style={[styles.activeHeroIcon, { backgroundColor: hexToRgba(accentColor, 0.2) }]}>
                    <AppIcon name={iconForKind(activeDev.kind)} size={24} color={accentColor} />
                  </View>
                </View>

                <View style={styles.volRow}>
                  <Pressable onPress={() => setVolumeLevel(volume > 0 ? 0 : 0.8)} hitSlop={8}>
                    <Text style={styles.volEmoji}>{volume <= 0.01 ? '🔇' : '🔊'}</Text>
                  </Pressable>
                  <Pressable
                    onLayout={(e) => setVolWidth(Math.max(80, e.nativeEvent.layout.width))}
                    onPress={(e) => {
                      const ratio = Math.max(0, Math.min(1, e.nativeEvent.locationX / volWidth));
                      setVolumeLevel(Number(ratio.toFixed(2)));
                    }}
                    style={styles.volTrackHit}
                  >
                    <View style={styles.volTrack}>
                      <View style={[styles.volFill, { width: `${Math.round(volume * 100)}%`, backgroundColor: accentColor }]} />
                      <View style={[styles.volThumb, { left: `${Math.round(volume * 100)}%` }]} />
                    </View>
                  </Pressable>
                  <Text style={styles.volPct}>{Math.round(volume * 100)}%</Text>
                </View>
              </View>
            )}

            <Text style={styles.connectSubHeading}>Слушать на всех устройствах</Text>

            {otherDevices.map((dev) => {
              const isThisPhone = dev.id === localDeviceId;
              return (
                <Pressable
                  key={dev.id}
                  onPress={() => switchConnectDevice(dev.id, { forcePlay: isThisPhone })}
                  style={({ pressed }) => [styles.deviceRow, pressed && { opacity: 0.8 }]}
                >
                  <View style={styles.deviceIconBox}>
                    <AppIcon name={iconForKind(dev.kind)} size={20} color="#ffffff" />
                  </View>
                  <View style={styles.meta}>
                    <View style={styles.deviceTitleRow}>
                      <Text numberOfLines={1} style={styles.trackTitle}>
                        {isThisPhone ? 'Этот телефон' : dev.label}
                      </Text>
                      {isThisPhone && (
                        <View style={styles.thisTag}>
                          <Text style={styles.thisTagText}>это</Text>
                        </View>
                      )}
                    </View>
                    <Text numberOfLines={1} style={styles.trackArtist}>
                      {dev.subtitle}
                    </Text>
                  </View>
                  <View style={styles.switchPill}>
                    <Text style={styles.switchPillText}>Перекл.</Text>
                  </View>
                </Pressable>
              );
            })}

            {connectDevices.length === 1 && (
              <View style={styles.hintCard}>
                <Text style={styles.hintText}>
                  Открой StevsMedia на MacBook, Windows или на сайте под тем же аккаунтом — устройство автоматически появится здесь для управления паузой и переключения звука.
                </Text>
              </View>
            )}

            <View style={styles.audioOutCard}>
              <AppIcon name="devices" size={16} color={theme.silver} />
              <Text style={styles.audioOutText}>Bluetooth и AirPlay · системный вывод аудио</Text>
            </View>

            <Text style={styles.connectNote}>
              Музыка играет только на одном активном устройстве. Переключение сохраняет точную секунду трека.
            </Text>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.68)',
  },
  sheet: {
    height: '76%',
    backgroundColor: '#121419',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 20,
  },
  sheetSmall: {
    backgroundColor: '#121419',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 20,
    paddingBottom: 34,
  },
  sheetHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  headRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  liveBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  eyebrow: {
    color: theme.muted,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  sheetTitle: {
    color: theme.white,
    fontSize: 22,
    fontWeight: '900',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  tabPillActive: {
    backgroundColor: theme.white,
  },
  tabText: {
    color: theme.muted,
    fontSize: 12.5,
    fontWeight: '700',
  },
  tabTextActive: {
    color: '#090a0d',
  },
  list: {
    flex: 1,
  },
  sectionLabel: {
    color: theme.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 8,
    marginTop: 6,
  },
  upNextHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  clearText: {
    color: theme.silver,
    fontSize: 12,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  currentRow: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 8,
  },
  thumb: {
    width: 42,
    height: 42,
    borderRadius: 8,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  sm: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  deviceTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  thisTag: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  thisTagText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  trackTitle: {
    color: theme.white,
    fontSize: 14,
    fontWeight: '700',
  },
  trackArtist: {
    color: theme.muted,
    fontSize: 12,
    marginTop: 2,
  },
  smallAction: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  durText: {
    color: theme.muted,
    fontSize: 12,
  },
  empty: {
    color: theme.muted,
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 26,
  },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    marginBottom: 10,
  },
  deviceIconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  switchPillText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  hintCard: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 12,
    marginTop: 2,
    marginBottom: 8,
  },
  hintText: {
    color: 'rgba(220,224,234,0.8)',
    fontSize: 12,
    lineHeight: 17.5,
  },
  connectNote: {
    color: theme.muted,
    fontSize: 11.5,
    lineHeight: 17,
    marginTop: 4,
  },
  activeHeroCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    marginBottom: 14,
    gap: 12,
  },
  activeHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  activeHeroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  activeHeroName: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '800',
    flexShrink: 1,
  },
  qualityPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  qualityPillText: {
    color: theme.silver,
    fontSize: 10.5,
    fontWeight: '700',
  },
  activeHeroTrack: {
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 3,
  },
  activeHeroIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  volRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  volEmoji: {
    fontSize: 15,
  },
  volTrackHit: {
    flex: 1,
    paddingVertical: 10,
  },
  volTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.22)',
    position: 'relative',
  },
  volFill: {
    height: 4,
    borderRadius: 2,
  },
  volThumb: {
    position: 'absolute',
    top: -4.5,
    marginLeft: -6.5,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    backgroundColor: '#ffffff',
  },
  volPct: {
    color: theme.silver,
    fontSize: 11.5,
    fontWeight: '700',
    minWidth: 34,
    textAlign: 'right',
  },
  connectSubHeading: {
    color: theme.silver,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  audioOutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
    marginBottom: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
  },
  audioOutText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
