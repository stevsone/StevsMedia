import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { BrowseGenre, browseGenres } from '../../src/data/tracks';
import { TrackRow } from '../../components/TrackRow';
import { useMusic } from '../../src/providers/MusicProvider';
import { theme, trackCountLabel } from '../../src/theme';

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [activeGenre, setActiveGenre] = useState<BrowseGenre | null>(null);
  const {
    current,
    playing,
    play,
    favorites,
    toggleFavorite,
    addToQueue,
    allSearchableTracks,
  } = useMusic();

  const trimmed = query.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!trimmed) return [];
    const aliases: Record<string, string> = {
      'замедленный': 'slowed',
      'ускоренный': 'sped up',
      'монтежем': 'montagem',
    };
    const needle = aliases[trimmed] || trimmed;
    return allSearchableTracks.filter((track) =>
      `${track.title} ${track.artist} ${track.album} ${track.versionLabel} ${track.style}`
        .toLowerCase()
        .includes(needle)
    );
  }, [allSearchableTracks, trimmed]);

  const genreTracks = useMemo(() => {
    if (!activeGenre) return [];
    return allSearchableTracks.filter(activeGenre.filter);
  }, [activeGenre, allSearchableTracks]);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top + 10, 22) }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>ПОИСК И ОБЗОР</Text>
      <Text style={styles.title}>Что включим?</Text>

      <View style={styles.searchBox}>
        <Text style={styles.searchGlyph}>⌕</Text>
        <TextInput
          value={query}
          onChangeText={(text) => {
            setQuery(text);
            if (text.trim()) setActiveGenre(null);
          }}
          placeholder="Трек, BONES, Slowed, Sped Up…"
          placeholderTextColor={theme.dim}
          style={styles.input}
          returnKeyType="search"
        />
        {Boolean(query) && (
          <Pressable onPress={() => setQuery('')} hitSlop={10}>
            <Text style={styles.clearX}>×</Text>
          </Pressable>
        )}
      </View>

      {/* Search results mode */}
      {Boolean(trimmed) ? (
        <>
          <Text style={styles.resultCount}>{trackCountLabel(searchResults.length).toUpperCase()}</Text>
          {searchResults.length ? (
            searchResults.map((track) => (
              <TrackRow
                key={track.id}
                track={track}
                active={current?.id === track.id}
                playing={playing}
                onPlay={() => play(track, searchResults)}
                favorite={favorites.includes(track.id)}
                onFavorite={() => toggleFavorite(track.id)}
                onAddQueue={() => addToQueue(track)}
              />
            ))
          ) : (
            <Text style={styles.empty}>Ничего не найдено по запросу «{query}».</Text>
          )}
        </>
      ) : activeGenre ? (
        /* Category tracks view (no stray list under cards!) */
        <View>
          <Pressable onPress={() => setActiveGenre(null)} style={styles.backBtn}>
            <Text style={styles.backText}>← Все жанры</Text>
          </Pressable>
          <View style={styles.catHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>{activeGenre.tag}</Text>
              <Text style={styles.catTitle}>{activeGenre.title}</Text>
              <Text style={styles.catSub}>
                {activeGenre.subtitle} · {trackCountLabel(genreTracks.length)}
              </Text>
            </View>
            <Pressable
              onPress={() => genreTracks[0] && play(genreTracks[0], genreTracks)}
              style={styles.catPlayBtn}
            >
              <Text style={styles.catPlayGlyph}>▶</Text>
            </Pressable>
          </View>
          {genreTracks.map((track, index) => (
            <TrackRow
              key={track.id}
              track={track}
              index={index}
              active={current?.id === track.id}
              playing={playing}
              onPlay={() => play(track, genreTracks)}
              favorite={favorites.includes(track.id)}
              onFavorite={() => toggleFavorite(track.id)}
              onAddQueue={() => addToQueue(track)}
            />
          ))}
        </View>
      ) : (
        /* Vinyl Genre Grid */
        <View>
          <View style={styles.quickArtists}>
            <Pressable onPress={() => router.push('/artist/BONES' as never)} style={styles.chipBtn}>
              <Text style={styles.chipText}>☾ BONES</Text>
            </Pressable>
            <Pressable onPress={() => setQuery('Slowed')} style={styles.chipBtn}>
              <Text style={styles.chipText}>Slowed</Text>
            </Pressable>
            <Pressable onPress={() => setQuery('Super Slowed')} style={styles.chipBtn}>
              <Text style={styles.chipText}>Super Slowed</Text>
            </Pressable>
            <Pressable onPress={() => setQuery('Sped Up')} style={styles.chipBtn}>
              <Text style={styles.chipText}>Sped Up</Text>
            </Pressable>
          </View>

          <Text style={styles.sectionLabel}>ВИНИЛОВЫЕ ЖАНРЫ И ПОДБОРКИ</Text>
          <View style={styles.vinylGrid}>
            {browseGenres.map((genre) => {
              const count = allSearchableTracks.filter(genre.filter).length;
              return (
                <Pressable
                  key={genre.id}
                  onPress={() => setActiveGenre(genre)}
                  style={({ pressed }) => [styles.vinylCard, pressed && styles.pressed]}
                >
                  <View style={styles.vinylStage}>
                    {/* Protruding grooved black vinyl disc */}
                    <View style={styles.vinylDisc}>
                      <View style={styles.vinylGrooveOuter}>
                        <View style={styles.vinylLabel}>
                          <Text style={styles.vinylSm}>SM</Text>
                        </View>
                      </View>
                    </View>
                    {/* Album sleeve */}
                    <View style={styles.vinylSleeve}>
                      <Image source={genre.cover} style={styles.coverImg} />
                    </View>
                  </View>
                  <Text style={styles.genreTag}>{genre.tag}</Text>
                  <Text numberOfLines={1} style={styles.genreTitle}>{genre.title}</Text>
                  <Text numberOfLines={1} style={styles.genreSub}>{trackCountLabel(count)}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  eyebrow: { color: theme.muted, fontSize: 9, letterSpacing: 1.5, fontWeight: '800' },
  title: { color: theme.white, fontSize: 28, fontWeight: '900', letterSpacing: -0.6, marginTop: 4, marginBottom: 14 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(26, 28, 34, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 48,
    marginBottom: 18,
  },
  searchGlyph: { color: theme.silver, fontSize: 19 },
  input: { flex: 1, color: theme.white, fontSize: 14, paddingVertical: 10 },
  clearX: { color: theme.muted, fontSize: 22, paddingHorizontal: 4 },

  quickArtists: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  chipBtn: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  chipText: { color: theme.platinum, fontSize: 11.5, fontWeight: '700' },

  sectionLabel: { color: theme.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.3, marginBottom: 12 },
  vinylGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  vinylCard: {
    width: '48.4%',
    padding: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(21, 23, 28, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
  },
  vinylStage: { height: 84, justifyContent: 'center', marginBottom: 10 },
  vinylSleeve: {
    width: 78,
    height: 78,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    zIndex: 2,
  },
  coverImg: { width: '100%', height: '100%' },
  vinylDisc: {
    position: 'absolute',
    left: 44,
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#0e0f12',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  vinylGrooveOuter: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vinylLabel: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#d8dbe2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vinylSm: { color: '#0a0b0e', fontSize: 7.5, fontWeight: '900', fontStyle: 'italic' },
  genreTag: { color: theme.dim, fontSize: 8.5, fontWeight: '800', letterSpacing: 0.9 },
  genreTitle: { color: theme.white, fontSize: 14, fontWeight: '800', marginTop: 3 },
  genreSub: { color: theme.muted, fontSize: 10.5, marginTop: 2 },

  backBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginBottom: 14,
  },
  backText: { color: theme.white, fontSize: 12, fontWeight: '700' },
  catHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  catTitle: { color: theme.white, fontSize: 24, fontWeight: '900', marginTop: 3 },
  catSub: { color: theme.muted, fontSize: 12, marginTop: 4 },
  catPlayBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f4f5f8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  catPlayGlyph: { color: '#0a0b0e', fontSize: 16, fontWeight: '900', marginLeft: 2 },

  resultCount: { color: theme.muted, fontSize: 9.5, fontWeight: '800', letterSpacing: 1.4, marginBottom: 8 },
  empty: { color: theme.muted, textAlign: 'center', paddingVertical: 28, fontSize: 13 },
  pressed: { opacity: 0.76 },
});
