import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MusicTrack } from '../src/data/tracks';
import { theme } from '../src/theme';

export function TrackRow({ track, onPlay, favorite, onFavorite }: { track: MusicTrack; onPlay: () => void; favorite?: boolean; onFavorite?: () => void }) {
  return (
    <Pressable onPress={onPlay} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={[styles.cover, { backgroundColor: track.color }]}><Text style={styles.coverMark}>SM</Text></View>
      <View style={styles.info}><Text numberOfLines={1} style={styles.title}>{track.title}</Text><Text numberOfLines={1} style={styles.artist}>{track.artist} · {track.rights}</Text></View>
      <View style={styles.right}>
        {onFavorite && <Pressable hitSlop={12} onPress={(event) => { event.stopPropagation(); onFavorite(); }}><Text style={[styles.heart, favorite && styles.hearted]}>{favorite ? '♥' : '♡'}</Text></Pressable>}
        <Text style={styles.duration}>{track.duration}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 66, flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 12 },
  pressed: { opacity: 0.68 },
  cover: { width: 50, height: 50, borderRadius: 8, justifyContent: 'flex-end', padding: 5, borderWidth: StyleSheet.hairlineWidth, borderColor: '#ffffff22' },
  coverMark: { color: '#ffffffb0', fontSize: 9, fontWeight: '900', letterSpacing: 1.4 },
  info: { flex: 1, gap: 5 }, title: { color: theme.white, fontSize: 14, fontWeight: '700' }, artist: { color: theme.muted, fontSize: 12 },
  right: { alignItems: 'center', flexDirection: 'row', gap: 12 }, duration: { color: theme.dim, fontSize: 11, minWidth: 32, textAlign: 'right' }, heart: { color: theme.muted, fontSize: 22 }, hearted: { color: '#fff' },
});
