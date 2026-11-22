// Rate-limited Congress.gov API client with a cache directory that must live
// outside the git repo. The API key is never written to disk, cache keys, or
// error messages.

import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';

export const API_BASE = 'https://api.congress.gov/v3';
export const MAX_PER_HOUR = 4500;
export const MIN_SPACING_MS = 800;

export function defaultCacheDir() {
  return process.env.CONGRESS_CACHE_DIR || '/workspace/cache/congress-gov';
}

function safePath(pathname, search) {
  const params = new URLSearchParams(search);
  params.delete('api_key');
  const q = [...params.entries()].sort().map(([k, v]) => `${k}=${v}`).join('&');
  const raw = q ? `${pathname}?${q}` : pathname;
  const hash = createHash('sha1').update(raw).digest('hex').slice(0, 16);
  const flat = pathname.replace(/^\/+|\/+$/g, '').replace(/[^a-z0-9/_-]+/gi, '_') || 'root';
  return { rel: join(flat, `${hash}.json`), key: raw };
}

export function createLimiter({ maxPerHour = MAX_PER_HOUR, minSpacingMs = MIN_SPACING_MS } = {}) {
  const times = [];
  let last = 0;
  return async function acquire() {
    const now0 = Date.now();
    const waitSpace = last + minSpacingMs - now0;
    if (waitSpace > 0) await new Promise((r) => setTimeout(r, waitSpace));
    while (true) {
      const cutoff = Date.now() - 60 * 60 * 1000;
      while (times.length && times[0] < cutoff) times.shift();
      if (times.length < maxPerHour) {
        const t = Date.now();
        times.push(t);
        last = t;
        return { usedThisHour: times.length };
      }
      const wait = times[0] + 60 * 60 * 1000 - Date.now() + 50;
      await new Promise((r) => setTimeout(r, Math.max(50, wait)));
    }
  };
}

export function createApiClient({ apiKey, cacheDir = defaultCacheDir(), fetchFn = fetch, limiter, force = false } = {}) {
  if (!apiKey) throw new Error('CONGRESS_GOV_API_KEY is not set');
  const acquire = limiter || createLimiter();
  const stats = { hits: 0, misses: 0, errors: 0 };
  mkdirSync(cacheDir, { recursive: true });

  async function get(pathname, params = {}) {
    const u = new URL(API_BASE + pathname);
    for (const [k, v] of Object.entries(params)) {
      if (v != null && v !== '') u.searchParams.set(k, String(v));
    }
    u.searchParams.set('format', 'json');
    const { rel, key } = safePath(u.pathname, u.search);
    const dest = join(cacheDir, rel);
    if (!force && existsSync(dest)) {
      stats.hits++;
      return JSON.parse(readFileSync(dest, 'utf8'));
    }
    const usage = await acquire();
    const req = new URL(u.toString());
    req.searchParams.set('api_key', apiKey);
    const res = await fetchFn(req.toString(), { headers: { accept: 'application/json' } });
    if (!res.ok) {
      stats.errors++;
      throw new Error(`congress.gov HTTP ${res.status} for ${pathname} (hour=${usage.usedThisHour})`);
    }
    const json = await res.json();
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, JSON.stringify(json));
    stats.misses++;
    return json;
  }

  async function paged(pathname, listKey, { params = {}, limit = 250, maxPages = 200, onPage } = {}) {
    const items = [];
    let offset = 0;
    for (let page = 0; page < maxPages; page++) {
      const json = await get(pathname, { ...params, limit, offset });
      const batch = json[listKey] || [];
      items.push(...batch);
      onPage?.({ offset, batch: batch.length, total: json.pagination?.count, items: items.length });
      offset += batch.length;
      const pag = json.pagination || {};
      if (!batch.length || (pag.count != null && items.length >= pag.count) || batch.length < limit) break;
    }
    return items;
  }

  return { get, paged, stats, cacheDir };
}
