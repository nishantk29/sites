import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadPoliticianFiles, loadSeatFiles, validatePolitician, validateSeat } from '../scripts/validate.mjs';
import { OG_H, OG_W, ogSvg, renderOgPng } from '../scripts/build-og.mjs';
import { ensureTtf } from '../scripts/woff2-to-ttf.mjs';
import { ROOT } from './helpers.js';
import { publicPeople } from '../src/visible.js';
import { countPhrase } from '../src/render.js';
import { ruleScore } from '../src/score.js';
import checks from '../data/checks.json';

const politicians = loadPoliticianFiles();
const ids = new Set(politicians.map((p) => p.data.id));
const seats = loadSeatFiles();

describe('seat files', () => {
  it('nyc-mayor lists every NYC mayor since 1978 newest first with cited terms', () => {
    const seat = seats.find((s) => s.data.id === 'nyc-mayor');
    expect(validateSeat(seat.data, seat.file, ids)).toEqual([]);
    expect(seat.data.holders.map((h) => [h.name, h.politicianId, h.termStart, h.termEnd])).toEqual([
      ['Zohran Mamdani', 'zohran-mamdani', '2026-01-01', '2029-12-31'],
      ['Eric Adams', 'eric-adams', '2022-01-01', '2025-12-31'],
      ['Bill de Blasio', 'bill-de-blasio', '2014-01-01', '2021-12-31'],
      ['Michael Bloomberg', 'michael-bloomberg', '2002-01-01', '2013-12-31'],
      ['Rudy Giuliani', 'rudy-giuliani', '1994-01-01', '2001-12-31'],
      ['David Dinkins', 'david-dinkins', '1990-01-01', '1993-12-31'],
      ['Ed Koch', 'ed-koch', '1978-01-01', '1989-12-31'],
    ]);
    for (const h of seat.data.holders) expect(h.termSource).toBe('https://www.nyc.gov/site/dcas/about/green-book-mayors-of-the-city-of-new-york.page');
  });

  it('rejects out-of-order holders, bad dates and unknown politician ids', () => {
    const seat = structuredClone(seats.find((s) => s.data.id === 'nyc-mayor').data);
    seat.holders.reverse();
    expect(validateSeat(seat, 'nyc-mayor.json', ids).some((e) => e.includes('newest first'))).toBe(true);
    const bad = structuredClone(seats[0].data);
    bad.holders[1].politicianId = 'no-such-mayor';
    bad.holders[2].termEnd = '2013-02-30';
    const errors = validateSeat(bad, 'nyc-mayor.json', ids);
    expect(errors.some((e) => e.includes('no politician file no-such-mayor'))).toBe(true);
    expect(errors.some((e) => e.includes('invalid date 2013-02-30'))).toBe(true);
    expect(validateSeat({ id: 'x', name: 'X', holders: [] }, 'x.json').length).toBeGreaterThan(0);
  });
});

describe('politician additions', () => {
  const { data, file } = politicians.find((p) => p.data.id === 'zohran-mamdani');
  it('Mamdani has termEnd, seat, photo with credit, verified channels and 8 featured promises with plain titles', () => {
    expect(data.termEnd).toBe('2029-12-31');
    expect(data.seat).toBe('nyc-mayor');
    expect(data.photo.credit).toBe('Nrbelex, CC BY 4.0, via Wikimedia Commons');
    expect(data.photo.thumb.credit).toBe('NYC Mayor’s Office, CC BY 4.0, via Wikimedia Commons');
    expect(data.channels.filter((c) => c.group === 'office').every((c) => c.verifiedBy === 'https://www.nyc.gov/mayors-office')).toBe(true);
    expect(data.channels.filter((c) => c.group === 'campaign').every((c) => c.verifiedBy === 'https://web.archive.org/web/20251101195506/https://www.zohranfornyc.com/platform')).toBe(true);
    expect(data.featured).toHaveLength(8);
    for (const id of data.featured) {
      const it = data.items.find((i) => i.id === id);
      expect(it.plainTitle).toBeTruthy();
      expect(it.forYou).toBeTruthy();
    }
  });

  it('rejects featured actions, unknown featured ids, a missing photo file and history out of order', () => {
    const bad = structuredClone(data);
    bad.featured = ['nope', bad.items.find((i) => i.section === 'action').id];
    bad.photo.src = '/img/missing.jpg';
    bad.items[0].history = [{ date: '2026-05-01', status: 'kept' }, { date: '2026-02-01', status: 'in_progress' }];
    const errors = validatePolitician(bad, file);
    expect(errors.some((e) => e.includes('featured: unknown item nope'))).toBe(true);
    expect(errors.some((e) => e.includes('is an action'))).toBe(true);
    expect(errors.some((e) => e.includes('photo file missing'))).toBe(true);
    expect(errors.some((e) => e.includes('history must be in date order'))).toBe(true);
  });
});

describe('share card', () => {
  const people = publicPeople(politicians.map((p) => p.data), checks, '2026-12-21');
  it('for the current mayor: the name, the count of shown items, the score and the check date', async () => {
    const p = people.find((x) => x.id === 'zohran-mamdani');
    const svg = ogSvg(p);
    expect(svg).toContain('Zohran Mamdani');
    expect(svg).toContain(countPhrase(p.items));
    expect(svg).toContain('last checked Dec');
    expect(svg).toContain(`Score ${ruleScore(p.items).score.toFixed(1)} out of 10.`);
    expect(svg).not.toMatch(/Gradient/);
    const png = renderOgPng(svg, await ensureTtf(join(ROOT, 'public', 'fonts', 'public-sans-var.woff2')));
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect(png.readUInt32BE(16)).toBe(OG_W);
    expect(png.readUInt32BE(20)).toBe(OG_H);
    expect(readFileSync(join(ROOT, 'public', 'og', 'zohran-mamdani.png')).readUInt32BE(16)).toBe(1200);
  });
  it('with too few promises to score: no score on the card', () => {
    const p = people.find((x) => x.id === 'zohran-mamdani');
    const svg = ogSvg({ ...p, items: p.items.filter((i) => i.section === 'action') });
    expect(svg).not.toMatch(/out of 10/);
    expect(svg).toContain('Each has a written rule.');
  });
  it('only people the site shows have a card', () => {
    expect(readdirSync(join(ROOT, 'public', 'og')).sort()).toEqual(people.map((p) => `${p.id}.png`).sort());
  });
});
