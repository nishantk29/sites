import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { northToSouth, nearestFirst, orderStations, orderStops, orderNote, orderLines, orderLinesNote, subwayRank } from '../../public/order.js';

const stations = JSON.parse(fs.readFileSync(new URL('../../public/data/stations.json', import.meta.url))).stations;
const BROOKLYN = { lat: 40.6906, lon: -73.9818 };

describe('station order', () => {
  it('north to south without a location', () => {
    const o = northToSouth(stations);
    expect(o).toHaveLength(stations.length);
    for (let i = 1; i < o.length; i++) expect(o[i - 1].lat).toBeGreaterThanOrEqual(o[i].lat);
  });
  it('is the same every time (ties broken by name)', () => {
    expect(northToSouth(stations).map((s) => s.id)).toEqual(northToSouth([...stations].reverse()).map((s) => s.id));
  });
  it('nearest first from a location, with distances', () => {
    const o = nearestFirst(stations, BROOKLYN);
    expect(o[0].s.name).toBe('DeKalb Av');
    for (let i = 1; i < o.length; i++) expect(o[i - 1].d).toBeLessThanOrEqual(o[i].d);
  });
  it('lists every station, subway, LIRR and PATH, once', () => {
    const o = orderStations(stations, null);
    expect(new Set(o.map((r) => r.s.id)).size).toBe(stations.length);
    expect(new Set(o.map((r) => r.s.sys))).toEqual(new Set(['subway', 'lirr', 'path']));
    expect(o.every((r) => r.d === null)).toBe(true);
  });
  it('keeps a saved station in its normal place (no pinning to the top)', () => {
    const plain = orderStations(stations, BROOKLYN);
    const o = orderStations(stations, BROOKLYN);
    expect(o.map((r) => r.s.id)).toEqual(plain.map((r) => r.s.id));
    const n = orderStations(stations, null).map((r) => r.s.id);
    expect(n).toEqual(northToSouth(stations).map((s) => s.id));
    expect(o[0].d).toBeLessThanOrEqual(o[1].d);
  });
  it('saved stops keep the order added without a location, nearest first with one', () => {
    const by = new Map(stations.map((s) => [s.id, s]));
    const ids = ['path:HOB', 'sub:127', 'lirr:237'];
    expect(orderStops(ids, by, null)).toEqual(ids);
    const near = orderStops(ids, by, BROOKLYN);
    expect(near).toHaveLength(3);
    expect(near[0]).toBe('path:HOB'); // from outside DeKalb Av, Hoboken is nearer than Times Sq or Penn Station
  });
  it('says which order is active, and why when it is the fallback', () => {
    expect(orderNote(BROOKLYN)).toMatch(/Nearest first/);
    expect(orderNote(null)).toMatch(/north to south/);
    expect(orderNote(null, 'Location is off.')).toMatch(/^Location is off\./);
  });
  it('orders lines by the nearest station on each line, nearest first', () => {
    const items = [
      { key: 'far', stations: [{ lat: 40.9, lon: -74.2 }] },
      { key: 'near', stations: [{ lat: 40.7, lon: -73.99 }, { lat: 40.9, lon: -74.2 }] },
    ];
    const o = orderLines(items, BROOKLYN);
    expect(o.map((x) => x.key)).toEqual(['near', 'far']);
    expect(o[0].d).toBeLessThan(o[1].d);
  });
  it('without a location, orders non-subway lines north to south by where they run', () => {
    const items = [
      { key: 'south', stations: [{ lat: 40.6, lon: -73.9 }] },
      { key: 'north', stations: [{ lat: 40.9, lon: -73.9 }] },
    ];
    expect(orderLines(items, null).map((x) => x.key)).toEqual(['north', 'south']);
    expect(orderLines(items, null)[0].d).toBeNull();
  });
  it('without a location, puts subway lines that share a trunk together', () => {
    const items = ['E', '4', 'A', '1', '6', 'C', '2'].map((key, i) => ({ key, rank: subwayRank(key), stations: [{ lat: 40.6 + i / 10, lon: -73.9 }] }));
    expect(orderLines(items, null).map((x) => x.key)).toEqual(['1', '2', '4', '6', 'A', 'C', 'E']);
  });
  it('says which line order is active', () => {
    expect(orderLinesNote(BROOKLYN)).toMatch(/Lines nearest first/);
    expect(orderLinesNote(null)).toMatch(/grouped by trunk/);
    expect(orderLinesNote(null, 'Location is off.')).toMatch(/^Location is off\./);
  });
});
