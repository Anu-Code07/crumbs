/** One published version, as the phone stores and shows it. */
export type Release = { versionId: string; layout: unknown };

/** What is live: one version for a share of phones, and the one before for the rest. */
export type Rollout = { percent: number; version: Release; fallback: Release | null };

export function versionFor(deviceId: string, { percent, version, fallback }: Rollout): Release {
  return fallback && bucketOf(deviceId, version.versionId) >= percent ? fallback : version;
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
