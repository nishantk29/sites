import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { decodeFeed, compactFeed } from '../../src/lib/decode.js';
import { PbfReader } from 'pbf';
import { readFeedMessage } from '../../src/lib/gtfs-realtime.gen.js';
import { arrivalsFor } from '../../src/lib/arrivals.js';
import { staleness } from '../../src/lib/staleness.js';
import { parseRidepath, scheduledPath, nyClock } from '../../src/lib/path.js';
import { buildBoard } from '../../src/lib/board.js';
import names from '../../src/data/stop-names.json' with { type: 'json' };

const fx = (f) => fs.readFileSync(new URL(`../fixtures/${f}`, import.meta.url));
const nameOf = (id, sys) => names[sys]?.[id] || '';
const timesSq = { id: 'sub:127', sys: 'subway', stopIds: ['127', '725', '902', 'R16'], feeds: ['nqrw', '1234567'] };
const penn = { id: 'lirr:237', sys: 'lirr', stopIds: ['237'], feeds: ['lirr'] };
const hob = { id: 'path:HOB', sys: 'path', code: 'HOB', feeds: ['path'] };

describe('decodeFeed (real captured feeds)', () => {
  it('decodes the NQRW subway feed with a header timestamp and stop arrivals', () => {
    const f = decodeFeed(fx('nqrw.pbf'));
    expect(f.ts).toBeGreaterThan(1.7e9);
    expect(f.arrivals['R16N'].length).toBeGreaterThan(0);
    const [route, t, last] = f.arrivals['R16N'][0];
    expect(['N', 'Q', 'R', 'W']).toContain(route);
    expect(t).toBeGreaterThan(1.7e9);
    expect(last).toMatch(/^[A-Z0-9]+[NS]$/);
  });
  it('the fast field-picking decoder matches the full generated decoder exactly', () => {
    for (const f of ['nqrw.pbf', 'lirr.pbf']) {
      const bytes = fx(f);
      expect(decodeFeed(bytes)).toEqual(compactFeed(readFeedMessage(new PbfReader(bytes))));
    }
  });
  it('decodes the LIRR feed', () => {
    const f = decodeFeed(fx('lirr.pbf'));
    expect(Object.keys(f.arrivals).length).toBeGreaterThan(20);
  });
});

describe('compactFeed edge cases', () => {
  const msg = (entity) => ({ header: { timestamp: 100 }, entity });
  it('skips entities with no stop_time_update and deleted ones', () => {
    const c = compactFeed(msg([
      { trip_update: { trip: { route_id: 'A' }, stop_time_update: [] } },
      { is_deleted: true, trip_update: { trip: { route_id: 'A' }, stop_time_update: [{ stop_id: 'X', arrival: { time: 1 } }, { stop_id: 'Y', arrival: { time: 2 } }] } },
    ]));
    expect(c.arrivals).toEqual({});
  });
  it('uses the last stop as headsign, never lists the terminal itself, and skips SKIPPED stops', () => {
    const c = compactFeed(msg([{ trip_update: { trip: { route_id: 'Q' }, stop_time_update: [
      { stop_id: 'R16N', departure: { time: 200 } },
      { stop_id: 'R15N', schedule_relationship: 1, arrival: { time: 260 } },
      { stop_id: 'Q05N', arrival: { time: 900 } },
    ] } }]));
    expect(c.arrivals).toEqual({ R16N: [['Q', 200, 'Q05N']] });
  });
});

describe('arrivalsFor', () => {
  const feed = { ts: 1000, arrivals: {
    R16N: [['Q', 1100, 'Q05N'], ['Q', 1050, 'Q05N'], ['N', 1200, 'R01N'], ['Q', 900, 'Q05N'], ['Q', 1500, 'Q05N'], ['Q', 1400, 'Q05N']],
    R16S: [['R', 1000 + 91 * 60, 'R45S'], ['W', 1020, 'R27S']],
  } };
  const out = arrivalsFor([feed], timesSq, 1000, nameOf);
  it('groups by route + direction + headsign, sorted, max 3, no past or far-future trains', () => {
    const q = out.find((g) => g.route === 'Q');
    expect(q).toMatchObject({ dir: 'N', dirLabel: 'Uptown', headsign: '96 St' });
    expect(q.times).toEqual([50, 100, 400]);
    expect(out.find((g) => g.route === 'R')).toBeUndefined();
    expect(out.find((g) => g.route === 'W')).toMatchObject({ dir: 'S', dirLabel: 'Downtown', headsign: 'Whitehall St-South Ferry' });
  });
  it('works on the real feed for Times Sq', () => {
    const f = decodeFeed(fx('nqrw.pbf'));
    const g = arrivalsFor([f], timesSq, f.ts, nameOf);
    expect(g.length).toBeGreaterThan(0);
    for (const x of g) { expect(x.times.length).toBeLessThanOrEqual(3); expect(x.headsign).not.toBe(''); }
  });
  it('names a subway terminal by its subway stop, not the LIRR stop with the same id', () => {
    const s242 = { sys: 'subway', stopIds: ['103'] };
    const one = { ts: 1000, arrivals: { '103N': [['1', 1100, '101N']], '103S': [['1', 1200, '142S']] } };
    const g = arrivalsFor([one], s242, 1000, nameOf);
    expect(g.find((x) => x.dir === 'N').headsign).toBe('Van Cortlandt Park-242 St');
    expect(g.find((x) => x.dir === 'S').headsign).toBe('South Ferry');
    expect(nameOf('101', 'lirr')).toBe('Inwood');
  });
  it('works on the real LIRR feed for Penn Station', () => {
    const f = decodeFeed(fx('lirr.pbf'));
    const g = arrivalsFor([f], penn, f.ts, nameOf);
    expect(g.length).toBeGreaterThan(0);
    expect(g[0].dir).toBe('');
  });
});

describe('staleness (MTA: say so when > 60 s behind)', () => {
  it('is fresh at 60 s and stale at 61 s', () => {
    expect(staleness(1000, 1060)).toMatchObject({ state: 'fresh', label: 'Updated 1m ago' });
    expect(staleness(1000, 1059).label).toBe('Updated 59s ago');
    expect(staleness(1000, 1061)).toMatchObject({ state: 'stale', label: 'Updated 1m ago' });
  });
  it('is dead after 10 min and unknown without a timestamp', () => {
    expect(staleness(1000, 1000 + 601).state).toBe('dead');
    expect(staleness(0, 1000).state).toBe('unknown');
  });
  it('PATH cards use the 2-minute threshold and say so', () => {
    const b = buildBoard([hob], { feeds: {}, pathLive: { ok: true, data: { HOB: { updated: 900, groups: [{ times: [60] }] } } } }, 1000, nameOf);
    expect(b[0].fresh).toMatchObject({ state: 'fresh', staleAfterS: 120 });
  });
});

describe('PATH', () => {
  const live = JSON.parse(fx('ridepath.json'));
  it('parses ridepath.json into groups for each station', () => {
    const u = Math.max(...live.results.flatMap((r) => r.destinations.flatMap((d) => d.messages.map((m) => Date.parse(m.lastUpdated) / 1000))));
    const p = parseRidepath(live, Math.floor(u));
    expect(Object.keys(p)).toContain('HOB');
    const g = p.HOB.groups[0];
    expect(['ToNY', 'ToNJ']).toContain(g.dir);
    expect(g.color).toMatch(/^[0-9A-F]{6}$/);
  });
  it('ages secondsToArrival from lastUpdated to now', () => {
    const j = { results: [{ consideredStation: 'HOB', destinations: [{ label: 'ToNY', messages: [
      { secondsToArrival: '300', lastUpdated: '2026-11-19T14:00:00.000-05:00', headSign: '33rd Street', lineColor: '4D92FB' }] }] }] };
    const t = Date.parse('2026-11-19T14:00:00.000-05:00') / 1000;
    expect(parseRidepath(j, t + 60).HOB.groups[0].times).toEqual([240]);
  });
  it('throws on an unexpected shape so the caller falls back', () => {
    expect(() => parseRidepath({ nope: 1 }, 0)).toThrow();
  });
  const sched = { validFrom: '20250522', validTo: '20260601', days: {
    weekday: [[14 * 60 + 5, '33rd Street', '4D92FB', 'ToNY'], [14 * 60 + 10, '33rd Street', '4D92FB', 'ToNY'], [13 * 60, 'X', 'FFFFFF', 'ToNY'], [24 * 60 + 20, 'Late', 'FF9900', 'ToNJ']],
    saturday: [], sunday: [],
  } };
  it('reads New York wall-clock time across DST without Temporal', () => {
    expect(nyClock(Date.parse('2026-11-19T19:00:00Z') / 1000)).toMatchObject({ weekday: 'Thu', minutes: 14 * 60 });
    expect(nyClock(Date.parse('2026-07-01T18:00:00Z') / 1000)).toMatchObject({ weekday: 'Wed', minutes: 14 * 60 });
  });
  it('lists upcoming scheduled departures only', () => {
    const g = scheduledPath(sched, Date.parse('2026-11-19T19:00:00Z') / 1000);
    expect(g).toEqual([{ route: 'PATH', color: '4D92FB', dir: 'ToNY', dirLabel: 'To New York', headsign: '33rd Street', times: [300, 600] }]);
  });
  it('counts after-midnight trips (24:20) from the previous service day', () => {
    // Fri 00:10 ET -> Thursday's 24:20 trip is 10 min away
    const g = scheduledPath(sched, Date.parse('2026-11-20T05:10:00Z') / 1000);
    expect(g[0]).toMatchObject({ headsign: 'Late', times: [600] });
  });
});

describe('buildBoard: partial failure + PATH fallback', () => {
  const sched = { HOB: { validFrom: '20250522', validTo: '20260601', days: { weekday: [], saturday: [], sunday: [] } } };
  const now = 1000;
  const lirrOk = { ok: true, data: { ts: 990, arrivals: { 237: [['1', 1100, '27']] } } };
  it('marks only the station whose feed failed as unavailable', () => {
    const b = buildBoard([timesSq, penn], { feeds: { nqrw: { ok: false }, 1234567: { ok: false }, lirr: lirrOk } }, now, nameOf);
    expect(b[0]).toMatchObject({ id: 'sub:127', status: 'unavailable' });
    expect(b[1]).toMatchObject({ id: 'lirr:237', status: 'ok', source: 'live' });
    expect(b[1].fresh.label).toBe('Updated 10s ago');
  });
  it('is partial when one of two feeds for a complex fails', () => {
    const b = buildBoard([timesSq], { feeds: { nqrw: { ok: true, data: { ts: 1000, arrivals: {} } }, 1234567: { ok: false } } }, now, nameOf);
    expect(b[0].status).toBe('partial');
  });
  it('uses live PATH when present', () => {
    const b = buildBoard([hob], { feeds: {}, pathLive: { ok: true, data: { HOB: { updated: 995, groups: [{ times: [60] }] } } }, pathSchedule: sched }, now, nameOf);
    expect(b[0]).toMatchObject({ source: 'live', status: 'ok' });
  });
  it('falls back to scheduled PATH, labelled, when live is down or too old', () => {
    for (const pathLive of [{ ok: false }, { ok: true, data: { HOB: { updated: 1, groups: [] } } }]) {
      const b = buildBoard([hob], { feeds: {}, pathLive, pathSchedule: sched }, now, nameOf);
      expect(b[0]).toMatchObject({ source: 'scheduled', status: 'ok', fresh: { label: 'Scheduled times' }, timetable: { validTo: '20260601' } });
    }
  });
  it('never shows an expired timetable: PATH is unavailable instead', () => {
    const dec21 = Date.UTC(2026, 11, 21, 15) / 1000;
    const b = buildBoard([hob], { feeds: {}, pathLive: { ok: false }, pathSchedule: sched }, dec21, nameOf);
    expect(b[0]).toMatchObject({ status: 'unavailable', reason: 'path', groups: [] });
    const lastDay = Date.UTC(2026, 5, 1, 20) / 1000; // still valid on its last day, New York time
    expect(buildBoard([hob], { feeds: {}, pathLive: { ok: false }, pathSchedule: sched }, lastDay, nameOf)[0].source).toBe('scheduled');
  });
  it('says unavailable when PATH has neither live nor schedule', () => {
    expect(buildBoard([hob], { feeds: {}, pathLive: { ok: false } }, now, nameOf)[0].status).toBe('unavailable');
  });
});
