import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { pages, STATIONS } from '../../scripts/build-learn.mjs';
import { GROUPS, SOURCES } from '../../content/trains.mjs';
import { CHAPTERS, SOURCES as CHAPTER_SOURCES } from '../../content/chapters.mjs';
import { MODELS } from '../../public/cars.js';
import { decodeFeed } from '../../src/lib/decode.js';
import { arrivalsFor } from '../../src/lib/arrivals.js';
import { lirrModel } from '../../public/learn/which-train.js';

const root = new URL('../../', import.meta.url);

describe('learn pages', () => {
  it('are up to date with content/ (run npm run learn)', () => {
    for (const [file, html] of Object.entries(pages())) expect(fs.readFileSync(new URL(file, root), 'utf8'), file).toBe(html);
  });

  it('give every train and every station paragraph a source', () => {
    for (const t of GROUPS.flatMap((g) => g.trains)) {
      expect(t.src.length, t.id).toBeGreaterThan(0);
      for (const k of t.src) expect(SOURCES[k], `${t.id}: ${k}`).toBeTruthy();
    }
    for (const s of STATIONS) for (const [h, , src] of s.story) for (const k of src) expect(s.sources[k], `${s.slug} ${h}: ${k}`).toBeTruthy();
  });

  it('give every chapter paragraph a source', () => {
    for (const c of CHAPTERS) for (const [h, , src] of c.sections) {
      expect(src.length, `${c.slug} ${h}`).toBeGreaterThan(0);
      for (const k of src) expect(CHAPTER_SOURCES[k], `${c.slug} ${h}: ${k}`).toBeTruthy();
    }
  });

  it('use station ids the live site knows', () => {
    const ids = new Set(JSON.parse(fs.readFileSync(new URL('public/data/stations.json', root), 'utf8')).stations.map((s) => s.id));
    for (const s of STATIONS) expect(ids.has(s.id), s.slug).toBe(true);
  });
});

describe('links from the live pages', () => {
  it('have a learn entry for every car the map can name', () => {
    const ids = new Set(GROUPS.flatMap((g) => g.trains.map((t) => t.id)));
    for (const m of Object.keys(MODELS)) expect(ids.has(m.toLowerCase().replace(/a$/, '')), m).toBe(true);
  });
  it('list the same station stories as content/', () => {
    const app = fs.readFileSync(new URL('public/app.js', root), 'utf8');
    const list = app.match(/const STORIES = \{(.*)\};/)[1];
    for (const s of STATIONS) expect(list).toContain(`'${s.id}': '${s.slug}'`);
    expect(list.split(':').length - 1).toBe(STATIONS.length * 2);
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
