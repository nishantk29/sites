// Optional web search through Firecrawl (POST https://api.firecrawl.dev/v2/search).
// It only finds candidate pages. Every result is a candidate for review, and the
// headline check at approval is the gate. Off unless the Worker secret
// FIRECRAWL_API_KEY is set, so the weekly job never fails without it.
// Cost: 2 credits per 10 results. One search per politician per week is well
// inside the free plan's 1,000 credits a month.

export const FIRECRAWL_SEARCH_URL = 'https://api.firecrawl.dev/v2/search';
const DEFAULT_DOMAINS = ['www.nyc.gov', 'legistar.council.nyc.gov'];

/** Turns a search response into candidate docs. Pure; exported for tests. */
export function parseFirecrawlResults(json, config = {}) {
  const docs = [];
  for (const r of json?.data?.web || []) {
    const url = String(r.url || '').trim();
    const title = String(r.title || r.metadata?.title || '').replace(/\s+/g, ' ').trim();
    if (!/^https:\/\//.test(url) || !title) continue;
    docs.push({
      url,
      title,
      date: null,
      kind: 'web-search',
      adapter: 'firecrawl-search',
      summary: String(r.description || '').slice(0, 500),
      publisher: config.publisher || null,
    });
  }
  return docs;
}

/** Adapter contract: (config, fetch, since, ctx) => docs. Never logs the key. */
export default async function firecrawlSearch(config, fetch, since, ctx = {}) {
  const log = ctx.log || (() => {});
  const key = ctx.env?.FIRECRAWL_API_KEY;
  if (!key) {
    ctx.skip?.('FIRECRAWL_API_KEY not set');
    return [];
  }
  if (!config.query) throw new Error('firecrawl-search needs a query');
  const body = {
    query: config.query,
    limit: Math.min(Number(config.limit) || 10, 10),
    sources: [{ type: 'web' }],
    includeDomains: config.includeDomains || DEFAULT_DOMAINS,
    tbs: 'qdr:w', // past week only; repeat results dedupe on URL
  };
  const res = await fetch(FIRECRAWL_SEARCH_URL, {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`firecrawl search HTTP ${res.status}`);
  const docs = parseFirecrawlResults(await res.json(), config);
  log(`firecrawl search returned ${docs.length} result(s)`);
  return docs;
}
