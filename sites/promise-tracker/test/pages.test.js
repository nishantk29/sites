// The public pages after the 2026-12-21 trim: only items with a written rule and a real check date are shown,
// nothing hidden leaks into any page or data file, and no page claims a schedule the data cannot back.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createApp } from '../src/app.js';
import { countPhrase, ruleText, termLine } from '../src/render.js';
import { CLOSED_RECORDS, itemShown, publicPeople, publicPerson } from '../src/visible.js';
import { politicians } from '../src/generated/registry.js';
import checks from '../data/checks.json';
import { ROOT } from './helpers.js';

const TODAY = '2026-12-21';
const app = createApp(politicians, { checks, today: () => TODAY });
const get = async (path) => {
  const res = await app.fetch(new Request(`https://receipts.example${path}`));
  return { status: res.status, html: await res.text(), location: res.headers.get('location') };
};
const mamdani = politicians.find((p) => p.id === 'zohran-mamdani');
const people = publicPeople(politicians, checks, TODAY);
const shown = people.find((p) => p.id === 'zohran-mamdani');
const hidden = mamdani.items.find((i) => !i.criteria);
const first = shown.items[0];
const PAGES = ['/', '/zohran-mamdani/', `/zohran-mamdani/${first.id}/`, '/eric-adams/', '/bill-de-blasio/', '/bill-de-blasio/housing-new-york-200k/', '/methodology/', '/settings/', '/credits/'];

describe('what is shown (owner decision 2026-12-21)', () => {
  it('shows a person only with a checked item or a closed record: three people, not the seven on file', () => {
    expect(people.map((p) => p.id)).toEqual(['zohran-mamdani', 'eric-adams', 'bill-de-blasio']);
    expect(people.filter((p) => p.closed).map((p) => p.id).sort()).toEqual([...CLOSED_RECORDS].sort());
  });

  it('shows an item only with a written rule and a check record that agrees with its status', () => {
    expect(shown.items.length).toBeGreaterThan(0);
    for (const item of shown.items) {
      expect(item.criteria, item.id).toBeTruthy();
      expect(item.check.ok, item.id).toBe(true);
      expect(item.check.checkedAt, item.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    // An item whose check stops agreeing drops out; that is the weekly check working, so count agreeing checks, not rules.
    expect(shown.items.length).toBe(mamdani.items.filter((i) => i.criteria && checks.items[`zohran-mamdani/${i.id}`]?.ok && checks.items[`zohran-mamdani/${i.id}`].status === i.status).length);
    expect(shown.heldBack).toBe(mamdani.items.length - shown.items.length);
  });

  it('hides an item when its check is missing, disagrees or failed', () => {
    const item = mamdani.items.find((i) => i.criteria);
    const key = `zohran-mamdani/${item.id}`;
    const rec = checks.items[key];
    expect(itemShown(mamdani, item, checks)).toBe(true);
    expect(itemShown(mamdani, item, { items: {} })).toBe(false);
    expect(itemShown(mamdani, item, { items: { [key]: { ...rec, ok: false } } })).toBe(false);
    expect(itemShown(mamdani, item, { items: { [key]: { ...rec, status: 'in_progress' } } })).toBe(false);
    expect(itemShown(mamdani, { ...item, criteria: undefined }, checks)).toBe(false);
  });

  it('a person with no shown item is not on the site at all', () => {
    expect(publicPerson(mamdani, { items: {} }, TODAY)).toBe(null);
    expect(publicPerson(politicians.find((p) => p.id === 'ed-koch'), checks, TODAY)).toBe(null);
  });

  it('keeps the hidden items in the data files so they can come back', () => {
    expect(mamdani.items.length).toBeGreaterThan(150);
    expect(hidden).toBeTruthy();
  });
});

describe('nothing hidden leaks', () => {
  it('a hidden item has no page and is named on no page', async () => {
    expect((await get(`/zohran-mamdani/${hidden.id}/`)).status).toBe(404);
    for (const path of ['/', '/zohran-mamdani/', '/methodology/']) {
      const { html } = await get(path);
      expect(html, path).not.toContain(`/${hidden.id}/`);
      expect(html, path).not.toContain(`id="${hidden.id}"`);
    }
  });

  it('the data file holds only shown items, each with its check', async () => {
    const data = JSON.parse((await get('/zohran-mamdani/data.json')).html);
    expect(data.items.map((i) => i.id)).toEqual(shown.items.map((i) => i.id));
    for (const i of data.items) expect(i.check.checkedAt).toBeTruthy();
  });

  it('dropped people have no page: former mayors with no closed record, Council members, anyone', async () => {
    for (const path of ['/ed-koch/', '/david-dinkins/', '/rudy-giuliani/', '/michael-bloomberg/', '/ed-koch/data.json', '/B001314/', '/nobody/']) {
      expect((await get(path)).status, path).toBe(404);
    }
  });

  it('the current mayor has no score anywhere while promises are held back', async () => {
    for (const path of ['/', '/zohran-mamdani/', `/zohran-mamdani/${first.id}/`]) {
      const { html } = await get(path);
      expect(html.split('id="closed-h"')[0], path).not.toMatch(/out of 10|\/ 10|Promise score/);
    }
  });
});

describe('dates and claims', () => {
  it('no page or source file claims a weekly check', async () => {
    for (const path of PAGES) expect((await get(path)).html, path).not.toMatch(/every week|each week|checked weekly|reviewed weekly/i);
    for (const f of readdirSync(join(ROOT, 'src')).filter((n) => n.endsWith('.js'))) {
      if (f === 'review.js' || f === 'job.js' || f === 'linkcheck.js') continue;
      expect(readFileSync(join(ROOT, 'src', f), 'utf8'), f).not.toMatch(/every week/i);
    }
  });

  it('"Last checked" is the date in data/checks.json, on the home, person and item pages', async () => {
    const dates = shown.items.map((i) => i.check.checkedAt).sort();
    expect(shown.lastChecked).toBe(dates[0]);
    const [y, m, d] = shown.lastChecked.split('-').map(Number);
    const long = `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${d}, ${y}`;
    expect((await get('/')).html).toContain(`Last checked ${long}.`);
    expect((await get('/zohran-mamdani/')).html).toContain(`<dt>Last checked</dt><dd><time datetime="${shown.lastChecked}">${long}</time></dd>`);
    expect((await get(`/zohran-mamdani/${first.id}/`)).html).toContain(`Last checked <time datetime="${first.check.checkedAt}">`);
  });

  it('a later check date in the file moves the date on the page, with no code change', async () => {
    const later = { items: Object.fromEntries(Object.entries(checks.items).map(([k, v]) => [k, { ...v, checkedAt: '2027-01-04' }])) };
    const html = await (await createApp(politicians, { checks: later, today: () => '2027-01-05' }).fetch(new Request('https://receipts.example/'))).text();
    expect(html).toContain('Last checked January 4, 2027.');
  });

  it('counts agree on one screen: the number in the lede is the number of rows', async () => {
    const { html } = await get('/');
    const rows = html.split('id="held-h"')[0].match(/class="rc-row"/g).length;
    expect(rows).toBe(shown.items.length);
    expect(html).toContain(`${countPhrase(shown.items)} by Zohran Mamdani`);
    expect(html).toContain(`<dd>${shown.heldBack} with no written rule yet</dd>`);
  });

  it('every shown item prints its rule in words', async () => {
    const { html } = await get('/zohran-mamdani/');
    for (const item of shown.items) expect(html).toContain(ruleText(item.criteria).replace(/“/g, '“'));
    expect(ruleText({ kind: 'exists', source: 'nycgov-page', params: { phrase: 'Executive Order 03' } })).toBe('Done while the City’s page for it on nyc.gov is live and names “Executive Order 03”. If the page goes away or stops naming it, this item comes off the site until a person looks.');
    expect(ruleText({ kind: 'threshold', source: 'nyc-open-data', metric: 'homes-built', threshold: 200000, comparator: 'gte', deadline: '2029-12-31' })).toBe('Done when homes built in NYC Open Data is at or above 200,000 by December 31, 2029.');
  });

  it('a closed record says it is closed and is not given a check date', async () => {
    const { html } = await get('/eric-adams/');
    expect(html).toContain('<b>This record is closed.</b> The term ended on December 31, 2025.');
    expect(html).toContain('Set by hand, <time');
    expect(html).not.toContain('Last checked');
  });

  it('the term line counts to the last check, never the clock', () => {
    expect(termLine(shown)).toBe(`In office since January 1, 2026. The last check fell on day ${355 + (Date.parse(shown.lastChecked) - Date.parse('2026-12-21')) / 86400000} of 1,461 in this term.`);
    expect(termLine(people.find((p) => p.id === 'eric-adams'))).toBe('In office from January 1, 2022 to December 31, 2025.');
    expect(termLine({ termStart: 'soon' })).toBe('');
  });
});

describe('pages', () => {
  it('every public page renders without NaN, undefined, null or an em dash in its text', async () => {
    for (const path of [...PAGES, '/nobody/']) {
      const { status, html } = await get(path);
      expect([200, 404], path).toContain(status);
      const body = html.replace(/<script[\s\S]*?<\/script>/g, '');
      expect(body, path).not.toMatch(/\bNaN\b|\bundefined\b|\[object Object\]/);
      expect(body, path).not.toMatch(/(?:>|"|\s)null(?:<|"|\s|\.)/);
      expect(body.replace(/<[^>]+>/g, ''), path).not.toContain('—');
    }
  });

  it('old addresses still land: the score page and /help go to how items are checked', async () => {
    expect((await get('/about-the-score/')).location).toMatch(/\/methodology\/#closed$/);
    expect((await get('/help')).location).toMatch(/\/methodology\/$/);
    expect((await get('/settings')).location).toMatch(/\/settings\/$/);
    expect((await get('/zohran-mamdani')).location).toMatch(/\/zohran-mamdani\/$/);
  });

  it('the header has no light or dark button; the choice is on Settings, with Automatic first', async () => {
    for (const path of PAGES) expect((await get(path)).html, path).not.toMatch(/<button[^>]*data-theme-toggle/);
    const { html } = await get('/settings/');
    expect([...html.matchAll(/name="appearance" value="(\w+)"/g)].map((m) => m[1])).toEqual(['auto', 'light', 'dark']);
    expect(html).toMatch(/value="auto" checked/);
    for (const path of PAGES) expect((await get(path)).html, path).toContain('<a href="/settings/"');
  });

  it('loads this site’s own type and no third-party font or script host', async () => {
    const { html } = await get('/');
    expect(html).toContain('/fonts/newsreader-var.woff2');
    expect(html).toContain('/fonts/public-sans-var.woff2');
    expect(html).not.toContain('geist-var.woff2');
    expect(html).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
  });
});
