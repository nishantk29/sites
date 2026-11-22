import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.js';
import { parseHouseRoll, parseSenateMenu, parseSenateRoll, isValidHouseRollXml, indexVotesByMember } from '../scripts/congress/rollcalls.mjs';
import { pickPlainTitle, pickCrsSummary, normalizeBill, congressGovBillUrl } from '../scripts/congress/congress-gov.mjs';
import { buildBills } from '../scripts/congress/build-legislation.mjs';

const fx = (name) => readFileSync(join(ROOT, 'test', 'fixtures', 'congress', name), 'utf8');
const fxj = (name) => JSON.parse(fx(name));

describe('roll-call parsers', () => {
  it('parses a House Clerk roll-call, using official questions and bioguide name-ids', () => {
    const xml = fx('house-2025-roll001.xml');
    expect(isValidHouseRollXml(xml)).toBe(true);
    expect(isValidHouseRollXml('<xml>Error sanitizing file "roll700.xml"</xml>')).toBe(false);
    const vote = parseHouseRoll(xml);
    expect(vote.chamber).toBe('house');
    expect(vote.congress).toBe(119);
    expect(vote.roll).toBe(1);
    expect(vote.question).toBe('Call by States');
    expect(vote.legisNum).toBe('QUORUM');
    expect(vote.positions.length).toBeGreaterThan(0);
    expect(vote.positions[0].bioguide).toMatch(/^[A-Z]\d+$/);
    expect(vote.sourceUrl).toMatch(/^https:\/\/clerk\.house\.gov\/evs\/2025\/roll001\.xml$/);
  });

  it('parses a Senate menu and a Senate roll, mapping LIS ids when provided', () => {
    const menu = parseSenateMenu(fx('senate-menu-119-2-sample.xml'));
    expect(menu.congress).toBe(119);
    expect(menu.session).toBe(2);
    expect(menu.votes).toHaveLength(2);
    expect(menu.votes[0].title).toBeTruthy();

    const lisToBioguide = new Map([['S428', 'A000382']]);
    const vote = parseSenateRoll(fx('senate-119-2-00001.xml'), {
      sourceUrl: 'https://www.senate.gov/legislative/LIS/roll_call_votes/vote1192/vote_119_2_00001.xml',
      lisToBioguide,
    });
    expect(vote.chamber).toBe('senate');
    expect(vote.roll).toBe(1);
    expect(vote.date).toBe('2026-01-05');
    expect(vote.positions.some((p) => p.lis === 'S428' && p.bioguide === 'A000382' && p.position === 'Nay')).toBe(true);
    const byMember = indexVotesByMember([vote]);
    expect(byMember.A000382[vote.id]).toBe('Nay');
  });
});

describe('Congress.gov titles and summaries', () => {
  it('uses an official short title when present and copies a CRS summary, never inventing one', () => {
    const bill = fxj('bill-detail.json').bill;
    expect(pickPlainTitle(bill)).toEqual({ title: 'Example Jobs Act', kind: 'short-title' });
    expect(pickCrsSummary(bill).text).toMatch(/described by CRS/);
    expect(pickCrsSummary({ title: 'Only a title' })).toBeNull();
    const norm = normalizeBill(bill, { role: 'sponsor', memberBioguide: 'A000001' });
    expect(norm.title).toBe('Example Jobs Act');
    expect(norm.summarySource).toBe('CRS');
    expect(norm.url).toBe('https://www.congress.gov/bill/119th-congress/house-bill/1');
    expect(congressGovBillUrl(119, 'S', 50)).toBe('https://www.congress.gov/bill/119th-congress/senate-bill/50');
  });

  it('stubs bills when the Congress.gov key is not set, without calling the network', async () => {
    const result = await buildBills({
      members: [{ id: 'C000127', chamber: 'senate', bioguideId: 'C000127' }],
      apiKey: '',
      fetchFn: async () => { throw new Error('network should not be used'); },
    });
    expect(result.bills).toEqual([]);
    expect(result.stubbed[0]).toMatch(/CONGRESS_GOV_API_KEY not set/);
  });
});
