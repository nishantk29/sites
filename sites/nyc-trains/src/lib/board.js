// Assemble the per-station board from whatever sources loaded. Pure.
// Partial failure: a failed source marks only the stations that need it as unavailable.
import { arrivalsFor } from './arrivals.js';
import { staleness, PATH_STALE_AFTER_S } from './staleness.js';
import { scheduledPath } from './path.js';

/**
 * @param {Array<any>} stations station records (from stations.json)
 * @param {{ feeds: Record<string, { ok: boolean, data?: any, error?: string }>,
 *           pathLive?: { ok: boolean, data?: any, error?: string },
 *           pathSchedule?: Record<string, any> }} src
 * @param {number} now epoch seconds
 * @param {(id: string, sys: 'subway'|'lirr') => string} nameOf
 */
export function buildBoard(stations, src, now, nameOf) {
  return stations.map((st) => {
    try {
      return st.sys === 'path' ? pathCard(st, src, now) : mtaCard(st, src, now, nameOf);
    } catch (e) {
      return { id: st.id, status: 'unavailable', reason: 'error', groups: [] };
    }
  });
}

function mtaCard(st, src, now, nameOf) {
  const results = st.feeds.map((k) => src.feeds[k]).filter(Boolean);
  const ok = results.filter((r) => r.ok);
  if (!ok.length) return { id: st.id, status: 'unavailable', reason: 'feed', groups: [] };
  const updated = Math.min(...ok.map((r) => r.data.ts || 0));
  return {
    id: st.id, status: ok.length === st.feeds.length ? 'ok' : 'partial', source: 'live',
    updated, fresh: staleness(updated, now),
    groups: arrivalsFor(ok.map((r) => r.data), st, now, nameOf),
  };
}

function pathCard(st, src, now) {
  const live = src.pathLive;
  const row = live && live.ok && live.data ? live.data[st.code] : undefined;
  if (row) {
    const fresh = staleness(row.updated, now, PATH_STALE_AFTER_S);
    if (fresh.state !== 'dead') return { id: st.id, status: 'ok', source: 'live', updated: row.updated, fresh, groups: row.groups };
  }
  const sched = src.pathSchedule && src.pathSchedule[st.code];
  if (sched) {
    return {
      id: st.id, status: 'ok', source: 'scheduled', updated: 0,
      fresh: { ageS: -1, state: 'scheduled', label: 'Scheduled times' },
      timetable: { validFrom: sched.validFrom, validTo: sched.validTo },
      groups: scheduledPath(sched, now),
    };
  }
  return { id: st.id, status: 'unavailable', reason: 'path', groups: [] };
}
