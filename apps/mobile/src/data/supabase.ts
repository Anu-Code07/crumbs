import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getDeviceId } from './deviceId';
import { versionsFor } from './rollout';
import type { LayoutCache, LayoutSource } from './useLiveLayout';
import type { ShopEvent } from './useTracker';

const SCREEN = 'home';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

// Shoppers never sign in, so there is no session to keep.
const client =
  url && key
    ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    : null;
const deviceId = getDeviceId(AsyncStorage);

/** Null when no server is set up. The app then runs on the layouts it shipped with. */
export const layoutSource: LayoutSource | null = client && createSource(client);

export async function recordEvent({ versionId, type, blockId }: ShopEvent): Promise<void> {
  if (!client) return;
  const { error } = await client.rpc('record_event', {
    p_device: await deviceId,
    p_version: versionId,
    p_type: type,
    p_block: blockId,
  });
  if (error) throw error;
}

type VersionRow = { id: string; layout: unknown };
type ReleaseRow = { rollout_percent: number; version: VersionRow; fallback: VersionRow | null };

const toVersion = ({ id, layout }: VersionRow) => ({ versionId: id, layout });

function createSource(client: SupabaseClient): LayoutSource {
  return {
    fetchLive: async () => {
      const { data, error } = await client
        .from('releases')
        .select(
          `rollout_percent,
          version:layout_versions!releases_screen_version_id_fkey(id, layout),
          fallback:layout_versions!releases_fallback_fkey(id, layout)`,
        )
        .eq('screen', SCREEN)
        .maybeSingle<ReleaseRow>();
      if (error) throw error;
      if (!data) return [];
      return versionsFor(await deviceId, {
        percent: data.rollout_percent,
        version: toVersion(data.version),
        fallback: data.fallback && toVersion(data.fallback),
      });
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

// The first builds cached a bare layout under another name.
const CACHE_KEY = `crumbs-release-${SCREEN}`;

export const layoutCache: LayoutCache = {
  read: () => AsyncStorage.getItem(CACHE_KEY),
  write: (raw) => AsyncStorage.setItem(CACHE_KEY, raw),
};
