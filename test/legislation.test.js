import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.js';
import { parseHouseRoll, parseSenateMenu, parseSenateRoll, isValidHouseRollXml, indexVotesByMember } from '../scripts/congress/rollcalls.mjs';
import { pickPlainTitle, pickCrsSummary, normalizeBill, congressGovBillUrl, htmlToText, isBillItem } from '../scripts/congress/congress-gov.mjs';
import { buildBills } from '../scripts/congress/build-legislation.mjs';
import { parseLegisNum } from '../scripts/congress/pack-votes.mjs';
import { votesForMember, billsForMember, votesForBill } from '../src/roster-data.js';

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
    expect(vote.result).toBeTruthy();
    expect(vote.result).not.toMatch(/</);
    expect(vote.question).toBeTruthy();
    expect(vote.question).not.toMatch(/</);
    // last+state fallback maps a member even when the legislators LIS id differs
    const byName = parseSenateRoll(fx('senate-119-2-00001.xml'), {
      nameStateToBioguide: new Map([['ALSOBROOKS|MD', 'A000382']]),
    });
    expect(byName.positions.some((p) => p.lis === 'S428' && p.bioguide === 'A000382')).toBe(true);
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

describe('compact vote and bill helpers', () => {
  it('parses official House and Senate legis numbers into bill ids', () => {
    expect(parseLegisNum('H R 8800').id).toBe('119-hr-8800');
    expect(parseLegisNum('H RES 580').id).toBe('119-hres-580');
    expect(parseLegisNum('S. 5').id).toBe('119-s-5');
    expect(parseLegisNum('QUORUM')).toBeNull();
    expect(parseLegisNum('ADJOURN')).toBeNull();
  });

  it('strips HTML from a CRS summary without inventing text', () => {
    expect(htmlToText('<p>This bill <em>does</em> a thing.</p>')).toBe('This bill does a thing.');
    expect(htmlToText('')).toBeNull();
  });

  it('treats only bill items as legislation, not amendments', () => {
    expect(isBillItem({ type: 'HR', number: 1, congress: 119 })).toBe(true);
    expect(isBillItem({ url: 'https://api.congress.gov/v3/amendment/119/HAMDT/1' })).toBe(false);
  });

  it('joins a member vote position with official question, result, date, and source URL', () => {
    const votes = [{
      id: 'house-119-1-2',
      question: 'On Passage',
      result: 'Passed',
      date: '2025-01-03',
      sourceUrl: 'https://clerk.house.gov/evs/2025/roll002.xml',
      billId: '119-hr-1',
    }];
    const records = votesForMember(votes, { A000001: { 'house-119-1-2': 'Aye' } }, 'A000001');
    expect(records).toEqual([{
      voteId: 'house-119-1-2',
      position: 'Aye',
      question: 'On Passage',
      title: null,
      result: 'Passed',
      date: '2025-01-03',
      sourceUrl: 'https://clerk.house.gov/evs/2025/roll002.xml',
      billId: '119-hr-1',
    }]);
    expect(votesForBill({ '119-hr-1': ['house-119-1-2'] }, votes, '119-hr-1')[0].id).toBe('house-119-1-2');
  });

  it('expands sponsored and cosponsored bill lists and attaches a CRS summary when provided', () => {
    const bills = [{ id: '119-hr-1', title: 'Example Jobs Act', url: 'https://www.congress.gov/bill/119th-congress/house-bill/1' }];
    const out = billsForMember(bills, { A000001: { sponsor: ['119-hr-1'], cosponsor: [] } }, 'A000001', {
      summaries: { '119-hr-1': { text: 'CRS text', source: 'CRS' } },
    });
    expect(out.sponsor[0].title).toBe('Example Jobs Act');
    expect(out.sponsor[0].summary).toBe('CRS text');
    expect(out.sponsor[0].summarySource).toBe('CRS');
    expect(out.cosponsor).toHaveLength(0);
  });
});
