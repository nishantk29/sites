// Fallback for models the catalog does not hold: ask Notice Facile (free, no key) for a page about the model.
// We only link out to its pages. We never fetch or serve its files. We keep a result only when its model name
// appears in the query, because the API's loose matches are wrong too often (an iPhone 18 Pro query returns an
// iPhone 13). The API takes about 4 seconds, so results are cached at the edge for a day.
import { normalize } from './names.js';

const ENDPOINT = 'https://www.notice-facile.com/api/v1/search.php';

export async function findElsewhere(q, { fetchFn = fetch, timeoutMs = 6000 } = {}) {
  const query = String(q ?? '').trim().slice(0, 100);
  if (query.length < 3) return [];
  try {
    const url = `${ENDPOINT}?${new URLSearchParams({ q: query, lang: 'en', limit: '5' })}`;
    const res = await fetchFn(url, {
      headers: { 'user-agent': 'manuals-site/1.0', accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
      cf: { cacheEverything: true, cacheTtl: 86400 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (data?.match !== 'exact' || !Array.isArray(data.results)) return [];
    const asked = normalize(query);
    return data.results
      .filter((r) => typeof r?.url === 'string' && /^https:\/\/(www\.)?notice-facile\.com\//.test(r.url) && r.brand && r.model)
      .filter((r) => normalize(String(r.model)).length >= 2 && asked.includes(normalize(String(r.model))))
      .slice(0, 3)
      .map((r) => ({ title: `${r.brand} ${r.model}`.slice(0, 120), url: r.url }));
  } catch {
    return [];
  }
}
