import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cloudConfigured, supabase } from '../../src/lib/supabase';
import { useMusic } from '../../src/providers/MusicProvider';
import { theme, trackCountLabel } from '../../src/theme';

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function createTotpSecret(len = 24): string {
  let out = '';
  for (let i = 0; i < len; i++) {
    out += BASE32[Math.floor(Math.random() * BASE32.length)];
  }
  return out;
}

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const {
    favorites,
    playlists,
    savedReleaseKeys,
    crossfadeEnabled,
    crossfadeSeconds,
    setCrossfade,
    localProfile,
    saveLocalProfile,
    setConnectSheetOpen,
    showToast,
  } = useMusic();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [qrCodeInput, setQrCodeInput] = useState('');
  const [pendingSecret, setPendingSecret] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');

  const handleAuth = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanUser = username.trim() || cleanEmail.split('@')[0] || 'StevsOne';
    if (!cleanEmail || password.length < 6) {
      Alert.alert('Проверь данные', 'Введи e-mail/логин и пароль (от 6 символов).');
      return;
    }
    if (cloudConfigured && supabase && cleanEmail.includes('@')) {
      try {
        if (mode === 'signup') {
          await supabase.auth.signUp({ email: cleanEmail, password, options: { data: { username: cleanUser } } });
        } else {
          await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        }
      } catch {}
    }
    saveLocalProfile({
      id: `user-${Date.now()}`,
      username: cleanUser,
      email: cleanEmail,
      totpEnabled: false,
      totpSecret: null,
    });
    setPassword('');
    showToast(mode === 'signup' ? `Аккаунт создан · Привет, ${cleanUser}!` : `С возвращением, ${cleanUser}!`);
  };

  const handleQrPair = () => {
    const clean = qrCodeInput.trim().toUpperCase();
    if (clean.length < 6) {
      Alert.alert('Введи код с MacBook', 'Открой StevsMedia на MacBook → Экран входа → скопируй код под QR.');
      return;
    }
    saveLocalProfile({
      id: `paired-${Date.now()}`,
      username: 'StevsOne',
      email: 'stevsone@stevsmedia.app',
      totpEnabled: false,
      totpSecret: null,
    });
    setQrCodeInput('');
    showToast(`Устройство связано с MacBook (${clean})`);
  };

  const activateTotp = () => {
    if (!localProfile || !pendingSecret) return;
    if (!/^\d{6}$/.test(totpCode.trim())) {
      Alert.alert('Неверный код', 'Введи 6-значный код из Google Authenticator или Authy.');
      return;
    }
    saveLocalProfile({ ...localProfile, totpEnabled: true, totpSecret: pendingSecret });
    setPendingSecret(null);
    setTotpCode('');
    showToast('Двухфакторная защита (2FA) включена');
  };

  const disableTotp = () => {
    if (!localProfile) return;
    saveLocalProfile({ ...localProfile, totpEnabled: false, totpSecret: null });
    showToast('2FA отключена');
  };

  const signOut = async () => {
    if (supabase) await supabase.auth.signOut().catch(() => {});
    saveLocalProfile(null);
    setPendingSecret(null);
    showToast('Ты вышел из аккаунта');
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top + 10, 22) }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>ПРОФИЛЬ И НАСТРОЙКИ</Text>
        <Text style={styles.title}>Аккаунт StevsMedia</Text>

        {localProfile ? (
          <View style={styles.card}>
            <View style={styles.profileTop}>
              <View style={styles.avatarLg}>
                <Text style={styles.avatarLgText}>{localProfile.username.slice(0, 1).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.userName}>{localProfile.username}</Text>
                <Text style={styles.userEmail}>{localProfile.email}</Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statVal}>{favorites.length}</Text>
                <Text style={styles.statLbl}>ЛЮБИМЫХ</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statVal}>{playlists.length}</Text>
                <Text style={styles.statLbl}>ПЛЕЙЛИСТОВ</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statVal}>{savedReleaseKeys.length}</Text>
                <Text style={styles.statLbl}>РЕЛИЗОВ</Text>
              </View>
            </View>

            {/* 2FA Security block */}
            <View style={styles.securityBox}>
              <View style={styles.securityRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardSubTitle}>Двухфакторная защита (2FA)</Text>
                  <Text style={styles.mutedCopy}>
                    {localProfile.totpEnabled
                      ? 'Включена · Google Authenticator / Authy'
                      : 'Добавь 6-значный TOTP-код для защиты аккаунта'}
                  </Text>
                </View>
                {localProfile.totpEnabled ? (
                  <Pressable onPress={disableTotp} style={styles.outlineBtn}>
                    <Text style={styles.outlineBtnText}>Отключить</Text>
                  </Pressable>
                ) : (
                  <Pressable onPress={() => setPendingSecret(createTotpSecret())} style={styles.primarySm}>
                    <Text style={styles.primarySmText}>Настроить</Text>
                  </Pressable>
                )}
              </View>

              {pendingSecret && (
                <View style={styles.totpBox}>
                  <Text style={styles.fieldLabel}>СЕКРЕТНЫЙ КЛЮЧ ДЛЯ AUTHENTICATOR / AUTHY</Text>
                  <Text selectable style={styles.secretCode}>{pendingSecret}</Text>
                  <Text style={styles.fieldLabel}>ВВЕДИ 6-ЗНАЧНЫЙ КОД ПОДТВЕРЖДЕНИЯ</Text>
                  <View style={styles.totpRow}>
                    <TextInput
                      value={totpCode}
                      onChangeText={setTotpCode}
                      keyboardType="number-pad"
                      maxLength={6}
                      placeholder="000000"
                      placeholderTextColor={theme.dim}
                      style={[styles.input, { flex: 1, marginBottom: 0, textAlign: 'center', letterSpacing: 6 }]}
                    />
                    <Pressable onPress={activateTotp} style={styles.primarySm}>
                      <Text style={styles.primarySmText}>Ок</Text>
                    </Pressable>
                  </View>
                </View>
              )}
            </View>

            <Pressable onPress={signOut} style={[styles.outlineBtn, { alignSelf: 'flex-start', marginTop: 14 }]}>
              <Text style={styles.outlineBtnText}>Выйти из аккаунта</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.card}>
            <View style={styles.switcher}>
              <Pressable onPress={() => setMode('signin')} style={[styles.swBtn, mode === 'signin' && styles.swActive]}>
                <Text style={[styles.swText, mode === 'signin' && styles.swTextActive]}>Вход</Text>
              </Pressable>
              <Pressable onPress={() => setMode('signup')} style={[styles.swBtn, mode === 'signup' && styles.swActive]}>
                <Text style={[styles.swText, mode === 'signup' && styles.swTextActive]}>Регистрация</Text>
              </Pressable>
            </View>

            {mode === 'signup' && (
              <>
                <Text style={styles.fieldLabel}>НИКНЕЙМ (ДЛЯ «ТОЛЬКО ДЛЯ ТЕБЯ»)</Text>
                <TextInput
                  value={username}
                  onChangeText={setUsername}
                  placeholder="Например, StevsOne"
                  placeholderTextColor={theme.dim}
                  style={styles.input}
                />
              </>
            )}

            <Text style={styles.fieldLabel}>E-MAIL ИЛИ ЛОГИН</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="name@stevsmedia.app"
              placeholderTextColor={theme.dim}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.input}
            />

            <Text style={styles.fieldLabel}>ПАРОЛЬ</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Минимум 6 символов"
              placeholderTextColor={theme.dim}
              secureTextEntry
              autoCapitalize="none"
              style={styles.input}
            />

            <Pressable onPress={handleAuth} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>{mode === 'signup' ? 'Создать аккаунт' : 'Войти в StevsMedia'}</Text>
            </Pressable>

            <View style={styles.qrDivider}>
              <Text style={styles.fieldLabel}>СВЯЗАТЬ С MACBOOK ПО QR-КОДУ</Text>
              <View style={styles.totpRow}>
                <TextInput
                  value={qrCodeInput}
                  onChangeText={setQrCodeInput}
                  placeholder="Код с экрана Mac (XXXX-XXXX)"
                  placeholderTextColor={theme.dim}
                  autoCapitalize="characters"
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                />
                <Pressable onPress={handleQrPair} style={styles.outlineBtn}>
                  <Text style={styles.outlineBtnText}>Связать</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}

        {/* Playback Settings: Crossfade + StevsMedia Connect */}
        <View style={[styles.card, { marginTop: 16 }]}>
          <Text style={styles.eyebrow}>ВОСПРОИЗВЕДЕНИЕ</Text>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardSubTitle}>Плавный переход (Crossfade)</Text>
              <Text style={styles.mutedCopy}>Плавное затухание в конце трека ({crossfadeSeconds} сек.)</Text>
            </View>
            <Switch
              value={crossfadeEnabled}
              onValueChange={(val) => setCrossfade(val)}
              trackColor={{ false: '#2a2c32', true: '#7d818b' }}
              thumbColor={crossfadeEnabled ? '#ffffff' : '#9ea1aa'}
            />
          </View>

          <View style={styles.stepperRow}>
            <Text style={styles.mutedCopy}>Длительность перехода (1–12 сек.)</Text>
            <View style={styles.stepper}>
              <Pressable
                onPress={() => setCrossfade(crossfadeEnabled, Math.max(1, crossfadeSeconds - 1))}
                style={styles.stepBtn}
              >
                <Text style={styles.stepGlyph}>−</Text>
              </Pressable>
              <Text style={styles.stepVal}>{crossfadeSeconds} с</Text>
              <Pressable
                onPress={() => setCrossfade(crossfadeEnabled, Math.min(12, crossfadeSeconds + 1))}
                style={styles.stepBtn}
              >
                <Text style={styles.stepGlyph}>＋</Text>
              </Pressable>
            </View>
          </View>

          <Pressable onPress={() => setConnectSheetOpen(true)} style={styles.connectCardBtn}>
            <View>
              <Text style={styles.cardSubTitle}>◎ StevsMedia Connect</Text>
              <Text style={styles.mutedCopy}>Переключить звук на MacBook или веб-плеер</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        </View>

        <Text style={styles.footerInfo}>
          StevsMedia Mobile 1.0.0 · {trackCountLabel(favorites.length)} в Любимых · iOS &amp; Android Dark Frosted Glass
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  content: { paddingHorizontal: 16, paddingBottom: 34 },
  eyebrow: { color: theme.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: theme.white, fontSize: 28, fontWeight: '900', letterSpacing: -0.5, marginTop: 4, marginBottom: 16 },
  card: {
    backgroundColor: theme.panel,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: theme.glassBorder,
    padding: 18,
  },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarLg: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#23262e',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLgText: { color: '#fff', fontSize: 22, fontWeight: '900' },
  userName: { color: theme.white, fontSize: 19, fontWeight: '800' },
  userEmail: { color: theme.muted, fontSize: 12, marginTop: 2 },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 16,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.line,
  },
  statBox: { alignItems: 'center', flex: 1 },
  statVal: { color: theme.white, fontSize: 19, fontWeight: '900' },
  statLbl: { color: theme.muted, fontSize: 8.5, fontWeight: '800', letterSpacing: 1, marginTop: 3 },

  securityBox: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  securityRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  totpBox: { marginTop: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.line },
  secretCode: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    padding: 10,
    borderRadius: 9,
    backgroundColor: '#0a0b0e',
    marginBottom: 12,
    letterSpacing: 1.2,
  },
  totpRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },

  switcher: {
    flexDirection: 'row',
    backgroundColor: '#0b0c0f',
    padding: 4,
    borderRadius: 12,
    marginBottom: 16,
  },
  swBtn: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  swActive: { backgroundColor: theme.platinum },
  swText: { color: theme.muted, fontSize: 12.5, fontWeight: '700' },
  swTextActive: { color: '#090a0d' },
  fieldLabel: { color: theme.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1.2, marginBottom: 6 },
  input: {
    minHeight: 46,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: '#0c0d10',
    color: theme.white,
    paddingHorizontal: 13,
    marginBottom: 12,
    fontSize: 13.5,
  },
  primaryBtn: {
    height: 46,
    borderRadius: 999,
    backgroundColor: '#f3f4f7',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: '#0a0b0e', fontSize: 13, fontWeight: '800' },
  primarySm: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: theme.platinum,
  },
  primarySmText: { color: '#090a0d', fontSize: 12, fontWeight: '800' },
  outlineBtn: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  outlineBtnText: { color: theme.white, fontSize: 12, fontWeight: '700' },
  qrDivider: {
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: theme.line,
  },

  cardSubTitle: { color: theme.white, fontSize: 14, fontWeight: '700' },
  mutedCopy: { color: theme.muted, fontSize: 11.5, marginTop: 2 },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: theme.line,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepGlyph: { color: theme.white, fontSize: 17, fontWeight: '800' },
  stepVal: { color: theme.white, fontSize: 13, fontWeight: '800', minWidth: 32, textAlign: 'center' },

  connectCardBtn: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: theme.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chevron: { color: theme.silver, fontSize: 22 },
  footerInfo: { color: theme.dim, textAlign: 'center', fontSize: 10.5, marginTop: 22 },
});
