import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { TrackRow } from '../../components/TrackRow';
import { AppIcon } from '../../components/Icons';
import { getArtistAvatar, getReleaseVersions, MusicTrack } from '../../src/data/tracks';
import { useMusic } from '../../src/providers/MusicProvider';
import { fetchGlobalAlbum, GlobalAlbumDetail } from '../../src/services/globalMusic';
import { accentTextColor, theme, trackCountLabel } from '../../src/theme';

export default function ReleaseDetailScreen() {
  const insets = useSafeAreaInsets();
  const { key } = useLocalSearchParams<{ key: string }>();
  const decodedKey = decodeURIComponent(String(key || ''));
  const {
    allTracks,
    registerGlobalTracks,
    ecoApiUrl,
    current,
    playing,
    favorites,
    playlists,
    savedReleaseKeys,
    shuffleMode,
    accentColor,
    play,
    toggle,
    cycleShuffle,
    toggleFavorite,
    toggleSavedRelease,
    addToPlaylist,
    addToQueue,
    getTrackPlays,
    setPlayerSheetOpen,
    offlineTrackIds,
    toggleOfflineCollection,
  } = useMusic();

  const [pickTrack, setPickTrack] = useState<MusicTrack | null>(null);
  const [globalAlbum, setGlobalAlbum] = useState<GlobalAlbumDetail | null>(null);
  const [loadingGlobal, setLoadingGlobal] = useState(false);

  const isGlobalKey = decodedKey.startsWith('dz-album:');

  useEffect(() => {
    if (!isGlobalKey) {
      setGlobalAlbum(null);
      setLoadingGlobal(false);
      return;
    }
    let active = true;
    setLoadingGlobal(true);
    void fetchGlobalAlbum(decodedKey, ecoApiUrl)
      .then((res) => {
        if (!active) return;
        setGlobalAlbum(res);
        if (res?.tracks?.length) registerGlobalTracks(res.tracks);
      })
      .finally(() => {
        if (active) setLoadingGlobal(false);
      });
    return () => {
      active = false;
    };
  }, [isGlobalKey, decodedKey, ecoApiUrl, registerGlobalTracks]);

  const albumTracks = useMemo(() => {
    if (isGlobalKey && globalAlbum?.tracks?.length) return globalAlbum.tracks;
    const found = getReleaseVersions(decodedKey, allTracks);
    if (found.length) return found;
    return allTracks.filter((t) => t.releaseKey === decodedKey.toLowerCase());
  }, [isGlobalKey, globalAlbum, decodedKey, allTracks]);

  const allOffline =
    albumTracks.length > 0 && albumTracks.every((t) => offlineTrackIds.includes(t.id));

  const primary = albumTracks[0];
  const primaryArtist = primary ? primary.artist.split(/,\s*/)[0].trim() : '';
  const artistAvatar = useMemo(
    () => (primaryArtist ? getArtistAvatar(primaryArtist, allTracks) : undefined),
    [primaryArtist, allTracks]
  );
  const releaseKey = primary?.releaseKey || decodedKey.toLowerCase();
  const isSaved = savedReleaseKeys.includes(releaseKey);
  const isPlayingThisRelease = Boolean(current && albumTracks.some((v) => v.id === current.id));
  const isAlbum = albumTracks.length > 1;

  const onMainPlay = () => {
    if (!albumTracks.length) return;
    if (isPlayingThisRelease) toggle();
    else play(albumTracks[0], albumTracks);
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={[primary?.color || '#2b2d34', '#111218', theme.bg]}
          locations={[0, 0.6, 1]}
          style={[styles.hero, { paddingTop: Math.max(insets.top + 8, 16) }]}
        >
          <View style={styles.navBar}>
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)' as never))} style={styles.backBtn} hitSlop={10}>
              <AppIcon name="back" size={20} color="#ffffff" />
            </Pressable>
            <View style={styles.badgePill}>
              <Text style={styles.badgeText}>
                {isAlbum ? 'АЛЬБОМ' : 'СИНГЛ'}
                {primary?.year ? ` · ${primary.year}` : ''}
              </Text>
            </View>
          </View>

          <View style={[styles.coverWrap, { backgroundColor: primary?.color || '#25272d' }]}>
            {primary?.cover ? (
              <Image source={primary.cover} style={styles.coverImg} />
            ) : (
              <AppIcon name="music" size={52} color={theme.silver} />
            )}
          </View>

          <Text style={styles.title}>{globalAlbum?.album?.title || primary?.releaseTitle || decodedKey}</Text>

          {Boolean(primaryArtist) && (
            <Pressable
              onPress={() => {
                const aid = globalAlbum?.album?.artistId;
                const suffix = aid ? `?gid=${encodeURIComponent(aid)}` : '';
                router.push(`/artist/${encodeURIComponent(primaryArtist)}${suffix}` as never);
              }}
              style={({ pressed }) => [styles.artistLinkRow, pressed && { opacity: 0.72 }]}
            >
              <View style={styles.artistMiniAvatar}>
                {artistAvatar ? (
                  <Image source={artistAvatar} style={styles.coverImg} />
                ) : (
                  <Text style={styles.artistMiniInitial}>{primaryArtist.slice(0, 1).toUpperCase()}</Text>
                )}
              </View>
              <Text style={styles.artistLinkText}>{primary?.artist}</Text>
              <AppIcon name="chevron-right" size={16} color={theme.muted} />
            </Pressable>
          )}

          <Text style={styles.meta}>
            {isAlbum ? 'Альбом' : 'Сингл'}
            {primary?.year ? ` · ${primary.year}` : ''} · {trackCountLabel(albumTracks.length)}
          </Text>

          <View style={styles.actionRow}>
            <Pressable
              onPress={() => toggleSavedRelease(releaseKey)}
              style={[styles.iconCircle, isSaved && { borderColor: accentColor }]}
            >
              <AppIcon
                name={isSaved ? 'check-circle' : 'plus-circle'}
                size={23}
                color={isSaved ? accentColor : '#ffffff'}
              />
            </Pressable>

            <Pressable
              onPress={() => void toggleOfflineCollection(albumTracks)}
              style={[styles.iconCircle, allOffline && { borderColor: accentColor }]}
              accessibilityLabel={allOffline ? 'Удалить офлайн-копии' : 'Скачать альбом офлайн'}
            >
              <AppIcon
                name={allOffline ? 'download-circle-filled' : 'download-circle'}
                size={21}
                color={allOffline ? accentColor : '#ffffff'}
              />
            </Pressable>

            <View style={{ flex: 1 }} />

            <Pressable
              onPress={cycleShuffle}
              style={[styles.iconCircle, shuffleMode > 0 && { borderColor: accentColor }]}
            >
              <AppIcon
                name={shuffleMode === 2 ? 'shuffle-smart' : 'shuffle'}
                size={20}
                color={shuffleMode > 0 ? accentColor : '#ffffff'}
              />
            </Pressable>

            <Pressable onPress={onMainPlay} style={[styles.playCircle, { backgroundColor: accentColor }]}>
              <AppIcon
                name={isPlayingThisRelease && playing ? 'pause' : 'play'}
                size={22}
                color={accentTextColor(accentColor)}
              />
            </Pressable>
          </View>
        </LinearGradient>

        <View style={styles.listWrap}>
          {loadingGlobal && albumTracks.length === 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 28 }}>
              <ActivityIndicator size="small" color="#ffffff" />
              <Text style={styles.emptyText}>Загружаем треки альбома…</Text>
            </View>
          ) : albumTracks.length === 0 ? (
            <Text style={styles.emptyText}>Треки этого альбома не найдены.</Text>
          ) : (
            albumTracks.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                active={current?.id === track.id}
                playing={playing}
                plays={getTrackPlays(track.id)}
                favorite={favorites.includes(track.id)}
                onPlay={() => play(track, albumTracks)}
                onFavorite={() => toggleFavorite(track.id)}
                onAddPlaylist={() => setPickTrack(track)}
                onAddQueue={() => addToQueue(track)}
              />
            ))
          )}
        </View>
      </ScrollView>

      {current && (
        <Pressable
          onPress={() => setPlayerSheetOpen(true)}
          style={[styles.miniDock, { bottom: Math.max(insets.bottom + 10, 14) }]}
        >
          <LinearGradient
            colors={[current.color || '#2c2018', '#15171d']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.miniCover, { backgroundColor: current.color }]}>
            {current.cover ? <Image source={current.cover} style={styles.coverImg} /> : null}
          </View>
          <View style={styles.miniMeta}>
            <Text numberOfLines={1} style={styles.miniTitle}>
              {current.title}
            </Text>
            <Text numberOfLines={1} style={styles.miniArtist}>
              {current.artist}
            </Text>
          </View>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              toggle();
            }}
            style={styles.miniPlayBtn}
          >
            <AppIcon name={playing ? 'pause' : 'play'} size={20} color="#ffffff" />
          </Pressable>
        </Pressable>
      )}

      <Modal visible={Boolean(pickTrack)} transparent animationType="fade" onRequestClose={() => setPickTrack(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setPickTrack(null)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>Добавить в плейлист</Text>
            <Text style={styles.modalSub} numberOfLines={1}>
              {pickTrack?.title}
            </Text>
            {playlists.length === 0 ? (
              <Text style={styles.modalEmpty}>Создай плейлист через «＋ Создать» на нижней панели.</Text>
            ) : (
              playlists.map((pl) => (
                <Pressable
                  key={pl.id}
                  onPress={() => {
                    if (pickTrack) addToPlaylist(pl.id, pickTrack.id);
                    setPickTrack(null);
                  }}
                  style={styles.modalRow}
                >
                  <Text style={styles.modalRowText}>{pl.name}</Text>
                  <Text style={styles.modalRowCount}>{trackCountLabel(pl.trackIds.length)}</Text>
                </Pressable>
              ))
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  scroll: { paddingBottom: 110 },
  hero: { paddingHorizontal: 18, paddingBottom: 18 },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(10,11,15,0.68)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  badgeText: { color: theme.platinum, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.9 },
  coverWrap: {
    width: 224,
    height: 224,
    borderRadius: 14,
    overflow: 'hidden',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    marginBottom: 20,
  },
  coverImg: { width: '100%', height: '100%' },
  title: { color: '#ffffff', fontSize: 27, fontWeight: '900', letterSpacing: -0.5 },
  artistLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  artistMiniAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#25272f',
    alignItems: 'center',
    justifyContent: 'center',
  },
  artistMiniInitial: { color: '#fff', fontSize: 11, fontWeight: '800' },
  artistLinkText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  meta: { color: theme.muted, fontSize: 12.5, marginTop: 6 },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 18,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
  },
  listWrap: { paddingHorizontal: 14, paddingTop: 6 },
  emptyText: { color: theme.muted, textAlign: 'center', paddingVertical: 28, fontSize: 13.5 },
  miniDock: {
    position: 'absolute',
    left: 10,
    right: 10,
    height: 60,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 10,
  },
  miniCover: { width: 42, height: 42, borderRadius: 7, overflow: 'hidden' },
  miniMeta: { flex: 1, minWidth: 0 },
  miniTitle: { color: '#ffffff', fontSize: 13.5, fontWeight: '700' },
  miniArtist: { color: 'rgba(230,232,238,0.75)', fontSize: 12, marginTop: 1 },
  miniPlayBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.74)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#15171d',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 18,
  },
  modalTitle: { color: '#ffffff', fontSize: 18, fontWeight: '800' },
  modalSub: { color: theme.muted, fontSize: 13, marginTop: 3, marginBottom: 12 },
  modalEmpty: { color: theme.muted, fontSize: 13, paddingVertical: 10 },
  modalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.09)',
  },
  modalRowText: { color: '#ffffff', fontSize: 15, fontWeight: '600' },
  modalRowCount: { color: theme.muted, fontSize: 12.5 },
});
