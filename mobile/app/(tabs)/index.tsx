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
import { accentTextColor, hexToRgba, theme } from '../../src/theme';
import { AppIcon, SmLogoMark } from '../../components/Icons';

type HomeFilter = 'all' | 'recap' | 'music' | 'followed';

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
    allTracks,
    accentColor,
    updatesUnread,
    setProfileDrawerOpen,
    isAuthenticated,
    setAuthGateContext,
    weeklyTracks,
    radarTracks,
    recapStoriesEnabled,
    setRecapModalPeriod,
  } = useMusic();

  const [filter, setFilter] = useState<HomeFilter>('all');
  const showRecapPill = recapStoriesEnabled && isYearRecapSeasonActive();
  const targetYear = getYearRecapTargetYear();
  const filterOptions: HomeFilter[] = showRecapPill
    ? ['all', 'recap', 'music', 'followed']
    : ['all', 'music', 'followed'];

  const albums = useMemo(() => getGroupedAlbums(allTracks), [allTracks]);

  const followedAlbums = useMemo(
    () =>
      albums.filter((alb) =>
        alb.artist.split(/,\s*/).some((name) => followedArtists.includes(name.trim()))
      ),
    [albums, followedArtists]
  );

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
          <Image source={WEEKLY_COVER} style={styles.avatarImg} />
          {updatesUnread && <View style={[styles.avatarUnreadDot, { backgroundColor: accentColor }]} />}
        </Pressable>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
          {filterOptions.map((item) => {
            const active = filter === item;
            if (item === 'recap') {
              return (
                <Pressable
                  key={item}
                  onPress={() => setFilter('recap')}
                  style={({ pressed }) => [styles.recapPillOuter, pressed && styles.pressed]}
                >
                  <LinearGradient
                    colors={['#34d399', '#38bdf8', '#a855f7', '#fb7185']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.recapPillGrad}
                  >
                    <View style={[styles.recapPillInner, active && { backgroundColor: 'transparent' }]}>
                      <Text
                        style={[
                          styles.filterPillText,
                          active ? { color: '#090b10', fontWeight: '800' } : { color: '#ffffff', fontWeight: '700' },
                        ]}
                      >
                        Итоги года
                      </Text>
                    </View>
                  </LinearGradient>
                </Pressable>
              );
            }
            return (
              <Pressable
                key={item}
                onPress={() => setFilter(item)}
                style={[
                  styles.filterPill,
                  active && { backgroundColor: accentColor, borderColor: accentColor },
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    active && { color: accentTextColor(accentColor), fontWeight: '800' },
                  ]}
                >
                  {item === 'all' ? 'Все' : item === 'music' ? 'Музыка' : 'Подписки'}
                </Text>
              </Pressable>
            );
          })}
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

      {/* Followed Filter View */}
      {filter === 'followed' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Релизы любимых артистов</Text>
          {followedAlbums.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
              {followedAlbums.slice(0, 14).map(renderAlbumCard)}
            </ScrollView>
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Пока нет подписок</Text>
              <Text style={styles.emptySub}>Открой страницу BONES и нажми «Подписаться».</Text>
              <Pressable
                onPress={() => router.push('/artist/BONES' as never)}
                style={[styles.emptyCta, { backgroundColor: accentColor }]}
              >
                <Text style={[styles.emptyCtaText, { color: accentTextColor(accentColor) }]}>Открыть BONES</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* «Только для тебя» — Любимые треки (только если добавлены) + Открытия недели + Радар новинок */}
      {filter !== 'followed' && filter !== 'recap' && (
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
      {filter !== 'followed' && filter !== 'recap' && (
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
      {filter !== 'followed' && filter !== 'recap' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Новые релизы</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {albums.slice(0, 14).map(renderAlbumCard)}
          </ScrollView>
        </View>
      )}

      {/* «Популярные альбомы и синглы» */}
      {filter !== 'followed' && filter !== 'recap' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Популярные альбомы и синглы</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {similarToBonesCards.map(renderAlbumCard)}
          </ScrollView>
        </View>
      )}

      {/* Recent Tracks Rail */}
      {filter !== 'followed' && filter !== 'recap' && recentTracks.length > 0 && (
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
    paddingBottom: 32,
  },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
    gap: 8,
  },
  filterPill: {
    height: 34,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillText: {
    color: theme.white,
    fontSize: 13.5,
    fontWeight: '600',
  },
  guestLoginPill: {
    height: 34,
    paddingHorizontal: 15,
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
    fontSize: 13,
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
    height: 31,
    paddingHorizontal: 14,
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
  pressed: {
    opacity: 0.74,
  },
});
