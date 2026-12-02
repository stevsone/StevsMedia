import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://jscitftgeeghztswzbfg.supabase.co';
export const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpzY2l0ZnRnZWVnaHp0c3d6YmZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxODE4NTYsImV4cCI6MjExMTc1Nzg1Nn0.4zvAJSSV2kJP70h4ATjUKsz3fabVGNSyb-yoY-V-4HM';

export const cloudConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase = cloudConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        storage: AsyncStorage,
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
