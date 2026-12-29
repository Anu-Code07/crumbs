import { parseLayout, type Layout } from '@crumbs/blocks/schema';
import { createClient } from '@supabase/supabase-js';
import { toDocument } from './storage';

/** How many phones saw a version, tapped something on it, and added to the bag. */
export type Results = { phones: number; tapped: number; added: number };
export type Version = { number: number; layout: unknown; createdAt: string; results: Results };
export type Published = {
  versions: Version[];
  liveNumber: number | null;
  /** Set while the live version is on only some phones. The rest have the fallback. */
  rollout: { percent: number; fallbackNumber: number } | null;
};

/** Everything the dashboard needs from a backend. Each call throws with a readable message. */
export type Server = {
  onSignedIn(listener: (signedIn: boolean) => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  /** Newest first. */
  load(): Promise<Published>;
  /** Refused when the live version isn't the one you expect, so nobody's work is overwritten unseen. */
  publish(layout: Layout, expectedLive: number | null, percent: number): Promise<void>;
  setRollout(percent: number, expectedLive: number): Promise<void>;
  /** Puts one version on every phone, and ends any rollout. */
  rollBack(number: number): Promise<void>;
};

const SCREEN = 'home';
const SHOWN_VERSIONS = 20;

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_KEY as string | undefined;

/** Null when no server is set up. Editing still works; publishing isn't offered. */
export const server: Server | null = url && key ? createServer(url, key) : null;

type ReleaseRow = {
  rollout_percent: number;
  version: { number: number };
  fallback: { number: number } | null;
};

function createServer(url: string, key: string): Server {
  const client = createClient(url, key);
  const check = ({ error }: { error: { message: string } | null }) => {
    if (error) throw new Error(error.message);
  };
  return {
    onSignedIn: (listener) => {
      const { data } = client.auth.onAuthStateChange((_event, session) =>
        listener(session !== null),
      );
      return () => data.subscription.unsubscribe();
    },
    signIn: async (email, password) =>
      check(await client.auth.signInWithPassword({ email, password })),
    signOut: async () => check(await client.auth.signOut()),
    load: async () => {
      const [versions, release, results] = await Promise.all([
        client
          .from('layout_versions')
          .select('id, number, layout, created_at')
          .eq('screen', SCREEN)
          .order('number', { ascending: false })
          .limit(SHOWN_VERSIONS),
        client
          .from('releases')
          .select(
            `rollout_percent,
            version:layout_versions!releases_screen_version_id_fkey(number),
            fallback:layout_versions!releases_fallback_fkey(number)`,
          )
          .eq('screen', SCREEN)
          .maybeSingle<ReleaseRow>(),
        client.rpc('version_results', { p_screen: SCREEN }),
      ]);
      check(versions);
      check(release);
      check(results);
      const live = release.data;
      const rows = (results.data ?? []) as (Results & { number: number })[];
      return {
        versions: (versions.data ?? []).map(({ number, layout, created_at }) => ({
          number,
          layout,
          createdAt: created_at,
          results: rows.find((row) => row.number === number) ?? { phones: 0, tapped: 0, added: 0 },
        })),
        liveNumber: live?.version.number ?? null,
        rollout: live?.fallback
          ? { percent: live.rollout_percent, fallbackNumber: live.fallback.number }
          : null,
      };
    },
    publish: async (layout, expectedLive, percent) =>
      check(
        await client.rpc('publish_layout', {
          p_screen: SCREEN,
          p_layout: toDocument(layout),
          p_expected_live: expectedLive,
          p_percent: percent,
        }),
      ),
    setRollout: async (percent, expectedLive) =>
      check(
        await client.rpc('set_rollout', {
          p_screen: SCREEN,
          p_percent: percent,
          p_expected_live: expectedLive,
        }),
      ),
    rollBack: async (number) =>
      check(await client.rpc('roll_back', { p_screen: SCREEN, p_number: number })),
  };
}

/** Postgres reorders JSON keys, so compare what the app would read, not the raw text. */
export function sameLayout(a: unknown, b: unknown): boolean {
  const [first, second] = [parseLayout(a), parseLayout(b)];
  return first.ok && second.ok && JSON.stringify(first.layout) === JSON.stringify(second.layout);
}
