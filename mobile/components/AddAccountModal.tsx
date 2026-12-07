import { useState } from 'react';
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

type AuthStep = 'welcome' | 'login' | 'signup' | 'otp';

export function AddAccountModal() {
  const insets = useSafeAreaInsets();
  const {
    addAccountModalOpen,
    setAddAccountModalOpen,
    signInWithGoogle,
    signInWithPassword,
    signUpWithPassword,
    sendEmailOtp,
    verifyEmailOtp,
    accentColor,
    showToast,
  } = useMusic();

  const [step, setStep] = useState<AuthStep>('welcome');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const close = () => {
    setBusy(false);
    setErrorMsg('');
    setStep('welcome');
    setOtpSent(false);
    setOtpCode('');
    setPassword('');
    setAddAccountModalOpen(false);
  };

  const handleGoogle = async () => {
    setBusy(true);
    setErrorMsg('');
    const res = await signInWithGoogle();
    setBusy(false);
    if (res.ok) close();
    else if (res.error) setErrorMsg(res.error);
  };

  const handleTelegramConnect = () => {
    const url = 'https://t.me/StevsMedia_bot?start=connect';
    void Linking.openURL(url).catch(() => showToast('Открой @StevsMedia_bot в Telegram'));
  };

  const handleSubmitEmail = async () => {
    setErrorMsg('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Введи корректный адрес эл. почты.');
      return;
    }

    if (step === 'otp') {
      setBusy(true);
      if (!otpSent) {
        const res = await sendEmailOtp(cleanEmail);
        setBusy(false);
        if (res.ok) setOtpSent(true);
        else setErrorMsg(res.error || 'Не удалось отправить код.');
      } else {
        const res = await verifyEmailOtp(cleanEmail, otpCode);
        setBusy(false);
        if (res.ok) close();
        else setErrorMsg(res.error || 'Неверный код.');
      }
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Введи пароль (минимум 6 символов) или используй вход по коду.');
      return;
    }

    setBusy(true);
    const res =
      step === 'signup'
        ? await signUpWithPassword(cleanEmail, password)
        : await signInWithPassword(cleanEmail, password);
    setBusy(false);
    if (res.ok) close();
    else setErrorMsg(res.error || 'Не удалось выполнить вход.');
  };

  return (
    <Modal visible={addAccountModalOpen} animationType="slide" onRequestClose={close}>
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
        {step === 'welcome' ? (
          /* Photo 14: «Добавить аккаунт» Welcome Screen */
          <View style={styles.welcomeWrap}>
            <View style={styles.topBar}>
              <View style={{ width: 40 }} />
              <Text style={styles.topTitle}>Добавить аккаунт</Text>
              <Pressable onPress={close} style={styles.iconBtn} hitSlop={10} accessibilityLabel="Закрыть">
                <AppIcon name="close" size={23} color="#ffffff" />
              </Pressable>
            </View>

            <View style={styles.heroCenter}>
              <View style={styles.logoCircle}>
                <SmLogoMark height={26} />
              </View>
              <Text style={styles.heroHeadline}>Миллионы треков.{'\n'}Бесплатно в StevsMedia.</Text>

              <View style={styles.welcomeBtns}>
                <Pressable
                  onPress={() => {
                    setErrorMsg('');
                    setStep('signup');
                  }}
                  style={({ pressed }) => [
                    styles.primaryPill,
                    { backgroundColor: accentColor },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.primaryPillText, { color: accentTextColor(accentColor) }]}>
                    Зарегистрироваться
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setErrorMsg('');
                    setStep('login');
                  }}
                  style={({ pressed }) => [styles.outlinePill, pressed && styles.pressed]}
                >
                  <Text style={styles.outlinePillText}>Войти</Text>
                </Pressable>
              </View>
            </View>

            <Text style={styles.disclaimer}>
              Все, кто пользуется этим устройством, смогут получить доступ к твоему аккаунту, пока
              ты не включишь защиту StevsMedia Shield и 2FA.
            </Text>
          </View>
        ) : (
          /* Photo 15: Clean «Вход» / «Регистрация» Screen */
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.formScroll}
          >
            <View style={styles.topBar}>
              <Pressable
                onPress={() => {
                  setErrorMsg('');
                  setOtpSent(false);
                  setStep('welcome');
                }}
                style={styles.backCircle}
                accessibilityLabel="Назад"
              >
                <AppIcon name="back" size={22} color="#ffffff" />
              </Pressable>
              <Text style={styles.topTitle}>
                {step === 'signup' ? 'Регистрация' : step === 'otp' ? 'Вход по коду' : 'Вход'}
              </Text>
              <View style={{ width: 42 }} />
            </View>

            <View style={styles.formBody}>
              <Text style={styles.fieldLabel}>Эл. почта</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="name@gmail.com"
                placeholderTextColor="#696d7a"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.textInput}
              />

              {step !== 'otp' ? (
                <>
                  <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Пароль</Text>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Минимум 6 символов"
                    placeholderTextColor="#696d7a"
                    secureTextEntry
                    autoCapitalize="none"
                    style={styles.textInput}
                  />
                </>
              ) : otpSent ? (
                <>
                  <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Код из письма (6 цифр)</Text>
                  <TextInput
                    value={otpCode}
                    onChangeText={setOtpCode}
                    placeholder="123456"
                    placeholderTextColor="#696d7a"
                    keyboardType="number-pad"
                    maxLength={8}
                    style={styles.textInput}
                  />
                </>
              ) : null}

              {Boolean(errorMsg) && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              <Pressable
                onPress={() => void handleSubmitEmail()}
                disabled={busy}
                style={({ pressed }) => [
                  styles.primaryPill,
                  { backgroundColor: accentColor, marginTop: 20 },
                  pressed && styles.pressed,
                  busy && { opacity: 0.7 },
                ]}
              >
                {busy ? (
                  <ActivityIndicator size="small" color={accentTextColor(accentColor)} />
                ) : (
                  <Text style={[styles.primaryPillText, { color: accentTextColor(accentColor) }]}>
                    {step === 'otp'
                      ? otpSent
                        ? 'Подтвердить код'
                        : 'Отправить код на почту'
                      : 'Продолжить'}
                  </Text>
                )}
              </Pressable>

              <Text style={styles.orLabel}>Или войди другим способом</Text>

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
                  onPress={handleTelegramConnect}
                  disabled={busy}
                  style={({ pressed }) => [styles.oauthPill, pressed && styles.pressed]}
                >
                  <View style={[styles.socialBadge, { backgroundColor: '#229ED9' }]}>
                    <AppIcon name="send" size={14} color="#ffffff" />
                  </View>
                  <Text style={styles.oauthPillText}>Войти через Telegram</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setErrorMsg('');
                    setOtpSent(false);
                    setStep(step === 'otp' ? 'login' : 'otp');
                  }}
                  disabled={busy}
                  style={({ pressed }) => [styles.oauthPill, pressed && styles.pressed]}
                >
                  <View style={[styles.socialBadge, { backgroundColor: 'rgba(255,255,255,0.14)' }]}>
                    <AppIcon name="mail" size={15} color="#ffffff" />
                  </View>
                  <Text style={styles.oauthPillText}>
                    {step === 'otp' ? 'Войти по паролю' : 'Войти по коду на почту'}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.bottomSwitch}>
                <Text style={styles.bottomMuted}>
                  {step === 'signup' ? 'Уже есть аккаунт?' : 'Нет аккаунта?'}
                </Text>
                <Pressable
                  onPress={() => {
                    setErrorMsg('');
                    setStep(step === 'signup' ? 'login' : 'signup');
                  }}
                >
                  <Text style={styles.bottomLink}>
                    {step === 'signup' ? 'Войти' : 'Зарегистрироваться'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0e0f12',
    paddingHorizontal: 20,
  },
  welcomeWrap: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  topTitle: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '800',
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCenter: {
    alignItems: 'center',
    gap: 22,
  },
  logoCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#1a1c24',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroHeadline: {
    color: '#ffffff',
    fontSize: 31,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 37,
    letterSpacing: -0.7,
  },
  welcomeBtns: {
    width: '100%',
    gap: 12,
    marginTop: 14,
  },
  primaryPill: {
    width: '100%',
    height: 48,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPillText: {
    fontSize: 16,
    fontWeight: '800',
  },
  outlinePill: {
    width: '100%',
    height: 52,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.34)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlinePillText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  disclaimer: {
    color: '#9ca1ae',
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  formScroll: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  formBody: {
    marginTop: 12,
  },
  fieldLabel: {
    color: '#ffffff',
    fontSize: 14.5,
    fontWeight: '800',
    marginBottom: 6,
  },
  textInput: {
    height: 46,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    backgroundColor: '#15171d',
    color: '#ffffff',
    fontSize: 15,
    paddingHorizontal: 14,
  },
  errorBox: {
    marginTop: 12,
    borderRadius: 10,
    padding: 11,
    backgroundColor: 'rgba(225, 29, 72, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 72, 0.42)',
  },
  errorText: {
    color: '#fecdd3',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  orLabel: {
    color: '#c4c8d4',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginVertical: 16,
  },
  oauthStack: {
    gap: 10,
  },
  oauthPill: {
    height: 47,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    position: 'relative',
  },
  googleBadge: {
    position: 'absolute',
    left: 16,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleBadgeText: {
    color: '#4285F4',
    fontSize: 15,
    fontWeight: '900',
  },
  socialBadge: {
    position: 'absolute',
    left: 16,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  oauthPillText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  bottomSwitch: {
    alignItems: 'center',
    gap: 6,
    marginTop: 22,
  },
  bottomMuted: {
    color: '#a3a7b4',
    fontSize: 14,
  },
  bottomLink: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  pressed: { opacity: 0.74 },
});
