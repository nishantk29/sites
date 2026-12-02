import { describe, expect, it } from 'vitest';
import { compilePolitician, matchDocument, stem, suggestSection, tokenize } from '../src/matcher.js';
import { seedPoliticians } from './helpers.js';

// Exact-match assertions run against the frozen seed file, not the growing real data.
const politicians = seedPoliticians();

const mamdani = politicians.find((p) => p.id === 'zohran-mamdani');
const compiled = compilePolitician(mamdani);
const match = (title, summary) => matchDocument({ title, summary }, compiled);

describe('stemming and tokenizing', () => {
  it('folds simple plurals', () => {
    expect(stem('tenants')).toBe('tenant');
    expect(stem('policies')).toBe('policy');
    expect(stem('taxes')).toBe('tax');
    expect(stem('buses')).toBe('bus');
    expect(stem('address')).toBe('address');
    expect(stem('bus')).toBe('bus');
  });
  it('is case-insensitive and drops apostrophes', () => {
    expect(tokenize("Mayor Mamdani's Statement on the Board’s Vote")).toEqual(['mayor', 'mamdani', 'statement', 'on', 'the', 'board', 'vote']);
  });
});

describe('matchDocument', () => {
  it('matches the real RGB statement title to the rent freeze items', () => {
    const r = match('Mayor Mamdani’s Statement on the Rent Guidelines Board’s Final Vote');
    expect(r.matches.map((m) => m.itemId)).toEqual(['freeze-the-rent', 'rgb-votes-zero-percent-2026']);
    expect(r.matches[0].matchedTerms).toContain('rent guidelines board');
    expect(r.matches[0].score).toBeGreaterThanOrEqual(3);
    expect(r.topicHits).toContain('housing');
  });

  it('matches plural and different-case phrasing (stemmed)', () => {
    const r = match('MAYOR ANNOUNCES RENT FREEZES FOR STABILIZED LEASES');
    expect(r.matches[0].itemId).toBe('freeze-the-rent');
    expect(r.matches[0].matchedTerms).toEqual(expect.arrayContaining(['rent freeze', 'stabilized lease']));
  });

  it('matches the tenant office executive order by phrase', () => {
    const r = match('Mayor Mamdani Re-Establishes the Mayor’s Office to Protect Tenants');
    expect(r.matches[0].itemId).toBe('executive-order-03-tenant-office');
  });

  it('uses word boundaries: "parent" does not hit "rent", "price" does not hit "ICE"', () => {
    const r = match('Parent coordinators get a price update');
    expect(r.matches).toEqual([]);
    expect(r.topicHits).toEqual([]);
  });

  it('a lone topic keyword is below the item threshold but still reported as a topic hit', () => {
    const r = match('Mayor Mamdani, NYCHA Move to Put 91 Homes in the Hands of Public Housing Residents');
    expect(r.matches).toEqual([]);
    expect(r.topicHits).toEqual(['housing']);
  });

  it('documents with no keyword at all produce nothing', () => {
    const r = match('Mayor Mamdani Celebrates 15 Projects Reimagining New York City’s Public Spaces');
    expect(r).toEqual({ matches: [], topicHits: [] });
  });

  it('returns at most 3 matches and is deterministic', () => {
    const many = { topics: [{ id: 't', label: 'T', keywords: [] }], items: ['a', 'b', 'c', 'd'].map((id) => ({ id, topics: ['t'], match: { keywords: ['school bus'] } })) };
    const c = compilePolitician(many);
    const r1 = matchDocument({ title: 'New school buses arrive' }, c);
    const r2 = matchDocument({ title: 'New school buses arrive' }, c);
    expect(r1.matches.map((m) => m.itemId)).toEqual(['a', 'b', 'c']);
    expect(r1).toEqual(r2);
  });

  it('uses the summary as well as the title', () => {
    const r = match('Statement from City Hall', 'On the rent guidelines board vote tonight');
    expect(r.matches.length).toBeGreaterThan(0);
  });
});

describe('suggestSection', () => {
  it.each([
    ['Executive Order No. 25', 'action'],
    ['After 150 Years, Mayor Mamdani Signs Landmark Legislation to End NYC’s Horse-Drawn Carriage Industry', 'action'],
    ['Mayor Mamdani Launches New Partnership to Put New Yorkers to Work', 'action'],
    ['Mayor Mamdani Releases City’s First Comprehensive Plan to Close Rikers Island', 'promise'],
    ['Mayor Mamdani Proposes Free Buses on Five Routes', 'promise'],
    ['City Will Expand Childcare Next Year', 'promise'],
  ])('%s -> %s', (title, expected) => {
    expect(suggestSection(title)).toBe(expected);
  });
});
