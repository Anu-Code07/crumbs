import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { HostProp, Refusal } from './createCrumbs';
import type { Skipped } from './schema';

/** One published version, as your server returns it. */
export type Release = {
  /** Changes with every publish. */
  versionId: string;
  layout: unknown;
  /** The version on trial, if you roll out in stages. A new trial counts as a change. */
  trialId?: string | null;
};

/** Where live layouts come from. Create it outside your component, or keep it in a memo. */
export type LayoutSource = {
  /** The versions this phone may show, best first. Empty when nothing is published. */
  fetchLive(): Promise<Release[]>;
  /**
   * Calls back whenever the live layout may have changed, and returns a way to stop.
   * Without it, the app asks on start and on every return to the foreground.
   */
  onChange?(listener: () => void): () => void;
};

/** Keeps the last good layout for an offline start. Create it outside your component too. */
export type LayoutCache = {
  read(): Promise<string | null>;
  write(raw: string): Promise<void>;
};

export type LiveLayoutOptions<Host> = {
  /** Null runs on the bundled layout alone, for example before a server is set up. */
  source: LayoutSource | null;
  cache?: LayoutCache;
  /** The JSON shipped inside the app. It is the last resort, so it has to be usable. */
  bundled: unknown;
  /** Hears about refused layouts, skipped blocks and failed requests. Uses console.warn by default. */
  onWarning?(message: string, error?: unknown): void;
} & HostProp<Host>;

type Pick<L, Host> = (
  candidate: unknown,
  host: Host,
  onRefused: (refusal: Refusal) => void,
) => { layout: L; skipped: Skipped[] } | null;

type Shown<L> = {
  layout: L;
  skipped: readonly Skipped[];
  /** Null while the bundled layout shows. */
  versionId: string | null;
  trialId: string | null;
};
/** The JSON text tells whether two releases are the same. */
type Candidate<L> = Shown<L> & { raw: string };

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const listOf = (skipped: readonly Skipped[]) =>
  skipped.map(({ message }) => `\n- ${message}`).join('');
const warn = (message: string, error?: unknown) =>
  error === undefined ? console.warn(message) : console.warn(message, error);

const FIRST_RETRY_MS = 2_000;
const LAST_RETRY_MS = 60_000;

export function liveLayoutHook<L, Host>(pick: Pick<L, Host>) {
  /** Shows the best layout available now, and follows the live one from then on. */
  return function useLiveLayout(options: LiveLayoutOptions<Host>) {
    const { source, cache } = options;
    // The host and callback may be new on every render. That must not restart anything.
    const latest = useRef(options);
    useEffect(() => {
      latest.current = options;
    });

    const [current, setCurrent] = useState<Shown<L>>(() => {
      let why = '';
      const result = pick(options.bundled, options.host as Host, ({ reason, skipped }) => {
        why = `${reason}${listOf(skipped)}`;
      });
      if (!result) throw new Error(`The bundled layout is not usable: ${why}`);
      return { ...result, versionId: null, trialId: null };
    });
    const shown = useRef<string | null>(null);
    const waiting = useRef<Candidate<L> | null>(null);
    const settled = useRef(true);

    const show = useCallback(({ raw, ...next }: Candidate<L>) => {
      shown.current = raw;
      waiting.current = null;
      setCurrent(next);
    }, []);

    /** A layout never changes under someone's finger: it waits until the screen is settled. */
    const offer = useCallback(
      (next: Candidate<L>) => {
        if (next.raw === shown.current) waiting.current = null;
        else if (settled.current) show(next);
        else waiting.current = next;
      },
      [show],
    );

    /** Say false while a change would disturb someone, such as when they have scrolled down. */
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
      const report = (message: string, error?: unknown) =>
        (latest.current.onWarning ?? warn)(message, error);

      /** Null when this app can't use it. */
      const check = (release: unknown): Candidate<L> | null => {
        const { versionId, trialId = null, layout } = (release ?? {}) as Partial<Release>;
        if (typeof versionId !== 'string') return null;
        const result = pick(layout, latest.current.host as Host, ({ reason, skipped }) =>
          report(`Layout ${versionId} refused: ${reason}${listOf(skipped)}`),
        );
        if (!result) return null;
        const { skipped } = result;
        if (skipped.length > 0) report(`Layout ${versionId} lost some blocks:${listOf(skipped)}`);
        const raw = JSON.stringify({ versionId, trialId, layout });
        return { raw, versionId, trialId, layout: result.layout, skipped };
      };
      const firstUsable = (releases: Release[]) => {
        for (const release of releases) {
          const usable = check(release);
          if (usable) return usable;
        }
        return null;
      };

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
          if (!cache) return;
          // One save at a time, so the newest layout is always the last one written.
          saving = saving
            .then(() => cache.write(next.raw))
            .catch((error: unknown) => report('Could not cache the layout', error));
        } catch (error) {
          report('Could not refresh the layout', error);
          if (stopped || turn < started) return;
          retry = setTimeout(refresh, Math.min(FIRST_RETRY_MS * 2 ** failures, LAST_RETRY_MS));
          failures += 1;
        }
      };

      const showCached = async () => {
        const raw = await cache?.read().catch(() => null);
        const cached = raw ? check(parseJson(raw)) : null;
        if (cached && !stopped && shown.current === null && waiting.current === null) offer(cached);
      };

      void showCached();
      void refresh();
      const stopListening = source?.onChange?.(refresh);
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

    /** For development: shows a layout you already parsed, until the next publish. */
    const preview = useCallback((layout: L) => {
      shown.current = null;
      setCurrent({ layout, skipped: [], versionId: null, trialId: null });
    }, []);

    return { ...current, setSettled, preview };
  };
}
