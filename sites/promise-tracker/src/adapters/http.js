// Small fetch wrapper for the auto-rating sources: a timeout on every call,
// retries with backoff on 503, 429 and network errors (NYC Open Data answers
// anonymous calls with 503 now and then), and an optional per-run cache so two
// criteria that read the same URL cost one request.

export const USER_AGENT = 'CityHallExplained/1.0 (+https://cityhall.hatethespurs.com/methodology/)';
const RETRY_STATUS = new Set([429, 503]);
const realSleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Returns { status, url, text }. Throws after the last try, or at once on any
 * other non-2xx answer. `sleep` is injectable so tests do not wait.
 */
export async function fetchText(fetchFn, url, { method = 'GET', headers = {}, body, timeoutMs = 15_000, retries = 2, sleep = realSleep, cache } = {}) {
  const cacheKey = `${method} ${url} ${body || ''}`;
  if (cache?.has(cacheKey)) return cache.get(cacheKey);
  let lastError = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await sleep(500 * 2 ** (attempt - 1));
    let res;
    try {
      res = await fetchFn(url, { method, body, headers: { 'user-agent': USER_AGENT, ...headers }, redirect: 'follow', signal: AbortSignal.timeout(timeoutMs) });
    } catch (e) {
      lastError = `request failed: ${String(e?.message || e).slice(0, 120)}`;
      continue;
    }
    if (RETRY_STATUS.has(res.status)) {
      lastError = `HTTP ${res.status}`;
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const out = { status: res.status, url: res.url || url, text: await res.text() };
    cache?.set(cacheKey, out);
    return out;
  }
  throw new Error(`${lastError} after ${retries + 1} tries`);
}

/** Fills {name} placeholders from params; unknown names are left as they are so validation can catch them. */
export function fillTemplate(template, params = {}) {
  return String(template).replace(/\{([a-zA-Z0-9_]+)\}/g, (m, k) => (params[k] === undefined ? m : encodeURIComponent(String(params[k]))));
}
