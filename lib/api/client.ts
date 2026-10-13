'use client';

import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

/**
 * True when real Supabase credentials are present (via .env / EAS secrets).
 * When false the app runs in local demo mode: all data lives in the on-device
 * wardrobe store (see lib/store/wardrobe.ts) and no network calls are made.
 */
export const isSupabaseConfigured: boolean =
  supabaseUrl.startsWith('https://') && !supabaseUrl.includes('your-project') && supabaseAnonKey.length > 20;

let cachedClient: SupabaseClient | null = null;

/** Lazily-created Supabase client. Only use when isSupabaseConfigured is true. */
export function getSupabase(): SupabaseClient {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY.');
  }
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: AsyncStorage as any,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return cachedClient;
}
