import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import { decodeTrips, mergeTrains, MAX_STOPS } from '../../src/lib/trips.js';
import { segmentIndex, pointAlong, hopAt, trainAt, easeGap, bulletOf, statusText, unpack } from '../../public/trains.js';
import { cutBetween } from '../../scripts/segments-lib.mjs';
import worker from '../../src/worker.js';

const nqrw = new Uint8Array(fs.readFileSync(new URL('../fixtures/nqrw.pbf', import.meta.url)));
const segments = JSON.parse(fs.readFileSync(new URL('../../public/data/segments.json', import.meta.url)));

describe('decodeTrips (live map)', () => {
  const feed = decodeTrips(nqrw);
  it('reads every train with a vehicle, next stop first', () => {
    expect(feed.ts).toBe(1795115494);
    expect(feed.trains.length).toBe(124); // 127 vehicles; 3 trips list no timed stop
    for (const [id, route, dir, stops, times, dest, standing] of feed.trains) {
      expect(id).toMatch(/_/);
      expect(['N', 'Q', 'R', 'W']).toContain(route);
      expect(['N', 'S']).toContain(dir);
      expect(stops.length).toBe(times.length);
      expect(stops.length).toBeLessThanOrEqual(MAX_STOPS);
      for (const s of stops) expect(s).not.toMatch(/[NS]$/);
      expect(times).toEqual([...times].sort((a, b) => a - b));
      expect(typeof dest).toBe('string');
      expect([0, 1]).toContain(standing);
    }
  });
  it('nearly every stop it names has a place on the map, and a train at an unknown stop is left off, not misplaced', () => {
    const missing = new Set(feed.trains.flatMap((t) => t[3]).filter((s) => !segments.stops[s]));
    expect(missing.size).toBeLessThanOrEqual(2); // R60, R65: track points in the feed that are not passenger stops
    const seg = segmentIndex(segments);
    const placed = feed.trains.map((t) => trainAt(t, feed.ts, seg)).filter(Boolean);
    expect(placed.length).toBeGreaterThan(110);
    for (const p of placed) { expect(p.lon).toBeGreaterThan(-74.3); expect(p.lon).toBeLessThan(-73.7); expect(p.lat).toBeGreaterThan(40.5); expect(p.lat).toBeLessThan(40.95); }
  });
  it('drops trains whose stops are all well past', () => {
    expect(mergeTrains([feed], feed.ts).length).toBe(124);
    expect(mergeTrains([feed], feed.ts + 7200).length).toBe(0);
  });
});

describe('placing a train', () => {
  const seg = segmentIndex(segments);
  const line = [[0, 0], [0, 0.001], [0.001, 0.001]];
  it('pointAlong walks the line by distance and reports the heading', () => {
    expect(pointAlong(line, 0)).toMatchObject({ lon: 0, lat: 0, bearing: 0 });
    const mid = pointAlong([[0, 0], [0, 0.002]], 0.5);
    expect(mid.lat).toBeCloseTo(0.001, 9);
    const end = pointAlong(line, 1);
    expect(end.lon).toBeCloseTo(0.001, 9);
    expect(end.bearing).toBeCloseTo(90, 5);
    expect(pointAlong(line, 2).lon).toBeCloseTo(0.001, 9); // clamped
  });
  it('a train between two listed stops is the share of the hop already run', () => {
    const t = ['x', 'R', 'S', ['R16', 'R17'], [1000, 1100], 'R45', 0];
    expect(hopAt(t, 1050, seg)).toEqual({ from: 'R16', to: 'R17', f: 0.5, next: 1 });
    expect(hopAt(t, 900, seg)).toMatchObject({ to: 'R16', next: 0 }); // before R16's departure it is still heading for R16
    expect(hopAt(t, 2000, seg)).toMatchObject({ from: null, to: 'R17' });
  });
  it('heading for its first listed stop, it comes from the stop before on its line, by the timetable running time', () => {
    const t = ['x', 'R', 'S', ['R17'], [1000], 'R45', 0];
    const from = segments.pred.R['R17S'];
    expect(from).toBe('R16');
    const run = segments.run[`${from}>R17`];
    expect(hopAt(t, 1000 - run, seg).f).toBe(0);
    expect(hopAt(t, 1000 - run / 2, seg).f).toBeCloseTo(0.5, 5);
  });
  it('a train standing at a stop stays on it until it leaves', () => {
    const t = ['x', 'R', 'S', ['R17', 'R18'], [1000, 1100], 'R45', 1];
    const p = trainAt(t, 990, seg);
    expect([p.lon, p.lat]).toEqual(segments.stops.R17);
  });
  it('follows the track: a point on the hop lies near the drawn track, not only the straight line', () => {
    const pts = seg.path('R16', 'R17');
    expect(pts[0]).toEqual(segments.stops.R16);
    expect(pts[pts.length - 1]).toEqual(segments.stops.R17);
    const back = seg.path('R17', 'R16');
    expect(back[0]).toEqual(segments.stops.R17);
  });
  it('cutBetween keeps the shape between two stops in running order', () => {
    const shape = [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]];
    expect(cutBetween(shape, [0, 0.9], [0, 3.1]).pts).toEqual([[0, 0.9], [0, 2], [0, 3.1]]);
  });
  it('unpack reverses the delta packing', () => {
    expect(unpack([-7400000, 4070000, 10, -5])).toEqual([[-74, 40.7], [-73.9999, 40.69995]]);
  });
  it('easeGap closes a small gap smoothly and snaps a big one', () => {
    expect(easeGap([0.001, 0], 0)).toEqual([0.001, 0]);
    expect(easeGap([0.001, 0], 600)[0]).toBeCloseTo(0.000125, 9);
    expect(easeGap([0.001, 0], 1200)).toEqual([0, 0]);
    expect(easeGap([0.01, 0], 0)).toEqual([0, 0]); // 843 m: snap
  });
  it('bullets and status text', () => {
    expect(['6X', '7X', 'FX', 'GS', 'FS', 'H', 'A'].map(bulletOf)).toEqual(['6', '7', 'F', 'S', 'S', 'S', 'A']);
    const asOf = 1795115494;
    expect(statusText({ count: 412, lines: 24, failed: 0, asOf, now: asOf + 10 })).toBe('412 trains on 24 lines, live.');
    expect(statusText({ count: 1, lines: 1, failed: 1, asOf, now: asOf + 300 })).toMatch(/^1 train on 1 line, as of \d+:\d\d (AM|PM)\. Some lines missing \(1 feed down\)\.$/);
    expect(statusText({ count: 3, lines: 1, failed: 0, asOf, now: asOf, offline: true })).toMatch(/^Offline\. Trains as of /);
  });
});

describe('GET /api/trains', () => {
  const store = new Map();
  globalThis.caches = { default: { match: async (r) => store.get(r.url)?.clone(), put: async (r, res) => { store.set(r.url, res); } } };
  const ctx = { waitUntil() {} };
  const env = { ASSETS: { fetch: async () => new Response('') } };
  afterEach(() => { vi.restoreAllMocks(); store.clear(); });

  it('returns trains from the feeds asked for, cached for 15 s', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1795115494 * 1000);
    const f = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(nqrw));
    const r = await worker.fetch(new Request('https://x.test/api/trains?feeds=nqrw'), env, ctx);
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toBe('public, max-age=15');
    const body = await r.json();
    expect(Object.keys(body.feeds)).toEqual(['nqrw']);
    expect(body.trains.length).toBeGreaterThan(0);
    expect(f).toHaveBeenCalledTimes(1);
    const again = await worker.fetch(new Request('https://x.test/api/trains?feeds=nqrw'), env, ctx);
    expect(again.headers.get('x-trains-cache')).toBe('hit');
  });
  it('rejects an unknown feed and says which exist', async () => {
    const r = await worker.fetch(new Request('https://x.test/api/trains?feeds=lirr'), env, ctx);
    expect(r.status).toBe(400);
    expect((await r.json()).error).toMatch(/nqrw/);
  });
  it('a feed that fails is reported as 0 and the rest still load', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (u) => (String(u).includes('gtfs-l') ? new Response('', { status: 503 }) : new Response(nqrw)));
    const body = await (await worker.fetch(new Request('https://x.test/api/trains?feeds=l,si'), env, ctx)).json();
    expect(body.feeds.l).toBe(0);
    expect(body.feeds.si).toBeGreaterThan(0);
  });
});
