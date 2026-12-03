import { memo, useState } from 'react';
import { Image, Modal, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { MusicTrack } from '../src/data/tracks';
import { useMusic } from '../src/providers/MusicProvider';
import { formattedMetric, theme } from '../src/theme';
import { AppIcon } from './Icons';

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
};

export const TrackRow = memo(function TrackRow({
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
  const [menuOpen, setMenuOpen] = useState(false);
  const {
    accentColor,
    isOnline,
    offlineTrackIds,
    offlineDownloadingIds,
    isTrackOffline,
    toggleOfflineTrack,
  } = useMusic();
  const primaryArtist = track.artist.split(/,\s*/)[0]?.trim() || track.artist;
  const isDownloaded = offlineTrackIds.includes(track.id);
  const isDownloading = offlineDownloadingIds.includes(track.id);
  const offlineReady = isTrackOffline(track.id);
  const dimmedOffline = !isOnline && !offlineReady;

  return (
    <>
      <Pressable
        onPress={hidden ? undefined : onPlay}
        style={({ pressed }) => [
          styles.row,
          active && styles.activeRow,
          hidden && styles.hiddenRow,
          dimmedOffline && { opacity: 0.42 },
          pressed && !hidden && styles.pressed,
        ]}
      >
        {typeof index === 'number' && (
          <View style={styles.indexCol}>
            {active && playing ? (
              <View style={styles.eq}>
                <View style={[styles.eqBar, { height: 11, backgroundColor: accentColor }]} />
                <View style={[styles.eqBar, { height: 15, backgroundColor: accentColor }]} />
                <View style={[styles.eqBar, { height: 8, backgroundColor: accentColor }]} />
              </View>
            ) : (
              <Text style={[styles.indexText, active && { color: accentColor }]}>{index + 1}</Text>
            )}
          </View>
        )}

        <View style={[styles.coverWrap, { backgroundColor: track.color }]}>
          {track.cover ? (
            <Image source={track.cover} style={styles.coverImg} />
          ) : (
            <AppIcon name="music" size={18} color={theme.silver} />
          )}
        </View>

        <View style={styles.info}>
          <View style={styles.titleRow}>
            <Text numberOfLines={1} style={[styles.title, active && { color: accentColor }]}>
              {track.title}
            </Text>
            {track.versionLabel && track.versionLabel !== 'Original' && (
              <View style={styles.versionPill}>
                <Text style={styles.versionText}>{track.versionLabel}</Text>
              </View>
            )}
          </View>
          <View style={styles.subRow}>
            {track.explicit && (
              <View style={styles.explicitBadge}>
                <Text style={styles.explicitText}>E</Text>
              </View>
            )}
            <Text numberOfLines={1} style={styles.artist}>
              {track.artist}
              {typeof plays === 'number' ? ` · ${formattedMetric(plays)}` : ''}
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable
            hitSlop={8}
            disabled={isDownloading}
            onPress={(e) => {
              e.stopPropagation();
              void toggleOfflineTrack(track);
            }}
            style={[styles.iconBtn, isDownloading && { opacity: 0.5 }]}
            accessibilityLabel={isDownloaded ? 'Удалить офлайн-копию' : 'Скачать для офлайн'}
          >
            <AppIcon
              name={isDownloaded ? 'download-circle-filled' : 'download-circle'}
              size={19}
              color={isDownloaded ? accentColor : theme.muted}
            />
          </Pressable>
          {onFavorite && (
            <Pressable
              hitSlop={8}
              onPress={(e) => {
                e.stopPropagation();
                onFavorite();
              }}
              style={styles.iconBtn}
              accessibilityLabel={favorite ? 'Убрать из любимых' : 'Добавить в любимые'}
            >
              <AppIcon
                name={favorite ? 'check-circle' : 'plus-circle'}
                size={20}
                color={favorite ? accentColor : theme.muted}
              />
            </Pressable>
          )}
          <Pressable
            hitSlop={8}
            onPress={(e) => {
              e.stopPropagation();
              setMenuOpen(true);
            }}
            style={styles.iconBtn}
            accessibilityLabel="Действия трека"
          >
            <AppIcon name="more" size={19} color={theme.muted} />
          </Pressable>
        </View>
      </Pressable>

      {menuOpen && (
      <Modal visible transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <Pressable style={styles.menuBackdrop} onPress={() => setMenuOpen(false)}>
          <Pressable style={styles.menuCard} onPress={() => {}}>
            <View style={styles.menuTrackHead}>
              <View style={[styles.menuArt, { backgroundColor: track.color }]}>
                {track.cover ? <Image source={track.cover} style={styles.coverImg} /> : null}
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.menuTitle} numberOfLines={1}>
                  {track.title}
                </Text>
                <Text style={styles.menuSubtitle} numberOfLines={1}>
                  {track.artist} · {track.duration}
                </Text>
              </View>
            </View>
            <View style={styles.menuDivider} />

            {onFavorite && (
              <MenuAction
                icon={favorite ? 'check-circle' : 'plus-circle'}
                iconColor={favorite ? accentColor : theme.white}
                label={favorite ? 'Убрать из любимых' : 'Добавить в любимые'}
                onPress={() => {
                  onFavorite();
                  setMenuOpen(false);
                }}
              />
            )}
            {onAddPlaylist && (
              <MenuAction
                icon="plus"
                label="Добавить в плейлист"
                onPress={() => {
                  onAddPlaylist();
                  setMenuOpen(false);
                }}
              />
            )}
            {onAddQueue && (
              <MenuAction
                icon="queue"
                label="Добавить в очередь"
                onPress={() => {
                  onAddQueue();
                  setMenuOpen(false);
                }}
              />
            )}
            <MenuAction
              icon="user"
              label={`К исполнителю: ${primaryArtist}`}
              onPress={() => {
                setMenuOpen(false);
                router.push(`/artist/${encodeURIComponent(primaryArtist)}` as never);
              }}
            />
            <MenuAction
              icon="music"
              label={`К альбому: ${track.releaseTitle}`}
              onPress={() => {
                setMenuOpen(false);
                router.push(`/release/${encodeURIComponent(track.releaseKey)}` as never);
              }}
            />
            <MenuAction
              icon={isDownloaded ? 'download-circle-filled' : 'download-circle'}
              iconColor={isDownloaded ? accentColor : theme.white}
              label={isDownloaded ? 'Удалить офлайн-копию' : 'Скачать для офлайн'}
              onPress={() => {
                setMenuOpen(false);
                void toggleOfflineTrack(track);
              }}
            />
            <MenuAction
              icon="share"
              label="Поделиться"
              onPress={() => {
                setMenuOpen(false);
                void Share.share({ message: `${track.title} — ${track.artist} · StevsMedia` });
              }}
            />
            {onToggleHide && (
              <MenuAction
                icon="eye-off"
                label={hidden ? 'Показать в плейлисте' : 'Скрыть в плейлисте'}
                onPress={() => {
                  onToggleHide();
                  setMenuOpen(false);
                }}
              />
            )}
          </Pressable>
        </Pressable>
      </Modal>
      )}
    </>
  );
});

function MenuAction({
  icon,
  iconColor = theme.white,
  label,
  onPress,
}: {
  icon: Parameters<typeof AppIcon>[0]['name'];
  iconColor?: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menuAction, pressed && { opacity: 0.65 }]}>
      <AppIcon name={icon} size={19} color={iconColor} />
      <Text numberOfLines={1} style={styles.menuActionText}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 12,
    gap: 11,
  },
  activeRow: {
    backgroundColor: 'rgba(255, 255, 255, 0.065)',
  },
  hiddenRow: {
    opacity: 0.38,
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
    color: theme.muted,
    fontSize: 13,
    fontWeight: '600',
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
  },
  coverWrap: {
    width: 48,
    height: 48,
    borderRadius: 7,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverImg: {
    width: '100%',
    height: '100%',
  },
  info: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    color: theme.white,
    fontSize: 15,
    fontWeight: '600',
    flexShrink: 1,
  },
  versionPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  versionText: {
    color: theme.silver,
    fontSize: 9.5,
    fontWeight: '700',
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  explicitBadge: {
    width: 15,
    height: 15,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  explicitText: {
    color: '#08090c',
    fontSize: 9.5,
    fontWeight: '900',
  },
  artist: {
    color: theme.muted,
    fontSize: 12.5,
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  iconBtn: {
    width: 34,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  menuCard: {
    backgroundColor: '#15171d',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 28,
  },
  menuTrackHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  menuArt: {
    width: 48,
    height: 48,
    borderRadius: 8,
    overflow: 'hidden',
  },
  menuTitle: {
    color: theme.white,
    fontSize: 16,
    fontWeight: '800',
  },
  menuSubtitle: {
    color: theme.muted,
    fontSize: 12.5,
    marginTop: 2,
  },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginBottom: 8,
  },
  menuAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 13,
  },
  menuActionText: {
    color: theme.white,
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
});
