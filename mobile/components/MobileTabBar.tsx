import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useMusic } from '../src/providers/MusicProvider';
import { theme } from '../src/theme';

const tabGlyphs: Record<string, { outline: string; filled: string }> = {
  index: { outline: '⌂', filled: '⌂' },
  search: { outline: '⌕', filled: '⌕' },
  library: { outline: '▤', filled: '▥' },
  account: { outline: '◯', filled: '◉' },
};

type MobileTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export function MobileTabBar({ state, descriptors, navigateToTab }: MobileTabBarProps) {
  const insets = useSafeAreaInsets();
  const {
    current,
    playing,
    progress,
    duration,
    toggle,
    next,
    setPlayerSheetOpen,
    setConnectSheetOpen,
    connectDevices,
    activeDeviceId,
    toastText,
  } = useMusic();

  const activeDevice = connectDevices.find((d) => d.id === activeDeviceId);
  const isRemote = activeDevice && activeDevice.kind !== 'mobile';
  const pct = duration > 0 ? Math.min(100, (progress / duration) * 100) : 0;

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {Boolean(toastText) && (
        <View style={styles.toast} pointerEvents="none">
          <Text style={styles.toastText}>{toastText}</Text>
        </View>
      )}

      {current && (
        <View style={styles.playerDock}>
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
                {isRemote ? `Connect · ${activeDevice.label}` : current.artist}
              </Text>
            </View>
          </Pressable>

          <Pressable onPress={() => setConnectSheetOpen(true)} hitSlop={10} style={styles.ctrlBtn}>
            <Text style={[styles.connectIcon, isRemote && styles.connectActive]}>◎</Text>
          </Pressable>
          <Pressable onPress={toggle} hitSlop={10} style={styles.playBtn}>
            <Text style={styles.playGlyph}>{playing ? 'Ⅱ' : '▶'}</Text>
          </Pressable>
          <Pressable onPress={() => next(1)} hitSlop={10} style={styles.ctrlBtn}>
            <Text style={styles.skipGlyph}>⏭</Text>
          </Pressable>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${pct}%` }]} />
          </View>
        </View>
      )}

      <View style={styles.tabs}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const label = options.tabBarLabel ?? options.title ?? route.name;
          const glyphSet = tabGlyphs[route.name] ?? { outline: '♫', filled: '♫' };
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={focused ? { selected: true } : {}}
              onPress={() => {
                if (!focused) navigateToTab(route.key);
              }}
              style={styles.tab}
            >
              <Text style={[styles.icon, focused && styles.activeIcon]}>
                {focused ? glyphSet.filled : glyphSet.outline}
              </Text>
              <Text style={[styles.label, focused && styles.activeLabel]}>{String(label)}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: 'rgba(10, 11, 14, 0.96)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  toast: {
    position: 'absolute',
    top: -54,
    alignSelf: 'center',
    backgroundColor: 'rgba(26, 28, 34, 0.96)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    zIndex: 50,
  },
  toastText: {
    color: theme.white,
    fontSize: 12,
    fontWeight: '600',
  },
  playerDock: {
    height: 64,
    marginHorizontal: 12,
    marginTop: 8,
    marginBottom: 4,
    borderRadius: 16,
    backgroundColor: 'rgba(24, 26, 32, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 8,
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
    width: 44,
    height: 44,
    borderRadius: 9,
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
    color: theme.white,
    fontSize: 13,
    fontWeight: '700',
  },
  artist: {
    color: theme.muted,
    fontSize: 11,
    marginTop: 2,
  },
  ctrlBtn: {
    width: 30,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: theme.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playGlyph: {
    color: '#0a0b0e',
    fontSize: 13,
    fontWeight: '900',
  },
  skipGlyph: {
    color: theme.platinum,
    fontSize: 15,
  },
  connectIcon: {
    color: theme.muted,
    fontSize: 17,
  },
  connectActive: {
    color: theme.white,
  },
  progressTrack: {
    position: 'absolute',
    bottom: 0,
    left: 10,
    right: 10,
    height: 2.5,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 2,
  },
  progressFill: {
    height: 2.5,
    backgroundColor: theme.platinum,
    borderRadius: 2,
  },
  tabs: {
    height: 54,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  tab: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 3,
  },
  icon: {
    color: theme.muted,
    fontSize: 19,
  },
  activeIcon: {
    color: '#ffffff',
  },
  label: {
    color: theme.muted,
    fontSize: 10,
    fontWeight: '600',
  },
  activeLabel: {
    color: '#ffffff',
    fontWeight: '800',
  },
});
