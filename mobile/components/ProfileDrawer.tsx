import { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { BONES_AVATAR, getYearRecapTargetYear, WEEKLY_COVER } from '../src/data/tracks';
import { useMusic } from '../src/providers/MusicProvider';
import { accentTextColor, hexToRgba, theme, trackCountLabel } from '../src/theme';
import { AppIcon } from './Icons';

export function ProfileDrawer() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const drawerWidth = Math.min(340, Math.round(width * 0.84));
  const slideAnim = useRef(new Animated.Value(-360)).current;

  const {
    profileDrawerOpen,
    setProfileDrawerOpen,
    updatesModalOpen,
    setUpdatesModalOpen,
    statsModalOpen,
    setStatsModalOpen,
    recentModalOpen,
    setRecentModalOpen,
    friendsModalOpen,
    setFriendsModalOpen,
    localProfile,
    isAuthenticated,
    accentColor,
    privateSession,
    setPrivateSession,
    updatesUnread,
    markUpdatesRead,
    favorites,
    playlists,
    followedArtists,
    recentTracks,
    totalListeningPlays,
    current,
    play,
    recapStoriesEnabled,
    setRecapModalPeriod,
    showToast,
  } = useMusic();

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: profileDrawerOpen ? 0 : -drawerWidth - 20,
      duration: profileDrawerOpen ? 220 : 180,
      useNativeDriver: true,
    }).start();
  }, [profileDrawerOpen, drawerWidth, slideAnim]);

  const displayName = isAuthenticated ? (localProfile?.username || localProfile?.email?.split('@')[0] || 'StevsMedia') : 'Гость StevsMedia';

  const closeAnd = (fn: () => void) => {
    setProfileDrawerOpen(false);
    setTimeout(fn, 220);
  };

  const shareInvite = async (customText?: string) => {
    const message =
      customText ||
      (current
        ? `Слушаю «${current.title} — ${current.artist}» в StevsMedia: https://stevsone.github.io/StevsMedia/mobile/`
        : 'Слушай музыку в StevsMedia на iPhone, Android и ПК: https://stevsone.github.io/StevsMedia/mobile/');
    try {
      await Share.share({ message });
    } catch {
      showToast('Ссылка готова к отправке');
    }
  };

  return (
    <>
      {/* 1. Spotify-Style Slide-Out Left Profile Drawer (Screenshot 2) */}
      <Modal
        visible={profileDrawerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setProfileDrawerOpen(false)}
      >
        <View style={styles.drawerOverlay}>
          <Pressable style={styles.drawerScrim} onPress={() => setProfileDrawerOpen(false)} />
          <Animated.View
            style={[
              styles.drawerPanel,
              {
                width: drawerWidth,
                paddingTop: Math.max(insets.top + 14, 24),
                paddingBottom: Math.max(insets.bottom + 18, 24),
                transform: [{ translateX: slideAnim }],
              },
            ]}
          >
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.drawerScroll}>
              {/* Top Profile + Add Account Card */}
              <View style={styles.profileCard}>
                <Pressable
                  onPress={() => closeAnd(() => router.push('/settings' as never))}
                  style={({ pressed }) => [styles.profileMainRow, pressed && styles.pressed]}
                >
                  <Image
                    source={localProfile?.avatar ? { uri: localProfile.avatar } : WEEKLY_COVER}
                    style={styles.profileAvatarImg}
                  />
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={styles.profileName}>
                      {displayName}
                    </Text>
                    <Text style={styles.profileSub}>
                      {isAuthenticated ? 'Мой профиль' : 'Войти через Google или Gmail'}
                    </Text>
                  </View>
                  <AppIcon name="chevron-right" size={18} color={theme.dim} />
                </Pressable>

                <View style={styles.profileDivider} />

                <Pressable
                  onPress={() => closeAnd(() => router.push('/settings' as never))}
                  style={({ pressed }) => [styles.addAccountRow, pressed && styles.pressed]}
                >
                  <View style={styles.addAccountCircle}>
                    <AppIcon name="plus" size={18} color={theme.silver} />
                  </View>
                  <Text style={styles.addAccountText}>Добавить аккаунт</Text>
                </Pressable>
              </View>

              {/* Main Spotify-Style Menu Rows */}
              <View style={styles.menuList}>
                {recapStoriesEnabled && (
                  <Pressable
                    onPress={() => closeAnd(() => setRecapModalPeriod('year'))}
                    style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
                  >
                    <View style={styles.menuIconWrap}>
                      <AppIcon name="sparkles" size={21} color={accentColor} />
                    </View>
                    <Text style={styles.menuLabel}>Итоги года {getYearRecapTargetYear()}</Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={() => closeAnd(() => setStatsModalOpen(true))}
                  style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
                >
                  <View style={styles.menuIconWrap}>
                    <AppIcon name="stats" size={22} color={theme.white} />
                  </View>
                  <Text style={styles.menuLabel}>Статистика прослушивания</Text>
                </Pressable>

                <Pressable
                  onPress={() => closeAnd(() => setRecentModalOpen(true))}
                  style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
                >
                  <View style={styles.menuIconWrap}>
                    <AppIcon name="clock" size={22} color={theme.white} />
                  </View>
                  <Text style={styles.menuLabel}>Недавние</Text>
                </Pressable>

                <Pressable
                  onPress={() =>
                    closeAnd(() => {
                      markUpdatesRead();
                      setUpdatesModalOpen(true);
                    })
                  }
                  style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
                >
                  <View style={styles.menuIconWrap}>
                    <AppIcon name="megaphone" size={22} color={theme.white} />
                    {updatesUnread && <View style={[styles.unreadDot, { backgroundColor: accentColor }]} />}
                  </View>
                  <Text style={styles.menuLabel}>Обновления</Text>
                </Pressable>

                <Pressable
                  onPress={() => closeAnd(() => router.push('/settings' as never))}
                  style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
                >
                  <View style={styles.menuIconWrap}>
                    <AppIcon name="settings" size={22} color={theme.white} />
                  </View>
                  <Text style={styles.menuLabel}>Настройки и конфиденциальность</Text>
                </Pressable>
              </View>

              {/* Action Circles Row (Действия + Пригласить друзей) */}
              <View style={styles.circlesRow}>
                <Pressable
                  onPress={() => setPrivateSession(!privateSession)}
                  style={({ pressed }) => [styles.circleAction, pressed && styles.pressed]}
                >
                  <View
                    style={[
                      styles.activityCircle,
                      { borderColor: privateSession ? accentColor : 'rgba(255,255,255,0.22)' },
                    ]}
                  >
                    <Image source={WEEKLY_COVER} style={styles.activityAvatar} />
                    {privateSession && <View style={[styles.activityBadge, { backgroundColor: accentColor }]} />}
                  </View>
                  <Text style={styles.circleTitle}>Действия</Text>
                  <Text style={[styles.circleSub, privateSession && { color: accentColor }]}>
                    {privateSession ? 'Приватно' : 'Включить'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => closeAnd(() => setFriendsModalOpen(true))}
                  style={({ pressed }) => [styles.circleAction, pressed && styles.pressed]}
                >
                  <View style={styles.inviteCircle}>
                    <AppIcon name="plus" size={24} color={theme.white} />
                  </View>
                  <Text style={styles.circleTitle}>Пригласить</Text>
                  <Text style={styles.circleSub}>друзей</Text>
                </Pressable>
              </View>

              {/* Bottom Messages Section (exact Screenshot 2 style) */}
              <View style={styles.messagesSection}>
                <View style={styles.messagesHead}>
                  <Pressable
                    onPress={() => closeAnd(() => setFriendsModalOpen(true))}
                    style={{ flex: 1 }}
                  >
                    <View style={styles.messagesTitleRow}>
                      <Text style={styles.messagesTitle}>Сообщения</Text>
                      <AppIcon name="chevron-right" size={18} color={theme.white} />
                    </View>
                    <Text style={styles.messagesSub}>
                      Делись любимым контентом с близкими прямо из StevsMedia
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void shareInvite()}
                    style={styles.composeBtnTop}
                    hitSlop={8}
                  >
                    <AppIcon name="compose" size={20} color={theme.white} />
                  </Pressable>
                </View>

                <Pressable
                  onPress={() => void shareInvite()}
                  style={({ pressed }) => [styles.newMsgRow, pressed && styles.pressed]}
                >
                  <View style={styles.newMsgCircle}>
                    <AppIcon name="compose" size={20} color={theme.white} />
                  </View>
                  <Text style={styles.newMsgLabel}>Новое сообщение</Text>
                </Pressable>
              </View>
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>

      {/* 2. Listening Stats Modal */}
      <Modal
        visible={statsModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setStatsModalOpen(false)}
      >
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setStatsModalOpen(false)} />
          <View style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom + 18, 24) }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetEyebrow}>STEVSMEDIA · АНАЛИТИКА</Text>
                <Text style={styles.sheetTitle}>Статистика прослушивания</Text>
              </View>
              <Pressable onPress={() => setStatsModalOpen(false)} style={styles.closeBtn}>
                <AppIcon name="close" size={18} color={theme.white} />
              </Pressable>
            </View>

            <View style={styles.statsGrid}>
              <View style={styles.statTile}>
                <Text style={[styles.statNum, { color: accentColor }]}>
                  {totalListeningPlays + recentTracks.length}
                </Text>
                <Text style={styles.statLbl}>Прослушиваний</Text>
              </View>
              <View style={styles.statTile}>
                <Text style={styles.statNum}>{favorites.length}</Text>
                <Text style={styles.statLbl}>Любимых</Text>
              </View>
              <View style={styles.statTile}>
                <Text style={styles.statNum}>{followedArtists.length}</Text>
                <Text style={styles.statLbl}>Подписок</Text>
              </View>
              <View style={styles.statTile}>
                <Text style={styles.statNum}>{playlists.length + 1}</Text>
                <Text style={styles.statLbl}>Плейлистов</Text>
              </View>
            </View>

            <Text style={styles.sheetSubHeading}>Топ исполнитель</Text>
            <Pressable
              onPress={() => {
                setStatsModalOpen(false);
                router.push('/artist/BONES' as never);
              }}
              style={styles.topArtistCard}
            >
              <Image source={BONES_AVATAR} style={styles.topArtistAvatar} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={styles.topArtistName}>BONES</Text>
                  <AppIcon name="verified" size={15} color={theme.verifiedGreen} />
                </View>
                <Text style={styles.topArtistSub}>150 треков · 63 альбома и сингла</Text>
              </View>
              <AppIcon name="chevron-right" size={18} color={theme.muted} />
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* 3. Recent Tracks Modal */}
      <Modal
        visible={recentModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setRecentModalOpen(false)}
      >
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setRecentModalOpen(false)} />
          <View style={[styles.sheetCard, { maxHeight: '78%', paddingBottom: Math.max(insets.bottom + 18, 24) }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetEyebrow}>ИСТОРИЯ</Text>
                <Text style={styles.sheetTitle}>Недавние</Text>
              </View>
              <Pressable onPress={() => setRecentModalOpen(false)} style={styles.closeBtn}>
                <AppIcon name="close" size={18} color={theme.white} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {recentTracks.length ? (
                recentTracks.map((tr) => (
                  <Pressable
                    key={tr.id}
                    onPress={() => {
                      play(tr, recentTracks);
                      setRecentModalOpen(false);
                    }}
                    style={({ pressed }) => [styles.recentRow, pressed && styles.pressed]}
                  >
                    <View style={[styles.recentArt, { backgroundColor: tr.color }]}>
                      {tr.cover ? (
                        <Image source={tr.cover} style={styles.fullImg} />
                      ) : (
                        <AppIcon name="music" size={18} color={theme.silver} />
                      )}
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={styles.recentTitle}>
                        {tr.title}
                      </Text>
                      <Text numberOfLines={1} style={styles.recentArtist}>
                        {tr.artist} · {tr.album}
                      </Text>
                    </View>
                    <Text style={styles.recentDur}>{tr.duration}</Text>
                  </Pressable>
                ))
              ) : (
                <Text style={styles.emptySheetText}>
                  Включи любой трек — и здесь появится твоя история прослушиваний.
                </Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 4. Updates v1.5.1 Changelog Modal */}
      <Modal
        visible={updatesModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setUpdatesModalOpen(false)}
      >
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setUpdatesModalOpen(false)} />
          <View style={[styles.sheetCard, { maxHeight: '82%', paddingBottom: Math.max(insets.bottom + 18, 24) }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View>
                <Text style={[styles.sheetEyebrow, { color: accentColor }]}>ВЕРСИЯ 1.5.1 · ОБНОВЛЕНИЕ</Text>
                <Text style={styles.sheetTitle}>Обновления StevsMedia</Text>
              </View>
              <Pressable onPress={() => setUpdatesModalOpen(false)} style={styles.closeBtn}>
                <AppIcon name="close" size={18} color={theme.white} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.updateCard}>
                <Text style={styles.updateCardTitle}>StevsMedia v1.5.1 — Android APK, оптимизация и артисты</Text>
                <Text style={styles.updateCardBody}>
                  • Автономный Android APK (Release): мгновенный запуск без Metro, устранена пауза через 2 сек и исправлено открытие окон Профиля и Настроек.{'\n'}
                  • Плавность и чистый звук без треска: разделён контекст прогресса плеера и мемоизированы списки треков.{'\n'}
                  • Подтверждённые артисты с галочками, баннерами и соцсетями: BONES, Xavier Wulf, Chris Travis, Brevin Kim и eliozie; в «Открытиях недели» 30 треков.{'\n'}
                  • Умный Play/Pause, кнопка настроек на Главной и Итоги в сторис в Профиле.
                </Text>
              </View>
              <View style={[styles.updateCard, { marginTop: 10, opacity: 0.85 }]}>
                <Text style={styles.updateCardTitle}>v1.5.0 — Защита Shield и единая экосистема</Text>
                <Text style={styles.updateCardBody}>
                  • StevsMedia Shield: аппаратное шифрование сессии в iOS Keychain / Android Keystore и экстренный выход со всех устройств.{'\n'}
                  • StevsMedia Connect: живая синхронизация воспроизведения между iPhone, Android, MacBook, Windows и сайтом.{'\n'}
                  • Обновлённая главная в стиле Spotify и 150 треков BONES.
                </Text>
              </View>
              <View style={[styles.updateCard, { marginTop: 10, opacity: 0.8 }]}>
                <Text style={styles.updateCardTitle}>v1.1.0 — Obsidian Glass и BONES</Text>
                <Text style={styles.updateCardBody}>
                  • Выдвижное меню профиля, статистики, недавних и настроек.{'\n'}
                  • 150 треков и 63 альбома BONES, «Открытия недели» и поиск с историей.
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 5. Friends & Community Share Modal */}
      <Modal
        visible={friendsModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFriendsModalOpen(false)}
      >
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setFriendsModalOpen(false)} />
          <View style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom + 18, 24) }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetEyebrow}>СООБЩЕСТВО И СООБЩЕНИЯ</Text>
                <Text style={styles.sheetTitle}>Пригласить друзей</Text>
              </View>
              <Pressable onPress={() => setFriendsModalOpen(false)} style={styles.closeBtn}>
                <AppIcon name="close" size={18} color={theme.white} />
              </Pressable>
            </View>

            <Text style={styles.friendsCopy}>
              Отправь друзьям ссылку на StevsMedia Mobile (работает на iPhone через Safari и на Android как APK) или поделись текущим треком.
            </Text>

            <View style={styles.friendsActions}>
              <Pressable
                onPress={() => void shareInvite()}
                style={[styles.primaryPillBtn, { backgroundColor: accentColor }]}
              >
                <AppIcon name="share" size={18} color={accentTextColor(accentColor)} />
                <Text style={[styles.primaryPillText, { color: accentTextColor(accentColor) }]}>
                  Поделиться ссылкой StevsMedia
                </Text>
              </Pressable>

              {current && (
                <Pressable
                  onPress={() =>
                    void shareInvite(
                      `Слушаю сейчас: ${current.title} — ${current.artist} в StevsMedia!\nhttps://stevsone.github.io/StevsMedia/mobile/`
                    )
                  }
                  style={styles.secondaryPillBtn}
                >
                  <AppIcon name="music" size={17} color={theme.white} />
                  <Text numberOfLines={1} style={styles.secondaryPillText}>
                    Отправить «{current.title}»
                  </Text>
                </Pressable>
              )}
            </View>

            <Text style={styles.friendsMeta}>
              В твоей коллекции: {trackCountLabel(favorites.length)} в любимых · {followedArtists.length} подписок
            </Text>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
  },
  drawerScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.68)',
  },
  drawerPanel: {
    height: '100%',
    backgroundColor: '#121318',
    borderRightWidth: 1,
    borderRightColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 16,
    zIndex: 2,
  },
  drawerScroll: {
    paddingBottom: 24,
  },
  profileCard: {
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
    overflow: 'hidden',
    marginBottom: 18,
  },
  profileMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  profileAvatarImg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  profileName: {
    color: theme.white,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  profileSub: {
    color: theme.muted,
    fontSize: 12.5,
    marginTop: 2,
  },
  profileDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
  },
  addAccountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  addAccountCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addAccountText: {
    color: theme.platinum,
    fontSize: 14.5,
    fontWeight: '600',
  },
  menuList: {
    gap: 2,
    marginBottom: 24,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: 12,
  },
  menuIconWrap: {
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute',
    top: -1,
    right: 0,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#121318',
  },
  menuLabel: {
    flex: 1,
    flexShrink: 1,
    color: theme.white,
    fontSize: 15.5,
    fontWeight: '600',
  },
  circlesRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
    paddingHorizontal: 6,
    marginBottom: 26,
  },
  circleAction: {
    alignItems: 'center',
    width: 82,
  },
  activityCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    padding: 3,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activityAvatar: {
    width: '100%',
    height: '100%',
    borderRadius: 28,
  },
  activityBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#121318',
  },
  inviteCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleTitle: {
    color: theme.white,
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 8,
    textAlign: 'center',
  },
  circleSub: {
    color: theme.muted,
    fontSize: 11.5,
    marginTop: 2,
    textAlign: 'center',
  },
  messagesSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.09)',
    paddingTop: 20,
    paddingHorizontal: 4,
  },
  messagesHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 16,
  },
  messagesTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  messagesTitle: {
    color: theme.white,
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  messagesSub: {
    color: theme.muted,
    fontSize: 12.5,
    lineHeight: 17,
    marginTop: 4,
  },
  composeBtnTop: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newMsgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  newMsgCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newMsgLabel: {
    color: theme.white,
    fontSize: 14.5,
    fontWeight: '600',
  },

  /* Bottom Sheet Modals */
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.68)',
  },
  sheetCard: {
    backgroundColor: '#13151b',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sheetEyebrow: {
    color: theme.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  sheetTitle: {
    color: theme.white,
    fontSize: 21,
    fontWeight: '800',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 18,
  },
  statTile: {
    width: '48%',
    padding: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  statNum: {
    color: theme.white,
    fontSize: 24,
    fontWeight: '900',
  },
  statLbl: {
    color: theme.muted,
    fontSize: 12,
    marginTop: 4,
  },
  sheetSubHeading: {
    color: theme.muted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  topArtistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  topArtistAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  topArtistName: {
    color: theme.white,
    fontSize: 16,
    fontWeight: '800',
  },
  topArtistSub: {
    color: theme.muted,
    fontSize: 12,
    marginTop: 2,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  recentArt: {
    width: 46,
    height: 46,
    borderRadius: 8,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullImg: {
    width: '100%',
    height: '100%',
  },
  recentTitle: {
    color: theme.white,
    fontSize: 14.5,
    fontWeight: '700',
  },
  recentArtist: {
    color: theme.muted,
    fontSize: 12,
    marginTop: 2,
  },
  recentDur: {
    color: theme.dim,
    fontSize: 12,
  },
  emptySheetText: {
    color: theme.muted,
    fontSize: 13.5,
    textAlign: 'center',
    paddingVertical: 28,
  },
  updateCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  updateCardTitle: {
    color: theme.white,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 10,
  },
  updateCardBody: {
    color: theme.silver,
    fontSize: 13.5,
    lineHeight: 21,
  },
  friendsCopy: {
    color: theme.silver,
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 16,
  },
  friendsActions: {
    gap: 10,
    marginBottom: 14,
  },
  primaryPillBtn: {
    height: 48,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
  },
  primaryPillText: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  secondaryPillBtn: {
    height: 46,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
    backgroundColor: hexToRgba('#ffffff', 0.08),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  secondaryPillText: {
    color: theme.white,
    fontSize: 13.5,
    fontWeight: '700',
  },
  friendsMeta: {
    color: theme.dim,
    fontSize: 12,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
