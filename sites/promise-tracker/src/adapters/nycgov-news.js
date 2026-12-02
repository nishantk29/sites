// NYC Mayor's Office news search (public JSON, no key).
// GET https://www.nyc.gov/bin/nyc/articlesearch.json?pageSize=50&currentPage=N&types=<type>
// Results are newest first; we page until items are older than `since`.
import { parseLongDate } from '../lib.js';

const BASE = 'https://www.nyc.gov';
const ENDPOINT = `${BASE}/bin/nyc/articlesearch.json`;
const KIND = { 'press-releases': 'press-release', 'executive-orders': 'executive-order', statements: 'statement' };

export function normaliseLink(link) {
  const path = String(link || '').trim().replace(/\.html?$/i, '');
  return /^https?:\/\//i.test(path) ? path.replace(/^http:/i, 'https:') : `${BASE}${path.startsWith('/') ? '' : '/'}${path}`;
}

export function compileSkips(patterns = []) {
  return patterns.map((p) => new RegExp(p, 'i'));
}

/** Parses one response page into docs. Pure; exported for tests. */
export function parsePage(json, type, skips = []) {
  const docs = [];
  for (const r of json?.results || []) {
    const title = String(r.title || '').replace(/\s+/g, ' ').trim();
    if (!title || !r.link) continue;
    const date = parseLongDate(r.articleDate);
    docs.push({
      url: normaliseLink(r.link),
      title,
      date,
      kind: KIND[type] || type,
      adapter: 'nycgov-news',
      skipped: skips.some((re) => re.test(title)),
    });
  }
  return docs;
}

export default async function nycgovNews(config, fetch, since, ctx = {}) {
  const log = ctx.log || (() => {});
  const types = config.types || ['press-releases'];
  const pageSize = Math.min(Number(config.pageSize) || 50, 100);
  const maxPages = Math.min(Number(config.maxPagesPerType) || 4, 10);
  const skips = compileSkips(config.skipTitlePatterns);
  const out = [];
  let skipped = 0;

  for (const type of types) {
    for (let page = 1; page <= maxPages; page++) {
      const url = `${ENDPOINT}?pageSize=${pageSize}&currentPage=${page}&types=${encodeURIComponent(type)}`;
      const res = await fetch(url, { headers: { accept: 'application/json' } });
      if (!res.ok) throw new Error(`nycgov-news ${type} page ${page}: HTTP ${res.status}`);
      const json = await res.json();
      const docs = parsePage(json, type, skips);
      let reachedOld = docs.length === 0;
      for (const d of docs) {
        if (d.date && since && d.date < since) { reachedOld = true; continue; }
        if (d.skipped) { skipped++; continue; }
        delete d.skipped;
        out.push(d);
      }
      if (reachedOld || page >= (json.totalPages || 1)) break;
    }
  }
  if (skipped) log(`skipped ${skipped} by title pattern`);
  return out;
}
