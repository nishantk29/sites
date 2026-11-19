// MTA terms: if data lags real time by more than 1 minute, tell the user it may not be real time.
export const STALE_AFTER_S = 60;
export const DEAD_AFTER_S = 600;
// PATH's unofficial feed itself refreshes each station only about once a minute, so a 60 s
// threshold would flag it almost always. It is not MTA data; use 2 minutes there.
export const PATH_STALE_AFTER_S = 120;

/**
 * @param {number} updatedEpochS when the source last updated (feed header timestamp)
 * @param {number} nowEpochS
 * @param {number} [staleAfterS]
 * @returns {{ ageS: number, state: 'fresh'|'stale'|'dead'|'unknown', label: string, staleAfterS: number }}
 */
export function staleness(updatedEpochS, nowEpochS, staleAfterS = STALE_AFTER_S) {
  if (!updatedEpochS || !Number.isFinite(updatedEpochS)) return { ageS: -1, state: 'unknown', label: 'Update time unknown', staleAfterS };
  const ageS = Math.max(0, Math.round(nowEpochS - updatedEpochS));
  const state = ageS > DEAD_AFTER_S ? 'dead' : ageS > staleAfterS ? 'stale' : 'fresh';
  return { ageS, state, label: `Updated ${formatAge(ageS)} ago`, staleAfterS };
}

/** @param {number} s */
export function formatAge(s) {
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  return `${Math.floor(s / 3600)}h`;
}
