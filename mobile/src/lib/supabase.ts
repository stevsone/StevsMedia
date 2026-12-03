import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import * as SecureStore from 'expo-secure-store';
import { createClient } from '@supabase/supabase-js';

export const PINNED_SUPABASE_URL = 'https://jscitftgeeghztswzbfg.supabase.co';
const RAW_ENV_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL || PINNED_SUPABASE_URL).replace(/\/+$/, '');
// Pin strictly to official StevsMedia Supabase backend (blocks rogue URL injection)
export const SUPABASE_URL = RAW_ENV_URL === PINNED_SUPABASE_URL ? RAW_ENV_URL : PINNED_SUPABASE_URL;

export const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpzY2l0ZnRnZWVnaHp0c3d6YmZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxODE4NTYsImV4cCI6MjExMTc1Nzg1Nn0.4zvAJSSV2kJP70h4ATjUKsz3fabVGNSyb-yoY-V-4HM';

export const cloudConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const SECURE_CHUNK_SIZE = 1800;
const SECURE_INDEX_KEY = 'stevs_shield_secure_keys_v1';
const sanitizeKey = (key: string) => `sm_sec_${key.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

async function trackSecureKey(cleanKey: string) {
  try {
    const raw = await SecureStore.getItemAsync(SECURE_INDEX_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    if (!list.includes(cleanKey)) {
      list.push(cleanKey);
      await SecureStore.setItemAsync(SECURE_INDEX_KEY, JSON.stringify(list), {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    }
  } catch {}
}

/**
 * Hardware-backed Keychain (iOS) / Keystore (Android) chunked storage adapter
 * for Supabase auth tokens. Falls back cleanly to AsyncStorage on Web PWA.
 */
const hardwareSecureStorage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      return AsyncStorage.getItem(key);
    }
    const clean = sanitizeKey(key);
    try {
      const meta = await SecureStore.getItemAsync(`${clean}__chunks`);
      if (meta) {
        const count = Number(meta) || 0;
        const parts: string[] = [];
        for (let i = 0; i < count; i++) {
          const part = await SecureStore.getItemAsync(`${clean}__p${i}`);
          if (part === null) return null;
          parts.push(part);
        }
        return parts.join('');
      }
      const direct = await SecureStore.getItemAsync(clean);
      if (direct !== null) return direct;
      // Seamless one-time migration from legacy AsyncStorage into Keychain/Keystore
      const legacy = await AsyncStorage.getItem(key);
      if (legacy) {
        await hardwareSecureStorage.setItem(key, legacy);
        await AsyncStorage.removeItem(key).catch(() => {});
        return legacy;
      }
      return null;
    } catch {
      return AsyncStorage.getItem(key);
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      await AsyncStorage.setItem(key, value);
      return;
    }
    const clean = sanitizeKey(key);
    const opts = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
    try {
      await trackSecureKey(clean);
      if (value.length <= SECURE_CHUNK_SIZE) {
        await SecureStore.deleteItemAsync(`${clean}__chunks`).catch(() => {});
        await SecureStore.setItemAsync(clean, value, opts);
      } else {
        const chunks: string[] = [];
        for (let i = 0; i < value.length; i += SECURE_CHUNK_SIZE) {
          chunks.push(value.slice(i, i + SECURE_CHUNK_SIZE));
        }
        await SecureStore.deleteItemAsync(clean).catch(() => {});
        for (let i = 0; i < chunks.length; i++) {
          await SecureStore.setItemAsync(`${clean}__p${i}`, chunks[i], opts);
        }
        await SecureStore.setItemAsync(`${clean}__chunks`, String(chunks.length), opts);
      }
      await AsyncStorage.removeItem(key).catch(() => {});
    } catch {
      await AsyncStorage.setItem(key, value);
    }
  },

  async removeItem(key: string): Promise<void> {
    await AsyncStorage.removeItem(key).catch(() => {});
    if (Platform.OS === 'web') return;
    const clean = sanitizeKey(key);
    try {
      const meta = await SecureStore.getItemAsync(`${clean}__chunks`);
      if (meta) {
        const count = Number(meta) || 0;
        for (let i = 0; i < count; i++) {
          await SecureStore.deleteItemAsync(`${clean}__p${i}`).catch(() => {});
        }
        await SecureStore.deleteItemAsync(`${clean}__chunks`).catch(() => {});
      }
      await SecureStore.deleteItemAsync(clean).catch(() => {});
    } catch {}
  },
};

/**
 * StevsMedia Shield: Cryptographically wipes all stored auth tokens, refresh
 * tokens, emails, and Google OAuth sessions from iOS Keychain / Android Keystore
 * and AsyncStorage / Web localStorage.
 */
export async function wipeSecureAuthStorage(): Promise<void> {
  // 1. Wipe all tracked keys in hardware SecureStore (iOS Keychain / Android Keystore)
  if (Platform.OS !== 'web') {
    try {
      const raw = await SecureStore.getItemAsync(SECURE_INDEX_KEY);
      const list: string[] = raw ? JSON.parse(raw) : [];
      for (const clean of list) {
        const meta = await SecureStore.getItemAsync(`${clean}__chunks`).catch(() => null);
        if (meta) {
          const count = Number(meta) || 0;
          for (let i = 0; i < count; i++) {
            await SecureStore.deleteItemAsync(`${clean}__p${i}`).catch(() => {});
          }
          await SecureStore.deleteItemAsync(`${clean}__chunks`).catch(() => {});
        }
        await SecureStore.deleteItemAsync(clean).catch(() => {});
      }
      await SecureStore.deleteItemAsync(SECURE_INDEX_KEY).catch(() => {});
    } catch {}
  }

  // 2. Wipe all Supabase & StevsMedia auth/profile keys in AsyncStorage
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const sensitive = allKeys.filter(
      (k) =>
        /^(?:sb-|supabase|stevsmedia-auth|stevsmedia-user|stevsmedia-mobile-v2)/i.test(k) ||
        k.includes('auth-token')
    );
    if (sensitive.length) {
      await AsyncStorage.multiRemove(sensitive);
    }
  } catch {}

  // 3. On Web PWA, also scrub browser localStorage / sessionStorage auth keys
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const webKeys: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && /^(?:sb-|supabase|stevsmedia-(?:auth|user|mobile|saved-accounts|cloud|shield))/i.test(k)) {
          webKeys.push(k);
        }
      }
      webKeys.forEach((k) => window.localStorage.removeItem(k));
      window.sessionStorage.clear();
    } catch {}
  }
}

export const supabase = cloudConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        storage: hardwareSecureStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === 'web',
      },
    })
  : null;

export function getMobileRedirectUrl(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.origin}${window.location.pathname}`;
  }
  return Linking.createURL('auth/callback');
}

export async function fetchSupabaseAuthSettings(): Promise<{ external?: Record<string, boolean> } | null> {
  if (!cloudConfigured) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: SUPABASE_ANON_KEY },
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export const localStore = AsyncStorage;
