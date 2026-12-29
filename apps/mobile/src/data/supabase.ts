import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import type { LayoutCache, LayoutSource } from './useLiveLayout';

const SCREEN = 'home';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

/** Null when no server is set up. The app then runs on the layouts it shipped with. */
export const layoutSource: LayoutSource | null = url && key ? createSource(url, key) : null;

function createSource(url: string, key: string): LayoutSource {
  // Shoppers never sign in, so there is no session to keep.
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return {
    fetchLive: async () => {
      // Row-level security returns only the live version, however many exist.
      const { data, error } = await client
        .from('layout_versions')
        .select('layout')
        .eq('screen', SCREEN)
        .maybeSingle();
      if (error) throw error;
      return data?.layout ?? null;
    },
    onChange: (listener) => {
      const channel = client
        .channel(`release-${SCREEN}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'releases', filter: `screen=eq.${SCREEN}` },
          listener,
        )
        // Also runs after every reconnect, to catch what was missed while offline.
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') listener();
        });
      return () => void client.removeChannel(channel);
    },
  };
}

const CACHE_KEY = `crumbs-layout-${SCREEN}`;

export const layoutCache: LayoutCache = {
  read: () => AsyncStorage.getItem(CACHE_KEY),
  write: (raw) => AsyncStorage.setItem(CACHE_KEY, raw),
};
