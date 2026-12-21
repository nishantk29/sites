// scripts/check-records.mjs: the deterministic recheck that writes data/checks.json. No network here.
import { describe, expect, it } from 'vitest';
import { checkAll, handSet, recordFor } from '../scripts/check-records.mjs';
import { loadPoliticianFiles } from '../scripts/validate.mjs';
import checks from '../data/checks.json';

const criteria = { metric: 'order-exists', source: 'nycgov-page', kind: 'exists', params: { phrase: 'Executive Order 03' }, evidenceUrl: 'https://www.nyc.gov/eo-03', cadence: 'yearly' };
const file = (status = 'kept') => [{ data: { id: 'p', items: [{ id: 'a', status, criteria }, { id: 'no-rule', status: 'kept' }] } }];
const page = (text, status = 200) => async (url) => new Response(`<html><body><h1>${text}</h1></body></html>`, { status, headers: { 'content-type': 'text/html' } });
const noSleep = async () => {};

describe('record check', () => {
  it('records an agreeing source with the day of the check, and skips items with no rule', async () => {
    const { items, failures } = await checkAll({ files: file(), fetchFn: page('Executive Order 03'), today: '2026-12-21', sleep: noSleep });
    expect(failures).toEqual([]);
    expect(items).toEqual({ 'p/a': { checkedAt: '2026-12-21', ok: true, status: 'kept', source: 'nycgov-page', url: 'https://www.nyc.gov/eo-03' } });
  });

  it('a page that no longer names the order is recorded as not agreeing, which hides the item', async () => {
    const { items, failures } = await checkAll({ files: file(), fetchFn: page('Something else'), today: '2026-12-21', sleep: noSleep });
    expect(failures).toEqual([]);
    expect(items['p/a']).toMatchObject({ ok: false, status: null, note: 'not on the official record yet' });
  });

  it('a source that cannot be read is a failure, not a record, so no date moves', async () => {
    const down = await checkAll({ files: file(), fetchFn: async () => { throw new Error('offline'); }, today: '2026-12-21', sleep: noSleep });
    expect(down.items).toEqual({});
    expect(down.failures).toHaveLength(1);
    const blocked = await checkAll({ files: file(), fetchFn: page('Access denied', 403), today: '2026-12-21', sleep: noSleep });
    expect(blocked.items).toEqual({});
    expect(blocked.failures[0]).toMatch(/p\/a: HTTP 403/);
  });

  it('a published status the rule does not support is recorded as not agreeing', () => {
    const rec = recordFor({ id: 'a', status: 'in_progress', criteria }, { ok: true, exists: true, evidenceUrl: criteria.evidenceUrl }, '2026-12-21');
    expect(rec).toMatchObject({ ok: false, status: 'kept' });
  });

  it('the committed checks file has one record for every item with a rule, and no others', () => {
    const keys = loadPoliticianFiles().flatMap(({ data }) => data.items.filter((i) => i.criteria).map((i) => `${data.id}/${i.id}`)).sort();
    expect(Object.keys(checks.items).sort()).toEqual(keys);
    for (const rec of Object.values(checks.items)) expect(rec.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('hand-set items are listed with their date and record, are never fetched and never get a check record', async () => {
    const files = loadPoliticianFiles();
    const byHand = handSet(files);
    expect(byHand.length).toBeGreaterThan(50);
    for (const h of byHand) {
      expect(h.setOn, h.key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(h.source, h.key).toMatch(/^https:\/\//);
      expect(checks.items[h.key], h.key).toBeUndefined();
    }
    expect(byHand.map((h) => h.setOn)).toEqual(byHand.map((h) => h.setOn).sort());
    const fetched = [];
    const fetchFn = async (url) => { fetched.push(String(url)); return new Response('<p>nothing</p>', { status: 200 }); };
    await checkAll({ files, fetchFn, today: '2026-12-21', sleep: async () => {} });
    const handUrls = new Set(byHand.map((h) => h.source));
    const checkedUrls = new Set(files.flatMap(({ data }) => data.items.filter((i) => i.criteria).map((i) => i.criteria.evidenceUrl)));
    for (const u of fetched) expect(checkedUrls.has(u) || !handUrls.has(u), u).toBe(true);
    expect(fetched.length).toBeLessThanOrEqual(checkedUrls.size);
  });

  it('a page that still says a rule is proposed is Working on it, and comes off when the page stops saying so', () => {
    const c = { metric: 'rule-status-proposed', source: 'nycgov-page', kind: 'exists', whenFound: 'in_progress', params: { phrase: 'Rule status : Proposed' }, evidenceUrl: 'https://rules.cityofnewyork.us/rule/junk-fees/', cadence: 'monthly' };
    expect(recordFor({ id: 'a', status: 'in_progress', criteria: c }, { ok: true, exists: true, evidenceUrl: c.evidenceUrl }, '2026-12-21')).toMatchObject({ ok: true, status: 'in_progress' });
    expect(recordFor({ id: 'a', status: 'in_progress', criteria: c }, { ok: true, exists: false, evidenceUrl: c.evidenceUrl }, '2026-12-21')).toMatchObject({ ok: false, status: null });
  });
});
