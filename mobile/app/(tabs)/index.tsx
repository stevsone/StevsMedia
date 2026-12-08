import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  ArtistAlbum,
  artistNames,
  BONES_AVATAR,
  FAVORITES_COVER,
  getArtistAvatar,
  getArtistProfile,
  getGroupedAlbums,
  getYearRecapTargetYear,
  isYearRecapSeasonActive,
  QMIIR_AVATAR,
  RELEASE_RADAR_COVER,
  RELEASE_RADAR_ID,
  WEEKLY_COVER,
  WEEKLY_DISCOVERIES_ID,
} from '../../src/data/tracks';
import { useMusic } from '../../src/providers/MusicProvider';
import { accentTextColor, hexToRgba, theme, trackCountLabel } from '../../src/theme';
import { AppIcon, SmLogoMark } from '../../components/Icons';

type HomeFilter = 'all' | 'recap' | 'music' | 'followed';

type VibeStationDef = {
  id: string;
  title: string;
  subtitle: string;
  cover: any;
  glowColor: string;
  artists: string[];
  keywords: string[];
};

const STATION_CHILL_COVER = require('../../assets/stations/chill-vibes.jpg');
const STATION_NIGHT_COVER = require('../../assets/stations/night-drive.jpg');
const STATION_DRIFT_COVER = require('../../assets/stations/drift-phonk.jpg');
const STATION_UNDERGROUND_COVER = require('../../assets/stations/underground.jpg');
const STATION_DARK_COVER = require('../../assets/stations/dark-cloud.jpg');

const RECOMMENDED_STATIONS: VibeStationDef[] = [
  {
    id: 'chill-vibes',
    title: 'Chill Vibes',
    subtitle: 'Спокойный звук на каждый день',
    cover: STATION_CHILL_COVER,
    glowColor: '#d4d8e4',
    artists: ['BONES', 'Xavier Wulf', 'Chris Travis'],
    keywords: ['slowed', 'chill', 'cloud', 'rain', 'dream', 'night', 'smoke'],
  },
  {
    id: 'night-drive',
    title: 'Night Drive',
    subtitle: 'Атмосферные треки для ночных поездок',
    cover: STATION_NIGHT_COVER,
    glowColor: '#a855f7',
    artists: ['QMIIR', 'Chris Travis', 'BONES'],
    keywords: ['drive', 'night', 'drift', 'midnight', 'speed', 'turbo', 'road'],
  },
  {
    id: 'drift-phonk',
    title: 'Drift Phonk',
    subtitle: 'Жёсткий фонк и дрифт-атмосфера',
    cover: STATION_DRIFT_COVER,
    glowColor: '#e11d48',
    artists: ['QMIIR'],
    keywords: ['phonk', 'montagem', 'drift', 'gta', 'brasil', 'favela'],
  },
  {
    id: 'underground',
    title: 'Underground',
    subtitle: 'Редкий звук с андеграунд сцены',
    cover: STATION_UNDERGROUND_COVER,
    glowColor: '#94a3b8',
    artists: ['eliozie', 'Brevin Kim', 'BONES'],
    keywords: ['sesh', 'broken', 'dead', 'error', 'crt', 'basement'],
  },
  {
    id: 'dark-cloud',
    title: 'Dark Cloud',
    subtitle: 'Мрачная атмосфера и глубокий звук',
    cover: STATION_DARK_COVER,
    glowColor: '#64748b',
    artists: ['BONES', 'Xavier Wulf'],
    keywords: ['dark', 'grave', 'shadow', 'skull', 'forest', 'ash', 'storm'],
  },
];

function formatRelativeReleaseDate(year: number, idx: number): string {
  const labels = ['3 дня назад', '1 неделю назад', '2 недели назад', '3 недели назад', '1 месяц назад'];
  if (year >= 2025 && idx < labels.length) return labels[idx];
  return `${year}`;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const horizontalPad = Math.max(14, Math.min(20, Math.round(windowWidth * 0.04)));
  const cardWidth = Math.min(168, Math.max(138, Math.round(windowWidth * 0.39)));
  const artistSize = Math.min(144, Math.max(122, Math.round(windowWidth * 0.35)));

  const {
    play,
    toggle,
    current,
    playing,
    favorites,
    playlists,
    recentTracks,
    followedArtists,
    savedReleaseKeys,
    toggleSavedRelease,
    allTracks,
    allSearchableTracks,
    localProfile,
    accentColor,
    updatesUnread,
    setProfileDrawerOpen,
    setShareSheetTarget,
    isAuthenticated,
    setAuthGateContext,
    weeklyTracks,
    radarTracks,
    recapStoriesEnabled,
    setRecapModalPeriod,
    showToast,
  } = useMusic();

  const [filter, setFilter] = useState<HomeFilter>('all');
  const [stationsExpanded, setStationsExpanded] = useState(false);
  const [previewReleaseKey, setPreviewReleaseKey] = useState<string | null>(null);
  const showRecapPill = recapStoriesEnabled && isYearRecapSeasonActive();
  const targetYear = getYearRecapTargetYear();
  const isMusicGroupActive = filter === 'music' || filter === 'followed';

  const albums = useMemo(() => getGroupedAlbums(allTracks), [allTracks]);
  const allVersionsByRelease = useMemo(() => {
    const map = new Map<string, typeof allSearchableTracks>();
    for (const tr of allSearchableTracks) {
      const list = map.get(tr.releaseKey) || [];
      list.push(tr);
      map.set(tr.releaseKey, list);
    }
    return map;
  }, [allSearchableTracks]);

  const followedAlbums = useMemo(
    () =>
      albums.filter((alb) =>
        alb.artist.split(/,\s*/).some((name) => followedArtists.includes(name.trim()))
      ),
    [albums, followedArtists]
  );

  const latestReleasesFeed = useMemo(() => {
    const source = filter === 'followed' && followedAlbums.length > 0 ? followedAlbums : albums;
    return source.slice(0, 12);
  }, [filter, followedAlbums, albums]);

  const similarAnchorArtist = followedArtists[0] || 'QMIIR';
  const similarAnchorAvatar = getArtistAvatar(similarAnchorArtist, allTracks) || QMIIR_AVATAR;

  const playVibeStation = (station: VibeStationDef) => {
    const scored = allTracks
      .map((t) => {
        const hay = `${t.title} ${t.artist} ${t.album} ${t.style}`.toLowerCase();
        let score = 0;
        for (let i = 0; i < station.artists.length; i += 1) {
          if (t.artist.toLowerCase().includes(station.artists[i].toLowerCase())) {
            score += 40 - i * 8;
          }
        }
        for (const kw of station.keywords) {
          if (hay.includes(kw)) score += 16;
        }
        return { track: t, score };
      })
      .sort((a, b) => b.score - a.score || (b.track.plays || 0) - (a.track.plays || 0));

    const mix = scored.slice(0, 26).map((x) => x.track);
    if (!mix.length) return;
    play(mix[0], mix);
    showToast(`Станция «${station.title}»`);
  };

  const toggleReleasePreview = (alb: ArtistAlbum) => {
    const releaseTracks = allVersionsByRelease.get(alb.releaseKey) || alb.tracks;
    if (!releaseTracks.length) return;
    const isPlayingThis = Boolean(
      current && playing && releaseTracks.some((t) => t.id === current.id)
    );
    if (isPlayingThis && previewReleaseKey === alb.releaseKey) {
      toggle();
      setPreviewReleaseKey(null);
      return;
    }
    setPreviewReleaseKey(alb.releaseKey);
    play(releaseTracks[0], releaseTracks, { startAt: Math.min(24, Math.max(0, (releaseTracks[0].durationSec || 60) * 0.25)) });
    showToast(`Фрагмент · ${alb.title}`);
  };

  // Build Spotify-style 2-column compact quick access tiles (6 max)
  const quickTiles = useMemo(() => {
    const tiles: {
      id: string;
      title: string;
      cover?: any;
      isFavorite?: boolean;
      color: string;
      onPress: () => void;
    }[] = [
      {
        id: 'quick-radar',
        title: 'Радар новинок',
        cover: RELEASE_RADAR_COVER,
        color: '#25172c',
        onPress: () => router.push(`/playlist/${RELEASE_RADAR_ID}` as never),
      },
      {
        id: 'quick-weekly',
        title: 'Открытия недели',
        cover: WEEKLY_COVER,
        color: '#20222a',
        onPress: () => router.push(`/playlist/${WEEKLY_DISCOVERIES_ID}` as never),
      },
      {
        id: 'quick-qmiir',
        title: 'QMIIR',
        cover: QMIIR_AVATAR,
        color: '#25172c',
        onPress: () => router.push('/artist/QMIIR' as never),
      },
      {
        id: 'quick-bones',
        title: 'BONES',
        cover: BONES_AVATAR,
        color: '#1b1d24',
        onPress: () => router.push('/artist/BONES' as never),
      },
    ];

    if (favorites.length > 0) {
      tiles.push({
        id: 'quick-favs',
        title: 'Любимые треки',
        isFavorite: true,
        color: '#34244d',
        onPress: () => router.navigate('/(tabs)/library'),
      });
    }

    for (const pl of playlists.slice(0, 2)) {
      const first = allTracks.find((t) => pl.trackIds.includes(t.id));
      tiles.push({
        id: `quick-pl-${pl.id}`,
        title: pl.name,
        cover: first?.cover,
        color: first?.color || '#22242c',
        onPress: () => router.push(`/playlist/${encodeURIComponent(pl.id)}` as never),
      });
    }

    for (const alb of albums) {
      if (tiles.length >= 6) break;
      tiles.push({
        id: `quick-alb-${alb.releaseKey}`,
        title: alb.title,
        cover: alb.cover,
        color: alb.color,
        onPress: () => router.push(`/release/${encodeURIComponent(alb.releaseKey)}` as never),
      });
    }

    return tiles.slice(0, 6);
  }, [favorites.length, playlists, allTracks, albums]);

  const featuredArtists = useMemo(() => artistNames.slice(0, 10), []);

  const similarToBonesCards = useMemo(() => {
    const classics = albums.filter((a) => a.tracks.length >= 2).slice(0, 10);
    return classics.length ? classics : albums.slice(0, 10);
  }, [albums]);

  const renderAlbumCard = (alb: ArtistAlbum) => (
    <Pressable
      key={alb.releaseKey}
      onPress={() => router.push(`/release/${encodeURIComponent(alb.releaseKey)}` as never)}
      style={({ pressed }) => [styles.albumCard, { width: cardWidth }, pressed && styles.pressed]}
    >
      <View style={[styles.albumCover, { width: cardWidth, height: cardWidth, backgroundColor: alb.color }]}>
        {alb.cover ? (
          <Image source={alb.cover} style={styles.coverImg} />
        ) : (
          <AppIcon name="music" size={30} color={theme.silver} />
        )}
      </View>
      <Text style={styles.albumType}>{alb.isAlbum ? 'Альбом' : 'Сингл'}</Text>
      <Text numberOfLines={1} style={styles.albumTitle}>
        {alb.title}
      </Text>
      <Text numberOfLines={1} style={styles.albumArtist}>
        {alb.artist}
      </Text>
    </Pressable>
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: Math.max(insets.top + 8, 16), paddingHorizontal: horizontalPad },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Bar: Left Avatar (opens Spotify-style Slide-Out Profile Drawer) + Filter Pills */}
      <View style={styles.topbar}>
        <Pressable
          onPress={() => setProfileDrawerOpen(true)}
          style={({ pressed }) => [styles.avatarBtn, pressed && styles.pressed]}
          accessibilityLabel="Открыть меню профиля"
        >
          <Image
            source={localProfile?.avatar ? { uri: localProfile.avatar } : WEEKLY_COVER}
            style={styles.avatarImg}
          />
          {updatesUnread && <View style={[styles.avatarUnreadDot, { backgroundColor: accentColor }]} />}
        </Pressable>

        <ScrollView horizontal style={{ flex: 1 }} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
          <Pressable
            onPress={() => setFilter('all')}
            style={[
              styles.filterPill,
              filter === 'all' && { backgroundColor: accentColor, borderColor: accentColor },
            ]}
          >
            <Text
              style={[
                styles.filterPillText,
                filter === 'all' && { color: accentTextColor(accentColor), fontWeight: '800' },
              ]}
            >
              Все
            </Text>
          </Pressable>

          {showRecapPill && (
            <Pressable
              onPress={() => setFilter('recap')}
              style={({ pressed }) => [styles.recapPillOuter, pressed && styles.pressed]}
            >
              <LinearGradient
                colors={['#34d399', '#38bdf8', '#a855f7', '#fb7185']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.recapPillGrad}
              >
                <View style={[styles.recapPillInner, filter === 'recap' && { backgroundColor: 'transparent' }]}>
                  <Text
                    style={[
                      styles.filterPillText,
                      filter === 'recap'
                        ? { color: '#090b10', fontWeight: '800' }
                        : { color: '#ffffff', fontWeight: '700' },
                    ]}
                  >
                    Итоги года
                  </Text>
                </View>
              </LinearGradient>
            </Pressable>
          )}

          {/* Spotify-style Connected Double Pill: [ Музыка | Уже подписаны ] (Photo 3) */}
          {isMusicGroupActive ? (
            <View style={[styles.splitPillGroup, { backgroundColor: hexToRgba(accentColor, 0.28), borderColor: hexToRgba(accentColor, 0.5) }]}>
              <Pressable
                onPress={() => setFilter('music')}
                style={[
                  styles.splitPillPart,
                  filter === 'music' && { backgroundColor: accentColor },
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    filter === 'music'
                      ? { color: accentTextColor(accentColor), fontWeight: '800' }
                      : { color: '#ffffff', fontWeight: '700' },
                  ]}
                >
                  Музыка
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setFilter('followed')}
                style={[
                  styles.splitPillPart,
                  filter === 'followed' && { backgroundColor: accentColor },
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    filter === 'followed'
                      ? { color: accentTextColor(accentColor), fontWeight: '800' }
                      : { color: '#ffffff', fontWeight: '700' },
                  ]}
                >
                  Уже подписаны
                </Text>
              </Pressable>
            </View>
          ) : (
            <Pressable onPress={() => setFilter('music')} style={styles.filterPill}>
              <Text style={styles.filterPillText}>Музыка</Text>
            </Pressable>
          )}
        </ScrollView>

        {!isAuthenticated ? (
          <Pressable
            onPress={() => setAuthGateContext({ action: 'play' })}
            style={({ pressed }) => [styles.guestLoginPill, pressed && styles.pressed]}
            accessibilityLabel="Войти в аккаунт"
          >
            <Text style={styles.guestLoginPillText}>Войти</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => router.push('/settings' as never)}
            style={({ pressed }) => [styles.settingsGearBtn, pressed && styles.pressed]}
            accessibilityLabel="Настройки"
          >
            <AppIcon name="settings" size={20} color="#e5e7eb" />
          </Pressable>
        )}
      </View>

      {/* Spotify-style Year Recap Hub (Dec 1 – Jan 1, Image 6) */}
      {filter === 'recap' && (
        <View style={styles.recapHubWrap}>
          <View style={styles.quickGrid}>
            <Pressable
              onPress={() => setRecapModalPeriod('year')}
              style={({ pressed }) => [styles.quickTile, pressed && styles.pressed]}
            >
              <LinearGradient
                colors={['#06b6d4', '#6366f1', '#ec4899']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.quickThumb}
              >
                <Text style={styles.recapTileYear}>{targetYear}</Text>
              </LinearGradient>
              <Text numberOfLines={2} style={styles.quickTitle}>
                Твои итоги года
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/playlist/curated%3Atop-year' as never)}
              style={({ pressed }) => [styles.quickTile, pressed && styles.pressed]}
            >
              <View style={[styles.quickThumb, { backgroundColor: '#1d1f2a' }]}>
                <Image source={recentTracks[0]?.cover || QMIIR_AVATAR} style={styles.coverImg} />
              </View>
              <Text numberOfLines={2} style={styles.quickTitle}>
                Твой топ треков — {targetYear}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push(`/playlist/${RELEASE_RADAR_ID}` as never)}
              style={({ pressed }) => [styles.quickTile, pressed && styles.pressed]}
            >
              <View style={[styles.quickThumb, { backgroundColor: '#25172c' }]}>
                <Image source={RELEASE_RADAR_COVER} style={styles.coverImg} />
              </View>
              <Text numberOfLines={2} style={styles.quickTitle}>
                Радар новинок
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push(`/playlist/${WEEKLY_DISCOVERIES_ID}` as never)}
              style={({ pressed }) => [styles.quickTile, pressed && styles.pressed]}
            >
              <View style={[styles.quickThumb, { backgroundColor: '#20222a' }]}>
                <Image source={WEEKLY_COVER} style={styles.coverImg} />
              </View>
              <Text numberOfLines={2} style={styles.quickTitle}>
                Открытия недели
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => setRecapModalPeriod('year')}
            style={({ pressed }) => [styles.recapHeroCard, pressed && styles.pressed]}
          >
            <LinearGradient
              colors={['#0ea5e9', '#6d28d9', '#e11d48']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              colors={['rgba(7,8,13,0.12)', 'rgba(7,8,13,0.45)', 'rgba(7,8,13,0.88)']}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.recapHeroBadge}>
              <Text style={styles.recapHeroBadgeText}>ИТОГИ ГОДА · 1 ДЕК — 1 ЯНВ</Text>
            </View>
            <View style={{ gap: 8 }}>
              <Text style={styles.recapHeroTitle}>ЭТО ТВОЙ {targetYear}</Text>
              <Text style={styles.recapHeroSub}>
                Вспомни, как звучал твой год — топ треков, любимый артист и минуты музыки.
              </Text>
              <View style={styles.recapHeroCta}>
                <Text style={styles.recapHeroCtaText}>Поехали!</Text>
              </View>
            </View>
          </Pressable>
        </View>
      )}

      {/* Spotify-style 2-Column Compact Quick Access Grid */}
      {filter === 'all' && (
        <View style={styles.quickGrid}>
          {quickTiles.map((tile) => (
            <Pressable
              key={tile.id}
              onPress={tile.onPress}
              style={({ pressed }) => [styles.quickTile, pressed && styles.pressed]}
            >
              {tile.isFavorite ? (
                <View style={[styles.quickThumb, { backgroundColor: '#0e1015' }]}>
                  <Image source={FAVORITES_COVER} style={styles.coverImg} />
                </View>
              ) : (
                <View style={[styles.quickThumb, { backgroundColor: tile.color }]}>
                  {tile.cover ? (
                    <Image source={tile.cover} style={styles.coverImg} />
                  ) : (
                    <AppIcon name="music" size={20} color={theme.silver} />
                  )}
                </View>
              )}
              <Text numberOfLines={2} style={styles.quickTitle}>
                {tile.title}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* StevsMedia «Рекомендуемые станции» (5 Atmospheric Vibe Cards + SM Mark + Play CTA) */}
      {filter === 'all' && (
        <View style={styles.section}>
          <View style={styles.stationsHeaderBlock}>
            <View style={styles.stationsHeaderRow}>
              <View style={styles.stationsHeaderLeft}>
                <AppIcon name="sparkles" size={17} color="#f4f6fa" />
                <Text numberOfLines={1} style={styles.stationsTitle}>Рекомендуемые станции</Text>
              </View>
              <Pressable
                onPress={() => setStationsExpanded((prev) => !prev)}
                style={({ pressed }) => [styles.stationsShowAllBtn, pressed && styles.pressed]}
              >
                <Text style={styles.stationsShowAllText}>
                  {stationsExpanded ? 'Свернуть ↑' : 'Показать все →'}
                </Text>
              </Pressable>
            </View>
            <Text style={styles.stationsHeaderSub}>
              Автоматические подборки на основе твоего вкуса
            </Text>
          </View>

          {stationsExpanded ? (
            <View style={styles.stationsExpandedGrid}>
              {RECOMMENDED_STATIONS.map((station) => {
                const cols = windowWidth >= 768 ? 3 : 2;
                const gridW = Math.floor((windowWidth - horizontalPad * 2 - 12 * (cols - 1)) / cols);
                const gridH = Math.round(gridW * 1.24);
                return (
                  <Pressable
                    key={station.id}
                    onPress={() => playVibeStation(station)}
                    style={({ pressed }) => [
                      styles.vibeStationCard,
                      { width: gridW, height: gridH, borderColor: hexToRgba(station.glowColor, 0.34) },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Image source={station.cover} style={styles.vibeStationBg} resizeMode="cover" />
                    <LinearGradient
                      colors={['rgba(8,10,14,0.16)', 'rgba(8,10,14,0.46)', 'rgba(7,9,13,0.92)']}
                      locations={[0, 0.48, 1]}
                      style={StyleSheet.absoluteFill}
                    />
                    <Text style={styles.vibeStationBrand}>SM</Text>
                    <View style={styles.vibeStationFooter}>
                      <View style={styles.vibeStationTextCol}>
                        <Text numberOfLines={2} style={styles.vibeStationTitle}>
                          {station.title}
                        </Text>
                        <Text numberOfLines={2} style={styles.vibeStationSub}>
                          {station.subtitle}
                        </Text>
                      </View>
                      <View style={styles.vibeStationPlayBtn}>
                        <AppIcon name="play" size={14} color="#090a0e" />
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
              {RECOMMENDED_STATIONS.map((station) => {
                const stWidth = windowWidth >= 768 ? 168 : Math.min(182, Math.max(156, Math.round(windowWidth * 0.43)));
                const stHeight = Math.round(stWidth * 1.26);
                return (
                  <Pressable
                    key={station.id}
                    onPress={() => playVibeStation(station)}
                    style={({ pressed }) => [
                      styles.vibeStationCard,
                      { width: stWidth, height: stHeight, borderColor: hexToRgba(station.glowColor, 0.34) },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Image source={station.cover} style={styles.vibeStationBg} resizeMode="cover" />
                    <LinearGradient
                      colors={['rgba(8,10,14,0.16)', 'rgba(8,10,14,0.46)', 'rgba(7,9,13,0.92)']}
                      locations={[0, 0.48, 1]}
                      style={StyleSheet.absoluteFill}
                    />
                    <Text style={styles.vibeStationBrand}>SM</Text>
                    <View style={styles.vibeStationFooter}>
                      <View style={styles.vibeStationTextCol}>
                        <Text numberOfLines={2} style={styles.vibeStationTitle}>
                          {station.title}
                        </Text>
                        <Text numberOfLines={2} style={styles.vibeStationSub}>
                          {station.subtitle}
                        </Text>
                      </View>
                      <View style={styles.vibeStationPlayBtn}>
                        <AppIcon name="play" size={14} color="#090a0e" />
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>
      )}

      {/* «Похоже на: ...» (Photo 1) */}
      {filter === 'all' && (
        <View style={styles.section}>
          <Pressable
            onPress={() => router.push(`/artist/${encodeURIComponent(similarAnchorArtist)}` as never)}
            style={({ pressed }) => [styles.similarHeader, pressed && styles.pressed]}
          >
            <Image source={similarAnchorAvatar} style={styles.similarAvatar} />
            <View style={{ flex: 1 }}>
              <Text style={styles.similarKicker}>Похоже на:</Text>
              <Text numberOfLines={1} style={styles.similarTitle}>
                {similarAnchorArtist}
              </Text>
            </View>
          </Pressable>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {similarToBonesCards.slice(0, 10).map(renderAlbumCard)}
          </ScrollView>
        </View>
      )}

      {/* Photo 3: «Последние релизы» rich feed when Музыка / Уже подписаны is active */}
      {(filter === 'music' || filter === 'followed') && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Последние релизы</Text>
          {filter === 'followed' && followedAlbums.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Пока нет подписок</Text>
              <Text style={styles.emptySub}>
                Подпишись на QMIIR или BONES — и их свежие релизы появятся здесь первыми.
              </Text>
              <Pressable
                onPress={() => router.push('/artist/QMIIR' as never)}
                style={[styles.emptyCta, { backgroundColor: accentColor }]}
              >
                <Text style={[styles.emptyCtaText, { color: accentTextColor(accentColor) }]}>Открыть QMIIR</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.releaseFeedList}>
              {latestReleasesFeed.map((alb, idx) => {
                const versionTracks = allVersionsByRelease.get(alb.releaseKey) || alb.tracks;
                const saved = savedReleaseKeys.includes(alb.releaseKey);
                const isExplicit = versionTracks.some((t) => t.explicit);
                const isThisPlaying = Boolean(
                  current && playing && versionTracks.some((t) => t.id === current.id)
                );
                const isPreviewActive = isThisPlaying && previewReleaseKey === alb.releaseKey;
                const previewNames = versionTracks.slice(0, 5).map((t) => t.title).join(' · ');
                const tintColor = alb.color && alb.color.startsWith('#') ? alb.color : '#2a2218';

                return (
                  <Pressable
                    key={`feed-${alb.releaseKey}`}
                    onPress={() => router.push(`/release/${encodeURIComponent(alb.releaseKey)}` as never)}
                    style={({ pressed }) => [styles.releaseFeedCard, pressed && { opacity: 0.92 }]}
                  >
                    <LinearGradient
                      colors={[hexToRgba(tintColor, 0.72), '#171920']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <View style={styles.releaseFeedTop}>
                      <View style={[styles.releaseFeedCover, { backgroundColor: tintColor }]}>
                        {alb.cover ? (
                          <Image source={alb.cover} style={styles.coverImg} />
                        ) : (
                          <AppIcon name="music" size={28} color={theme.silver} />
                        )}
                      </View>
                      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                        <View style={styles.releaseArtistRow}>
                          {isExplicit && (
                            <View style={styles.explicitBadge}>
                              <Text style={styles.explicitBadgeText}>E</Text>
                            </View>
                          )}
                          <Text numberOfLines={1} style={styles.releaseFeedArtist}>
                            {alb.artist}
                          </Text>
                        </View>
                        <Text numberOfLines={1} style={styles.releaseFeedMeta}>
                          {alb.title} · {formatRelativeReleaseDate(alb.year, idx)}
                        </Text>
                      </View>
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          setShareSheetTarget({
                            kind: 'playlist',
                            id: alb.releaseKey,
                            title: alb.title,
                            author: alb.artist,
                            cover: alb.cover,
                            tracks: versionTracks.slice(0, 4),
                            url: `https://stevsone.github.io/StevsMedia/mobile/`,
                          });
                        }}
                        hitSlop={10}
                        style={styles.releaseMoreBtn}
                        accessibilityLabel={`Действия с релизом ${alb.title}`}
                      >
                        <AppIcon name="more" size={20} color="#d4d7df" />
                      </Pressable>
                    </View>

                    <Text numberOfLines={2} style={styles.releaseFeedTracklist}>
                      {trackCountLabel(versionTracks.length)} · {previewNames}
                    </Text>

                    <View style={styles.releaseFeedActions}>
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          toggleReleasePreview(alb);
                        }}
                        style={[
                          styles.releasePreviewPill,
                          isPreviewActive && { borderColor: accentColor, backgroundColor: hexToRgba(accentColor, 0.2) },
                        ]}
                      >
                        <AppIcon
                          name={isPreviewActive ? 'waveform' : 'volume-mute'}
                          size={16}
                          color={isPreviewActive ? accentColor : '#ffffff'}
                        />
                        <Text style={styles.releasePreviewText}>
                          {isPreviewActive ? 'Слушаешь фрагмент' : 'Фрагмент мини-альбома'}
                        </Text>
                      </Pressable>

                      <View style={styles.releaseRightBtns}>
                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation();
                            toggleSavedRelease(alb.releaseKey);
                          }}
                          hitSlop={8}
                          style={styles.releaseActionCircle}
                          accessibilityLabel="Сохранить релиз"
                        >
                          <AppIcon
                            name={saved ? 'check-circle' : 'plus-circle'}
                            size={28}
                            color={saved ? accentColor : '#e5e7eb'}
                          />
                        </Pressable>

                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation();
                            if (!versionTracks.length) return;
                            setPreviewReleaseKey(null);
                            if (isThisPlaying) toggle();
                            else play(versionTracks[0], versionTracks);
                          }}
                          hitSlop={6}
                          style={styles.releasePlayCircle}
                          accessibilityLabel={isThisPlaying ? 'Пауза' : 'Включить релиз'}
                        >
                          <AppIcon name={isThisPlaying ? 'pause' : 'play'} size={18} color="#090a0e" />
                        </Pressable>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      )}

      {/* Signature StevsMedia Obsidian Glass Banner (Porsche GT3RS + Chrome SM Mark) */}
      {filter === 'all' && (
        <Pressable
          onPress={() => router.push(`/playlist/${WEEKLY_DISCOVERIES_ID}` as never)}
          style={({ pressed }) => [styles.heroCard, pressed && styles.pressed]}
        >
          <Image source={WEEKLY_COVER} style={styles.heroBgImg} />
          <LinearGradient
            colors={['rgba(8,9,12,0.22)', 'rgba(8,9,12,0.72)', 'rgba(8,9,12,0.95)']}
            start={{ x: 0.7, y: 0 }}
            end={{ x: 0.2, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.heroTopRow}>
            <View style={styles.heroBrandChip}>
              <SmLogoMark height={15} />
              <Text style={styles.heroBrandText}>STEVSMEDIA</Text>
            </View>
            <View style={[styles.heroTagPill, { borderColor: hexToRgba(accentColor, 0.55) }]}>
              <Text style={styles.heroTagText}>30 ТРЕКОВ</Text>
            </View>
          </View>

          <View style={styles.heroBottomRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroKicker}>ОТКРЫТИЯ НЕДЕЛИ</Text>
              <Text style={styles.heroHeading}>Твой ночной драйв.</Text>
              <Text style={styles.heroSub}>BONES, Xavier Wulf, TeamSESH и редкие альбомы</Text>
            </View>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                if (!weeklyTracks.length) return;
                const isWeeklyActive = Boolean(current && weeklyTracks.some((t) => t.id === current.id));
                if (isWeeklyActive) toggle();
                else play(weeklyTracks[0], weeklyTracks);
              }}
              style={[styles.heroPlayCircle, { backgroundColor: accentColor }]}
              accessibilityLabel={
                Boolean(current && playing && weeklyTracks.some((t) => t.id === current.id))
                  ? 'Пауза Открытия недели'
                  : 'Включить Открытия недели'
              }
            >
              <AppIcon
                name={Boolean(current && playing && weeklyTracks.some((t) => t.id === current.id)) ? 'pause' : 'play'}
                size={21}
                color={accentTextColor(accentColor)}
              />
            </Pressable>
          </View>
        </Pressable>
      )}

      {/* «Только для тебя» — Любимые треки (только если добавлены) + Открытия недели + Радар новинок */}
      {filter === 'all' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Только для тебя</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {favorites.length > 0 && (
              <Pressable
                onPress={() => router.navigate('/(tabs)/library')}
                style={({ pressed }) => [styles.albumCard, { width: cardWidth }, pressed && styles.pressed]}
              >
                <View style={[styles.albumCover, { width: cardWidth, height: cardWidth, backgroundColor: '#0e1015' }]}>
                  <Image source={FAVORITES_COVER} style={styles.coverImg} />
                </View>
                <Text style={styles.albumType}>Плейлист</Text>
                <Text numberOfLines={1} style={styles.albumTitle}>
                  Любимые треки
                </Text>
                <Text numberOfLines={1} style={styles.albumArtist}>
                  {favorites.length} сохранённых
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => router.push(`/playlist/${WEEKLY_DISCOVERIES_ID}` as never)}
              style={({ pressed }) => [styles.albumCard, { width: cardWidth }, pressed && styles.pressed]}
            >
              <View style={[styles.albumCover, { width: cardWidth, height: cardWidth, backgroundColor: '#191b22' }]}>
                <Image source={WEEKLY_COVER} style={styles.coverImg} />
              </View>
              <Text style={styles.albumType}>Плейлист</Text>
              <Text numberOfLines={1} style={styles.albumTitle}>
                Открытия недели
              </Text>
              <Text numberOfLines={1} style={styles.albumArtist}>
                StevsMedia · {weeklyTracks.length || 30} треков
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push(`/playlist/${RELEASE_RADAR_ID}` as never)}
              style={({ pressed }) => [styles.albumCard, { width: cardWidth }, pressed && styles.pressed]}
            >
              <View style={[styles.albumCover, { width: cardWidth, height: cardWidth, backgroundColor: '#22152a' }]}>
                <Image source={RELEASE_RADAR_COVER} style={styles.coverImg} />
              </View>
              <Text style={styles.albumType}>Плейлист · каждую среду</Text>
              <Text numberOfLines={1} style={styles.albumTitle}>
                Радар новинок
              </Text>
              <Text numberOfLines={1} style={styles.albumArtist}>
                StevsMedia · {radarTracks.length || 20} треков
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      )}

      {/* «Исполнители» — Circular Artist Cards (BONES + future artists) */}
      {filter === 'all' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Исполнители</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {featuredArtists.map((name) => {
              const avatar = getArtistAvatar(name, allTracks);
              const verified = Boolean(getArtistProfile(name)?.verified);
              return (
                <Pressable
                  key={name}
                  onPress={() => router.push(`/artist/${encodeURIComponent(name)}` as never)}
                  style={({ pressed }) => [styles.artistCard, { width: artistSize }, pressed && styles.pressed]}
                >
                  <View
                    style={[
                      styles.artistCircle,
                      { width: artistSize, height: artistSize, borderRadius: artistSize / 2 },
                    ]}
                  >
                    {avatar ? (
                      <Image source={avatar} style={styles.coverImg} />
                    ) : (
                      <Text style={styles.artistInitial}>{name.slice(0, 1).toUpperCase()}</Text>
                    )}
                  </View>
                  <View style={styles.artistNameRow}>
                    <Text numberOfLines={1} style={styles.artistName}>
                      {name}
                    </Text>
                    {verified && <AppIcon name="verified" size={14} color={theme.verifiedGreen} />}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* «Новые релизы» */}
      {filter === 'all' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Новые релизы</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {albums.slice(0, 14).map(renderAlbumCard)}
          </ScrollView>
        </View>
      )}

      {/* «Популярные альбомы и синглы» */}
      {filter === 'all' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Популярные альбомы и синглы</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {similarToBonesCards.map(renderAlbumCard)}
          </ScrollView>
        </View>
      )}

      {/* Recent Tracks Rail */}
      {filter === 'all' && recentTracks.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Недавно прослушано</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {recentTracks.slice(0, 10).map((tr) => (
              <Pressable
                key={`rec-${tr.id}`}
                onPress={() => (current?.id === tr.id ? toggle() : play(tr, recentTracks))}
                style={({ pressed }) => [styles.albumCard, { width: cardWidth - 16 }, pressed && styles.pressed]}
              >
                <View
                  style={[
                    styles.albumCover,
                    { width: cardWidth - 16, height: cardWidth - 16, backgroundColor: tr.color },
                  ]}
                >
                  {tr.cover ? (
                    <Image source={tr.cover} style={styles.coverImg} />
                  ) : (
                    <AppIcon name="music" size={26} color={theme.silver} />
                  )}
                </View>
                <Text numberOfLines={1} style={[styles.albumTitle, { marginTop: 8 }]}>
                  {tr.title}
                </Text>
                <Text numberOfLines={1} style={styles.albumArtist}>
                  {tr.artist}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.bg,
  },
  content: {
    paddingBottom: 56,
  },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'visible',
    position: 'relative',
  },
  avatarImg: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  avatarUnreadDot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: theme.bg,
  },
  pillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterPill: {
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillText: {
    color: theme.white,
    fontSize: 12.5,
    fontWeight: '600',
  },
  guestLoginPill: {
    height: 32,
    paddingHorizontal: 13,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsGearBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestLoginPillText: {
    color: '#090a0e',
    fontSize: 12.5,
    fontWeight: '800',
  },

  /* 2-Column Compact Quick Grid */
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 18,
  },
  quickTile: {
    width: '48.7%',
    height: 56,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    paddingRight: 10,
    gap: 10,
  },
  quickThumb: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  quickTitle: {
    flex: 1,
    color: theme.white,
    fontSize: 12.5,
    fontWeight: '700',
    lineHeight: 16,
  },

  /* Obsidian Glass Porsche Hero Banner */
  heroCard: {
    height: 164,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.13)',
    padding: 15,
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  heroBgImg: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroBrandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(8, 9, 12, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  heroBrandText: {
    color: theme.white,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  heroTagPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(8, 9, 12, 0.65)',
    borderWidth: 1,
  },
  heroTagText: {
    color: theme.platinum,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  heroBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  heroKicker: {
    color: theme.silver,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  heroHeading: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginTop: 2,
  },
  heroSub: {
    color: 'rgba(226, 229, 238, 0.78)',
    fontSize: 12,
    marginTop: 2,
  },
  heroPlayCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
  },

  /* Sections & Rails */
  section: {
    marginBottom: 26,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.45,
    marginBottom: 14,
  },
  rail: {
    gap: 14,
    paddingRight: 8,
  },
  albumCard: {
    gap: 3,
  },
  albumCover: {
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 5,
  },
  albumType: {
    color: theme.muted,
    fontSize: 11.5,
    fontWeight: '500',
  },
  albumTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  albumArtist: {
    color: theme.muted,
    fontSize: 12.5,
  },

  /* Large Circular Favorite Artists (Screenshot 1) */
  artistCard: {
    alignItems: 'center',
  },
  artistCircle: {
    overflow: 'hidden',
    backgroundColor: '#191b22',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    marginBottom: 9,
  },
  artistInitial: {
    color: theme.white,
    fontSize: 34,
    fontWeight: '800',
  },
  artistNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    maxWidth: '100%',
  },
  artistName: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
    textAlign: 'center',
    flexShrink: 1,
  },

  /* «Похоже на: BONES» Header (Screenshot 1) */
  similarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  similarAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  similarKicker: {
    color: theme.muted,
    fontSize: 12,
    fontWeight: '500',
  },
  similarTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },

  coverImg: {
    width: '100%',
    height: '100%',
  },
  emptyCard: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    alignItems: 'flex-start',
    gap: 8,
  },
  emptyTitle: {
    color: theme.white,
    fontSize: 16,
    fontWeight: '800',
  },
  emptySub: {
    color: theme.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  emptyCta: {
    marginTop: 6,
    paddingHorizontal: 18,
    height: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCtaText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  recapPillOuter: {
    borderRadius: 999,
    overflow: 'hidden',
  },
  recapPillGrad: {
    padding: 1.5,
    borderRadius: 999,
  },
  recapPillInner: {
    height: 29,
    paddingHorizontal: 11,
    borderRadius: 999,
    backgroundColor: '#12141c',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recapHubWrap: {
    gap: 16,
    marginTop: 4,
    marginBottom: 24,
  },
  recapTileYear: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  recapHeroCard: {
    minHeight: 280,
    borderRadius: 22,
    overflow: 'hidden',
    padding: 22,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  recapHeroBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  recapHeroBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  recapHeroTitle: {
    color: '#ffffff',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -1,
    lineHeight: 36,
  },
  recapHeroSub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 14,
    lineHeight: 20,
  },
  recapHeroCta: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 22,
    height: 42,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recapHeroCtaText: {
    color: '#090b10',
    fontSize: 14.5,
    fontWeight: '800',
  },

  /* Connected Split Filter Pill (Photo 3: Музыка | Уже подписаны) */
  splitPillGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    height: 34,
  },
  splitPillPart: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* StevsMedia Atmospheric Vibe Stations (matching Signature Photo 1) */
  stationsHeaderBlock: {
    marginBottom: 14,
  },
  stationsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stationsHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
    minWidth: 0,
  },
  stationsTitle: {
    color: theme.white,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.35,
    flexShrink: 1,
  },
  stationsHeaderSub: {
    color: theme.muted,
    fontSize: 11.5,
    marginTop: 3,
    paddingLeft: 24,
  },
  stationsShowAllBtn: {
    paddingVertical: 5,
    paddingHorizontal: 0,
  },
  stationsShowAllText: {
    color: 'rgba(235, 238, 248, 0.85)',
    fontSize: 11.5,
    fontWeight: '700',
  },
  stationsExpandedGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  vibeStationCard: {
    borderRadius: 16,
    overflow: 'hidden',
    justifyContent: 'space-between',
    padding: 13,
    backgroundColor: '#121319',
    borderWidth: 1,
  },
  vibeStationBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  vibeStationBrand: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -0.6,
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  vibeStationFooter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  vibeStationTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  vibeStationTitle: {
    color: '#ffffff',
    fontSize: 20,
    lineHeight: 22,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -0.5,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  vibeStationSub: {
    color: 'rgba(229, 233, 244, 0.8)',
    fontSize: 11.5,
    lineHeight: 14.5,
    fontWeight: '500',
  },
  vibeStationPlayBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },

  /* Photo 3: Latest Releases Rich Feed Cards */
  releaseFeedList: {
    gap: 14,
  },
  releaseFeedCard: {
    borderRadius: 16,
    overflow: 'hidden',
    padding: 15,
    gap: 13,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  releaseFeedTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 13,
  },
  releaseFeedCover: {
    width: 82,
    height: 82,
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  releaseArtistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  explicitBadge: {
    width: 17,
    height: 17,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  explicitBadgeText: {
    color: '#0b0c10',
    fontSize: 10,
    fontWeight: '900',
  },
  releaseFeedArtist: {
    color: '#ffffff',
    fontSize: 16.5,
    fontWeight: '800',
    flexShrink: 1,
  },
  releaseFeedMeta: {
    color: 'rgba(235,238,245,0.72)',
    fontSize: 13.5,
    fontWeight: '500',
  },
  releaseMoreBtn: {
    padding: 4,
  },
  releaseFeedTracklist: {
    color: 'rgba(240,242,248,0.82)',
    fontSize: 13.5,
    lineHeight: 19,
  },
  releaseFeedActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  releasePreviewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  releasePreviewText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
  releaseRightBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  releaseActionCircle: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  releasePlayCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
  },
  pressed: {
    opacity: 0.74,
  },
});
