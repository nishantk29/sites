import { describe, it, expect, vi, afterEach } from 'vitest';
import { compactInfo, compactStatus } from '../../src/lib/bikes.js';
import { dockFeatures, nearestDocks, dockLine } from '../../public/bike-layer.js';
import { handoffLinks } from '../../public/handoff.js';
import worker from '../../src/worker.js';

// Made-up docks in the GBFS 2.3 shape (no real feed data is kept in the repo).
const INFO = { last_updated: 1797864608, ttl: 60, data: { stations: [
  { station_id: 'uuid-b', name: 'Test Pl & 2 Av', short_name: '6000.02', lat: 40.7301, lon: -73.9902, capacity: 20 },
  { station_id: 'uuid-a', name: 'Sample St & 1 Av', short_name: '6000.01', lat: 40.7299, lon: -73.9851, capacity: 30 },
  { station_id: 'uuid-x', name: 'No Place', short_name: '6000.03' },
] } };
const STATUS = { last_updated: 1797864667, ttl: 60, data: { stations: [
  { station_id: 'uuid-a', num_bikes_available: 7, num_ebikes_available: 2, num_docks_available: 21, is_installed: 1, is_renting: 1 },
  { station_id: 'uuid-b', num_bikes_available: 0, num_ebikes_available: 0, num_docks_available: 0, is_installed: 1, is_renting: 0 },
] } };

describe('bike share feed', () => {
  const info = compactInfo(INFO);
  it('keeps docks with a place, ordered by their kiosk number', () => {
    expect(info.v).toBe(compactInfo({ ...INFO, last_updated: 1 }).v); // a new timestamp alone is not a new list
    expect(info.v).not.toBe(compactInfo({ data: { stations: INFO.data.stations.slice(1) } }).v);
    expect(info.docks).toEqual([['6000.01', 'Sample St & 1 Av', -73.9851, 40.7299, 30], ['6000.02', 'Test Pl & 2 Av', -73.9902, 40.7301, 20]]);
    expect(info.ids).toEqual(['uuid-a', 'uuid-b']);
  });
  it('counts line up with the dock list: classic bikes, e-bikes, free docks, open', () => {
    expect(compactStatus(STATUS, info)).toEqual({ ts: 1797864667, v: info.v, s: [5, 2, 21, 1, 0, 0, 0, 0] });
  });
  it('a dock missing from the status file reads as closed', () => {
    expect(compactStatus({ data: { stations: [] } }, info).s).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });
  it('map points, nearest docks and the dock line', () => {
    const s = [5, 2, 21, 1, 0, 0, 0, 0];
    const f = dockFeatures(info.docks, s).features;
    expect(f[0].properties).toMatchObject({ id: '6000.01', n: 7, free: 21, open: 1 });
    const here = { lat: 40.7301, lon: -73.9900 };
    expect(nearestDocks(info.docks, s, here, 2).map((x) => x.d[0])).toEqual(['6000.02', '6000.01']);
    expect(nearestDocks(info.docks, s, here, 2, true).map((x) => x.d[0])).toEqual(['6000.01']);
    expect(dockLine(5, 1, 21, 1)).toBe('5 bikes, 1 e-bike, 21 free docks');
    expect(dockLine(1, 0, 1, 1)).toBe('1 bike, 0 e-bikes, 1 free dock');
    expect(dockLine(3, 3, 3, 0)).toBe('Not in service right now');
  });
});

describe('Open in… links', () => {
  const to = { lat: 40.752726, lon: -73.977229, name: 'Grand Central-42 St' };
  const from = { lat: 40.735736, lon: -73.990568, name: '14 St-Union Sq' };
  it('to a place, starting from the phone', () => {
    const l = Object.fromEntries(handoffLinks(to).map((x) => [x.id, x]));
    expect(l.citymapper.href).toBe('https://citymapper.com/directions?endcoord=40.75273%2C-73.97723&endname=Grand%20Central-42%20St');
    expect(l.transit.href).toBe('transit://directions?to=40.75273%2C-73.97723');
    expect(l.transit.fallback).toBe('https://transitapp.com/');
    expect(l.google.href).toBe('https://www.google.com/maps/dir/?api=1&destination=40.75273%2C-73.97723&travelmode=transit');
    expect(l.apple.href).toBe('https://maps.apple.com/?daddr=40.75273%2C-73.97723&dirflg=r');
    expect(l.moovit.href).toBe('moovit://directions?dest_lat=40.75273&dest_lon=-73.97723&dest_name=Grand%20Central-42%20St');
  });
  it('no start (null, as the page passes it) starts from the phone', () => {
    for (const l of handoffLinks(to, null)) expect(l.href).not.toMatch(/null|startcoord|origin=|saddr|from=|orig_/);
  });
  it('from here to there, with no tracking parameters', () => {
    const links = handoffLinks(to, from);
    expect(links.map((x) => x.name)).toEqual(['Citymapper', 'Transit', 'Google Maps', 'Apple Maps', 'Moovit']);
    const l = Object.fromEntries(links.map((x) => [x.id, x.href]));
    expect(l.citymapper).toContain('startcoord=40.73574%2C-73.99057&startname=14%20St-Union%20Sq&');
    expect(l.google).toContain('origin=40.73574%2C-73.99057');
    expect(l.apple).toContain('saddr=40.73574%2C-73.99057');
    expect(l.transit).toBe('transit://directions?from=40.73574%2C-73.99057&to=40.75273%2C-73.97723');
    expect(l.moovit).toContain('orig_lat=40.73574&orig_lon=-73.99057&orig_name=14%20St-Union%20Sq');
    for (const h of Object.values(l)) expect(h).not.toMatch(/utm_|partner_id|ref=/);
  });
});

describe('GET /api/bikes and /api/bikes/docks', () => {
  const store = new Map();
  globalThis.caches = { default: { match: async (r) => store.get(r.url)?.clone(), put: async (r, res) => { store.set(r.url, res); } } };
  const ctx = { waitUntil() {} };
  const env = { ASSETS: { fetch: async () => new Response('') } };
  afterEach(() => { vi.restoreAllMocks(); store.clear(); });
  const feed = async (u) => new Response(JSON.stringify(String(u).includes('station_information') ? INFO : STATUS));

  it('docks for an hour, counts for 30 s, aligned by version', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(feed);
    const docks = await worker.fetch(new Request('https://x.test/api/bikes/docks'), env, ctx);
    expect(docks.headers.get('cache-control')).toBe('public, max-age=3600');
    const d = await docks.json();
    const counts = await worker.fetch(new Request('https://x.test/api/bikes'), env, ctx);
    expect(counts.headers.get('cache-control')).toBe('public, max-age=30');
    const c = await counts.json();
    expect(c.v).toBe(d.v);
    expect(c.s.length).toBe(d.docks.length * 4);
  });
  it('an upstream failure is a 502 with a plain message, not a crash', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('', { status: 500 }));
    const r = await worker.fetch(new Request('https://x.test/api/bikes'), env, ctx);
    expect(r.status).toBe(502);
    expect((await r.json()).error).toBe('bike share could not load');
  });
});
