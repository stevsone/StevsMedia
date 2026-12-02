import { Tabs } from 'expo-router';
import { MobileTabBar } from '../../components/MobileTabBar';
import { theme } from '../../src/theme';

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <MobileTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: theme.bg } }}
    >
      <Tabs.Screen name="index" options={{ title: 'Главная' }} />
      <Tabs.Screen name="search" options={{ title: 'Поиск' }} />
      <Tabs.Screen name="library" options={{ title: 'Медиатека' }} />
      <Tabs.Screen name="account" options={{ title: 'Настройки', href: null }} />
    </Tabs>
  );
}
