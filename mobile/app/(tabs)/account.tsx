import { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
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
import { getYearRecapTargetYear, isYearRecapSeasonActive, WEEKLY_COVER } from '../../src/data/tracks';
import { useMusic } from '../../src/providers/MusicProvider';
import { ACCENT_PRESETS, accentTextColor, hexToRgba, theme } from '../../src/theme';
import { AppIcon, SmLogoMark } from '../../components/Icons';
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
    favorites,
    playlists,
    savedReleaseKeys,
    crossfadeEnabled,
    crossfadeSeconds,
    setCrossfade,
    accentColor,
    setAccentColor,
    privateSession,
    togglePrivateSession6h,
    localProfile,
    saveLocalProfile,
    signOutAccount,
    panicSignOutAllDevices,
    isAuthenticated,
    activeDeviceLabel,
    setConnectSheetOpen,
    setUpdatesModalOpen,
    setListeningActivityModalOpen,
    setAddAccountModalOpen,
    markUpdatesRead,
    recapStoriesEnabled,
    setRecapStoriesEnabled,
    setRecapModalPeriod,
    showToast,
  } = useMusic();

  const [totpExpanded, setTotpExpanded] = useState(false);
  const [pendingSecret, setPendingSecret] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');

  const activePreset =
    ACCENT_PRESETS.find((p) => p.hex.toLowerCase() === accentColor.toLowerCase()) || ACCENT_PRESETS[0];
  const displayName =
    localProfile?.username || localProfile?.email?.split('@')[0] || 'StevsMedia';
  const targetYear = getYearRecapTargetYear();
  const recapSeasonOpen = isYearRecapSeasonActive();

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
        <Text style={styles.headerTitle}>Настройки</Text>
        <View style={styles.versionBadge}>
          <Text style={styles.versionBadgeText}>v1.5.2</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom + 42, 54) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Top Account Hero Card */}
        {isAuthenticated && localProfile ? (
          <View style={styles.accountHeroCard}>
            <LinearGradient
              colors={[hexToRgba(accentColor, 0.22), 'rgba(20,21,28,0.96)', '#121319']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Pressable
              onPress={() => router.push('/profile' as never)}
              style={({ pressed }) => [styles.accountHeroTop, pressed && styles.pressed]}
            >
              <Image
                source={localProfile.avatar ? { uri: localProfile.avatar } : WEEKLY_COVER}
                style={styles.heroAvatar}
              />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={styles.heroName}>
                  {displayName}
                </Text>
                <Text numberOfLines={1} style={styles.heroEmail}>
                  {localProfile.email}
                </Text>
                <View style={styles.syncPillRow}>
                  <View style={styles.syncDot} />
                  <Text style={styles.syncPillText}>Облако и Connect активны</Text>
                </View>
              </View>
              <AppIcon name="chevron-right" size={19} color="#9ca1ae" />
            </Pressable>

            <View style={styles.heroMetricsRow}>
              <View style={styles.heroMetric}>
                <Text style={styles.heroMetricNum}>{favorites.length}</Text>
                <Text style={styles.heroMetricLbl}>Любимых</Text>
              </View>
              <View style={styles.heroMetricDiv} />
              <View style={styles.heroMetric}>
                <Text style={styles.heroMetricNum}>{playlists.length}</Text>
                <Text style={styles.heroMetricLbl}>Плейлистов</Text>
              </View>
              <View style={styles.heroMetricDiv} />
              <View style={styles.heroMetric}>
                <Text style={styles.heroMetricNum}>{savedReleaseKeys.length}</Text>
                <Text style={styles.heroMetricLbl}>Релизов</Text>
              </View>
              <Pressable
                onPress={() => void signOutAccount()}
                style={({ pressed }) => [styles.signOutPill, pressed && styles.pressed]}
              >
                <Text style={styles.signOutPillText}>Выйти</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.guestHeroCard}>
            <LinearGradient
              colors={[hexToRgba(accentColor, 0.28), '#16171f', '#111217']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.guestHeroRow}>
              <View style={styles.guestLogoCircle}>
                <SmLogoMark height={19} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.guestHeroTitle}>Единый аккаунт StevsMedia</Text>
                <Text style={styles.guestHeroSub}>
                  Синхронизация музыки, плейлистов и Connect между iPhone, Android, ПК, часами и
                  Telegram
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => setAddAccountModalOpen(true)}
              style={({ pressed }) => [
                styles.guestHeroBtn,
                { backgroundColor: accentColor },
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.guestHeroBtnText, { color: accentTextColor(accentColor) }]}>
                Войти или создать аккаунт
              </Text>
            </Pressable>
          </View>
        )}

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
        <Text style={styles.sectionHeader}>ВОСПРОИЗВЕДЕНИЕ И УСТРОЙСТВА</Text>
        <View style={styles.groupCard}>
          <View style={styles.groupRow}>
            <View style={[styles.rowIconBox, { backgroundColor: hexToRgba(accentColor, 0.16) }]}>
              <AppIcon name="waveform" size={18} color={accentColor} />
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Плавный переход</Text>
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
            onPress={() => setConnectSheetOpen(true)}
            style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
          >
            <View style={[styles.rowIconBox, { backgroundColor: 'rgba(56,189,248,0.16)' }]}>
              <AppIcon name="devices" size={18} color="#38bdf8" />
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>StevsMedia Connect</Text>
              <Text numberOfLines={1} style={styles.rowSub}>
                {activeDeviceLabel || 'Переключение между телефоном и ПК'}
              </Text>
            </View>
            <AppIcon name="chevron-right" size={18} color="#7c808e" />
          </Pressable>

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

        {/* Section 4: Итоги года */}
        <Text style={styles.sectionHeader}>ИТОГИ ГОДА · {targetYear}</Text>
        <View style={styles.groupCard}>
          <View style={styles.groupRow}>
            <LinearGradient
              colors={['#34d399', '#38bdf8', '#a855f7']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.rowIconBox}
            >
              <AppIcon name="sparkles" size={17} color="#ffffff" />
            </LinearGradient>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Итоги года {targetYear}</Text>
              <Text style={styles.rowSub}>
                {recapSeasonOpen ? 'Сезон открыт (1 дек — 1 янв)' : 'Плашка на главной'}
              </Text>
            </View>
            <StevsSwitch
              value={recapStoriesEnabled}
              onValueChange={setRecapStoriesEnabled}
              activeColor={accentColor}
              accessibilityLabel="Итоги года"
            />
          </View>

          {recapStoriesEnabled && (
            <>
              <View style={styles.rowDivider} />
              <Pressable
                onPress={() => setRecapModalPeriod('year')}
                style={({ pressed }) => [styles.groupRow, pressed && styles.rowPressed]}
              >
                <View style={[styles.rowIconBox, { backgroundColor: hexToRgba(accentColor, 0.16) }]}>
                  <AppIcon name="play" size={15} color={accentColor} />
                </View>
                <View style={styles.rowCopy}>
                  <Text style={styles.rowTitle}>Смотреть сторис {targetYear}</Text>
                  <Text style={styles.rowSub}>Топ треков, артист #1 и твои минуты года</Text>
                </View>
                <AppIcon name="chevron-right" size={18} color="#7c808e" />
              </Pressable>
            </>
          )}
        </View>

        {/* Section 5: Безопасность и Shield */}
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
              <Text style={styles.rowTitle}>Что нового в StevsMedia v1.5.2</Text>
              <Text style={styles.rowSub}>Новый дизайн, Apple Watch / Wear OS и синхронизация</Text>
            </View>
            <AppIcon name="chevron-right" size={18} color="#7c808e" />
          </Pressable>
        </View>

        <Text style={styles.footerCaption}>
          StevsMedia Ecosystem v1.5.2 · iPhone · Android · Watch · macOS · Windows
        </Text>
      </ScrollView>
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
    paddingHorizontal: 16,
    paddingTop: 6,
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

  footerCaption: {
    color: '#676b78',
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: 4,
  },
  pressed: { opacity: 0.74 },
});
