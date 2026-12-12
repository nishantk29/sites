import { describe, it, expect } from 'vitest';
import { RANKS, rankOf, stationFeatures, shapeFeatures, openBounds, cityBounds, atLeast, matchStations, nearestPx, isDark, STYLES, MIN_SPAN_M } from '../../public/mapgeo.js';
import { distanceM } from '../../public/map.js';

const st = (id, name, sys, lon, lat, routes = []) => ({ id, name, sys, lon, lat, routes, feeds: [] });
const subway = st('a', 'Times Sq', 'subway', -73.987, 40.755, ['1', '2', '3', '7', 'N', 'Q', 'R', 'W']);
const quiet = st('b', 'Dyre Av', 'subway', -73.85, 40.88, ['5']);
const lirrHub = st('c', 'Jamaica', 'lirr', -73.8, 40.7, []);
const pathStop = st('d', 'Newark', 'path', -74.16, 40.735, []);
const all = [subway, quiet, lirrHub, pathStop];

describe('map styles and theme', () => {
  it('uses the OpenFreeMap positron and dark styles', () => {
    expect(STYLES.light).toBe('https://tiles.openfreemap.org/styles/positron');
    expect(STYLES.dark).toBe('https://tiles.openfreemap.org/styles/dark');
  });
  it('follows the page theme first, then the system', () => {
    expect(isDark('dark', false)).toBe(true);
    expect(isDark('light', true)).toBe(false);
    expect(isDark(null, true)).toBe(true);
    expect(isDark(undefined, false)).toBe(false);
  });
});

describe('label importance', () => {
  it('ranks saved and selected stations first, then big interchanges, then quiet stops', () => {
    expect(rankOf(quiet, { saved: true })).toBe(4);
    expect(rankOf(quiet, { selected: true })).toBe(4);
    expect(rankOf(subway)).toBe(3);
    expect(rankOf(quiet)).toBe(0);
    expect(rankOf(lirrHub)).toBe(3);
    expect(rankOf(pathStop)).toBe(2);
  });
  it('gives the saved and selected stations the earliest label zoom', () => {
    const minzoom = Object.fromEntries(RANKS.map((r) => [r.rank, r.minzoom]));
    expect(minzoom[4]).toBe(0);
    expect(minzoom[0]).toBeGreaterThan(minzoom[1]);
  });
});

describe('station and line features', () => {
  const fc = stationFeatures(all, { saved: (id) => id === 'b', selected: 'a', color: (s) => (s.sys === 'subway' ? 'EE352E' : '0039A6') });
  it('makes one point per station with its colour, rank and state flags', () => {
    expect(fc.features).toHaveLength(4);
    const p = (id) => fc.features.find((f) => f.properties.id === id).properties;
    expect(p('b')).toMatchObject({ saved: 1, sel: 0, rank: 4, color: '#EE352E' });
    expect(p('a')).toMatchObject({ saved: 0, sel: 1, big: 1, sys: 'subway' });
    expect(p('c').color).toBe('#0039A6');
  });
  it('turns shapes into coloured line features and drops one-point shapes', () => {
    const fc2 = shapeFeatures([{ c: 'EE352E', pts: [[-74, 40.7], [-73.9, 40.8]] }, { c: '00933C', pts: [[-74, 40.7]] }]);
    expect(fc2.features).toHaveLength(1);
    expect(fc2.features[0]).toMatchObject({ geometry: { type: 'LineString' }, properties: { color: '#EE352E' } });
  });
});

describe('where the map opens', () => {
  it('opens on the saved stops, never tighter than the minimum span', () => {
    const [[w, s], [e, n]] = openBounds(all, ['a']);
    expect(distanceM(s, w, s, e)).toBeGreaterThanOrEqual(MIN_SPAN_M * 0.99);
    expect(distanceM(s, w, n, w)).toBeGreaterThanOrEqual(MIN_SPAN_M * 0.99);
    expect(w).toBeLessThan(-73.987);
    expect(e).toBeGreaterThan(-73.987);
  });
  it('spans two saved stops that are far apart', () => {
    const b = openBounds(all, ['a', 'b']);
    expect(b[0][0]).toBeLessThanOrEqual(-73.987);
    expect(b[1][0]).toBeGreaterThanOrEqual(-73.85);
  });
  it('opens on the city without saved stops, leaving out Long Island rail', () => {
    const b = cityBounds(all);
    expect(b[0][0]).toBeGreaterThan(-74.2);
    expect(b[1][0]).toBeLessThan(-73.85 + 0.0001);
  });
  it('grows a box around its middle until it is wide enough', () => {
    const b = atLeast([[-74, 40.7], [-74, 40.7]]);
    expect(b[1][1] - b[0][1]).toBeGreaterThan(0);
    expect(distanceM(40.7, b[0][0], 40.7, b[1][0])).toBeGreaterThanOrEqual(MIN_SPAN_M * 0.99);
  });
});

describe('find a station', () => {
  it('matches every word in any order, ignoring case and punctuation', () => {
    expect(matchStations(all, 'sq times').map((s) => s.id)).toEqual(['a']);
    expect(matchStations(all, 'DYRE').map((s) => s.id)).toEqual(['b']);
  });
  it('finds nothing for an empty or unknown query', () => {
    expect(matchStations(all, '   ')).toEqual([]);
    expect(matchStations(all, 'zzz')).toEqual([]);
  });
});

describe('tap target', () => {
  it('picks the nearest station within reach, or none', () => {
    const pts = [{ id: 'a', x: 100, y: 100 }, { id: 'b', x: 130, y: 100 }];
    expect(nearestPx(pts, 118, 100, 22).id).toBe('b');
    expect(nearestPx(pts, 300, 300, 22)).toBeNull();
  });
});
