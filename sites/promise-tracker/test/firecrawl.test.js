import { describe, expect, it } from 'vitest';
import firecrawlSearch, { FIRECRAWL_SEARCH_URL, parseFirecrawlResults } from '../src/adapters/firecrawl-search.js';
import { adapters } from '../src/adapters/index.js';
import { politicians } from '../src/generated/registry.js';

const RESULTS = {
  success: true,
  data: {
    web: [
      { url: 'https://www.nyc.gov/mayors-office/news/2026/11/example', title: 'Mayor announces  a new plan', description: 'Official release.' },
      { url: 'http://insecure.example.com/x', title: 'Not https' },
      { url: 'https://www.nyc.gov/mayors-office/news/2026/11/untitled', title: '' },
    ],
  },
};

describe('firecrawl-search adapter', () => {
  it('is registered and is off without the FIRECRAWL_API_KEY secret', async () => {
    expect(adapters['firecrawl-search']).toBe(firecrawlSearch);
    let skipped = null;
    const calls = [];
    const docs = await firecrawlSearch({ type: 'firecrawl-search', query: 'x' }, async (...a) => { calls.push(a); return new Response('{}'); }, '2026-11-01', {
      env: {},
      skip: (r) => { skipped = r; },
    });
    expect(docs).toEqual([]);
    expect(skipped).toMatch(/not set/);
    expect(calls).toHaveLength(0);
  });

  it('posts one search restricted to official domains, with the key only in the header', async () => {
    let seen;
    const fetchFn = async (url, init) => {
      seen = { url, init };
      return Response.json(RESULTS);
    };
    const docs = await firecrawlSearch({ type: 'firecrawl-search', query: '"Zohran Mamdani" mayor', limit: 10, publisher: 'Web search' }, fetchFn, '2026-11-01', {
      env: { FIRECRAWL_API_KEY: 'test-key-123' },
    });
    expect(seen.url).toBe(FIRECRAWL_SEARCH_URL);
    expect(seen.init.method).toBe('POST');
    expect(seen.init.headers.authorization).toBe('Bearer test-key-123');
    const body = JSON.parse(seen.init.body);
    expect(body.includeDomains).toEqual(['www.nyc.gov', 'legistar.council.nyc.gov']);
    expect(body.limit).toBe(10);
    expect(body.tbs).toBe('qdr:w');
    expect(JSON.stringify(body)).not.toMatch(/test-key-123/);
    expect(docs).toHaveLength(1); // the http and untitled results are dropped
    expect(docs[0]).toMatchObject({ title: 'Mayor announces a new plan', kind: 'web-search', adapter: 'firecrawl-search' });
  });

  it('caps results at 10 and fails loudly on an HTTP error, so the job logs it', async () => {
    let body;
    await firecrawlSearch({ type: 'firecrawl-search', query: 'x', limit: 50 }, async (u, init) => { body = JSON.parse(init.body); return Response.json({ data: { web: [] } }); }, '2026-11-01', { env: { FIRECRAWL_API_KEY: 'k' } });
    expect(body.limit).toBe(10);
    await expect(firecrawlSearch({ type: 'firecrawl-search', query: 'x' }, async () => new Response('no', { status: 402 }), '2026-11-01', { env: { FIRECRAWL_API_KEY: 'k' } })).rejects.toThrow(/HTTP 402/);
  });

  it('parses only https results with a title', () => {
    expect(parseFirecrawlResults({ data: { web: RESULTS.data.web } }).map((d) => d.url)).toEqual(['https://www.nyc.gov/mayors-office/news/2026/11/example']);
  });

  it('is configured only for Mamdani in the data, and only as an extra source', () => {
    const mayor = politicians.find((p) => p.id === 'zohran-mamdani');
    const entry = mayor.sourceAdapters.find((a) => a.type === 'firecrawl-search');
    expect(entry.query).toMatch(/Zohran Mamdani/);
    expect(mayor.sourceAdapters.filter((a) => a.type === 'legistar')).toHaveLength(1);
    for (const p of politicians.filter((x) => x.id !== 'zohran-mamdani')) {
      expect((p.sourceAdapters || []).some((a) => a.type === 'firecrawl-search')).toBe(false);
    }
  });
});
