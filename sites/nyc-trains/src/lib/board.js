// Assemble the per-station board from whatever sources loaded. Pure.
// Partial failure: a failed source marks only the stations that need it as unavailable.
import { arrivalsFor } from './arrivals.js';
import { staleness, PATH_STALE_AFTER_S, DEAD_AFTER_S } from './staleness.js';
import { scheduledPath } from './path.js';

/** Whether a parsed PATH live row can stand in for the timetable: timed, recent and with trains. */
export const pathRowUsable = (row, now) => !!row && row.updated > 0 && row.groups.length > 0 && now - row.updated <= DEAD_AFTER_S;

/**
 * @param {Array<any>} stations station records (from stations.json)
 * @param {{ feeds: Record<string, { ok: boolean, data?: any, error?: string }>,
 *           pathLive?: { ok: boolean, data?: any, error?: string },
 *           pathSchedule?: Record<string, any> }} src
 * @param {number} now epoch seconds
 * @param {(id: string, sys: 'subway'|'lirr') => string} nameOf
 * @param {(stopId: string) => number|undefined} [lonOf] LIRR stop_id -> longitude
 * A missing station record (an id no longer in stations.json) becomes an 'unknown' card, so the others still load.
 */
export function buildBoard(stations, src, now, nameOf, lonOf, ids) {
  return stations.map((st, i) => {
    if (!st) return { id: ids ? ids[i] : '', status: 'unavailable', reason: 'unknown', groups: [] };
    try {
      return st.sys === 'path' ? pathCard(st, src, now) : mtaCard(st, src, now, nameOf, lonOf);
    } catch (e) {
      return { id: st.id, status: 'unavailable', reason: 'error', groups: [] };
    }
  });
}

function mtaCard(st, src, now, nameOf, lonOf) {
  const results = st.feeds.map((k) => src.feeds[k]).filter(Boolean);
  const ok = results.filter((r) => r.ok);
  if (!ok.length) return { id: st.id, status: 'unavailable', reason: 'feed', groups: [] };
  const updated = Math.min(...ok.map((r) => r.data.ts || 0));
  return {
    id: st.id, status: ok.length === st.feeds.length ? 'ok' : 'partial', source: 'live',
    updated, fresh: staleness(updated, now),
    groups: arrivalsFor(ok.map((r) => r.data), st, now, nameOf, lonOf),
  };
}

/** YYYYMMDD in New York for epoch seconds. */
export function ymdNY(now) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now * 1000)).replaceAll('-', '');
}

function pathCard(st, src, now) {
  const live = src.pathLive;
  const row = live && live.ok && live.data ? live.data[st.code] : undefined;
  // Live only when the row is timed, recent and has trains; otherwise the timetable is more useful.
  if (pathRowUsable(row, now)) {
    const fresh = staleness(row.updated, now, PATH_STALE_AFTER_S);
    return { id: st.id, status: 'ok', source: 'live', updated: row.updated, fresh, groups: row.groups };
  }
  const sched = src.pathSchedule && src.pathSchedule[st.code];
  // An expired timetable is never shown: wrong times are worse than none.
  if (sched && !(sched.validTo < ymdNY(now))) {
    return {
      id: st.id, status: 'ok', source: 'scheduled', updated: 0,
      fresh: { ageS: -1, state: 'scheduled', label: 'Scheduled times' },
      timetable: { validFrom: sched.validFrom, validTo: sched.validTo },
      groups: scheduledPath(sched, now),
    };
  }
  return { id: st.id, status: 'unavailable', reason: 'path', groups: [] };
}
