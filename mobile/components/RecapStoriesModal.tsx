import { useEffect, useMemo, useState } from 'react';
import { Image, Modal, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { getArtistAvatar, MusicTrack } from '../src/data/tracks';
import { RecapPeriod, useMusic } from '../src/providers/MusicProvider';
import { accentTextColor, hexToRgba, theme } from '../src/theme';
import { AppIcon } from './Icons';

const MONTHS_RU = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];

function pluralRu(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(Math.round(n)) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

function getQuarterShort(now = new Date()): string {
  const m = now.getMonth();
  const y = now.getFullYear();
  const q = Math.floor(m / 3) + 1;
  const season = m <= 1 || m === 11 ? 'Зима' : m <= 4 ? 'Весна' : m <= 7 ? 'Лето' : 'Осень';
  return `${season} · Q${q} ${y}`;
}

export function RecapStoriesModal() {
  const { recapModalPeriod } = useMusic();
  if (!recapModalPeriod) return null;
  return <RecapStoriesModalBody />;
}

function RecapStoriesModalBody() {
  const insets = useSafeAreaInsets();
  const {
    recapModalPeriod,
    setRecapModalPeriod,
    playLog,
    recentTracks,
    favorites,
    allTracks,
    allSearchableTracks,
    localProfile,
    accentColor,
    play,
    showToast,
  } = useMusic();

  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  const period: RecapPeriod = recapModalPeriod ?? 'year';
  const trackMap = useMemo(
    () => new Map(allSearchableTracks.map((t) => [t.id, t])),
    [allSearchableTracks]
  );

  useEffect(() => {
    if (recapModalPeriod) {
      setSlide(0);
      setPaused(false);
    }
  }, [recapModalPeriod]);

  useEffect(() => {
    if (!recapModalPeriod || paused) return;
    const timer = setTimeout(() => {
      setSlide((cur) => {
        if (cur < 4) return cur + 1;
        setPaused(true);
        return cur;
      });
    }, 5600);
    return () => clearTimeout(timer);
  }, [recapModalPeriod, slide, paused]);

  const stats = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const monthName = MONTHS_RU[now.getMonth()] || 'Месяц';
    const msDay = 86400000;
    let cutoff = new Date(year, 0, 1).getTime();
    let title = `Итоги ${year}`;
    let shortLabel = `Год ${year}`;
    let badge = `WRAPPED · ${year}`;
    let rangeLabel = `Весь ${year} год`;
    if (period === 'month') {
      cutoff = Date.now() - 30 * msDay;
      title = 'Итоги месяца';
      shortLabel = `${monthName} ${year}`;
      badge = `ИТОГИ · ${monthName.toUpperCase()}`;
      rangeLabel = 'Последние 30 дней';
    } else if (period === 'quarter') {
      cutoff = Date.now() - 90 * msDay;
      title = 'Итоги за 3 месяца';
      shortLabel = getQuarterShort(now);
      badge = 'КВАРТАЛ · 3 МЕСЯЦА';
      rangeLabel = 'Последние 90 дней';
    }

    const trackCounts = new Map<string, number>();
    const artistCounts = new Map<string, number>();
    const genreCounts = new Map<string, number>();
    let totalSec = 0;
    let totalPlays = 0;

    const ingest = (tr: MusicTrack | undefined, w = 1, durSec = 0) => {
      if (!tr) return;
      trackCounts.set(tr.id, (trackCounts.get(tr.id) ?? 0) + w);
      tr.artist
        .split(/,\s*/)
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((a) => artistCounts.set(a, (artistCounts.get(a) ?? 0) + w));
      const g = tr.style.split(/[;,/|]/)[0]?.trim() || 'Cloud Rap';
      genreCounts.set(g, (genreCounts.get(g) ?? 0) + w);
      totalSec += (durSec || tr.durationSec || 150) * w;
      totalPlays += w;
    };

    for (const ev of playLog) {
      if (ev.ts >= cutoff) ingest(trackMap.get(ev.id), 1, ev.dur);
    }

    if (totalPlays === 0 && (recentTracks.length > 0 || favorites.length > 0)) {
      const mult = period === 'year' ? 3 : period === 'quarter' ? 2 : 1;
      recentTracks.slice(0, 12).forEach((tr, i) => {
        ingest(tr, Math.max(1, Math.round((i < 3 ? 3 : i < 7 ? 2 : 1) * mult)), tr.durationSec);
      });
      favorites.slice(0, 10).forEach((id) => {
        if (!trackCounts.has(id)) ingest(trackMap.get(id), mult);
      });
    }

    const sortedTracks = [...trackCounts.entries()]
      .map(([id, plays]) => ({ track: trackMap.get(id), plays }))
      .filter((x): x is { track: MusicTrack; plays: number } => Boolean(x.track))
      .sort((a, b) => b.plays - a.plays);

    const sortedArtists = [...artistCounts.entries()]
      .map(([name, plays]) => ({
        name,
        plays,
        avatar: getArtistAvatar(name, allTracks),
        sharePct: totalPlays > 0 ? Math.min(100, Math.round((plays / totalPlays) * 100)) : 0,
      }))
      .sort((a, b) => b.plays - a.plays);

    const topGenre = [...genreCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 'Ночной ритм';
    const totalMinutes = totalSec > 0 ? Math.max(1, Math.round(totalSec / 60)) : 0;
    const vibeTitle = /cloud|sesh|bones|dark|trap/i.test(topGenre)
      ? 'Ночной андеграунд'
      : /phonk|funk|drift/i.test(topGenre)
        ? 'Повелитель ночного дрифта'
        : 'Хранитель ритма';

    return {
      year,
      title,
      shortLabel,
      badge,
      rangeLabel,
      isEmpty: sortedTracks.length === 0,
      totalMinutes,
      totalPlays,
      uniqueTracks: sortedTracks.length,
      topTrack: sortedTracks[0] ?? null,
      topTracks: sortedTracks.slice(0, 5),
      topArtist: sortedArtists[0] ?? null,
      topGenre,
      vibeTitle,
      userName: localProfile?.username || localProfile?.email?.split('@')[0] || 'StevsMedia',
    };
  }, [period, playLog, recentTracks, favorites, trackMap, allTracks, localProfile]);

  const close = () => setRecapModalPeriod(null);

  const step = (delta: number) => {
    setPaused(false);
    setSlide((cur) => {
      const next = cur + delta;
      if (next < 0) return 0;
      if (next >= 5) {
        close();
        return cur;
      }
      return next;
    });
  };

  const shareRecap = async () => {
    const topLines = stats.topTracks
      .slice(0, 3)
      .map((x, i) => `${i + 1}. ${x.track.title} — ${x.track.artist}`)
      .join('\n');
    const message = `🎧 ${stats.title} (${stats.shortLabel}) в StevsMedia\n⏱ ${stats.totalMinutes} ${pluralRu(stats.totalMinutes, 'минута', 'минуты', 'минут')} · ${stats.totalPlays} ${pluralRu(stats.totalPlays, 'прослушивание', 'прослушивания', 'прослушиваний')}\n👑 Артист #1: ${stats.topArtist?.name || 'StevsMedia'}\n${topLines ? `\n🔥 Топ треков:\n${topLines}` : ''}\n\n#StevsMedia`;
    try {
      await Share.share({ message });
    } catch {
      showToast('Не удалось открыть меню отправки');
    }
  };

  const gradientColors: [string, string, string] =
    period === 'quarter'
      ? ['#251646', '#101222', '#07080d']
      : [hexToRgba(accentColor, 0.52), '#121018', '#07080d'];

  return (
    <Modal visible={Boolean(recapModalPeriod)} animationType="fade" presentationStyle="fullScreen" onRequestClose={close}>
      <View style={[styles.root, { paddingTop: Math.max(insets.top + 8, 16), paddingBottom: Math.max(insets.bottom + 16, 20) }]}>
        <LinearGradient colors={gradientColors} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />

        {/* Progress segments */}
        <View style={styles.progRow}>
          {[0, 1, 2, 3, 4].map((i) => (
            <View key={i} style={styles.progTrack}>
              <View
                style={[
                  styles.progFill,
                  {
                    width: i < slide ? '100%' : i === slide ? '100%' : '0%',
                    opacity: i <= slide ? 1 : 0,
                  },
                ]}
              />
            </View>
          ))}
        </View>

        {/* Top controls */}
        <View style={styles.head}>
          <View style={styles.periodRow}>
            {(
              [
                ['month', 'Месяц'],
                ['quarter', '3 мес.'],
                ['year', 'Год'],
              ] as [RecapPeriod, string][]
            ).map(([p, label]) => {
              const active = period === p;
              return (
                <Pressable
                  key={p}
                  onPress={() => {
                    setRecapModalPeriod(p);
                    setSlide(0);
                    setPaused(false);
                  }}
                  style={[styles.periodPill, active && styles.periodPillActive]}
                >
                  <Text numberOfLines={1} style={[styles.periodText, active && styles.periodTextActive]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.headActions}>
            <Pressable onPress={() => setPaused((v) => !v)} style={styles.circleBtn} hitSlop={8}>
              <AppIcon name={paused ? 'play' : 'pause'} size={15} color="#ffffff" />
            </Pressable>
            <Pressable onPress={close} style={styles.circleBtn} hitSlop={8}>
              <AppIcon name="close" size={17} color="#ffffff" />
            </Pressable>
          </View>
        </View>

        {/* Main Slide Stage */}
        <View style={styles.stage}>
          <View style={styles.tapOverlay}>
            <Pressable style={styles.tapHalf} onPress={() => step(-1)} />
            <Pressable style={styles.tapHalf} onPress={() => step(1)} />
          </View>

          {stats.isEmpty ? (
            <View style={styles.slideCenter}>
              <Text style={styles.kicker}>{stats.badge}</Text>
              <Text style={styles.bigTitle}>{stats.title}</Text>
              <Text style={styles.lead}>
                Послушай несколько треков или добавь любимые — и твои сторис-итоги появятся здесь автоматически.
              </Text>
            </View>
          ) : slide === 0 ? (
            <View style={styles.slideCenter}>
              <Text style={styles.kicker}>
                {stats.badge} · {stats.rangeLabel.toUpperCase()}
              </Text>
              <Text style={styles.bigTitle}>{stats.title}</Text>
              <Text style={[styles.hugeNum, { color: accentColor }]}>{stats.totalMinutes}</Text>
              <Text style={styles.numSub}>
                {pluralRu(stats.totalMinutes, 'минута музыки', 'минуты музыки', 'минут музыки')}
              </Text>
              <View style={styles.chipRow}>
                <View style={styles.pillChip}>
                  <Text style={styles.pillChipText}>
                    {stats.totalPlays} {pluralRu(stats.totalPlays, 'прослушивание', 'прослушивания', 'прослушиваний')}
                  </Text>
                </View>
                <View style={styles.pillChip}>
                  <Text style={styles.pillChipText}>
                    {stats.uniqueTracks} {pluralRu(stats.uniqueTracks, 'трек', 'трека', 'треков')}
                  </Text>
                </View>
              </View>
              <View style={[styles.vibeChip, { borderColor: hexToRgba(accentColor, 0.55) }]}>
                <Text style={styles.vibeText}>✦ Твой вайб: {stats.vibeTitle}</Text>
              </View>
            </View>
          ) : slide === 1 ? (
            <View style={styles.slideCenter}>
              <Text style={styles.kicker}>ГЛАВНЫЙ ТРЕК #1</Text>
              <View style={styles.coverBox}>
                {stats.topTrack?.track.cover ? (
                  <Image source={stats.topTrack.track.cover} style={styles.fullImg} />
                ) : (
                  <AppIcon name="music" size={64} color={theme.silver} />
                )}
              </View>
              <Text numberOfLines={2} style={styles.bigTitle}>
                {stats.topTrack?.track.title}
              </Text>
              <Text numberOfLines={1} style={styles.lead}>
                {stats.topTrack?.track.artist}
              </Text>
              <View style={styles.pillChip}>
                <Text style={styles.pillChipText}>
                  Прослушано: {stats.topTrack?.plays ?? 1}{' '}
                  {pluralRu(stats.topTrack?.plays ?? 1, 'раз', 'раза', 'раз')}
                </Text>
              </View>
            </View>
          ) : slide === 2 ? (
            <View style={styles.slideCenter}>
              <Text style={styles.kicker}>ТВОЙ ГЛАВНЫЙ ИСПОЛНИТЕЛЬ</Text>
              <View style={[styles.artistOrb, { borderColor: accentColor }]}>
                {stats.topArtist?.avatar ? (
                  <Image source={stats.topArtist.avatar} style={styles.fullImg} />
                ) : (
                  <Text style={styles.artistOrbLetter}>
                    {(stats.topArtist?.name || 'S').slice(0, 1).toUpperCase()}
                  </Text>
                )}
              </View>
              <Text style={styles.bigTitle}>{stats.topArtist?.name || 'StevsMedia'}</Text>
              <Text style={styles.lead}>
                {stats.topArtist?.sharePct ?? 100}% твоих прослушиваний · {stats.topGenre}
              </Text>
            </View>
          ) : slide === 3 ? (
            <View style={styles.slideListWrap}>
              <Text style={[styles.kicker, { textAlign: 'center' }]}>ТОП-5 ТРЕКОВ · {stats.shortLabel.toUpperCase()}</Text>
              <Text style={[styles.bigTitle, { textAlign: 'center', marginBottom: 14 }]}>На повторе</Text>
              {stats.topTracks.map((item, idx) => (
                <Pressable
                  key={item.track.id}
                  onPress={() => play(item.track, stats.topTracks.map((x) => x.track))}
                  style={styles.topRow}
                >
                  <Text style={[styles.rankNum, { color: accentColor }]}>{idx + 1}</Text>
                  <View style={styles.rowThumb}>
                    {item.track.cover ? <Image source={item.track.cover} style={styles.fullImg} /> : null}
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={styles.rowTitle}>
                      {item.track.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.rowArtist}>
                      {item.track.artist}
                    </Text>
                  </View>
                  <Text style={styles.rowPlays}>{item.plays}×</Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={styles.posterCard}>
              <View style={styles.posterTop}>
                <View style={styles.posterThumb}>
                  {stats.topTrack?.track.cover ? (
                    <Image source={stats.topTrack.track.cover} style={styles.fullImg} />
                  ) : (
                    <Text style={styles.artistOrbLetter}>SM</Text>
                  )}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.kicker, { color: accentColor }]}>{stats.badge}</Text>
                  <Text numberOfLines={1} style={styles.posterTitle}>
                    {stats.title}
                  </Text>
                  <Text numberOfLines={1} style={styles.posterUser}>
                    {stats.userName} · {stats.shortLabel}
                  </Text>
                </View>
              </View>

              <View style={styles.posterMetrics}>
                <View style={styles.posterBox}>
                  <Text style={styles.posterLbl}>МИНУТ</Text>
                  <Text style={styles.posterVal}>{stats.totalMinutes}</Text>
                </View>
                <View style={styles.posterBox}>
                  <Text style={styles.posterLbl}>АРТИСТ #1</Text>
                  <Text numberOfLines={1} style={styles.posterVal}>
                    {stats.topArtist?.name || '—'}
                  </Text>
                </View>
              </View>

              <View style={styles.posterList}>
                {stats.topTracks.slice(0, 5).map((item, idx) => (
                  <View key={item.track.id} style={styles.posterRow}>
                    <Text style={[styles.posterIdx, { color: accentColor }]}>{idx + 1}</Text>
                    <Text numberOfLines={1} style={styles.posterTrack}>
                      {item.track.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.posterArt}>
                      {item.track.artist.split(/,\s*/)[0]}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={styles.posterFoot}>
                <Text style={styles.posterBrand}>STEVSMEDIA</Text>
                <Text style={styles.posterBrand}>{stats.vibeTitle}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Bottom Action CTA */}
        <View style={styles.footer}>
          {slide === 1 && stats.topTrack ? (
            <Pressable
              onPress={() => {
                play(stats.topTrack!.track, stats.topTracks.map((x) => x.track));
                showToast(`Играет: ${stats.topTrack!.track.title}`);
              }}
              style={[styles.ctaBtn, { backgroundColor: accentColor }]}
            >
              <Text style={[styles.ctaText, { color: accentTextColor(accentColor) }]}>▶ Включить трек</Text>
            </Pressable>
          ) : slide === 2 && stats.topArtist ? (
            <Pressable
              onPress={() => {
                close();
                router.push(`/artist/${encodeURIComponent(stats.topArtist!.name)}` as never);
              }}
              style={styles.ctaGhost}
            >
              <Text style={styles.ctaGhostText}>Открыть исполнителя ›</Text>
            </Pressable>
          ) : slide === 4 && !stats.isEmpty ? (
            <Pressable onPress={() => void shareRecap()} style={[styles.ctaBtn, { backgroundColor: '#ffffff' }]}>
              <Text style={[styles.ctaText, { color: '#090a0e' }]}>Поделиться для сторис</Text>
            </Pressable>
          ) : (
            <Text style={styles.hint}>Нажми справа для следующего слайда · Сделай скриншот для сторис</Text>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#07080d', paddingHorizontal: 18 },
  progRow: { flexDirection: 'row', gap: 5, marginBottom: 12 },
  progTrack: { flex: 1, height: 3.5, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.24)', overflow: 'hidden' },
  progFill: { height: '100%', backgroundColor: '#ffffff', borderRadius: 99 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, zIndex: 10 },
  periodRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 999,
    padding: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    gap: 2,
  },
  periodPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  periodPillActive: { backgroundColor: '#ffffff' },
  periodText: { color: 'rgba(255,255,255,0.74)', fontSize: 11.5, fontWeight: '700' },
  periodTextActive: { color: '#090a0e' },
  headActions: { flexDirection: 'row', gap: 8 },
  circleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0,0,0,0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: { flex: 1, justifyContent: 'center', position: 'relative' },
  tapOverlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, flexDirection: 'row', zIndex: 1 },
  tapHalf: { flex: 1 },
  slideCenter: { alignItems: 'center', gap: 12, paddingHorizontal: 8, zIndex: 2 },
  slideListWrap: { width: '100%', gap: 8, zIndex: 3 },
  kicker: { color: 'rgba(255,255,255,0.76)', fontSize: 11, fontWeight: '800', letterSpacing: 1.1 },
  bigTitle: { color: '#ffffff', fontSize: 30, fontWeight: '900', textAlign: 'center', letterSpacing: -0.6 },
  lead: { color: 'rgba(232,236,246,0.82)', fontSize: 14.5, textAlign: 'center', lineHeight: 21 },
  hugeNum: { fontSize: 74, fontWeight: '900', lineHeight: 80, letterSpacing: -2 },
  numSub: { color: 'rgba(255,255,255,0.82)', fontSize: 15, fontWeight: '700', marginTop: -8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 6 },
  pillChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  pillChipText: { color: '#f4f6fb', fontSize: 12.5, fontWeight: '700' },
  vibeChip: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
  },
  vibeText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  coverBox: {
    width: 220,
    height: 220,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#1b1d26',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  artistOrb: {
    width: 200,
    height: 200,
    borderRadius: 100,
    overflow: 'hidden',
    backgroundColor: '#1b1d26',
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  artistOrbLetter: { color: '#ffffff', fontSize: 48, fontWeight: '900' },
  fullImg: { width: '100%', height: '100%' },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 9,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  rankNum: { width: 20, textAlign: 'center', fontSize: 15, fontWeight: '900' },
  rowThumb: { width: 42, height: 42, borderRadius: 8, overflow: 'hidden', backgroundColor: '#222530' },
  rowTitle: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  rowArtist: { color: 'rgba(220,224,238,0.72)', fontSize: 12, marginTop: 1 },
  rowPlays: { color: 'rgba(255,255,255,0.72)', fontSize: 12, fontWeight: '700' },
  posterCard: {
    width: '100%',
    padding: 18,
    borderRadius: 22,
    backgroundColor: 'rgba(18,20,28,0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    gap: 14,
    zIndex: 3,
  },
  posterTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  posterThumb: {
    width: 66,
    height: 66,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#222532',
    alignItems: 'center',
    justifyContent: 'center',
  },
  posterTitle: { color: '#ffffff', fontSize: 20, fontWeight: '900', marginTop: 2 },
  posterUser: { color: 'rgba(220,224,238,0.74)', fontSize: 12.5, marginTop: 2 },
  posterMetrics: { flexDirection: 'row', gap: 10 },
  posterBox: {
    flex: 1,
    padding: 11,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  posterLbl: { color: 'rgba(210,214,228,0.68)', fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  posterVal: { color: '#ffffff', fontSize: 17, fontWeight: '900', marginTop: 3 },
  posterList: { gap: 7 },
  posterRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  posterIdx: { width: 18, fontSize: 12, fontWeight: '900' },
  posterTrack: { flex: 1, color: '#ffffff', fontSize: 13, fontWeight: '700' },
  posterArt: { color: 'rgba(210,214,228,0.68)', fontSize: 11.5, maxWidth: 100 },
  posterFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  posterBrand: { color: 'rgba(255,255,255,0.65)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 },
  footer: { paddingTop: 10, alignItems: 'center', zIndex: 10 },
  ctaBtn: {
    width: '100%',
    height: 46,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: { fontSize: 14, fontWeight: '800' },
  ctaGhost: {
    width: '100%',
    height: 46,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  ctaGhostText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  hint: { color: 'rgba(255,255,255,0.58)', fontSize: 11.5, textAlign: 'center' },
});
