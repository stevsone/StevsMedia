import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useMusic } from '../src/providers/MusicProvider';
import { theme } from '../src/theme';
import { AppIcon, IconName } from './Icons';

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
  const {
    current,
    playing,
    progress,
    duration,
    favorites,
    accentColor,
    toggle,
    toggleFavorite,
    setPlayerSheetOpen,
    setConnectSheetOpen,
    setCreateSheetOpen,
    connectDevices,
    activeDeviceId,
    toastText,
  } = useMusic();

  const activeDevice = connectDevices.find((d) => d.id === activeDeviceId);
  const isRemote = Boolean(activeDevice && activeDevice.kind !== 'mobile');
  const pct = duration > 0 ? Math.min(100, (progress / duration) * 100) : 0;
  const liked = Boolean(current && favorites.includes(current.id));
  const currentRouteName = state.routes[state.index]?.name;

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {Boolean(toastText) && (
        <View style={styles.toast} pointerEvents="none">
          <Text style={styles.toastText}>{toastText}</Text>
        </View>
      )}

      {/* Floating Tinted Glass Mini-Player (exact Spotify Mobile Screenshot 1 ergonomics) */}
      {current && (
        <View style={styles.playerDock}>
          <LinearGradient
            colors={[current.color || '#2c2018', '#15171d']}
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
              <Text numberOfLines={1} style={styles.artist}>
                {isRemote ? `Connect · ${activeDevice?.label}` : current.artist}
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => setConnectSheetOpen(true)}
            hitSlop={10}
            style={styles.ctrlBtn}
            accessibilityLabel="Устройства Connect"
          >
            <AppIcon name="devices" size={20} color={isRemote ? accentColor : 'rgba(245,246,248,0.85)'} />
          </Pressable>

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

          <Pressable
            onPress={toggle}
            hitSlop={10}
            style={styles.playBtn}
            accessibilityLabel={playing ? 'Пауза' : 'Играть'}
          >
            <AppIcon name={playing ? 'pause' : 'play'} size={21} color="#ffffff" />
          </Pressable>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${pct}%` }]} />
          </View>
        </View>
      )}

      {/* Clean 4-item Spotify-Style Bottom Navigation */}
      <View style={styles.tabs}>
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
              <Text style={[styles.label, focused && styles.activeLabel]}>{item.label}</Text>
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
    height: 54,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 6,
  },
  tab: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
