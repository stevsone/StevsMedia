import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { tracks } from '../../src/data/tracks';
import { TrackRow } from '../../components/TrackRow';
import { useMusic } from '../../src/providers/MusicProvider';
import { theme } from '../../src/theme';

export default function HomeScreen() {
  const { play, favorites, toggleFavorite, allTracks } = useMusic();
  const picks = allTracks.filter((track) => track.id !== 'emin-nilsen-bastilla');
  return <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <View style={styles.top}><Image source={require('../../assets/stevsmedia-logo.png')} style={styles.logo} /><Pressable style={styles.avatar} onPress={() => router.navigate('/(tabs)/account')}><Text style={styles.avatarText}>S</Text></Pressable></View>
    <Text style={styles.greeting}>С возвращением</Text>
    <Text style={styles.title}>Твой звук.<Text style={styles.muted}> Твой момент.</Text></Text>
    <Pressable onPress={() => play(picks[0], picks)} style={({ pressed }) => [styles.hero, pressed && styles.pressed]}>
      <LinearGradient colors={['#202327', '#0c0d0f', '#161719']} style={StyleSheet.absoluteFill} />
      <View style={styles.heroTop}><View><Text style={styles.eyebrow}>STEVSMEDIA · MIX 001</Text><Text style={styles.heroTitle}>Твой ритм</Text><Text style={styles.heroSub}>Фанк, phonk и свежие находки</Text></View><View style={styles.heroLogo}><Text style={styles.sm}>SM</Text></View></View>
      <View style={styles.heroBottom}><Text style={styles.whiteCaps}>СЛУШАТЬ ПОДБОРКУ</Text><View style={styles.circle}><Text style={styles.playGlyph}>▶</Text></View></View>
    </Pressable>
    <View style={styles.sectionHead}><View><Text style={styles.eyebrow}>ПОД ТВОЙ ВКУС</Text><Text style={styles.sectionTitle}>Быстрый выбор</Text></View></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tiles}>
      {['Любимые треки', 'Монтежем', 'Brazilian phonk', 'ASTARYU'].map((name, index) => {
        const palette = ['#34343a', '#403438', '#443632', '#333b3d'];
        const list = index === 0 ? allTracks.filter((track) => favorites.includes(track.id)) : index === 1 ? picks.filter((track) => track.title.toLowerCase().includes('montagem') || track.title.toLowerCase().includes('mtg')) : index === 2 ? allTracks.filter((track) => track.id === 'emin-nilsen-bastilla' || track.id === 'import-funk-malaya') : picks.filter((track) => track.artist.includes('ASTARYU'));
        return <Pressable key={name} onPress={() => list[0] && play(list[0], list)} style={({ pressed }) => [styles.tile, { backgroundColor: palette[index] }, pressed && styles.pressed]}><Text style={styles.tileMark}>{index === 0 ? '♥' : 'SM'}</Text><Text style={styles.tileTitle}>{name}</Text><Text style={styles.tileCount}>{list.length} ТРЕКОВ</Text><View style={styles.tilePlay}><Text style={styles.playGlyph}>▶</Text></View></Pressable>;
      })}
    </ScrollView>
    <View style={styles.sectionHead}><View><Text style={styles.eyebrow}>ТВОЯ НЕДЕЛЯ</Text><Text style={styles.sectionTitle}>Слушай дальше</Text></View><Pressable onPress={() => router.navigate('/(tabs)/library')}><Text style={styles.link}>Все →</Text></Pressable></View>
    {picks.slice(0, 5).map((track) => <TrackRow key={track.id} track={track} onPlay={() => play(track, picks)} favorite={favorites.includes(track.id)} onFavorite={() => toggleFavorite(track.id)} />)}
    <View style={styles.sectionHead}><View><Text style={styles.eyebrow}>ЛИЦЕНЗИРОВАННАЯ ЗАПИСЬ</Text><Text style={styles.sectionTitle}>Открытый phonk</Text></View></View>
    <TrackRow track={tracks[10]} onPlay={() => play(tracks[10])} favorite={favorites.includes('emin-nilsen-bastilla')} onFavorite={() => toggleFavorite('emin-nilsen-bastilla')} />
    <Text style={styles.license}>BASTILLA | BRAZILIAN PHONK · CC BY 4.0. При публикации аудио сохраняй атрибуцию из CREDITS.md.</Text>
  </ScrollView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg }, content: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 20 }, top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 26 }, logo: { width: 148, height: 43, resizeMode: 'contain' }, avatar: { width: 34, height: 34, borderRadius: 20, backgroundColor: '#1e2022', borderWidth: 1, borderColor: '#36383a', alignItems: 'center', justifyContent: 'center' }, avatarText: { color: theme.white, fontWeight: '800' },
  greeting: { color: theme.muted, fontSize: 13, marginBottom: 7 }, title: { color: theme.white, fontSize: 26, lineHeight: 31, fontWeight: '800', letterSpacing: -0.6 }, muted: { color: theme.muted }, hero: { minHeight: 205, borderRadius: 18, padding: 18, marginTop: 20, overflow: 'hidden', borderWidth: 1, borderColor: '#ffffff1c' }, pressed: { opacity: 0.76 }, heroTop: { flexDirection: 'row', justifyContent: 'space-between' }, eyebrow: { color: '#a6a8ab', letterSpacing: 1.6, fontSize: 9, fontWeight: '800' }, heroTitle: { color: '#fff', fontSize: 27, fontWeight: '900', marginTop: 12 }, heroSub: { color: '#b3b5b8', fontSize: 12, marginTop: 5 }, heroLogo: { width: 88, height: 88, borderRadius: 44, borderWidth: 1, borderColor: '#ffffff48', alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff09', transform: [{ rotate: '-8deg' }] }, sm: { color: '#fff', fontSize: 29, fontWeight: '900', fontStyle: 'italic', letterSpacing: -3 }, heroBottom: { marginTop: 23, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, whiteCaps: { color: '#ddd', fontSize: 9, letterSpacing: 1.5, fontWeight: '800' }, circle: { width: 39, height: 39, borderRadius: 22, backgroundColor: '#f3f3f2', alignItems: 'center', justifyContent: 'center' }, playGlyph: { color: '#0a0b0c', fontSize: 13, fontWeight: '900', marginLeft: 2 },
  sectionHead: { marginTop: 30, marginBottom: 12, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }, sectionTitle: { color: theme.white, fontSize: 19, fontWeight: '800', marginTop: 5 }, link: { color: '#b9bbbe', fontSize: 12, fontWeight: '700', paddingBottom: 3 }, tiles: { gap: 10, paddingRight: 18 }, tile: { width: 150, height: 136, borderRadius: 12, padding: 13, overflow: 'hidden', justifyContent: 'space-between' }, tileMark: { color: '#fff9', fontWeight: '900', fontSize: 14, letterSpacing: 2 }, tileTitle: { color: '#fff', fontWeight: '800', fontSize: 14 }, tileCount: { color: '#d1d1d1a6', fontSize: 8, letterSpacing: 1.2, fontWeight: '800', marginTop: -8 }, tilePlay: { position: 'absolute', right: 10, bottom: 10, width: 29, height: 29, borderRadius: 18, backgroundColor: '#ffffffdf', alignItems: 'center', justifyContent: 'center' }, license: { color: theme.dim, fontSize: 10, lineHeight: 15, marginTop: 6 },
});
