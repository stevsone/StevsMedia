import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useMusic } from '../src/providers/MusicProvider';
import { theme } from '../src/theme';

const icons: Record<string, string> = { index: '⌂', search: '⌕', library: '▤', account: '◉' };
type MobileTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export function MobileTabBar({ state, descriptors, navigateToTab }: MobileTabBarProps) {
  const insets = useSafeAreaInsets();
  const { current, playing, progress, duration, toggle, next } = useMusic();
  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {current && <View style={styles.player}>
        <Pressable style={styles.nowPlaying} onPress={toggle}><View style={[styles.miniCover, { backgroundColor: current.color }]}><Text style={styles.brand}>SM</Text></View><View style={{ flex: 1 }}><Text numberOfLines={1} style={styles.song}>{current.title}</Text><Text numberOfLines={1} style={styles.artist}>{current.artist}</Text></View></Pressable>
        <Pressable onPress={toggle} hitSlop={12} style={styles.play}><Text style={styles.playGlyph}>{playing ? 'Ⅱ' : '▶'}</Text></Pressable><Pressable onPress={() => next(1)} hitSlop={12} style={styles.skip}><Text style={styles.playGlyph}>|▶</Text></Pressable>
        <View style={styles.progress}><View style={[styles.progressFill, { width: `${duration ? Math.min(100, (progress / duration) * 100) : 0}%` }]} /></View>
      </View>}
      <View style={styles.tabs}>{state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const focused = state.index === index;
        const label = options.tabBarLabel ?? options.title ?? route.name;
        const onPress = () => { if (!focused) navigateToTab(route.key); };
        return <Pressable key={route.key} accessibilityRole="tab" accessibilityState={focused ? { selected: true } : {}} onPress={onPress} style={styles.tab}>
          <Text style={[styles.icon, focused && styles.activeIcon]}>{icons[route.name] ?? '♫'}</Text><Text style={[styles.label, focused && styles.activeLabel]}>{String(label)}</Text>
        </Pressable>;
      })}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: '#08090a', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.line },
  player: { height: 62, marginHorizontal: 12, marginTop: 7, marginBottom: 4, borderRadius: 11, backgroundColor: '#202225', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, gap: 16 },
  progress: { position: 'absolute', bottom: 0, left: 9, right: 9, height: 2, backgroundColor: '#55575a', borderRadius: 2 }, progressFill: { height: 2, backgroundColor: '#f0f0ef', borderRadius: 2 },
  nowPlaying: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9 }, miniCover: { width: 42, height: 42, borderRadius: 6, justifyContent: 'flex-end', padding: 4 }, brand: { color: '#fff', fontSize: 8, fontWeight: '900', letterSpacing: 1 }, song: { color: theme.white, fontSize: 12, fontWeight: '700' }, artist: { color: theme.muted, fontSize: 10, marginTop: 3 },
  play: { width: 32, height: 36, alignItems: 'center', justifyContent: 'center' }, skip: { width: 26, alignItems: 'center', justifyContent: 'center' }, playGlyph: { color: theme.white, fontSize: 18, fontWeight: '800' },
  tabs: { height: 55, flexDirection: 'row', justifyContent: 'space-around' }, tab: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 2 }, icon: { color: theme.muted, fontSize: 20 }, activeIcon: { color: '#fff' }, label: { color: theme.muted, fontSize: 10 }, activeLabel: { color: theme.white, fontWeight: '700' },
});
