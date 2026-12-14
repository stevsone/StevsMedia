import { useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { BONES_AVATAR, WEEKLY_COVER, getArtistProfile } from '../src/data/tracks';
import { useMusic } from '../src/providers/MusicProvider';
import { hexToRgba, theme } from '../src/theme';
import { AppIcon, SmLogoMark } from './Icons';

export function AuthGateModal() {
  const { authGateContext, setAuthGateContext, setAddAccountModalOpen, signInWithGoogle, accentColor } = useMusic();
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const open = Boolean(authGateContext);
  const track = authGateContext?.track ?? null;
  const action = authGateContext?.action ?? 'play';

  const coverSource =
    track?.cover ??
    (authGateContext?.artistName ? getArtistProfile(authGateContext.artistName)?.avatar : undefined) ??
    (authGateContext?.artistName === 'BONES' ? BONES_AVATAR : WEEKLY_COVER);

  const title = track?.title
    ? `Начни слушать «${track.title}» бесплатно`
    : action === 'connect'
      ? 'Единый аккаунт для всех устройств'
      : action === 'favorite' || action === 'follow'
        ? 'Сохраняй любимую музыку в аккаунт'
        : action === 'playlist'
          ? 'Создавай плейлисты в своём аккаунте'
          : 'Начни слушать с бесплатным аккаунтом StevsMedia';

  const subtitle =
    action === 'connect'
      ? 'Войди через Google или Gmail на iPhone, Android, сайте и MacBook — управляй паузой и переключай звук с одной секунды.'
      : track?.artist
        ? `Войди через Google или Gmail, чтобы слушать ${track.artist} без ограничений и переключать звук между телефоном и MacBook.`
        : 'Войди через Google или Gmail бесплатно, чтобы слушать музыку, сохранять плейлисты и синхронизировать все устройства.';

  const close = () => {
    setErrMsg('');
    setBusy(false);
    setAuthGateContext(null);
  };

  const handleGoogle = async () => {
    setBusy(true);
    setErrMsg('');
    const res = await signInWithGoogle();
    setBusy(false);
    if (res.ok) {
      close();
    } else if (res.error) {
      setErrMsg(res.error);
    }
  };

  const handleOpenAccount = () => {
    close();
    setTimeout(() => setAddAccountModalOpen(true), 20);
  };

  if (!open) return null;

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.scrim}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} />
        <View style={styles.card}>
          {/* Ambient blurred background art */}
          <Image source={coverSource} style={styles.bgImg} blurRadius={18} />
          <LinearGradient
            colors={['rgba(12,13,18,0.45)', 'rgba(11,12,16,0.92)', '#0b0c10']}
            locations={[0, 0.55, 1]}
            style={StyleSheet.absoluteFill}
          />

          <View style={styles.topRow}>
            <View style={styles.brandBadge}>
              <SmLogoMark height={15} />
              <Text style={styles.brandText}>STEVSMEDIA</Text>
            </View>
            <Pressable onPress={close} style={styles.closeBtn} hitSlop={10} accessibilityLabel="Закрыть">
              <AppIcon name="close" size={19} color="#ffffff" />
            </Pressable>
          </View>

          <View style={styles.artWrap}>
            <View style={[styles.coverFrame, { borderColor: hexToRgba(accentColor, 0.45) }]}>
              <Image source={coverSource} style={styles.coverImg} />
            </View>
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>

          {Boolean(errMsg) && (
            <View style={styles.errBox}>
              <Text style={styles.errText}>{errMsg}</Text>
            </View>
          )}

          <Pressable
            onPress={handleOpenAccount}
            disabled={busy}
            style={({ pressed }) => [styles.gmailBtn, { backgroundColor: accentColor, borderColor: accentColor, marginTop: 0 }, pressed && styles.pressed]}
          >
            <AppIcon name="mail" size={18} color="#ffffff" />
            <Text style={styles.gmailBtnText}>Войти по Gmail (6-значный код)</Text>
          </Pressable>

          <Pressable
            onPress={handleGoogle}
            disabled={busy}
            style={({ pressed }) => [styles.googleBtn, { marginTop: 10 }, pressed && styles.pressed, busy && { opacity: 0.7 }]}
          >
            {busy ? (
              <ActivityIndicator size="small" color="#090a0e" />
            ) : (
              <>
                <View style={styles.googleDot}>
                  <Text style={styles.googleG}>G</Text>
                </View>
                <Text style={styles.googleBtnText}>Продолжить с Google</Text>
              </>
            )}
          </Pressable>

          <Pressable onPress={close} style={styles.laterBtn} hitSlop={8}>
            <Text style={styles.laterText}>Позже — продолжить просмотр каталога</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#0b0c10',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    padding: 20,
    paddingBottom: 18,
  },
  bgImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 220,
    opacity: 0.55,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(10, 11, 16, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  brandText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  artWrap: {
    alignItems: 'center',
    marginBottom: 16,
  },
  coverFrame: {
    width: 112,
    height: 112,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1.5,
    backgroundColor: '#161820',
  },
  coverImg: {
    width: '100%',
    height: '100%',
  },
  title: {
    color: '#ffffff',
    fontSize: 21,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 26,
    letterSpacing: -0.3,
  },
  subtitle: {
    color: 'rgba(226, 229, 236, 0.78)',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 18,
  },
  errBox: {
    backgroundColor: 'rgba(225, 29, 72, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 72, 0.4)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  errText: {
    color: '#fecdd3',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  googleBtn: {
    height: 48,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#f1f3f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleG: {
    color: '#4285F4',
    fontSize: 14,
    fontWeight: '900',
  },
  googleBtnText: {
    color: '#090a0e',
    fontSize: 14.5,
    fontWeight: '800',
  },
  gmailBtn: {
    height: 46,
    borderRadius: 999,
    marginTop: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  gmailBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  laterBtn: {
    marginTop: 14,
    paddingVertical: 6,
    alignItems: 'center',
  },
  laterText: {
    color: theme.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.78,
  },
});
