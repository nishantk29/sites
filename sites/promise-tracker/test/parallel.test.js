import { describe, expect, it } from 'vitest';
import parallelSearch, { PARALLEL_SEARCH_URL, parseParallelResults } from '../src/adapters/parallel-search.js';
import { adapters } from '../src/adapters/index.js';
import { politicians } from '../src/generated/registry.js';

const RESULTS = {
  results: [
    { url: 'https://www.nyc.gov/mayors-office/news/2026/11/example', title: 'Mayor  announces a plan', publish_date: '2026-11-20', excerpts: ['Official release.', 'More text.'] },
    { url: 'https://example.com/news/other', title: 'Off-list site', publish_date: '2026-11-20', excerpts: [] },
    { url: 'http://www.nyc.gov/insecure', title: 'Not https', publish_date: null, excerpts: [] },
    { url: 'https://legistar.council.nyc.gov/LegislationDetail.aspx?ID=1', title: 'Council bill', publish_date: 'not-a-date', excerpts: ['Bill text.'] },
  ],
  session_id: 'session_test',
};

describe('parallel-search adapter', () => {
  it('is registered and is off without the PARALLEL_API_KEY secret', async () => {
    expect(adapters['parallel-search']).toBe(parallelSearch);
    let skipped = null;
    const calls = [];
    const docs = await parallelSearch({ type: 'parallel-search', objective: 'x', queries: ['x'] }, async (...a) => { calls.push(a); return new Response('{}'); }, '2026-11-01', {
      env: {},
      skip: (r) => { skipped = r; },
    });
    expect(docs).toEqual([]);
    expect(skipped).toMatch(/not set/);
    expect(calls).toHaveLength(0);
  });

  it('posts the objective and queries with the key only in the x-api-key header', async () => {
    let seen;
    const fetchFn = async (url, init) => {
      seen = { url, init };
      return Response.json(RESULTS);
    };
    const docs = await parallelSearch({ type: 'parallel-search', objective: 'Official actions by the mayor', queries: ['Mamdani mayor announces'], publisher: 'Web search' }, fetchFn, '2026-11-01', {
      env: { PARALLEL_API_KEY: 'test-key-xyz' },
    });
    expect(seen.url).toBe(PARALLEL_SEARCH_URL);
    expect(seen.init.method).toBe('POST');
    expect(seen.init.headers['x-api-key']).toBe('test-key-xyz');
    const body = JSON.parse(seen.init.body);
    expect(body).toEqual({ objective: 'Official actions by the mayor', search_queries: ['Mamdani mayor announces'] });
    expect(JSON.stringify(body)).not.toMatch(/test-key-xyz/);
    expect(docs.map((d) => d.url)).toEqual([
      'https://www.nyc.gov/mayors-office/news/2026/11/example',
      'https://legistar.council.nyc.gov/LegislationDetail.aspx?ID=1',
    ]);
    expect(docs[0]).toMatchObject({ title: 'Mayor announces a plan', date: '2026-11-20', kind: 'web-search', adapter: 'parallel-search' });
    expect(docs[1].date).toBeNull(); // a malformed date is dropped, not guessed
  });

  it('fails loudly on an HTTP error, so the job logs it', async () => {
    await expect(parallelSearch({ type: 'parallel-search', objective: 'x', queries: ['x'] }, async () => new Response('no', { status: 401 }), '2026-11-01', { env: { PARALLEL_API_KEY: 'k' } })).rejects.toThrow(/HTTP 401/);
  });

  it('needs an objective and at least one query', async () => {
    await expect(parallelSearch({ type: 'parallel-search', queries: ['x'] }, async () => new Response('{}'), '2026-11-01', { env: { PARALLEL_API_KEY: 'k' } })).rejects.toThrow(/objective/);
  });

  it('is configured only for Mamdani, as an extra source next to Firecrawl', () => {
    const mayor = politicians.find((p) => p.id === 'zohran-mamdani');
    expect(mayor.sourceAdapters.some((a) => a.type === 'parallel-search')).toBe(true);
    expect(mayor.sourceAdapters.some((a) => a.type === 'firecrawl-search')).toBe(true);
    for (const p of politicians.filter((x) => x.id !== 'zohran-mamdani')) {
      expect((p.sourceAdapters || []).some((a) => a.type === 'parallel-search')).toBe(false);
    }
  });

  it('parses only https results on the official hosts', () => {
    expect(parseParallelResults({ results: RESULTS.results }).map((d) => d.adapter)).toEqual(['parallel-search', 'parallel-search']);
  });
});
