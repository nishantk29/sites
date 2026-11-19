// MTA terms: if data lags real time by more than 1 minute, tell the user it may not be real time.
export const STALE_AFTER_S = 60;
export const DEAD_AFTER_S = 600;

/**
 * @param {number} updatedEpochS when the source last updated (feed header timestamp)
 * @param {number} nowEpochS
 * @returns {{ ageS: number, state: 'fresh'|'stale'|'dead'|'unknown', label: string }}
 */
export function staleness(updatedEpochS, nowEpochS) {
  if (!updatedEpochS || !Number.isFinite(updatedEpochS)) return { ageS: -1, state: 'unknown', label: 'Update time unknown' };
  const ageS = Math.max(0, Math.round(nowEpochS - updatedEpochS));
  const state = ageS > DEAD_AFTER_S ? 'dead' : ageS > STALE_AFTER_S ? 'stale' : 'fresh';
  return { ageS, state, label: `Updated ${formatAge(ageS)} ago` };
}

/** @param {number} s */
export function formatAge(s) {
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  return `${Math.floor(s / 3600)}h`;
}
