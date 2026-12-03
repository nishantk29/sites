// Optional web search through Parallel (POST https://api.parallel.ai/v1/search).
// It only finds candidate pages. Every result is a candidate for review, and
// the verbatim headline check at approval is the gate. Off unless the Worker
// secret PARALLEL_API_KEY is set, so the weekly job never fails without it.
// Use of Parallel is subject to its customer terms.

export const PARALLEL_SEARCH_URL = 'https://api.parallel.ai/v1/search';
/** Results are kept only from these official hosts, checked in code (the API has no domain filter we rely on). */
const ALLOWED_HOSTS = ['www.nyc.gov', 'nyc.gov', 'legistar.council.nyc.gov'];
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Turns a Parallel search response into candidate docs. Pure; exported for tests. */
export function parseParallelResults(json, config = {}) {
  const docs = [];
  for (const r of json?.results || []) {
    const url = String(r.url || '').trim();
    const title = String(r.title || '').replace(/\s+/g, ' ').trim();
    if (!/^https:\/\//.test(url) || !title) continue;
    let host;
    try { host = new URL(url).hostname; } catch { continue; }
    if (!ALLOWED_HOSTS.includes(host)) continue;
    const date = ISO_DAY.test(r.publish_date || '') ? r.publish_date : null;
    docs.push({
      url,
      title,
      date,
      kind: 'web-search',
      adapter: 'parallel-search',
      summary: (Array.isArray(r.excerpts) ? r.excerpts.join(' ') : '').replace(/\s+/g, ' ').slice(0, 500),
      publisher: config.publisher || null,
    });
  }
  return docs;
}

/** Adapter contract: (config, fetch, since, ctx) => docs. Never logs the key. */
export default async function parallelSearch(config, fetch, since, ctx = {}) {
  const log = ctx.log || (() => {});
  const key = ctx.env?.PARALLEL_API_KEY;
  if (!key) {
    ctx.skip?.('PARALLEL_API_KEY not set');
    return [];
  }
  if (!config.objective || !Array.isArray(config.queries) || config.queries.length === 0) {
    throw new Error('parallel-search needs an objective and at least one query');
  }
  const res = await fetch(PARALLEL_SEARCH_URL, {
    method: 'POST',
    headers: { 'x-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ objective: config.objective, search_queries: config.queries.slice(0, 3) }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`parallel search HTTP ${res.status}`);
  const docs = parseParallelResults(await res.json(), config);
  log(`parallel search kept ${docs.length} official result(s)`);
  return docs;
}
