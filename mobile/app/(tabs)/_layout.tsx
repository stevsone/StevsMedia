import { Tabs } from 'expo-router';
import { MobileTabBar } from '../../components/MobileTabBar';
import { tMobile } from '../../src/i18n';
import { useMusic } from '../../src/providers/MusicProvider';
import { theme } from '../../src/theme';

export default function TabLayout() {
  const { appLanguage } = useMusic();
  return (
    <Tabs
      tabBar={(props) => <MobileTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: theme.bg } }}
    >
      <Tabs.Screen name="index" options={{ title: tMobile(appLanguage, 'home') }} />
      <Tabs.Screen name="search" options={{ title: tMobile(appLanguage, 'search') }} />
      <Tabs.Screen name="library" options={{ title: tMobile(appLanguage, 'library') }} />
      <Tabs.Screen name="account" options={{ title: tMobile(appLanguage, 'settings'), href: null }} />
    </Tabs>
  );
}
