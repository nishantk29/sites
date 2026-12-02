import { describe, expect, it, vi } from 'vitest';
import { adapters } from '../src/adapters/index.js';
import { normaliseLink, parsePage } from '../src/adapters/nycgov-news.js';
import { legistarUrl, parseMatters } from '../src/adapters/legistar.js';
import { parseFeed } from '../src/adapters/rss.js';
import { fixture, fixtureJson, nycgovFetch } from './helpers.js';
import { politicians } from '../src/generated/registry.js';

const mamdaniNews = politicians.find((p) => p.id === 'zohran-mamdani').sourceAdapters.find((a) => a.type === 'nycgov-news');

describe('nycgov-news', () => {
  it('normalises links to https://www.nyc.gov without .html', () => {
    expect(normaliseLink('/mayors-office/news/2026/11/executive-order-no--25.html')).toBe('https://www.nyc.gov/mayors-office/news/2026/11/executive-order-no--25');
  });

  it('parses the real saved response', () => {
    const docs = parsePage(fixtureJson('nycgov-articlesearch-press-releases.json'), 'press-releases');
    expect(docs.length).toBe(12);
    expect(docs[0]).toMatchObject({ url: expect.stringMatching(/^https:\/\/www\.nyc\.gov\/mayors-office\/news\/2026\/11\/[a-z0-9-]+$/), date: '2026-11-22', kind: 'press-release', adapter: 'nycgov-news' });
    expect(docs[0].title).not.toMatch(/\s$/);
  });

  it('skips Spanish titles, transcripts and Emergency Executive Order renewals via config, and stops at `since`', async () => {
    const fetch = nycgovFetch();
    const docs = await adapters['nycgov-news'](mamdaniNews, fetch, '2026-11-08', {});
    const titles = docs.map((d) => d.title);
    expect(titles.some((t) => /^El alcalde/.test(t))).toBe(false);
    expect(titles.some((t) => /^Transcript:/.test(t))).toBe(false);
    expect(titles.some((t) => /^Emergency Executive Order/.test(t))).toBe(false);
    expect(titles).toContain('Executive Order No. 25');
    expect(titles).toContain('Mayor Mamdani Releases City’s First Comprehensive Plan to Close Rikers Island');
    expect(docs.every((d) => d.date >= '2026-11-08')).toBe(true);
  });

  it('does not page past documents older than since', async () => {
    const fetch = nycgovFetch();
    const docs = await adapters['nycgov-news']({ ...mamdaniNews, types: ['executive-orders'] }, fetch, '2026-11-15', {});
    expect(docs.map((d) => d.title)).toEqual(['Executive Order No. 25']);
    expect(fetch.calls.length).toBe(1);
  });

  it('throws on HTTP errors so the job records an error', async () => {
    const fetch = async () => new Response('nope', { status: 500 });
    await expect(adapters['nycgov-news'](mamdaniNews, fetch, '2026-11-01', {})).rejects.toThrow(/HTTP 500/);
  });
});

describe('legistar', () => {
  const config = { type: 'legistar', client: 'nyc', tokenSecret: 'LEGISTAR_TOKEN' };

  it('skips without a token and never calls fetch', async () => {
    const fetch = vi.fn();
    const skip = vi.fn();
    const docs = await adapters.legistar(config, fetch, '2026-11-01', { env: {}, skip });
    expect(docs).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
    expect(skip).toHaveBeenCalledWith('skipped: no token');
  });

  it('parses Matter objects into council legislation links', () => {
    const docs = parseMatters(fixtureJson('legistar-matters.json'), config);
    expect(docs).toHaveLength(2);
    expect(docs[0]).toEqual({
      url: 'https://legistar.council.nyc.gov/LegislationDetail.aspx?ID=900001&GUID=AAAAAAAA-0000-0000-0000-000000000001',
      title: 'Int 0001-2026: Rent-stabilized tenant protections',
      summary: expect.stringContaining('rent-stabilized housing'),
      date: '2026-11-12',
      kind: 'legislation (Introduction, Committee)',
      adapter: 'legistar',
    });
  });

  it('builds an OData query with the token when one is set', async () => {
    const seen = [];
    const fetch = async (u) => { seen.push(String(u)); return new Response(fixture('legistar-matters.json')); };
    const docs = await adapters.legistar(config, fetch, '2026-11-01', { env: { LEGISTAR_TOKEN: 'test-token' } });
    expect(docs).toHaveLength(2);
    const u = new URL(seen[0]);
    expect(u.pathname).toBe('/v1/nyc/matters');
    expect(u.searchParams.get('$filter')).toContain("MatterLastModifiedUtc ge datetime'2026-11-01T00:00:00'");
    expect(u.searchParams.get('token')).toBe('test-token');
    expect(legistarUrl(config, '2026-11-01', 'x')).toMatch(/^https:\/\/webapi\.legistar\.com\/v1\/nyc\/matters\?/);
  });
});

describe('rss', () => {
  it('parses RSS 2.0 items, decoding CDATA/entities and dropping non-https links', () => {
    const docs = parseFeed(fixture('feed.rss.xml'));
    expect(docs).toHaveLength(2);
    expect(docs[0]).toMatchObject({ url: 'https://example.org/news/rent-rules', title: 'Tenants & landlords: new rent rules', summary: 'Rent rules for stabilized apartments.', date: '2026-11-17', adapter: 'rss' });
  });

  it('parses Atom entries using the alternate link', () => {
    const docs = parseFeed(fixture('feed.atom.xml'));
    expect(docs).toEqual([expect.objectContaining({ url: 'https://example.org/atom/bus-lanes', title: 'Council passes bus lane bill', date: '2026-11-18' })]);
  });

  it('filters by since when fetched', async () => {
    const fetch = async () => new Response(fixture('feed.rss.xml'));
    const docs = await adapters.rss({ url: 'https://example.org/feed.xml' }, fetch, '2026-11-01');
    expect(docs.map((d) => d.url)).toEqual(['https://example.org/news/rent-rules']);
  });
});

describe('key-gated stubs', () => {
  it.each([
    ['congress-gov', { bioguideId: 'X000000' }],
    ['openstates', { jurisdiction: 'ny', sponsor: 'Someone' }],
  ])('%s skips without a key', async (type, config) => {
    const fetch = vi.fn();
    const skip = vi.fn();
    expect(await adapters[type]({ type, ...config }, fetch, '2026-11-01', { env: {}, skip })).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
    expect(skip).toHaveBeenCalledWith('skipped: no key');
  });
});
