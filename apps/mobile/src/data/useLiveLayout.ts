import { pickLayout, themeNames, type Layout } from '@crumbs/blocks';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { getBundledLayout } from './bundled';
import { host } from './host';
import type { Release } from './rollout';

export type { Release };

/** Where live layouts come from. The app knows nothing about Supabase beyond this. */
export type LayoutSource = {
  /** The versions this phone may show, best first. Empty when nothing is published. */
  fetchLive(): Promise<Release[]>;
  /** Calls back whenever the live layout may have changed. Returns a way to stop. */
  onChange(listener: () => void): () => void;
};

export type LayoutCache = {
  read(): Promise<string | null>;
  write(raw: string): Promise<void>;
};

type Shown = { layout: Layout; versionId: string | null; trialId: string | null };
type Candidate = Shown & { raw: string };

/** Null when this app can't use it. The JSON text is kept to tell whether two releases are the same. */
function check(release: unknown): Candidate | null {
  const { versionId, trialId = null, layout } = (release ?? {}) as Partial<Release>;
  if (typeof versionId !== 'string') return null;
  const result = pickLayout([layout], host, ({ reason, skipped }) =>
    console.warn(`Layout refused: ${reason}`, skipped),
  );
  if (!result) return null;
  if (result.skipped.length > 0) console.warn('Skipped blocks', result.skipped);
  return {
    raw: JSON.stringify({ versionId, trialId, layout }),
    versionId,
    trialId,
    layout: result.layout,
  };
}

function firstUsable(releases: Release[]): Candidate | null {
  for (const release of releases) {
    const usable = check(release);
    if (usable) return usable;
  }
  return null;
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const FIRST_RETRY_MS = 2_000;
const LAST_RETRY_MS = 60_000;

/** Shows the best layout available now, and follows the live one from then on. */
export function useLiveLayout(source: LayoutSource | null, cache: LayoutCache) {
  const [current, setCurrent] = useState<Shown>(() => ({
    layout: getBundledLayout(themeNames[0]),
    versionId: null,
    trialId: null,
  }));
  const shown = useRef<string | null>(null);
  const waiting = useRef<Candidate | null>(null);
  const settled = useRef(true);

  const show = useCallback((next: Candidate) => {
    shown.current = next.raw;
    waiting.current = null;
    setCurrent({ layout: next.layout, versionId: next.versionId, trialId: next.trialId });
  }, []);

  /** A layout never changes under someone's finger: it waits until Home is back at the top. */
  const offer = useCallback(
    (next: Candidate) => {
      if (next.raw === shown.current) waiting.current = null;
      else if (settled.current) show(next);
      else waiting.current = next;
    },
    [show],
  );

  const setSettled = useCallback(
    (value: boolean) => {
      settled.current = value;
      if (value && waiting.current) show(waiting.current);
    },
    [show],
  );

  useEffect(() => {
    let stopped = false;
    let started = 0;
    let newest = 0;
    let failures = 0;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let saving = Promise.resolve();

    const refresh = async () => {
      if (!source) return;
      clearTimeout(retry);
      const turn = ++started;
      try {
        const releases = await source.fetchLive();
        // Answers can arrive out of order. Only a newer answer makes this one out of date;
        // a newer request that failed doesn't.
        if (stopped || turn < newest) return;
        newest = turn;
        failures = 0;
        const next = firstUsable(releases);
        if (!next) return;
        offer(next);
        // One save at a time, so the newest layout is always the last one written.
        saving = saving
          .then(() => cache.write(next.raw))
          .catch((error: unknown) => console.warn('Could not cache the layout', error));
      } catch (error) {
        console.warn('Could not refresh the layout', error);
        if (stopped || turn < started) return;
        retry = setTimeout(refresh, Math.min(FIRST_RETRY_MS * 2 ** failures, LAST_RETRY_MS));
        failures += 1;
      }
    };

    const showCached = async () => {
      const raw = await cache.read().catch(() => null);
      const cached = raw === null ? null : check(parseJson(raw));
      if (cached && !stopped && shown.current === null && waiting.current === null) offer(cached);
    };

    void showCached();
    void refresh();
    const stopListening = source?.onChange(refresh);
    // Messages sent while the phone slept are lost, so ask again on waking.
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => {
      stopped = true;
      clearTimeout(retry);
      stopListening?.();
      appState.remove();
    };
  }, [source, cache, offer]);

  /** Development only: shows a bundled layout until the next publish. */
  const preview = useCallback((next: Layout) => {
    shown.current = null;
    setCurrent({ layout: next, versionId: null, trialId: null });
  }, []);

  return { ...current, setSettled, preview };
}
