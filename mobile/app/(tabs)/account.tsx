import { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { formatSpotifyLang, getLanguageMeta, SPOTIFY_LANGUAGES, tMobile } from '../../src/i18n';
import { useMusic } from '../../src/providers/MusicProvider';
import { ACCENT_PRESETS, accentTextColor, hexToRgba } from '../../src/theme';
import { AppIcon } from '../../components/Icons';
import { StevsSwitch } from '../../components/StevsSwitch';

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
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of sClean) {
    const idx = BASE32.indexOf(ch);
    if (idx < 0) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  const key = await crypto.subtle.importKey(
    'raw',
    new Uint8Array(bytes),
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const stepNow = Math.floor(Date.now() / 30000);
  for (const delta of [-1, 0, 1]) {
    const buf = new ArrayBuffer(8);
    const dv = new DataView(buf);
    const counter = stepNow + delta;
    dv.setUint32(0, Math.floor(counter / 0x100000000), false);
    dv.setUint32(4, counter >>> 0, false);
    const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, buf));
    const off = mac[mac.length - 1] & 0x0f;
    const bin =
      ((mac[off] & 0x7f) << 24) |
      ((mac[off + 1] & 0xff) << 16) |
      ((mac[off + 2] & 0xff) << 8) |
      (mac[off + 3] & 0xff);
    if (String(bin % 1000000).padStart(6, '0') === clean) return true;
  }
  return false;
}

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const {
    crossfadeEnabled,
    crossfadeSeconds,
    setCrossfade,
    accentColor,
    setAccentColor,
    privateSession,
    togglePrivateSession6h,
    localProfile,
    saveLocalProfile,
    panicSignOutAllDevices,
    isAuthenticated,
    setUpdatesModalOpen,
    setListeningActivityModalOpen,
    markUpdatesRead,
    showToast,
    appLanguage,
    setAppLanguage,
    explicitEnabled,
    setExplicitEnabled,
    autoplaySimilar,
    setAutoplaySimilar,
    ecoConnected,
    ecoTgUser,
    connectToEcosystem,
    disconnectFromEcosystem,
    importExternalCollection,
    importAudio,
  } = useMusic();

  const [totpExpanded, setTotpExpanded] = useState(false);
  const [pendingSecret, setPendingSecret] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [langSearch, setLangSearch] = useState('');
  const [importSvc, setImportSvc] = useState<'spotify' | 'yandex' | 'ytmusic'>('spotify');
  const [importUrl, setImportUrl] = useState('');
  const [importToFavs, setImportToFavs] = useState(true);
  const [importCreatePl, setImportCreatePl] = useState(true);
  const [importBusy, setImportBusy] = useState(false);
  const [importStatus, setImportStatus] = useState('');

  const runMobileImport = async () => {
    const val = importUrl.trim();
    if (!val) {
      showToast('Вставь ссылку на плейлист или список «Исполнитель - Трек»');
      return;
    }
    setImportBusy(true);
    setImportStatus('Ищем треки в глобальном каталоге StevsMedia…');
    const isUrl = /^https?:\/\//i.test(val) || /(spotify\.com|music\.yandex|youtube\.com|deezer\.com)/i.test(val);
    const out = await importExternalCollection({
      url: isUrl ? val : undefined,
      textList: isUrl ? undefined : val,
      service: importSvc,
      addToFavorites: importToFavs,
      createPlaylist: importCreatePl,
    });
    setImportBusy(false);
    if (out.ok) {
      setImportStatus(`✓ Перенесено ${out.importedCount} треков (${out.title || 'Коллекция'})! Рекомендации обновлены.`);
      setImportUrl('');
    } else {
      setImportStatus(`⚠️ ${out.error || 'Не удалось импортировать'}`);
    }
  };

  const filteredLanguages = useMemo(() => {
    const q = langSearch.trim().toLowerCase();
    if (!q) return SPOTIFY_LANGUAGES;
    return SPOTIFY_LANGUAGES.filter((l) => `${l.native} ${l.name} ${l.code}`.toLowerCase().includes(q));
  }, [langSearch]);
  const activeLangMeta = getLanguageMeta(appLanguage);

  const activePreset =
    ACCENT_PRESETS.find((p) => p.hex.toLowerCase() === accentColor.toLowerCase()) || ACCENT_PRESETS[0];

  const activateTotp = async () => {
    if (!localProfile || !pendingSecret) return;
    const valid = await verifyTotpWebCrypto(pendingSecret, totpCode.trim());
    if (!valid) {
      Alert.alert(
        'Неверный код',
        'Введи актуальный 6-значный код из Google Authenticator или Authy.'
      );
      return;
    }
    saveLocalProfile({ ...localProfile, totpEnabled: true, totpSecret: pendingSecret });
    setPendingSecret(null);
    setTotpCode('');
    setTotpExpanded(false);
    showToast('Двухфакторная защита (2FA) включена');
  };

  const disableTotp = () => {
    if (!localProfile) return;
    saveLocalProfile({ ...localProfile, totpEnabled: false, totpSecret: null });
    showToast('2FA отключена');
  };

  const confirmPanic = () => {
    if (Platform.OS === 'web') {
      if (
        typeof window !== 'undefined' &&
        window.confirm('Выйти со всех устройств и очистить сессии безопасности?')
      ) {
        void panicSignOutAllDevices();
      }
      return;
    }
    Alert.alert(
      'Экстренный выход',
      'Все сессии на iPhone, Android, ПК и сайте будут мгновенно отозваны.',
      [
        { text: 'Отмена', style: 'cancel' },
        { text: 'Выйти везде', style: 'destructive', onPress: () => void panicSignOutAllDevices() },
      ]
    );
  };

  const copySecret = async (secret: string) => {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(secret);
      }
      showToast('Ключ 2FA скопирован');
    } catch {
      showToast('Выдели ключ вручную');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Clean Sticky Header */}
      <View style={[styles.navBar, { paddingTop: Math.max(insets.top + 8, 16) }]}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.navigate('/(tabs)'))}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          hitSlop={10}
          accessibilityLabel="Назад"
        >
          <AppIcon name="back" size={21} color="#ffffff" />
        </Pressable>
        <Text style={styles.headerTitle}>{tMobile(appLanguage, 'settings')}</Text>
        <View style={styles.versionBadge}>
          <Text style={styles.versionBadgeText}>v1.7.1</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom + 42, 54), maxWidth: 680, width: '100%', alignSelf: 'center' },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Top StevsMedia Ecosystem Card (NO Gmail/Password/Login Forms!) */}
        <View style={styles.ecoHeroCard}>
          <LinearGradient
            colors={[hexToRgba(accentColor, ecoConnected ? 0.24 : 0.2), 'rgba(20,21,28,0.96)', '#121319']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.ecoHeroTop}>
            <View style={[styles.guestLogoCircle, ecoConnected && { borderColor: 'rgba(34,197,94,0.45)', backgroundColor: 'rgba(34,197,94,0.12)' }]}>
              <AppIcon name={ecoConnected ? 'check' : 'devices'} size={22} color={ecoConnected ? '#22c55e' : '#ffffff'} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.guestHeroTitle}>Подключение к Telegram-боту</Text>
              <Text style={styles.guestHeroSub}>Синхронизация музыки и плейлистов @StevsMedia_bot со всеми устройствами</Text>
              <View style={styles.syncPillRow}>
                <View style={[styles.syncDot, !ecoConnected && { backgroundColor: '#6b7280' }]} />
                <Text style={[styles.syncPillText, !ecoConnected && { color: '#9ca3af' }]}>
                  {ecoConnected
                    ? `✓ ${tMobile(appLanguage, 'connectedBadge')}${ecoTgUser?.username ? ` · @${ecoTgUser.username}` : ''}`
                    : 'Не подключено'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.ecoActionRow}>
            {ecoConnected ? (
              <>
                <View style={styles.ecoConnectedBadge}>
                  <Text style={styles.ecoConnectedBadgeText}>✓ {tMobile(appLanguage, 'connectedBadge')}</Text>
                </View>
                <Pressable
                  onPress={() => void disconnectFromEcosystem()}
                  style={({ pressed }) => [styles.ecoDisconnectBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.ecoDisconnectText}>{tMobile(appLanguage, 'disconnectBtn')}</Text>
                </Pressable>
              </>
            ) : (
              <Pressable
                onPress={() => void connectToEcosystem()}
                style={({ pressed }) => [
                  styles.guestHeroBtn,
                  { flex: 1, backgroundColor: accentColor },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.guestHeroBtnText, { color: accentTextColor(accentColor) }]}>
                  {tMobile(appLanguage, 'connectBtn')}
                </Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Section 0: Язык (Spotify Searchable Plashka) */}
        <Text style={styles.sectionHeader}>{tMobile(appLanguage, 'language').toUpperCase()}</Text>
        <View style={styles.groupCard}>
          <Pressable
            onPress={() => {
              setLangSearch('');
              setLangModalOpen(true);
            }}
            style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
          >
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(56,189,248,0.16)' }]}>
              <AppIcon name="globe" size={18} color="#38bdf8" />
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>{tMobile(appLanguage, 'language')}</Text>
              <Text numberOfLines={1} style={styles.rowSub}>
                {formatSpotifyLang(activeLangMeta)}
              </Text>
            </View>
            <AppIcon name="chevron-right" size={18} color="#7c808e" />
          </Pressable>
        </View>

        {/* Section 1: Оформление */}
        <Text style={styles.sectionHeader}>ОФОРМЛЕНИЕ</Text>
        <View style={styles.groupCard}>
          <View style={styles.accentBlock}>
            <View style={styles.accentHeadRow}>
              <Text style={styles.rowTitle}>Акцентный цвет</Text>
              <Text style={[styles.accentValueText, { color: accentColor }]}>
                {activePreset.label}
              </Text>
            </View>
            <View style={styles.orbRow}>
              {ACCENT_PRESETS.map((preset) => {
                const selected = accentColor.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <Pressable
                    key={preset.id}
                    onPress={() => setAccentColor(preset.hex)}
                    style={({ pressed }) => [
                      styles.orbOuter,
                      selected && { borderColor: '#ffffff' },
                      pressed && styles.pressed,
                    ]}
                    accessibilityLabel={`Цвет ${preset.label}`}
                  >
                    <View
                      style={[
                        styles.orbInner,
                        {
                          backgroundColor: preset.hex,
                          shadowColor: preset.hex,
                        },
                      ]}
                    >
                      {selected && (
                        <AppIcon name="check" size={16} color={accentTextColor(preset.hex)} />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* Section 2: Воспроизведение и экосистема */}
        <Text style={styles.sectionHeader}>{tMobile(appLanguage, 'playbackDevices').toUpperCase()}</Text>
        <View style={styles.groupCard}>
          <View style={styles.groupRow}>
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(239,68,68,0.16)' }]}>
              <AppIcon name="shield" size={18} color="#f87171" />
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>{tMobile(appLanguage, 'explicit')}</Text>
              <Text style={styles.rowSub}>{tMobile(appLanguage, 'explicitSub')}</Text>
            </View>
            <StevsSwitch
              value={explicitEnabled}
              onValueChange={setExplicitEnabled}
              activeColor="#1ed760"
              accessibilityLabel={tMobile(appLanguage, 'explicit')}
            />
          </View>

          <View style={styles.rowDivider} />

          <View style={styles.groupRow}>
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(30,215,96,0.16)' }]}>
              <AppIcon name="repeat" size={18} color="#1ed760" />
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>{tMobile(appLanguage, 'autoplay')}</Text>
              <Text style={styles.rowSub}>{tMobile(appLanguage, 'autoplaySub')}</Text>
            </View>
            <StevsSwitch
              value={autoplaySimilar}
              onValueChange={setAutoplaySimilar}
              activeColor="#1ed760"
              accessibilityLabel={tMobile(appLanguage, 'autoplay')}
            />
          </View>

          <View style={styles.rowDivider} />

          <View style={styles.groupRow}>
            <View style={[styles.rowIconBox, { backgroundColor: hexToRgba(accentColor, 0.16) }]}>
              <AppIcon name="waveform" size={18} color={accentColor} />
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>{tMobile(appLanguage, 'crossfade')}</Text>
              <Text style={styles.rowSub}>
                {crossfadeEnabled ? `Crossfade ${crossfadeSeconds} сек.` : 'Выключен'}
              </Text>
            </View>
            <StevsSwitch
              value={crossfadeEnabled}
              onValueChange={(v) => setCrossfade(v, crossfadeSeconds)}
              activeColor={accentColor}
              accessibilityLabel="Плавный переход"
            />
          </View>

          {crossfadeEnabled && (
            <View style={styles.crossfadeBar}>
              {[3, 5, 8, 12].map((sec) => {
                const active = crossfadeSeconds === sec;
                return (
                  <Pressable
                    key={sec}
                    onPress={() => setCrossfade(true, sec)}
                    style={[
                      styles.secChip,
                      active && { backgroundColor: accentColor, borderColor: accentColor },
                    ]}
                  >
                    <Text
                      style={[
                        styles.secChipText,
                        active && { color: accentTextColor(accentColor), fontWeight: '800' },
                      ]}
                    >
                      {sec}с
                    </Text>
                  </Pressable>
                );
              })}
              <View style={{ flex: 1 }} />
              <Pressable
                onPress={() => setCrossfade(true, Math.max(1, crossfadeSeconds - 1))}
                style={styles.stepMiniBtn}
                accessibilityLabel="Уменьшить"
              >
                <Text style={styles.stepMiniText}>−</Text>
              </Pressable>
              <Text style={styles.stepMiniVal}>{crossfadeSeconds}с</Text>
              <Pressable
                onPress={() => setCrossfade(true, Math.min(12, crossfadeSeconds + 1))}
                style={styles.stepMiniBtn}
                accessibilityLabel="Увеличить"
              >
                <Text style={styles.stepMiniText}>+</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.rowDivider} />

          <Pressable
            onPress={() => router.push('/watch' as never)}
            style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
          >
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(168,85,247,0.18)' }]}>
              <AppIcon name="watch" size={18} color="#c084fc" />
            </View>
            <View style={styles.rowCopy}>
              <View style={styles.titleWithBadge}>
                <Text style={styles.rowTitle}>Умные часы</Text>
                <View style={[styles.newBadge, { backgroundColor: hexToRgba(accentColor, 0.22) }]}>
                  <Text style={[styles.newBadgeText, { color: accentColor }]}>NEW</Text>
                </View>
              </View>
              <Text style={styles.rowSub}>Apple Watch · Android Wear OS</Text>
            </View>
            <AppIcon name="chevron-right" size={18} color="#7c808e" />
          </Pressable>

          <View style={styles.rowDivider} />

          <Pressable
            onPress={() =>
              void Linking.openURL('https://t.me/StevsMedia_bot').catch(() =>
                showToast('Открой @StevsMedia_bot в Telegram')
              )
            }
            style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
          >
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(34,158,217,0.18)' }]}>
              <AppIcon name="send" size={17} color="#38bdf8" />
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Telegram-бот и Mini App</Text>
              <Text style={styles.rowSub}>@StevsMedia_bot · скачивание и синхронизация</Text>
            </View>
            <AppIcon name="chevron-right" size={18} color="#7c808e" />
          </Pressable>
        </View>

        {/* Section 2.5: Перенос коллекции (Spotify / Яндекс / Загрузка файлов) */}
        <Text style={styles.sectionHeader}>ПЕРЕНОС МУЗЫКИ И ЗАГРУЗКА</Text>
        <View style={styles.groupCard}>
          <View style={styles.importBlock}>
            <Text style={styles.rowTitle}>Перенести из Spotify или Яндекс Музыки</Text>
            <Text style={styles.rowSub}>
              Вставь ссылку на плейлист / «Мне нравится» или список треков — StevsMedia перенесёт всё в Любимые и подстроит рекомендации.
            </Text>
            <View style={styles.importSvcRow}>
              {(
                [
                  ['spotify', 'Spotify', '#1DB954'],
                  ['yandex', 'Яндекс', '#FFCC00'],
                  ['ytmusic', 'YouTube', '#FF0033'],
                ] as const
              ).map(([id, label, dot]) => {
                const sel = importSvc === id;
                return (
                  <Pressable
                    key={id}
                    onPress={() => setImportSvc(id)}
                    style={[styles.importSvcPill, sel && { borderColor: dot, backgroundColor: 'rgba(255,255,255,0.09)' }]}
                  >
                    <View style={[styles.importSvcDot, { backgroundColor: dot }]} />
                    <Text style={styles.importSvcText}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              value={importUrl}
              onChangeText={setImportUrl}
              placeholder={
                importSvc === 'yandex'
                  ? 'Ссылка music.yandex.ru/users/.../playlists/3 или список треков'
                  : 'Ссылка open.spotify.com/playlist/... или список «Артист - Трек»'
              }
              placeholderTextColor="#676b78"
              multiline
              style={styles.importInput}
            />
            <View style={styles.importToggleRow}>
              <Text style={styles.importToggleLabel}>Добавить все в «Любимые треки»</Text>
              <StevsSwitch value={importToFavs} onValueChange={setImportToFavs} activeColor={accentColor} />
            </View>
            <View style={styles.importToggleRow}>
              <Text style={styles.importToggleLabel}>Создать отдельный плейлист</Text>
              <StevsSwitch value={importCreatePl} onValueChange={setImportCreatePl} activeColor={accentColor} />
            </View>
            <Pressable
              onPress={() => void runMobileImport()}
              disabled={importBusy}
              style={[styles.importSubmitBtn, { backgroundColor: accentColor, opacity: importBusy ? 0.6 : 1 }]}
            >
              <Text style={[styles.importSubmitText, { color: accentTextColor(accentColor) }]}>
                {importBusy ? 'Переносим коллекцию…' : 'Перенести в StevsMedia'}
              </Text>
            </Pressable>
            {Boolean(importStatus) && <Text style={styles.importStatusText}>{importStatus}</Text>}
          </View>

          <View style={styles.rowDivider} />

          <Pressable
            onPress={() => void importAudio()}
            style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
          >
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(14,165,233,0.18)' }]}>
              <AppIcon name="download-circle" size={18} color="#38bdf8" />
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Загрузить свой трек с устройства</Text>
              <Text style={styles.rowSub}>MP3, WAV, FLAC, M4A → «Загруженные треки»</Text>
            </View>
            <AppIcon name="chevron-right" size={18} color="#7c808e" />
          </Pressable>
        </View>

        {/* Section 3: Приватность и активность */}
        <Text style={styles.sectionHeader}>ПРИВАТНОСТЬ И АКТИВНОСТЬ</Text>
        <View style={styles.groupCard}>
          <View style={styles.groupRow}>
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(245,158,11,0.16)' }]}>
              <AppIcon name="eye-off" size={18} color="#fbbf24" />
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Приватный режим</Text>
              <Text style={styles.rowSub}>Скрывает историю на 6 часов</Text>
            </View>
            <StevsSwitch
              value={privateSession}
              onValueChange={togglePrivateSession6h}
              activeColor={accentColor}
              accessibilityLabel="Приватный режим"
            />
          </View>

          <View style={styles.rowDivider} />

          <Pressable
            onPress={() => setListeningActivityModalOpen(true)}
            style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
          >
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(255,255,255,0.08)' }]}>
              <AppIcon name="users" size={18} color="#e5e7eb" />
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Видимость прослушивания</Text>
              <Text style={styles.rowSub}>Кто видит, что у тебя играет сейчас</Text>
            </View>
            <AppIcon name="chevron-right" size={18} color="#7c808e" />
          </Pressable>

          <View style={styles.rowDivider} />

          <Pressable
            onPress={() => router.push('/profile' as never)}
            style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
          >
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(255,255,255,0.08)' }]}>
              <AppIcon name="user" size={18} color="#e5e7eb" />
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Профиль и видимость</Text>
              <Text style={styles.rowSub}>Аватар, имя, публичные плейлисты</Text>
            </View>
            <AppIcon name="chevron-right" size={18} color="#7c808e" />
          </Pressable>
        </View>

        {/* Section 5: Безопасность и Shield (Итоги года активируются автоматически 1 дек — 1 янв 00:00) */}
        <Text style={styles.sectionHeader}>БЕЗОПАСНОСТЬ</Text>
        <View style={styles.groupCard}>
          <View style={styles.groupRow}>
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(34,197,94,0.16)' }]}>
              <AppIcon name="shield" size={18} color="#22c55e" />
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>StevsMedia Shield активен</Text>
              <Text style={styles.rowSub}>Шифрование Keychain / Keystore · защита токенов</Text>
            </View>
          </View>

          {isAuthenticated && localProfile && (
            <>
              <View style={styles.rowDivider} />
              <Pressable
                onPress={() => {
                  if (!localProfile.totpEnabled && !pendingSecret) {
                    setPendingSecret(createTotpSecret());
                  }
                  setTotpExpanded((v) => !v);
                }}
                style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
              >
                <View style={[styles.rowIconBox, { backgroundColor: 'rgba(255,255,255,0.08)' }]}>
                  <AppIcon name="lock" size={17} color="#e5e7eb" />
                </View>
                <View style={styles.rowCopy}>
                  <Text style={styles.rowTitle}>Двухфакторная защита (2FA)</Text>
                  <Text style={styles.rowSub}>
                    {localProfile.totpEnabled ? 'Включена · Google Authenticator' : 'Не настроена'}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.statusTag,
                    localProfile.totpEnabled && { color: '#4ade80' },
                  ]}
                >
                  {localProfile.totpEnabled ? 'Вкл.' : 'Настроить'}
                </Text>
              </Pressable>

              {totpExpanded && (
                <View style={styles.totpBox}>
                  {localProfile.totpEnabled ? (
                    <Pressable
                      onPress={disableTotp}
                      style={({ pressed }) => [styles.totpSecondaryBtn, pressed && styles.pressed]}
                    >
                      <Text style={styles.totpSecondaryText}>Отключить 2FA</Text>
                    </Pressable>
                  ) : (
                    <>
                      <Text style={styles.totpHint}>
                        Добавь ключ в Google Authenticator и введи 6-значный код:
                      </Text>
                      <View style={styles.totpSecretRow}>
                        <Text selectable numberOfLines={1} style={styles.totpSecretText}>
                          {pendingSecret || ''}
                        </Text>
                        <Pressable
                          onPress={() => pendingSecret && void copySecret(pendingSecret)}
                          style={styles.totpCopyBtn}
                        >
                          <Text style={styles.totpCopyText}>Копировать</Text>
                        </Pressable>
                      </View>
                      <View style={styles.totpInputRow}>
                        <TextInput
                          value={totpCode}
                          onChangeText={setTotpCode}
                          placeholder="000 000"
                          placeholderTextColor="#6d7180"
                          keyboardType="number-pad"
                          maxLength={6}
                          style={styles.totpInput}
                        />
                        <Pressable
                          onPress={() => void activateTotp()}
                          style={[styles.totpVerifyBtn, { backgroundColor: accentColor }]}
                        >
                          <Text
                            style={[styles.totpVerifyText, { color: accentTextColor(accentColor) }]}
                          >
                            Включить
                          </Text>
                        </Pressable>
                      </View>
                    </>
                  )}
                </View>
              )}

              <View style={styles.rowDivider} />
              <Pressable
                onPress={confirmPanic}
                style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
              >
                <View style={[styles.rowIconBox, { backgroundColor: 'rgba(239,68,68,0.16)' }]}>
                  <AppIcon name="close" size={18} color="#f87171" />
                </View>
                <View style={styles.rowCopy}>
                  <Text style={[styles.rowTitle, { color: '#fca5a5' }]}>
                    Экстренный выход везде
                  </Text>
                  <Text style={styles.rowSub}>Отозвать сессии на всех устройствах</Text>
                </View>
              </Pressable>
            </>
          )}
        </View>

        {/* Section 6: О приложении */}
        <Text style={styles.sectionHeader}>О ПРИЛОЖЕНИИ</Text>
        <View style={styles.groupCard}>
          <Pressable
            onPress={() => {
              markUpdatesRead();
              setUpdatesModalOpen(true);
            }}
            style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
          >
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(255,255,255,0.08)' }]}>
              <AppIcon name="megaphone" size={17} color="#e5e7eb" />
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Что нового в StevsMedia v1.7.1</Text>
              <Text style={styles.rowSub}>Новое адаптивное лого SM (тёмная/светлая тема), чистые плейлисты в стиле Spotify и офлайн</Text>
            </View>
            <AppIcon name="chevron-right" size={18} color="#7c808e" />
          </Pressable>
        </View>

        <Text style={styles.footerCaption}>
          StevsMedia Ecosystem v1.7.1 · iPhone · Android · Tablet · Apple Watch · macOS · Windows
        </Text>
      </ScrollView>

      {/* Spotify-style Language Plashka Modal */}
      {langModalOpen && (
      <Modal
        visible={langModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLangModalOpen(false)}
      >
        <View style={styles.langBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setLangModalOpen(false)} />
          <View style={styles.langSheet}>
            <View style={styles.langSheetHeader}>
              <Text style={styles.langSheetTitle}>{tMobile(appLanguage, 'language')}</Text>
              <Pressable onPress={() => setLangModalOpen(false)} style={styles.langCloseBtn}>
                <AppIcon name="close" size={18} color="#ffffff" />
              </Pressable>
            </View>
            <TextInput
              value={langSearch}
              onChangeText={setLangSearch}
              placeholder={tMobile(appLanguage, 'languageSearch')}
              placeholderTextColor="#6d7180"
              style={styles.langSearchInput}
              autoFocus
            />
            <ScrollView style={styles.langList} showsVerticalScrollIndicator={false}>
              {filteredLanguages.map((item) => {
                const active = item.code === activeLangMeta.code;
                return (
                  <Pressable
                    key={item.code}
                    onPress={() => {
                      setAppLanguage(item.code);
                      setLangModalOpen(false);
                      showToast(formatSpotifyLang(item));
                    }}
                    style={({ pressed }) => [
                      styles.langOptionRow,
                      active && styles.langOptionActive,
                      pressed && styles.rowPressed,
                    ]}
                  >
                    <Text style={[styles.langOptionText, active && styles.langOptionTextActive]}>
                      {formatSpotifyLang(item)}
                    </Text>
                    {active && <AppIcon name="check" size={18} color="#1ed760" />}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0b0c10' },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: '#0b0c10',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 17.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  versionBadge: {
    paddingHorizontal: 10,
    height: 26,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  versionBadgeText: {
    color: '#a3a8b6',
    fontSize: 11.5,
    fontWeight: '700',
  },
  content: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  ecoHeroCard: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 16,
    gap: 14,
    marginBottom: 22,
  },
  ecoHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  ecoActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ecoConnectedBadge: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    backgroundColor: 'rgba(34,197,94,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.42)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ecoConnectedBadgeText: {
    color: '#4ade80',
    fontSize: 14,
    fontWeight: '800',
  },
  ecoDisconnectBtn: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: 'rgba(239,68,68,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.36)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ecoDisconnectText: {
    color: '#fca5a5',
    fontSize: 13.5,
    fontWeight: '700',
  },
  langBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 6, 10, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  langSheet: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '80%',
    borderRadius: 22,
    backgroundColor: '#14161e',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    padding: 16,
    gap: 10,
    overflow: 'hidden',
    zIndex: 10,
    elevation: 16,
  },
  langSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  langSheetTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  langCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  langSearchInput: {
    height: 42,
    borderRadius: 12,
    backgroundColor: '#0d0e14',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 13,
    color: '#ffffff',
    fontSize: 14.5,
  },
  langList: {
    maxHeight: 420,
  },
  langOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 10,
  },
  langOptionActive: {
    backgroundColor: 'rgba(30,144,255,0.2)',
  },
  langOptionText: {
    color: '#e5e7eb',
    fontSize: 14.5,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  langOptionTextActive: {
    color: '#ffffff',
    fontWeight: '800',
  },

  /* Hero Account Card */
  accountHeroCard: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 22,
  },
  accountHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
  },
  heroAvatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  heroName: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  heroEmail: {
    color: '#a3a8b6',
    fontSize: 12.5,
    marginTop: 2,
  },
  syncPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 5,
  },
  syncDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#22c55e',
  },
  syncPillText: {
    color: '#86efac',
    fontSize: 11.5,
    fontWeight: '700',
  },
  heroMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  heroMetric: {
    flex: 1,
    alignItems: 'center',
  },
  heroMetricNum: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  heroMetricLbl: {
    color: '#8c919e',
    fontSize: 10.5,
    marginTop: 1,
  },
  heroMetricDiv: {
    width: StyleSheet.hairlineWidth,
    height: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  signOutPill: {
    marginLeft: 10,
    paddingHorizontal: 12,
    height: 30,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutPillText: {
    color: '#e5e7eb',
    fontSize: 12,
    fontWeight: '700',
  },

  /* Guest Hero Card */
  guestHeroCard: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 16,
    gap: 14,
    marginBottom: 22,
  },
  guestHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  guestLogoCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestHeroTitle: {
    color: '#ffffff',
    fontSize: 16.5,
    fontWeight: '800',
  },
  guestHeroSub: {
    color: '#a3a8b6',
    fontSize: 12.5,
    lineHeight: 17.5,
    marginTop: 3,
  },
  guestHeroBtn: {
    height: 46,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestHeroBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
  },

  /* Grouped iOS/Spotify Sections */
  sectionHeader: {
    color: '#7f8493',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 8,
    marginLeft: 6,
  },
  groupCard: {
    borderRadius: 18,
    backgroundColor: '#14151b',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.09)',
    overflow: 'hidden',
    marginBottom: 20,
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingHorizontal: 15,
    paddingVertical: 13,
  },
  rowPressed: {
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.07)',
    marginLeft: 64,
  },
  rowIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  rowSub: {
    color: '#8f94a3',
    fontSize: 12.5,
    marginTop: 2,
  },
  titleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  newBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  newBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  statusTag: {
    color: '#a3a8b6',
    fontSize: 13,
    fontWeight: '700',
  },

  /* Accent Orbs */
  accentBlock: {
    padding: 15,
    gap: 14,
  },
  accentHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  accentValueText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  orbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  orbOuter: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbInner: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.45,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },

  /* Crossfade Inline Selector */
  crossfadeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 15,
    paddingBottom: 14,
  },
  secChip: {
    height: 30,
    paddingHorizontal: 11,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secChipText: {
    color: '#d4d8e2',
    fontSize: 12.5,
    fontWeight: '700',
  },
  stepMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepMiniText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  stepMiniVal: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    minWidth: 26,
    textAlign: 'center',
  },

  /* Inline 2FA Drawer */
  totpBox: {
    paddingHorizontal: 15,
    paddingBottom: 15,
    gap: 10,
  },
  totpHint: {
    color: '#9ca1ae',
    fontSize: 12.5,
    lineHeight: 17,
  },
  totpSecretRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#0e1015',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  totpSecretText: {
    flex: 1,
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
  },
  totpCopyBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  totpCopyText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '700',
  },
  totpInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  totpInput: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#0e1015',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    paddingHorizontal: 12,
    letterSpacing: 2,
  },
  totpVerifyBtn: {
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  totpVerifyText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  totpSecondaryBtn: {
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(239,68,68,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  totpSecondaryText: {
    color: '#fca5a5',
    fontSize: 13.5,
    fontWeight: '700',
  },

  importBlock: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  importSvcRow: {
    flexDirection: 'row',
    gap: 8,
  },
  importSvcPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  importSvcDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  importSvcText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
  importInput: {
    minHeight: 46,
    maxHeight: 110,
    borderRadius: 12,
    backgroundColor: '#0e1015',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    color: '#ffffff',
    fontSize: 13.5,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  importToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  importToggleLabel: {
    color: '#d4d7e0',
    fontSize: 13,
    fontWeight: '600',
  },
  importSubmitBtn: {
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  importSubmitText: {
    fontSize: 14,
    fontWeight: '800',
  },
  importStatusText: {
    color: '#cbd5e1',
    fontSize: 12.5,
    lineHeight: 18,
  },
  footerCaption: {
    color: '#676b78',
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: 4,
  },
  pressed: { opacity: 0.74 },
});
