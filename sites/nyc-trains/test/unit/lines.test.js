import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { mergeOrder, buildLine } from '../../scripts/lines-lib.mjs';
import { PATH_LINE_BY_COLOR, lineKey } from '../../public/shared.js';
import worker from '../../src/worker.js';

const read = (f) => fs.readFileSync(new URL(`../../public/data/${f}`, import.meta.url));
const lines = JSON.parse(read('lines.json')).lines;
const stations = JSON.parse(read('stations.json')).stations;
const PREFIX = { subway: 'sub', lirr: 'lirr', path: 'path' };
const byId = new Map(stations.map((s) => [s.id, s]));
const line = (k) => lines.find((l) => l.key === k);
const all = (l) => l.segs.flatMap((g) => g.st.map((e) => e[0]));
const names = (l) => all(l).map((id) => byId.get(`${PREFIX[l.sys]}:${id}`).name);

describe('line data (public/data/lines.json)', () => {
  it('runs the F from Jamaica-179 St to Coney Island-Stillwell Av', () => {
    const n = names(line('F'));
    expect(n[0]).toBe('Jamaica-179 St');
    expect(n.at(-1)).toBe('Coney Island-Stillwell Av');
    expect(n.length).toBeGreaterThan(40);
  });
  it('knows every line the picker shows a bullet for', () => {
    for (const s of stations) for (const r of s.routes) {
      if (s.sys !== 'subway') continue;
      expect(all(line(r)), `${s.name} on ${r}`).toContain(s.id.slice(4));
    }
  });
  it('every station id in the live station list is on some line, and every line id is a real station', () => {
    const seen = new Set(lines.flatMap((l) => all(l).map((id) => `${PREFIX[l.sys]}:${id}`)));
    expect(stations.filter((s) => !seen.has(s.id)).map((s) => s.id)).toEqual([]);
    expect([...seen].filter((id) => !byId.has(id))).toEqual([]);
  });
  it('keeps the two DeKalb Avs apart: the L one and the B D N Q R W one', () => {
    const l = all(line('L')).map((id) => byId.get(`sub:${id}`)).find((s) => s.name === 'DeKalb Av');
    const r = all(line('R')).map((id) => byId.get(`sub:${id}`)).find((s) => s.name === 'DeKalb Av');
    expect(l.id).not.toBe(r.id);
    expect(Math.abs(l.lat - r.lat) + Math.abs(l.lon - r.lon)).toBeGreaterThan(0.005);
    expect(all(line('L'))).not.toContain(r.id.slice(4));
  });
  it('shows the A with its three branches', () => {
    const labels = line('A').segs.map((g) => g.label).join(' | ');
    for (const end of ['Far Rockaway-Mott Av', 'Ozone Park-Lefferts Blvd', 'Rockaway Park-Beach 116 St']) expect(labels).toContain(end);
    expect(names(line('A'))[0]).toBe('Inwood-207 St');
  });
  it('shows the 5 with its Dyre Av and Flatbush Av ends, and notes where it skips stops', () => {
    expect(line('5').segs.map((g) => g.label).join(' | ')).toMatch(/Dyre Av/);
    expect(line('5').segs.flatMap((g) => g.st).some((e) => e[1]?.length)).toBe(true);
  });
  it('orders LIRR branches out from the city, and PATH with its own key per line', () => {
    const b = names(line('lirr-babylon'));
    expect(b.at(-1)).toBe('Babylon');
    expect(b).toContain('Jamaica');
    expect(line('lirr-babylon').segs[0].label).toMatch(/^From /);
    expect(lines.filter((l) => l.sys === 'path').map((l) => l.key).sort()).toEqual(['path-hob-33', 'path-hob-wtc', 'path-jsq-33', 'path-nwk-wtc']);
  });
  it('PATH colours on a card map to the same line pages', () => {
    for (const l of lines.filter((x) => x.sys === 'path')) expect(PATH_LINE_BY_COLOR[l.color].key).toBe(l.key);
    expect(lineKey('subway', { id: '6X' })).toBe('6X');
    expect(lineKey('lirr', { short: 'Port Washington' })).toBe('lirr-port-washington');
    for (const l of lines.filter((x) => x.sys === 'lirr')) expect(l.key).toMatch(/^lirr-[a-z0-9-]+$/);
  });
  it('stays small on the wire', () => {
    expect(zlib.gzipSync(read('lines.json')).length).toBeLessThan(60_000);
    expect(read('lines.json').length).toBeLessThan(120_000);
  });
});

describe('line ordering', () => {
  const nameOf = (id) => id.toUpperCase();
  const lat = { a: 3, b: 2, c: 1, d: 0 };
  const build = (patterns, extra = {}) => buildLine({ patterns, nameOf, latOf: (id) => lat[id] ?? 0, ...extra });
  it('puts a branch next to its junction', () => {
    expect(mergeOrder([['a', 'b', 'c', 'd'], ['a', 'b', 'x', 'y']])).toEqual(['a', 'b', 'x', 'y', 'c', 'd']);
  });
  it('shows the northern end first and ignores a short turn', () => {
    const r = build([{ seq: ['d', 'c', 'b', 'a'], n: 50 }, { seq: ['c', 'b'], n: 10 }]);
    expect(r.segs.flatMap((g) => g.st.map((e) => e[0]))).toEqual(['a', 'b', 'c', 'd']);
    expect(r.segs).toHaveLength(1);
  });
  it('labels a branch by its end station and marks stops only some trains make', () => {
    const r = build([{ seq: ['a', 'b', 'c', 'd'], n: 50 }, { seq: ['a', 'b', 'x', 'y'], n: 50 }]);
    expect(r.segs.map((g) => g.label)).toEqual(['', 'Y branch', 'D branch']);
    const s = build([{ seq: ['a', 'b', 'c', 'd'], n: 60 }, { seq: ['a', 'c', 'd'], n: 40 }]);
    expect(s.segs[0].st.find((e) => e[0] === 'b')[2]).toBe(1);
  });
});

describe('/line/<key> in the Worker', () => {
  const seen = [];
  const env = { ASSETS: { fetch: async (req) => { seen.push(new URL(req.url).pathname); return new Response('x'); } } };
  const get = (p) => worker.fetch(new Request(`https://example.test${p}`), env, { waitUntil() {} });
  it('serves the line page for a known line and the shared 404 for an unknown one', async () => {
    seen.length = 0;
    await get('/line/F'); await get('/line/lirr-babylon/'); await get('/line/nope'); await get('/line/%E0%A4%A');
    expect(seen).toEqual(['/line', '/line', '/no-such-page', '/no-such-page']);
  });
});
