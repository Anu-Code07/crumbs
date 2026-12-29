import { useCallback, useRef } from 'react';

export type ShopEvent = {
  versionId: string;
  type: 'view' | 'tap' | 'add_to_bag';
  blockId: string | null;
};
export type Track = (type: ShopEvent['type'], blockId?: string) => void;

/** Counts what people do with the version on screen. Results count phones, so once each is enough. */
export function useTracker(
  versionId: string | null,
  record: (event: ShopEvent) => Promise<void>,
): Track {
  const sent = useRef(new Set<string>());
  return useCallback(
    (type, blockId) => {
      // The layouts built into the app are nobody's published version.
      if (versionId === null) return;
      const event = { versionId, type, blockId: blockId ?? null };
      const key = JSON.stringify(event);
      if (sent.current.has(key)) return;
      sent.current.add(key);
      record(event).catch((error: unknown) => {
        sent.current.delete(key);
        console.warn('Could not record an event', error);
      });
    },
    [versionId, record],
  );
}
