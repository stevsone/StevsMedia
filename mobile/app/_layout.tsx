import { DarkTheme, ThemeProvider, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthGateModal } from '../components/AuthGateModal';
import { CreateSheet } from '../components/CreateSheet';
import { NowPlayingModal } from '../components/NowPlayingModal';
import { ProfileDrawer } from '../components/ProfileDrawer';
import { QueueAndConnectModals } from '../components/QueueAndConnectModals';
import { RecapStoriesModal } from '../components/RecapStoriesModal';
import { ShieldLockdownModal } from '../components/ShieldLockdownModal';
import { MusicProvider } from '../src/providers/MusicProvider';
import { theme } from '../src/theme';

const appTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: theme.bg,
    card: theme.bg,
    border: theme.line,
    text: theme.white,
    primary: theme.white,
  },
};

export default function RootLayout() {
  return (
    <MusicProvider>
      <ThemeProvider value={appTheme}>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="release/[key]" />
          <Stack.Screen name="artist/[name]" />
          <Stack.Screen name="playlist/[id]" />
        </Stack>
        <ProfileDrawer />
        <CreateSheet />
        <NowPlayingModal />
        <QueueAndConnectModals />
        <RecapStoriesModal />
        <AuthGateModal />
        <ShieldLockdownModal />
      </ThemeProvider>
    </MusicProvider>
  );
}
