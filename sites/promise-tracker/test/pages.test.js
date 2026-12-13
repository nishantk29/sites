import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createApp } from '../src/app.js';
import { compareHolders, countsSentence, holderTag, sourceLabel, termLine } from '../src/render.js';
import { politicians, seats } from '../src/generated/registry.js';
import { mergePeople } from '../src/member-page.js';

const read = (rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
const zips = read('../data/geo/nyc-zips.json');
const roster = mergePeople(politicians, read('../data/roster/members.json'));
const app = createApp(politicians, { seats, zips, rosterPeople: roster });
const page = async (path) => {
  const res = await app.fetch(new Request(`https://promises.example${path}`));
  return { status: res.status, html: await res.text() };
};

const mamdani = politicians.find((p) => p.id === 'zohran-mamdani');
const adams = politicians.find((p) => p.id === 'eric-adams');
const mayors = seats.find((s) => s.holders.some((h) => h.politicianId === 'zohran-mamdani'));
const firstItem = mamdani.items[0].id;
const council = roster.find((p) => /council/i.test(p.chamber || p.office || '') && !p.items?.length);

const PATHS = [
  '/', '/?office=mayor', '/?office=borough', '/?office=council', '/?office=citywide', '/?q=zzzz', '/?zip=10001', '/?zip=99999',
  '/zohran-mamdani/', '/eric-adams/', '/bill-de-blasio/', '/zohran-mamdani/?topic=nope', `/zohran-mamdani/${firstItem}/`,
  `/${council.id}/`, '/B001314/',
  '/credits/', '/about-the-score/', '/methodology/', '/nobody/',
];

describe('no page shows a broken value', () => {
  it('every public page and state renders without NaN, undefined or null in text or attributes', async () => {
    for (const path of PATHS) {
      const { status, html } = await page(path);
      expect([200, 404], path).toContain(status);
      const body = html.replace(/<script[\s\S]*?<\/script>/g, '');
      expect(body, path).not.toMatch(/\bNaN\b/);
      expect(body, path).not.toMatch(/\bundefined\b/);
      expect(body, path).not.toMatch(/(?:>|"|\s)null(?:<|"|\s|\.)/);
      expect(body, path).not.toMatch(/\[object Object\]/);
    }
  });

  it('a Council page gives a plain day count and no NaN', async () => {
    const { html } = await page(`/${council.id}/`);
    expect(html).not.toContain('day NaN');
  });
});

describe('term line', () => {
  it('with no checked date, counts today', () => {
    expect(termLine({ termStart: '2025-01-03', termEnd: '2027-01-03' }, '2026-12-09')).toBe('In office since January 3, 2025. Today is day 706 of 731 in this term.');
  });
  it('with a checked date, counts that day', () => {
    expect(termLine(mamdani, '2026-12-09')).toBe('In office since January 1, 2026. Checked through November 23, 2026, day 327 of 1,461 in this term.');
  });
  it('after the term, says when it ran', () => {
    expect(termLine(adams, '2026-12-09')).toBe('In office from January 1, 2022 to December 31, 2025.');
  });
  it('before the term, says when it starts', () => {
    expect(termLine({ termStart: '2027-01-01', termEnd: '2030-12-31' }, '2026-12-09')).toBe('Takes office January 1, 2027.');
  });
  it('with a bad date, says nothing about the day rather than NaN', () => {
    expect(termLine({ termStart: 'soon', termEnd: '2030-12-31' }, '2026-12-09')).not.toMatch(/NaN/);
  });
});

describe('comparison', () => {
  it('tags come from term dates against today', () => {
    const h = (termStart, termEnd) => ({ termStart, termEnd });
    expect(holderTag(h('2026-01-01', '2029-12-31'), mayors, '2026-12-09')).toBe('Mayor now');
    expect(holderTag(h('2022-01-01', '2025-12-31'), mayors, '2026-12-09')).toBe('Former mayor');
    expect(holderTag(h('2030-01-01', '2033-12-31'), mayors, '2026-12-09')).toBe('Incoming mayor');
    expect(holderTag(h('2022-01-01', '2025-12-31'), { pastLabel: 'earlier holders of this office' }, '2026-12-09')).toBe('Held this seat before');
  });

  it('on Adams’s page everyone is scored at his last day, and Mamdani at his own latest day, marked short', () => {
    const { day, rows } = compareHolders(adams, mayors, politicians, { on: '2026-12-09' });
    expect(day).toBe(1461);
    const z = rows.find((r) => r.holder.politicianId === 'zohran-mamdani');
    expect(z.short).toBe(true);
    expect(z.day).toBe(327);
    expect(z.result.score).toBeCloseTo(5.8, 1);
    const a = rows.find((r) => r.isSelf);
    expect(a.short).toBe(false);
    expect(a.day).toBe(1461);
  });

  it('every person page with a comparison uses the same lines on every row', async () => {
    for (const id of ['zohran-mamdani', 'eric-adams', 'bill-de-blasio', 'michael-bloomberg', 'rudy-giuliani', 'david-dinkins', 'ed-koch']) {
      const { html } = await page(`/${id}/`);
      const rows = html.match(/<li class="cmp__row">/g) || [];
      expect(rows.length, id).toBe(7);
      expect((html.match(/<div class="cmp__score"><p><b class="cmp__val[^"]*">[^<]+<\/b>(?: <span class="sub">\/ 10<\/span>)?<\/p><p class="foot">At day [\d,]+\. /g) || []).length, id).toBe(7);
      expect(html, id).not.toContain('Not gathered yet');
    }
  });
});

describe('plain sentences', () => {
  it('counts leave out zeros and read as a sentence', () => {
    expect(countsSentence({ kept: 4, in_progress: 55, not_started: 24 }, 83)).toBe('83 promises: 4 done, 55 being worked on and 24 not started.');
    expect(countsSentence({ kept: 1, in_progress: 5, not_started: 5 }, 11, { ended: true })).toBe('11 promises. When the term ended, 1 was done, 5 were being worked on and 5 hadn’t started.');
    expect(countsSentence({}, 1)).toBe('1 promise.');
  });

  it('source links read as names, not addresses', () => {
    expect(sourceLabel('https://www.nyc.gov/site/dcas/about/green-book-mayors-of-the-city-of-new-york.page')).toBe('NYC Green Book, Mayors of the City of New York');
    expect(sourceLabel('https://en.wikipedia.org/wiki/Bill_de_Blasio')).toBe('Bill de Blasio, Wikipedia');
    expect(sourceLabel('https://www.nyc.gov/mayors-office/news/2026/01/mayor-zohran-mamdani-inaugural-address')).toBe('Office of the Mayor, nyc.gov');
    expect(sourceLabel('https://www.nyc.gov/assets/home/downloads/pdf/schedules/mayors_monthly_schedule_201401.pdf')).toBe('Mayor’s public schedule, nyc.gov (PDF)');
  });
});
