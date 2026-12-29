import { pickLayout, themeNames, type Layout } from '@crumbs/blocks';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { getBundledLayout } from './bundled';
import { host } from './host';

/** Where live layouts come from. The app knows nothing about Supabase beyond this. */
export type LayoutSource = {
  /** Resolves to null when nothing is published. */
  fetchLive(): Promise<unknown>;
  /** Calls back whenever the live layout may have changed. Returns a way to stop. */
  onChange(listener: () => void): () => void;
};

export type LayoutCache = {
  read(): Promise<string | null>;
  write(raw: string): Promise<void>;
};

type Candidate = { raw: string; layout: Layout };

/** Null when this app can't use it. The JSON text is kept to tell whether two layouts are the same. */
function check(json: unknown): Candidate | null {
  const result = pickLayout([json], host);
  if (!result) return null;
  if (result.skipped.length > 0) console.warn('Skipped blocks', result.skipped);
  return { raw: JSON.stringify(json), layout: result.layout };
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Shows the best layout available now, and follows the live one from then on. */
export function useLiveLayout(source: LayoutSource | null, cache: LayoutCache) {
  const [layout, setLayout] = useState(() => getBundledLayout(themeNames[0]));
  const shown = useRef<string | null>(null);
  const waiting = useRef<Candidate | null>(null);
  const settled = useRef(true);

  const show = useCallback((next: Candidate) => {
    shown.current = next.raw;
    waiting.current = null;
    setLayout(next.layout);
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
    let latest = 0;
    let hasLive = false;

    const refresh = async () => {
      if (!source) return;
      const turn = ++latest;
      try {
        const json = await source.fetchLive();
        // A newer request has started since, so this answer may be out of date.
        if (stopped || turn !== latest || json === null) return;
        const next = check(json);
        if (!next) return console.warn('The live layout is not usable; keeping the current one');
        hasLive = true;
        offer(next);
        await cache.write(next.raw);
      } catch (error) {
        // Usually no connection. Reconnecting or reopening the app tries again.
        console.warn('Could not refresh the layout', error);
      }
    };

    const showCached = async () => {
      const raw = await cache.read().catch(() => null);
      const cached = raw === null ? null : check(parseJson(raw));
      if (cached && !stopped && !hasLive) offer(cached);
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
      stopListening?.();
      appState.remove();
    };
  }, [source, cache, offer]);

  /** Development only: shows a bundled layout until the next publish. */
  const preview = useCallback((next: Layout) => {
    shown.current = null;
    setLayout(next);
  }, []);

  return { layout, setSettled, preview };
}
