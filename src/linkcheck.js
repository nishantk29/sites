// Weekly link check, run from the cron job. Checks a small rotating slice of
// the links on each page (official channels and cited sources): HEAD first,
// GET if HEAD is refused, with a timeout. A 404, 410 or DNS failure queues a
// "dead-link" entry for a person to review. It NEVER edits or removes a link.
//
// KV keys (bounded: at most batchSize + 2 writes per run):
//   state:linkcheck:cursor            { offset, total, updatedAt }
//   run:linkcheck:last                last run log
//   cand:<politicianId>:<sha16(dead-link:url)>   one per newly dead link
import { sha256Hex } from './lib.js';

export const LINKCHECK_BATCH = 12;
export const LINKCHECK_TIMEOUT_MS = 8000;
export const CURSOR_KEY = 'state:linkcheck:cursor';
export const LAST_KEY = 'run:linkcheck:last';
const DEAD_STATUSES = new Set([404, 410]);

/** Every link to check, deduplicated per politician, in a stable order. */
export function linkTargets(politicians) {
  const out = [];
  for (const p of politicians) {
    const byUrl = new Map();
    const add = (url, where) => {
      if (!url || !/^https:\/\//.test(url)) return;
      if (!byUrl.has(url)) { byUrl.set(url, { politicianId: p.id, url, where: [] }); out.push(byUrl.get(url)); }
      const w = byUrl.get(url).where;
      if (!w.includes(where)) w.push(where);
    };
    for (const c of p.channels || []) add(c.url, `Official channels: ${c.kind}`);
    add(p.termStartSource, 'Term start source');
    for (const item of p.items || []) for (const s of item.sources || []) add(s.url, `Source for item ${item.id}`);
  }
  return out;
}

export const deadLinkKey = async (politicianId, url) => `cand:${politicianId}:${(await sha256Hex(`dead-link:${url}`)).slice(0, 16)}`;

const isDnsError = (e) => {
  const text = `${e?.message || ''} ${e?.cause?.code || ''} ${e?.cause?.message || ''}`;
  return /ENOTFOUND|EAI_AGAIN|getaddrinfo|DNS|name not resolved|could not resolve/i.test(text);
};

async function attempt(url, method, fetch, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method, redirect: 'follow', signal: ctrl.signal, headers: { 'user-agent': 'promise-tracker-link-check/1.0' } });
    try { await res.body?.cancel?.(); } catch { /* ignore */ }
    return { status: res.status };
  } catch (e) {
    if (ctrl.signal.aborted) return { error: 'timeout' };
    return { error: isDnsError(e) ? 'dns' : String(e?.message || e).slice(0, 200) };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Checks one URL. Returns { status, error, dead }. Only 404, 410 and DNS
 * failures count as dead; timeouts, 403s (bot walls) and 5xx do not.
 */
export async function checkUrl(url, { fetch = globalThis.fetch, timeoutMs = LINKCHECK_TIMEOUT_MS } = {}) {
  let r = await attempt(url, 'HEAD', fetch, timeoutMs);
  const retry = r.error ? r.error !== 'dns' : (r.status === 405 || r.status === 403 || r.status === 501 || r.status === 400 || DEAD_STATUSES.has(r.status) || r.status >= 500);
  if (retry) r = await attempt(url, 'GET', fetch, timeoutMs);
  const dead = r.error === 'dns' || DEAD_STATUSES.has(r.status);
  return { status: r.status ?? null, error: r.error ?? null, dead };
}

export async function runLinkCheck({ env, politicians, fetch = globalThis.fetch, now = new Date(), batchSize = LINKCHECK_BATCH, timeoutMs = LINKCHECK_TIMEOUT_MS }) {
  const kv = env.QUEUE;
  const targets = linkTargets(politicians);
  const checkedAt = now.toISOString();
  const log = { startedAt: checkedAt, total: targets.length, checked: [], queued: 0 };
  if (!targets.length) { await kv.put(LAST_KEY, JSON.stringify(log)); return log; }
  const cursor = (await kv.get(CURSOR_KEY, 'json')) || { offset: 0 };
  const start = Number.isInteger(cursor.offset) && cursor.offset >= 0 ? cursor.offset % targets.length : 0;
  const n = Math.min(batchSize, targets.length);
  const slice = Array.from({ length: n }, (_, i) => targets[(start + i) % targets.length]);

  for (const t of slice) {
    const r = await checkUrl(t.url, { fetch, timeoutMs });
    log.checked.push({ politicianId: t.politicianId, url: t.url, status: r.status, error: r.error, dead: r.dead });
    if (!r.dead) continue;
    const key = await deadLinkKey(t.politicianId, t.url);
    if (await kv.get(key)) continue; // already queued (or dismissed by a person)
    await kv.put(key, JSON.stringify({
      kind: 'dead-link',
      politicianId: t.politicianId,
      url: t.url,
      title: t.url,
      where: t.where,
      httpStatus: r.status,
      error: r.error,
      checkedAt,
      date: null,
      adapter: 'link-check',
      matches: [],
      topics: [],
      status: 'new',
      createdAt: checkedAt,
    }));
    log.queued++;
  }
  await kv.put(CURSOR_KEY, JSON.stringify({ offset: (start + n) % targets.length, total: targets.length, updatedAt: checkedAt }));
  log.finishedAt = new Date().toISOString();
  await kv.put(LAST_KEY, JSON.stringify(log));
  return log;
}
