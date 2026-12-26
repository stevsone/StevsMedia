import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Linking, Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { TrackRow } from '../../components/TrackRow';
import { AppIcon } from '../../components/Icons';
import { ArtistSocialLink, getArtistAvatar, getArtistProfile, getGroupedAlbums, MusicTrack } from '../../src/data/tracks';

const SOCIAL_COLORS: Record<ArtistSocialLink['id'], string> = {
  spotify: '#1ed760',
  youtube: '#ff3d3d',
  instagram: '#f472b6',
  soundcloud: '#ff6b2b',
  x: '#e5e7eb',
  tiktok: '#25f4ee',
};

function openArtistSocial(url: string) {
  if (!/^https:\/\//i.test(url)) return;
  Linking.openURL(url).catch(() => {});
}
import { useMusic } from '../../src/providers/MusicProvider';
import { fetchGlobalArtist, GlobalArtistDetail } from '../../src/services/globalMusic';
import {
  accentTextColor,
  albumCountLabel,
  formatCompactListeners,
  formattedMetric,
  pluralizeListeners,
  theme,
  trackCountLabel,
} from '../../src/theme';

export default function ArtistDetailScreen() {
  const insets = useSafeAreaInsets();
  const { name, gid } = useLocalSearchParams<{ name: string; gid?: string }>();
  const artistName = decodeURIComponent(String(name || '')).trim();
  const globalArtistId = gid ? decodeURIComponent(String(gid)).trim() : '';

  const {
    allTracks,
    registerGlobalTracks,
    ecoApiUrl,
    current,
    playing,
    favorites,
    playlists,
    followedArtists,
    shuffleMode,
    accentColor,
    play,
    toggle,
    cycleShuffle,
    toggleFavorite,
    toggleFollowArtist,
    addToPlaylist,
    addToQueue,
    getArtistListeners,
    getTrackPlays,
    setPlayerSheetOpen,
    offlineTrackIds,
    toggleOfflineCollection,
  } = useMusic();

  const [showAllTracks, setShowAllTracks] = useState(false);
  const [pickTrack, setPickTrack] = useState<MusicTrack | null>(null);
  const [verifiedModalOpen, setVerifiedModalOpen] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [globalDetail, setGlobalDetail] = useState<GlobalArtistDetail | null>(null);
  const [globalLoading, setGlobalLoading] = useState(false);

  const profile = useMemo(() => getArtistProfile(artistName), [artistName]);
  const localAvatar = useMemo(() => getArtistAvatar(artistName, allTracks), [artistName, allTracks]);

  const localArtistTracks = useMemo(() => {
    const target = artistName.toLowerCase();
    return allTracks.filter(
      (t) =>
        t.style !== 'Global Catalog' &&
        t.artist
          .split(/,\s*/)
          .map((a) => a.trim().toLowerCase())
          .includes(target)
    );
  }, [allTracks, artistName]);

  const shouldLoadGlobal = Boolean(globalArtistId || (!profile && localArtistTracks.length === 0));

  useEffect(() => {
    if (!shouldLoadGlobal || !artistName) {
      setGlobalDetail(null);
      setGlobalLoading(false);
      return;
    }
    let active = true;
    setGlobalLoading(true);
    void fetchGlobalArtist({ id: globalArtistId || undefined, name: artistName }, ecoApiUrl)
      .then((res) => {
        if (!active) return;
        setGlobalDetail(res);
        if (res?.topTracks?.length) registerGlobalTracks(res.topTracks);
      })
      .finally(() => {
        if (active) setGlobalLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shouldLoadGlobal, globalArtistId, artistName, ecoApiUrl, registerGlobalTracks]);

  const avatar = useMemo(
    () => (globalDetail?.artist?.avatar ? { uri: globalDetail.artist.avatar } : localAvatar),
    [globalDetail, localAvatar]
  );

  const artistTracks = useMemo(
    () => (globalDetail?.topTracks?.length ? globalDetail.topTracks : localArtistTracks),
    [globalDetail, localArtistTracks]
  );

  const popularTracks = useMemo(
    () =>
      globalDetail?.topTracks?.length
        ? globalDetail.topTracks
        : [...artistTracks].sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0)),
    [globalDetail, artistTracks]
  );

  const albums = useMemo(() => {
    if (globalDetail?.albums?.length) {
      return globalDetail.albums.map((al) => ({
        releaseKey: `dz-album:${al.id}`,
        title: al.title,
        artist: al.artist || artistName,
        year: al.year || 2025,
        cover: al.cover ? { uri: al.cover } : undefined,
        color: '#1d2029',
        tracks: [] as MusicTrack[],
        isAlbum: al.recordType === 'album',
      }));
    }
    return getGroupedAlbums(artistTracks);
  }, [globalDetail, artistTracks, artistName]);
  const visibleTracks = showAllTracks ? popularTracks : popularTracks.slice(0, 5);
  const listeners = globalDetail?.artist?.monthlyListeners || getArtistListeners(artistName);
  const isFollowing = followedArtists.includes(artistName);
  const isPlayingArtist = Boolean(current && artistTracks.some((t) => t.id === current.id));
  const allOffline =
    popularTracks.length > 0 && popularTracks.every((t) => offlineTrackIds.includes(t.id));

  const onMainPlay = () => {
    if (!popularTracks.length) return;
    if (isPlayingArtist) toggle();
    else play(popularTracks[0], popularTracks);
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Full-Bleed Gothic Moonlit Fog Banner Hero */}
        <View style={[styles.heroStage, { paddingTop: Math.max(insets.top + 8, 16) }]}>
          {profile?.banner ? (
            <Image source={profile.banner} style={styles.bannerBg} />
          ) : avatar ? (
            <Image source={avatar} style={[styles.bannerBg, { opacity: 0.4 }]} />
          ) : null}

          <LinearGradient
            colors={['rgba(8,9,12,0.35)', 'rgba(8,9,12,0.62)', 'rgba(8,9,12,0.96)', theme.bg]}
            locations={[0, 0.45, 0.85, 1]}
            style={StyleSheet.absoluteFill}
          />

          <View style={styles.navBar}>
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)' as never))} style={styles.backBtn} hitSlop={10}>
              <AppIcon name="back" size={20} color="#ffffff" />
            </Pressable>
            <Pressable
              onPress={() => void Share.share({ message: `${artistName} — StevsMedia` })}
              style={styles.backBtn}
              hitSlop={10}
            >
              <AppIcon name="share" size={18} color="#ffffff" />
            </Pressable>
          </View>

          <View style={styles.heroIdentity}>
            <View style={styles.avatarRing}>
              {avatar ? (
                <Image source={avatar} style={styles.coverImg} />
              ) : (
                <Text style={styles.avatarInitial}>{artistName.slice(0, 2).toUpperCase()}</Text>
              )}
            </View>
            <Text style={styles.artistTitle}>{artistName}</Text>

            <Pressable
              onPress={() => setVerifiedModalOpen(true)}
              style={({ pressed }) => [styles.verifiedRow, pressed && { opacity: 0.72 }]}
            >
              <AppIcon name="verified" size={17} color={theme.verifiedGreen} />
              <Text style={styles.verifiedText}>Подтверждено StevsMedia</Text>
            </Pressable>

            <Text style={styles.listenersText}>
              {formatCompactListeners(listeners)} слушателей за месяц · {trackCountLabel(artistTracks.length)}
            </Text>
          </View>
        </View>

        {/* Action Toolbar */}
        <View style={styles.actionRow}>
          <Pressable
            onPress={() => toggleFollowArtist(artistName)}
            style={[
              styles.followBtn,
              isFollowing && { borderColor: 'rgba(255,255,255,0.45)', backgroundColor: 'rgba(255,255,255,0.1)' },
            ]}
          >
            <Text style={styles.followBtnText}>
              {isFollowing ? 'Уже подписаны' : 'Подписаться'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => void toggleOfflineCollection(popularTracks)}
            style={[styles.iconCircle, allOffline && { borderColor: accentColor }]}
            accessibilityLabel={allOffline ? 'Удалить офлайн-копии' : 'Скачать треки исполнителя офлайн'}
          >
            <AppIcon
              name={allOffline ? 'download-circle-filled' : 'download-circle'}
              size={21}
              color={allOffline ? accentColor : theme.white}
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
              color={shuffleMode > 0 ? accentColor : theme.white}
            />
          </Pressable>

          <Pressable
            onPress={onMainPlay}
            style={[styles.playCircle, { backgroundColor: accentColor }]}
          >
            <AppIcon
              name={isPlayingArtist && playing ? 'pause' : 'play'}
              size={22}
              color={accentTextColor(accentColor)}
            />
          </Pressable>
        </View>

        {/* Popular Tracks */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Популярные треки</Text>
            {popularTracks.length > 5 && (
              <Pressable onPress={() => setShowAllTracks((v) => !v)} hitSlop={8}>
                <Text style={styles.toggleMore}>{showAllTracks ? 'Свернуть' : 'Ещё'}</Text>
              </Pressable>
            )}
          </View>

          {globalLoading && popularTracks.length === 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 18 }}>
              <ActivityIndicator size="small" color="#ffffff" />
              <Text style={{ color: theme.muted, fontSize: 13.5 }}>Загружаем треки из мирового каталога…</Text>
            </View>
          )}

          {visibleTracks.map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              index={idx}
              active={current?.id === track.id}
              playing={playing}
              plays={getTrackPlays(track.id)}
              favorite={favorites.includes(track.id)}
              onPlay={() => play(track, popularTracks)}
              onFavorite={() => toggleFavorite(track.id)}
              onAddPlaylist={() => setPickTrack(track)}
              onAddQueue={() => addToQueue(track)}
            />
          ))}
        </View>

        {/* Discography sorted by year */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Дискография</Text>
            <Pressable
              onPress={() => router.push(`/discography/${encodeURIComponent(artistName)}` as never)}
              hitSlop={8}
            >
              <Text style={styles.toggleMore}>Показать все ({albums.length})</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.releaseRail}>
            {albums.map((alb) => (
              <Pressable
                key={alb.releaseKey}
                onPress={() => router.push(`/release/${encodeURIComponent(alb.releaseKey)}` as never)}
                style={({ pressed }) => [styles.releaseCard, pressed && { opacity: 0.74 }]}
              >
                <View style={[styles.releaseCover, { backgroundColor: alb.color }]}>
                  {alb.cover ? <Image source={alb.cover} style={styles.coverImg} /> : null}
                </View>
                <Text numberOfLines={1} style={styles.releaseTitle}>
                  {alb.title}
                </Text>
                <Text numberOfLines={1} style={styles.releaseSub}>
                  {alb.year} · {alb.isAlbum ? (alb.tracks.length > 0 ? `Альбом · ${alb.tracks.length} тр.` : 'Альбом') : 'Сингл'}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Related Artists from Global Aggregator */}
        {Boolean(globalDetail?.related?.length) && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { marginBottom: 12 }]}>Поклонникам также нравится</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.releaseRail}>
              {globalDetail!.related.map((rel) => (
                <Pressable
                  key={rel.id}
                  onPress={() =>
                    router.push(
                      `/artist/${encodeURIComponent(rel.name)}?gid=${encodeURIComponent(rel.id)}` as never
                    )
                  }
                  style={({ pressed }) => [{ width: 112, alignItems: 'center' }, pressed && { opacity: 0.75 }]}
                >
                  <View
                    style={{
                      width: 104,
                      height: 104,
                      borderRadius: 52,
                      overflow: 'hidden',
                      backgroundColor: '#1d1f26',
                      marginBottom: 8,
                    }}
                  >
                    {rel.avatar ? <Image source={{ uri: rel.avatar }} style={styles.coverImg} /> : null}
                  </View>
                  <Text numberOfLines={1} style={[styles.releaseTitle, { textAlign: 'center' }]}>
                    {rel.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {/* «Об исполнителе» Atmospheric Fog Card */}
        {profile && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { marginBottom: 12 }]}>Об исполнителе</Text>
            <Pressable
              onPress={() => setAboutModalOpen(true)}
              style={({ pressed }) => [styles.aboutCard, pressed && { opacity: 0.85 }]}
            >
              <Image source={profile.banner} style={styles.aboutBg} />
              <LinearGradient
                colors={['rgba(8,9,12,0.18)', 'rgba(8,9,12,0.72)', 'rgba(8,9,12,0.95)']}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.aboutTopBadge}>
                <AppIcon name="verified" size={15} color={theme.verifiedGreen} />
                <Text style={styles.aboutTopText}>ПОДТВЕРЖДЁННЫЙ ПРОФИЛЬ</Text>
              </View>
              <View>
                <Text style={styles.aboutListeners}>
                  {formattedMetric(listeners)} {pluralizeListeners(listeners)} за месяц
                </Text>
                <Text numberOfLines={3} style={styles.aboutBio}>
                  {profile.bio}
                </Text>
              </View>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* Floating Mini-Dock on stack screens */}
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

      {/* Verified Badges Modal (matches Desktop «Значки исполнителя») */}
      <Modal visible={verifiedModalOpen} transparent animationType="fade" onRequestClose={() => setVerifiedModalOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setVerifiedModalOpen(false)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Значки исполнителя</Text>
              <Pressable onPress={() => setVerifiedModalOpen(false)} style={styles.modalCloseBtn}>
                <AppIcon name="close" size={18} color={theme.white} />
              </Pressable>
            </View>
            <View style={styles.verifiedInfoCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <AppIcon name="verified" size={19} color={theme.verifiedGreen} />
                <Text style={styles.verifiedInfoTitle}>Подтверждено StevsMedia</Text>
              </View>
              <Text style={styles.verifiedInfoBody}>
                Согласно требованиям StevsMedia у этого исполнителя достаточно активных поклонников, чтобы подтвердить подлинность профиля.
              </Text>
            </View>
            {profile?.socials && profile.socials.length > 0 && (
              <View style={styles.socialsBox}>
                <Text style={styles.socialsTitle}>ОФИЦИАЛЬНЫЕ ПЛОЩАДКИ</Text>
                <View style={styles.socialsWrap}>
                  {profile.socials.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => openArtistSocial(item.url)}
                      style={({ pressed }) => [styles.socialChip, pressed && { opacity: 0.72 }]}
                    >
                      <View style={[styles.socialDot, { backgroundColor: SOCIAL_COLORS[item.id] }]} />
                      <Text style={styles.socialChipText}>{item.label}</Text>
                      <Text style={styles.socialExt}>↗</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
            {profile && (
              <View style={styles.factsBox}>
                <Text style={styles.factLine}>
                  • Выпускает музыку с {profile.since} года ({profile.albumsCount >= 50 ? 'более 100 релизов' : `${profile.albumsCount}+ релизов`}).
                </Text>
                <Text style={styles.factLine}>• {profile.playlistsNote}</Text>
                <Text style={styles.factLine}>• {profile.concertsNote}</Text>
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* About Artist Full Bio Modal */}
      <Modal visible={aboutModalOpen} transparent animationType="slide" onRequestClose={() => setAboutModalOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setAboutModalOpen(false)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{artistName}</Text>
              <Pressable onPress={() => setAboutModalOpen(false)} style={styles.modalCloseBtn}>
                <AppIcon name="close" size={18} color={theme.white} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
              {profile?.banner && <Image source={profile.banner} style={styles.modalBanner} />}
              <Text style={styles.aboutModalStat}>
                {formattedMetric(listeners)} слушателей за месяц
              </Text>
              <Text style={styles.aboutModalBody}>{profile?.bio}</Text>
              {profile?.socials && profile.socials.length > 0 && (
                <View style={[styles.socialsBox, { marginTop: 16, marginBottom: 0 }]}>
                  <Text style={styles.socialsTitle}>ОФИЦИАЛЬНЫЕ ССЫЛКИ</Text>
                  <View style={styles.socialsWrap}>
                    {profile.socials.map((item) => (
                      <Pressable
                        key={item.id}
                        onPress={() => openArtistSocial(item.url)}
                        style={({ pressed }) => [styles.socialChip, pressed && { opacity: 0.72 }]}
                      >
                        <View style={[styles.socialDot, { backgroundColor: SOCIAL_COLORS[item.id] }]} />
                        <Text style={styles.socialChipText}>{item.label}</Text>
                        <Text style={styles.socialExt}>↗</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Add to Playlist Modal */}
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
  heroStage: {
    minHeight: 300,
    paddingHorizontal: 16,
    paddingBottom: 18,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  bannerBg: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(10, 11, 15, 0.68)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIdentity: {
    alignItems: 'flex-start',
  },
  avatarRing: {
    width: 108,
    height: 108,
    borderRadius: 54,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.25)',
    backgroundColor: '#1a1c22',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarInitial: { color: '#fff', fontSize: 30, fontWeight: '900' },
  artistTitle: {
    color: '#ffffff',
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: -1,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  verifiedText: {
    color: theme.platinum,
    fontSize: 13,
    fontWeight: '700',
  },
  listenersText: {
    color: theme.muted,
    fontSize: 13,
    marginTop: 6,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    marginBottom: 18,
  },
  followBtn: {
    height: 36,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  followBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
  },
  section: {
    paddingHorizontal: 16,
    marginBottom: 26,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  sectionMeta: {
    color: theme.muted,
    fontSize: 12.5,
    fontWeight: '600',
  },
  toggleMore: {
    color: theme.silver,
    fontSize: 13,
    fontWeight: '700',
  },
  releaseRail: {
    gap: 12,
    paddingRight: 8,
  },
  releaseCard: {
    width: 148,
  },
  releaseCover: {
    width: 148,
    height: 148,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    marginBottom: 7,
  },
  releaseTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  releaseSub: {
    color: theme.muted,
    fontSize: 12,
    marginTop: 2,
  },
  aboutCard: {
    height: 220,
    borderRadius: 16,
    overflow: 'hidden',
    padding: 16,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  aboutBg: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  aboutTopBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(8,9,12,0.68)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  aboutTopText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  aboutListeners: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
  },
  aboutBio: {
    color: 'rgba(232,235,244,0.85)',
    fontSize: 13,
    lineHeight: 18,
  },
  coverImg: { width: '100%', height: '100%' },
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
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: { color: '#ffffff', fontSize: 19, fontWeight: '800' },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSub: { color: theme.muted, fontSize: 13, marginBottom: 12 },
  modalEmpty: { color: theme.muted, fontSize: 13.5, paddingVertical: 12 },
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
  verifiedInfoCard: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 14,
  },
  verifiedInfoTitle: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  verifiedInfoBody: { color: theme.silver, fontSize: 13, lineHeight: 19 },
  factsBox: { gap: 8 },
  factLine: { color: theme.muted, fontSize: 13, lineHeight: 19 },
  modalBanner: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    marginBottom: 14,
  },
  aboutModalStat: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 8,
  },
  aboutModalBody: {
    color: theme.silver,
    fontSize: 13.5,
    lineHeight: 20,
  },
  socialsBox: {
    marginBottom: 14,
  },
  socialsTitle: {
    color: theme.muted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  socialsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  socialChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  socialDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  socialChipText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
  socialExt: {
    color: theme.muted,
    fontSize: 11.5,
  },
});
