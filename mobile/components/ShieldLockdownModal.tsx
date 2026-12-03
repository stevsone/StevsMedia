import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMusic } from '../src/providers/MusicProvider';
import { theme } from '../src/theme';
import { AppIcon } from './Icons';

export function ShieldLockdownModal() {
  const { shieldLockedDown, shieldHardLock, shieldNotice, recheckShieldStatus, dismissShieldLockdown } = useMusic();
  const [checking, setChecking] = useState(false);

  const handleAction = async () => {
    if (shieldHardLock) {
      setChecking(true);
      await recheckShieldStatus();
      setChecking(false);
    } else {
      dismissShieldLockdown();
    }
  };

  return (
    <Modal visible={shieldLockedDown} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.emblem}>
            <AppIcon name="shield" size={32} color="#34d399" />
          </View>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {shieldHardLock ? 'ЭКСТРЕННАЯ БЛОКИРОВКА SHIELD' : 'STEVSMEDIA SHIELD · ЗАЩИТА АККАУНТА'}
            </Text>
          </View>
          <Text style={styles.title}>Аккаунт защищён и отключён</Text>
          <Text style={styles.copy}>
            {shieldNotice ||
              'Для защиты твоего аккаунта сессия была автоматически завершена, а все токены входа, почта и привязка Google полностью удалены с устройства.'}
          </Text>

          <View style={styles.factsBox}>
            <Text style={styles.factItem}>✓ Токены и сессия Google отозваны глобально</Text>
            <Text style={styles.factItem}>✓ Почта и ключи доступа стёрты из Keychain / Keystore</Text>
            <Text style={styles.factItem}>✓ Локальное хранилище полностью очищено</Text>
          </View>

          <Pressable
            onPress={handleAction}
            disabled={checking}
            style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.85 }]}
          >
            <Text style={styles.primaryBtnText}>
              {checking
                ? 'Проверяю статус защиты…'
                : shieldHardLock
                  ? 'Проверить статус защиты'
                  : 'Продолжить и войти заново'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 7, 11, 0.96)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    borderRadius: 24,
    padding: 26,
    backgroundColor: '#13151d',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
  },
  emblem: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(244, 63, 94, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.4)',
    marginBottom: 12,
  },
  badgeText: {
    color: '#fda4af',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  title: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 10,
  },
  copy: {
    color: theme.muted,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 18,
  },
  factsBox: {
    width: '100%',
    borderRadius: 14,
    padding: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 8,
    marginBottom: 20,
  },
  factItem: {
    color: '#dce1ec',
    fontSize: 12.5,
    fontWeight: '600',
  },
  primaryBtn: {
    width: '100%',
    height: 48,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#090b10',
    fontSize: 14,
    fontWeight: '800',
  },
});
