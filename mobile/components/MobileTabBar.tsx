import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useMusic, usePlaybackProgress } from '../src/providers/MusicProvider';
import { accentTextColor, hexToRgba, theme } from '../src/theme';
import { AppIcon, IconName, SmLogoMark } from './Icons';

function MiniPlayerProgressBar({ fillColor }: { fillColor: string }) {
  const { progress, duration } = usePlaybackProgress();
  const pct = duration > 0 ? Math.min(100, (progress / duration) * 100) : 0;
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: fillColor }]} />
    </View>
  );
}

type MobileTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

type VisibleTab = {
  routeName: string;
  label: string;
  icon: IconName;
  activeIcon: IconName;
  isCreate?: boolean;
};

const VISIBLE_TABS: VisibleTab[] = [
  { routeName: 'index', label: 'Главная', icon: 'home-outline', activeIcon: 'home' },
  { routeName: 'search', label: 'Поиск', icon: 'search', activeIcon: 'search' },
  { routeName: 'library', label: 'Медиатека', icon: 'library-outline', activeIcon: 'library' },
  { routeName: '__create__', label: 'Создать', icon: 'plus', activeIcon: 'plus', isCreate: true },
];

export function MobileTabBar({ state, navigateToTab }: MobileTabBarProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const isTablet = windowWidth >= 768;
  const tabletBarConstraint = isTablet
    ? ({ maxWidth: 720, width: '100%', alignSelf: 'center' } as const)
    : null;
  const {
    current,
    playing,
    favorites,
    accentColor,
    toggle,
    toggleFavorite,
    setPlayerSheetOpen,
    setConnectSheetOpen,
    setCreateSheetOpen,
    isAuthenticated,
    requireAuth,
    setAuthGateContext,
    isRemoteControlling,
    activeDeviceLabel,
    localDeviceId,
    switchConnectDevice,
    toastText,
  } = useMusic();

  const liked = Boolean(current && favorites.includes(current.id));
  const currentRouteName = state.routes[state.index]?.name;

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {Boolean(toastText) && (
        <View style={styles.toast} pointerEvents="none">
          <Text style={styles.toastText}>{toastText}</Text>
        </View>
      )}

      {/* Spotify-Style Guest Preview Strip when logged out */}
      {!isAuthenticated && (
        <Pressable
          onPress={() => setAuthGateContext({ action: 'play' })}
          style={({ pressed }) => [styles.guestDock, tabletBarConstraint, pressed && { opacity: 0.9 }]}
          accessibilityRole="button"
          accessibilityLabel="Войти в StevsMedia"
        >
          <LinearGradient
            colors={[hexToRgba(accentColor, 0.34), '#171922', '#101218']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.guestBrand}>
            <SmLogoMark height={17} />
          </View>
          <View style={styles.songMeta}>
            <Text numberOfLines={1} style={styles.song}>
              Войди, чтобы слушать музыку
            </Text>
            <Text numberOfLines={1} style={styles.artist}>
              Google · Gmail · Connect с MacBook и сайтом
            </Text>
          </View>
          <View style={styles.guestCtaPill}>
            <Text style={styles.guestCtaText}>Войти</Text>
          </View>
        </Pressable>
      )}

      {/* Floating Tinted Glass Mini-Player when signed in */}
      {isAuthenticated && current && (
        <View style={[styles.playerDock, tabletBarConstraint, isRemoteControlling && { borderColor: hexToRgba(accentColor, 0.52) }]}>
          <LinearGradient
            colors={[
              isRemoteControlling ? hexToRgba(accentColor, 0.34) : current.color || '#2c2018',
              '#15171d',
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <Pressable
            style={styles.nowPlaying}
            onPress={() => setPlayerSheetOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Открыть полноэкранный плеер"
          >
            <View style={[styles.miniCover, { backgroundColor: current.color }]}>
              {current.cover ? (
                <Image source={current.cover} style={styles.coverImg} />
              ) : (
                <Text style={styles.brand}>SM</Text>
              )}
            </View>
            <View style={styles.songMeta}>
              <Text numberOfLines={1} style={styles.song}>
                {current.title}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.artist, isRemoteControlling && { color: accentColor, fontWeight: '700' }]}
              >
                {isRemoteControlling ? `Connect · ${activeDeviceLabel}` : current.artist}
              </Text>
            </View>
          </Pressable>

          {isRemoteControlling ? (
            <Pressable
              onPress={() => switchConnectDevice(localDeviceId, { forcePlay: true })}
              hitSlop={8}
              style={[styles.takeOverPill, { backgroundColor: accentColor }]}
              accessibilityLabel="Переключить звук на телефон"
            >
              <Text style={[styles.takeOverText, { color: accentTextColor(accentColor) }]}>Сюда</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => setConnectSheetOpen(true)}
              hitSlop={10}
              style={styles.ctrlBtn}
              accessibilityLabel="Устройства Connect"
            >
              <AppIcon name="devices" size={20} color="rgba(245,246,248,0.85)" />
            </Pressable>
          )}

          {isRemoteControlling ? (
            <Pressable
              onPress={() => setConnectSheetOpen(true)}
              hitSlop={10}
              style={styles.ctrlBtn}
              accessibilityLabel="Устройства Connect"
            >
              <AppIcon name="devices" size={20} color={accentColor} />
            </Pressable>
          ) : (
            <Pressable
              onPress={() => toggleFavorite(current.id)}
              hitSlop={10}
              style={styles.ctrlBtn}
              accessibilityLabel="Добавить в любимые"
            >
              <AppIcon
                name={liked ? 'check-circle' : 'plus-circle'}
                size={22}
                color={liked ? accentColor : 'rgba(245,246,248,0.9)'}
              />
            </Pressable>
          )}

          <Pressable
            onPress={toggle}
            hitSlop={10}
            style={styles.playBtn}
            accessibilityLabel={playing ? 'Пауза' : 'Играть'}
          >
            <AppIcon name={playing ? 'pause' : 'play'} size={21} color="#ffffff" />
          </Pressable>

          <MiniPlayerProgressBar fillColor={isRemoteControlling ? accentColor : '#ffffff'} />
        </View>
      )}

      {/* Clean 4-item Spotify-Style Bottom Navigation */}
      <View style={[styles.tabs, tabletBarConstraint]}>
        {VISIBLE_TABS.map((item) => {
          const routeObj = state.routes.find((r) => r.name === item.routeName);
          const focused = !item.isCreate && currentRouteName === item.routeName;
          return (
            <Pressable
              key={item.routeName}
              accessibilityRole="tab"
              accessibilityState={focused ? { selected: true } : {}}
              onPress={() => {
                if (item.isCreate) {
                  if (!requireAuth({ action: 'playlist' })) return;
                  setCreateSheetOpen(true);
                  return;
                }
                if (routeObj && !focused) navigateToTab(routeObj.key);
              }}
              style={({ pressed }) => [styles.tab, pressed && { opacity: 0.72 }]}
            >
              <AppIcon
                name={focused ? item.activeIcon : item.icon}
                size={23}
                color={focused ? '#ffffff' : theme.muted}
              />
              <Text numberOfLines={1} style={[styles.label, focused && styles.activeLabel]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: 'rgba(8, 9, 12, 0.96)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  toast: {
    position: 'absolute',
    top: -54,
    alignSelf: 'center',
    backgroundColor: 'rgba(22, 24, 30, 0.96)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 999,
    zIndex: 50,
  },
  toastText: {
    color: theme.white,
    fontSize: 12.5,
    fontWeight: '600',
  },
  guestDock: {
    height: 58,
    marginHorizontal: 8,
    marginTop: 6,
    marginBottom: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 10,
    overflow: 'hidden',
  },
  guestBrand: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestCtaPill: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  guestCtaText: {
    color: '#090a0e',
    fontSize: 12.5,
    fontWeight: '800',
  },
  playerDock: {
    height: 60,
    marginHorizontal: 8,
    marginTop: 6,
    marginBottom: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    gap: 6,
    overflow: 'hidden',
  },
  nowPlaying: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  miniCover: {
    width: 42,
    height: 42,
    borderRadius: 7,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverImg: {
    width: '100%',
    height: '100%',
  },
  brand: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  songMeta: {
    flex: 1,
    minWidth: 0,
  },
  song: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  artist: {
    color: 'rgba(230, 232, 238, 0.75)',
    fontSize: 12,
    marginTop: 1,
  },
  takeOverPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  takeOverText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  ctrlBtn: {
    width: 34,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    position: 'absolute',
    bottom: 0,
    left: 10,
    right: 10,
    height: 2.2,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 2,
  },
  progressFill: {
    height: 2.2,
    backgroundColor: '#ffffff',
    borderRadius: 2,
  },
  tabs: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 4,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: {
    color: theme.muted,
    fontSize: 10.5,
    fontWeight: '600',
  },
  activeLabel: {
    color: '#ffffff',
    fontWeight: '700',
  },
});
