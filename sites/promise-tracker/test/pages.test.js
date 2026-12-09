import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createApp } from '../src/app.js';
import { compareHolders, countsSentence, holderTag, sourceLabel, termLine } from '../src/render.js';
import { politicians, seats } from '../src/generated/registry.js';
import { mergePeople } from '../src/member-page.js';

const read = (rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
const zips = read('../data/geo/nyc-zips.json');
const roster = mergePeople(politicians, read('../data/roster/members.json'));
const zctaCd = read('../data/roster/zip-to-district.json').lookup;
// One Congress member with votes and bills, so the page with data is covered without the built assets.
const pageData = {
  A000370: {
    votes: [{ voteId: 'house-119-1-2', position: 'Aye', question: 'On Passage', result: 'Passed', date: '2025-01-03', sourceUrl: 'https://clerk.house.gov/evs/2025/roll002.xml' }],
    bills: { sponsor: [{ id: '119-hr-1', title: 'Example Jobs Act', url: 'https://www.congress.gov/bill/119th-congress/house-bill/1', latestActionDate: '2025-02-01', latestAction: 'Referred to committee' }], cosponsor: [] },
  },
};
const app = createApp(politicians, { seats, zips, rosterPeople: roster, zctaCd, pageData });
const page = async (path) => {
  const res = await app.fetch(new Request(`https://promises.example${path}`));
  return { status: res.status, html: await res.text() };
};

const mamdani = politicians.find((p) => p.id === 'zohran-mamdani');
const adams = politicians.find((p) => p.id === 'eric-adams');
const mayors = seats.find((s) => s.holders.some((h) => h.politicianId === 'zohran-mamdani'));
const firstItem = mamdani.items[0].id;
const council = roster.find((p) => /council/i.test(p.chamber || p.office || '') && !p.items?.length);
const houseNoData = roster.find((p) => p.chamber === 'house' && p.id !== 'A000370');

const PATHS = [
  '/', '/?office=senate', '/?office=house', '/?office=council', '/?office=citywide', '/?q=zzzz', '/?zip=10001', '/?zip=99999', '/?page=2',
  '/zohran-mamdani/', '/eric-adams/', '/bill-de-blasio/', '/zohran-mamdani/?topic=nope', `/zohran-mamdani/${firstItem}/`,
  '/A000370/', `/${houseNoData.id}/`, `/${council.id}/`,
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

  it('a Congress page names where its term dates come from and gives a plain day count', async () => {
    const { html } = await page('/A000370/');
    expect(html).toMatch(/In office since [A-Z][a-z]+ \d{1,2}, \d{4}\./);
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
    for (const id of ['zohran-mamdani', 'eric-adams', 'bill-de-blasio']) {
      const { html } = await page(`/${id}/`);
      const rows = html.match(/<li class="cmp__row">/g) || [];
      expect(rows.length, id).toBe(3);
      expect((html.match(/<div class="cmp__score"><p><b class="cmp__val num">[\d.]+<\/b> <span class="sub">\/ 10<\/span><\/p><p class="foot">At day [\d,]+\. /g) || []).length, id).toBe(3);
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
    expect(sourceLabel('https://unitedstates.github.io/congress-legislators/legislators-current.json')).toBe('Congress legislators data, unitedstates project');
    expect(sourceLabel('https://www.nyc.gov/mayors-office/news/2026/01/mayor-zohran-mamdani-inaugural-address')).toBe('Office of the Mayor, nyc.gov');
    expect(sourceLabel('https://www.nyc.gov/assets/home/downloads/pdf/schedules/mayors_monthly_schedule_201401.pdf')).toBe('Mayor’s public schedule, nyc.gov (PDF)');
  });
});
