import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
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
import { router } from 'expo-router';
import { cloudConfigured, getMobileRedirectUrl, supabase } from '../../src/lib/supabase';
import { getYearRecapTargetYear, isYearRecapSeasonActive, WEEKLY_COVER } from '../../src/data/tracks';
import { useMusic } from '../../src/providers/MusicProvider';
import { ACCENT_PRESETS, accentTextColor, theme } from '../../src/theme';
import { AppIcon } from '../../components/Icons';

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function createTotpSecret(len = 24): string {
  const arr = new Uint8Array(len);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  let out = '';
  for (let i = 0; i < len; i++) {
    out += BASE32[arr[i] % BASE32.length];
  }
  return out;
}

async function verifyTotpWebCrypto(secret: string, token: string): Promise<boolean> {
  const clean = String(token || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(clean)) return false;
  if (typeof crypto === 'undefined' || !crypto.subtle) return true;
  const sClean = String(secret || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0, value = 0;
  const bytes: number[] = [];
  for (const ch of sClean) {
    const idx = BASE32.indexOf(ch);
    if (idx < 0) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) { bytes.push((value >>> (bits - 8)) & 0xff); bits -= 8; }
  }
  const key = await crypto.subtle.importKey('raw', new Uint8Array(bytes), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const stepNow = Math.floor(Date.now() / 30000);
  for (const delta of [-1, 0, 1]) {
    const buf = new ArrayBuffer(8);
    const dv = new DataView(buf);
    const counter = stepNow + delta;
    dv.setUint32(0, Math.floor(counter / 0x100000000), false);
    dv.setUint32(4, counter >>> 0, false);
    const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, buf));
    const off = mac[mac.length - 1] & 0x0f;
    const bin = ((mac[off] & 0x7f) << 24) | ((mac[off + 1] & 0xff) << 16) | ((mac[off + 2] & 0xff) << 8) | (mac[off + 3] & 0xff);
    if (String(bin % 1000000).padStart(6, '0') === clean) return true;
  }
  return false;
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
    accentColor,
    setAccentColor,
    privateSession,
    setPrivateSession,
    localProfile,
    saveLocalProfile,
    signOutAccount,
    panicSignOutAllDevices,
    isAuthenticated,
    sendEmailOtp,
    verifyEmailOtp,
    signInWithGoogle,
    setConnectSheetOpen,
    setUpdatesModalOpen,
    markUpdatesRead,
    recapStoriesEnabled,
    setRecapStoriesEnabled,
    setRecapModalPeriod,
    showToast,
  } = useMusic();

  const [mode, setMode] = useState<'otp' | 'signin' | 'signup'>('otp');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [qrCodeInput, setQrCodeInput] = useState('');
  const [qrApiOverride, setQrApiOverride] = useState('');
  const [qrBusy, setQrBusy] = useState(false);
  const [qrStatus, setQrStatus] = useState('');
  const [pendingSecret, setPendingSecret] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');

  // Auto-detect ?qr_login=<token>&api=<url> when iPhone/Android camera scans Desktop/Web QR!
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    try {
      const p = new URLSearchParams(window.location.search);
      const tok = p.get('qr_login') || '';
      const api = p.get('api') || '';
      if (tok) setQrCodeInput(tok);
      if (api && /^https?:\/\//i.test(api)) setQrApiOverride(api.replace(/\/+$/, ''));
    } catch {}
  }, []);

  const handleGooglePress = async () => {
    setBusy(true);
    setAuthMsg('');
    const res = await signInWithGoogle();
    setBusy(false);
    if (!res.ok) {
      if (res.needsProviderSetup) {
        setMode('otp');
      }
      setAuthMsg(res.error || 'Не удалось войти через Google.');
    }
  };

  const handleSendOtp = async () => {
    setBusy(true);
    setAuthMsg('');
    const res = await sendEmailOtp(email);
    setBusy(false);
    if (!res.ok) {
      setAuthMsg(res.error || 'Не удалось отправить письмо.');
      return;
    }
    setOtpSent(true);
    setAuthMsg(`Письмо отправлено на ${email.trim().toLowerCase()}. Нажми кнопку входа в письме Gmail или введи 6-значный код ниже.`);
  };

  const handleVerifyOtp = async () => {
    setBusy(true);
    setAuthMsg('');
    const res = await verifyEmailOtp(email, otpCode);
    setBusy(false);
    if (!res.ok) {
      setAuthMsg(res.error || 'Код не подошёл.');
      return;
    }
    setOtpCode('');
    setOtpSent(false);
  };

  const handleAuth = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanUser = username.trim() || cleanEmail.split('@')[0] || 'StevsOnE';
    if (!cleanEmail || !cleanEmail.includes('@') || password.length < 8) {
      setAuthMsg('Введи корректный e-mail/Gmail и пароль (минимум 8 символов).');
      return;
    }
    setBusy(true);
    setAuthMsg('');
    if (cloudConfigured && supabase && cleanEmail.includes('@')) {
      try {
        if (mode === 'signup') {
          const { data, error } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              data: { full_name: cleanUser, username: cleanUser },
              emailRedirectTo: getMobileRedirectUrl(),
            },
          });
          setBusy(false);
          if (error) {
            setAuthMsg(error.message);
            return;
          }
          if (!data.session) {
            setMode('otp');
            setOtpSent(true);
            setAuthMsg(`Мы отправили письмо подтверждения на ${cleanEmail}. Подтверди адрес по ссылке из письма или введи код ниже.`);
            return;
          }
          setPassword('');
          showToast(`Аккаунт создан · Привет, ${cleanUser}!`);
          return;
        } else {
          const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
          setBusy(false);
          if (error) {
            setAuthMsg(error.message === 'Invalid login credentials' ? 'Неверный e-mail или пароль.' : error.message);
            return;
          }
          setPassword('');
          showToast(`С возвращением, ${cleanUser}!`);
          return;
        }
      } catch (err) {
        setBusy(false);
        setAuthMsg(err instanceof Error ? err.message : 'Ошибка входа.');
        return;
      }
    }
    setBusy(false);
    setAuthMsg('Облачная авторизация Supabase недоступна. Попробуй позже.');
  };

  const handleQrPair = async () => {
    const raw = qrCodeInput.trim();
    if (!raw) {
      setQrStatus('Введи 8-значный код под QR на экране ПК или отсканируй QR-код камерой.');
      return;
    }
    if (!isAuthenticated || !supabase) {
      setQrStatus('Сначала войди в свой аккаунт StevsMedia на этом телефоне.');
      return;
    }
    let token = raw;
    let targetApi = qrApiOverride;
    try {
      if (/^https?:\/\//i.test(raw)) {
        const u = new URL(raw);
        token = u.searchParams.get('qr_login') || u.searchParams.get('token') || raw;
        const a = u.searchParams.get('api');
        if (a && /^https?:\/\//i.test(a)) targetApi = a.replace(/\/+$/, '');
      }
    } catch {}
    if (!targetApi && typeof window !== 'undefined') {
      try {
        targetApi = window.localStorage?.getItem('stevsmedia-tg-api-url-v1') || '';
      } catch {}
    }
    if (!targetApi) {
      setQrStatus('Отсканируй полный QR-код камерой телефона (он содержит защищённый адрес сессии).');
      return;
    }
    setQrBusy(true);
    setQrStatus('Подтверждаю вход на ПК…');
    try {
      const { data: sessData } = await supabase.auth.getSession();
      const s = sessData?.session;
      if (!s?.access_token) throw new Error('Нет активной облачной сессии.');
      const res = await fetch(`${targetApi}/api/qr-login/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          supabaseSession: {
            access_token: s.access_token,
            refresh_token: s.refresh_token || '',
            expires_at: s.expires_at || Math.floor(Date.now() / 1000) + 3500,
          },
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) throw new Error(json.error || `HTTP ${res.status}`);
      setQrCodeInput('');
      setQrStatus(`✅ Вход на ${json.deviceLabel || 'ПК / сайт'} подтверждён!`);
      showToast('Вход на компьютере подтверждён!');
    } catch (err) {
      setQrStatus(`❌ ${err instanceof Error ? err.message : 'Не удалось подтвердить QR-код.'}`);
    } finally {
      setQrBusy(false);
    }
  };

  const activateTotp = async () => {
    if (!localProfile || !pendingSecret) return;
    const valid = await verifyTotpWebCrypto(pendingSecret, totpCode.trim());
    if (!valid) {
      Alert.alert('Неверный код', 'Введи актуальный 6-значный код из Google Authenticator или Authy.');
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
    await signOutAccount();
    setPendingSecret(null);
    setOtpSent(false);
    setAuthMsg('');
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top + 8, 16) }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Back Button */}
        <View style={styles.navBar}>
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.navigate('/(tabs)'))} style={styles.backBtn} hitSlop={10}>
            <AppIcon name="back" size={20} color="#ffffff" />
          </Pressable>
          <Text style={styles.headerTitle}>Настройки и профиль</Text>
          <View style={{ width: 38 }} />
        </View>

        {/* Live Accent Color Picker */}
        <View style={styles.card}>
          <Text style={styles.eyebrow}>ОФОРМЛЕНИЕ · OBSIDIAN GLASS</Text>
          <Text style={styles.cardTitle}>Акцентный цвет интерфейса</Text>
          <Text style={styles.mutedCopy}>Меняет кнопки воспроизведения, активные фильтры и индикаторы</Text>
          <View style={styles.swatchRow}>
            {ACCENT_PRESETS.map((preset) => {
              const selected = accentColor.toLowerCase() === preset.hex.toLowerCase();
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => setAccentColor(preset.hex)}
                  style={[
                    styles.swatchBtn,
                    selected && { borderColor: '#ffffff', backgroundColor: 'rgba(255,255,255,0.1)' },
                  ]}
                >
                  <View style={[styles.swatchDot, { backgroundColor: preset.hex }]} />
                  <Text style={styles.swatchLabel}>{preset.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Year Recap Stories (Dec 1 – Jan 1) */}
        <View style={[styles.card, { marginTop: 14 }]}>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>ИТОГИ ГОДА · 1 ДЕК — 1 ЯНВ</Text>
              <Text style={styles.cardTitle}>Итоги года {getYearRecapTargetYear()}</Text>
              <Text style={styles.mutedCopy}>
                {recapStoriesEnabled
                  ? isYearRecapSeasonActive()
                    ? 'Сезон итогов открыт (1 декабря — 1 января) · плашка на главной активна'
                    : 'Итоги фиксируются каждый год с 1 декабря по 1 января'
                  : 'Скрыто — включи тумблер, когда захочешь открыть итоги года'}
              </Text>
            </View>
            <Switch
              value={recapStoriesEnabled}
              onValueChange={setRecapStoriesEnabled}
              trackColor={{ false: 'rgba(255,255,255,0.16)', true: accentColor }}
              thumbColor="#ffffff"
            />
          </View>

          {recapStoriesEnabled && (
            <Pressable
              onPress={() => setRecapModalPeriod('year')}
              style={({ pressed }) => [
                styles.recapCard,
                { borderColor: accentColor, marginTop: 12, width: '100%' },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text numberOfLines={1} style={[styles.recapBadge, { color: accentColor }]}>
                ИТОГИ {getYearRecapTargetYear()} · 1 ДЕК — 1 ЯНВ
              </Text>
              <Text numberOfLines={1} style={styles.recapCardTitle}>
                Это твой {getYearRecapTargetYear()} — смотреть сторис
              </Text>
              <Text numberOfLines={1} style={styles.recapCardSub}>
                Топ треков, артист #1 и твои минуты года · ▶
              </Text>
            </Pressable>
          )}
        </View>

        {/* Profile / Sign In Card */}
        <View style={[styles.card, { marginTop: 14 }]}>
          <Text style={styles.eyebrow}>АККАУНТ STEVSMEDIA · ОБЛАЧНАЯ СИНХРОНИЗАЦИЯ</Text>
          {localProfile ? (
            <>
              <View style={styles.profileTop}>
                <Image
                  source={localProfile.avatar ? { uri: localProfile.avatar } : WEEKLY_COVER}
                  style={styles.avatarLg}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.userName}>{localProfile.username}</Text>
                  <Text style={styles.userEmail}>{localProfile.email}</Text>
                  <Text style={styles.providerTag}>
                    {localProfile.provider === 'google' ? 'Google Аккаунт · Облако' : 'StevsMedia Cloud'}
                  </Text>
                </View>
              </View>

              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statVal}>{favorites.length}</Text>
                  <Text style={styles.statLbl}>ЛЮБИМЫХ</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statVal}>{playlists.length + 1}</Text>
                  <Text style={styles.statLbl}>ПЛЕЙЛИСТОВ</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statVal}>{savedReleaseKeys.length}</Text>
                  <Text style={styles.statLbl}>АЛЬБОМОВ</Text>
                </View>
              </View>

              <View style={styles.securityBox}>
                <View style={styles.settingRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardSubTitle}>Двухфакторная защита (2FA)</Text>
                    <Text style={styles.mutedCopy}>
                      {localProfile.totpEnabled
                        ? 'Включена · Google Authenticator / Authy'
                        : 'Добавь 6-значный TOTP-код'}
                    </Text>
                  </View>
                  {localProfile.totpEnabled ? (
                    <Pressable onPress={disableTotp} style={styles.outlineBtn}>
                      <Text style={styles.outlineBtnText}>Отключить</Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => setPendingSecret(createTotpSecret())}
                      style={[styles.primarySm, { backgroundColor: accentColor }]}
                    >
                      <Text style={[styles.primarySmText, { color: accentTextColor(accentColor) }]}>
                        Настроить
                      </Text>
                    </Pressable>
                  )}
                </View>

                {pendingSecret && (
                  <View style={styles.totpBox}>
                    <Text style={styles.fieldLabel}>СЕКРЕТНЫЙ КЛЮЧ ДЛЯ GOOGLE AUTHENTICATOR</Text>
                    <Text selectable style={styles.secretCode}>
                      {pendingSecret}
                    </Text>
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
                      <Pressable
                        onPress={() => void activateTotp()}
                        style={[styles.primarySm, { backgroundColor: accentColor }]}
                      >
                        <Text style={[styles.primarySmText, { color: accentTextColor(accentColor) }]}>Ок</Text>
                      </Pressable>
                    </View>
                  </View>
                )}
              </View>

              {/* Real Cross-Device QR Login Approval (Signed-in phone approves Desktop / Web login!) */}
              <View style={styles.qrDivider}>
                <Text style={styles.fieldLabel}>ВОЙТИ НА ПК / САЙТ ПО QR-КОДУ</Text>
                <Text style={styles.mutedCopy}>
                  Отсканируй QR-код на экране входа StevsMedia камерой телефона или введи код под QR:
                </Text>
                <View style={[styles.totpRow, { marginTop: 8 }]}>
                  <TextInput
                    value={qrCodeInput}
                    onChangeText={setQrCodeInput}
                    placeholder="XXXX-XXXX или ссылка QR"
                    placeholderTextColor={theme.dim}
                    autoCapitalize="characters"
                    style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  />
                  <Pressable
                    onPress={() => void handleQrPair()}
                    disabled={qrBusy}
                    style={[styles.primarySm, { backgroundColor: accentColor }]}
                  >
                    <Text style={[styles.primarySmText, { color: accentTextColor(accentColor) }]}>
                      {qrBusy ? '…' : 'Подтвердить'}
                    </Text>
                  </Pressable>
                </View>
                {Boolean(qrStatus) && <Text style={[styles.authMsgText, { marginTop: 8 }]}>{qrStatus}</Text>}
              </View>

              <Pressable onPress={signOut} style={[styles.outlineBtn, { alignSelf: 'flex-start', marginTop: 14 }]}>
                <Text style={styles.outlineBtnText}>Выйти из аккаунта</Text>
              </Pressable>
            </>
          ) : (
            <>
              {/* Real Google OAuth Button */}
              <Pressable
                onPress={handleGooglePress}
                disabled={busy}
                style={({ pressed }) => [styles.googleBtn, pressed && { opacity: 0.78 }]}
              >
                <Text style={styles.googleG}>G</Text>
                <Text style={styles.googleBtnText}>Продолжить с Google</Text>
              </Pressable>

              <View style={styles.orRow}>
                <View style={styles.orLine} />
                <Text style={styles.orText}>или по почте Gmail</Text>
                <View style={styles.orLine} />
              </View>

              <View style={styles.switcher}>
                <Pressable
                  onPress={() => { setMode('otp'); setAuthMsg(''); }}
                  style={[styles.swBtn, mode === 'otp' && styles.swActive]}
                >
                  <Text style={[styles.swText, mode === 'otp' && styles.swTextActive]}>Gmail код</Text>
                </Pressable>
                <Pressable
                  onPress={() => { setMode('signin'); setAuthMsg(''); }}
                  style={[styles.swBtn, mode === 'signin' && styles.swActive]}
                >
                  <Text style={[styles.swText, mode === 'signin' && styles.swTextActive]}>Вход</Text>
                </Pressable>
                <Pressable
                  onPress={() => { setMode('signup'); setAuthMsg(''); }}
                  style={[styles.swBtn, mode === 'signup' && styles.swActive]}
                >
                  <Text style={[styles.swText, mode === 'signup' && styles.swTextActive]}>Регистрация</Text>
                </Pressable>
              </View>

              {mode === 'otp' ? (
                <>
                  <Text style={styles.fieldLabel}>ПОЧТА GMAIL ИЛИ E-MAIL</Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="name@gmail.com"
                    placeholderTextColor={theme.dim}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    style={styles.input}
                  />
                  <Pressable
                    onPress={handleSendOtp}
                    disabled={busy}
                    style={[styles.primaryBtn, { backgroundColor: accentColor }]}
                  >
                    <Text style={[styles.primaryBtnText, { color: accentTextColor(accentColor) }]}>
                      {busy ? 'Отправляем…' : otpSent ? 'Отправить письмо ещё раз' : 'Отправить письмо / код на Gmail'}
                    </Text>
                  </Pressable>

                  {otpSent && (
                    <View style={styles.otpBox}>
                      <Text style={styles.fieldLabel}>6-ЗНАЧНЫЙ КОД ИЗ ПИСЬМА (ЕСЛИ УКАЗАН)</Text>
                      <View style={styles.totpRow}>
                        <TextInput
                          value={otpCode}
                          onChangeText={setOtpCode}
                          keyboardType="number-pad"
                          maxLength={8}
                          placeholder="000000"
                          placeholderTextColor={theme.dim}
                          style={[styles.input, { flex: 1, marginBottom: 0, textAlign: 'center', letterSpacing: 6, fontWeight: '800' }]}
                        />
                        <Pressable
                          onPress={handleVerifyOtp}
                          disabled={busy}
                          style={[styles.primarySm, { backgroundColor: accentColor }]}
                        >
                          <Text style={[styles.primarySmText, { color: accentTextColor(accentColor) }]}>Войти</Text>
                        </Pressable>
                      </View>
                    </View>
                  )}
                </>
              ) : (
                <>
                  {mode === 'signup' && (
                    <>
                      <Text style={styles.fieldLabel}>НИКНЕЙМ</Text>
                      <TextInput
                        value={username}
                        onChangeText={setUsername}
                        placeholder="Например, StevsOnE"
                        placeholderTextColor={theme.dim}
                        style={styles.input}
                      />
                    </>
                  )}

                  <Text style={styles.fieldLabel}>GMAIL ИЛИ E-MAIL</Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="name@gmail.com"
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

                  <Pressable
                    onPress={handleAuth}
                    disabled={busy}
                    style={[styles.primaryBtn, { backgroundColor: accentColor }]}
                  >
                    <Text style={[styles.primaryBtnText, { color: accentTextColor(accentColor) }]}>
                      {busy ? 'Загрузка…' : mode === 'signup' ? 'Создать аккаунт' : 'Войти в StevsMedia'}
                    </Text>
                  </Pressable>
                </>
              )}

              {Boolean(authMsg) && <Text style={styles.authMsgText}>{authMsg}</Text>}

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
            </>
          )}
        </View>

        {/* Playback & Privacy Settings */}
        <View style={[styles.card, { marginTop: 14 }]}>
          <Text style={styles.eyebrow}>ВОСПРОИЗВЕДЕНИЕ И ПРИВАТНОСТЬ</Text>

          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardSubTitle}>Плавный переход (Crossfade)</Text>
              <Text style={styles.mutedCopy}>Затухание в конце трека ({crossfadeSeconds} сек.)</Text>
            </View>
            <Switch
              value={crossfadeEnabled}
              onValueChange={(val) => setCrossfade(val)}
              trackColor={{ false: '#2a2c32', true: accentColor }}
              thumbColor="#ffffff"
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
              <Text style={styles.stepVal}>{crossfadeSeconds}с</Text>
              <Pressable
                onPress={() => setCrossfade(crossfadeEnabled, Math.min(12, crossfadeSeconds + 1))}
                style={styles.stepBtn}
              >
                <Text style={styles.stepGlyph}>+</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardSubTitle}>Приватный режим</Text>
              <Text style={styles.mutedCopy}>Не сохранять прослушанные треки в «Недавние»</Text>
            </View>
            <Switch
              value={privateSession}
              onValueChange={setPrivateSession}
              trackColor={{ false: '#2a2c32', true: accentColor }}
              thumbColor="#ffffff"
            />
          </View>

          <View style={styles.divider} />

          <Pressable
            onPress={() => setConnectSheetOpen(true)}
            style={({ pressed }) => [styles.actionLinkRow, pressed && { opacity: 0.72 }]}
          >
            <AppIcon name="devices" size={20} color={theme.white} />
            <Text style={styles.actionLinkText}>Устройства StevsMedia Connect</Text>
            <AppIcon name="chevron-right" size={18} color={theme.dim} />
          </Pressable>

          <Pressable
            onPress={() => {
              markUpdatesRead();
              setUpdatesModalOpen(true);
            }}
            style={({ pressed }) => [styles.actionLinkRow, pressed && { opacity: 0.72 }]}
          >
            <AppIcon name="megaphone" size={20} color={theme.white} />
            <Text style={styles.actionLinkText}>Что нового в StevsMedia v1.5.1</Text>
            <AppIcon name="chevron-right" size={18} color={theme.dim} />
          </Pressable>
        </View>

        {/* StevsMedia Shield v1.5.1 Security Card */}
        <View style={[styles.card, { marginTop: 14, borderColor: 'rgba(16, 185, 129, 0.28)' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <AppIcon name="shield" size={18} color="#34d399" />
            <Text style={[styles.eyebrow, { marginBottom: 0, color: '#34d399' }]}>STEVSMEDIA SHIELD · v1.5.1</Text>
          </View>
          <Text style={styles.cardTitle}>Защита аккаунта активна</Text>
          <Text style={styles.mutedCopy}>
            Токены шифруются в Keychain / Keystore. При угрозе взлома сессия и данные почты мгновенно удаляются со всех устройств.
          </Text>
          {isAuthenticated && (
            <Pressable
              onPress={() => {
                Alert.alert(
                  'Экстренный выход StevsMedia Shield',
                  'Отозвать сессии Google и Supabase на всех устройствах (iPhone, Android, Mac, Windows, браузер) и полностью очистить ключи входа на этом устройстве?',
                  [
                    { text: 'Отмена', style: 'cancel' },
                    {
                      text: 'Выйти везде',
                      style: 'destructive',
                      onPress: () => {
                        void panicSignOutAllDevices();
                      },
                    },
                  ]
                );
              }}
              style={({ pressed }) => [
                {
                  marginTop: 14,
                  height: 44,
                  borderRadius: 999,
                  backgroundColor: 'rgba(244, 63, 94, 0.16)',
                  borderWidth: 1,
                  borderColor: 'rgba(244, 63, 94, 0.48)',
                  alignItems: 'center',
                  justifyContent: 'center',
                },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text style={{ color: '#fda4af', fontSize: 13.5, fontWeight: '800' }}>
                Экстренный выход со всех устройств
              </Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  content: { paddingHorizontal: 16, paddingBottom: 36 },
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
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { color: '#ffffff', fontSize: 18, fontWeight: '800' },
  card: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: 'rgba(22, 24, 31, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  eyebrow: { color: theme.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.2, marginBottom: 6 },
  cardTitle: { color: '#ffffff', fontSize: 17, fontWeight: '800', marginBottom: 4 },
  cardSubTitle: { color: '#ffffff', fontSize: 14.5, fontWeight: '700' },
  mutedCopy: { color: theme.muted, fontSize: 12.5, marginTop: 2 },
  swatchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  swatchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  swatchDot: { width: 14, height: 14, borderRadius: 7 },
  swatchLabel: { color: '#ffffff', fontSize: 12.5, fontWeight: '700' },
  googleBtn: {
    height: 48,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 6,
  },
  googleG: {
    color: '#08090c',
    fontSize: 18,
    fontWeight: '900',
  },
  googleBtnText: {
    color: '#08090c',
    fontSize: 15,
    fontWeight: '800',
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 14,
  },
  orLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  orText: { color: theme.muted, fontSize: 12, fontWeight: '600' },
  otpBox: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  authMsgText: {
    color: theme.platinum,
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 12,
    padding: 11,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 6, marginBottom: 14 },
  avatarLg: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  userName: { color: '#ffffff', fontSize: 20, fontWeight: '900' },
  userEmail: { color: theme.muted, fontSize: 13, marginTop: 2 },
  providerTag: { color: theme.silver, fontSize: 11, fontWeight: '700', marginTop: 4 },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  statBox: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
  },
  statVal: { color: '#ffffff', fontSize: 19, fontWeight: '900' },
  statLbl: { color: theme.dim, fontSize: 9.5, fontWeight: '800', letterSpacing: 0.8, marginTop: 3 },
  securityBox: {
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  switcher: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  swBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  swActive: { backgroundColor: 'rgba(255,255,255,0.14)' },
  swText: { color: theme.muted, fontSize: 12.5, fontWeight: '700' },
  swTextActive: { color: '#ffffff' },
  fieldLabel: { color: theme.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1, marginBottom: 6 },
  input: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    color: '#ffffff',
    fontSize: 14,
    marginBottom: 12,
  },
  primaryBtn: {
    height: 46,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnText: { fontSize: 14, fontWeight: '800' },
  primarySm: {
    paddingHorizontal: 16,
    height: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primarySmText: { fontSize: 13, fontWeight: '800' },
  outlineBtn: {
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  qrDivider: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  totpBox: { marginTop: 12 },
  secretCode: {
    color: theme.platinum,
    fontSize: 13,
    fontWeight: '700',
    padding: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginBottom: 10,
  },
  totpRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepGlyph: { color: '#ffffff', fontSize: 18, fontWeight: '700' },
  stepVal: { color: '#ffffff', fontSize: 14, fontWeight: '800', minWidth: 28, textAlign: 'center' },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.09)',
    marginVertical: 12,
  },
  actionLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  actionLinkText: { flex: 1, color: '#ffffff', fontSize: 14.5, fontWeight: '600' },
  recapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },
  recapCard: {
    flexGrow: 1,
    flexBasis: 102,
    minWidth: 96,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    gap: 4,
  },
  recapBadge: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  recapCardTitle: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
  recapCardSub: {
    color: theme.muted,
    fontSize: 11,
    fontWeight: '600',
  },
});
