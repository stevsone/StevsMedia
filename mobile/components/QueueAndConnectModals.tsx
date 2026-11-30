import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMusic } from '../src/providers/MusicProvider';
import { formatSec, theme } from '../src/theme';

export function QueueAndConnectModals() {
  const {
    current,
    playing,
    progress,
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
    switchConnectDevice,
  } = useMusic();

  const [queueTab, setQueueTab] = useState<'queue' | 'recent'>('queue');
  const upcoming = queue.slice(queueIndex + 1);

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
          <View style={styles.sheet}>
            <View style={styles.sheetHead}>
              <View>
                <Text style={styles.eyebrow}>ТВОЯ МУЗЫКА</Text>
                <Text style={styles.sheetTitle}>Очередь</Text>
              </View>
              <Pressable onPress={() => setQueueSheetOpen(false)} style={styles.closeBtn}>
                <Text style={styles.closeGlyph}>×</Text>
              </Pressable>
            </View>

            <View style={styles.tabs}>
              <Pressable
                onPress={() => setQueueTab('queue')}
                style={[styles.tabPill, queueTab === 'queue' && styles.tabPillActive]}
              >
                <Text style={[styles.tabText, queueTab === 'queue' && styles.tabTextActive]}>Очередь</Text>
              </Pressable>
              <Pressable
                onPress={() => setQueueTab('recent')}
                style={[styles.tabPill, queueTab === 'recent' && styles.tabPillActive]}
              >
                <Text style={[styles.tabText, queueTab === 'recent' && styles.tabTextActive]}>Недавно прослушано</Text>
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
                        <Text style={styles.liveTag}>{playing ? '▶' : 'Ⅱ'}</Text>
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
                              <Text style={styles.smallGlyph}>↑</Text>
                            </Pressable>
                          )}
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              removeFromQueue(realIdx);
                            }}
                            style={styles.smallAction}
                          >
                            <Text style={styles.smallGlyph}>×</Text>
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

      {/* StevsMedia Connect Modal */}
      <Modal
        visible={connectSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setConnectSheetOpen(false)}
      >
        <View style={styles.scrim}>
          <View style={styles.sheetSmall}>
            <View style={styles.sheetHead}>
              <View>
                <Text style={styles.eyebrow}>STEVSMEDIA CONNECT</Text>
                <Text style={styles.sheetTitle}>Устройства</Text>
              </View>
              <Pressable onPress={() => setConnectSheetOpen(false)} style={styles.closeBtn}>
                <Text style={styles.closeGlyph}>×</Text>
              </Pressable>
            </View>

            {connectDevices.map((dev) => {
              const isActive = dev.id === activeDeviceId;
              return (
                <Pressable
                  key={dev.id}
                  onPress={() => switchConnectDevice(dev.id)}
                  style={[styles.deviceRow, isActive && styles.deviceActive]}
                >
                  <View style={styles.deviceIconBox}>
                    <Text style={styles.deviceIcon}>
                      {dev.kind === 'mac' ? '⌘' : dev.kind === 'web' ? '▣' : '▯'}
                    </Text>
                  </View>
                  <View style={styles.meta}>
                    <Text style={styles.trackTitle}>{dev.label}</Text>
                    <Text style={styles.trackArtist}>
                      {dev.subtitle}
                      {isActive && current ? ` · ${formatSec(progress)}` : ''}
                    </Text>
                  </View>
                  <Text style={styles.checkMark}>{isActive ? '✓' : ''}</Text>
                </Pressable>
              );
            })}

            <Text style={styles.connectNote}>
              Переключай музыку между iPhone, Android, MacBook и веб-плеером с сохранением секунды воспроизведения.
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
  eyebrow: {
    color: theme.muted,
    fontSize: 9,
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
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeGlyph: {
    color: theme.white,
    fontSize: 22,
    lineHeight: 24,
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  tabPill: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  tabPillActive: {
    backgroundColor: theme.platinum,
  },
  tabText: {
    color: theme.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  tabTextActive: {
    color: '#0b0c0f',
  },
  list: {
    flex: 1,
  },
  sectionLabel: {
    color: theme.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
    marginTop: 6,
  },
  upNextHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 6,
  },
  clearText: {
    color: theme.silver,
    fontSize: 11,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  currentRow: {
    backgroundColor: 'rgba(255,255,255,0.07)',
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
  trackTitle: {
    color: theme.white,
    fontSize: 13.5,
    fontWeight: '700',
  },
  trackArtist: {
    color: theme.muted,
    fontSize: 11.5,
    marginTop: 2,
  },
  liveTag: {
    color: theme.white,
    fontSize: 13,
    fontWeight: '800',
    paddingHorizontal: 6,
  },
  smallAction: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallGlyph: {
    color: theme.silver,
    fontSize: 15,
    fontWeight: '700',
  },
  durText: {
    color: theme.dim,
    fontSize: 11,
  },
  empty: {
    color: theme.muted,
    textAlign: 'center',
    paddingVertical: 24,
    fontSize: 12,
  },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    marginBottom: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  deviceActive: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderColor: 'rgba(255,255,255,0.28)',
  },
  deviceIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deviceIcon: {
    color: theme.white,
    fontSize: 17,
  },
  checkMark: {
    color: theme.white,
    fontSize: 16,
    fontWeight: '900',
  },
  connectNote: {
    color: theme.dim,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 8,
  },
});
