import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { pages, STATIONS, RAIL_STOPS } from '../../scripts/build-learn.mjs';
import { GROUPS, SOURCES } from '../../content/trains.mjs';
import { CHAPTERS, SOURCES as CHAPTER_SOURCES } from '../../content/chapters.mjs';
import { MODELS } from '../../public/cars.js';
import { decodeFeed } from '../../src/lib/decode.js';
import { arrivalsFor } from '../../src/lib/arrivals.js';
import worker from '../../src/worker.js';
import { stationPage } from '../../src/lib/station-page.js';
import { lirrModel } from '../../public/learn/which-train.js';

const root = new URL('../../', import.meta.url);

describe('learn pages', () => {
  it('are up to date with content/ (run npm run learn)', () => {
    for (const [file, html] of Object.entries(pages())) expect(fs.readFileSync(new URL(file, root), 'utf8'), file).toBe(html);
  });

  it('share one row of tabs above the page, marked where you are, on a station too', () => {
    for (const [file, html] of Object.entries(pages()).filter(([f]) => f.endsWith('.html'))) {
      expect(html.indexOf('class="learn-nav"'), file).toBeLessThan(html.indexOf('<main'));
      expect((html.match(/<nav class="learn-nav".*?<\/nav>/s)[0].match(/aria-current/g) || []).length, file).toBe(1);
      expect(html, file).toContain('/learn/strip.js');
    }
  });

  it('fold their sources away, however many there are', () => {
    expect(pages()['public/learn/history.html']).toMatch(/<details class="sources"><summary>\d+ sources<\/summary>/);
  });

  it('give every train and every station paragraph a source', () => {
    for (const t of GROUPS.flatMap((g) => g.trains)) {
      expect(t.src.length, t.id).toBeGreaterThan(0);
      for (const k of t.src) expect(SOURCES[k], `${t.id}: ${k}`).toBeTruthy();
    }
    for (const s of STATIONS.filter((x) => x.story)) for (const [h, , src] of s.story) {
      expect(src.length, `${s.slug} ${h}`).toBeGreaterThan(0);
      for (const k of src) expect(s.sources[k]?.[1], `${s.slug} ${h}: ${k}`).toMatch(/^https?:/);
    }
  });

  it('give every chapter paragraph a source', () => {
    for (const c of CHAPTERS) for (const [h, , src] of c.sections) {
      expect(src.length, `${c.slug} ${h}`).toBeGreaterThan(0);
      for (const k of src) expect(CHAPTER_SOURCES[k], `${c.slug} ${h}: ${k}`).toBeTruthy();
    }
  });

  it('cover every subway stop on the live site once, each with a dated, sourced opening', () => {
    const live = JSON.parse(fs.readFileSync(new URL('public/data/stations.json', root), 'utf8')).stations.filter((s) => s.sys === 'subway').map((s) => s.id);
    expect(STATIONS.map((s) => s.id).sort()).toEqual(live.sort());
    expect(new Set(STATIONS.map((s) => s.slug)).size).toBe(STATIONS.length);
    for (const s of STATIONS) for (const p of s.platforms) {
      expect(p.opened, s.slug).toMatch(/\d{4}|1900s/);
      expect(p.source, s.slug).toMatch(/^https:/);
    }
  });

  it('cover every PATH and Long Island Rail Road stop too, each with a story, its sources and an opening', () => {
    const live = JSON.parse(fs.readFileSync(new URL('public/data/stations.json', root), 'utf8')).stations.filter((s) => ['path', 'lirr'].includes(s.sys) && s.id !== 'lirr:86').map((s) => s.id); // 86 is for staff only
    expect(RAIL_STOPS.map((s) => s.id).sort()).toEqual(live.sort());
    const slugs = [...STATIONS, ...RAIL_STOPS].map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of RAIL_STOPS) {
      expect(s.platforms[0].opened, s.slug).toMatch(/\d{4}/);
      // Two railroad history sites are linked by the plain http address they are found under.
      expect(s.platforms[0].source, s.slug).toMatch(/^https:|^http:\/\/(www\.)?(trainsarefun|arrts-arrchives)\.com\//);
      expect(s.story?.length, s.slug).toBeGreaterThan(0);
      for (const [h, , src] of s.story) for (const k of src) expect(s.sources[k]?.[1], `${s.slug} ${h}: ${k}`).toMatch(/^https?:/);
    }
  });

  it('have a station for every story file', () => {
    const slugs = new Set(STATIONS.map((s) => s.slug));
    for (const f of fs.readdirSync(new URL('content/stories/', root))) expect(slugs.has(f.replace('.json', '')), f).toBe(true);
  });
});

describe('links from the live pages', () => {
  it('have a learn entry for every car the map can name', () => {
    const ids = new Set(GROUPS.flatMap((g) => g.trains.map((t) => t.id)));
    for (const m of Object.keys(MODELS)) expect(ids.has(m.toLowerCase().replace(/a$/, '')), m).toBe(true);
  });
});

describe('/learn/stations/<slug> in the Worker', () => {
  const shell = fs.readFileSync(new URL('public/learn/station.html', root), 'utf8');
  const seen = [];
  const env = { ASSETS: { fetch: async (r) => { seen.push(new URL(r.url).pathname); return new Response(shell); } } };
  const get = (path) => worker.fetch(new Request(`https://nyctrains.hatethespurs.com${path}`), env, {});

  it('draws a stop with its story, facts, usual cars, art and sources', async () => {
    const html = await (await get('/learn/stations/herald-sq')).text();
    for (const words of ['34 St-Herald', 'New York Herald', 'December 15, 1940', 'IND Sixth Avenue Line', 'R160', 'Radiant Site', 'https://data.ny.gov/']) expect(html).toContain(words);
    expect(html).not.toMatch(/\{\{|<!--station-->|undefined|data-bg/);
  });
  it('fills in every stop', () => {
    for (const s of [...STATIONS, ...RAIL_STOPS]) expect(stationPage(shell, s, { routes: {}, checked: 'today' }), s.slug).not.toMatch(/\{\{|<!--station-->|undefined|NaN/);
  });
  it('draws a PATH stop, and sends its id from the live card there', async () => {
    const html = await (await get('/learn/stations/grove-street-path')).text();
    for (const words of ['Grove Street', 'September 6, 1910', 'Jersey City', 'PA5']) expect(html).toContain(words);
    expect(html).not.toContain('data.ny.gov');
    expect((await get('/learn/stations/path:GRV')).headers.get('location')).toMatch(/grove-street-path$/);
  });
  it('draws a Long Island Rail Road stop, and sends its id from the live card there', async () => {
    const html = await (await get('/learn/stations/oakdale-lirr')).text();
    for (const words of ['Oakdale', 'Suffolk County', 'Montauk Branch', 'Long Island Rail Road']) expect(html).toContain(words);
    expect((await get('/learn/stations/lirr:157')).headers.get('location')).toMatch(/oakdale-lirr$/);
  });
  it('sends a stop id from the live card to its page, and a wrong name to the 404 page', async () => {
    const res = await get('/learn/stations/127');
    expect([res.status, res.headers.get('location')]).toEqual([302, 'https://nyctrains.hatethespurs.com/learn/stations/times-sq']);
    seen.length = 0;
    await get('/learn/stations/nope'); await get('/learn/station'); await get('/learn/stations/');
    expect(seen).toEqual(['/no-such-page', '/no-such-page', '/learn/stations/']);
  });
});

describe('LIRR car numbers', () => {
  const feed = decodeFeed(fs.readFileSync(new URL('test/fixtures/lirr.pbf', root)));
  const rows = Object.values(feed.arrivals).flat();
  it('come through from the recorded feed', () => {
    expect(rows.some((r) => lirrModel(r[3])?.model === 'M7')).toBe(true);
  });
  it('are the soonest train\'s, never a later one\'s', () => {
    const station = { sys: 'lirr', stopIds: ['1'] };
    const at = (list) => arrivalsFor([{ ts: 0, arrivals: { 1: list } }], station, 1000, () => 'X')[0].car;
    expect(at([['6', 1600, '9', '7001'], ['6', 1200, '9', '9001']])).toBe('9001');
    expect(at([['6', 1600, '9', '7001'], ['6', 1200, '9']])).toBeUndefined();
  });
});

describe('lirrModel', () => {
  it('names the model for a car number seen on the live feed', () => {
    expect(lirrModel('7031').model).toBe('M7');
    expect(lirrModel('9827').model).toBe('M3');
    expect(lirrModel('9037').model).toBe('M9');
    expect(lirrModel('508').model).toBe('DM30AC');
    expect(lirrModel('5011').model).toBe('C3');
  });
  it('says nothing when the number is unknown', () => {
    expect(lirrModel('1239')).toBeNull();
    expect(lirrModel('')).toBeNull();
    expect(lirrModel('1N 0830 DIT/STL')).toBeNull();
  });
});
