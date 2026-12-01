import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { artistNames, getReleaseVersions, MusicTrack, tracks } from '../../src/data/tracks';
import { useMusic } from '../../src/providers/MusicProvider';
import { theme, trackCountLabel } from '../../src/theme';

type HomeFilter = 'all' | 'music' | 'followed';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const quickTileWidth = windowWidth > 760 ? '24%' : windowWidth <= 350 ? '100%' : '48.6%';
  const releaseCardWidth = Math.min(180, Math.max(128, windowWidth * (windowWidth > 760 ? 0.22 : 0.39)));
  const {
    play,
    favorites,
    playlists,
    recentTracks,
    followedArtists,
    localProfile,
    allTracks,
    setQueueSheetOpen,
    setConnectSheetOpen,
  } = useMusic();

  const [filter, setFilter] = useState<HomeFilter>('all');

  const uniqueReleases = useMemo(() => {
    const map = new Map<string, MusicTrack>();
    for (const tr of allTracks) {
      if (!map.has(tr.releaseKey)) map.set(tr.releaseKey, tr);
    }
    return [...map.values()];
  }, [allTracks]);

  const followedTracks = useMemo(
    () =>
      uniqueReleases.filter((t) =>
        t.artist.split(/,\s*/).some((name) => followedArtists.includes(name))
      ),
    [uniqueReleases, followedArtists]
  );

  const favoriteTracks = useMemo(
    () => allTracks.filter((t) => favorites.includes(t.id)),
    [allTracks, favorites]
  );

  const username = localProfile?.username;
  const avatarLetter = username ? username.slice(0, 1).toUpperCase() : 'S';

  const renderReleaseRail = (eyebrow: string, heading: string, list: MusicTrack[]) => {
    if (!list.length) return null;
    return (
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <View>
            <Text style={styles.eyebrow}>{eyebrow}</Text>
            <Text style={styles.sectionTitle}>{heading}</Text>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
          {list.map((tr) => (
            <Pressable
              key={tr.id}
              onPress={() => router.push(`/release/${encodeURIComponent(tr.releaseKey)}` as never)}
              style={({ pressed }) => [styles.mediaCard, { width: releaseCardWidth }, pressed && styles.pressed]}
            >
              <View style={[styles.mediaCover, { width: releaseCardWidth, height: releaseCardWidth, backgroundColor: tr.color }]}>
                {tr.cover ? (
                  <Image source={tr.cover} style={styles.coverImg} />
                ) : (
                  <Text style={styles.coverMonogram}>SM</Text>
                )}
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    const versions = getReleaseVersions(tr.releaseKey, allTracks);
                    play(tr, versions.length ? versions : list);
                  }}
                  style={styles.cardPlayBtn}
                  hitSlop={6}
                >
                  <Text style={styles.playGlyph}>▶</Text>
                </Pressable>
              </View>
              <Text numberOfLines={1} style={styles.cardTitle}>
                {tr.releaseTitle}
              </Text>
              <Text numberOfLines={1} style={styles.cardSub}>
                {tr.artist}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    );
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top + 8, 20), paddingHorizontal: Math.max(12, Math.min(20, windowWidth * 0.045)) }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Bar: compact SM monogram + quick actions + avatar */}
      <View style={[styles.topbar, windowWidth <= 350 && styles.topbarCompact]}>
        <View style={styles.smMark}>
          <Text style={styles.smMarkText}>SM</Text>
        </View>
        <View style={styles.topPills}>
          {(['all', 'music', 'followed'] as HomeFilter[]).map((item) => (
            <Pressable
              key={item}
              onPress={() => setFilter(item)}
              style={[styles.filterPill, windowWidth <= 350 && styles.filterPillCompact, filter === item && styles.filterPillActive]}
            >
              <Text style={[styles.filterPillText, windowWidth <= 350 && styles.filterPillTextCompact, filter === item && styles.filterPillTextActive]}>
                {item === 'all' ? 'Все' : item === 'music' ? 'Музыка' : 'Подписки'}
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => router.navigate('/(tabs)/account')} style={[styles.avatar, windowWidth <= 350 && styles.avatarCompact]}>
          <Text style={styles.avatarText}>{avatarLetter}</Text>
        </Pressable>
      </View>

      {/* Hero Banner */}
      {filter === 'all' && (
        <Pressable
          onPress={() => {
            if (allTracks.length) {
              play(allTracks[0], allTracks);
            } else {
              router.navigate('/(tabs)/library');
            }
          }}
          style={({ pressed }) => [styles.hero, windowWidth <= 350 && styles.heroCompact, pressed && styles.pressed]}
        >
          <Image source={require('../../assets/stevsmedia-hero.png')} style={styles.heroBg} />
          <LinearGradient
            colors={['rgba(7,8,10,0.28)', 'rgba(7,8,10,0.88)']}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.heroInner}>
            <Text style={styles.eyebrow}>ТВОЙ ЗВУК · ТВОИ ПРАВИЛА</Text>
            <Text style={[styles.heroTitle, windowWidth <= 350 && styles.heroTitleCompact]}>Включай свой ритм.</Text>
            <View style={styles.heroActions}>
              <View style={styles.heroPlayPill}>
                <Text style={styles.heroPlayText}>▶  Слушать</Text>
              </View>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  setConnectSheetOpen(true);
                }}
                style={styles.heroGlassPill}
              >
                <Text style={styles.heroGlassText}>◎ Connect</Text>
              </Pressable>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  setQueueSheetOpen(true);
                }}
                style={styles.heroGlassPill}
              >
                <Text style={styles.heroGlassText}>≡ Очередь</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      )}

      {/* Quick Access Grid (2 columns): Liked Songs strictly hidden when count === 0 */}
      {filter === 'all' && (
        <View style={[styles.quickGrid, { gap: windowWidth <= 350 ? 6 : 8 }]}>
          {favoriteTracks.length > 0 && (
            <Pressable
              onPress={() => router.navigate('/(tabs)/library')}
              style={({ pressed }) => [styles.quickTile, { width: quickTileWidth }, pressed && styles.pressed]}
            >
              <LinearGradient
                colors={['#dfe2e7', '#676a72', '#23252a']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.quickThumb}
              >
                <Text style={styles.quickHeart}>♥</Text>
              </LinearGradient>
              <View style={styles.quickCopy}>
                <Text numberOfLines={1} style={styles.quickTitle}>Любимые треки</Text>
                <Text numberOfLines={1} style={styles.quickSub}>{trackCountLabel(favoriteTracks.length)}</Text>
              </View>
            </Pressable>
          )}

          {playlists.slice(0, 3).map((pl) => {
            const first = allTracks.find((t) => pl.trackIds.includes(t.id));
            return (
              <Pressable
                key={pl.id}
                onPress={() => router.push(`/playlist/${encodeURIComponent(pl.id)}` as never)}
                style={({ pressed }) => [styles.quickTile, { width: quickTileWidth }, pressed && styles.pressed]}
              >
                <View style={[styles.quickThumb, { backgroundColor: first?.color || '#25272d' }]}>
                  {first?.cover ? <Image source={first.cover} style={styles.coverImg} /> : <Text style={styles.coverMonogram}>♫</Text>}
                </View>
                <View style={styles.quickCopy}>
                  <Text numberOfLines={1} style={styles.quickTitle}>{pl.name}</Text>
                  <Text numberOfLines={1} style={styles.quickSub}>{trackCountLabel(pl.trackIds.length)}</Text>
                </View>
              </Pressable>
            );
          })}

          <Pressable
            onPress={() => router.push('/artist/BONES' as never)}
            style={({ pressed }) => [styles.quickTile, { width: quickTileWidth }, pressed && styles.pressed]}
          >
            <View style={[styles.quickThumb, { backgroundColor: '#26242a' }]}>
              <Image source={require('../../assets/covers/MTG DIABOLICA (Slowed).jpg')} style={styles.coverImg} />
            </View>
            <View style={styles.quickCopy}>
              <Text numberOfLines={1} style={styles.quickTitle}>BONES</Text>
              <Text numberOfLines={1} style={styles.quickSub}>Исполнитель</Text>
            </View>
          </Pressable>
        </View>
      )}

      {/* Followed filter view */}
      {filter === 'followed' && (
        <View style={styles.section}>
          <Text style={styles.eyebrow}>ПОДПИСКИ</Text>
          <Text style={styles.sectionTitle}>Релизы любимых артистов</Text>
          {followedTracks.length ? (
            renderReleaseRail('', '', followedTracks)
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Пока нет подписок</Text>
              <Text style={styles.emptySub}>
                Открой страницу исполнителя (например, BONES) и нажми «Подписаться».
              </Text>
              <Pressable onPress={() => router.push('/artist/BONES' as never)} style={styles.emptyCta}>
                <Text style={styles.emptyCtaText}>Открыть BONES →</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* Personalized rail */}
      {filter !== 'followed' && (
        <View style={styles.section}>
          <Text style={styles.eyebrow}>ПЕРСОНАЛЬНЫЕ ПОДБОРКИ</Text>
          <Text style={styles.sectionTitle}>
            {username ? `Только для тебя, ${username}` : 'Только для тебя'}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {artistNames.slice(0, 6).map((name) => {
              const sample = tracks.find((t) => t.artist.includes(name));
              return (
                <Pressable
                  key={name}
                  onPress={() => router.push(`/artist/${encodeURIComponent(name)}` as never)}
                  style={({ pressed }) => [styles.artistCard, pressed && styles.pressed]}
                >
                  <View style={[styles.artistAvatar, { backgroundColor: sample?.color || '#25272d' }]}>
                    {sample?.cover ? (
                      <Image source={sample.cover} style={styles.coverImg} />
                    ) : (
                      <Text style={styles.artistInitial}>{name.slice(0, 1).toUpperCase()}</Text>
                    )}
                  </View>
                  <Text numberOfLines={1} style={styles.artistName}>{name}</Text>
                  <Text style={styles.artistRole}>Исполнитель</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      {filter !== 'followed' && renderReleaseRail('НОВОЕ В ТВОЕЙ МУЗЫКЕ', 'Новые релизы для тебя', uniqueReleases.slice(0, 8))}
      {filter !== 'followed' && renderReleaseRail('ПОД ТВОЁ НАСТРОЕНИЕ', 'Послушай сегодня', uniqueReleases.slice(4, 12))}
      {filter !== 'followed' && recentTracks.length > 0 && renderReleaseRail('ТВОЯ ИСТОРИЯ', 'Недавно прослушано', recentTracks.slice(0, 8))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  topbar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  topbarCompact: { gap: 6 },
  smMark: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#1a1c22',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smMarkText: { color: '#ffffff', fontSize: 13, fontWeight: '900', fontStyle: 'italic', letterSpacing: -1 },
  topPills: { flex: 1, flexDirection: 'row', gap: 6 },
  filterPill: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  filterPillCompact: { paddingHorizontal: 8, paddingVertical: 6 },
  filterPillActive: { backgroundColor: theme.platinum, borderColor: theme.platinum },
  filterPillText: { color: theme.silver, fontSize: 11.5, fontWeight: '700' },
  filterPillTextCompact: { fontSize: 10 },
  filterPillTextActive: { color: '#090a0d' },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#1e2027',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: theme.white, fontSize: 13, fontWeight: '800' },
  avatarCompact: { width: 30, height: 30, borderRadius: 15 },

  hero: {
    height: 176,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    marginBottom: 16,
    justifyContent: 'flex-end',
  },
  heroCompact: { height: 190 },
  heroBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%', opacity: 0.72 },
  heroInner: { padding: 16 },
  heroTitle: { color: '#ffffff', fontSize: 25, fontWeight: '900', letterSpacing: -0.6, marginTop: 4 },
  heroTitleCompact: { fontSize: 21, letterSpacing: -0.4 },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  heroPlayPill: {
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 999,
    backgroundColor: '#f4f5f7',
  },
  heroPlayText: { color: '#0b0c0f', fontSize: 12, fontWeight: '800' },
  heroGlassPill: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(18, 20, 25, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  heroGlassText: { color: theme.white, fontSize: 11.5, fontWeight: '700' },

  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  quickTile: {
    width: '48.6%',
    height: 58,
    borderRadius: 11,
    backgroundColor: 'rgba(25, 27, 33, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  quickThumb: { width: 56, height: 58, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  quickHeart: { color: '#ffffff', fontSize: 22 },
  quickCopy: { flex: 1, paddingHorizontal: 10 },
  quickTitle: { color: theme.white, fontSize: 12, fontWeight: '800' },
  quickSub: { color: theme.muted, fontSize: 10, marginTop: 2 },

  section: { marginTop: 22 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 },
  eyebrow: { color: theme.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1.5 },
  sectionTitle: { color: theme.white, fontSize: 19, fontWeight: '900', letterSpacing: -0.4, marginTop: 3 },
  rail: { gap: 12, paddingRight: 16 },
  mediaCard: { width: 146 },
  mediaCover: {
    width: 146,
    height: 146,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  coverImg: { width: '100%', height: '100%' },
  coverMonogram: { color: 'rgba(255,255,255,0.75)', fontSize: 22, fontWeight: '900', fontStyle: 'italic' },
  cardPlayBtn: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(244, 245, 248, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playGlyph: { color: '#0b0c0f', fontSize: 12, fontWeight: '900', marginLeft: 2 },
  cardTitle: { color: theme.white, fontSize: 13, fontWeight: '700' },
  cardSub: { color: theme.muted, fontSize: 11, marginTop: 2 },

  artistCard: { width: 112, alignItems: 'center' },
  artistAvatar: {
    width: 104,
    height: 104,
    borderRadius: 52,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  artistInitial: { color: '#fff', fontSize: 32, fontWeight: '900' },
  artistName: { color: theme.white, fontSize: 12.5, fontWeight: '700' },
  artistRole: { color: theme.muted, fontSize: 10.5, marginTop: 2 },

  emptyCard: {
    marginTop: 12,
    padding: 18,
    borderRadius: 16,
    backgroundColor: theme.panel,
    borderWidth: 1,
    borderColor: theme.glassBorder,
  },
  emptyTitle: { color: theme.white, fontSize: 16, fontWeight: '800' },
  emptySub: { color: theme.muted, fontSize: 12, lineHeight: 18, marginTop: 6 },
  emptyCta: {
    alignSelf: 'flex-start',
    marginTop: 14,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: theme.platinum,
  },
  emptyCtaText: { color: '#0a0b0e', fontSize: 12, fontWeight: '800' },
  pressed: { opacity: 0.78 },
});
