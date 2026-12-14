import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMusic } from '../src/providers/MusicProvider';
import { accentTextColor, theme } from '../src/theme';
import { AppIcon, SmLogoMark } from './Icons';

type AuthStep = 'email' | 'code' | 'name';

export function AddAccountModal() {
  const insets = useSafeAreaInsets();
  const {
    addAccountModalOpen,
    setAddAccountModalOpen,
    signInWithGoogle,
    sendEmailOtp,
    verifyEmailOtp,
    updateEmailProfileName,
    accentColor,
    showToast,
  } = useMusic();

  const [step, setStep] = useState<AuthStep>('email');
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((v) => Math.max(0, v - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  const close = () => {
    setBusy(false);
    setErrorMsg('');
    setStep('email');
    setOtpCode('');
    setDisplayName('');
    setResendCooldown(0);
    setAddAccountModalOpen(false);
  };

  const handleSendCode = async () => {
    setErrorMsg('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Введи корректный адрес Gmail (например, name@gmail.com).');
      return;
    }
    setBusy(true);
    const res = await sendEmailOtp(cleanEmail);
    setBusy(false);
    if (res.ok) {
      setStep('code');
      setResendCooldown(30);
    } else {
      setErrorMsg(res.error || 'Не удалось отправить 6-значный код на почту.');
    }
  };

  const handleVerifyCode = async () => {
    setErrorMsg('');
    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = otpCode.replace(/\D+/g, '').slice(0, 6);
    if (cleanCode.length !== 6) {
      setErrorMsg('Введи 6-значный код из письма на Gmail.');
      return;
    }
    setBusy(true);
    const res = await verifyEmailOtp(cleanEmail, cleanCode);
    setBusy(false);
    if (res.ok) {
      if (res.isNewAccount) {
        setDisplayName(cleanEmail.split('@')[0]);
        setStep('name');
      } else {
        close();
      }
    } else {
      setErrorMsg(res.error || 'Неверный или истёкший код.');
    }
  };

  const handleFinishName = async () => {
    const cleanName = displayName.trim() || email.trim().split('@')[0] || 'StevsMedia';
    setBusy(true);
    await updateEmailProfileName(cleanName);
    setBusy(false);
    close();
  };

  const handleGoogle = async () => {
    setBusy(true);
    setErrorMsg('');
    const res = await signInWithGoogle();
    setBusy(false);
    if (res.ok) close();
    else if (res.error) setErrorMsg(res.error);
  };

  const handleAppleInfo = () => {
    showToast('Войди по 6-значному коду Gmail выше — работает на iPhone, iPad, Mac и Android!');
  };

  const handleTelegramConnect = () => {
    const url = 'https://t.me/StevsMedia_bot?start=connect_eco';
    void Linking.openURL(url).catch(() => showToast('Открой @StevsMedia_bot в Telegram'));
  };

  if (!addAccountModalOpen) return null;

  return (
    <Modal visible={addAccountModalOpen} animationType="slide" transparent={false} onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.screen,
          {
            paddingTop: Math.max(insets.top + 8, 16),
            paddingBottom: Math.max(insets.bottom + 20, 28),
          },
        ]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.formScroll}
        >
          <View style={styles.formContainer}>
            <View style={styles.topBar}>
              {step === 'code' ? (
                <Pressable
                  onPress={() => {
                    setErrorMsg('');
                    setOtpCode('');
                    setStep('email');
                  }}
                  style={styles.backCircle}
                  accessibilityLabel="Назад"
                >
                  <AppIcon name="back" size={21} color="#ffffff" />
                </Pressable>
              ) : (
                <View style={{ width: 40 }} />
              )}
              <Text style={styles.topTitle}>
                {step === 'code'
                  ? 'Код из Gmail'
                  : step === 'name'
                    ? 'Новый профиль'
                    : 'Вход в StevsMedia'}
              </Text>
              <Pressable onPress={close} style={styles.iconBtn} hitSlop={10} accessibilityLabel="Закрыть">
                <AppIcon name="close" size={22} color="#ffffff" />
              </Pressable>
            </View>

            <View style={styles.brandBlock}>
              <View style={styles.logoCircle}>
                <SmLogoMark height={24} />
              </View>
              <Text style={styles.heroHeadline}>
                {step === 'code'
                  ? 'Введи 6-значный код'
                  : step === 'name'
                    ? 'Как тебя называть?'
                    : 'Вход без пароля'}
              </Text>
              <Text style={styles.heroSub}>
                {step === 'code'
                  ? `Отправили письмо на ${email.trim().toLowerCase()}. Проверь «Входящие» и папку «Спам».`
                  : step === 'name'
                    ? 'Имя отобразится в твоём профиле и подборках «Только для тебя».'
                    : 'Введи Gmail — мы пришлём 6-значный код для входа или регистрации.'}
              </Text>
            </View>

            {step === 'email' && (
              <View style={styles.formBody}>
                <Text style={styles.fieldLabel}>Gmail / эл. почта</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="name@gmail.com"
                  placeholderTextColor="#696d7a"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="done"
                  onSubmitEditing={() => void handleSendCode()}
                  style={styles.textInput}
                />

                {Boolean(errorMsg) && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{errorMsg}</Text>
                  </View>
                )}

                <Pressable
                  onPress={() => void handleSendCode()}
                  disabled={busy}
                  style={({ pressed }) => [
                    styles.primaryPill,
                    { backgroundColor: accentColor, marginTop: 18 },
                    pressed && styles.pressed,
                    busy && { opacity: 0.7 },
                  ]}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color={accentTextColor(accentColor)} />
                  ) : (
                    <Text style={[styles.primaryPillText, { color: accentTextColor(accentColor) }]}>
                      Получить 6-значный код
                    </Text>
                  )}
                </Pressable>

                <Text style={styles.orLabel}>или</Text>

                <View style={styles.oauthStack}>
                  <Pressable
                    onPress={() => void handleGoogle()}
                    disabled={busy}
                    style={({ pressed }) => [styles.oauthPill, pressed && styles.pressed]}
                  >
                    <View style={styles.googleBadge}>
                      <Text style={styles.googleBadgeText}>G</Text>
                    </View>
                    <Text style={styles.oauthPillText}>Войти через Google</Text>
                  </Pressable>

                  <Pressable
                    onPress={handleAppleInfo}
                    disabled={busy}
                    style={({ pressed }) => [styles.oauthPill, pressed && styles.pressed]}
                  >
                    <View style={[styles.socialBadge, { backgroundColor: '#ffffff' }]}>
                      <Text style={{ color: '#090a0e', fontSize: 14, fontWeight: '900' }}></Text>
                    </View>
                    <Text style={styles.oauthPillText}>Войти через Apple</Text>
                  </Pressable>

                  <Pressable
                    onPress={handleTelegramConnect}
                    disabled={busy}
                    style={({ pressed }) => [styles.oauthPill, pressed && styles.pressed]}
                  >
                    <View style={[styles.socialBadge, { backgroundColor: '#229ED9' }]}>
                      <AppIcon name="send" size={14} color="#ffffff" />
                    </View>
                    <Text style={styles.oauthPillText}>Подключить Telegram-бота</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {step === 'code' && (
              <View style={styles.formBody}>
                <Text style={styles.fieldLabel}>6-значный код из письма</Text>
                <TextInput
                  value={otpCode}
                  onChangeText={(v) => setOtpCode(v.replace(/\D+/g, '').slice(0, 6))}
                  placeholder="000000"
                  placeholderTextColor="#696d7a"
                  keyboardType="number-pad"
                  maxLength={6}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={() => void handleVerifyCode()}
                  style={[styles.textInput, styles.otpInput]}
                />

                {Boolean(errorMsg) && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{errorMsg}</Text>
                  </View>
                )}

                <Pressable
                  onPress={() => void handleVerifyCode()}
                  disabled={busy}
                  style={({ pressed }) => [
                    styles.primaryPill,
                    { backgroundColor: accentColor, marginTop: 18 },
                    pressed && styles.pressed,
                    busy && { opacity: 0.7 },
                  ]}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color={accentTextColor(accentColor)} />
                  ) : (
                    <Text style={[styles.primaryPillText, { color: accentTextColor(accentColor) }]}>
                      Подтвердить и войти
                    </Text>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => {
                    if (resendCooldown <= 0 && !busy) void handleSendCode();
                  }}
                  disabled={resendCooldown > 0 || busy}
                  style={styles.resendBtn}
                >
                  <Text style={[styles.resendText, resendCooldown > 0 && { opacity: 0.55 }]}>
                    {resendCooldown > 0
                      ? `Отправить код повторно через ${resendCooldown} с`
                      : 'Отправить код повторно'}
                  </Text>
                </Pressable>
              </View>
            )}

            {step === 'name' && (
              <View style={styles.formBody}>
                <Text style={styles.fieldLabel}>Имя профиля</Text>
                <TextInput
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="Например, StevsOne"
                  placeholderTextColor="#696d7a"
                  maxLength={32}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={() => void handleFinishName()}
                  style={styles.textInput}
                />

                <Pressable
                  onPress={() => void handleFinishName()}
                  disabled={busy}
                  style={({ pressed }) => [
                    styles.primaryPill,
                    { backgroundColor: accentColor, marginTop: 20 },
                    pressed && styles.pressed,
                  ]}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color={accentTextColor(accentColor)} />
                  ) : (
                    <Text style={[styles.primaryPillText, { color: accentTextColor(accentColor) }]}>
                      Начать слушать
                    </Text>
                  )}
                </Pressable>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minHeight: '100%',
    backgroundColor: '#0b0c10',
    paddingHorizontal: 20,
  },
  formScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 24,
  },
  formContainer: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  topTitle: {
    color: '#ffffff',
    fontSize: 16.5,
    fontWeight: '800',
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: 16,
    gap: 7,
  },
  logoCircle: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroHeadline: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  heroSub: {
    color: theme.muted,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    maxWidth: 340,
  },
  formBody: {
    width: '100%',
  },
  fieldLabel: {
    color: '#e5e7eb',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  textInput: {
    height: 50,
    borderRadius: 14,
    backgroundColor: '#15171e',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 15,
    color: '#ffffff',
    fontSize: 15.5,
    fontWeight: '600',
  },
  otpInput: {
    textAlign: 'center',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 10,
    height: 58,
  },
  errorBox: {
    marginTop: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(225, 29, 72, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 72, 0.42)',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    color: '#fecdd3',
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
  },
  primaryPill: {
    height: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primaryPillText: {
    fontSize: 15,
    fontWeight: '800',
  },
  orLabel: {
    color: theme.muted,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginVertical: 11,
  },
  oauthStack: {
    gap: 8,
  },
  oauthPill: {
    height: 44,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  oauthPillText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  googleBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleBadgeText: {
    color: '#4285F4',
    fontSize: 13.5,
    fontWeight: '900',
  },
  socialBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resendBtn: {
    marginTop: 18,
    paddingVertical: 8,
    alignItems: 'center',
  },
  resendText: {
    color: '#e5e7eb',
    fontSize: 13.5,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
