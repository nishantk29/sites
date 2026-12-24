import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { pages, STATIONS } from '../../scripts/build-learn.mjs';
import { GROUPS, SOURCES } from '../../content/trains.mjs';
import { CHAPTERS, SOURCES as CHAPTER_SOURCES } from '../../content/chapters.mjs';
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
