import { useMemo, useState } from 'react';
import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { BONES_AVATAR, QMIIR_AVATAR, WEEKLY_COVER } from '../src/data/tracks';
import { useMusic, usePlaybackProgress } from '../src/providers/MusicProvider';
import { accentTextColor, hexToRgba, theme } from '../src/theme';
import { AppIcon } from '../components/Icons';
import { StevsSwitch } from '../components/StevsSwitch';

type WatchShape = 'apple-ultra' | 'apple-s10' | 'wear-round';
type WatchScreenTab = 'player' | 'library' | 'devices';

export default function WatchCompanionScreen() {
  const insets = useSafeAreaInsets();
  const {
    current,
    playing,
    play,
    toggle,
    next,
    favorites,
    toggleFavorite,
    allTracks,
    weeklyTracks,
    radarTracks,
    accentColor,
    activeDeviceLabel,
    setConnectSheetOpen,
    showToast,
  } = useMusic();
  const { progress, duration } = usePlaybackProgress();

  const [shape, setShape] = useState<WatchShape>('apple-ultra');
  const [watchTab, setWatchTab] = useState<WatchScreenTab>('player');
  const [autoRemote, setAutoRemote] = useState(true);
  const [hapticCrown, setHapticCrown] = useState(true);
  const [aodMode, setAodMode] = useState(false);

  const track = current || allTracks[0];
  const isLiked = Boolean(track && favorites.includes(track.id));
  const pct = duration > 0 ? Math.min(100, Math.max(0, (progress / duration) * 100)) : 34;

  const nowTime = useMemo(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }, []);

  const isRound = shape === 'wear-round';

  const handlePlayToggle = () => {
    if (!track) return;
    if (current) toggle();
    else play(track, allTracks);
  };

  const quickCollections = [
    {
      id: 'weekly',
      title: 'Открытия недели',
      sub: `${weeklyTracks.length || 30} треков`,
      cover: WEEKLY_COVER,
      onPress: () => {
        if (weeklyTracks.length) {
          play(weeklyTracks[0], weeklyTracks);
          setWatchTab('player');
          showToast('Часы: Открытия недели');
        }
      },
    },
    {
      id: 'radar',
      title: 'Радар новинок',
      sub: `${radarTracks.length || 20} треков`,
      cover: QMIIR_AVATAR,
      onPress: () => {
        if (radarTracks.length) {
          play(radarTracks[0], radarTracks);
          setWatchTab('player');
          showToast('Часы: Радар новинок');
        }
      },
    },
    {
      id: 'bones',
      title: 'BONES Mix',
      sub: 'TeamSESH',
      cover: BONES_AVATAR,
      onPress: () => {
        const list = allTracks.filter((t) => /bones/i.test(t.artist));
        if (list.length) {
          play(list[0], list);
          setWatchTab('player');
          showToast('Часы: BONES Mix');
        }
      },
    },
  ];

  return (
    <View style={styles.screen}>
      {/* Top Bar */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top + 8, 16) }]}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.navigate('/(tabs)'))}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          accessibilityLabel="Назад"
        >
          <AppIcon name="back" size={21} color="#ffffff" />
        </Pressable>
        <Text style={styles.topTitle}>StevsMedia Watch</Text>
        <Pressable
          onPress={() =>
            void Linking.openURL('https://stevsone.github.io/StevsMedia/watch/').catch(() =>
              showToast('Открой stevsone.github.io/StevsMedia/watch/')
            )
          }
          style={({ pressed }) => [styles.openWebPill, pressed && styles.pressed]}
        >
          <Text style={styles.openWebText}>PWA ↗</Text>
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom + 36, 48) },
        ]}
      >
        {/* Form-Factor Switcher */}
        <View style={styles.shapeSwitcher}>
          {(
            [
              ['apple-ultra', 'Apple Ultra'],
              ['apple-s10', 'Apple S10'],
              ['wear-round', 'Wear OS'],
            ] as [WatchShape, string][]
          ).map(([id, label]) => {
            const active = shape === id;
            return (
              <Pressable
                key={id}
                onPress={() => setShape(id)}
                style={[
                  styles.shapeBtn,
                  active && { backgroundColor: accentColor },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.shapeBtnText,
                    active && { color: accentTextColor(accentColor), fontWeight: '800' },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Live Interactive Watch Preview */}
        <View style={styles.watchStage}>
          <View
            style={[
              styles.watchChassis,
              shape === 'apple-s10' && styles.chassisS10,
              isRound && styles.chassisRound,
            ]}
          >
            {shape === 'apple-ultra' && <View style={styles.ultraActionBtn} />}
            <View style={[styles.crownBtn, isRound && { top: '42%' }]} />

            <View
              style={[
                styles.oledScreen,
                shape === 'apple-s10' && styles.oledS10,
                isRound && styles.oledRound,
                aodMode && { opacity: 0.56 },
              ]}
            >
              <LinearGradient
                colors={[hexToRgba(accentColor, 0.34), '#000000', '#000000']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 0.8 }}
                style={StyleSheet.absoluteFill}
              />

              {/* OLED Status Bar */}
              <View style={[styles.oledTopBar, isRound && { justifyContent: 'center', gap: 10 }]}>
                <Pressable
                  onPress={() =>
                    setWatchTab((prev) =>
                      prev === 'player' ? 'library' : prev === 'library' ? 'devices' : 'player'
                    )
                  }
                  style={styles.oledPill}
                >
                  <View style={[styles.oledDot, { backgroundColor: accentColor }]} />
                  <Text style={styles.oledPillText}>
                    {watchTab === 'player' ? 'Плеер' : watchTab === 'library' ? 'Медиатека' : 'Connect'}
                  </Text>
                </Pressable>
                <Text style={styles.oledClock}>{nowTime}</Text>
              </View>

              {watchTab === 'player' ? (
                <View style={styles.oledBody}>
                  <View style={[styles.oledTrackRow, isRound && { paddingHorizontal: 14 }]}>
                    <View style={styles.oledCover}>
                      {track?.cover ? (
                        <Image source={track.cover} style={styles.fullImg} />
                      ) : (
                        <AppIcon name="music" size={16} color="#ffffff" />
                      )}
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={styles.oledTrackTitle}>
                        {track?.title || 'StevsMedia'}
                      </Text>
                      <Text numberOfLines={1} style={styles.oledTrackArtist}>
                        {track?.artist || 'Выбери трек'}
                      </Text>
                    </View>
                  </View>

                  {/* Circular Ring + Transport */}
                  <View style={styles.oledTransport}>
                    <Pressable
                      onPress={() => next(-1)}
                      style={({ pressed }) => [styles.oledSkipBtn, pressed && styles.pressed]}
                    >
                      <AppIcon name="skip-prev" size={18} color="#ffffff" />
                    </Pressable>

                    <Pressable
                      onPress={handlePlayToggle}
                      style={[styles.oledPlayOuter, { borderColor: hexToRgba(accentColor, 0.55) }]}
                    >
                      <View style={[styles.oledPlayInner, { backgroundColor: accentColor }]}>
                        <AppIcon
                          name={playing ? 'pause' : 'play'}
                          size={22}
                          color={accentTextColor(accentColor)}
                        />
                      </View>
                    </Pressable>

                    <Pressable
                      onPress={() => next(1)}
                      style={({ pressed }) => [styles.oledSkipBtn, pressed && styles.pressed]}
                    >
                      <AppIcon name="skip-next" size={18} color="#ffffff" />
                    </Pressable>
                  </View>

                  {/* Progress Hairline */}
                  <View style={[styles.oledProgressTrack, isRound && { marginHorizontal: 18 }]}>
                    <View
                      style={[
                        styles.oledProgressFill,
                        { width: `${pct}%`, backgroundColor: accentColor },
                      ]}
                    />
                  </View>

                  {/* Bottom Watch Controls */}
                  <View style={[styles.oledBottomRow, isRound && { paddingHorizontal: 16 }]}>
                    <Pressable
                      onPress={() => track && toggleFavorite(track.id)}
                      style={[styles.oledMiniBtn, isLiked && { backgroundColor: hexToRgba(accentColor, 0.25) }]}
                    >
                      <AppIcon
                        name={isLiked ? 'heart' : 'heart-outline'}
                        size={15}
                        color={isLiked ? accentColor : '#d4d8e2'}
                      />
                    </Pressable>

                    <Pressable
                      onPress={() => setWatchTab('devices')}
                      style={styles.oledDevChip}
                    >
                      <View style={styles.oledGreenDot} />
                      <Text numberOfLines={1} style={styles.oledDevText}>
                        {activeDeviceLabel.split(' · ')[0] || 'Часы'}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => setWatchTab('library')}
                      style={styles.oledMiniBtn}
                    >
                      <AppIcon name="library" size={14} color="#d4d8e2" />
                    </Pressable>
                  </View>
                </View>
              ) : watchTab === 'library' ? (
                <View style={[styles.oledListWrap, isRound && { paddingHorizontal: 14 }]}>
                  {quickCollections.map((col) => (
                    <Pressable
                      key={col.id}
                      onPress={col.onPress}
                      style={({ pressed }) => [styles.oledListItem, pressed && styles.pressed]}
                    >
                      <Image source={col.cover} style={styles.oledListThumb} />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text numberOfLines={1} style={styles.oledListTitle}>
                          {col.title}
                        </Text>
                        <Text numberOfLines={1} style={styles.oledListSub}>
                          {col.sub}
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <View style={[styles.oledListWrap, isRound && { paddingHorizontal: 14 }]}>
                  <Pressable
                    onPress={() => {
                      setConnectSheetOpen(true);
                    }}
                    style={[styles.oledListItem, { borderColor: accentColor }]}
                  >
                    <AppIcon name="watch" size={18} color={accentColor} />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={styles.oledListTitle}>
                        {shape === 'wear-round' ? 'Android Wear OS' : 'Apple Watch'}
                      </Text>
                      <Text style={styles.oledListSub}>Активный пульт Connect</Text>
                    </View>
                  </Pressable>
                  <Pressable
                    onPress={() => setConnectSheetOpen(true)}
                    style={styles.oledListItem}
                  >
                    <AppIcon name="phone" size={18} color="#ffffff" />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={styles.oledListTitle}>
                        {activeDeviceLabel}
                      </Text>
                      <Text style={styles.oledListSub}>Нажми для смены устройства</Text>
                    </View>
                  </Pressable>
                </View>
              )}

              {/* Page Indicator Dots */}
              <View style={styles.oledDots}>
                {(['player', 'library', 'devices'] as WatchScreenTab[]).map((tabId) => (
                  <Pressable
                    key={tabId}
                    onPress={() => setWatchTab(tabId)}
                    style={[
                      styles.oledDotBar,
                      watchTab === tabId && { width: 14, backgroundColor: '#ffffff' },
                    ]}
                  />
                ))}
              </View>
            </View>
          </View>
        </View>

        <Text style={styles.liveNote}>
          Интерактивный пульт работает прямо сейчас — управляй треками, лайками и плейлистами с
          экрана часов.
        </Text>

        {/* Watch Companion Settings */}
        <Text style={styles.sectionHeader}>НАСТРОЙКИ ЧАСОВ</Text>
        <View style={styles.groupCard}>
          <View style={styles.groupRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Автозапуск пульта на часах</Text>
              <Text style={styles.rowSub}>Показывать плеер при включении музыки</Text>
            </View>
            <StevsSwitch
              value={autoRemote}
              onValueChange={(v) => {
                setAutoRemote(v);
                showToast(v ? 'Автозапуск на часах включён' : 'Автозапуск выключен');
              }}
              activeColor={accentColor}
            />
          </View>

          <View style={styles.rowDivider} />

          <View style={styles.groupRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Тактильный отклик Digital Crown</Text>
              <Text style={styles.rowSub}>Вибрация при регулировке громкости</Text>
            </View>
            <StevsSwitch
              value={hapticCrown}
              onValueChange={setHapticCrown}
              activeColor={accentColor}
            />
          </View>

          <View style={styles.rowDivider} />

          <View style={styles.groupRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Режим Always-On OLED</Text>
              <Text style={styles.rowSub}>Энергосберегающий затемнённый экран</Text>
            </View>
            <StevsSwitch
              value={aodMode}
              onValueChange={setAodMode}
              activeColor={accentColor}
            />
          </View>
        </View>

        <Pressable
          onPress={() =>
            void Linking.openURL('https://stevsone.github.io/StevsMedia/watch/').catch(() =>
              showToast('Открой stevsone.github.io/StevsMedia/watch/')
            )
          }
          style={({ pressed }) => [
            styles.launchCta,
            { backgroundColor: accentColor },
            pressed && styles.pressed,
          ]}
        >
          <AppIcon name="watch" size={19} color={accentTextColor(accentColor)} />
          <Text style={[styles.launchCtaText, { color: accentTextColor(accentColor) }]}>
            Открыть приложение для часов (PWA)
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0b0c10' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { color: '#ffffff', fontSize: 17.5, fontWeight: '800' },
  openWebPill: {
    paddingHorizontal: 11,
    height: 30,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  openWebText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  content: { paddingHorizontal: 16, paddingTop: 6 },
  shapeSwitcher: {
    flexDirection: 'row',
    gap: 6,
    padding: 4,
    borderRadius: 999,
    backgroundColor: '#14161d',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 20,
  },
  shapeBtn: {
    flex: 1,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  shapeBtnText: { color: '#a8adb9', fontSize: 12, fontWeight: '700' },
  watchStage: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  watchChassis: {
    padding: 13,
    borderRadius: 56,
    backgroundColor: '#7b808a',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.28)',
    position: 'relative',
  },
  chassisS10: {
    backgroundColor: '#23262e',
    borderColor: 'rgba(255,255,255,0.16)',
  },
  chassisRound: {
    borderRadius: 156,
    backgroundColor: '#2c303a',
  },
  ultraActionBtn: {
    position: 'absolute',
    left: -5,
    top: 90,
    width: 6,
    height: 44,
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
    backgroundColor: '#f97316',
  },
  crownBtn: {
    position: 'absolute',
    right: -9,
    top: 66,
    width: 10,
    height: 46,
    borderTopRightRadius: 5,
    borderBottomRightRadius: 5,
    backgroundColor: '#9ca1ae',
  },
  oledScreen: {
    width: 244,
    height: 294,
    borderRadius: 46,
    backgroundColor: '#000000',
    overflow: 'hidden',
    padding: 12,
    justifyContent: 'space-between',
  },
  oledS10: {
    width: 234,
    height: 282,
    borderRadius: 44,
  },
  oledRound: {
    width: 274,
    height: 274,
    borderRadius: 137,
    paddingHorizontal: 18,
    paddingVertical: 18,
  },
  oledTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  oledPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  oledDot: { width: 6, height: 6, borderRadius: 3 },
  oledPillText: { color: '#ffffff', fontSize: 10.5, fontWeight: '800' },
  oledClock: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  oledBody: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  oledTrackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  oledCover: {
    width: 36,
    height: 36,
    borderRadius: 9,
    overflow: 'hidden',
    backgroundColor: '#1b1d24',
    alignItems: 'center',
    justifyContent: 'center',
  },
  oledTrackTitle: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  oledTrackArtist: { color: '#a1a6b4', fontSize: 11.5, fontWeight: '600' },
  oledTransport: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  oledSkipBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  oledPlayOuter: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 3.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  oledPlayInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
  },
  oledProgressTrack: {
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  oledProgressFill: { height: '100%', borderRadius: 2 },
  oledBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  oledMiniBtn: {
    width: 32,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  oledDevChip: {
    flex: 1,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 8,
  },
  oledGreenDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#22c55e' },
  oledDevText: { color: '#ffffff', fontSize: 10.5, fontWeight: '700', flexShrink: 1 },
  oledListWrap: {
    flex: 1,
    justifyContent: 'center',
    gap: 7,
  },
  oledListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 8,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  oledListThumb: { width: 30, height: 30, borderRadius: 8 },
  oledListTitle: { color: '#ffffff', fontSize: 12.5, fontWeight: '800' },
  oledListSub: { color: '#9fa4b2', fontSize: 10.5 },
  oledDots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  oledDotBar: {
    width: 6,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  liveNote: {
    color: '#8f94a3',
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  sectionHeader: {
    color: '#7f8493',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 8,
    marginLeft: 6,
  },
  groupCard: {
    borderRadius: 18,
    backgroundColor: '#14151b',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.09)',
    overflow: 'hidden',
    marginBottom: 18,
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 15,
    paddingVertical: 13,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.07)',
    marginLeft: 15,
  },
  rowTitle: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  rowSub: { color: '#8f94a3', fontSize: 12.5, marginTop: 2 },
  launchCta: {
    height: 50,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  launchCtaText: { fontSize: 15, fontWeight: '800' },
  fullImg: { width: '100%', height: '100%' },
  pressed: { opacity: 0.74 },
});
