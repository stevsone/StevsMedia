import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  artistNames,
  BrowseGenre,
  browseGenres,
  getArtistAvatar,
  getArtistProfile,
  getGroupedAlbums,
  WEEKLY_COVER,
} from '../../src/data/tracks';
import { TrackRow } from '../../components/TrackRow';
import { AppIcon } from '../../components/Icons';
import { useMusic } from '../../src/providers/MusicProvider';
import { accentTextColor, theme, trackCountLabel } from '../../src/theme';

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [activeGenre, setActiveGenre] = useState<BrowseGenre | null>(null);
  const {
    current,
    playing,
    play,
    favorites,
    toggleFavorite,
    addToQueue,
    allTracks,
    allSearchableTracks,
    accentColor,
    searchHistory,
    addSearchHistory,
    removeSearchHistory,
    clearSearchHistory,
    setProfileDrawerOpen,
  } = useMusic();

  const trimmed = query.trim().toLowerCase();
  const albums = useMemo(() => getGroupedAlbums(allTracks), [allTracks]);

  const { matchedArtists, matchedAlbums, matchedTracks } = useMemo(() => {
    if (!trimmed) return { matchedArtists: [], matchedAlbums: [], matchedTracks: [] };
    const aliases: Record<string, string> = {
      бонес: 'bones',
      боунс: 'bones',
      замедленный: 'slowed',
      ускоренный: 'sped up',
    };
    const needle = aliases[trimmed] || trimmed;
    const mArtists = artistNames.filter((n) => n.toLowerCase().includes(needle)).slice(0, 4);
    const mAlbums = albums
      .filter((a) => `${a.title} ${a.artist} ${a.year}`.toLowerCase().includes(needle))
      .slice(0, 4);
    const mTracks = allSearchableTracks
      .filter((tr) => `${tr.title} ${tr.artist} ${tr.album} ${tr.style}`.toLowerCase().includes(needle))
      .slice(0, 24);
    return { matchedArtists: mArtists, matchedAlbums: mAlbums, matchedTracks: mTracks };
  }, [allSearchableTracks, albums, trimmed]);

  const genreTracks = useMemo(() => {
    if (!activeGenre) return [];
    return allTracks.filter(activeGenre.filter);
  }, [activeGenre, allTracks]);

  const openArtist = (name: string) => {
    addSearchHistory({ key: `artist:${name}`, type: 'artist', id: name, title: name, subtitle: 'Исполнитель' });
    router.push(`/artist/${encodeURIComponent(name)}` as never);
  };

  const openAlbum = (releaseKey: string, title: string, artist: string, year: number) => {
    addSearchHistory({
      key: `album:${releaseKey}`,
      type: 'album',
      id: releaseKey,
      title,
      subtitle: `${year} · Альбом · ${artist}`,
    });
    router.push(`/release/${encodeURIComponent(releaseKey)}` as never);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top + 8, 16) }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Top Bar: Avatar + Поиск */}
      <View style={styles.topbar}>
        <Pressable onPress={() => setProfileDrawerOpen(true)} style={styles.avatarBtn}>
          <Image source={WEEKLY_COVER} style={styles.avatarImg} />
        </Pressable>
        <Text style={styles.pageTitle}>Поиск</Text>
      </View>

      {/* Spotify-Style Translucent Obsidian Search Bar */}
      <View style={styles.searchBox}>
        <AppIcon name="search" size={20} color={theme.silver} />
        <TextInput
          value={query}
          onChangeText={(text) => {
            setQuery(text);
            if (text.trim()) setActiveGenre(null);
          }}
          placeholder="Что хочешь включить?"
          placeholderTextColor={theme.muted}
          style={styles.input}
          returnKeyType="search"
        />
        {Boolean(query) && (
          <Pressable onPress={() => setQuery('')} hitSlop={10} style={styles.clearBtn}>
            <AppIcon name="close" size={16} color={theme.white} />
          </Pressable>
        )}
      </View>

      {/* Live Search Results */}
      {Boolean(trimmed) ? (
        <View>
          {matchedArtists.length > 0 && (
            <View style={styles.resultSection}>
              <Text style={styles.sectionKicker}>ИСПОЛНИТЕЛИ</Text>
              {matchedArtists.map((name) => {
                const avatar = getArtistAvatar(name, allTracks);
                const verified = Boolean(getArtistProfile(name)?.verified);
                return (
                  <Pressable
                    key={name}
                    onPress={() => openArtist(name)}
                    style={({ pressed }) => [styles.entityRow, pressed && styles.pressed]}
                  >
                    <View style={styles.circleThumb}>
                      {avatar ? (
                        <Image source={avatar} style={styles.coverImg} />
                      ) : (
                        <Text style={styles.fallbackInitial}>{name.slice(0, 1).toUpperCase()}</Text>
                      )}
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text numberOfLines={1} style={styles.entityTitle}>
                          {name}
                        </Text>
                        {verified && <AppIcon name="verified" size={15} color={theme.verifiedGreen} />}
                      </View>
                      <Text style={styles.entitySub}>Исполнитель</Text>
                    </View>
                    <AppIcon name="chevron-right" size={18} color={theme.dim} />
                  </Pressable>
                );
              })}
            </View>
          )}

          {matchedAlbums.length > 0 && (
            <View style={styles.resultSection}>
              <Text style={styles.sectionKicker}>АЛЬБОМЫ</Text>
              {matchedAlbums.map((alb) => (
                <Pressable
                  key={alb.releaseKey}
                  onPress={() => openAlbum(alb.releaseKey, alb.title, alb.artist, alb.year)}
                  style={({ pressed }) => [styles.entityRow, pressed && styles.pressed]}
                >
                  <View style={[styles.squareThumb, { backgroundColor: alb.color }]}>
                    {alb.cover ? <Image source={alb.cover} style={styles.coverImg} /> : null}
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={styles.entityTitle}>
                      {alb.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.entitySub}>
                      {alb.year} · {alb.isAlbum ? 'Альбом' : 'Сингл'} · {alb.artist}
                    </Text>
                  </View>
                  <AppIcon name="chevron-right" size={18} color={theme.dim} />
                </Pressable>
              ))}
            </View>
          )}

          {matchedTracks.length > 0 && (
            <View style={styles.resultSection}>
              <Text style={styles.sectionKicker}>ТРЕКИ</Text>
              {matchedTracks.map((track) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  active={current?.id === track.id}
                  playing={playing}
                  onPlay={() => {
                    addSearchHistory({
                      key: `track:${track.id}`,
                      type: 'track',
                      id: track.id,
                      title: track.title,
                      subtitle: `Трек · ${track.artist}`,
                      explicit: track.explicit,
                    });
                    play(track, matchedTracks);
                  }}
                  favorite={favorites.includes(track.id)}
                  onFavorite={() => toggleFavorite(track.id)}
                  onAddQueue={() => addToQueue(track)}
                />
              ))}
            </View>
          )}

          {!matchedArtists.length && !matchedAlbums.length && !matchedTracks.length && (
            <Text style={styles.empty}>По запросу «{query}» ничего не найдено.</Text>
          )}
        </View>
      ) : activeGenre ? (
        /* Selected Genre Tracks */
        <View>
          <Pressable onPress={() => setActiveGenre(null)} style={styles.backBtn}>
            <AppIcon name="back" size={17} color={theme.white} />
            <Text style={styles.backText}>Все подборки</Text>
          </Pressable>
          <View style={styles.catHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionKicker}>{activeGenre.tag}</Text>
              <Text style={styles.catTitle}>{activeGenre.title}</Text>
              <Text style={styles.catSub}>
                {activeGenre.subtitle} · {trackCountLabel(genreTracks.length)}
              </Text>
            </View>
            <Pressable
              onPress={() => genreTracks[0] && play(genreTracks[0], genreTracks)}
              style={[styles.catPlayBtn, { backgroundColor: accentColor }]}
            >
              <AppIcon name="play" size={20} color={accentTextColor(accentColor)} />
            </Pressable>
          </View>
          {genreTracks.map((track, index) => (
            <TrackRow
              key={track.id}
              track={track}
              index={index}
              active={current?.id === track.id}
              playing={playing}
              onPlay={() => play(track, genreTracks)}
              favorite={favorites.includes(track.id)}
              onFavorite={() => toggleFavorite(track.id)}
              onAddQueue={() => addToQueue(track)}
            />
          ))}
        </View>
      ) : (
        /* Empty Query: Persistent Search History + Obsidian Genre Cards */
        <View>
          {searchHistory.length > 0 && (
            <View style={styles.historyBlock}>
              <View style={styles.historyHead}>
                <Text style={styles.sectionHeading}>История поиска</Text>
                <Pressable onPress={clearSearchHistory} style={styles.clearAllPill}>
                  <Text style={styles.clearAllText}>Очистить</Text>
                </Pressable>
              </View>
              {searchHistory.map((item) => {
                const isArtist = item.type === 'artist';
                const verified = isArtist && Boolean(getArtistProfile(item.title)?.verified);
                const cover = isArtist
                  ? getArtistAvatar(item.title, allTracks)
                  : item.type === 'album'
                    ? albums.find((a) => a.releaseKey === item.id)?.cover
                    : allSearchableTracks.find((t) => t.id === item.id)?.cover;
                return (
                  <View key={item.key} style={styles.historyRow}>
                    <Pressable
                      onPress={() => {
                        if (item.type === 'artist') router.push(`/artist/${encodeURIComponent(item.id)}` as never);
                        else if (item.type === 'album') router.push(`/release/${encodeURIComponent(item.id)}` as never);
                        else if (item.type === 'track') {
                          const hit = allSearchableTracks.find((t) => t.id === item.id);
                          if (hit) play(hit, allTracks);
                        }
                      }}
                      style={({ pressed }) => [styles.historyMain, pressed && styles.pressed]}
                    >
                      <View style={isArtist ? styles.circleThumb : styles.squareThumb}>
                        {cover ? (
                          <Image source={cover} style={styles.coverImg} />
                        ) : (
                          <AppIcon name="music" size={18} color={theme.silver} />
                        )}
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text numberOfLines={1} style={styles.entityTitle}>
                            {item.title}
                          </Text>
                          {verified && <AppIcon name="verified" size={15} color={theme.verifiedGreen} />}
                        </View>
                        <Text numberOfLines={1} style={styles.entitySub}>
                          {item.subtitle}
                        </Text>
                      </View>
                    </Pressable>
                    <Pressable
                      onPress={() => removeSearchHistory(item.key)}
                      hitSlop={10}
                      style={styles.removeHistBtn}
                    >
                      <AppIcon name="close" size={17} color={theme.muted} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}

          <Text style={styles.sectionHeading}>Обзор и подборки</Text>
          <View style={styles.genreGrid}>
            {browseGenres.map((genre) => {
              const count = allTracks.filter(genre.filter).length;
              return (
                <Pressable
                  key={genre.id}
                  onPress={() => setActiveGenre(genre)}
                  style={({ pressed }) => [styles.genreCard, pressed && styles.pressed]}
                >
                  <LinearGradient
                    colors={[genre.accent, '#12141a']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <Text style={styles.genreTag}>{genre.tag}</Text>
                  <Text numberOfLines={2} style={styles.genreTitle}>
                    {genre.title}
                  </Text>
                  <Text style={styles.genreCount}>{trackCountLabel(count)}</Text>
                  <View style={styles.genreCoverTilt}>
                    <Image source={genre.cover} style={styles.coverImg} />
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
  },
  avatarImg: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  pageTitle: {
    color: '#ffffff',
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(28, 30, 38, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.13)',
    borderRadius: 12,
    paddingHorizontal: 13,
    minHeight: 46,
    marginBottom: 18,
  },
  input: {
    flex: 1,
    color: '#ffffff',
    fontSize: 15,
    paddingVertical: 10,
  },
  clearBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyBlock: {
    marginBottom: 22,
  },
  historyHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  clearAllPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  clearAllText: {
    color: theme.silver,
    fontSize: 12,
    fontWeight: '600',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  historyMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  removeHistBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultSection: {
    marginBottom: 18,
  },
  sectionKicker: {
    color: theme.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
    marginBottom: 8,
  },
  sectionHeading: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  entityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  circleThumb: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#1d1f26',
    alignItems: 'center',
    justifyContent: 'center',
  },
  squareThumb: {
    width: 48,
    height: 48,
    borderRadius: 7,
    overflow: 'hidden',
    backgroundColor: '#1d1f26',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackInitial: {
    color: theme.white,
    fontSize: 17,
    fontWeight: '800',
  },
  entityTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    flexShrink: 1,
  },
  entitySub: {
    color: theme.muted,
    fontSize: 12.5,
    marginTop: 2,
  },
  genreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  genreCard: {
    width: '48.4%',
    height: 112,
    borderRadius: 12,
    overflow: 'hidden',
    padding: 13,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'space-between',
  },
  genreTag: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  genreTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
    maxWidth: '72%',
  },
  genreCount: {
    color: theme.silver,
    fontSize: 11,
    fontWeight: '600',
  },
  genreCoverTilt: {
    position: 'absolute',
    right: -10,
    bottom: -8,
    width: 66,
    height: 66,
    borderRadius: 8,
    overflow: 'hidden',
    transform: [{ rotate: '18deg' }],
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  coverImg: {
    width: '100%',
    height: '100%',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.09)',
    marginBottom: 14,
  },
  backText: { color: theme.white, fontSize: 13, fontWeight: '700' },
  catHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  catTitle: { color: theme.white, fontSize: 24, fontWeight: '900', marginTop: 3 },
  catSub: { color: theme.muted, fontSize: 12.5, marginTop: 3 },
  catPlayBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
  },
  empty: { color: theme.muted, textAlign: 'center', paddingVertical: 32, fontSize: 14 },
  pressed: { opacity: 0.72 },
});
