// Searches the web through Parallel for a visitor whose search found nothing here. Parallel's terms (read 2026-12-22)
// shape this: one query's results serve that one visitor, so nothing is cached or saved into the index, and the visitor
// must have agreed to our web search terms first. Only the $1 per 1,000 mode is used and the daily cap keeps a month
// inside the $5 of free credit: 150 x 31 = 4,650 searches.
export const DAILY_CAP = 150;
export const VISITOR_CAP = 10;
const ENDPOINT = 'https://api.parallel.ai/v1/search';
// Their terms forbid links deep into their sites.
const EXCLUDE = ['ikea.com'];

// `usage` counts calls: add(key) returns the new total. It must be shared storage in production.
// Returns null when the web was not searched, so the page shows the usual links to other archives instead.
export async function searchWeb(q, { key, usage, agreed, visitor = 'anon', fetchFn = fetch, now = new Date(), timeoutMs = 4000 }) {
  const words = String(q ?? '').trim().slice(0, 200);
  if (!key || !agreed || words.length < 3) return null;
  try {
    const day = now.toISOString().slice(0, 10);
    if ((await usage.add(`web|${day}|${visitor}`)) > VISITOR_CAP || (await usage.add(`web|${day}`)) > DAILY_CAP) return null;
    const res = await fetchFn(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key },
      body: JSON.stringify({
        objective: 'Find the product manual, or the official page it is on, for what the visitor typed.',
        search_queries: [`${words} manual`],
        mode: 'fast',
        advanced_settings: { max_results: 8, source_policy: { exclude_domains: EXCLUDE } },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data.results ?? [])
      .filter((r) => /^https:\/\//.test(r.url ?? ''))
      .map((r) => ({ title: String(r.title || r.url).slice(0, 160), url: r.url }));
  } catch {
    return null;
  }
}
