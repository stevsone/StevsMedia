import { useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { WEEKLY_DISCOVERIES_ID } from '../src/data/tracks';
import { useMusic } from '../src/providers/MusicProvider';
import { accentTextColor, theme } from '../src/theme';
import { AppIcon } from './Icons';

export function CreateSheet() {
  const insets = useSafeAreaInsets();
  const {
    createSheetOpen,
    setCreateSheetOpen,
    createPlaylist,
    importAudio,
    accentColor,
  } = useMusic();

  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');

  const close = () => {
    setCreateSheetOpen(false);
    setCreating(false);
    setName('');
  };

  const submitPlaylist = () => {
    const clean = name.trim();
    if (!clean) return;
    createPlaylist(clean);
    close();
    router.navigate('/(tabs)/library');
  };

  return (
    <Modal visible={createSheetOpen} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} />
        <View style={[styles.card, { paddingBottom: Math.max(insets.bottom + 18, 26) }]}>
          <View style={styles.handle} />

          {creating ? (
            <View>
              <Text style={styles.eyebrow}>НОВАЯ КОЛЛЕКЦИЯ</Text>
              <Text style={styles.title}>Назови плейлист</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Например, Ночной драйв"
                placeholderTextColor={theme.dim}
                autoFocus
                onSubmitEditing={submitPlaylist}
                style={styles.input}
              />
              <View style={styles.btnRow}>
                <Pressable onPress={() => setCreating(false)} style={styles.cancelBtn}>
                  <Text style={styles.cancelText}>Назад</Text>
                </Pressable>
                <Pressable
                  onPress={submitPlaylist}
                  style={[styles.confirmBtn, { backgroundColor: accentColor }]}
                >
                  <Text style={[styles.confirmText, { color: accentTextColor(accentColor) }]}>
                    Создать
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={{ gap: 6 }}>
              <Text style={styles.sheetHeading}>Создать</Text>

              <Pressable
                onPress={() => setCreating(true)}
                style={({ pressed }) => [styles.actionRow, pressed && styles.pressed]}
              >
                <View style={styles.iconCircle}>
                  <AppIcon name="music" size={22} color={theme.white} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionTitle}>Плейлист</Text>
                  <Text style={styles.actionSub}>Собери любимые треки BONES и свои файлы</Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() => {
                  close();
                  void importAudio().catch((err) =>
                    Alert.alert('Ошибка импорта', err instanceof Error ? err.message : 'Попробуй ещё раз.')
                  );
                }}
                style={({ pressed }) => [styles.actionRow, pressed && styles.pressed]}
              >
                <View style={styles.iconCircle}>
                  <AppIcon name="upload" size={22} color={theme.white} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionTitle}>Импорт MP3 с телефона</Text>
                  <Text style={styles.actionSub}>Добавь локальные аудиофайлы в медиатеку</Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() => {
                  close();
                  router.push(`/playlist/${WEEKLY_DISCOVERIES_ID}` as never);
                }}
                style={({ pressed }) => [styles.actionRow, pressed && styles.pressed]}
              >
                <View style={[styles.iconCircle, { borderColor: accentColor }]}>
                  <AppIcon name="sparkles" size={20} color={accentColor} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionTitle}>Открытия недели</Text>
                  <Text style={styles.actionSub}>30 отборных треков · Porsche GT3RS Edition</Text>
                </View>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.68)',
  },
  card: {
    backgroundColor: '#14161c',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeading: {
    color: theme.white,
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 8,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 11,
    paddingHorizontal: 6,
    borderRadius: 14,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTitle: {
    color: theme.white,
    fontSize: 15.5,
    fontWeight: '700',
  },
  actionSub: {
    color: theme.muted,
    fontSize: 12.5,
    marginTop: 2,
  },
  eyebrow: {
    color: theme.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  title: {
    color: theme.white,
    fontSize: 22,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 14,
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: theme.white,
    fontSize: 15,
    marginBottom: 16,
  },
  btnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelBtn: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    color: theme.white,
    fontSize: 14,
    fontWeight: '700',
  },
  confirmBtn: {
    height: 44,
    paddingHorizontal: 24,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    fontSize: 14,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.72,
  },
});
