import { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { TrackRow } from '../../components/TrackRow';
import { AppIcon } from '../../components/Icons';
import {
  buildVibeStationTracks,
  getYearRecapTargetYear,
  MusicTrack,
  RELEASE_RADAR_BANNER,
  RELEASE_RADAR_COVER,
  RELEASE_RADAR_ID,
  TELEGRAM_PLAYLIST_COVER,
  TELEGRAM_PLAYLIST_ID,
  VIBE_STATIONS,
  WEEKLY_COVER,
  WEEKLY_DISCOVERIES_ID,
} from '../../src/data/tracks';
import { useMusic } from '../../src/providers/MusicProvider';
import { accentTextColor, theme, trackCountLabel } from '../../src/theme';

const SM_BADGE_ICON = require('../../assets/images/stevsmedia-icon.png');

function formatPlaylistDuration(list: MusicTrack[]): string {
  const totalSec = Math.max(0, Math.round(list.reduce((sum, t) => sum + (Number(t.durationSec) || 120), 0)));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) return `${hrs} ч. ${mins} мин.`;
  return secs > 0 ? `${mins} мин. ${secs} сек.` : `${mins} мин.`;
}

export default function PlaylistDetailScreen() {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const isTablet = windowWidth >= 768;
  const { id } = useLocalSearchParams<{ id: string }>();
  const playlistId = decodeURIComponent(String(id || ''));
  const isWeekly = playlistId === WEEKLY_DISCOVERIES_ID;
  const isRadar = playlistId === RELEASE_RADAR_ID;
  const isTelegramPl = playlistId === TELEGRAM_PLAYLIST_ID;
  const stationDef = playlistId.startsWith('station:')
    ? VIBE_STATIONS.find((s) => s.id === playlistId.slice('station:'.length)) || null
    : null;
  const isTopYear = playlistId === 'curated:top-year';
  const isEditorial = isWeekly || isRadar || isTopYear || isTelegramPl || Boolean(stationDef);

  const {
    playlists,
    allTracks,
    allSearchableTracks,
    telegramTracks,
    current,
    playing,
    favorites,
    shuffleMode,
    accentColor,
    play,
    toggle,
    cycleShuffle,
    toggleFavorite,
    isTrackHidden,
    toggleHideTrack,
    createPlaylist,
    addToPlaylist,
    removeFromPlaylist,
    updatePlaylistMeta,
    deletePlaylist,
    addToQueue,
    getTrackPlays,
    setPlayerSheetOpen,
    offlineTrackIds,
    toggleOfflineCollection,
    weeklyTracks,
    weeklyNeedsInterests,
    weeklyExhausted,
    weeklySeenCount,
    radarTracks,
    radarExhausted,
    radarSeenCount,
    recentTracks,
    localProfile,
    isAuthenticated,
    setShareSheetTarget,
    showToast,
  } = useMusic();

  const [finderQuery, setFinderQuery] = useState('');
  const [showFinder, setShowFinder] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameText, setRenameText] = useState('');
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [savedInLib, setSavedInLib] = useState(true);

  const playlist = playlists.find((p) => p.id === playlistId);

  const trackMap = useMemo(
    () => new Map(allSearchableTracks.map((t) => [t.id, t])),
    [allSearchableTracks]
  );

  const playlistTracks = useMemo(() => {
    if (isWeekly) return weeklyTracks;
    if (isRadar) return radarTracks;
    if (isTelegramPl) return telegramTracks;
    if (stationDef) return buildVibeStationTracks(stationDef.id, allTracks, 50);
    if (isTopYear) {
      const seen = new Set<string>();
      const out: MusicTrack[] = [];
      for (const tr of [
        ...recentTracks,
        ...favorites.map((fid) => trackMap.get(fid)).filter((t): t is MusicTrack => Boolean(t)),
        ...allSearchableTracks,
      ]) {
        if (!seen.has(tr.id)) {
          seen.add(tr.id);
          out.push(tr);
        }
        if (out.length >= 30) break;
      }
      return out;
    }
    if (!playlist) return [];
    const seenIds = new Set<string>();
    const out: MusicTrack[] = [];
    for (const tid of playlist.trackIds) {
      const tr = trackMap.get(tid);
      if (tr && !seenIds.has(tr.id)) {
        seenIds.add(tr.id);
        out.push(tr);
      }
    }
    if (Array.isArray(playlist.tracks)) {
      for (const raw of playlist.tracks) {
        if (!raw || typeof raw !== 'object') continue;
        const r = raw as Record<string, unknown>;
        const rid = String(r.catalogId || r.id || r.audioId || '').trim();
        if (!rid || seenIds.has(rid)) continue;
        const fromMap = trackMap.get(rid);
        if (fromMap) {
          seenIds.add(rid);
          out.push(fromMap);
        }
      }
    }
    return out;
  }, [
    isWeekly,
    isRadar,
    isTelegramPl,
    stationDef,
    isTopYear,
    weeklyTracks,
    radarTracks,
    telegramTracks,
    allTracks,
    recentTracks,
    favorites,
    allSearchableTracks,
    playlist,
    trackMap,
  ]);

  const playableTracks = useMemo(
    () => playlistTracks.filter((t) => !isTrackHidden(playlistId, t.id)),
    [playlistTracks, isTrackHidden, playlistId]
  );

  const allOffline =
    playableTracks.length > 0 && playableTracks.every((t) => offlineTrackIds.includes(t.id));

  const finderResults = useMemo(() => {
    if (!showFinder || isEditorial) return [];
    const q = finderQuery.trim().toLowerCase();
    const existing = new Set(playlist?.trackIds || []);
    return allSearchableTracks
      .filter((t) => !existing.has(t.id))
      .filter((t) => !q || `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(q))
      .slice(0, 14);
  }, [showFinder, isEditorial, finderQuery, playlist, allSearchableTracks]);

  const heroTrack = playlistTracks[0];
  const heroCover = stationDef
    ? stationDef.cover
    : isTelegramPl
      ? TELEGRAM_PLAYLIST_COVER
      : isRadar
        ? RELEASE_RADAR_COVER
        : isWeekly
          ? WEEKLY_COVER
          : heroTrack?.cover;

  const heroTitle = stationDef
    ? stationDef.title
    : isTelegramPl
      ? 'Плейлист Telegram'
      : isRadar
        ? 'Радар новинок'
        : isWeekly
          ? 'Открытия недели'
          : isTopYear
            ? `Твой топ треков — ${getYearRecapTargetYear()}`
            : playlist?.name || 'Плейлист';

  // Spotify-style natural editorial description (Photo 6 & Photo 8) — no technical countdown clutter
  const heroDescription = stationDef
    ? `Свежая подборка на основе твоего вкуса. ${stationDef.subtitle}.`
    : isTelegramPl
      ? 'Музыка, сохранённая и скачанная через @StevsMedia_bot в Telegram.'
      : isRadar
        ? 'Свежая музыка от любимых исполнителей и новые треки специально для тебя. Обновляется каждую среду.'
        : isWeekly
          ? 'Твоя еженедельная подборка свежей музыки и неожиданных открытий. Обновляется каждый понедельник.'
          : isTopYear
            ? 'Твои главные треки за год в одном плейлисте.'
            : '';

  const userDisplayName = String(localProfile?.username || '').trim();
  const durationLabel = useMemo(() => formatPlaylistDuration(playlistTracks), [playlistTracks]);
  const bylineLabel =
    isAuthenticated && userDisplayName
      ? `Только для тебя, ${userDisplayName}`
      : isEditorial
        ? 'Для тебя'
        : 'StevsMedia';

  const isPlayingPlaylist = Boolean(current && playableTracks.some((t) => t.id === current.id));

  const onMainPlay = () => {
    if (!playableTracks.length) return;
    if (isPlayingPlaylist) toggle();
    else play(playableTracks[0], playableTracks);
  };

  const handleCopyPlaylist = () => {
    if (!playableTracks.length) {
      showToast('В плейлисте пока нет треков для копирования.');
      return;
    }
    const copyName = `${heroTitle} (копия)`;
    createPlaylist(
      copyName,
      playableTracks.map((t) => t.id)
    );
    showToast(`Создана копия «${copyName}»`);
  };

  const handleQueueAll = () => {
    if (!playableTracks.length) return;
    playableTracks.slice(0, 20).forEach((t) => addToQueue(t));
    showToast(`Добавлено в очередь: ${Math.min(playableTracks.length, 20)} треков`);
  };

  const handleOpenShare = () => {
    setMoreMenuOpen(false);
    setShareSheetTarget({
      kind: 'playlist',
      id: playlistId,
      playlistId: !isEditorial ? playlistId : undefined,
      title: heroTitle,
      author: userDisplayName || 'StevsMedia',
      cover: heroCover || WEEKLY_COVER,
      tracks: playableTracks.slice(0, 4),
      collaborative: Boolean(playlist?.collaborative),
      url: 'https://stevsone.github.io/StevsMedia/mobile/',
    });
  };

  const handleDeletePlaylist = () => {
    if (!playlist) return;
    setMoreMenuOpen(false);
    const msg = `Удалить плейлист «${playlist.name}»?`;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(msg)) {
        deletePlaylist(playlist.id);
        router.replace('/(tabs)/library' as never);
      }
    } else {
      Alert.alert('Удалить плейлист', msg, [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить',
          style: 'destructive',
          onPress: () => {
            deletePlaylist(playlist.id);
            router.replace('/(tabs)/library' as never);
          },
        },
      ]);
    }
  };

  const contentConstraint = isTablet
    ? ({ maxWidth: 820, width: '100%', alignSelf: 'center' } as const)
    : null;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={[
            isRadar ? '#271447' : isWeekly ? '#242731' : isTopYear ? '#1a1e38' : heroTrack?.color || '#2b2d34',
            '#111218',
            theme.bg,
          ]}
          locations={[0, 0.62, 1]}
          style={[styles.hero, { paddingTop: Math.max(insets.top + 8, 16) }]}
        >
          {isRadar && (
            <Image
              source={RELEASE_RADAR_BANNER}
              style={[StyleSheet.absoluteFill, { opacity: 0.34 }]}
              resizeMode="cover"
            />
          )}

          <View style={contentConstraint}>
            {/* Top Bar: clean circular Back button (Photo 8) */}
            <View style={styles.navBar}>
              <Pressable
                onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)' as never))}
                style={styles.backBtn}
                hitSlop={10}
                accessibilityLabel="Назад"
              >
                <AppIcon name="back" size={20} color="#ffffff" />
              </Pressable>
            </View>

            {/* Centered Artwork */}
            <View style={[styles.coverWrap, { backgroundColor: heroTrack?.color || '#1c1e26' }]}>
              {heroCover ? (
                <Image source={heroCover} style={styles.coverImg} />
              ) : (
                <AppIcon name="music" size={52} color={theme.silver} />
              )}
            </View>

            {/* Spotify-style Title + Natural Description + Brand Row + Duration (Photo 6 & Photo 8) */}
            <Text style={styles.title}>{heroTitle}</Text>

            {Boolean(heroDescription) && <Text style={styles.description}>{heroDescription}</Text>}

            <View style={styles.bylineRow}>
              <Image source={SM_BADGE_ICON} style={styles.bylineBadge} />
              <Text numberOfLines={1} style={styles.bylineText}>
                {bylineLabel}
                {isTablet && playlistTracks.length > 0
                  ? `  •  ${trackCountLabel(playlistTracks.length)}, ${durationLabel}`
                  : ''}
              </Text>
            </View>

            {!isTablet && (
              <Text style={styles.durationLine}>
                {playlistTracks.length > 0
                  ? `${trackCountLabel(playlistTracks.length)} • ${durationLabel}`
                  : '0 треков'}
              </Text>
            )}

            {/* Spotify-style Action Bar Row (Photo 8): [MiniCover] [✓] [↓] [•••]   [🔀] [▶] */}
            <View style={styles.actionRow}>
              <View style={styles.actionLeft}>
                <Pressable
                  onPress={onMainPlay}
                  style={({ pressed }) => [styles.miniCanvasThumb, pressed && styles.pressed]}
                  accessibilityLabel="Превью плейлиста"
                >
                  {heroCover ? (
                    <Image source={heroCover} style={styles.coverImg} />
                  ) : (
                    <AppIcon name="music" size={14} color="#ffffff" />
                  )}
                </Pressable>

                <Pressable
                  onPress={() => {
                    setSavedInLib((prev) => {
                      const next = !prev;
                      showToast(next ? 'Добавлено в медиатеку' : 'Убрано из медиатеки');
                      return next;
                    });
                  }}
                  hitSlop={8}
                  style={({ pressed }) => [styles.cleanIconBtn, pressed && styles.pressed]}
                  accessibilityLabel={savedInLib ? 'В медиатеке' : 'Добавить в медиатеку'}
                >
                  <AppIcon
                    name={savedInLib ? 'check-circle' : 'plus-circle'}
                    size={26}
                    color={savedInLib ? '#1ed760' : 'rgba(255,255,255,0.82)'}
                  />
                </Pressable>

                <Pressable
                  onPress={() => void toggleOfflineCollection(playableTracks)}
                  hitSlop={8}
                  style={({ pressed }) => [styles.cleanIconBtn, pressed && styles.pressed]}
                  accessibilityLabel={allOffline ? 'Удалить офлайн-копии' : 'Скачать плейлист офлайн'}
                >
                  <AppIcon
                    name={allOffline ? 'download-circle-filled' : 'download-circle'}
                    size={26}
                    color={allOffline ? '#1ed760' : 'rgba(255,255,255,0.82)'}
                  />
                </Pressable>

                <Pressable
                  onPress={() => setMoreMenuOpen(true)}
                  hitSlop={8}
                  style={({ pressed }) => [styles.cleanIconBtn, pressed && styles.pressed]}
                  accessibilityLabel="Ещё действия"
                >
                  <AppIcon name="more" size={24} color="rgba(255,255,255,0.82)" />
                </Pressable>
              </View>

              <View style={styles.actionRight}>
                <Pressable
                  onPress={cycleShuffle}
                  hitSlop={8}
                  style={({ pressed }) => [styles.shuffleBtn, pressed && styles.pressed]}
                  accessibilityLabel="Перемешать"
                >
                  <AppIcon
                    name={shuffleMode === 2 ? 'shuffle-smart' : 'shuffle'}
                    size={23}
                    color={shuffleMode > 0 ? accentColor : 'rgba(255,255,255,0.82)'}
                  />
                  {shuffleMode > 0 && <View style={[styles.shuffleDot, { backgroundColor: accentColor }]} />}
                </Pressable>

                <Pressable
                  onPress={onMainPlay}
                  style={({ pressed }) => [
                    styles.playCircle,
                    { backgroundColor: accentColor },
                    pressed && styles.pressed,
                  ]}
                  accessibilityLabel={isPlayingPlaylist && playing ? 'Пауза' : 'Играть'}
                >
                  <AppIcon
                    name={isPlayingPlaylist && playing ? 'pause' : 'play'}
                    size={24}
                    color={accentTextColor(accentColor)}
                  />
                </Pressable>
              </View>
            </View>

            {/* Spotify-style Secondary Action Pills (Photo 8): [Выбрать/Добавить] [Создать копию] */}
            <View style={styles.pillRow}>
              {!isEditorial ? (
                <Pressable
                  onPress={() => setShowFinder((v) => !v)}
                  style={({ pressed }) => [styles.secondaryPill, pressed && styles.pressed]}
                >
                  <AppIcon name="plus" size={15} color="#ffffff" />
                  <Text style={styles.secondaryPillText}>{showFinder ? 'Скрыть поиск' : 'Добавить'}</Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={handleQueueAll}
                  style={({ pressed }) => [styles.secondaryPill, pressed && styles.pressed]}
                >
                  <AppIcon name="list" size={15} color="#ffffff" />
                  <Text style={styles.secondaryPillText}>В очередь</Text>
                </Pressable>
              )}

              <Pressable
                onPress={handleCopyPlaylist}
                style={({ pressed }) => [styles.secondaryPill, pressed && styles.pressed]}
              >
                <AppIcon name="copy" size={15} color="#ffffff" />
                <Text style={styles.secondaryPillText}>Создать копию</Text>
              </Pressable>
            </View>
          </View>
        </LinearGradient>

        <View style={contentConstraint}>
          {showFinder && !isEditorial && (
            <View style={styles.finderBox}>
              <TextInput
                value={finderQuery}
                onChangeText={setFinderQuery}
                placeholder="Найти трек или альбом…"
                placeholderTextColor={theme.dim}
                style={styles.finderInput}
              />
              {finderResults.map((item) => (
                <View key={item.id} style={styles.finderRow}>
                  <View style={styles.finderInfo}>
                    <Text numberOfLines={1} style={styles.finderTitle}>
                      {item.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.finderArtist}>
                      {item.artist}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => addToPlaylist(playlistId, item.id)}
                    style={[styles.finderAddBtn, { backgroundColor: accentColor }]}
                  >
                    <Text style={[styles.finderAddText, { color: accentTextColor(accentColor) }]}>Добавить</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          <View style={styles.listWrap}>
            {playlistTracks.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>
                  {isRadar
                    ? radarExhausted
                      ? `Все треки текущего каталога (${radarSeenCount}) уже прозвучали.`
                      : 'Собираем свежий «Радар новинок»…'
                    : isWeekly
                      ? weeklyExhausted
                        ? `Все треки текущего каталога (${weeklySeenCount}) уже открыты.`
                        : weeklyNeedsInterests
                          ? 'Выбери интерес — и мы соберём «Открытия недели»'
                          : 'Собираем персональную подборку…'
                      : 'В этом плейлисте пока нет треков.'}
                </Text>
                <Text style={styles.emptySub}>
                  {isRadar
                    ? 'Свежие треки подбираются специально для тебя каждую среду.'
                    : isWeekly
                      ? 'Послушай пару треков или поставь лайк — подборка обновляется каждый понедельник.'
                      : 'Нажми «Добавить», чтобы наполнить плейлист.'}
                </Text>
              </View>
            ) : (
              playlistTracks.map((track, idx) => {
                const hidden = isTrackHidden(playlistId, track.id);
                return (
                  <View key={`${playlistId}-${track.id}-${idx}`} style={styles.trackRowWrap}>
                    <View style={{ flex: 1 }}>
                      <TrackRow
                        track={track}
                        index={idx}
                        active={current?.id === track.id}
                        playing={playing}
                        hidden={hidden}
                        plays={getTrackPlays(track.id)}
                        favorite={favorites.includes(track.id)}
                        onPlay={() => play(track, playableTracks)}
                        onFavorite={() => toggleFavorite(track.id)}
                        onToggleHide={() => toggleHideTrack(playlistId, track.id)}
                        onAddQueue={() => addToQueue(track)}
                      />
                    </View>
                    {!isEditorial && (
                      <Pressable
                        onPress={() => removeFromPlaylist(playlistId, track.id)}
                        hitSlop={8}
                        style={styles.removeBtn}
                      >
                        <AppIcon name="close" size={16} color={theme.dim} />
                      </Pressable>
                    )}
                  </View>
                );
              })
            )}
          </View>
        </View>
      </ScrollView>

      {current && (
        <Pressable
          onPress={() => setPlayerSheetOpen(true)}
          style={[
            styles.miniDock,
            isTablet && { maxWidth: 720, alignSelf: 'center', width: '100%', left: undefined, right: undefined },
            { bottom: Math.max(insets.bottom + 10, 14) },
          ]}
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

      {/* Three-Dots Action Sheet */}
      {moreMenuOpen && (
        <Modal visible={moreMenuOpen} transparent animationType="fade" onRequestClose={() => setMoreMenuOpen(false)}>
          <View style={styles.sheetBackdrop}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setMoreMenuOpen(false)} />
            <View style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom + 16, 22) }]}>
              <View style={styles.sheetHandle} />
              <Text numberOfLines={1} style={styles.sheetTitle}>
                {heroTitle}
              </Text>

              <Pressable onPress={handleOpenShare} style={({ pressed }) => [styles.sheetRow, pressed && styles.pressed]}>
                <AppIcon name="share" size={20} color="#ffffff" />
                <Text style={styles.sheetRowText}>Поделиться</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setMoreMenuOpen(false);
                  void toggleOfflineCollection(playableTracks);
                }}
                style={({ pressed }) => [styles.sheetRow, pressed && styles.pressed]}
              >
                <AppIcon
                  name={allOffline ? 'download-circle-filled' : 'download-circle'}
                  size={20}
                  color={allOffline ? '#1ed760' : '#ffffff'}
                />
                <Text style={styles.sheetRowText}>{allOffline ? 'Удалить офлайн-копии' : 'Скачать офлайн'}</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setMoreMenuOpen(false);
                  handleCopyPlaylist();
                }}
                style={({ pressed }) => [styles.sheetRow, pressed && styles.pressed]}
              >
                <AppIcon name="copy" size={20} color="#ffffff" />
                <Text style={styles.sheetRowText}>Создать копию</Text>
              </Pressable>

              {!isEditorial && playlist && (
                <>
                  <Pressable
                    onPress={() => {
                      setMoreMenuOpen(false);
                      setRenameText(playlist.name);
                      setRenameOpen(true);
                    }}
                    style={({ pressed }) => [styles.sheetRow, pressed && styles.pressed]}
                  >
                    <AppIcon name="edit" size={20} color="#ffffff" />
                    <Text style={styles.sheetRowText}>Переименовать</Text>
                  </Pressable>

                  <Pressable
                    onPress={handleDeletePlaylist}
                    style={({ pressed }) => [styles.sheetRow, pressed && styles.pressed]}
                  >
                    <AppIcon name="trash" size={20} color="#f87171" />
                    <Text style={[styles.sheetRowText, { color: '#fca5a5' }]}>Удалить плейлист</Text>
                  </Pressable>
                </>
              )}
            </View>
          </View>
        </Modal>
      )}

      {renameOpen && (
        <Modal visible={renameOpen} transparent animationType="fade" onRequestClose={() => setRenameOpen(false)}>
          <View style={styles.renameBackdrop}>
            <View style={styles.renameCard}>
              <Text style={styles.renameTitle}>Переименовать плейлист</Text>
              <TextInput
                value={renameText}
                onChangeText={setRenameText}
                placeholder="Название плейлиста"
                placeholderTextColor="#6d7180"
                style={styles.renameInput}
                autoFocus
              />
              <View style={styles.renameActions}>
                <Pressable onPress={() => setRenameOpen(false)} style={styles.renameCancelBtn}>
                  <Text style={styles.renameCancelText}>Отмена</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    if (playlist && renameText.trim()) {
                      updatePlaylistMeta(playlist.id, { name: renameText.trim() });
                    }
                    setRenameOpen(false);
                  }}
                  style={[styles.renameSaveBtn, { backgroundColor: accentColor }]}
                >
                  <Text style={[styles.renameSaveText, { color: accentTextColor(accentColor) }]}>Сохранить</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  scroll: { paddingBottom: 110 },
  hero: { paddingHorizontal: 18, paddingBottom: 16 },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(10,11,15,0.62)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverWrap: {
    width: 212,
    height: 212,
    borderRadius: 12,
    overflow: 'hidden',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    marginBottom: 18,
  },
  coverImg: { width: '100%', height: '100%' },
  title: {
    color: '#ffffff',
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -0.7,
    lineHeight: 35,
  },
  description: {
    color: 'rgba(229,231,235,0.78)',
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 8,
  },
  bylineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 11,
  },
  bylineBadge: {
    width: 22,
    height: 22,
    borderRadius: 6,
  },
  bylineText: {
    color: 'rgba(243,244,246,0.9)',
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  durationLine: {
    color: theme.muted,
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 5,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  actionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  miniCanvasThumb: {
    width: 30,
    height: 40,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.65)',
    backgroundColor: '#1b1d24',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cleanIconBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shuffleBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shuffleDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 2,
  },
  playCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
  },
  pillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
  },
  secondaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  secondaryPillText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5,6,10,0.86)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    backgroundColor: '#14161e',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 18,
    paddingTop: 10,
    gap: 4,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignSelf: 'center',
    marginBottom: 10,
  },
  sheetTitle: {
    color: '#ffffff',
    fontSize: 16.5,
    fontWeight: '800',
    marginBottom: 8,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 13,
  },
  sheetRowText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  renameBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5,6,10,0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  renameCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    backgroundColor: '#161820',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 18,
    gap: 14,
  },
  renameTitle: { color: '#ffffff', fontSize: 17, fontWeight: '800' },
  renameInput: {
    height: 44,
    borderRadius: 12,
    backgroundColor: '#0e1015',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 13,
    color: '#ffffff',
    fontSize: 15,
  },
  renameActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  renameCancelBtn: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center',
  },
  renameCancelText: { color: '#d4d8e2', fontSize: 13.5, fontWeight: '700' },
  renameSaveBtn: {
    height: 40,
    paddingHorizontal: 18,
    borderRadius: 999,
    justifyContent: 'center',
  },
  renameSaveText: { fontSize: 13.5, fontWeight: '800' },
  finderBox: {
    marginHorizontal: 14,
    marginBottom: 14,
    padding: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  finderInput: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#ffffff',
    fontSize: 14,
    marginBottom: 10,
  },
  finderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 7,
  },
  finderInfo: { flex: 1, minWidth: 0 },
  finderTitle: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  finderArtist: { color: theme.muted, fontSize: 12 },
  finderAddBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  finderAddText: { fontSize: 12, fontWeight: '800' },
  listWrap: { paddingHorizontal: 14 },
  trackRowWrap: { flexDirection: 'row', alignItems: 'center' },
  removeBtn: { width: 32, height: 36, alignItems: 'center', justifyContent: 'center' },
  emptyBox: { alignItems: 'center', paddingVertical: 32, gap: 6, paddingHorizontal: 16 },
  emptyText: { color: '#ffffff', fontSize: 15, fontWeight: '700', textAlign: 'center' },
  emptySub: { color: theme.muted, fontSize: 13, textAlign: 'center', lineHeight: 19 },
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
  pressed: { opacity: 0.72 },
});
