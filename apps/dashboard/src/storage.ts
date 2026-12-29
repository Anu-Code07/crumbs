import { parseLayout, SCHEMA_VERSION, type Layout } from '@crumbs/blocks/schema';

export const STORAGE_KEY = 'crumbs-home-draft';

/** The exact document the app reads. Step 4 will send this same shape to the server. */
export const toDocument = (layout: Layout) => ({ schemaVersion: SCHEMA_VERSION, ...layout });

/** Returns null when nothing usable is saved. An older draft may not match today's schema. */
export function loadDraft(): Layout | null {
  try {
    const result = parseLayout(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'));
    if (result.skipped.length > 0) console.warn('Dropped from the saved draft', result.skipped);
    return result.ok ? result.layout : null;
  } catch {
    return null;
  }
}

/** False when the browser refuses, for example in a private window or with full storage. */
export function saveDraft(layout: Layout): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toDocument(layout)));
    return true;
  } catch {
    return false;
  }
}
