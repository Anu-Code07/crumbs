type Version = { versionId: string; layout: unknown };

/** One published version, as the phone stores and shows it. */
export type Release = Version & {
  /** The version on trial while a rollout runs, on both sides of it. Null when there is none. */
  trialId: string | null;
};

/** What is live: one version for a share of phones, and the one before for the rest. */
export type Rollout = { percent: number; version: Version; fallback: Version | null };

/**
 * The versions this phone may show, best first. A phone on the new version can still use the
 * fallback, in case its app is too old to read the new one.
 */
export function versionsFor(deviceId: string, { percent, version, fallback }: Rollout): Release[] {
  if (!fallback) return [{ ...version, trialId: null }];
  const trialId = version.versionId;
  const everyoneElse = { ...fallback, trialId };
  return bucketOf(deviceId, version.versionId) < percent
    ? [{ ...version, trialId }, everyoneElse]
    : [everyoneElse];
}

/**
 * A number from 0 to 99 that never changes for the same phone and version. That is why widening
 * a rollout only adds phones. The version is part of it, so each rollout starts with other people.
 *
 * FNV-1a, then the final mix of MurmurHash3, because FNV alone spreads its last bits poorly.
 */
export function bucketOf(deviceId: string, versionId: string): number {
  let hash = 0x811c9dc5;
  for (const char of `${versionId}:${deviceId}`) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  }
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  hash ^= hash >>> 16;
  return (hash >>> 0) % 100;
}
