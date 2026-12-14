import { useEffect, useRef, useState } from 'react';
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
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { BONES_AVATAR, WEEKLY_COVER } from '../src/data/tracks';
import { useMusic } from '../src/providers/MusicProvider';
import { accentTextColor, hexToRgba, theme, trackCountLabel } from '../src/theme';
import { AppIcon } from './Icons';
import { StevsSwitch } from './StevsSwitch';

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
    togglePrivateSession6h,
    listeningActivity,
    updateListeningActivity,
    listeningActivityModalOpen,
    setListeningActivityModalOpen,
    setAddAccountModalOpen,
    updatesUnread,
    markUpdatesRead,
    favorites,
    playlists,
    followedArtists,
    recentTracks,
    totalListeningPlays,
    current,
    play,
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
  const [activityStep, setActivityStep] = useState<'prompt' | 'visibility' | 'private-info'>('visibility');
  const [dontShowPrivateAgain, setDontShowPrivateAgain] = useState(false);

  const openListeningActivityFlow = () => {
    if (!listeningActivity.enabled && !listeningActivity.promptSeen) {
      setActivityStep('prompt');
    } else {
      setActivityStep('visibility');
    }
    setListeningActivityModalOpen(true);
  };

  const handleTogglePrivate = (nextVal: boolean) => {
    togglePrivateSession6h(nextVal);
    if (nextVal && !listeningActivity.hidePrivateInfo) {
      setDontShowPrivateAgain(false);
      setActivityStep('private-info');
    }
  };

  const cycleAudience = () => {
    const order: ('nobody' | 'followers' | 'everyone')[] = ['nobody', 'followers', 'everyone'];
    const idx = order.indexOf(listeningActivity.audience);
    const next = order[(idx + 1) % order.length];
    updateListeningActivity({ audience: next });
    const labels = { nobody: 'Никто', followers: 'Подписчики', everyone: 'Все' };
    showToast(`Историю видят: ${labels[next]}`);
  };

  const audienceLabel =
    listeningActivity.audience === 'everyone'
      ? 'Все'
      : listeningActivity.audience === 'followers'
        ? 'Подписчики'
        : 'Никто';

  const previewTrack = current || recentTracks[0] || null;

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
                  onPress={() => closeAnd(() => router.push('/profile' as never))}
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
                      {isAuthenticated ? 'Мой профиль' : 'Войти через Google или почту'}
                    </Text>
                  </View>
                  <AppIcon name="chevron-right" size={18} color={theme.dim} />
                </Pressable>

                <View style={styles.profileDivider} />

                <Pressable
                  onPress={() => closeAnd(() => setAddAccountModalOpen(true))}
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
                <Pressable
                  onPress={() => closeAnd(() => router.push('/stats' as never))}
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

              {/* Action Circles Row (Действия -> Listening Activity Sheet + Пригласить друзей) */}
              <View style={styles.circlesRow}>
                <Pressable
                  onPress={() => closeAnd(openListeningActivityFlow)}
                  style={({ pressed }) => [styles.circleAction, pressed && styles.pressed]}
                >
                  <View
                    style={[
                      styles.activityCircle,
                      {
                        borderColor: privateSession
                          ? '#f59e0b'
                          : listeningActivity.enabled
                            ? accentColor
                            : 'rgba(255,255,255,0.22)',
                      },
                    ]}
                  >
                    <Image
                      source={localProfile?.avatar ? { uri: localProfile.avatar } : WEEKLY_COVER}
                      style={styles.activityAvatar}
                    />
                    {(privateSession || listeningActivity.enabled) && (
                      <View
                        style={[
                          styles.activityBadge,
                          { backgroundColor: privateSession ? '#f59e0b' : accentColor },
                        ]}
                      />
                    )}
                  </View>
                  <Text style={styles.circleTitle}>Действия</Text>
                  <Text
                    style={[
                      styles.circleSub,
                      (privateSession || listeningActivity.enabled) && {
                        color: privateSession ? '#fbbf24' : accentColor,
                      },
                    ]}
                  >
                    {privateSession ? 'Приватно' : listeningActivity.enabled ? 'Вкл.' : 'Включить'}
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
                <Text style={[styles.sheetEyebrow, { color: accentColor }]}>ВЕРСИЯ 1.7.1 · ОБНОВЛЕНИЕ</Text>
                <Text style={styles.sheetTitle}>Обновления StevsMedia</Text>
              </View>
              <Pressable onPress={() => setUpdatesModalOpen(false)} style={styles.closeBtn}>
                <AppIcon name="close" size={18} color={theme.white} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.updateCard}>
                <Text style={styles.updateCardTitle}>StevsMedia v1.7.1 — Новое лого SM и плейлисты как в Spotify</Text>
                <Text style={styles.updateCardBody}>
                  • Новый фирменный логотип SM с автоматическим переключением под тёмную и светлую тему на macOS, Windows, Android, iPhone и iPad.{'\n'}
                  • Чистая шапка плейлистов с естественным описанием, длительностью и панелью действий в стиле Spotify (превью, сохранить, скачать офлайн, перемешать, создать копию).{'\n'}
                  • Очищены лишние пункты в настройках и меню профиля — всё лишнее убрано.
                </Text>
              </View>
              <View style={[styles.updateCard, { marginTop: 10, opacity: 0.94 }]}>
                <Text style={styles.updateCardTitle}>StevsMedia v1.7.0 — Gmail-коды, 5 станций и офлайн</Text>
                <Text style={styles.updateCardBody}>
                  • Вход и регистрация по 6-значному коду на Gmail через Resend — без пароля и без сообщений в Telegram-бот.{'\n'}
                  • В «Только для тебя» строго 3 главных плейлиста («Открытия недели», «Радар новинок», «Плейлист Telegram») и 5 станций («Для стрима», «Для бега», «Для вайба», «Для тренировок», «Для отдыха») по 50 треков.{'\n'}
                  • Полный офлайн-режим для Android APK, iPhone/iPad PWA и Apple Watch с мгновенным кешированием и индикатором сети.{'\n'}
                  • Адаптивная планшетная вёрстка (iPad / Android Tablet) и обновлённые ссылки на Instagram и Threads.
                </Text>
              </View>
              <View style={[styles.updateCard, { marginTop: 10, opacity: 0.92 }]}>
                <Text style={styles.updateCardTitle}>StevsMedia v1.6.0 — Экосистема, плейлисты и 57 языков</Text>
                <Text style={styles.updateCardBody}>
                  • Единое подключение Экосистемы StevsMedia между телефоном, macOS, Windows, сайтом и Telegram Mini App.{'\n'}
                  • Полное управление плейлистами (синхронизация с ботом, переименование, редактирование, удаление) и кнопка «Скачать» для офлайн во всех плейлистах.{'\n'}
                  • Панель выбора из 57 языков в стиле Spotify, переключатель Explicit Content и «Музыка нон-стоп».{'\n'}
                  • Пустые «Любимые треки» больше не отображаются до добавления первого трека.
                </Text>
              </View>
              <View style={[styles.updateCard, { marginTop: 10, opacity: 0.9 }]}>
                <Text style={styles.updateCardTitle}>StevsMedia v1.5.2 — Редизайн iPhone/Android и Умные часы</Text>
                <Text style={styles.updateCardBody}>
                  • Новый экран Настроек в стиле Obsidian Glass с фирменными глянцевыми переключателями и цветными орбами акцента.{'\n'}
                  • Рекомендуемые радиостанции, лента «Последние релизы», визуальный Поиск с тегами, Профиль с приватностью, Статистика недели, богатые карточки «Поделиться» и чистый экран Входа.{'\n'}
                  • Новый модуль StevsMedia Watch для Apple Watch (watchOS) и Android Wear OS с синхронизацией Connect!
                </Text>
              </View>
              <View style={[styles.updateCard, { marginTop: 10, opacity: 0.88 }]}>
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

      {/* 6. Photos 8, 9, 10, 11: Listening Activity & Private Mode Bottom Sheets */}
      <Modal
        visible={listeningActivityModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setListeningActivityModalOpen(false)}
      >
        <View style={styles.sheetBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setListeningActivityModalOpen(false)}
          />
          <View style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom + 20, 28) }]}>
            <View style={styles.sheetHandle} />

            {activityStep === 'prompt' ? (
              /* Photo 8: «Включить историю прослушивания?» */
              <View style={styles.activityPromptWrap}>
                <LinearGradient
                  colors={['#34d399', '#a855f7', accentColor]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.activityHeroBadge}
                >
                  <AppIcon name="sparkles" size={32} color="#ffffff" />
                </LinearGradient>

                <Text style={styles.activityBigTitle}>Включить историю прослушивания?</Text>

                <View style={styles.activityInfoList}>
                  <View style={styles.activityInfoRow}>
                    <AppIcon name="users" size={24} color="#ffffff" />
                    <Text style={styles.activityInfoText}>
                      Пользователи StevsMedia смогут смотреть, какую музыку ты слушаешь, сравнивать
                      предпочтения со своими и делиться треками.
                    </Text>
                  </View>
                  <View style={styles.activityInfoRow}>
                    <AppIcon name="eye-off" size={24} color="#ffffff" />
                    <Text style={styles.activityInfoText}>
                      Если хочешь временно скрыть, что у тебя играет, просто включи приватный режим.
                    </Text>
                  </View>
                  <View style={styles.activityInfoRow}>
                    <AppIcon name="settings" size={24} color="#ffffff" />
                    <Text style={styles.activityInfoText}>
                      Выбери, кому видна твоя история прослушивания, в любой момент.
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => {
                    updateListeningActivity({ enabled: true, promptSeen: true });
                    setActivityStep('visibility');
                    showToast('История прослушивания включена');
                  }}
                  style={({ pressed }) => [
                    styles.activityCtaBtn,
                    { backgroundColor: accentColor },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.activityCtaText, { color: accentTextColor(accentColor) }]}>
                    Включить
                  </Text>
                </Pressable>
              </View>
            ) : activityStep === 'private-info' ? (
              /* Photo 10: «Как работает приватный режим» */
              <View style={styles.activityPromptWrap}>
                <Text style={styles.activitySheetTitle}>Как работает приватный режим</Text>

                <View style={styles.activityInfoList}>
                  <View style={styles.activityInfoRow}>
                    <AppIcon name="devices" size={24} color="#ffffff" />
                    <Text style={styles.activityInfoText}>
                      История прослушивания будет скрыта на любом устройстве, на котором выполнен
                      вход, и в подключённых приложениях.
                    </Text>
                  </View>
                  <View style={styles.activityInfoRow}>
                    <AppIcon name="clock" size={24} color="#ffffff" />
                    <Text style={styles.activityInfoText}>
                      Прослушанное не появится в разделе «Недавние» и в твоём профиле.
                    </Text>
                  </View>
                  <View style={styles.activityInfoRow}>
                    <AppIcon name="sparkles" size={24} color="#ffffff" />
                    <Text style={styles.activityInfoText}>
                      Прослушанный контент не повлияет на рекомендации, статистику прослушивания и
                      итоги года.
                    </Text>
                  </View>
                  <View style={styles.activityInfoRow}>
                    <AppIcon name="timer" size={24} color="#ffffff" />
                    <Text style={styles.activityInfoText}>
                      Приватный режим выключается автоматически через 6 часов. Сразу после этого ты
                      можешь включить его снова.
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => setDontShowPrivateAgain((v) => !v)}
                  style={styles.dontShowRow}
                >
                  <View
                    style={[
                      styles.radioCircle,
                      dontShowPrivateAgain && {
                        borderColor: accentColor,
                        backgroundColor: accentColor,
                      },
                    ]}
                  >
                    {dontShowPrivateAgain && (
                      <AppIcon name="check" size={14} color={accentTextColor(accentColor)} />
                    )}
                  </View>
                  <Text style={styles.dontShowText}>Больше не показывать</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    if (dontShowPrivateAgain) {
                      updateListeningActivity({ hidePrivateInfo: true });
                    }
                    setActivityStep('visibility');
                  }}
                  style={({ pressed }) => [
                    styles.activityCtaBtn,
                    { backgroundColor: accentColor, minWidth: 112 },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.activityCtaText, { color: accentTextColor(accentColor) }]}>
                    OK
                  </Text>
                </Pressable>
              </View>
            ) : (
              /* Photos 9 & 11: «Видимость истории прослушивания» */
              <View>
                <Text style={styles.activitySheetTitle}>Видимость истории прослушивания</Text>
                <View style={styles.activityDivider} />

                {/* Live track status preview (dimmed when Private Mode is ON — Photo 11) */}
                {previewTrack && (
                  <View style={[styles.liveTrackCard, privateSession && { opacity: 0.36 }]}>
                    <View style={styles.liveTrackThumb}>
                      {previewTrack.cover ? (
                        <Image source={previewTrack.cover} style={styles.fullImg} />
                      ) : (
                        <AppIcon name="music" size={18} color={theme.silver} />
                      )}
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={styles.liveTrackNote}>
                        {privateSession ? 'Скрыто приватным режимом' : 'Сейчас в твоём вайбе'}
                      </Text>
                      <Text numberOfLines={1} style={styles.liveTrackTitle}>
                        {previewTrack.title}
                      </Text>
                      <Text numberOfLines={1} style={styles.liveTrackArtist}>
                        1 мин. · {previewTrack.artist}
                      </Text>
                    </View>
                  </View>
                )}

                <View style={styles.activitySwitchRow}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={styles.activityRowTitle}>Приватный режим</Text>
                    <Text style={styles.activityRowSub}>
                      Временно скрывает историю прослушивания на всех устройствах и автоматически
                      выключается через 6 часов.
                    </Text>
                    <Pressable
                      onPress={() => setActivityStep('private-info')}
                      style={styles.moreInfoLink}
                    >
                      <AppIcon name="info" size={15} color="#ffffff" />
                      <Text style={styles.moreInfoLinkText}>Подробнее...</Text>
                    </Pressable>
                  </View>
                  <StevsSwitch
                    value={privateSession}
                    onValueChange={handleTogglePrivate}
                    activeColor={accentColor}
                    accessibilityLabel="Приватный режим"
                  />
                </View>

                <View style={[styles.activitySwitchRow, privateSession && { opacity: 0.42 }]}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={styles.activityRowTitle}>История прослушивания</Text>
                    <Text style={styles.activityRowSub}>
                      Разрешить пользователям StevsMedia смотреть, какую музыку ты слушаешь, и
                      сравнивать вкусы.
                    </Text>
                  </View>
                  <StevsSwitch
                    value={!privateSession && listeningActivity.enabled}
                    disabled={privateSession}
                    onValueChange={(v) => {
                      updateListeningActivity({ enabled: v, promptSeen: true });
                      showToast(v ? 'История прослушивания включена' : 'История прослушивания скрыта');
                    }}
                    activeColor={accentColor}
                    accessibilityLabel="История прослушивания"
                  />
                </View>

                <Pressable
                  disabled={privateSession}
                  onPress={cycleAudience}
                  style={({ pressed }) => [
                    styles.audienceRow,
                    privateSession && { opacity: 0.42 },
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.activityRowTitle}>Кто видит твою историю прослушивания</Text>
                    <Text style={styles.audienceValue}>{audienceLabel}</Text>
                  </View>
                  <AppIcon name="chevron-right" size={20} color="#9ca1ae" />
                </Pressable>
              </View>
            )}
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
    marginBottom: 12,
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
    gap: 0,
    marginBottom: 16,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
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
    marginBottom: 18,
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
  activityPromptWrap: {
    alignItems: 'center',
    paddingTop: 6,
  },
  activityHeroBadge: {
    width: 74,
    height: 74,
    borderRadius: 37,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  activityBigTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 28,
    marginBottom: 20,
  },
  activitySheetTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 14,
  },
  activityDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginBottom: 14,
  },
  activityInfoList: {
    width: '100%',
    gap: 18,
    marginBottom: 24,
  },
  activityInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 15,
  },
  activityInfoText: {
    flex: 1,
    color: '#c8ccd8',
    fontSize: 14,
    lineHeight: 20,
  },
  activityCtaBtn: {
    height: 48,
    minWidth: 168,
    paddingHorizontal: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityCtaText: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  dontShowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 22,
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#9ca1ae',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dontShowText: {
    color: '#e5e7ef',
    fontSize: 14.5,
    fontWeight: '600',
  },
  liveTrackCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  liveTrackThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#23252e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveTrackNote: {
    color: '#9ca1ae',
    fontSize: 12,
  },
  liveTrackTitle: {
    color: '#ffffff',
    fontSize: 15.5,
    fontWeight: '800',
    marginTop: 1,
  },
  liveTrackArtist: {
    color: '#9ca1ae',
    fontSize: 12.5,
    marginTop: 1,
  },
  activitySwitchRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 14,
    paddingVertical: 14,
  },
  activityRowTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  activityRowSub: {
    color: '#9ca1ae',
    fontSize: 13,
    lineHeight: 18.5,
  },
  moreInfoLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  moreInfoLinkText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  audienceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  audienceValue: {
    color: '#9ca1ae',
    fontSize: 13.5,
    marginTop: 3,
  },
  pressed: {
    opacity: 0.72,
  },
});
