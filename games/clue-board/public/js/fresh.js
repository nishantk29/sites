// The browser side of fresh trivia: ask our own Worker for extra categories, keep the answer in localStorage for a while, and
// fall back to nothing (the bundled starter set) on any failure. Never awaited by anything that starts a game.
// Everything that comes back is re-validated and shown as text only.
import { clean } from './content.js';

export const FRESH_KEY = 'cb.fresh';
export const FRESH_TTL_MS = 6 * 60 * 60 * 1000;     // reuse a good answer this long without asking again
export const FRESH_KEEP_MS = 7 * 24 * 60 * 60 * 1000; // a failed fetch may still use an answer this old
export const FRESH_TIMEOUT_MS = 3000;
export const MAX_FRESH = 10;

// Keep only well-formed categories, at most MAX_FRESH. clean() trims, drops extra fields and enforces length limits.
export function sanitize(data) {
  return clean({ categories: Array.isArray(data?.categories) ? data.categories.slice(0, MAX_FRESH * 2) : [], finals: [] }).categories.slice(0, MAX_FRESH);
}

function readCache(storage) {
  try { const v = JSON.parse(storage?.getItem(FRESH_KEY) || 'null'); return v && typeof v.at === 'number' ? { at: v.at, categories: sanitize(v) } : null; } catch { return null; }
}
function writeCache(storage, at, categories) { try { storage?.setItem(FRESH_KEY, JSON.stringify({ at, categories })); } catch { /* storage full or blocked */ } }

// Resolves to { categories, status } where status is 'fresh' (some came back, or a recent saved copy was used) or 'builtin'. Never rejects.
export async function loadFresh({ fetchImpl = globalThis.fetch, storage = null, now = Date.now(), timeoutMs = FRESH_TIMEOUT_MS, url = '/api/fresh' } = {}) {
  const cached = readCache(storage);
  if (cached?.categories.length && now - cached.at < FRESH_TTL_MS) return { categories: cached.categories, status: 'fresh' };
  const fallback = cached?.categories.length && now - cached.at < FRESH_KEEP_MS ? { categories: cached.categories, status: 'fresh' } : { categories: [], status: 'builtin' };
  if (typeof fetchImpl !== 'function') return fallback;
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  let timer;
  const timeout = new Promise((_, rej) => { timer = setTimeout(() => { ctl?.abort(); rej(new Error('timeout')); }, timeoutMs); });
  try {
    const res = await Promise.race([fetchImpl(url, { signal: ctl?.signal, cache: 'no-store' }), timeout]);
    if (!res?.ok) return fallback;
    const categories = sanitize(await Promise.race([res.json(), timeout]));
    if (!categories.length) return fallback;
    writeCache(storage, now, categories);
    return { categories, status: 'fresh' };
  } catch { return fallback; } finally { clearTimeout(timer); }
}

export const freshLine = (status) => (status === 'fresh' ? 'Fresh questions loaded.' : status === 'loading' ? 'Looking for fresh questions…' : 'Fresh questions didn’t load, so you’ll play with the built-in clues.');
