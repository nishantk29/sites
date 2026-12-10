// Regression tests for the 2026-12-10 behaviour audit (T1-T7 in the PR).
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import worker from '../../src/worker.js';
import { arrivalsFor, subwayDir } from '../../src/lib/arrivals.js';
import { buildBoard, pathRowUsable } from '../../src/lib/board.js';
import { parseRidepath } from '../../src/lib/path.js';
import { readableOn, contrast } from '../../public/contrast.js';
import names from '../../src/data/stop-names.json' with { type: 'json' };
import routes from '../../public/data/routes.json' with { type: 'json' };
import fs from 'node:fs';

const nameOf = (id, sys) => names[sys]?.[id] || '';
const hob = { id: 'path:HOB', sys: 'path', code: 'HOB', feeds: ['path'] };
const sched = { HOB: { validFrom: '20250522', validTo: '20990101', days: { weekday: [], saturday: [], sunday: [] } } };

describe('T1: an unknown saved stop no longer blanks the board', () => {
  const store = new Map();
  beforeAll(() => {
    vi.stubGlobal('caches', { default: { match: async (r) => store.get(r.url), put: async (r, res) => { store.set(r.url, res); } } });
  });
  afterAll(() => vi.unstubAllGlobals());
  it('/api/board answers 200 with an "unknown" card instead of a 400 for the whole request', async () => {
    const env = { ASSETS: { fetch: async () => new Response('{}', { status: 404 }) } };
    const r = await worker.fetch(new Request('https://x.test/api/board?ids=sub:ZZZ'), env, { waitUntil() {} });
    expect(r.status).toBe(200);
    const body = await r.json();
    expect(body.stations).toEqual([{ id: 'sub:ZZZ', status: 'unavailable', reason: 'unknown', groups: [] }]);
  });
  it('buildBoard keeps the known stations alongside the unknown one', () => {
    const b = buildBoard([hob, undefined], { feeds: {}, pathLive: { ok: false }, pathSchedule: sched }, 1000, nameOf, undefined, ['path:HOB', 'sub:ZZZ']);
    expect(b[0]).toMatchObject({ id: 'path:HOB', status: 'ok', source: 'scheduled' });
    expect(b[1]).toMatchObject({ id: 'sub:ZZZ', status: 'unavailable', reason: 'unknown' });
  });
  it('the page has a message for it that does not blame the connection', () => {
    const app = fs.readFileSync(new URL('../../public/app.js', import.meta.url), 'utf8');
    expect(app).toMatch(/reason === 'unknown'/);
    expect(app).toMatch(/no longer in our station list/);
    expect(app).toMatch(/The arrivals service had a problem/);
  });
});

describe('T2: PATH falls back to the timetable when the live row is empty or untimed', () => {
  const now = 1_800_000_000;
  const at = new Date((now - 30) * 1000).toISOString();
  it('an empty live row uses the timetable', () => {
    const live = parseRidepath({ results: [{ consideredStation: 'HOB', destinations: [] }] }, now);
    expect(pathRowUsable(live.HOB, now)).toBe(false);
    const b = buildBoard([hob], { feeds: {}, pathLive: { ok: true, data: live }, pathSchedule: sched }, now, nameOf);
    expect(b[0].source).toBe('scheduled');
  });
  it('a row with no lastUpdated uses the timetable', () => {
    const live = parseRidepath({ results: [{ consideredStation: 'HOB', destinations: [{ label: 'ToNY', messages: [{ headSign: '33rd Street', secondsToArrival: '120', lineColor: '4D92FB' }] }] }] }, now);
    expect(live.HOB.updated).toBe(0);
    expect(buildBoard([hob], { feeds: {}, pathLive: { ok: true, data: live }, pathSchedule: sched }, now, nameOf)[0].source).toBe('scheduled');
  });
  it('a timed row with trains stays live', () => {
    const live = parseRidepath({ results: [{ consideredStation: 'HOB', destinations: [{ label: 'ToNY', messages: [{ headSign: '33rd Street', secondsToArrival: '120', lineColor: '4D92FB', lastUpdated: at }] }] }] }, now);
    expect(buildBoard([hob], { feeds: {}, pathLive: { ok: true, data: live }, pathSchedule: sched }, now, nameOf)[0].source).toBe('live');
  });
});

describe('T3: crosstown and shuttle lines get their own direction names', () => {
  it('maps the 7, L, G and shuttles away from Uptown/Downtown', () => {
    expect(subwayDir('7', 'N')).toEqual({ dir: '7N', dirLabel: 'To Flushing' });
    expect(subwayDir('7X', 'S')).toEqual({ dir: '7S', dirLabel: 'To Manhattan' });
    expect(subwayDir('GS', 'N').dirLabel).toBe('To Times Sq');
    expect(subwayDir('L', 'S').dirLabel).toBe('To Canarsie');
    expect(subwayDir('G', 'N').dirLabel).toBe('To Queens');
    expect(subwayDir('4', 'N')).toEqual({ dir: 'N', dirLabel: 'Uptown' });
  });
  it('Grand Central splits the 7 and the shuttle from the Lexington Av trains', () => {
    const gc = { sys: 'subway', stopIds: ['631', '723', '901'] };
    const feed = { ts: 1000, arrivals: { '631N': [['4', 1100, '401N']], '723N': [['7', 1100, '701N']], '723S': [['7', 1200, '726S']], '901N': [['GS', 1100, '902N']] } };
    const g = arrivalsFor([feed], gc, 1000, nameOf);
    expect(g.find((x) => x.route === '4').dirLabel).toBe('Uptown');
    expect(g.find((x) => x.route === '7' && x.dir === '7N').dirLabel).toBe('To Flushing');
    expect(g.find((x) => x.route === '7' && x.dir === '7S').dirLabel).toBe('To Manhattan');
    expect(g.find((x) => x.route === 'GS').dirLabel).toBe('To Times Sq');
  });
});

describe('T4: LIRR trains are split west and east', () => {
  it('uses the last stop\'s longitude against the station\'s', () => {
    const jamaica = { sys: 'lirr', stopIds: ['102'], lon: -73.808 };
    const lon = { 237: -73.993, 27: -73.257 }; // Penn Station, Babylon
    const feed = { ts: 1000, arrivals: { 102: [['1', 1100, '237'], ['1', 1200, '27']] } };
    const g = arrivalsFor([feed], jamaica, 1000, nameOf, (id) => lon[id]);
    expect(g.find((x) => x.headsign === nameOf('237', 'lirr'))).toMatchObject({ dir: 'W', dirLabel: 'Westbound' });
    expect(g.find((x) => x.headsign === nameOf('27', 'lirr'))).toMatchObject({ dir: 'E', dirLabel: 'Eastbound' });
  });
  it('the page shows LIRR direction headers and caps each direction', () => {
    const app = fs.readFileSync(new URL('../../public/app.js', import.meta.url), 'utf8');
    expect(app).not.toMatch(/sys === 'lirr' \|\| !label/);
    expect(app).toMatch(/LIRR_ROWS = 6/);
  });
});

describe('T5: reused PATH data is re-aged to the request time', () => {
  it('the worker keeps the raw feed in memory, not a parse tied to an older clock', () => {
    const src = fs.readFileSync(new URL('../../src/worker.js', import.meta.url), 'utf8');
    expect(src).toMatch(/return parseRidepath\(m\.raw, now\)/);
    expect(src).toMatch(/mem\.set\('path', \{ at: Date\.now\(\), raw \}\)/);
  });
});

describe('T7: a failed station list is retried and said so', () => {
  it('retries with backoff and the picker explains it', () => {
    const app = fs.readFileSync(new URL('../../public/app.js', import.meta.url), 'utf8');
    expect(app).toMatch(/setTimeout\(\(\) => loadStations\(attempt \+ 1\)/);
    expect(app).toMatch(/Couldn’t load the station list/);
  });
});

describe('Line bullets meet 4.5:1 contrast', () => {
  it('every route colour gets readable text', () => {
    for (const r of routes.routes) {
      const fg = readableOn(r.color, r.text || 'FFFFFF');
      expect(contrast(r.color, fg), `${r.sys}:${r.id}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('keeps the brand text colour when it already passes', () => {
    expect(readableOn('0062CF', 'FFFFFF')).toBe('FFFFFF');
    expect(readableOn('7C858C', 'FFFFFF')).toBe('000000');
  });
});
