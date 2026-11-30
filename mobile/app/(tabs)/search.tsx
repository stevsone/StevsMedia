import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { TrackRow } from '../../components/TrackRow';
import { useMusic } from '../../src/providers/MusicProvider';
import { theme } from '../../src/theme';

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const { play, favorites, toggleFavorite, allTracks } = useMusic();
  const results = useMemo(() => allTracks.filter((track) => `${track.title} ${track.artist} ${track.album}`.toLowerCase().includes(query.trim().toLowerCase())), [allTracks, query]);
  return <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Text style={styles.eyebrow}>ПОИСК</Text><Text style={styles.title}>Что включим?</Text>
    <TextInput value={query} onChangeText={setQuery} placeholder="Трек, исполнитель или альбом" placeholderTextColor={theme.dim} style={styles.input} returnKeyType="search" />
    {!query && <><Text style={styles.eyebrow}>НАЧНИ С ЖАНРА</Text><View style={styles.grid}>{['Brazilian phonk', 'Montagem', 'ASTARYU', 'TIKI TIKI'].map((genre, index) => <View key={genre} style={[styles.genre, { backgroundColor: ['#34292a', '#353033', '#293033', '#303033'][index] }]}><Text style={styles.genreCode}>0{index + 1} / SM</Text><Text style={styles.genreTitle}>{genre}</Text></View>)}</View><Text style={styles.sectionTitle}>Твоя музыка</Text></>}
    {query && <Text style={styles.resultCount}>{results.length} ТРЕКОВ</Text>}
    {results.map((track) => <TrackRow key={track.id} track={track} onPlay={() => play(track, results)} favorite={favorites.includes(track.id)} onFavorite={() => toggleFavorite(track.id)} />)}
  </ScrollView>;
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: theme.bg }, content: { padding: 20, paddingBottom: 30 }, eyebrow: { color: theme.muted, fontSize: 9, letterSpacing: 1.7, fontWeight: '800' }, title: { color: theme.white, fontSize: 29, fontWeight: '900', marginTop: 7, marginBottom: 18 }, input: { backgroundColor: theme.panel2, color: theme.white, minHeight: 52, borderRadius: 12, paddingHorizontal: 16, borderColor: '#35373a', borderWidth: 1, marginBottom: 28, fontSize: 14 }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12, marginBottom: 27 }, genre: { width: '48%', minHeight: 95, borderRadius: 12, padding: 13, justifyContent: 'space-between' }, genreCode: { color: '#d5d5d5a0', fontSize: 9, letterSpacing: 1.2 }, genreTitle: { color: theme.white, fontSize: 14, fontWeight: '800' }, sectionTitle: { color: theme.white, fontWeight: '800', fontSize: 18, marginBottom: 10 }, resultCount: { color: theme.muted, fontSize: 9, letterSpacing: 1.5, fontWeight: '800', marginBottom: 8 } });
