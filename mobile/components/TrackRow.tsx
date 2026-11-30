import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { MusicTrack } from '../src/data/tracks';
import { formattedMetric, theme } from '../src/theme';

type TrackRowProps = {
  track: MusicTrack;
  index?: number;
  active?: boolean;
  playing?: boolean;
  hidden?: boolean;
  plays?: number;
  favorite?: boolean;
  onPlay: () => void;
  onFavorite?: () => void;
  onAddPlaylist?: () => void;
  onAddQueue?: () => void;
  onToggleHide?: () => void;
  onPressArtist?: () => void;
};

export function TrackRow({
  track,
  index,
  active,
  playing,
  hidden,
  plays,
  favorite,
  onPlay,
  onFavorite,
  onAddPlaylist,
  onAddQueue,
  onToggleHide,
}: TrackRowProps) {
  return (
    <Pressable
      onPress={hidden ? undefined : onPlay}
      style={({ pressed }) => [
        styles.row,
        active && styles.activeRow,
        hidden && styles.hiddenRow,
        pressed && !hidden && styles.pressed,
      ]}
    >
      {typeof index === 'number' && (
        <View style={styles.indexCol}>
          {active && playing ? (
            <View style={styles.eq}>
              <View style={[styles.eqBar, { height: 11 }]} />
              <View style={[styles.eqBar, { height: 15 }]} />
              <View style={[styles.eqBar, { height: 8 }]} />
            </View>
          ) : (
            <Text style={[styles.indexText, active && styles.activeText]}>{index + 1}</Text>
          )}
        </View>
      )}

      <View style={[styles.coverWrap, { backgroundColor: track.color }]}>
        {track.cover ? (
          <Image source={track.cover} style={styles.coverImg} />
        ) : (
          <Text style={styles.coverMark}>SM</Text>
        )}
      </View>

      <View style={styles.info}>
        <View style={styles.titleRow}>
          <Text numberOfLines={1} style={[styles.title, active && styles.activeText]}>
            {track.title}
          </Text>
          {track.versionLabel && track.versionLabel !== 'Original' && (
            <View style={styles.versionPill}>
              <Text style={styles.versionText}>{track.versionLabel}</Text>
            </View>
          )}
        </View>
        <Text numberOfLines={1} style={styles.artist}>
          {track.artist}
          {typeof plays === 'number' ? ` · ${formattedMetric(plays)}` : ''}
        </Text>
      </View>

      <View style={styles.actions}>
        {onToggleHide && (
          <Pressable
            hitSlop={8}
            onPress={(e) => {
              e.stopPropagation();
              onToggleHide();
            }}
            style={styles.iconBtn}
          >
            <Text style={styles.actionGlyph}>{hidden ? '◉' : '⊖'}</Text>
          </Pressable>
        )}
        {onAddPlaylist && (
          <Pressable
            hitSlop={8}
            onPress={(e) => {
              e.stopPropagation();
              onAddPlaylist();
            }}
            style={styles.iconBtn}
          >
            <Text style={styles.actionGlyph}>＋</Text>
          </Pressable>
        )}
        {onFavorite && (
          <Pressable
            hitSlop={8}
            onPress={(e) => {
              e.stopPropagation();
              onFavorite();
            }}
            style={styles.iconBtn}
          >
            <Text style={[styles.heart, favorite && styles.hearted]}>{favorite ? '♥' : '♡'}</Text>
          </Pressable>
        )}
        {onAddQueue && (
          <Pressable
            hitSlop={8}
            onPress={(e) => {
              e.stopPropagation();
              onAddQueue();
            }}
            style={styles.iconBtn}
          >
            <Text style={styles.actionGlyph}>⋯</Text>
          </Pressable>
        )}
        <Text style={styles.duration}>{track.duration}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 12,
    gap: 10,
  },
  activeRow: {
    backgroundColor: 'rgba(255, 255, 255, 0.075)',
  },
  hiddenRow: {
    opacity: 0.4,
  },
  pressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  indexCol: {
    width: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexText: {
    color: theme.dim,
    fontSize: 12,
    fontWeight: '700',
  },
  eq: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    height: 15,
  },
  eqBar: {
    width: 2.5,
    borderRadius: 2,
    backgroundColor: theme.white,
  },
  coverWrap: {
    width: 48,
    height: 48,
    borderRadius: 8,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  coverImg: {
    width: '100%',
    height: '100%',
  },
  coverMark: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  info: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    color: theme.white,
    fontSize: 13.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  activeText: {
    color: '#ffffff',
  },
  versionPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  versionText: {
    color: theme.platinum,
    fontSize: 9,
    fontWeight: '700',
  },
  artist: {
    color: theme.muted,
    fontSize: 11.5,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionGlyph: {
    color: theme.silver,
    fontSize: 15,
    fontWeight: '700',
  },
  heart: {
    color: theme.muted,
    fontSize: 18,
  },
  hearted: {
    color: theme.white,
  },
  duration: {
    color: theme.dim,
    fontSize: 11,
    minWidth: 32,
    textAlign: 'right',
  },
});
