import { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { WEEKLY_COVER } from '../src/data/tracks';
import { Playlist, useMusic } from '../src/providers/MusicProvider';
import { accentTextColor, hexToRgba, theme, trackCountLabel } from '../src/theme';
import { AppIcon, SmLogoMark } from '../components/Icons';

const CODE_BARS = [14, 28, 20, 38, 46, 22, 34, 48, 26, 18, 42, 30, 44, 24, 36, 18, 32, 46, 22, 38, 26, 16];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const {
    localProfile,
    saveLocalProfile,
    pickProfileAvatar,
    isAuthenticated,
    playlists,
    allSearchableTracks,
    followedArtists,
    favorites,
    accentColor,
    profileVisibility,
    updateProfileVisibility,
    updatePlaylistMeta,
    deletePlaylist,
    setCreateSheetOpen,
    setShareSheetTarget,
    setAddAccountModalOpen,
    showToast,
  } = useMusic();

  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState<string | undefined>(undefined);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [editPlaylistsMode, setEditPlaylistsMode] = useState(false);
  const [menuPlaylist, setMenuPlaylist] = useState<Playlist | null>(null);
  const [codePlaylist, setCodePlaylist] = useState<Playlist | null>(null);

  const displayName = isAuthenticated
    ? localProfile?.username || localProfile?.email?.split('@')[0] || 'StevsMedia'
    : 'Гость StevsMedia';

  const trackMap = useMemo(
    () => new Map(allSearchableTracks.map((t) => [t.id, t])),
    [allSearchableTracks]
  );

  const visiblePlaylists = useMemo(() => {
    if (editPlaylistsMode) return playlists;
    if (!profileVisibility.showPlaylists) return [];
    return playlists.filter((pl) => !pl.hiddenFromProfile);
  }, [playlists, editPlaylistsMode, profileVisibility.showPlaylists]);

  const openEditProfile = () => {
    if (!isAuthenticated) {
      setAddAccountModalOpen(true);
      return;
    }
    setEditName(displayName);
    setEditAvatar(localProfile?.avatar);
    setEditOpen(true);
  };

  const handlePickAvatar = async () => {
    const uri = await pickProfileAvatar();
    if (uri) setEditAvatar(uri);
  };

  const handleSaveProfile = () => {
    const clean = editName.trim();
    if (!clean) {
      showToast('Введи имя профиля');
      return;
    }
    if (localProfile) {
      saveLocalProfile({
        ...localProfile,
        username: clean,
        avatar: editAvatar,
      });
    }
    setEditOpen(false);
    showToast('Профиль обновлён');
  };

  const isEditDirty =
    editName.trim() !== displayName || (editAvatar || '') !== (localProfile?.avatar || '');

  const getPlaylistCover = (pl: Playlist) => {
    const first = pl.trackIds.map((id) => trackMap.get(id)).find((t) => Boolean(t?.cover));
    return first?.cover;
  };

  const getPlaylistTracks = (pl: Playlist) =>
    pl.trackIds
      .map((id) => trackMap.get(id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const confirmDeletePlaylist = (pl: Playlist) => {
    setMenuPlaylist(null);
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`Удалить плейлист «${pl.name}»?`)) {
        deletePlaylist(pl.id);
      }
      return;
    }
    Alert.alert('Удалить плейлист?', `Плейлист «${pl.name}» будет удалён без возможности восстановления.`, [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Удалить', style: 'destructive', onPress: () => deletePlaylist(pl.id) },
    ]);
  };

  const shareProfile = () => {
    setShareSheetTarget({
      kind: 'profile',
      id: localProfile?.id || 'profile',
      title: displayName,
      subtitle: `${followedArtists.length} подписок · ${playlists.length} плейлистов`,
      author: displayName,
      cover: localProfile?.avatar ? { uri: localProfile.avatar } : WEEKLY_COVER,
      tracks: favorites
        .slice(0, 4)
        .map((id) => trackMap.get(id))
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
      url: 'https://stevsone.github.io/StevsMedia/mobile/',
    });
  };

  const openPlaylistShare = (pl: Playlist) => {
    const plTracks = getPlaylistTracks(pl);
    setMenuPlaylist(null);
    setShareSheetTarget({
      kind: 'playlist',
      id: pl.id,
      playlistId: pl.id,
      title: pl.name,
      author: displayName,
      cover: plTracks[0]?.cover || WEEKLY_COVER,
      tracks: plTracks.slice(0, 4),
      collaborative: Boolean(pl.collaborative),
      url: `https://stevsone.github.io/StevsMedia/mobile/`,
    });
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 36, 48) }}
      >
        {/* Photo 5: Top Gradient Header */}
        <LinearGradient
          colors={['#3d3f46', '#1c1d22', theme.bg]}
          locations={[0, 0.58, 1]}
          style={[styles.hero, { paddingTop: Math.max(insets.top + 8, 16) }]}
        >
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)' as never))}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            accessibilityLabel="Назад"
          >
            <AppIcon name="back" size={22} color="#ffffff" />
          </Pressable>

          <View style={styles.identityRow}>
            <Pressable onPress={openEditProfile} style={styles.avatarWrap}>
              <Image
                source={localProfile?.avatar ? { uri: localProfile.avatar } : WEEKLY_COVER}
                style={styles.avatarImg}
              />
            </Pressable>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={2} style={styles.username}>
                {displayName}
              </Text>
              <Text style={styles.statsLine}>
                <Text style={styles.statsBold}>1</Text> подписчик ·{' '}
                <Text style={styles.statsBold}>{followedArtists.length}</Text> подписок
              </Text>
            </View>
          </View>

          {/* Action Row: [Изменить] [Share] [Settings] [...] (Exact Photo 5) */}
          <View style={styles.actionRow}>
            <Pressable
              onPress={openEditProfile}
              style={({ pressed }) => [styles.editPillBtn, pressed && styles.pressed]}
            >
              <Text style={styles.editPillText}>Изменить</Text>
            </Pressable>

            <Pressable
              onPress={shareProfile}
              style={({ pressed }) => [styles.iconActionBtn, pressed && styles.pressed]}
              accessibilityLabel="Поделиться профилем"
            >
              <AppIcon name="share" size={22} color="#c5c8d1" />
            </Pressable>

            <Pressable
              onPress={() => router.push('/settings' as never)}
              style={({ pressed }) => [styles.iconActionBtn, pressed && styles.pressed]}
              accessibilityLabel="Настройки"
            >
              <AppIcon name="settings" size={22} color="#c5c8d1" />
            </Pressable>

            <Pressable
              onPress={() => setPrivacyOpen(true)}
              style={({ pressed }) => [styles.iconActionBtn, pressed && styles.pressed]}
              accessibilityLabel="Что видят другие пользователи"
            >
              <AppIcon name="more" size={22} color="#c5c8d1" />
            </Pressable>
          </View>
        </LinearGradient>

        {/* Photo 5: «Плейлисты» section with ✏️ Изменить */}
        <View style={styles.body}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Плейлисты</Text>
            <Pressable
              onPress={() => setEditPlaylistsMode((v) => !v)}
              style={({ pressed }) => [styles.inlineEditBtn, pressed && styles.pressed]}
            >
              <AppIcon
                name={editPlaylistsMode ? 'check' : 'edit'}
                size={16}
                color={editPlaylistsMode ? accentColor : '#ffffff'}
              />
              <Text style={[styles.inlineEditText, editPlaylistsMode && { color: accentColor }]}>
                {editPlaylistsMode ? 'Готово' : 'Изменить'}
              </Text>
            </Pressable>
          </View>

          {!profileVisibility.showPlaylists && !editPlaylistsMode ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Плейлисты скрыты из профиля</Text>
              <Text style={styles.emptySub}>
                Включи «Плейлисты» в настройках видимости профиля, чтобы показывать их здесь.
              </Text>
              <Pressable onPress={() => setPrivacyOpen(true)} style={styles.emptyBtn}>
                <Text style={styles.emptyBtnText}>Настроить видимость</Text>
              </Pressable>
            </View>
          ) : visiblePlaylists.length > 0 ? (
            <View style={styles.playlistList}>
              {visiblePlaylists.map((pl) => {
                const cover = getPlaylistCover(pl);
                const badges: string[] = [];
                if (pl.isPrivate) badges.push('Закрытый');
                if (pl.hiddenFromProfile) badges.push('Скрыт');
                return (
                  <Pressable
                    key={pl.id}
                    onPress={() => router.push(`/playlist/${encodeURIComponent(pl.id)}` as never)}
                    style={({ pressed }) => [styles.playlistRow, pressed && styles.pressed]}
                  >
                    <View style={styles.playlistThumb}>
                      {cover ? (
                        <Image source={cover} style={styles.fullImg} />
                      ) : (
                        <SmLogoMark height={20} />
                      )}
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={styles.playlistName}>
                        {pl.name}
                      </Text>
                      <Text numberOfLines={1} style={styles.playlistSub}>
                        {trackCountLabel(pl.trackIds.length)} · {displayName}
                        {badges.length ? ` · ${badges.join(' · ')}` : ''}
                      </Text>
                    </View>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        setMenuPlaylist(pl);
                      }}
                      hitSlop={10}
                      style={styles.rowMoreBtn}
                      accessibilityLabel={`Действия с плейлистом ${pl.name}`}
                    >
                      <AppIcon name="more" size={20} color="#9fa3b0" />
                    </Pressable>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Пока нет плейлистов</Text>
              <Text style={styles.emptySub}>
                Создай свой первый плейлист — он появится в твоём профиле и синхронизируется с ПК.
              </Text>
              <Pressable
                onPress={() => setCreateSheetOpen(true)}
                style={[styles.emptyBtn, { backgroundColor: accentColor }]}
              >
                <Text style={[styles.emptyBtnText, { color: accentTextColor(accentColor) }]}>
                  Создать плейлист
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Photo 6: Bottom Sheet «Что видят другие пользователи» */}
      <Modal
        visible={privacyOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPrivacyOpen(false)}
      >
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setPrivacyOpen(false)} />
          <View style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom + 20, 28) }]}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetCenteredTitle}>Что видят другие пользователи</Text>
            <View style={styles.sheetDivider} />

            <View style={styles.toggleRow}>
              <View style={styles.toggleCopy}>
                <Text style={styles.toggleTitle}>Подписчики и подписки</Text>
                <Text style={styles.toggleSub}>Показывать твои подписки и подписчиков.</Text>
              </View>
              <Switch
                value={profileVisibility.showFollowers}
                onValueChange={(v) => updateProfileVisibility({ showFollowers: v })}
                trackColor={{ false: '#3b3e47', true: accentColor }}
                thumbColor="#ffffff"
                {...({ activeThumbColor: '#ffffff' } as object)}
              />
            </View>

            <View style={styles.toggleRow}>
              <View style={styles.toggleCopy}>
                <Text style={styles.toggleTitle}>Плейлисты</Text>
                <Text style={styles.toggleSub}>Показывать плейлисты из твоего профиля.</Text>
              </View>
              <Switch
                value={profileVisibility.showPlaylists}
                onValueChange={(v) => updateProfileVisibility({ showPlaylists: v })}
                trackColor={{ false: '#3b3e47', true: accentColor }}
                thumbColor="#ffffff"
                {...({ activeThumbColor: '#ffffff' } as object)}
              />
            </View>

            <View style={styles.toggleRow}>
              <View style={styles.toggleCopy}>
                <Text style={styles.toggleTitle}>Недавние исполнители</Text>
                <Text style={styles.toggleSub}>
                  Показывать, чьи треки играли у тебя в последнее время.
                </Text>
              </View>
              <Switch
                value={profileVisibility.showRecentArtists}
                onValueChange={(v) => updateProfileVisibility({ showRecentArtists: v })}
                trackColor={{ false: '#3b3e47', true: accentColor }}
                thumbColor="#ffffff"
                {...({ activeThumbColor: '#ffffff' } as object)}
              />
            </View>

            <Pressable
              onPress={() => {
                setPrivacyOpen(false);
                router.push('/settings' as never);
              }}
              style={({ pressed }) => [styles.privacyFooterRow, pressed && styles.pressed]}
            >
              <Text style={styles.privacyFooterText}>
                Все настройки конфиденциальности и приватности
              </Text>
              <AppIcon name="chevron-right" size={20} color="#e5e7eb" />
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Photo 7: Full-Screen Edit Profile Modal «Изменение профиля» */}
      <Modal
        visible={editOpen}
        animationType="slide"
        onRequestClose={() => setEditOpen(false)}
      >
        <View style={[styles.editModalScreen, { paddingTop: Math.max(insets.top + 10, 18) }]}>
          <View style={styles.editTopBar}>
            <Pressable
              onPress={() => setEditOpen(false)}
              style={({ pressed }) => [styles.editCloseBtn, pressed && styles.pressed]}
              accessibilityLabel="Закрыть"
            >
              <AppIcon name="close" size={22} color="#ffffff" />
            </Pressable>

            <Text style={styles.editHeaderTitle}>Изменение профиля</Text>

            <Pressable
              onPress={handleSaveProfile}
              disabled={!isEditDirty}
              style={({ pressed }) => [
                styles.editSavePill,
                isEditDirty && { backgroundColor: accentColor, borderColor: accentColor },
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.editSaveText,
                  isEditDirty && { color: accentTextColor(accentColor), fontWeight: '800' },
                ]}
              >
                Сохранить
              </Text>
            </Pressable>
          </View>

          <View style={styles.editAvatarStage}>
            <Pressable onPress={() => void handlePickAvatar()} style={styles.editAvatarWrap}>
              <Image
                source={editAvatar ? { uri: editAvatar } : WEEKLY_COVER}
                style={styles.editAvatarImg}
              />
              <View style={styles.editAvatarPencilBadge}>
                <AppIcon name="edit" size={18} color="#121318" />
              </View>
            </Pressable>
          </View>

          <View style={styles.editFieldRow}>
            <Text style={styles.editFieldLabel}>Название</Text>
            <TextInput
              value={editName}
              onChangeText={setEditName}
              placeholder="Имя профиля"
              placeholderTextColor="#6d717e"
              style={styles.editFieldInput}
              autoCapitalize="none"
              returnKeyType="done"
            />
          </View>
        </View>
      </Modal>

      {/* Photo 12: Playlist Options Bottom Sheet */}
      <Modal
        visible={Boolean(menuPlaylist)}
        transparent
        animationType="slide"
        onRequestClose={() => setMenuPlaylist(null)}
      >
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setMenuPlaylist(null)} />
          {menuPlaylist && (
            <View style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom + 20, 28) }]}>
              <View style={styles.sheetHandle} />
              <View style={styles.plMenuHeader}>
                <View style={styles.plMenuThumb}>
                  {getPlaylistCover(menuPlaylist) ? (
                    <Image source={getPlaylistCover(menuPlaylist)} style={styles.fullImg} />
                  ) : (
                    <SmLogoMark height={18} />
                  )}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={styles.plMenuTitle}>
                    {menuPlaylist.name}
                  </Text>
                  <Text numberOfLines={1} style={styles.plMenuSub}>
                    {displayName}
                  </Text>
                </View>
              </View>

              <View style={styles.sheetDivider} />

              <Pressable
                onPress={() => openPlaylistShare(menuPlaylist)}
                style={({ pressed }) => [styles.plMenuRow, pressed && styles.pressed]}
              >
                <AppIcon name="share" size={22} color="#d6d9e2" />
                <Text style={styles.plMenuRowText}>Поделиться</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  updatePlaylistMeta(menuPlaylist.id, { isPrivate: !menuPlaylist.isPrivate });
                  setMenuPlaylist(null);
                }}
                style={({ pressed }) => [styles.plMenuRow, pressed && styles.pressed]}
              >
                <AppIcon name={menuPlaylist.isPrivate ? 'lock-open' : 'lock'} size={22} color="#d6d9e2" />
                <Text style={styles.plMenuRowText}>
                  {menuPlaylist.isPrivate ? 'Сделать плейлист открытым' : 'Сделать плейлист закрытым'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  updatePlaylistMeta(menuPlaylist.id, {
                    hiddenFromProfile: !menuPlaylist.hiddenFromProfile,
                  });
                  setMenuPlaylist(null);
                }}
                style={({ pressed }) => [styles.plMenuRow, pressed && styles.pressed]}
              >
                <AppIcon name="user-minus" size={22} color="#d6d9e2" />
                <Text style={styles.plMenuRowText}>
                  {menuPlaylist.hiddenFromProfile ? 'Показать в профиле' : 'Удалить из профиля'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => confirmDeletePlaylist(menuPlaylist)}
                style={({ pressed }) => [styles.plMenuRow, pressed && styles.pressed]}
              >
                <AppIcon name="trash" size={22} color="#f87171" />
                <Text style={[styles.plMenuRowText, { color: '#fca5a5' }]}>Удалить плейлист</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  const target = menuPlaylist;
                  setMenuPlaylist(null);
                  setCodePlaylist(target);
                }}
                style={({ pressed }) => [styles.plMenuRow, pressed && styles.pressed]}
              >
                <AppIcon name="waveform" size={22} color="#d6d9e2" />
                <Text style={[styles.plMenuRowText, { flex: 1 }]}>Показать код StevsMedia</Text>
                <AppIcon name="chevron-right" size={19} color="#8c909d" />
              </Pressable>
            </View>
          )}
        </View>
      </Modal>

      {/* StevsMedia Audio Code Modal */}
      <Modal
        visible={Boolean(codePlaylist)}
        transparent
        animationType="fade"
        onRequestClose={() => setCodePlaylist(null)}
      >
        <View style={styles.codeOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setCodePlaylist(null)} />
          {codePlaylist && (
            <View style={styles.codeCard}>
              <View style={styles.codeCoverWrap}>
                {getPlaylistCover(codePlaylist) ? (
                  <Image source={getPlaylistCover(codePlaylist)} style={styles.fullImg} />
                ) : (
                  <SmLogoMark height={40} />
                )}
              </View>
              <View style={styles.codeWaveBox}>
                <View style={[styles.codeBrandCircle, { backgroundColor: accentColor }]}>
                  <Text style={[styles.codeBrandText, { color: accentTextColor(accentColor) }]}>SM</Text>
                </View>
                <View style={styles.codeBarsRow}>
                  {CODE_BARS.map((h, i) => (
                    <View
                      key={i}
                      style={[
                        styles.codeBar,
                        {
                          height: h,
                          backgroundColor: i % 5 === 0 ? accentColor : '#ffffff',
                        },
                      ]}
                    />
                  ))}
                </View>
              </View>
              <Text numberOfLines={1} style={styles.codeTitle}>
                {codePlaylist.name}
              </Text>
              <Text style={styles.codeSub}>Отсканируй или поделись ссылкой StevsMedia</Text>
              <Pressable
                onPress={() => {
                  const target = codePlaylist;
                  setCodePlaylist(null);
                  openPlaylistShare(target);
                }}
                style={[styles.codeShareBtn, { backgroundColor: accentColor }]}
              >
                <Text style={[styles.codeShareText, { color: accentTextColor(accentColor) }]}>
                  Поделиться
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  hero: {
    paddingHorizontal: 18,
    paddingBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginBottom: 22,
  },
  avatarWrap: {
    width: 112,
    height: 112,
    borderRadius: 56,
    overflow: 'hidden',
    backgroundColor: '#191b22',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  avatarImg: { width: '100%', height: '100%' },
  username: {
    color: '#ffffff',
    fontSize: 27,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  statsLine: {
    color: '#a8acb8',
    fontSize: 13.5,
    marginTop: 6,
  },
  statsBold: {
    color: '#ffffff',
    fontWeight: '800',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  editPillBtn: {
    height: 36,
    paddingHorizontal: 20,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.34)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editPillText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  iconActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  inlineEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  inlineEditText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  playlistList: {
    gap: 10,
  },
  playlistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 4,
  },
  playlistThumb: {
    width: 56,
    height: 56,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#15171d',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playlistName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  playlistSub: {
    color: '#9aa0ae',
    fontSize: 13,
    marginTop: 3,
  },
  rowMoreBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    borderRadius: 16,
    padding: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    gap: 8,
    alignItems: 'flex-start',
  },
  emptyTitle: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
  emptySub: { color: '#9ca1af', fontSize: 13.5, lineHeight: 19 },
  emptyBtn: {
    marginTop: 6,
    height: 40,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBtnText: { color: '#ffffff', fontSize: 13.5, fontWeight: '800' },

  /* Bottom Sheets (Photos 6 & 12) */
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#1c1d22',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.28)',
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetCenteredTitle: {
    color: '#ffffff',
    fontSize: 17.5,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 14,
  },
  sheetDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginBottom: 10,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    paddingVertical: 14,
  },
  toggleCopy: { flex: 1, gap: 4 },
  toggleTitle: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  toggleSub: { color: '#9ea3b0', fontSize: 13, lineHeight: 18 },
  privacyFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 18,
    paddingBottom: 6,
  },
  privacyFooterText: {
    flex: 1,
    color: '#ffffff',
    fontSize: 15.5,
    fontWeight: '700',
    lineHeight: 21,
  },

  /* Photo 7: Edit Profile Full-Screen Modal */
  editModalScreen: {
    flex: 1,
    backgroundColor: '#16171b',
    paddingHorizontal: 18,
  },
  editTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 34,
  },
  editCloseBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editHeaderTitle: {
    color: '#ffffff',
    fontSize: 17.5,
    fontWeight: '800',
  },
  editSavePill: {
    height: 42,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editSaveText: {
    color: '#6d7a72',
    fontSize: 14.5,
    fontWeight: '700',
  },
  editAvatarStage: {
    alignItems: 'center',
    marginBottom: 42,
  },
  editAvatarWrap: {
    width: 142,
    height: 142,
    borderRadius: 71,
    position: 'relative',
  },
  editAvatarImg: {
    width: 142,
    height: 142,
    borderRadius: 71,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  editAvatarPencilBadge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  editFieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.14)',
  },
  editFieldLabel: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
    width: 106,
  },
  editFieldInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    paddingVertical: 4,
  },

  /* Photo 12: Playlist Options Sheet */
  plMenuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    marginBottom: 14,
  },
  plMenuThumb: {
    width: 50,
    height: 50,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#111217',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plMenuTitle: { color: '#ffffff', fontSize: 16.5, fontWeight: '800' },
  plMenuSub: { color: '#9fa4b2', fontSize: 13, marginTop: 2 },
  plMenuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 15,
  },
  plMenuRowText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },

  /* StevsMedia Audio Code Modal */
  codeOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  codeCard: {
    width: '100%',
    maxWidth: 330,
    borderRadius: 24,
    backgroundColor: '#16181f',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 22,
    alignItems: 'center',
    gap: 14,
  },
  codeCoverWrap: {
    width: 186,
    height: 186,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0e1015',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeWaveBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: '#0b0c10',
  },
  codeBrandCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeBrandText: {
    fontSize: 13,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  codeBarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 48,
  },
  codeBar: {
    width: 4,
    borderRadius: 2,
  },
  codeTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  codeSub: {
    color: '#9ca1af',
    fontSize: 12.5,
    textAlign: 'center',
  },
  codeShareBtn: {
    height: 44,
    paddingHorizontal: 26,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  codeShareText: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  fullImg: { width: '100%', height: '100%' },
  pressed: { opacity: 0.72 },
});
