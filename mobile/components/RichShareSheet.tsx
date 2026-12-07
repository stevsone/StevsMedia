import { useEffect, useState } from 'react';
import {
  Image,
  Linking,
  Modal,
  Platform,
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
import { WEEKLY_COVER } from '../src/data/tracks';
import { useMusic } from '../src/providers/MusicProvider';
import { accentTextColor, theme } from '../src/theme';
import { AppIcon, SmLogoMark } from './Icons';

export function RichShareSheet() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(296, Math.max(248, width - 56));

  const {
    shareSheetTarget,
    setShareSheetTarget,
    localProfile,
    accentColor,
    updatePlaylistMeta,
    showToast,
  } = useMusic();

  const [collab, setCollab] = useState(false);

  useEffect(() => {
    setCollab(Boolean(shareSheetTarget?.collaborative));
  }, [shareSheetTarget]);

  if (!shareSheetTarget) return null;

  const shareUrl = shareSheetTarget.url || 'https://stevsone.github.io/StevsMedia/mobile/';
  const shareText = collab
    ? `Присоединяйся как соавтор плейлиста «${shareSheetTarget.title}» в StevsMedia: ${shareUrl}`
    : `Слушай «${shareSheetTarget.title}» в StevsMedia: ${shareUrl}`;

  const close = () => setShareSheetTarget(null);

  const copyLink = async () => {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Ссылка скопирована');
        return;
      }
      await Share.share({ message: shareText, url: shareUrl });
    } catch {
      showToast('Ссылка готова к отправке');
    }
  };

  const nativeShare = async (customText?: string) => {
    try {
      await Share.share({ message: customText || shareText, url: shareUrl });
    } catch {
      showToast('Не удалось открыть меню отправки');
    }
  };

  const shareToTelegram = () => {
    const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(
      `Слушай «${shareSheetTarget.title}» в StevsMedia`
    )}`;
    void Linking.openURL(tgUrl).catch(() => void nativeShare());
  };

  const toggleCollab = () => {
    const next = !collab;
    setCollab(next);
    if (shareSheetTarget.playlistId) {
      updatePlaylistMeta(shareSheetTarget.playlistId, { collaborative: next });
    } else {
      showToast(next ? 'Режим соавтора включён' : 'Режим соавтора выключен');
    }
  };

  const tracks = shareSheetTarget.tracks || [];

  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom + 14, 20) }]}>
          <View style={styles.handle} />
          <ScrollView showsVerticalScrollIndicator={false} bounces={false}>

          {/* Photo 13: Swipeable Rich Preview Cards */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.cardsRail}
            decelerationRate="fast"
          >
            {/* Card 1: Full Tracklist Preview Card */}
            <View style={[styles.previewCardOuter, { width: cardWidth }]}>
              <LinearGradient
                colors={['#43464f', '#26282e', '#131418']}
                start={{ x: 0.15, y: 0 }}
                end={{ x: 0.85, y: 1 }}
                style={styles.previewCard}
              >
                <View style={styles.cardTopRow}>
                  <View style={styles.cardCover}>
                    {shareSheetTarget.cover ? (
                      <Image source={shareSheetTarget.cover} style={styles.fullImg} />
                    ) : (
                      <SmLogoMark height={26} />
                    )}
                  </View>
                  <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
                    <Text numberOfLines={2} style={styles.cardTitle}>
                      {shareSheetTarget.title}
                    </Text>
                    <View style={styles.authorRow}>
                      <Image
                        source={localProfile?.avatar ? { uri: localProfile.avatar } : WEEKLY_COVER}
                        style={styles.authorDot}
                      />
                      <Text numberOfLines={1} style={styles.authorText}>
                        {shareSheetTarget.kind === 'playlist'
                          ? `Автор: ${shareSheetTarget.author || 'StevsMedia'}`
                          : shareSheetTarget.author || shareSheetTarget.subtitle || 'StevsMedia'}
                      </Text>
                    </View>
                  </View>
                </View>

                {tracks.length > 0 && (
                  <View style={styles.cardTrackList}>
                    {tracks.slice(0, 4).map((tr) => (
                      <View key={tr.id} style={styles.cardTrackRow}>
                        <View style={styles.miniTrackCover}>
                          {tr.cover ? (
                            <Image source={tr.cover} style={styles.fullImg} />
                          ) : (
                            <AppIcon name="music" size={14} color="#9ca1ae" />
                          )}
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text numberOfLines={1} style={styles.miniTrackTitle}>
                            {tr.title}
                          </Text>
                          <Text numberOfLines={1} style={styles.miniTrackArtist}>
                            {tr.artist}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                <View style={styles.cardBrandFooter}>
                  <SmLogoMark height={13} />
                  <Text style={styles.cardBrandLabel}>StevsMedia</Text>
                </View>
              </LinearGradient>
            </View>

            {/* Card 2: Compact Poster Style Card */}
            <View style={[styles.previewCardOuter, { width: Math.round(cardWidth * 0.78) }]}>
              <LinearGradient
                colors={[accentColor, '#1f1624', '#101218']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.previewCard, styles.compactPosterCard]}
              >
                <View style={styles.posterCover}>
                  {shareSheetTarget.cover ? (
                    <Image source={shareSheetTarget.cover} style={styles.fullImg} />
                  ) : (
                    <SmLogoMark height={36} />
                  )}
                </View>
                <Text numberOfLines={2} style={styles.posterTitle}>
                  {shareSheetTarget.title}
                </Text>
                <Text numberOfLines={1} style={styles.posterSub}>
                  {shareSheetTarget.author || 'StevsMedia'}
                </Text>
                <View style={styles.cardBrandFooter}>
                  <SmLogoMark height={13} />
                  <Text style={styles.cardBrandLabel}>StevsMedia</Text>
                </View>
              </LinearGradient>
            </View>
          </ScrollView>

          {/* Toggle: «Пригласить как соавтора» (Photo 13) */}
          {shareSheetTarget.kind === 'playlist' && (
            <Pressable onPress={toggleCollab} style={styles.collabRow}>
              <View
                style={[
                  styles.collabRadio,
                  collab && { borderColor: accentColor, backgroundColor: accentColor },
                ]}
              >
                {collab && <AppIcon name="check" size={14} color={accentTextColor(accentColor)} />}
              </View>
              <Text style={styles.collabText}>Пригласить как соавтора</Text>
            </Pressable>
          )}

          <View style={styles.divider} />

          {/* Section: «Поделиться в StevsMedia» */}
          <Text style={styles.sectionTitle}>Поделиться в StevsMedia</Text>
          <View style={styles.internalRow}>
            <Pressable
              onPress={() => void nativeShare()}
              style={({ pressed }) => [styles.circleAction, pressed && styles.pressed]}
            >
              <View style={styles.circleGray}>
                <AppIcon name="plus" size={26} color="#ffffff" />
              </View>
              <Text numberOfLines={2} style={styles.circleLabel}>
                Пригласить друзей
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                toggleCollab();
                void nativeShare();
              }}
              style={({ pressed }) => [styles.circleAction, pressed && styles.pressed]}
            >
              <View style={styles.circleGray}>
                <AppIcon name="users" size={24} color="#ffffff" />
              </View>
              <Text numberOfLines={2} style={styles.circleLabel}>
                Создать группу
              </Text>
            </Pressable>
          </View>

          <View style={styles.divider} />

          {/* Photo 13: Bottom External Share Targets Rail */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.appsRail}
          >
            <Pressable
              onPress={() => void copyLink()}
              style={({ pressed }) => [styles.appTarget, pressed && styles.pressed]}
            >
              <View style={[styles.appCircle, { backgroundColor: '#2d3038' }]}>
                <AppIcon name="copy" size={22} color="#ffffff" />
              </View>
              <Text numberOfLines={1} style={styles.appLabel}>
                Скопировать
              </Text>
            </Pressable>

            <Pressable
              onPress={shareToTelegram}
              style={({ pressed }) => [styles.appTarget, pressed && styles.pressed]}
            >
              <View style={[styles.appCircle, { backgroundColor: '#229ED9' }]}>
                <AppIcon name="send" size={22} color="#ffffff" />
              </View>
              <Text numberOfLines={1} style={styles.appLabel}>
                Telegram
              </Text>
            </Pressable>

            <Pressable
              onPress={() => void nativeShare()}
              style={({ pressed }) => [styles.appTarget, pressed && styles.pressed]}
            >
              <LinearGradient
                colors={['#f58529', '#dd2a7b', '#8134af']}
                start={{ x: 0, y: 1 }}
                end={{ x: 1, y: 0 }}
                style={styles.appCircle}
              >
                <AppIcon name="camera" size={22} color="#ffffff" />
              </LinearGradient>
              <Text numberOfLines={1} style={styles.appLabel}>
                Истории
              </Text>
            </Pressable>

            <Pressable
              onPress={() => void nativeShare()}
              style={({ pressed }) => [styles.appTarget, pressed && styles.pressed]}
            >
              <View style={[styles.appCircle, { backgroundColor: '#22c55e' }]}>
                <AppIcon name="mail" size={22} color="#ffffff" />
              </View>
              <Text numberOfLines={1} style={styles.appLabel}>
                Сообщения
              </Text>
            </Pressable>

            <Pressable
              onPress={() => void nativeShare()}
              style={({ pressed }) => [styles.appTarget, pressed && styles.pressed]}
            >
              <View style={[styles.appCircle, { backgroundColor: '#050608', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' }]}>
                <AppIcon name="music" size={22} color="#ffffff" />
              </View>
              <Text numberOfLines={1} style={styles.appLabel}>
                TikTok
              </Text>
            </Pressable>

            <Pressable
              onPress={() => void nativeShare()}
              style={({ pressed }) => [styles.appTarget, pressed && styles.pressed]}
            >
              <View style={[styles.appCircle, { backgroundColor: '#2d3038' }]}>
                <AppIcon name="share" size={22} color="#ffffff" />
              </View>
              <Text numberOfLines={1} style={styles.appLabel}>
                Ещё
              </Text>
            </Pressable>
          </ScrollView>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.74)',
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '90%',
    alignSelf: 'center',
    backgroundColor: '#16171b',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignSelf: 'center',
    marginBottom: 12,
  },
  cardsRail: {
    paddingHorizontal: 18,
    gap: 12,
    paddingBottom: 12,
  },
  previewCardOuter: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  previewCard: {
    padding: 13,
    gap: 10,
    minHeight: 220,
    justifyContent: 'space-between',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  cardCover: {
    width: 62,
    height: 62,
    borderRadius: 9,
    overflow: 'hidden',
    backgroundColor: '#101218',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    color: '#ffffff',
    fontSize: 17.5,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  authorDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  authorText: {
    flex: 1,
    color: '#d2d5df',
    fontSize: 12.5,
    fontWeight: '600',
  },
  cardTrackList: {
    gap: 8,
  },
  cardTrackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  miniTrackCover: {
    width: 32,
    height: 32,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#1e2028',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniTrackTitle: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  miniTrackArtist: {
    color: '#a3a7b4',
    fontSize: 11.5,
  },
  cardBrandFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
    marginTop: 4,
  },
  cardBrandLabel: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '800',
  },
  compactPosterCard: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  posterCover: {
    width: 132,
    height: 132,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#101218',
    alignItems: 'center',
    justifyContent: 'center',
  },
  posterTitle: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '900',
    textAlign: 'center',
  },
  posterSub: {
    color: 'rgba(255,255,255,0.74)',
    fontSize: 12.5,
  },
  collabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 11,
    paddingVertical: 10,
  },
  collabRadio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#9ca1ae',
    alignItems: 'center',
    justifyContent: 'center',
  },
  collabText: {
    color: '#ffffff',
    fontSize: 15.5,
    fontWeight: '800',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical: 12,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 16.5,
    fontWeight: '800',
    paddingHorizontal: 18,
    marginBottom: 14,
  },
  internalRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
    paddingHorizontal: 18,
    paddingBottom: 6,
  },
  circleAction: {
    width: 78,
    alignItems: 'center',
    gap: 8,
  },
  circleGray: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2a2c34',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleLabel: {
    color: '#d4d8e2',
    fontSize: 12.5,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 16,
  },
  appsRail: {
    paddingHorizontal: 16,
    gap: 10,
    paddingTop: 2,
    paddingBottom: 4,
  },
  appTarget: {
    width: 76,
    alignItems: 'center',
    gap: 6,
  },
  appCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appLabel: {
    color: '#d4d8e2',
    fontSize: 11.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  fullImg: { width: '100%', height: '100%' },
  pressed: { opacity: 0.72 },
});
