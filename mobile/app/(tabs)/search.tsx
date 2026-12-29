import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  artistNames,
  BONES_AVATAR,
  BONES_BANNER,
  BrowseGenre,
  browseGenres,
  CHRIS_TRAVIS_BANNER,
  ELIOZIE_BANNER,
  getArtistAvatar,
  getArtistProfile,
  getGroupedAlbums,
  QMIIR_BANNER,
  RELEASE_RADAR_COVER,
  WEEKLY_COVER,
  XAVIER_WULF_BANNER,
} from '../../src/data/tracks';
import { TrackRow } from '../../components/TrackRow';
import { AppIcon } from '../../components/Icons';
import { useMusic } from '../../src/providers/MusicProvider';
import {
  fetchFreeMusic,
  fetchGlobalCharts,
  GlobalAlbumSummary,
  GlobalArtistSummary,
  searchGlobalMusic,
} from '../../src/services/globalMusic';
import { MusicTrack } from '../../src/data/tracks';
import { accentTextColor, formattedMetric, theme, trackCountLabel } from '../../src/theme';

type DiscoveryCard = {
  id: string;
  tag: string;
  query: string;
  cover: any;
  subtitle: string;
};

const DISCOVERY_VIBE_CARDS: DiscoveryCard[] = [
  {
    id: 'vibe-dark-trap',
    tag: '#dark trap',
    query: 'bones',
    cover: BONES_BANNER,
    subtitle: 'Тёмный андеграунд и TeamSESH',
  },
  {
    id: 'vibe-witch-house',
    tag: '#витч-хаус',
    query: 'slowed',
    cover: WEEKLY_COVER,
    subtitle: 'Мрачная атмосфера и slowed',
  },
  {
    id: 'vibe-phonk',
    tag: '#drift phonk',
    query: 'qmiir',
    cover: QMIIR_BANNER,
    subtitle: 'Montagem, Brazilian Funk и дрифт',
  },
  {
    id: 'vibe-neo-grime',
    tag: '#neo grime',
    query: 'xavier',
    cover: XAVIER_WULF_BANNER,
    subtitle: 'Hollow Squad и тяжёлый бас',
  },
  {
    id: 'vibe-cloud',
    tag: '#cloud rap',
    query: 'chris',
    cover: CHRIS_TRAVIS_BANNER,
    subtitle: 'Waterboyz и классика 2014–2026',
  },
  {
    id: 'vibe-night',
    tag: '#night drive',
    query: 'eliozie',
    cover: ELIOZIE_BANNER,
    subtitle: 'Ночной вайб и редкие фиты',
  },
];

const VIBRANT_CATEGORY_TILES: {
  id: string;
  title: string;
  bg: string;
  cover: any;
  action: 'music' | 'releases' | 'for-you' | 'radar';
}[] = [
  { id: 'cat-music', title: 'Музыка', bg: '#dc148c', cover: QMIIR_BANNER, action: 'music' },
  { id: 'cat-events', title: 'Открытия', bg: '#8400e7', cover: WEEKLY_COVER, action: 'for-you' },
  { id: 'cat-upcoming', title: 'Ожидаемые релизы', bg: '#0d7251', cover: RELEASE_RADAR_COVER, action: 'radar' },
  { id: 'cat-foryou', title: 'Для тебя', bg: '#503750', cover: BONES_AVATAR, action: 'releases' },
];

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
    registerGlobalTracks,
    ecoApiUrl,
    localProfile,
    accentColor,
    searchHistory,
    addSearchHistory,
    removeSearchHistory,
    clearSearchHistory,
    setProfileDrawerOpen,
    showToast,
  } = useMusic();

  const trimmed = query.trim().toLowerCase();
  const albums = useMemo(() => getGroupedAlbums(allTracks), [allTracks]);

  const [globalLoading, setGlobalLoading] = useState(false);
  const [searchTier, setSearchTier] = useState<'all' | 'licensed' | 'cc'>('all');
  const [globalArtists, setGlobalArtists] = useState<GlobalArtistSummary[]>([]);
  const [globalAlbums, setGlobalAlbums] = useState<GlobalAlbumSummary[]>([]);
  const [globalTracks, setGlobalTracks] = useState<MusicTrack[]>([]);
  const [ccTracks, setCcTracks] = useState<MusicTrack[]>([]);
  const [chartTracks, setChartTracks] = useState<MusicTrack[]>([]);
  const [freeTracks, setFreeTracks] = useState<MusicTrack[]>([]);

  useEffect(() => {
    let active = true;
    void fetchGlobalCharts(14, ecoApiUrl).then((res) => {
      if (!active || !res?.tracks?.length) return;
      setChartTracks(res.tracks);
      registerGlobalTracks(res.tracks);
    });
    void fetchFreeMusic(14, ecoApiUrl).then((list) => {
      if (!active || !list.length) return;
      setFreeTracks(list);
      registerGlobalTracks(list);
    });
    return () => {
      active = false;
    };
  }, [ecoApiUrl, registerGlobalTracks]);

  useEffect(() => {
    const cleanQ = query.trim();
    if (cleanQ.length < 2) {
      setGlobalLoading(false);
      setGlobalArtists([]);
      setGlobalAlbums([]);
      setGlobalTracks([]);
      setCcTracks([]);
      return;
    }
    let cancelled = false;
    setGlobalLoading(true);
    const timer = setTimeout(() => {
      void searchGlobalMusic(cleanQ, 12, ecoApiUrl, searchTier)
        .then((res) => {
          if (cancelled) return;
          setGlobalArtists(res.artists || []);
          setGlobalAlbums(res.albums || []);
          setGlobalTracks(res.tracks || []);
          setCcTracks(res.ccTracks || []);
          const allDiscovered = [...(res.tracks || []), ...(res.ccTracks || [])];
          if (allDiscovered.length) registerGlobalTracks(allDiscovered);
        })
        .finally(() => {
          if (!cancelled) setGlobalLoading(false);
        });
    }, 280);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, searchTier, ecoApiUrl, registerGlobalTracks]);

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

  const openArtist = (name: string, globalArtistId?: string) => {
    addSearchHistory({ key: `artist:${name}`, type: 'artist', id: name, title: name, subtitle: 'Исполнитель' });
    const suffix = globalArtistId ? `?gid=${encodeURIComponent(globalArtistId)}` : '';
    router.push(`/artist/${encodeURIComponent(name)}${suffix}` as never);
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
      {/* Top Bar: Avatar + Поиск + Camera / StevsMedia Code Scanner (Photo 4) */}
      <View style={styles.topbar}>
        <Pressable onPress={() => setProfileDrawerOpen(true)} style={styles.avatarBtn}>
          <Image
            source={localProfile?.avatar ? { uri: localProfile.avatar } : WEEKLY_COVER}
            style={styles.avatarImg}
          />
        </Pressable>
        <Text style={[styles.pageTitle, { flex: 1 }]}>Поиск</Text>
        <Pressable
          onPress={() => showToast('Сканер кода StevsMedia — отправь ссылку или код в @StevsMedia_bot')}
          hitSlop={10}
          style={({ pressed }) => [styles.cameraBtn, pressed && styles.pressed]}
          accessibilityLabel="Сканировать код StevsMedia"
        >
          <AppIcon name="camera" size={23} color="#ffffff" />
        </Pressable>
      </View>

      {/* Spotify-Style Crisp High-Contrast Search Bar (Photo 4) */}
      <View style={styles.searchBox}>
        <AppIcon name="search" size={21} color="#121318" />
        <TextInput
          value={query}
          onChangeText={(text) => {
            setQuery(text);
            if (text.trim()) setActiveGenre(null);
          }}
          placeholder="Что хочешь послушать?"
          placeholderTextColor="#555863"
          style={styles.input}
          returnKeyType="search"
        />
        {Boolean(query) && (
          <Pressable onPress={() => setQuery('')} hitSlop={10} style={styles.clearBtn}>
            <AppIcon name="close" size={16} color="#121318" />
          </Pressable>
        )}
      </View>

      {/* Live Search Results */}
      {Boolean(trimmed) ? (
        <View>
          {/* Rights / Catalog Tier Filter Pills */}
          <View style={styles.tierRow}>
            {([
              ['all', 'Все'],
              ['licensed', 'С АП · 100M+'],
              ['cc', 'Без АП · CC'],
            ] as const).map(([key, label]) => (
              <Pressable
                key={key}
                onPress={() => setSearchTier(key)}
                style={[styles.tierPill, searchTier === key && styles.tierPillSelected]}
              >
                <Text style={[styles.tierPillText, searchTier === key && styles.tierPillTextSelected]}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>

          {searchTier !== 'cc' && (matchedArtists.length > 0 || globalArtists.length > 0) && (
            <View style={styles.resultSection}>
              <View style={styles.kickerRow}>
                <Text style={styles.sectionKicker}>ИСПОЛНИТЕЛИ</Text>
                {globalArtists.length > 0 && <Text style={styles.globalPill}>100M+ КАТАЛОГ</Text>}
              </View>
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
              {globalArtists
                .filter((ga) => !matchedArtists.some((m) => m.toLowerCase() === ga.name.toLowerCase()))
                .slice(0, 5)
                .map((ga) => (
                  <Pressable
                    key={`ga:${ga.id}`}
                    onPress={() => openArtist(ga.name, ga.id)}
                    style={({ pressed }) => [styles.entityRow, pressed && styles.pressed]}
                  >
                    <View style={styles.circleThumb}>
                      {ga.avatar ? (
                        <Image source={{ uri: ga.avatar }} style={styles.coverImg} />
                      ) : (
                        <Text style={styles.fallbackInitial}>{ga.name.slice(0, 1).toUpperCase()}</Text>
                      )}
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text numberOfLines={1} style={styles.entityTitle}>
                          {ga.name}
                        </Text>
                        <AppIcon name="verified" size={15} color={theme.verifiedGreen} />
                      </View>
                      <Text style={styles.entitySub}>
                        {ga.fans ? `Исполнитель · ${formattedMetric(ga.fans)} фанатов` : 'Исполнитель · Мировой каталог'}
                      </Text>
                    </View>
                    <AppIcon name="chevron-right" size={18} color={theme.dim} />
                  </Pressable>
                ))}
            </View>
          )}

          {(matchedAlbums.length > 0 || globalAlbums.length > 0) && (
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
              {globalAlbums.slice(0, 5).map((gal) => (
                <Pressable
                  key={`gal:${gal.id}`}
                  onPress={() => {
                    if (gal.isItunesOnly && gal.seedTrack) {
                      play(gal.seedTrack, [gal.seedTrack]);
                    } else {
                      openAlbum(`dz-album:${gal.id}`, gal.title, gal.artist, gal.year || 2025);
                    }
                  }}
                  style={({ pressed }) => [styles.entityRow, pressed && styles.pressed]}
                >
                  <View style={[styles.squareThumb, { backgroundColor: '#1f222c' }]}>
                    {gal.cover ? <Image source={{ uri: gal.cover }} style={styles.coverImg} /> : null}
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={styles.entityTitle}>
                      {gal.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.entitySub}>
                      {gal.year ? `${gal.year} · ` : ''}
                      {gal.recordType === 'single' ? 'Сингл' : gal.recordType === 'ep' ? 'EP' : 'Альбом'} · {gal.artist}
                    </Text>
                  </View>
                  <AppIcon name="chevron-right" size={18} color={theme.dim} />
                </Pressable>
              ))}
            </View>
          )}

          {(matchedTracks.length > 0 || globalTracks.length > 0) && (
            <View style={styles.resultSection}>
              <View style={styles.kickerRow}>
                <Text style={styles.sectionKicker}>ТРЕКИ</Text>
                {globalTracks.length > 0 && <Text style={styles.globalPill}>ПОЛНЫЕ ТРЕКИ</Text>}
              </View>
              {[
                ...matchedTracks,
                ...globalTracks.filter(
                  (gt) =>
                    !matchedTracks.some(
                      (mt) =>
                        mt.title.toLowerCase() === gt.title.toLowerCase() &&
                        mt.artist.toLowerCase() === gt.artist.toLowerCase()
                    )
                ),
              ].map((track, _idx, combinedArr) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  active={current?.id === track.id}
                  playing={playing}
                  onPlay={() => {
                    if (track.style === 'Global Catalog') registerGlobalTracks([track]);
                    addSearchHistory({
                      key: `track:${track.id}`,
                      type: 'track',
                      id: track.id,
                      title: track.title,
                      subtitle: `Трек · ${track.artist}`,
                      explicit: track.explicit,
                    });
                    play(track, combinedArr);
                  }}
                  favorite={favorites.includes(track.id)}
                  onFavorite={() => {
                    if (track.style === 'Global Catalog') registerGlobalTracks([track]);
                    toggleFavorite(track.id);
                  }}
                  onAddQueue={() => {
                    if (track.style === 'Global Catalog') registerGlobalTracks([track]);
                    addToQueue(track);
                  }}
                />
              ))}
            </View>
          )}

          {ccTracks.length > 0 && searchTier !== 'licensed' && searchTier !== 'cc' && (
            <View style={styles.resultSection}>
              <View style={styles.kickerRow}>
                <Text style={styles.sectionKicker}>СВОБОДНАЯ МУЗЫКА · БЕЗ АП</Text>
                <Text style={[styles.globalPill, { color: '#34d399' }]}>CC / AUDIUS</Text>
              </View>
              {ccTracks.slice(0, 5).map((track) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  active={current?.id === track.id}
                  playing={playing}
                  onPlay={() => {
                    registerGlobalTracks([track]);
                    play(track, ccTracks);
                  }}
                  favorite={favorites.includes(track.id)}
                  onFavorite={() => {
                    registerGlobalTracks([track]);
                    toggleFavorite(track.id);
                  }}
                  onAddQueue={() => {
                    registerGlobalTracks([track]);
                    addToQueue(track);
                  }}
                />
              ))}
            </View>
          )}

          {globalLoading && (
            <View style={styles.globalLoadingRow}>
              <ActivityIndicator size="small" color="#ffffff" />
              <Text style={styles.globalLoadingText}>Ищем в мировом каталоге…</Text>
            </View>
          )}

          {!globalLoading &&
            !matchedArtists.length &&
            !matchedAlbums.length &&
            !matchedTracks.length &&
            !globalArtists.length &&
            !globalAlbums.length &&
            !globalTracks.length && (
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

          {/* Live Global Charts Rail (100M+ Aggregator) */}
          {chartTracks.length > 0 && (
            <View style={{ marginBottom: 20 }}>
              <View style={styles.kickerRow}>
                <Text style={styles.sectionHeading}>Мировые чарты</Text>
                <Text style={styles.globalPill}>100M+ ТРЕКОВ</Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.vibeRail}
              >
                {chartTracks.slice(0, 12).map((tr, idx) => (
                  <Pressable
                    key={tr.id}
                    onPress={() => play(tr, chartTracks)}
                    style={({ pressed }) => [styles.chartCard, pressed && styles.pressed]}
                  >
                    <View style={styles.chartCoverWrap}>
                      {tr.cover ? <Image source={tr.cover} style={styles.coverImg} /> : null}
                      <View style={styles.chartRankBadge}>
                        <Text style={styles.chartRankText}>#{idx + 1}</Text>
                      </View>
                    </View>
                    <Text numberOfLines={1} style={styles.chartTitle}>
                      {tr.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.chartArtist}>
                      {tr.artist}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Free Royalty-Free / CC Music Rail */}
          {freeTracks.length > 0 && (
            <View style={{ marginBottom: 20 }}>
              <View style={styles.kickerRow}>
                <Text style={styles.sectionHeading}>Свободная музыка · Без АП</Text>
                <Text style={[styles.globalPill, { color: '#34d399' }]}>CC / AUDIUS</Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.vibeRail}
              >
                {freeTracks.slice(0, 10).map((tr) => (
                  <Pressable
                    key={tr.id}
                    onPress={() => play(tr, freeTracks)}
                    style={({ pressed }) => [styles.chartCard, pressed && styles.pressed]}
                  >
                    <View style={styles.chartCoverWrap}>
                      {tr.cover ? <Image source={tr.cover} style={styles.coverImg} /> : null}
                      <View style={styles.chartRankBadge}>
                        <Text style={[styles.chartRankText, { color: '#34d399' }]}>CC</Text>
                      </View>
                    </View>
                    <Text numberOfLines={1} style={styles.chartTitle}>
                      {tr.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.chartArtist}>
                      {tr.artist}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Photo 4: «Открой новое для себя» — vertical visual hashtag cards */}
          <Text style={styles.sectionHeading}>Открой новое для себя</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.vibeRail}
          >
            {DISCOVERY_VIBE_CARDS.map((card) => (
              <Pressable
                key={card.id}
                onPress={() => setQuery(card.query)}
                style={({ pressed }) => [styles.vibeCard, pressed && styles.pressed]}
              >
                <Image source={card.cover} style={styles.vibeBgImg} />
                <LinearGradient
                  colors={['rgba(0,0,0,0.06)', 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.88)']}
                  locations={[0, 0.55, 1]}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.vibeFooter}>
                  <Text numberOfLines={1} style={styles.vibeTag}>
                    {card.tag}
                  </Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>

          {/* Photo 4: Vibrant 2-column category cards (Музыка, Открытия, Ожидаемые релизы, Для тебя) */}
          <View style={[styles.genreGrid, { marginBottom: 16 }]}>
            {VIBRANT_CATEGORY_TILES.map((tile) => (
              <Pressable
                key={tile.id}
                onPress={() => {
                  if (tile.action === 'for-you') router.push('/playlist/weekly-discoveries' as never);
                  else if (tile.action === 'radar') router.push('/playlist/release-radar' as never);
                  else if (tile.action === 'music' && browseGenres[0]) setActiveGenre(browseGenres[0]);
                  else if (browseGenres[1]) setActiveGenre(browseGenres[1]);
                }}
                style={({ pressed }) => [
                  styles.vibrantTile,
                  { backgroundColor: tile.bg },
                  pressed && styles.pressed,
                ]}
              >
                <Text numberOfLines={2} style={styles.vibrantTileTitle}>
                  {tile.title}
                </Text>
                <View style={styles.vibrantTileCover}>
                  <Image source={tile.cover} style={styles.coverImg} />
                </View>
              </Pressable>
            ))}
          </View>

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
  content: { paddingHorizontal: 16, paddingBottom: 56 },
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
  cameraBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingHorizontal: 14,
    minHeight: 46,
    marginBottom: 20,
  },
  input: {
    flex: 1,
    color: '#121318',
    fontSize: 15.5,
    fontWeight: '600',
    paddingVertical: 10,
  },
  clearBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(18,19,24,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vibeRail: {
    gap: 11,
    paddingBottom: 20,
    paddingRight: 8,
  },
  vibeCard: {
    width: 126,
    height: 198,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#181a22',
    justifyContent: 'flex-end',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  vibeBgImg: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  vibeFooter: {
    paddingHorizontal: 10,
    paddingBottom: 11,
  },
  vibeTag: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  vibrantTile: {
    width: '48.4%',
    height: 102,
    borderRadius: 10,
    overflow: 'hidden',
    padding: 13,
  },
  vibrantTileTitle: {
    color: '#ffffff',
    fontSize: 16.5,
    fontWeight: '800',
    maxWidth: '72%',
    lineHeight: 21,
  },
  vibrantTileCover: {
    position: 'absolute',
    right: -12,
    bottom: -10,
    width: 72,
    height: 72,
    borderRadius: 8,
    overflow: 'hidden',
    transform: [{ rotate: '22deg' }],
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 8,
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
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  globalPill: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.09)',
    overflow: 'hidden',
  },
  globalLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 18,
  },
  globalLoadingText: {
    color: theme.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  chartCard: {
    width: 132,
  },
  chartCoverWrap: {
    width: 132,
    height: 132,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#1a1c24',
    marginBottom: 7,
  },
  chartRankBadge: {
    position: 'absolute',
    top: 7,
    left: 7,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(8,10,14,0.78)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  chartRankText: {
    color: '#ffffff',
    fontSize: 10.5,
    fontWeight: '800',
  },
  chartTitle: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  chartArtist: {
    color: theme.muted,
    fontSize: 11.5,
    marginTop: 2,
  },
  tierRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  tierPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  tierPillSelected: {
    backgroundColor: '#ffffff',
    borderColor: '#ffffff',
  },
  tierPillText: {
    color: 'rgba(226,232,240,0.85)',
    fontSize: 12,
    fontWeight: '700',
  },
  tierPillTextSelected: {
    color: '#0b0d12',
  },
});
