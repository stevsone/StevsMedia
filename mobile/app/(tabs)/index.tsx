import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  ArtistAlbum,
  artistNames,
  buildVibeStationTracks,
  getArtistAvatar,
  getArtistProfile,
  getGroupedAlbums,
  getYearRecapTargetYear,
  isYearRecapSeasonActive,
  QMIIR_AVATAR,
  RELEASE_RADAR_COVER,
  RELEASE_RADAR_ID,
  TELEGRAM_PLAYLIST_COVER,
  TELEGRAM_PLAYLIST_ID,
  VIBE_STATIONS,
  VibeStationDef,
  WEEKLY_COVER,
  WEEKLY_DISCOVERIES_ID,
} from '../../src/data/tracks';
import { useMusic } from '../../src/providers/MusicProvider';
import {
  fetchGlobalHomeFeed,
  GlobalAlbumSummary,
  GlobalHomeFeedResult,
} from '../../src/services/globalMusic';
import { accentTextColor, hexToRgba, theme, trackCountLabel } from '../../src/theme';
import { AppIcon } from '../../components/Icons';

type HomeFilter = 'all' | 'recap' | 'music' | 'followed';

const RECOMMENDED_STATIONS: VibeStationDef[] = VIBE_STATIONS;

function formatRelativeReleaseDate(year: number, idx: number): string {
  const labels = ['3 дня назад', '1 неделю назад', '2 недели назад', '3 недели назад', '1 месяц назад'];
  if (year >= 2025 && idx < labels.length) return labels[idx];
  return `${year}`;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const isTablet = windowWidth >= 768;
  const horizontalPad = isTablet ? 28 : Math.max(14, Math.min(20, Math.round(windowWidth * 0.04)));
  const cardWidth = isTablet ? 186 : Math.min(168, Math.max(138, Math.round(windowWidth * 0.39)));
  const artistSize = isTablet ? 154 : Math.min(144, Math.max(122, Math.round(windowWidth * 0.35)));

  const {
    play,
    toggle,
    current,
    playing,
    recentTracks,
    favorites,
    followedArtists,
    searchHistory,
    savedReleaseKeys,
    toggleSavedRelease,
    allTracks,
    allSearchableTracks,
    telegramTracks,
    isOnline,
    offlineTrackIds,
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
    registerGlobalTracks,
    showToast,
  } = useMusic();

  const [filter, setFilter] = useState<HomeFilter>('all');
  const [stationsExpanded, setStationsExpanded] = useState(false);
  const [previewReleaseKey, setPreviewReleaseKey] = useState<string | null>(null);
  const [homeFeed, setHomeFeed] = useState<GlobalHomeFeedResult | null>(null);

  const tasteSeedKey = useMemo(() => {
    const weights = new Map<string, number>();
    const bump = (name: string, w: number) => {
      const k = name.trim();
      if (k && k.length >= 2) weights.set(k, (weights.get(k) || 0) + w);
    };
    followedArtists.forEach((a) => bump(a, 7));
    const tMap = new Map(allTracks.map((t) => [t.id, t]));
    favorites.slice(0, 20).forEach((id) => {
      const tr = tMap.get(id);
      if (tr) tr.artist.split(/,\s*/).forEach((a) => bump(a, 4));
    });
    recentTracks.slice(0, 15).forEach((tr) => tr.artist.split(/,\s*/).forEach((a) => bump(a, 2.5)));
    searchHistory.slice(0, 10).forEach((item) => {
      if (item.type === 'artist' && item.title) bump(item.title, 4);
      else if (item.title) bump(item.title, 1.5);
    });
    const top = [...weights.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]).slice(0, 8);
    return top.join('|');
  }, [followedArtists, favorites, recentTracks, searchHistory, allTracks]);

  useEffect(() => {
    if (!isOnline) return;
    let alive = true;
    const seedArtists = tasteSeedKey ? tasteSeedKey.split('|').filter(Boolean) : [];
    const searchQueries = searchHistory.slice(0, 6).map((x) => x.title).filter(Boolean);
    void fetchGlobalHomeFeed({ seedArtists, searchQueries }).then((res) => {
      if (!alive || !res) return;
      const toReg = [
        ...(res.becauseYouListened?.tracks || []),
        ...(res.listenToday || []),
      ];
      if (toReg.length) registerGlobalTracks(toReg);
      setHomeFeed(res);
    });
    return () => { alive = false; };
  }, [isOnline, tasteSeedKey, searchHistory, registerGlobalTracks]);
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

  const profileDisplayName = String(localProfile?.username || '').trim();
  const personalizedHeading =
    isAuthenticated && profileDisplayName ? `Только для тебя, ${profileDisplayName}` : 'Только для тебя';

  const openVibeStation = (station: VibeStationDef) => {
    router.push(`/playlist/${encodeURIComponent(`station:${station.id}`)}` as never);
  };

  const playVibeStation = (station: VibeStationDef) => {
    const mix = buildVibeStationTracks(station.id, allTracks, 50);
    if (!mix.length) return;
    play(mix[0], mix);
    showToast(`Станция «${station.title}» · ${mix.length} треков`);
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

      {!isOnline && (
        <View style={styles.offlineBanner}>
          <AppIcon name="download-circle-filled" size={14} color="#86efac" />
          <Text style={styles.offlineBannerText}>
            Офлайн-режим · скачано треков: {offlineTrackIds.length}
          </Text>
        </View>
      )}

      {/* 1. «Только для тебя» (Строго 3 плейлиста: Открытия недели, Радар новинок, Плейлист Telegram) */}
      {filter === 'all' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{personalizedHeading}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            <Pressable
              onPress={() => router.push(`/playlist/${WEEKLY_DISCOVERIES_ID}` as never)}
              style={({ pressed }) => [styles.albumCard, { width: cardWidth }, pressed && styles.pressed]}
            >
              <View style={[styles.albumCover, { width: cardWidth, height: cardWidth, backgroundColor: '#191b22' }]}>
                <Image source={WEEKLY_COVER} style={styles.coverImg} />
              </View>
              <Text style={styles.albumType}>Плейлист · StevsMedia</Text>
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
              <Text style={styles.albumType}>Плейлист · StevsMedia</Text>
              <Text numberOfLines={1} style={styles.albumTitle}>
                Радар новинок
              </Text>
              <Text numberOfLines={1} style={styles.albumArtist}>
                StevsMedia · {radarTracks.length || 20} треков
              </Text>
            </Pressable>

            {telegramTracks.length > 0 && (
              <Pressable
                onPress={() => router.push(`/playlist/${TELEGRAM_PLAYLIST_ID}` as never)}
                style={({ pressed }) => [styles.albumCard, { width: cardWidth }, pressed && styles.pressed]}
              >
                <View style={[styles.albumCover, { width: cardWidth, height: cardWidth, backgroundColor: '#0e1726' }]}>
                  <Image source={TELEGRAM_PLAYLIST_COVER} style={styles.coverImg} />
                </View>
                <Text style={styles.albumType}>Плейлист · Telegram</Text>
                <Text numberOfLines={1} style={styles.albumTitle}>
                  Плейлист Telegram
                </Text>
                <Text numberOfLines={1} style={styles.albumArtist}>
                  {trackCountLabel(telegramTracks.length)}
                </Text>
              </Pressable>
            )}
          </ScrollView>
        </View>
      )}

      {/* «Похоже на [Артист]» — Spotify-style Taste Anchor Shelf */}
      {filter === 'all' && homeFeed?.becauseYouListened && homeFeed.becauseYouListened.tracks.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.albumType}>{homeFeed.becauseYouListened.eyebrow}</Text>
          <Text style={styles.sectionTitle}>{homeFeed.becauseYouListened.title}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {homeFeed.becauseYouListened.tracks.slice(0, 14).map((tr) => (
              <Pressable
                key={`byl-${tr.id}`}
                onPress={() => (current?.id === tr.id ? toggle() : play(tr, homeFeed.becauseYouListened!.tracks))}
                style={({ pressed }) => [styles.albumCard, { width: cardWidth - 10 }, pressed && styles.pressed]}
              >
                <View
                  style={[
                    styles.albumCover,
                    { width: cardWidth - 10, height: cardWidth - 10, backgroundColor: tr.color },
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

      {/* 2. «Рекомендуемые станции» (Unified without sparkle) */}
      {filter === 'all' && (
        <View style={styles.section}>
          <View style={styles.stationsHeaderBlock}>
            <View style={styles.stationsHeaderRow}>
              <View style={styles.stationsHeaderLeft}>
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
                const cols = windowWidth >= 1024 ? 4 : windowWidth >= 768 ? 3 : 2;
                const gridW = Math.floor((windowWidth - horizontalPad * 2 - 12 * (cols - 1)) / cols);
                const gridH = Math.round(gridW * 1.24);
                return (
                  <Pressable
                    key={station.id}
                    onPress={() => openVibeStation(station)}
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
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          playVibeStation(station);
                        }}
                        hitSlop={8}
                        style={styles.vibeStationPlayBtn}
                        accessibilityLabel={`Слушать ${station.title}`}
                      >
                        <AppIcon name="play" size={14} color="#090a0e" />
                      </Pressable>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
              {RECOMMENDED_STATIONS.map((station) => {
                const stWidth = isTablet ? 204 : Math.min(188, Math.max(162, Math.round(windowWidth * 0.44)));
                const stHeight = Math.round(stWidth * 1.26);
                return (
                  <Pressable
                    key={station.id}
                    onPress={() => openVibeStation(station)}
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
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          playVibeStation(station);
                        }}
                        hitSlop={8}
                        style={styles.vibeStationPlayBtn}
                        accessibilityLabel={`Слушать ${station.title}`}
                      >
                        <AppIcon name="play" size={14} color="#090a0e" />
                      </Pressable>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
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

      {/* «Исполнители» — Taste-Adaptive Circular Artist Cards */}
      {filter === 'all' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {homeFeed?.personalized ? 'Твои любимые исполнители' : 'Исполнители'}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {homeFeed?.artists?.length
              ? homeFeed.artists.slice(0, 14).map((ga) => (
                  <Pressable
                    key={`ga-${ga.id}`}
                    onPress={() => router.push(`/artist/${encodeURIComponent(ga.name)}` as never)}
                    style={({ pressed }) => [styles.artistCard, { width: artistSize }, pressed && styles.pressed]}
                  >
                    <View
                      style={[
                        styles.artistCircle,
                        { width: artistSize, height: artistSize, borderRadius: artistSize / 2 },
                      ]}
                    >
                      {ga.avatar ? (
                        <Image source={{ uri: ga.avatar }} style={styles.coverImg} />
                      ) : (
                        <Text style={styles.artistInitial}>{ga.name.slice(0, 1).toUpperCase()}</Text>
                      )}
                    </View>
                    <View style={styles.artistNameRow}>
                      <Text numberOfLines={1} style={styles.artistName}>
                        {ga.name}
                      </Text>
                      {ga.verified && <AppIcon name="verified" size={14} color={theme.verifiedGreen} />}
                    </View>
                  </Pressable>
                ))
              : featuredArtists.map((name) => {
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

      {/* «Новые релизы для тебя» */}
      {filter === 'all' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Новые релизы для тебя</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {homeFeed?.newReleases?.length
              ? homeFeed.newReleases.slice(0, 14).map((alb: GlobalAlbumSummary) => (
                  <Pressable
                    key={`gnr-${alb.id}`}
                    onPress={() => router.push(`/release/${encodeURIComponent(`dz-album:${alb.id}`)}` as never)}
                    style={({ pressed }) => [styles.albumCard, { width: cardWidth }, pressed && styles.pressed]}
                  >
                    <View style={[styles.albumCover, { width: cardWidth, height: cardWidth, backgroundColor: '#1b1d26' }]}>
                      {alb.cover ? (
                        <Image source={{ uri: alb.cover }} style={styles.coverImg} />
                      ) : (
                        <AppIcon name="music" size={30} color={theme.silver} />
                      )}
                    </View>
                    <Text style={styles.albumType}>
                      {alb.year ? `${alb.year} · ` : ''}{alb.recordType === 'single' ? 'Сингл' : alb.recordType === 'ep' ? 'EP' : 'Альбом'}
                    </Text>
                    <Text numberOfLines={1} style={styles.albumTitle}>
                      {alb.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.albumArtist}>
                      {alb.artist}
                    </Text>
                  </Pressable>
                ))
              : albums.slice(0, 14).map(renderAlbumCard)}
          </ScrollView>
        </View>
      )}

      {/* «Популярные альбомы и синглы» */}
      {filter === 'all' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Популярные альбомы и синглы</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {homeFeed?.popularAlbums?.length
              ? homeFeed.popularAlbums.slice(0, 14).map((alb: GlobalAlbumSummary) => (
                  <Pressable
                    key={`gpa-${alb.id}`}
                    onPress={() => router.push(`/release/${encodeURIComponent(`dz-album:${alb.id}`)}` as never)}
                    style={({ pressed }) => [styles.albumCard, { width: cardWidth }, pressed && styles.pressed]}
                  >
                    <View style={[styles.albumCover, { width: cardWidth, height: cardWidth, backgroundColor: '#1b1d26' }]}>
                      {alb.cover ? (
                        <Image source={{ uri: alb.cover }} style={styles.coverImg} />
                      ) : (
                        <AppIcon name="music" size={30} color={theme.silver} />
                      )}
                    </View>
                    <Text style={styles.albumType}>
                      {alb.year ? `${alb.year} · ` : ''}{alb.recordType === 'single' ? 'Сингл' : alb.recordType === 'ep' ? 'EP' : 'Альбом'}
                    </Text>
                    <Text numberOfLines={1} style={styles.albumTitle}>
                      {alb.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.albumArtist}>
                      {alb.artist}
                    </Text>
                  </Pressable>
                ))
              : similarToBonesCards.map(renderAlbumCard)}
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
    paddingLeft: 0,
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
    fontSize: 16.5,
    lineHeight: 19,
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
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(34, 197, 94, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)',
  },
  offlineBannerText: {
    color: '#bbf7d0',
    fontSize: 12.5,
    fontWeight: '700',
  },
});
