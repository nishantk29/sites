import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { northToSouth, nearestFirst, orderStations, orderStops, orderNote } from '../../public/order.js';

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
    const o = orderStations(stations, null, []);
    expect(new Set(o.map((r) => r.s.id)).size).toBe(stations.length);
    expect(new Set(o.map((r) => r.s.sys))).toEqual(new Set(['subway', 'lirr', 'path']));
    expect(o.every((r) => r.d === null)).toBe(true);
  });
  it('pins saved stations first, in the active order', () => {
    const saved = ['path:HOB', 'sub:127'];
    const o = orderStations(stations, BROOKLYN, saved);
    expect(o.slice(0, 2).map((r) => r.s.id).sort()).toEqual([...saved].sort());
    expect(o[0].d).toBeLessThanOrEqual(o[1].d);
    expect(o[2].s.id).not.toBe(o[0].s.id);
    const rest = o.slice(2);
    for (let i = 1; i < rest.length; i++) expect(rest[i - 1].d).toBeLessThanOrEqual(rest[i].d);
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
});
