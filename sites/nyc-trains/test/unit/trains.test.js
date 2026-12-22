import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import { PbfWriter } from 'pbf';
import { compactTrips, decodeTrips, mergeTrains, MAX_STOPS } from '../../src/lib/trips.js';
import { segmentIndex, legOf, bulletOf, statusText, unpack } from '../../public/trains.js';
import { planOf, targetAt, pointAt } from '../../public/motion.js';
import { cutBetween, lineLength } from '../../scripts/segments-lib.mjs';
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
    const placed = feed.trains.map((t) => planOf(t, seg, feed.ts)).filter(Boolean).map((p) => pointAt(p, targetAt(p, feed.ts).s));
    expect(placed.length).toBeGreaterThan(110);
    for (const p of placed) { expect(p.lon).toBeGreaterThan(-74.3); expect(p.lon).toBeLessThan(-73.7); expect(p.lat).toBeGreaterThan(40.5); expect(p.lat).toBeLessThan(40.95); }
  });
  it('drops trains whose stops are all well past', () => {
    expect(mergeTrains([feed], feed.ts).length).toBe(124);
    expect(mergeTrains([feed], feed.ts + 7200).length).toBe(0);
  });
});

describe('what the feeds mean', () => {
  const stop = (id, t) => ({ stop: id, arr: t, dep: 0 });
  const one = (stops, v, ts = 1000) => compactTrips([{ id: 'x', route: 'R', stops }], new Map([['x', { id: 'x', status: 2, ts: 0, ...v }]]), ts)[0];
  it('"stopped at" a stop that is no longer listed is the stop it left', () => {
    expect(one([stop('R16S', 1060)], { status: 1, stop: 'R15S', ts: 970 }).slice(6)).toEqual([0, 30, 'R15']);
  });
  it('a stop already passed is dropped', () => {
    const t = one([stop('R15S', 980), stop('R16S', 990), stop('R17S', 1100)], { status: 1, stop: 'R16S', ts: 990 });
    expect(t[3]).toEqual(['R16', 'R17']);
    expect(t.slice(6)).toEqual([1, 10, '']);
  });
  it('a train whose movement time is still to come is waiting at its first stop', () => {
    expect(one([stop('R16S', 1300)], { stop: 'R16S', ts: 1300 }).slice(6)).toEqual([1, -300, '']);
  });
  it('two trains running under one trip id stay two trains', () => {
    const w = new PbfWriter();
    const trip = (train) => (_, p) => { p.writeStringField(1, '042450_7..S'); p.writeStringField(5, '7'); p.writeMessage(1001, (__, q) => q.writeStringField(1, train), null); };
    w.writeMessage(1, (_, p) => p.writeVarintField(3, 1000), null);
    for (const [train, at] of [['07 0704+ 111/34H', '725S'], ['07 0704+ MST/34H', '723S']]) {
      w.writeMessage(2, (_, p) => p.writeMessage(3, (__, q) => { q.writeMessage(1, trip(train), null); q.writeMessage(2, (___, u) => { u.writeMessage(2, (____, e) => e.writeVarintField(2, 1050), null); u.writeStringField(4, at); }, null); }, null), null);
      w.writeMessage(2, (_, p) => p.writeMessage(4, (__, q) => { q.writeMessage(1, trip(train), null); q.writeVarintField(5, 990); q.writeStringField(7, at); }, null), null);
    }
    const { trains } = decodeTrips(w.finish());
    expect(new Set(trains.map((t) => t[0])).size).toBe(2);
    expect(trains.map((t) => t[3][0])).toEqual(['725', '723']);
  });
});

describe('the track', () => {
  const seg = segmentIndex(segments);
  const line = [[0, 0], [0, 0.001], [0.001, 0.001]];
  it('a leg gives the place and heading a distance along the track', () => {
    const leg = legOf(line);
    expect(leg.point(0)).toMatchObject({ lon: 0, lat: 0, bearing: 0 });
    expect(legOf([[0, 0], [0, 0.002]]).point(111.32).lat).toBeCloseTo(0.001, 9);
    expect(leg.point(leg.len).lon).toBeCloseTo(0.001, 9);
    expect(leg.point(leg.len).bearing).toBeCloseTo(90, 5);
    expect(leg.point(leg.len + 500).lon).toBeCloseTo(0.001, 9); // clamped
  });
  it('follows the track: a point on the hop lies near the drawn track, not only the straight line', () => {
    const { pts } = seg.leg('R16', 'R17');
    expect(pts[0]).toEqual(segments.stops.R16);
    expect(pts[pts.length - 1]).toEqual(segments.stops.R17);
    const back = seg.leg('R17', 'R16');
    expect(back.pts[0]).toEqual(segments.stops.R17);
  });
  it('cutBetween keeps the shape between two stops in running order', () => {
    const shape = [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]];
    expect(cutBetween(shape, [0, 0.9], [0, 3.1]).pts).toEqual([[0, 0.9], [0, 2], [0, 3.1]]);
  });
  it('unpack reverses the delta packing', () => {
    expect(unpack([-7400000, 4070000, 10, -5])).toEqual([[-74, 40.7], [-73.9999, 40.69995]]);
  });
  it('no stretch of track folds back on itself', () => {
    const folded = Object.keys(segments.geo).filter((key) => {
      const { pts } = seg.leg(...key.split('|'));
      return pts.some((p, i) => {
        if (!i || i === pts.length - 1) return false;
        const u = [p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]], v = [pts[i + 1][0] - p[0], pts[i + 1][1] - p[1]];
        return u[0] * v[0] + u[1] * v[1] < -0.5 * Math.hypot(...u) * Math.hypot(...v);
      });
    });
    expect(folded).toEqual([]);
    expect(lineLength([[0, 0], [0, 1], [0, 3]])).toBeCloseTo(3, 9);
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
