import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { nearbyStations, distanceM, distanceText, unpack, makeView, spread, scaleBar, mapSvg, W, H } from '../../public/map.js';
import { simplify, pack, unpack as unpackScript, dedupe } from '../../scripts/shapes-lib.mjs';

const read = (f) => fs.readFileSync(new URL(`../../public/data/${f}`, import.meta.url));
const stations = JSON.parse(read('stations.json')).stations;
const shapes = JSON.parse(read('shapes.json')).shapes;

describe('nearby stations', () => {
  const brooklyn = nearbyStations(stations, 40.6906, -73.9818); // outside DeKalb Av (B D N Q R W)
  it('puts DeKalb Av (the B D N Q R W one, not the L one) first', () => {
    expect(brooklyn[0].s.name).toBe('DeKalb Av');
    expect(brooklyn[0].s.routes).toContain('Q');
    expect(brooklyn[0].d).toBeLessThan(150);
    expect(brooklyn.filter((x) => x.s.name === 'DeKalb Av')).toHaveLength(1);
  });
  it('is sorted by distance, capped per system, and includes LIRR and PATH only when close', () => {
    expect(brooklyn.map((x) => x.d)).toEqual([...brooklyn.map((x) => x.d)].sort((a, b) => a - b));
    expect(brooklyn.filter((x) => x.s.sys === 'subway').length).toBeLessThanOrEqual(5);
    expect(brooklyn.some((x) => x.s.name === 'Atlantic Terminal')).toBe(true);
  });
  it('finds nothing in the middle of the ocean', () => {
    expect(nearbyStations(stations, 39.0, -68.0)).toEqual([]);
  });
  it('measures and words distances', () => {
    expect(Math.round(distanceM(40.7484, -73.9857, 40.7580, -73.9855))).toBeGreaterThan(1000);
    expect(distanceText(60)).toBe('200 ft');
    expect(distanceText(1609)).toBe('1.0 mi');
  });
});

describe('line drawings (public/data/shapes.json)', () => {
  it('is small on the wire', () => {
    expect(zlib.gzipSync(read('shapes.json')).length).toBeLessThan(60_000);
  });
  it('decodes to points in the New York area, in every system', () => {
    expect(new Set(shapes.map((s) => s.sys))).toEqual(new Set(['subway', 'lirr', 'path']));
    for (const s of shapes) for (const [lon, lat] of unpack(s.p)) { expect(lat).toBeGreaterThan(40.4); expect(lat).toBeLessThan(41.4); expect(lon).toBeGreaterThan(-74.4); expect(lon).toBeLessThan(-71.8); }
    expect(shapes.every((s) => /^[0-9A-F]{6}$/.test(s.c))).toBe(true);
  });
  it('round-trips through pack and unpack', () => {
    const pts = [[-73.98182, 40.69064], [-73.9811, 40.6921], [-73.97, 40.7]];
    expect(unpackScript(pack(pts))).toEqual(pts);
    expect(unpack(pack(pts))).toEqual(pts);
  });
  it('simplifies a straight run and keeps a corner; shared track is kept once', () => {
    const line = [[0, 40], [0.0005, 40], [0.001, 40], [0.001, 40.001]];
    expect(simplify(line, 5)).toEqual([[0, 40], [0.001, 40], [0.001, 40.001]]);
    const a = { pts: [[-73.99, 40.7], [-73.98, 40.7]] };
    expect(dedupe([a, { pts: [[-73.99, 40.7], [-73.98, 40.7]] }, { pts: [[-73.99, 40.71], [-73.98, 40.71]] }])).toHaveLength(2);
  });
});

describe('the map drawing', () => {
  it('frames points, keeps north up and never draws two markers on top of each other', () => {
    const v = makeView([[-73.99, 40.69], [-73.97, 40.71]]);
    expect(v.y([-73.98, 40.71])).toBeLessThan(v.y([-73.98, 40.69]));
    expect(v.x([-73.97, 40.7])).toBeGreaterThan(v.x([-73.99, 40.7]));
    const p = spread([{ x: 100, y: 100 }, { x: 102, y: 100 }, { x: 101, y: 101 }]);
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) expect(Math.hypot(p[i].x - p[j].x, p[i].y - p[j].y)).toBeGreaterThan(20);
    expect(scaleBar(5).label).toMatch(/mi|ft/);
  });
  it('numbers each station and puts a station that is far away on the edge', () => {
    const items = nearbyStations(stations, 40.6906, -73.9818).map((x, i) => ({ ...x, n: i + 1 }));
    const svg = mapSvg(items, { lat: 40.6906, lon: -73.9818 }, null);
    expect((svg.match(/<g class="mk[ "]/g) || []).length).toBe(items.length);
    expect(svg).toContain('class="you"');
    const near6 = Array.from({ length: 6 }, (_, i) => ({ s: { id: `n${i}`, sys: 'subway', lat: 40.69 + i * 0.0005, lon: -73.98 }, n: i + 1 }));
    const far = [...near6, { s: { id: 'far', sys: 'path', lat: 40.9, lon: -73.5 }, n: 7 }];
    expect(mapSvg(far, { lat: 40.69, lon: -73.98 }, null)).toMatch(/mk off" data-id="far"/);
  });
  it('fits the frame', () => { expect([W, H]).toEqual([320, 280]); });
});
