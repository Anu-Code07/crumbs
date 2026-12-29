import type { Layout } from '@crumbs/blocks/schema';
import { useCallback, useEffect, useState } from 'react';
import type { Published, Server } from './server';

/** Signing in, publishing and rolling back, with one place for "busy" and errors. */
export function usePublishing(server: Server | null) {
  const [signedIn, setSignedIn] = useState(false);
  const [published, setPublished] = useState<Published | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => server?.onSignedIn(setSignedIn), [server]);
  useEffect(() => {
    if (!server || !signedIn) return setPublished(null);
    void run(async () => setPublished(await server.load()));
  }, [server, signedIn, run]);

  const change = (work: (server: Server) => Promise<void>) => {
    if (!server) return;
    void run(async () => {
      try {
        await work(server);
      } finally {
        // Also after a refusal: the reason may be a version we haven't seen yet.
        setPublished(await server.load());
      }
    });
  };

  return {
    signedIn,
    published,
    busy,
    error,
    signIn: (email: string, password: string) =>
      server && void run(() => server.signIn(email, password)),
    signOut: () => server && void run(() => server.signOut()),
    refresh: () => change(async () => {}),
    publish: (layout: Layout, percent: number) =>
      change((s) => s.publish(layout, published?.liveNumber ?? null, percent)),
    setRollout: (percent: number) => {
      const live = published?.liveNumber;
      if (live) change((s) => s.setRollout(percent, live));
    },
    rollBack: (number: number) => change((s) => s.rollBack(number)),
  };
}

export type Publishing = ReturnType<typeof usePublishing>;
