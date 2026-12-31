import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  artistNames,
  FAVORITES_COVER,
  getArtistAvatar,
  getGroupedAlbums,
  RELEASE_RADAR_COVER,
  RELEASE_RADAR_ID,
  WEEKLY_COVER,
  WEEKLY_DISCOVERIES_ID,
} from '../../src/data/tracks';
import { TrackRow } from '../../components/TrackRow';
import { AppIcon } from '../../components/Icons';
import { useMusic } from '../../src/providers/MusicProvider';
import { accentTextColor, theme, trackCountLabel } from '../../src/theme';

type TabKind = 'all' | 'playlists' | 'uploads' | 'artists' | 'albums' | 'favorites';

export default function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const {
    current,
    playing,
    favorites,
    playlists,
    savedReleaseKeys,
    followedArtists,
    shuffleMode,
    accentColor,
    play,
    cycleShuffle,
    toggleFavorite,
    addToQueue,
    allTracks,
    allSearchableTracks,
    localProfile,
    setProfileDrawerOpen,
    setCreateSheetOpen,
    offlineTrackIds,
    toggleOfflineCollection,
    weeklyTracks,
    radarTracks,
    explicitEnabled,
    uploadedTracks,
    importAudio,
    removeLocalTrack,
  } = useMusic();

  const [tab, setTab] = useState<TabKind>('all');
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState('');

  const favTracks = useMemo(
    () => allSearchableTracks.filter((t) => favorites.includes(t.id) && (explicitEnabled || !t.explicit)),
    [allSearchableTracks, favorites, explicitEnabled]
  );

  const allFavOffline =
    favTracks.length > 0 && favTracks.every((t) => offlineTrackIds.includes(t.id));
  const allAlbums = useMemo(() => getGroupedAlbums(allTracks), [allTracks]);
  const savedAlbums = useMemo(
    () => allAlbums.filter((a) => savedReleaseKeys.includes(a.releaseKey)),
    [allAlbums, savedReleaseKeys]
  );

  const q = query.trim().toLowerCase();

  const libraryArtists = useMemo(() => {
    const set = new Set<string>([...followedArtists, ...artistNames.slice(0, 6)]);
    return [...set].filter((n) => !q || n.toLowerCase().includes(q));
  }, [followedArtists, q]);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top + 8, 16) }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Spotify Mobile Header: Avatar + Моя медиатека + Search + Plus */}
      <View style={styles.topbar}>
        <Pressable onPress={() => setProfileDrawerOpen(true)} style={styles.avatarBtn}>
          <Image
            source={localProfile?.avatar ? { uri: localProfile.avatar } : WEEKLY_COVER}
            style={styles.avatarImg}
          />
        </Pressable>
        <Text style={styles.pageTitle}>Моя медиатека</Text>
        <View style={styles.topActions}>
          <Pressable onPress={() => setShowSearch((v) => !v)} style={styles.iconActionBtn} hitSlop={8}>
            <AppIcon name="search" size={22} color={showSearch ? accentColor : theme.white} />
          </Pressable>
          <Pressable onPress={() => setCreateSheetOpen(true)} style={styles.iconActionBtn} hitSlop={8}>
            <AppIcon name="plus" size={25} color={theme.white} />
          </Pressable>
        </View>
      </View>

      {/* Filter Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
        {(
          [
            ['all', 'Все'],
            ['playlists', 'Плейлисты'],
            ['uploads', `Загруженные (${uploadedTracks.length})`],
            ['artists', 'Исполнители'],
            ['albums', 'Альбомы'],
            ['favorites', `Любимые (${favTracks.length})`],
          ] as [TabKind, string][]
        ).map(([id, label]) => {
          const active = tab === id;
          return (
            <Pressable
              key={id}
              onPress={() => setTab(id)}
              style={[styles.filterChip, active && { backgroundColor: accentColor, borderColor: accentColor }]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  active && { color: accentTextColor(accentColor), fontWeight: '800' },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {showSearch && (
        <View style={styles.searchWrap}>
          <AppIcon name="search" size={18} color={theme.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Фильтр в медиатеке…"
            placeholderTextColor={theme.dim}
            autoFocus
            style={styles.searchInput}
          />
          {Boolean(query) && (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <AppIcon name="close" size={16} color={theme.muted} />
            </Pressable>
          )}
        </View>
      )}

      {/* Uploaded Tracks Dedicated View */}
      {tab === 'uploads' ? (
        <View>
          <View style={styles.favHero}>
            <LinearGradient colors={['#0ea5e9', '#2563eb', '#1e1b4b']} style={styles.favCover}>
              <AppIcon name="download-circle" size={44} color="#ffffff" />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>ЛОКАЛЬНЫЕ ФАЙЛЫ</Text>
              <Text style={styles.favTitle}>Загруженные треки</Text>
              <Text style={styles.itemSub}>{trackCountLabel(uploadedTracks.length)} · Офлайн на устройстве</Text>
            </View>
          </View>

          <View style={styles.favToolbar}>
            <Pressable
              onPress={() => uploadedTracks[0] && play(uploadedTracks[0], uploadedTracks)}
              style={[styles.bigPlayBtn, { backgroundColor: accentColor }]}
            >
              <AppIcon name="play" size={21} color={accentTextColor(accentColor)} />
            </Pressable>
            <Pressable
              onPress={() => void importAudio()}
              style={[styles.toolBtn, { borderColor: accentColor }]}
            >
              <AppIcon name="plus" size={17} color={accentColor} />
              <Text style={[styles.toolText, { color: accentColor }]}>Загрузить трек</Text>
            </Pressable>
          </View>

          {uploadedTracks.length ? (
            uploadedTracks
              .filter((t) => !q || `${t.title} ${t.artist}`.toLowerCase().includes(q))
              .map((track, i) => (
                <View key={track.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <TrackRow
                      track={track}
                      index={i}
                      active={current?.id === track.id}
                      playing={playing}
                      onPlay={() => play(track, uploadedTracks)}
                      favorite={favorites.includes(track.id)}
                      onFavorite={() => toggleFavorite(track.id)}
                      onAddQueue={() => addToQueue(track)}
                    />
                  </View>
                  <Pressable onPress={() => void removeLocalTrack(track.id)} hitSlop={8} style={{ paddingHorizontal: 10 }}>
                    <AppIcon name="close" size={16} color={theme.muted} />
                  </Pressable>
                </View>
              ))
          ) : (
            <Text style={styles.empty}>
              Нажми «Загрузить трек» и выбери любые MP3, WAV, FLAC или M4A файлы с телефона — они останутся здесь и будут играть без интернета.
            </Text>
          )}
        </View>
      ) : tab === 'favorites' ? (
        <View>
          <View style={styles.favHero}>
            <View style={[styles.favCover, { backgroundColor: '#0e1015', overflow: 'hidden' }]}>
              <Image source={FAVORITES_COVER} style={styles.coverImg} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>ПЛЕЙЛИСТ</Text>
              <Text style={styles.favTitle}>Любимые треки</Text>
              <Text style={styles.itemSub}>{trackCountLabel(favTracks.length)} · StevsMedia</Text>
            </View>
          </View>

          <View style={styles.favToolbar}>
            <Pressable
              onPress={() => favTracks[0] && play(favTracks[0], favTracks)}
              style={[styles.bigPlayBtn, { backgroundColor: accentColor }]}
            >
              <AppIcon name="play" size={21} color={accentTextColor(accentColor)} />
            </Pressable>
            <Pressable
              onPress={cycleShuffle}
              style={[styles.toolBtn, shuffleMode > 0 && { borderColor: accentColor }]}
            >
              <AppIcon name="shuffle" size={17} color={shuffleMode > 0 ? accentColor : theme.white} />
              <Text style={[styles.toolText, shuffleMode > 0 && { color: accentColor }]}>
                {shuffleMode === 2 ? 'Smart Shuffle' : 'Перемешать'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void toggleOfflineCollection(favTracks)}
              style={[styles.toolBtn, allFavOffline && { borderColor: accentColor }]}
            >
              <AppIcon
                name={allFavOffline ? 'download-circle-filled' : 'download-circle'}
                size={18}
                color={allFavOffline ? accentColor : theme.white}
              />
              <Text style={[styles.toolText, allFavOffline && { color: accentColor }]}>
                {allFavOffline ? 'Офлайн' : 'Скачать'}
              </Text>
            </Pressable>
          </View>

          {favTracks.length ? (
            favTracks
              .filter((t) => !q || `${t.title} ${t.artist}`.toLowerCase().includes(q))
              .map((track, i) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={i}
                  active={current?.id === track.id}
                  playing={playing}
                  onPlay={() => play(track, favTracks)}
                  favorite
                  onFavorite={() => toggleFavorite(track.id)}
                  onAddQueue={() => addToQueue(track)}
                />
              ))
          ) : (
            <Text style={styles.empty}>
              Пока 0 любимых треков. Нажми на «＋» рядом с любым треком — он появится здесь.
            </Text>
          )}
        </View>
      ) : (
        <View style={styles.listSection}>
          {/* Liked Songs Pinned Row (Hidden when 0 favorites!) */}
          {(tab === 'all' || tab === 'playlists') && favTracks.length > 0 && (!q || 'любимые треки'.includes(q)) && (
            <Pressable
              onPress={() => setTab('favorites')}
              style={({ pressed }) => [styles.itemRow, pressed && styles.pressed]}
            >
              <View style={[styles.itemThumb, { backgroundColor: '#0e1015' }]}>
                <Image source={FAVORITES_COVER} style={styles.coverImg} />
              </View>
              <View style={styles.itemInfo}>
                <Text style={styles.itemTitle}>Любимые треки</Text>
                <Text style={styles.itemSub}>Плейлист · {trackCountLabel(favTracks.length)}</Text>
              </View>
            </Pressable>
          )}

          {/* Uploaded Local Tracks Pinned Row */}
          {(tab === 'all' || tab === 'playlists') && (!q || 'загруженные треки'.includes(q)) && (
            <Pressable
              onPress={() => setTab('uploads')}
              style={({ pressed }) => [styles.itemRow, pressed && styles.pressed]}
            >
              <LinearGradient colors={['#0ea5e9', '#2563eb', '#1e1b4b']} style={styles.itemThumb}>
                <AppIcon name="download-circle" size={24} color="#ffffff" />
              </LinearGradient>
              <View style={styles.itemInfo}>
                <Text style={styles.itemTitle}>Загруженные треки</Text>
                <Text style={styles.itemSub}>Локальные файлы · {trackCountLabel(uploadedTracks.length)}</Text>
              </View>
            </Pressable>
          )}

          {/* Weekly Discoveries (Porsche GT3RS) Pinned Row */}
          {(tab === 'all' || tab === 'playlists') && (!q || 'открытия недели'.includes(q)) && (
            <Pressable
              onPress={() => router.push(`/playlist/${WEEKLY_DISCOVERIES_ID}` as never)}
              style={({ pressed }) => [styles.itemRow, pressed && styles.pressed]}
            >
              <View style={styles.itemThumb}>
                <Image source={WEEKLY_COVER} style={styles.coverImg} />
              </View>
              <View style={styles.itemInfo}>
                <Text style={styles.itemTitle}>Открытия недели</Text>
                <Text style={styles.itemSub}>Плейлист · StevsMedia · {trackCountLabel(weeklyTracks.length)}</Text>
              </View>
            </Pressable>
          )}

          {/* Release Radar Pinned Row */}
          {(tab === 'all' || tab === 'playlists') && (!q || 'радар новинок'.includes(q)) && (
            <Pressable
              onPress={() => router.push(`/playlist/${RELEASE_RADAR_ID}` as never)}
              style={({ pressed }) => [styles.itemRow, pressed && styles.pressed]}
            >
              <View style={styles.itemThumb}>
                <Image source={RELEASE_RADAR_COVER} style={styles.coverImg} />
              </View>
              <View style={styles.itemInfo}>
                <Text style={styles.itemTitle}>Радар новинок</Text>
                <Text style={styles.itemSub}>Плейлист · StevsMedia · {trackCountLabel(radarTracks.length)} · по средам</Text>
              </View>
            </Pressable>
          )}

          {/* User & Synced Bot Playlists */}
          {(tab === 'all' || tab === 'playlists') &&
            playlists
              .filter((p) => !q || p.name.toLowerCase().includes(q))
              .map((pl) => {
                const rawArr = Array.isArray(pl.tracks) ? pl.tracks : [];
                const firstRaw = rawArr[0] as Record<string, unknown> | undefined;
                const firstCatalog = allSearchableTracks.find((t) => pl.trackIds.includes(t.id));
                const rawThumb = String(firstRaw?.thumbUrl || firstRaw?.cover || '');
                const coverSource = firstCatalog?.cover || (rawThumb ? { uri: rawThumb } : undefined);
                const count = Math.max(pl.trackIds.length, rawArr.length);
                return (
                  <Pressable
                    key={pl.id}
                    onPress={() => router.push(`/playlist/${encodeURIComponent(pl.id)}` as never)}
                    style={({ pressed }) => [styles.itemRow, pressed && styles.pressed]}
                  >
                    <View style={[styles.itemThumb, { backgroundColor: firstCatalog?.color || '#22242c' }]}>
                      {coverSource ? (
                        <Image source={coverSource} style={styles.coverImg} />
                      ) : (
                        <AppIcon name="music" size={24} color={theme.silver} />
                      )}
                    </View>
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemTitle}>{pl.name}</Text>
                      <Text style={styles.itemSub}>
                        {pl.isBot ? 'Telegram · ' : ''}Плейлист · {trackCountLabel(count)}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}

          {/* Artists */}
          {(tab === 'all' || tab === 'artists') &&
            libraryArtists.map((name) => {
              const avatar = getArtistAvatar(name, allTracks);
              const isFollowed = followedArtists.includes(name);
              return (
                <Pressable
                  key={`art-${name}`}
                  onPress={() => router.push(`/artist/${encodeURIComponent(name)}` as never)}
                  style={({ pressed }) => [styles.itemRow, pressed && styles.pressed]}
                >
                  <View style={styles.artistThumb}>
                    {avatar ? (
                      <Image source={avatar} style={styles.coverImg} />
                    ) : (
                      <Text style={styles.thumbInitial}>{name.slice(0, 1).toUpperCase()}</Text>
                    )}
                  </View>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemTitle}>{name}</Text>
                    <Text style={styles.itemSub}>
                      Исполнитель{isFollowed ? ' · Вы подписаны' : ''}
                    </Text>
                  </View>
                </Pressable>
              );
            })}

          {/* Saved Albums / Discography Albums */}
          {(tab === 'all' || tab === 'albums') &&
            (savedAlbums.length ? savedAlbums : tab === 'albums' ? allAlbums.slice(0, 16) : [])
              .filter((a) => !q || `${a.title} ${a.artist}`.toLowerCase().includes(q))
              .map((alb) => (
                <Pressable
                  key={alb.releaseKey}
                  onPress={() => router.push(`/release/${encodeURIComponent(alb.releaseKey)}` as never)}
                  style={({ pressed }) => [styles.itemRow, pressed && styles.pressed]}
                >
                  <View style={[styles.itemThumb, { backgroundColor: alb.color }]}>
                    {alb.cover ? <Image source={alb.cover} style={styles.coverImg} /> : null}
                  </View>
                  <View style={styles.itemInfo}>
                    <Text numberOfLines={1} style={styles.itemTitle}>
                      {alb.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.itemSub}>
                      {alb.isAlbum ? 'Альбом' : 'Сингл'} · {alb.year} · {alb.artist}
                    </Text>
                  </View>
                </Pressable>
              ))}

          {/* Add Artist / Playlist Footer CTA */}
          {(tab === 'all' || tab === 'playlists') && (
            <Pressable
              onPress={() => setCreateSheetOpen(true)}
              style={({ pressed }) => [styles.itemRow, pressed && styles.pressed]}
            >
              <View style={styles.createThumb}>
                <AppIcon name="plus" size={24} color={theme.white} />
              </View>
              <View style={styles.itemInfo}>
                <Text style={styles.itemTitle}>Создать плейлист или импортировать MP3</Text>
              </View>
            </Pressable>
          )}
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
    flex: 1,
    color: '#ffffff',
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconActionBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  filterChip: {
    height: 34,
    paddingHorizontal: 15,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipText: {
    color: theme.white,
    fontSize: 13,
    fontWeight: '600',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(28, 30, 38, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 14,
  },
  listSection: {
    gap: 4,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  itemThumb: {
    width: 60,
    height: 60,
    borderRadius: 8,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1a1c22',
  },
  artistThumb: {
    width: 60,
    height: 60,
    borderRadius: 30,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1a1c22',
  },
  createThumb: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbInitial: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
  },
  coverImg: {
    width: '100%',
    height: '100%',
  },
  itemInfo: {
    flex: 1,
    minWidth: 0,
  },
  itemTitle: {
    color: '#ffffff',
    fontSize: 15.5,
    fontWeight: '700',
  },
  itemSub: {
    color: theme.muted,
    fontSize: 12.5,
    marginTop: 2,
  },
  eyebrow: {
    color: theme.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  favHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  favCover: {
    width: 84,
    height: 84,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favTitle: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '900',
    marginTop: 2,
  },
  favToolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  bigPlayBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
  },
  toolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    height: 40,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  toolText: {
    color: theme.white,
    fontSize: 13,
    fontWeight: '700',
  },
  empty: {
    color: theme.muted,
    fontSize: 13.5,
    textAlign: 'center',
    paddingVertical: 28,
    lineHeight: 20,
  },
  pressed: { opacity: 0.72 },
});
