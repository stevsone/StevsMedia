import { useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { getArtistAvatar, WEEKLY_COVER } from '../src/data/tracks';
import { useMusic } from '../src/providers/MusicProvider';
import { theme, trackCountLabel } from '../src/theme';
import { AppIcon } from '../components/Icons';

const MONTHS_SHORT = ['янв.', 'фев.', 'мар.', 'апр.', 'май', 'июн.', 'июл.', 'авг.', 'сен.', 'окт.', 'ноя.', 'дек.'];

function getCurrentWeekRangeLabel(now = new Date()): string {
  const day = now.getDay();
  const diffToMon = (day + 6) % 7;
  const mon = new Date(now);
  mon.setDate(now.getDate() - diffToMon);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  const m1 = MONTHS_SHORT[mon.getMonth()];
  const m2 = MONTHS_SHORT[sun.getMonth()];
  if (mon.getMonth() === sun.getMonth()) {
    return `${mon.getDate()}–${sun.getDate()} ${m1}`;
  }
  return `${mon.getDate()} ${m1} – ${sun.getDate()} ${m2}`;
}

export default function ListeningStatsScreen() {
  const insets = useSafeAreaInsets();
  const {
    playLog,
    allSearchableTracks,
    allTracks,
    recentTracks,
    favorites,
    accentColor,
    play,
    setShareSheetTarget,
    localProfile,
  } = useMusic();

  const [helpOpen, setHelpOpen] = useState(false);
  const [detailKind, setDetailKind] = useState<'tracks' | 'artists' | null>(null);

  const weekRange = useMemo(() => getCurrentWeekRangeLabel(), []);
  const trackMap = useMemo(
    () => new Map(allSearchableTracks.map((t) => [t.id, t])),
    [allSearchableTracks]
  );

  const weeklyStats = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 3600 * 1000;
    const recentLogs = playLog.filter((e) => e.ts >= sevenDaysAgo);
    const totalSec = recentLogs.reduce((acc, e) => acc + (Number(e.dur) || 0), 0);
    const minutes = Math.round(totalSec / 60);

    const trackCounts = new Map<string, number>();
    const artistCounts = new Map<string, number>();

    for (const entry of recentLogs) {
      trackCounts.set(entry.id, (trackCounts.get(entry.id) || 0) + 1);
      const tr = trackMap.get(entry.id);
      if (tr) {
        for (const a of tr.artist.split(/,\s*/).map((s) => s.trim()).filter(Boolean)) {
          artistCounts.set(a, (artistCounts.get(a) || 0) + 1);
        }
      }
    }

    const topTracks = [...trackCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([id, count]) => ({ track: trackMap.get(id), count }))
      .filter((x): x is { track: NonNullable<typeof x.track>; count: number } => Boolean(x.track));

    const topArtists = [...artistCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count, avatar: getArtistAvatar(name, allTracks) }));

    return {
      minutes,
      playsCount: recentLogs.length,
      topTrack: topTracks[0]?.track || null,
      topArtist: topArtists[0] || null,
      topTracks: topTracks.slice(0, 10),
      topArtists: topArtists.slice(0, 10),
    };
  }, [playLog, trackMap, allTracks]);

  const handleShareStats = () => {
    setShareSheetTarget({
      kind: 'profile',
      id: 'stats-week',
      title: `Статистика за ${weekRange}`,
      subtitle: `${weeklyStats.minutes} мин · ${trackCountLabel(weeklyStats.playsCount)}`,
      author: localProfile?.username || 'StevsMedia',
      cover: weeklyStats.topTrack?.cover || WEEKLY_COVER,
      tracks: weeklyStats.topTracks.slice(0, 4).map((x) => x.track),
      url: 'https://stevsone.github.io/StevsMedia/mobile/',
    });
  };

  return (
    <View style={styles.screen}>
      {/* Photo 2: Top Header Bar */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top + 8, 16) }]}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)' as never))}
          style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
          accessibilityLabel="Назад"
        >
          <AppIcon name="back" size={22} color="#ffffff" />
        </Pressable>

        <Text style={styles.topTitle}>Статистика прослушивания</Text>

        <Pressable
          onPress={handleShareStats}
          style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
          accessibilityLabel="Поделиться статистикой"
        >
          <AppIcon name="share" size={20} color="#ffffff" />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 40, 48) }]}
      >
        <View style={styles.weekHeadingRow}>
          <Text style={styles.weekTitle}>На этой неделе</Text>
          <Pressable onPress={() => setHelpOpen((v) => !v)} hitSlop={10}>
            <AppIcon name="help-circle" size={20} color="#9ca1ae" />
          </Pressable>
        </View>
        <Text style={styles.weekDate}>{weekRange}</Text>

        {helpOpen && (
          <View style={styles.helpBanner}>
            <Text style={styles.helpBannerText}>
              Статистика обновляется в реальном времени по твоим прослушиваниям за последние 7 дней.
              Треки в приватном режиме не учитываются.
            </Text>
          </View>
        )}

        {/* Photo 2: 2-Column Bento Stats Grid */}
        <View style={styles.bentoRow}>
          {/* Left Column */}
          <View style={styles.bentoCol}>
            {/* Card 1: Minutes Listened */}
            <Pressable
              onPress={() => setDetailKind('tracks')}
              style={({ pressed }) => [styles.bentoCard, styles.minutesCard, pressed && styles.pressed]}
            >
              <View style={styles.cardTitleRow}>
                <Text style={styles.cardLabel}>Сколько минут прослушано</Text>
                <AppIcon name="chevron-right" size={16} color="#9ca1ae" />
              </View>
              <Text style={styles.bigMinutesNum}>{weeklyStats.minutes}</Text>
            </Pressable>

            {/* Card 3: Favorite Artist */}
            <Pressable
              onPress={() => {
                if (weeklyStats.topArtist) {
                  router.push(`/artist/${encodeURIComponent(weeklyStats.topArtist.name)}` as never);
                } else {
                  setDetailKind('artists');
                }
              }}
              style={({ pressed }) => [styles.bentoCard, styles.tallCard, pressed && styles.pressed]}
            >
              <Text style={styles.cardLabel}>Любимый исполнитель</Text>
              <Text numberOfLines={2} style={styles.tallCardHeadline}>
                {weeklyStats.topArtist
                  ? weeklyStats.topArtist.name
                  : 'Чтобы узнать своего любимого исполнителя, послушай музыку'}
              </Text>
              <View style={styles.artistGraphicCircle}>
                {weeklyStats.topArtist?.avatar ? (
                  <Image source={weeklyStats.topArtist.avatar} style={styles.fullImg} />
                ) : (
                  <AppIcon name="user" size={56} color="#9aa0ae" />
                )}
              </View>
            </Pressable>

            {/* Card 5: Top Artists with Friends */}
            <Pressable
              onPress={() => setDetailKind('artists')}
              style={({ pressed }) => [styles.bentoCard, styles.compactRowCard, pressed && styles.pressed]}
            >
              <View style={styles.cardTitleRow}>
                <Text style={styles.cardLabel}>Топ исполнителей: с друзьями</Text>
                <AppIcon name="chevron-right" size={16} color="#9ca1ae" />
              </View>
              <Text style={styles.compactSub}>
                {weeklyStats.topArtists.length
                  ? weeklyStats.topArtists.slice(0, 3).map((a) => a.name).join(', ')
                  : 'Сравни вкусы с друзьями'}
              </Text>
            </Pressable>
          </View>

          {/* Right Column */}
          <View style={styles.bentoCol}>
            {/* Card 2: Top Tracks */}
            <Pressable
              onPress={() => setDetailKind('tracks')}
              style={({ pressed }) => [styles.bentoCard, styles.topTracksCard, pressed && styles.pressed]}
            >
              <View style={styles.cardTitleRow}>
                <Text style={styles.cardLabel}>Топ треков: с друзьями</Text>
                <AppIcon name="chevron-right" size={16} color="#9ca1ae" />
              </View>
              <View style={styles.topTracksGraphic}>
                {weeklyStats.topTrack?.cover ? (
                  <Image source={weeklyStats.topTrack.cover} style={styles.fullImg} />
                ) : (
                  <LinearGradient
                    colors={['#d8a5ff', '#9c4dff', '#ec7ee8']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.mysteryBox}
                  >
                    <Text style={styles.mysteryQ}>?</Text>
                  </LinearGradient>
                )}
              </View>
            </Pressable>

            {/* Card 4: Favorite Track */}
            <Pressable
              onPress={() => {
                if (weeklyStats.topTrack) {
                  play(weeklyStats.topTrack, weeklyStats.topTracks.map((x) => x.track));
                } else {
                  setDetailKind('tracks');
                }
              }}
              style={({ pressed }) => [styles.bentoCard, styles.tallCard, pressed && styles.pressed]}
            >
              <Text style={styles.cardLabel}>Любимый трек</Text>
              <Text numberOfLines={2} style={styles.tallCardHeadline}>
                {weeklyStats.topTrack
                  ? `${weeklyStats.topTrack.title} · ${weeklyStats.topTrack.artist}`
                  : 'Чтобы узнать свой любимый трек, послушай пару треков'}
              </Text>
              <View style={styles.trackGraphicSquare}>
                {weeklyStats.topTrack?.cover ? (
                  <Image source={weeklyStats.topTrack.cover} style={styles.fullImg} />
                ) : (
                  <AppIcon name="music" size={50} color="#9aa0ae" />
                )}
              </View>
            </Pressable>
          </View>
        </View>

        {/* Quick All-Time Summary Strip */}
        <View style={styles.summaryStrip}>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryNum, { color: accentColor }]}>{weeklyStats.playsCount}</Text>
            <Text style={styles.summaryLbl}>За неделю</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNum}>{recentTracks.length}</Text>
            <Text style={styles.summaryLbl}>Недавних</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNum}>{favorites.length}</Text>
            <Text style={styles.summaryLbl}>Любимых</Text>
          </View>
        </View>
      </ScrollView>

      {/* Top Tracks / Top Artists Detail Sheet */}
      <Modal
        visible={Boolean(detailKind)}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailKind(null)}
      >
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDetailKind(null)} />
          <View style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom + 20, 28) }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {detailKind === 'tracks' ? 'Топ треков недели' : 'Топ исполнителей недели'}
              </Text>
              <Pressable onPress={() => setDetailKind(null)} style={styles.closeBtn}>
                <AppIcon name="close" size={18} color="#ffffff" />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 400 }}>
              {detailKind === 'tracks' ? (
                weeklyStats.topTracks.length > 0 ? (
                  weeklyStats.topTracks.map((item, idx) => (
                    <Pressable
                      key={item.track.id}
                      onPress={() => {
                        play(item.track, weeklyStats.topTracks.map((x) => x.track));
                        setDetailKind(null);
                      }}
                      style={({ pressed }) => [styles.detailRow, pressed && styles.pressed]}
                    >
                      <Text style={styles.detailRank}>{idx + 1}</Text>
                      <View style={styles.detailThumb}>
                        {item.track.cover ? (
                          <Image source={item.track.cover} style={styles.fullImg} />
                        ) : (
                          <AppIcon name="music" size={18} color="#9aa0ae" />
                        )}
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text numberOfLines={1} style={styles.detailTitle}>
                          {item.track.title}
                        </Text>
                        <Text numberOfLines={1} style={styles.detailSub}>
                          {item.track.artist}
                        </Text>
                      </View>
                      <Text style={styles.detailCount}>{item.count}x</Text>
                    </Pressable>
                  ))
                ) : (
                  <Text style={styles.emptyDetail}>
                    Включи пару треков на этой неделе — здесь появится твой персональный чарт.
                  </Text>
                )
              ) : weeklyStats.topArtists.length > 0 ? (
                weeklyStats.topArtists.map((item, idx) => (
                  <Pressable
                    key={item.name}
                    onPress={() => {
                      setDetailKind(null);
                      router.push(`/artist/${encodeURIComponent(item.name)}` as never);
                    }}
                    style={({ pressed }) => [styles.detailRow, pressed && styles.pressed]}
                  >
                    <Text style={styles.detailRank}>{idx + 1}</Text>
                    <View style={[styles.detailThumb, { borderRadius: 22 }]}>
                      {item.avatar ? (
                        <Image source={item.avatar} style={styles.fullImg} />
                      ) : (
                        <AppIcon name="user" size={18} color="#9aa0ae" />
                      )}
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={styles.detailTitle}>
                        {item.name}
                      </Text>
                      <Text style={styles.detailSub}>{item.count} прослушиваний</Text>
                    </View>
                    <AppIcon name="chevron-right" size={18} color="#8c909d" />
                  </Pressable>
                ))
              ) : (
                <Text style={styles.emptyDetail}>
                  Пока нет прослушиваний за эту неделю — включи любимого артиста!
                </Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0e0f12' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    color: '#ffffff',
    fontSize: 16.5,
    fontWeight: '800',
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  weekHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  weekTitle: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  weekDate: {
    color: '#a3a7b4',
    fontSize: 15,
    fontWeight: '500',
    marginTop: 3,
    marginBottom: 16,
  },
  helpBanner: {
    borderRadius: 12,
    padding: 12,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    marginBottom: 14,
  },
  helpBannerText: {
    color: '#d2d5df',
    fontSize: 12.5,
    lineHeight: 18,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  bentoCol: {
    flex: 1,
    gap: 10,
  },
  bentoCard: {
    borderRadius: 16,
    backgroundColor: '#16171c',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 14,
    overflow: 'hidden',
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 6,
  },
  cardLabel: {
    flex: 1,
    color: '#b2b6c2',
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  minutesCard: {
    minHeight: 128,
    justifyContent: 'space-between',
  },
  bigMinutesNum: {
    color: '#ffffff',
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: -1.5,
    marginTop: 8,
  },
  topTracksCard: {
    minHeight: 186,
    justifyContent: 'space-between',
    gap: 12,
  },
  topTracksGraphic: {
    width: 104,
    height: 104,
    borderRadius: 12,
    overflow: 'hidden',
    alignSelf: 'center',
  },
  mysteryBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mysteryQ: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 54,
    fontWeight: '900',
  },
  tallCard: {
    minHeight: 278,
    justifyContent: 'space-between',
    gap: 10,
  },
  tallCardHeadline: {
    color: '#e5e7ef',
    fontSize: 15.5,
    fontWeight: '700',
    lineHeight: 21,
  },
  artistGraphicCircle: {
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: '#2a2c33',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginTop: 6,
  },
  trackGraphicSquare: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: '#25272e',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginTop: 6,
  },
  compactRowCard: {
    minHeight: 92,
    justifyContent: 'space-between',
    gap: 6,
  },
  compactSub: {
    color: '#8e93a2',
    fontSize: 12.5,
  },
  summaryStrip: {
    marginTop: 18,
    borderRadius: 16,
    backgroundColor: '#16171c',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  summaryNum: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
  },
  summaryLbl: {
    color: '#8f94a2',
    fontSize: 11.5,
    fontWeight: '600',
  },
  summaryDivider: {
    width: StyleSheet.hairlineWidth,
    height: 30,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#18191f',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.28)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sheetTitle: { color: '#ffffff', fontSize: 18, fontWeight: '800' },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 9,
  },
  detailRank: {
    width: 22,
    color: '#9ca1ae',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  detailThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#23252d',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailTitle: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  detailSub: { color: '#9ca1ae', fontSize: 12.5, marginTop: 2 },
  detailCount: { color: '#b8bcc8', fontSize: 13, fontWeight: '700' },
  emptyDetail: {
    color: '#9ca1ae',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    paddingVertical: 28,
  },
  fullImg: { width: '100%', height: '100%' },
  pressed: { opacity: 0.74 },
});
