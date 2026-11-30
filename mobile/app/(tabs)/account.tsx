import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Session } from '@supabase/supabase-js';
import { cloudConfigured, supabase } from '../../src/lib/supabase';
import { useMusic } from '../../src/providers/MusicProvider';
import { theme } from '../../src/theme';

export default function AccountScreen() {
  const [session, setSession] = useState<Session | null>(null);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const { favorites, playlists, cloudReady } = useMusic();

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const submit = async () => {
    if (!supabase) return;
    if (!email.trim() || password.length < 8) { Alert.alert('Проверь данные', 'Введи e-mail и пароль не короче 8 символов.'); return; }
    setBusy(true);
    try {
      const result = mode === 'signup'
        ? await supabase.auth.signUp({ email: email.trim(), password })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (result.error) throw result.error;
      if (mode === 'signup' && !result.data.session) Alert.alert('Проверь почту', 'Для входа подтверди адрес e-mail по ссылке из письма.');
      setPassword('');
    } catch (error) {
      Alert.alert('Не получилось войти', error instanceof Error ? error.message : 'Проверь подключение и данные.');
    } finally { setBusy(false); }
  };

  const signOut = async () => { if (!supabase) return; await supabase.auth.signOut(); setSession(null); };

  return <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.eyebrow}>ПРОФИЛЬ STEVSMEDIA</Text><Text style={styles.title}>Твоя музыка —{ '\n' }на всех устройствах.</Text>
      {session ? <View style={styles.card}>
        <View style={styles.accountAvatar}><Text style={styles.avatarText}>SM</Text></View>
        <Text style={styles.accountName}>{session.user.email}</Text><Text style={styles.status}>{cloudReady ? 'Аккаунт подключён · медиатека синхронизирована' : 'Аккаунт подключён · загружаю медиатеку…'}</Text>
        <View style={styles.stats}><View><Text style={styles.statValue}>{favorites.length}</Text><Text style={styles.statLabel}>ИЗБРАННОЕ</Text></View><View><Text style={styles.statValue}>{playlists.length}</Text><Text style={styles.statLabel}>ПЛЕЙЛИСТЫ</Text></View></View>
        <Pressable onPress={signOut} style={styles.secondary}><Text style={styles.secondaryText}>Выйти из аккаунта</Text></Pressable>
      </View> : <View style={styles.card}>
        {!cloudConfigured ? <>
          <View style={styles.accountAvatar}><Text style={styles.avatarText}>SM</Text></View><Text style={styles.cardTitle}>Пока слушаем локально</Text><Text style={styles.description}>Треки, избранное и плейлисты сохраняются на этом телефоне. Чтобы входить на iPhone и Android под одним аккаунтом, добавь ключи Supabase в файл mobile/.env и примени схему из supabase/schema.sql.</Text>
          <View style={styles.offlinePill}><View style={styles.dot} /><Text style={styles.offlineText}>ЛОКАЛЬНЫЙ РЕЖИМ</Text></View>
          <Text style={styles.setupHint}>Вход и облачная синхронизация уже подготовлены в приложении, но ещё не подключены к облачному проекту.</Text>
        </> : <>
          <View style={styles.switcher}><Pressable onPress={() => setMode('signin')} style={[styles.switch, mode === 'signin' && styles.activeSwitch]}><Text style={[styles.switchText, mode === 'signin' && styles.activeSwitchText]}>Войти</Text></Pressable><Pressable onPress={() => setMode('signup')} style={[styles.switch, mode === 'signup' && styles.activeSwitch]}><Text style={[styles.switchText, mode === 'signup' && styles.activeSwitchText]}>Регистрация</Text></Pressable></View>
          <Text style={styles.fieldLabel}>E-MAIL</Text><TextInput value={email} onChangeText={setEmail} placeholder="name@example.com" placeholderTextColor={theme.dim} autoCapitalize="none" keyboardType="email-address" autoComplete="email" style={styles.input} />
          <Text style={styles.fieldLabel}>ПАРОЛЬ</Text><TextInput value={password} onChangeText={setPassword} placeholder="Не короче 8 символов" placeholderTextColor={theme.dim} secureTextEntry autoCapitalize="none" style={styles.input} />
          <Pressable onPress={submit} disabled={busy} style={({ pressed }) => [styles.primary, pressed && styles.pressed]}>{busy ? <ActivityIndicator color="#111" /> : <Text style={styles.primaryText}>{mode === 'signup' ? 'Создать аккаунт' : 'Войти'}</Text>}</Pressable>
          <Text style={styles.description}>Избранное и плейлисты синхронизируются между устройствами. Аудиофайлы остаются локально.</Text>
        </>}
      </View>}
      <View style={styles.security}><Text style={styles.securityTitle}>ТВОЯ МЕДИАТЕКА</Text><Text style={styles.securityText}>Плейлисты и отметки «Нравится» сохраняются. Вход работает через защищённый сервис Supabase; пароли приложение не хранит.</Text></View>
    </ScrollView>
  </KeyboardAvoidingView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg }, content: { padding: 20, paddingTop: 24, paddingBottom: 28 }, eyebrow: { color: theme.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1.6 }, title: { color: theme.white, fontSize: 29, lineHeight: 34, fontWeight: '900', marginTop: 9, marginBottom: 21 }, card: { backgroundColor: '#16181a', borderRadius: 17, borderColor: '#303235', borderWidth: 1, padding: 18 }, accountAvatar: { height: 58, width: 58, borderRadius: 30, borderWidth: 1, borderColor: '#85878b', backgroundColor: '#0d0e0f', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }, avatarText: { color: theme.white, fontSize: 17, fontWeight: '900', fontStyle: 'italic', letterSpacing: -2 }, cardTitle: { color: theme.white, fontSize: 18, fontWeight: '800', marginBottom: 9 }, description: { color: theme.muted, fontSize: 12, lineHeight: 19, marginTop: 10 }, offlinePill: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 18, alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 11, borderRadius: 18, backgroundColor: '#252729' }, dot: { width: 6, height: 6, borderRadius: 4, backgroundColor: '#ccc' }, offlineText: { color: '#e3e3e3', fontSize: 9, fontWeight: '800', letterSpacing: 1 }, setupHint: { color: theme.dim, fontSize: 10, lineHeight: 16, marginTop: 13 }, switcher: { flexDirection: 'row', backgroundColor: '#0e0f10', padding: 4, borderRadius: 10, marginBottom: 20 }, switch: { flex: 1, borderRadius: 8, paddingVertical: 10, alignItems: 'center' }, activeSwitch: { backgroundColor: '#e7e8e7' }, switchText: { color: theme.muted, fontSize: 12, fontWeight: '700' }, activeSwitchText: { color: '#121314' }, fieldLabel: { color: theme.muted, fontWeight: '800', letterSpacing: 1.2, fontSize: 9, marginBottom: 8, marginTop: 5 }, input: { borderWidth: 1, borderColor: '#3b3d3f', backgroundColor: '#101112', color: theme.white, borderRadius: 9, paddingHorizontal: 12, minHeight: 47, marginBottom: 14, fontSize: 13 }, primary: { backgroundColor: '#f1f1ef', height: 47, alignItems: 'center', justifyContent: 'center', borderRadius: 25, marginTop: 5 }, primaryText: { color: '#101112', fontWeight: '900', fontSize: 12 }, pressed: { opacity: 0.7 }, security: { marginTop: 22, borderTopColor: theme.line, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 18 }, securityTitle: { color: '#b8b9bb', letterSpacing: 1.4, fontSize: 9, fontWeight: '800' }, securityText: { color: theme.dim, fontSize: 11, lineHeight: 17, marginTop: 8 }, accountName: { color: theme.white, fontSize: 16, fontWeight: '800' }, status: { color: '#bbb', fontSize: 11, marginTop: 6 }, stats: { flexDirection: 'row', gap: 35, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.line, paddingVertical: 15, marginVertical: 16 }, statValue: { color: theme.white, fontSize: 18, fontWeight: '900' }, statLabel: { color: theme.muted, fontSize: 8, letterSpacing: 1.2, marginTop: 3 }, secondary: { alignSelf: 'flex-start', paddingVertical: 10, paddingHorizontal: 15, borderWidth: 1, borderColor: '#444', borderRadius: 20 }, secondaryText: { color: theme.white, fontWeight: '700', fontSize: 11 },
});
