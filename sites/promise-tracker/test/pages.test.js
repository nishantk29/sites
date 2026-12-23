// The public pages after the 2026-12-21 decisions: only items with a written rule are shown. A program rechecks
// some and prints a real check date; a person set the rest by hand and the page says so with the date. Nothing
// hidden leaks into any page or data file, and no page claims a schedule the data cannot back.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createApp } from '../src/app.js';
import { UNKNOWN_RULE, countPhrase, ruleText, termLine } from '../src/render.js';
import { MIN_RULED, ruleScore } from '../src/score.js';
import { CLOSED_RECORDS, itemBasis, itemShown, publicPeople, publicPerson } from '../src/visible.js';
import { politicians } from '../src/generated/registry.js';
import checks from '../data/checks.json';
import { ROOT } from './helpers.js';

const TODAY = '2026-12-22';
const app = createApp(politicians, { checks, today: () => TODAY });
const get = async (path) => {
  const res = await app.fetch(new Request(`https://receipts.example${path}`));
  return { status: res.status, html: await res.text(), location: res.headers.get('location') };
};
const mamdani = politicians.find((p) => p.id === 'zohran-mamdani');
const people = publicPeople(politicians, checks, TODAY);
const shown = people.find((p) => p.id === 'zohran-mamdani');
const hidden = mamdani.items.find((i) => !i.criteria && !i.rule);
const first = shown.items.find((i) => i.basis === 'checked');
const byHand = shown.items.find((i) => i.basis === 'hand' && i.status === 'stalled');
const promises = shown.items.filter((i) => i.section !== 'action');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };
const PAGES = ['/', '/zohran-mamdani/', `/zohran-mamdani/${first.id}/`, `/zohran-mamdani/${byHand.id}/`, '/zohran-mamdani/end-tax-lien-sale/', '/methodology/', '/settings/', '/credits/'];

describe('what is shown (owner decision 2026-12-21)', () => {
  it('shows a person only with a shown item: the current mayor, not the seven on file; past mayors were dropped', () => {
    expect(people.map((p) => p.id)).toEqual(['zohran-mamdani']);
    expect(CLOSED_RECORDS).toEqual([]);
  });

  it('shows an item only with a written rule: checked by program with an agreeing record, or set by hand with a date', () => {
    expect(shown.items.length).toBeGreaterThan(0);
    for (const item of shown.items) {
      if (item.basis === 'checked') {
        expect(item.criteria, item.id).toBeTruthy();
        expect(item.check.ok, item.id).toBe(true);
        expect(item.check.checkedAt, item.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      } else {
        expect(item.basis, item.id).toBe('hand');
        expect(item.check, item.id).toBe(null);
        expect(item.rule.setOn, item.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(item.rule.setOn <= TODAY, item.id).toBe(true);
      }
    }
    // An item whose check stops agreeing drops out; that is the check working, so count agreeing checks, not criteria.
    const agreeing = mamdani.items.filter((i) => i.criteria && checks.items[`zohran-mamdani/${i.id}`]?.ok && checks.items[`zohran-mamdani/${i.id}`].status === i.status).length;
    const handSet = mamdani.items.filter((i) => !i.criteria && i.rule).length;
    expect(shown.items.length).toBe(agreeing + handSet);
    expect(shown.heldBack).toBe(mamdani.items.length - shown.items.length);
  });

  it('every promise on file has a rule that spells out all five statuses, names its record, and is dated', () => {
    const all = mamdani.items.filter((i) => i.section !== 'action');
    expect(all.length).toBeGreaterThanOrEqual(80);
    for (const item of all) {
      expect(item.rule, item.id).toBeTruthy();
      for (const st of ['kept', 'in_progress', 'stalled', 'broken', 'not_started']) expect(item.rule[st].length, `${item.id} ${st}`).toBeGreaterThanOrEqual(10);
      expect(item.rule.source.url, item.id).toMatch(/^https:\/\//);
      expect(item.rule.source.url, item.id).not.toContain('web.archive.org');
      expect(item.rule.setOn, item.id).toBe(item.dates.lastUpdated);
    }
    // Honest spread: the record is not all one status.
    const counts = ruleScore(shown.items).counts;
    expect(counts.stalled + counts.broken).toBeGreaterThan(0);
    expect(counts.not_started).toBeGreaterThan(0);
    expect(counts.kept).toBeLessThan(promises.length / 2);
  });

  it('no news never counts as Stuck or Not started: those rules ask for a record, and an Unknown promise still cites what was read', () => {
    const all = mamdani.items.filter((i) => i.section !== 'action');
    for (const item of all) {
      expect(item.rule.stalled, item.id).not.toMatch(/nothing further|has not moved for|no (official )?record|not voted on it within/i);
      expect(item.rule.not_started, item.id).not.toMatch(/has been (published|introduced|announced)\.$/);
      expect(item.sources.length, item.id).toBeGreaterThan(0);
    }
    expect(all.some((i) => i.status === 'unknown')).toBe(true);
  });

  it('a rule that needs the State says so', () => {
    for (const id of ['fare-free-buses', 'millionaire-tax-2-percent', 'corporate-tax-11-5', 'end-mayoral-control', 'universal-free-childcare']) {
      expect(mamdani.items.find((i) => i.id === id).rule.needsState, id).toMatch(/State|state/);
    }
  });

  it('hides a checked item when its check is missing, disagrees or failed; it never falls back to set by hand', () => {
    const item = mamdani.items.find((i) => i.criteria && i.rule);
    const key = `zohran-mamdani/${item.id}`;
    const rec = checks.items[key];
    expect(itemBasis(mamdani, item, checks)).toBe('checked');
    expect(itemShown(mamdani, item, { items: {} })).toBe(false);
    expect(itemShown(mamdani, item, { items: { [key]: { ...rec, ok: false } } })).toBe(false);
    expect(itemShown(mamdani, item, { items: { [key]: { ...rec, status: 'not_started' } } })).toBe(false);
    expect(itemBasis(mamdani, { ...item, criteria: undefined }, checks)).toBe('hand');
    expect(itemShown(mamdani, { ...item, criteria: undefined, rule: undefined }, checks)).toBe(false);
    expect(itemShown(mamdani, { ...item, criteria: undefined, rule: { ...item.rule, setOn: 'soon' } }, checks)).toBe(false);
  });

  it('a person with no shown item is not on the site at all', () => {
    expect(publicPerson({ ...mamdani, items: mamdani.items.filter((i) => !i.rule) }, { items: {} }, TODAY)).toBe(null);
    expect(publicPerson(politicians.find((p) => p.id === 'eric-adams'), checks, TODAY)).toBe(null);
    expect(publicPerson(politicians.find((p) => p.id === 'ed-koch'), checks, TODAY)).toBe(null);
  });

  it('keeps the hidden items in the data files so they can come back', () => {
    expect(mamdani.items.length).toBeGreaterThan(150);
    expect(hidden).toBeTruthy();
    expect(politicians.map((p) => p.id)).toEqual(expect.arrayContaining(['eric-adams', 'bill-de-blasio']));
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

  it('the data file holds only shown items, each with its check or its hand-set date', async () => {
    const data = JSON.parse((await get('/zohran-mamdani/data.json')).html);
    expect(data.items.map((i) => i.id)).toEqual(shown.items.map((i) => i.id));
    for (const i of data.items) expect(i.basis === 'checked' ? i.check.checkedAt : i.rule.setOn, i.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('dropped people have no page: every former mayor, Council members, anyone', async () => {
    for (const path of ['/eric-adams/', '/bill-de-blasio/', '/bill-de-blasio/housing-new-york-200k/', '/eric-adams/data.json', '/og/eric-adams.png', '/ed-koch/', '/david-dinkins/', '/rudy-giuliani/', '/michael-bloomberg/', '/ed-koch/data.json', '/B001314/', '/nobody/']) {
      expect((await get(path)).status, path).toBe(404);
    }
  });

  it('the score is the plain formula over promises with a rule, and is withheld below the minimum', async () => {
    const s = ruleScore(shown.items);
    expect(s.counts.unknown).toBeGreaterThan(0);
    expect(s.counted).toBe(promises.length - s.counts.unknown);
    expect(s.score).toBe(Math.round(((s.counts.kept + s.counts.in_progress / 2) / s.counted) * 100) / 10);
    for (const path of ['/', '/zohran-mamdani/']) expect((await get(path)).html, path).toContain(`<dt>Score</dt><dd><span class="num">${s.score.toFixed(1)}</span> out of 10</dd>`);
    const methods = (await get('/methodology/')).html;
    expect(methods).toContain(`over ${s.counted} promises, times 10, which gives <b class="num">${s.score.toFixed(1)}</b>`);
    expect(methods).toContain(`No score is shown until at least ${MIN_RULED} promises have a rule.`);
    // Actions never count, and too few promises means no score at all.
    expect(ruleScore(shown.items.filter((i) => i.section === 'action')).score).toBe(null);
    expect(ruleScore(promises.slice(0, MIN_RULED - 1)).score).toBe(null);
    expect(ruleScore(promises.filter((i) => i.status !== 'unknown').slice(0, MIN_RULED)).score).not.toBe(null);
    const few = createApp([{ ...mamdani, items: mamdani.items.filter((i) => i.section === 'action' || i.id === 'freeze-the-rent') }], { checks, today: () => TODAY });
    expect(await (await few.fetch(new Request('https://receipts.example/zohran-mamdani/'))).text()).not.toMatch(/out of 10|<dt>Score<\/dt>/);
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

  it('"Last checked" comes only from data/checks.json; hand-set items never move it', async () => {
    const dates = shown.items.filter((i) => i.check).map((i) => i.check.checkedAt).sort();
    expect(shown.lastChecked).toBe(dates[0]);
    const long = longDate(shown.lastChecked);
    expect((await get('/')).html).toContain(`last ran on ${long}.`);
    expect((await get('/zohran-mamdani/')).html).toContain(`<dt>Checked by program</dt><dd>${dates.length}, last on <time datetime="${shown.lastChecked}">`);
    expect((await get(`/zohran-mamdani/${first.id}/`)).html).toContain(`Last checked <time datetime="${first.check.checkedAt}">`);
  });

  it('a hand-set item says "Set by AI on" with its own date, never "Last checked"', async () => {
    const { html } = await get(`/zohran-mamdani/${byHand.id}/`);
    expect(html).toContain(`Set by AI on <time datetime="${byHand.rule.setOn}">${longDate(byHand.rule.setOn)}</time>`);
    expect(html).toContain(`An AI read that record and set this status on <time datetime="${byHand.rule.setOn}">`);
    expect(html).toContain('No program rechecks it.');
    expect(html).not.toContain('Last checked');
    const person = (await get('/zohran-mamdani/')).html;
    const row = person.split(`id="${byHand.id}"`)[1].split('</li>')[0];
    expect(row).toContain(`Set by AI on <time datetime="${byHand.rule.setOn}">`);
    expect(row).not.toContain('Last checked');
  });

  it('a later check date in the file moves the date on the page, with no code change, and moves no hand-set date', async () => {
    const later = { items: Object.fromEntries(Object.entries(checks.items).map(([k, v]) => [k, { ...v, checkedAt: '2027-01-04' }])) };
    const laterApp = createApp(politicians, { checks: later, today: () => '2027-01-05' });
    expect(await (await laterApp.fetch(new Request('https://receipts.example/'))).text()).toContain('last ran on January 4, 2027.');
    expect(await (await laterApp.fetch(new Request(`https://receipts.example/zohran-mamdani/${byHand.id}/`))).text()).toContain(`Set by AI on <time datetime="${byHand.rule.setOn}">`);
  });

  it('never says a person set a status (owner answer 2026-12-23: an AI did)', async () => {
    for (const path of PAGES) expect((await get(path)).html, path).not.toMatch(/by hand|a person (read|set)/i);
  });

  it('counts agree on one screen: the lede, the facts and the tally all come from the same list', async () => {
    const { html } = await get('/');
    expect(html).toContain(`${countPhrase(shown.items)} by Zohran Mamdani`);
    expect(html.match(/class="rc-wall__face"/g).length).toBe(promises.length);
    expect(html).toContain(`<dd>${shown.heldBack} with no written rule yet</dd>`);
    const s = ruleScore(shown.items);
    for (const st of ['kept', 'in_progress', 'stalled', 'broken', 'not_started', 'unknown']) expect(html, st).toMatch(new RegExp(`<a href="/zohran-mamdani/#s-${st}">(?:(?!</a>).)*<b class="num">${s.counts[st]}</b></a>`));
    expect(Object.values(s.counts).reduce((a, b) => a + b, 0)).toBe(promises.length);
    const rows = html.match(/class="rc-row"/g).length;
    expect(rows).toBe(shown.featured.length);
    const person = (await get('/zohran-mamdani/')).html;
    expect(person.match(/class="rc-entry"/g).length).toBe(shown.items.length);
  });

  it('every shown item prints its rule in words', async () => {
    const { html } = await get('/zohran-mamdani/');
    for (const item of shown.items) {
      if (item.rule) expect(html, item.id).toContain(`<b>Counts as done.</b> ${item.rule.kept.replace(/&/g, '&amp;')}`);
      else expect(html, item.id).toContain(ruleText(item.criteria));
    }
    const page = (await get(`/zohran-mamdani/${byHand.id}/`)).html;
    for (const st of ['kept', 'in_progress', 'stalled', 'broken', 'not_started']) expect(page, st).toContain(`<dd>${byHand.rule[st]}</dd>`);
    expect(page).toContain(`<dd>${UNKNOWN_RULE}</dd>`);
    expect(page).toContain(`href="${byHand.rule.source.url}"`);
    expect(page).toContain(byHand.rule.needsState);
    expect(ruleText({ kind: 'exists', source: 'nycgov-page', params: { phrase: 'Executive Order 03' } })).toBe('Done while the City’s page for it on nyc.gov is live and names “Executive Order 03”. If the page goes away or stops naming it, this item comes off the site until a person looks.');
    expect(ruleText({ kind: 'exists', source: 'nycgov-page', whenFound: 'in_progress', evidenceUrl: 'https://rules.cityofnewyork.us/rule/junk-fees/', params: { phrase: 'Rule status : Proposed' } })).toBe('Working on it while the City’s rules page for it is live and says “Rule status: Proposed”. If the page goes away or stops saying so, this item comes off the site until a person looks.');
    expect(ruleText({ kind: 'threshold', source: 'nyc-open-data', metric: 'homes-built', threshold: 200000, comparator: 'gte', deadline: '2029-12-31' })).toBe('Done when homes built in NYC Open Data is at or above 200,000 by December 31, 2029.');
  });

  it('the term line counts to the last check, never the clock', () => {
    expect(termLine(shown)).toBe(`In office since January 1, 2026. The last check fell on day ${355 + (Date.parse(shown.lastChecked) - Date.parse('2026-12-21')) / 86400000} of 1,461 in this term.`);
    expect(termLine({ ...shown, lastChecked: null })).toBe('In office since January 1, 2026.');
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
    expect((await get('/about-the-score/')).location).toMatch(/\/methodology\/#score$/);
    expect((await get('/help')).location).toMatch(/\/methodology\/$/);
    expect((await get('/settings')).location).toMatch(/\/settings\/$/);
    expect((await get('/zohran-mamdani')).location).toMatch(/\/zohran-mamdani\/$/);
  });

  it('the header has no light or dark button; the choice is on Settings, with Automatic first', async () => {
    for (const path of PAGES) expect((await get(path)).html, path).not.toMatch(/<button[^>]*data-theme-toggle/);
    const { html } = await get('/settings/');
    expect([...html.matchAll(/name="appearance" value="(\w+)"/g)].map((m) => m[1])).toEqual(['auto', 'light', 'dark']);
    expect(html).toMatch(/value="auto" checked/);
    for (const path of PAGES) expect((await get(path)).html, path).toContain('href="/settings/"');
  });

  it('loads this site’s own type and no third-party font or script host', async () => {
    const { html } = await get('/');
    expect(html).toContain('/fonts/newsreader-var.woff2');
    expect(html).toContain('/fonts/public-sans-var.woff2');
    expect(html).not.toContain('geist-var.woff2');
    expect(html).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
  });
});
