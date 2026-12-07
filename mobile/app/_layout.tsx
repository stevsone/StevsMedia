import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DarkTheme, ThemeProvider, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { AddAccountModal } from '../components/AddAccountModal';
import { AuthGateModal } from '../components/AuthGateModal';
import { CreateSheet } from '../components/CreateSheet';
import { NowPlayingModal } from '../components/NowPlayingModal';
import { ProfileDrawer } from '../components/ProfileDrawer';
import { QueueAndConnectModals } from '../components/QueueAndConnectModals';
import { RecapStoriesModal } from '../components/RecapStoriesModal';
import { RichShareSheet } from '../components/RichShareSheet';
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

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Непредвиденная ошибка запуска' };
  }

  componentDidCatch() {
    SplashScreen.hideAsync().catch(() => {});
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={errStyles.wrap}>
          <Text style={errStyles.title}>StevsMedia</Text>
          <Text style={errStyles.sub}>Произошла ошибка загрузки. Нажми, чтобы перезапустить экран.</Text>
          {Boolean(this.state.message) && <Text style={errStyles.code}>{this.state.message}</Text>}
          <Pressable
            onPress={() => this.setState({ hasError: false, message: '' })}
            style={errStyles.btn}
          >
            <Text style={errStyles.btnText}>Перезагрузить</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <AppErrorBoundary>
      <MusicProvider>
        <ThemeProvider value={appTheme}>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="release/[key]" />
            <Stack.Screen name="artist/[name]" />
            <Stack.Screen name="discography/[name]" />
            <Stack.Screen name="playlist/[id]" />
            <Stack.Screen name="profile" />
            <Stack.Screen name="stats" />
            <Stack.Screen name="watch" />
            <Stack.Screen name="settings" />
          </Stack>
          <ProfileDrawer />
          <CreateSheet />
          <NowPlayingModal />
          <QueueAndConnectModals />
          <RecapStoriesModal />
          <RichShareSheet />
          <AddAccountModal />
          <AuthGateModal />
          <ShieldLockdownModal />
        </ThemeProvider>
      </MusicProvider>
    </AppErrorBoundary>
  );
}

const errStyles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: theme.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 12,
  },
  title: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '900',
  },
  sub: {
    color: theme.silver,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  code: {
    color: theme.muted,
    fontSize: 12,
    textAlign: 'center',
  },
  btn: {
    marginTop: 8,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: '#e11d48',
  },
  btnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
});
