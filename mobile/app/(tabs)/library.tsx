import { useMemo, useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { artistNames, MusicTrack } from '../../src/data/tracks';
import { TrackRow } from '../../components/TrackRow';
import { useMusic } from '../../src/providers/MusicProvider';
import { theme, trackCountLabel } from '../../src/theme';

type TabKind = 'playlists' | 'favorites' | 'releases' | 'artists';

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
    play,
    cycleShuffle,
    toggleFavorite,
    createPlaylist,
    addToPlaylist,
    addToQueue,
    allTracks,
    allSearchableTracks,
    importAudio,
  } = useMusic();

  const [tab, setTab] = useState<TabKind>('playlists');
  const [query, setQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [addTrack, setAddTrack] = useState<MusicTrack | null>(null);

  const favTracks = useMemo(
    () => allSearchableTracks.filter((t) => favorites.includes(t.id)),
    [allSearchableTracks, favorites]
  );

  const savedReleases = useMemo(() => {
    const unique = new Map<string, MusicTrack>();
    for (const tr of allTracks) {
      if (savedReleaseKeys.includes(tr.releaseKey) && !unique.has(tr.releaseKey)) {
        unique.set(tr.releaseKey, tr);
      }
    }
    return [...unique.values()];
  }, [allTracks, savedReleaseKeys]);

  const libraryArtists = useMemo(() => {
    const set = new Set<string>(['BONES', ...followedArtists]);
    for (const name of artistNames.slice(0, 6)) set.add(name);
    return [...set].filter((n) => n.toLowerCase().includes(query.trim().toLowerCase()));
  }, [followedArtists, query]);

  const handleCreate = () => {
    if (!newName.trim()) return;
    createPlaylist(newName.trim(), addTrack?.id);
    setNewName('');
    setAddTrack(null);
    setShowCreate(false);
    setTab('playlists');
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top + 10, 22) }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.head}>
          <View>
            <Text style={styles.eyebrow}>ТВОЯ КОЛЛЕКЦИЯ</Text>
            <Text style={styles.title}>Моя медиатека</Text>
          </View>
          <View style={styles.headActions}>
            <Pressable
              onPress={() =>
                void importAudio().catch((err) =>
                  Alert.alert('Ошибка импорта', err instanceof Error ? err.message : 'Попробуй ещё раз.')
                )
              }
              style={styles.pillAction}
            >
              <Text style={styles.pillActionText}>Импорт MP3</Text>
            </Pressable>
            <Pressable onPress={() => setShowCreate(true)} style={styles.plusBtn}>
              <Text style={styles.plusGlyph}>＋</Text>
            </Pressable>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {(
            [
              ['playlists', 'Плейлисты'],
              ['favorites', `Любимые (${favTracks.length})`],
              ['releases', 'Релизы'],
              ['artists', 'Исполнители'],
            ] as [TabKind, string][]
          ).map(([id, label]) => (
            <Pressable
              key={id}
              onPress={() => setTab(id)}
              style={[styles.filterChip, tab === id && styles.filterChipActive]}
            >
              <Text style={[styles.filterChipText, tab === id && styles.filterChipTextActive]}>{label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Искать в медиатеке…"
          placeholderTextColor={theme.dim}
          style={styles.searchInput}
        />

        {tab === 'playlists' && (
          <View style={styles.listSection}>
            {favTracks.length > 0 && (
              <Pressable onPress={() => setTab('favorites')} style={styles.itemRow}>
                <LinearGradient colors={['#e2e4e8', '#686b73', '#23252a']} style={styles.itemThumb}>
                  <Text style={styles.heartGlyph}>♥</Text>
                </LinearGradient>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemTitle}>Любимые треки</Text>
                  <Text style={styles.itemSub}>Закреплено · {trackCountLabel(favTracks.length)}</Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
            )}

            {playlists
              .filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))
              .map((pl) => {
                const first = allSearchableTracks.find((t) => pl.trackIds.includes(t.id));
                return (
                  <Pressable
                    key={pl.id}
                    onPress={() => router.push(`/playlist/${encodeURIComponent(pl.id)}` as never)}
                    style={styles.itemRow}
                  >
                    <View style={[styles.itemThumb, { backgroundColor: first?.color || '#25272d' }]}>
                      {first?.cover ? (
                        <Image source={first.cover} style={styles.coverImg} />
                      ) : (
                        <Text style={styles.thumbGlyph}>♫</Text>
                      )}
                    </View>
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemTitle}>{pl.name}</Text>
                      <Text style={styles.itemSub}>Плейлист · {trackCountLabel(pl.trackIds.length)}</Text>
                    </View>
                    <Text style={styles.chevron}>›</Text>
                  </Pressable>
                );
              })}

            <Pressable onPress={() => setShowCreate(true)} style={styles.createRow}>
              <View style={styles.createIconBox}>
                <Text style={styles.createIconGlyph}>＋</Text>
              </View>
              <Text style={styles.itemTitle}>Создать новый плейлист</Text>
            </Pressable>
          </View>
        )}

        {tab === 'favorites' && (
          <View>
            <View style={styles.favHero}>
              <LinearGradient colors={['#e2e4e8', '#666a72', '#202227']} style={styles.favCover}>
                <Text style={styles.favHeart}>♥</Text>
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={styles.eyebrow}>ПЛЕЙЛИСТ</Text>
                <Text style={styles.favTitle}>Любимые треки</Text>
                <Text style={styles.itemSub}>{trackCountLabel(favTracks.length)} · StevsMedia</Text>
              </View>
            </View>

            <View style={styles.favToolbar}>
              <Pressable
                onPress={() => favTracks[0] && play(favTracks[0], favTracks)}
                style={styles.bigPlayBtn}
              >
                <Text style={styles.bigPlayGlyph}>▶</Text>
              </Pressable>
              <Pressable
                onPress={cycleShuffle}
                style={[styles.toolBtn, shuffleMode > 0 && styles.toolBtnActive]}
              >
                <Text style={styles.toolText}>
                  {shuffleMode === 2 ? '⇄ Smart Shuffle' : shuffleMode === 1 ? '⇄ Перемешивание' : '⇄ Перемешать'}
                </Text>
              </Pressable>
            </View>

            {favTracks.length ? (
              favTracks
                .filter((t) => `${t.title} ${t.artist}`.toLowerCase().includes(query.trim().toLowerCase()))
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
                    onAddPlaylist={() => setAddTrack(track)}
                    onAddQueue={() => addToQueue(track)}
                  />
                ))
            ) : (
              <Text style={styles.empty}>
                Пока 0 треков. Нажми ♡ на любом треке — и «Любимые треки» появятся в Быстром доступе и здесь.
              </Text>
            )}
          </View>
        )}

        {tab === 'releases' && (
          <View style={styles.listSection}>
            {savedReleases.length ? (
              savedReleases.map((rel) => (
                <Pressable
                  key={rel.releaseKey}
                  onPress={() => router.push(`/release/${encodeURIComponent(rel.releaseKey)}` as never)}
                  style={styles.itemRow}
                >
                  <View style={[styles.itemThumb, { backgroundColor: rel.color }]}>
                    {rel.cover ? <Image source={rel.cover} style={styles.coverImg} /> : <Text style={styles.thumbGlyph}>SM</Text>}
                  </View>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemTitle}>{rel.releaseTitle}</Text>
                    <Text style={styles.itemSub}>Сингл · {rel.artist} · 5 версий</Text>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
              ))
            ) : (
              <Text style={styles.empty}>
                Открой любой релиз и нажми «＋», чтобы сохранить его со всеми версиями в медиатеку.
              </Text>
            )}
          </View>
        )}

        {tab === 'artists' && (
          <View style={styles.listSection}>
            {libraryArtists.map((name) => {
              const sample = allTracks.find((t) => t.artist.includes(name));
              const isFollowed = followedArtists.includes(name);
              return (
                <Pressable
                  key={name}
                  onPress={() => router.push(`/artist/${encodeURIComponent(name)}` as never)}
                  style={styles.itemRow}
                >
                  <View style={[styles.artistThumb, { backgroundColor: sample?.color || '#25272d' }]}>
                    {sample?.cover ? (
                      <Image source={sample.cover} style={styles.coverImg} />
                    ) : (
                      <Text style={styles.thumbGlyph}>{name.slice(0, 1).toUpperCase()}</Text>
                    )}
                  </View>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemTitle}>{name}</Text>
                    <Text style={styles.itemSub}>
                      {isFollowed ? '✓ Вы подписаны · Исполнитель' : 'Подтверждено StevsMedia'}
                    </Text>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Create Playlist Modal */}
      <Modal visible={showCreate} transparent animationType="fade" onRequestClose={() => setShowCreate(false)}>
        <View style={styles.scrim}>
          <View style={styles.modalCard}>
            <Text style={styles.eyebrow}>НОВАЯ КОЛЛЕКЦИЯ</Text>
            <Text style={styles.modalTitle}>Создать плейлист</Text>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder="Например, Ночной драйв"
              placeholderTextColor={theme.dim}
              style={styles.modalInput}
              maxLength={40}
              autoFocus
            />
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowCreate(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Отмена</Text>
              </Pressable>
              <Pressable onPress={handleCreate} style={styles.confirmBtn}>
                <Text style={styles.confirmText}>Создать</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Pick Playlist Modal */}
      <Modal visible={Boolean(addTrack)} transparent animationType="slide" onRequestClose={() => setAddTrack(null)}>
        <View style={styles.scrim}>
          <View style={styles.modalCard}>
            <Text style={styles.eyebrow}>ДОБАВИТЬ В ПЛЕЙЛИСТ</Text>
            <Text style={styles.modalTitle}>{addTrack?.title}</Text>
            {playlists.map((pl) => (
              <Pressable
                key={pl.id}
                onPress={() => {
                  if (addTrack) addToPlaylist(pl.id, addTrack.id);
                  setAddTrack(null);
                }}
                style={styles.pickRow}
              >
                <Text style={styles.itemTitle}>{pl.name}</Text>
                <Text style={styles.plusGlyph}>＋</Text>
              </Pressable>
            ))}
            <Pressable
              onPress={() => {
                setShowCreate(true);
              }}
              style={styles.cancelBtn}
            >
              <Text style={styles.cancelText}>＋ Создать новый плейлист</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  headActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eyebrow: { color: theme.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: theme.white, fontSize: 27, fontWeight: '900', letterSpacing: -0.5, marginTop: 3 },
  pillAction: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  pillActionText: { color: theme.white, fontSize: 11, fontWeight: '700' },
  plusBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusGlyph: { color: theme.white, fontSize: 21, lineHeight: 23 },

  filterRow: { gap: 8, marginBottom: 12 },
  filterChip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  filterChipActive: { backgroundColor: theme.platinum },
  filterChipText: { color: theme.silver, fontSize: 12, fontWeight: '700' },
  filterChipTextActive: { color: '#090a0d' },

  searchInput: {
    backgroundColor: theme.panel,
    borderWidth: 1,
    borderColor: theme.glassBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 42,
    color: theme.white,
    fontSize: 13,
    marginBottom: 14,
  },

  listSection: { gap: 4 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 12,
  },
  itemThumb: {
    width: 54,
    height: 54,
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  artistThumb: {
    width: 54,
    height: 54,
    borderRadius: 27,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverImg: { width: '100%', height: '100%' },
  heartGlyph: { color: '#ffffff', fontSize: 24 },
  thumbGlyph: { color: '#ffffff', fontSize: 20, fontWeight: '800' },
  itemInfo: { flex: 1, gap: 3 },
  itemTitle: { color: theme.white, fontSize: 14.5, fontWeight: '700' },
  itemSub: { color: theme.muted, fontSize: 11.5 },
  chevron: { color: theme.dim, fontSize: 24, paddingHorizontal: 4 },

  createRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 6 },
  createIconBox: {
    width: 54,
    height: 54,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  createIconGlyph: { color: theme.white, fontSize: 24 },

  favHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: theme.panel,
    borderWidth: 1,
    borderColor: theme.glassBorder,
    marginBottom: 14,
  },
  favCover: { width: 64, height: 64, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  favHeart: { color: '#ffffff', fontSize: 30 },
  favTitle: { color: theme.white, fontSize: 21, fontWeight: '900', marginTop: 3 },
  favToolbar: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  bigPlayBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f4f5f8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigPlayGlyph: { color: '#0a0b0e', fontSize: 16, fontWeight: '900', marginLeft: 2 },
  toolBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  toolBtnActive: { backgroundColor: 'rgba(255,255,255,0.18)', borderColor: 'rgba(255,255,255,0.34)' },
  toolText: { color: theme.white, fontSize: 12, fontWeight: '700' },

  empty: { color: theme.muted, textAlign: 'center', paddingVertical: 28, fontSize: 12.5, lineHeight: 19 },
  scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.72)' },
  modalCard: {
    backgroundColor: '#14161b',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 22,
    paddingBottom: 34,
  },
  modalTitle: { color: theme.white, fontSize: 21, fontWeight: '900', marginTop: 4, marginBottom: 14 },
  modalInput: {
    minHeight: 46,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: '#0c0d10',
    color: theme.white,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  cancelBtn: { paddingVertical: 11, paddingHorizontal: 14 },
  cancelText: { color: theme.silver, fontSize: 13, fontWeight: '700' },
  confirmBtn: { backgroundColor: theme.platinum, borderRadius: 999, paddingVertical: 11, paddingHorizontal: 18 },
  confirmText: { color: '#090a0d', fontSize: 13, fontWeight: '800' },
  pickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.line,
  },
});
