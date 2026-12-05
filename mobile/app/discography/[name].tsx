import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { TrackRow } from '../../components/TrackRow';
import { AppIcon } from '../../components/Icons';
import {
  ArtistAlbum,
  getGroupedAlbums,
} from '../../src/data/tracks';
import { useMusic } from '../../src/providers/MusicProvider';
import { accentTextColor, theme, trackCountLabel } from '../../src/theme';

type DiscogFilter = 'all' | 'albums' | 'singles';
type DiscogSort = 'date' | 'popular' | 'alpha';
type DiscogView = 'list' | 'grid';

export default function ArtistDiscographyScreen() {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { name } = useLocalSearchParams<{ name: string }>();
  const artistName = decodeURIComponent(String(name || 'BONES'));

  const {
    allTracks,
    current,
    playing,
    favorites,
    savedReleaseKeys,
    accentColor,
    play,
    toggle,
    toggleFavorite,
    toggleSavedRelease,
    addToQueue,
    getTrackPlays,
    setPlayerSheetOpen,
    offlineTrackIds,
    toggleOfflineCollection,
  } = useMusic();

  const [filter, setFilter] = useState<DiscogFilter>('all');
  const [sort, setSort] = useState<DiscogSort>('date');
  const [viewMode, setViewMode] = useState<DiscogView>('list');

  const artistTracks = useMemo(() => {
    const low = artistName.trim().toLowerCase();
    return allTracks.filter((t) =>
      t.artist
        .split(/,\s*/)
        .some((part) => part.trim().toLowerCase() === low)
    );
  }, [artistName, allTracks]);

  const allAlbums = useMemo(() => getGroupedAlbums(artistTracks), [artistTracks]);

  const albumsCount = useMemo(
    () => allAlbums.filter((a) => a.tracks.length >= 2).length,
    [allAlbums]
  );
  const singlesCount = useMemo(
    () => allAlbums.filter((a) => a.tracks.length === 1).length,
    [allAlbums]
  );

  const visibleAlbums = useMemo(() => {
    const filtered = allAlbums.filter((alb) => {
      if (filter === 'albums') return alb.tracks.length >= 2;
      if (filter === 'singles') return alb.tracks.length === 1;
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (sort === 'alpha') return a.title.localeCompare(b.title, 'ru');
      if (sort === 'popular') {
        const pa = a.tracks.reduce((s, t) => s + getTrackPlays(t.id), 0);
        const pb = b.tracks.reduce((s, t) => s + getTrackPlays(t.id), 0);
        return pb - pa || b.year - a.year;
      }
      return b.year - a.year || b.tracks.length - a.tracks.length;
    });
  }, [allAlbums, filter, sort, getTrackPlays]);

  const releaseKindLabel = (alb: ArtistAlbum) =>
    alb.tracks.length >= 7 ? 'Альбом' : alb.tracks.length >= 2 ? 'Мини-альбом' : 'Сингл';

  const gridTileWidth = Math.floor((windowWidth - 44) / 2);

  return (
    <View style={styles.screen}>
      {/* Sticky Header Bar (Spotify-style Image 7) */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 16) }]}>
        <View style={styles.headerTopRow}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace(`/artist/${encodeURIComponent(artistName)}` as never))}
            style={styles.backBtn}
            hitSlop={10}
          >
            <AppIcon name="back" size={20} color="#ffffff" />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={styles.headerTitle}>
              {artistName}
            </Text>
            <Text style={styles.headerSub}>
              Дискография · {visibleAlbums.length} из {allAlbums.length}
            </Text>
          </View>
          <View style={styles.viewToggle}>
            <Pressable
              onPress={() => setViewMode('list')}
              style={[styles.viewBtn, viewMode === 'list' && styles.viewBtnActive]}
              accessibilityLabel="Список с треками"
            >
              <AppIcon name="list" size={16} color={viewMode === 'list' ? '#ffffff' : theme.muted} />
            </Pressable>
            <Pressable
              onPress={() => setViewMode('grid')}
              style={[styles.viewBtn, viewMode === 'grid' && styles.viewBtnActive]}
              accessibilityLabel="Сетка обложек"
            >
              <AppIcon name="grid" size={16} color={viewMode === 'grid' ? '#ffffff' : theme.muted} />
            </Pressable>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.controlsRow}>
          {(
            [
              ['all', `Все (${allAlbums.length})`],
              ...(albumsCount ? ([['albums', `Альбомы (${albumsCount})`]] as [DiscogFilter, string][]) : []),
              ...(singlesCount ? ([['singles', `Синглы и EP (${singlesCount})`]] as [DiscogFilter, string][]) : []),
            ] as [DiscogFilter, string][]
          ).map(([id, label]) => {
            const active = filter === id;
            return (
              <Pressable
                key={id}
                onPress={() => setFilter(id)}
                style={[styles.pill, active && { backgroundColor: '#ffffff', borderColor: '#ffffff' }]}
              >
                <Text style={[styles.pillText, active && { color: '#090b10', fontWeight: '800' }]}>{label}</Text>
              </Pressable>
            );
          })}

          <View style={styles.pillSep} />

          {(
            [
              ['date', 'По дате'],
              ['popular', 'Популярные'],
              ['alpha', 'А–Я'],
            ] as [DiscogSort, string][]
          ).map(([id, label]) => {
            const active = sort === id;
            return (
              <Pressable
                key={id}
                onPress={() => setSort(id)}
                style={[styles.pill, active && { backgroundColor: accentColor, borderColor: accentColor }]}
              >
                <Text style={[styles.pillText, active && { color: accentTextColor(accentColor), fontWeight: '800' }]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: current ? 116 : 36 }]}
        showsVerticalScrollIndicator={false}
      >
        {visibleAlbums.length === 0 ? (
          <Text style={styles.empty}>В этой категории релизов пока нет.</Text>
        ) : viewMode === 'grid' ? (
          <View style={styles.gridWrap}>
            {visibleAlbums.map((alb) => (
              <Pressable
                key={alb.releaseKey}
                onPress={() => router.push(`/release/${encodeURIComponent(alb.releaseKey)}` as never)}
                style={({ pressed }) => [styles.gridCard, { width: gridTileWidth }, pressed && { opacity: 0.78 }]}
              >
                <View style={[styles.gridCover, { width: gridTileWidth, height: gridTileWidth, backgroundColor: alb.color }]}>
                  {alb.cover ? <Image source={alb.cover} style={styles.coverImg} /> : <AppIcon name="music" size={32} color={theme.silver} />}
                </View>
                <Text numberOfLines={1} style={styles.gridTitle}>
                  {alb.title}
                </Text>
                <Text numberOfLines={1} style={styles.gridSub}>
                  {alb.year} · {releaseKindLabel(alb)} · {alb.tracks.length} тр.
                </Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.listWrap}>
            {visibleAlbums.map((alb) => {
              const isPlayingRel = Boolean(current && playing && alb.tracks.some((t) => t.id === current.id));
              const isCurrentRel = Boolean(current && alb.tracks.some((t) => t.id === current.id));
              const isSaved = savedReleaseKeys.includes(alb.releaseKey);
              const allOff = alb.tracks.length > 0 && alb.tracks.every((t) => offlineTrackIds.includes(t.id));

              return (
                <View key={alb.releaseKey} style={styles.releaseBlock}>
                  <View style={styles.releaseHead}>
                    <Pressable
                      onPress={() => router.push(`/release/${encodeURIComponent(alb.releaseKey)}` as never)}
                      style={[styles.coverLg, { backgroundColor: alb.color }]}
                    >
                      {alb.cover ? <Image source={alb.cover} style={styles.coverImg} /> : <AppIcon name="music" size={34} color={theme.silver} />}
                    </Pressable>

                    <View style={styles.releaseMeta}>
                      <Pressable onPress={() => router.push(`/release/${encodeURIComponent(alb.releaseKey)}` as never)}>
                        <Text numberOfLines={2} style={styles.releaseTitle}>
                          {alb.title}
                        </Text>
                      </Pressable>
                      <Text style={styles.releaseSub}>
                        {releaseKindLabel(alb)} · {alb.year} · {trackCountLabel(alb.tracks.length)}
                      </Text>

                      <View style={styles.releaseActions}>
                        <Pressable
                          onPress={() => {
                            if (!alb.tracks.length) return;
                            if (isCurrentRel) toggle();
                            else play(alb.tracks[0], alb.tracks);
                          }}
                          style={[
                            styles.playCircle,
                            isPlayingRel && { backgroundColor: accentColor },
                          ]}
                        >
                          <AppIcon
                            name={isPlayingRel ? 'pause' : 'play'}
                            size={17}
                            color={isPlayingRel ? accentTextColor(accentColor) : '#090b10'}
                          />
                        </Pressable>

                        <Pressable
                          onPress={() => toggleSavedRelease(alb.releaseKey)}
                          style={[styles.iconCircle, isSaved && { borderColor: accentColor }]}
                          accessibilityLabel={isSaved ? 'Удалить из медиатеки' : 'Добавить в медиатеку'}
                        >
                          <AppIcon name={isSaved ? 'check' : 'plus'} size={15} color={isSaved ? accentColor : '#ffffff'} />
                        </Pressable>

                        <Pressable
                          onPress={() => void toggleOfflineCollection(alb.tracks)}
                          style={[styles.iconCircle, allOff && { borderColor: accentColor }]}
                          accessibilityLabel="Скачать релиз офлайн"
                        >
                          <AppIcon
                            name={allOff ? 'download-circle-filled' : 'download-circle'}
                            size={17}
                            color={allOff ? accentColor : '#ffffff'}
                          />
                        </Pressable>
                      </View>
                    </View>
                  </View>

                  <View style={styles.tracksList}>
                    {alb.tracks.map((track, idx) => (
                      <TrackRow
                        key={track.id}
                        track={track}
                        index={idx}
                        active={current?.id === track.id}
                        playing={playing}
                        plays={getTrackPlays(track.id)}
                        favorite={favorites.includes(track.id)}
                        onPlay={() => play(track, alb.tracks)}
                        onFavorite={() => toggleFavorite(track.id)}
                        onAddQueue={() => addToQueue(track)}
                      />
                    ))}
                  </View>
                </View>
              );
            })}
          </View>
        )}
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
            hitSlop={10}
            style={styles.miniPlayBtn}
          >
            <AppIcon name={playing ? 'pause' : 'play'} size={19} color="#ffffff" />
          </Pressable>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.bg,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
    backgroundColor: '#0c0d12',
    gap: 12,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  headerSub: {
    color: theme.muted,
    fontSize: 12,
    marginTop: 1,
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 999,
    padding: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  viewBtn: {
    width: 30,
    height: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewBtnActive: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingRight: 8,
  },
  pill: {
    height: 31,
    paddingHorizontal: 13,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    color: '#e5e7eb',
    fontSize: 12.5,
    fontWeight: '600',
  },
  pillSep: {
    width: 1,
    height: 18,
    backgroundColor: 'rgba(255,255,255,0.16)',
    marginHorizontal: 2,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  empty: {
    color: theme.muted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 48,
  },
  listWrap: {
    gap: 22,
  },
  releaseBlock: {
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.035)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 14,
    gap: 12,
  },
  releaseHead: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
  },
  coverLg: {
    width: 96,
    height: 96,
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverImg: {
    width: '100%',
    height: '100%',
  },
  releaseMeta: {
    flex: 1,
    gap: 4,
  },
  releaseTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  releaseSub: {
    color: theme.muted,
    fontSize: 12.5,
  },
  releaseActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  playCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tracksList: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    paddingTop: 6,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridCard: {
    gap: 6,
    marginBottom: 8,
  },
  gridCover: {
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  gridSub: {
    color: theme.muted,
    fontSize: 12,
  },
  miniDock: {
    position: 'absolute',
    left: 12,
    right: 12,
    height: 62,
    borderRadius: 14,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 11,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  miniCover: {
    width: 44,
    height: 44,
    borderRadius: 8,
    overflow: 'hidden',
  },
  miniMeta: {
    flex: 1,
  },
  miniTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  miniArtist: {
    color: theme.muted,
    fontSize: 12,
  },
  miniPlayBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
