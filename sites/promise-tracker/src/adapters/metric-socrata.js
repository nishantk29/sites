// Socrata open data portals: NYC Open Data (data.cityofnewyork.us) and
// New York State (data.ny.gov). One SoQL query that must return exactly one
// row with a number, plus the dataset's metadata for its last-updated time.
// No key needed; an app token (Worker secret SOCRATA_APP_TOKEN) raises the
// rate limit and makes the occasional anonymous 503 rarer.
import { fetchText, fillTemplate } from './http.js';

export const DOMAINS = { 'nyc-open-data': 'data.cityofnewyork.us', 'ny-open-data': 'data.ny.gov' };
const DATASET_RE = /^[a-z0-9]{4}-[a-z0-9]{4}$/;

export function queryUrl(domain, params) {
  const q = new URLSearchParams();
  q.set('$select', params.select);
  if (params.where) q.set('$where', params.where);
  return `https://${domain}/resource/${params.dataset}.json?${q}`;
}

export const metaUrl = (domain, dataset) => `https://${domain}/api/views/${dataset}.json`;

/** Pure: one row, one numeric field, or ambiguous. */
export function parseValue(rows, field = 'value') {
  if (!Array.isArray(rows)) return { ambiguous: true, reason: 'answer is not a list of rows' };
  if (rows.length !== 1) return { ambiguous: true, reason: `expected 1 row, got ${rows.length}` };
  const raw = rows[0]?.[field];
  const value = raw === undefined || raw === null || raw === '' ? NaN : Number(raw);
  if (!Number.isFinite(value)) return { ambiguous: true, reason: `field ${field} is not a number` };
  return { value };
}

/** Pure: dataset metadata -> ISO day the rows last changed, or null. */
export function parseUpdated(meta) {
  const secs = Number(meta?.rowsUpdatedAt || meta?.dataUpdatedAt || 0);
  return secs > 0 ? new Date(secs * 1000).toISOString().slice(0, 10) : null;
}

export default async function socrata(criteria, ctx) {
  const domain = DOMAINS[criteria.source];
  const params = criteria.params || {};
  if (!domain) return { ok: false, reason: `unknown Socrata source ${criteria.source}` };
  if (!DATASET_RE.test(params.dataset || '') || !params.select) return { ok: false, reason: 'criteria needs params.dataset and params.select' };
  const headers = { accept: 'application/json' };
  if (ctx.env?.SOCRATA_APP_TOKEN) headers['x-app-token'] = ctx.env.SOCRATA_APP_TOKEN;
  const opts = { headers, cache: ctx.cache, sleep: ctx.sleep };
  const [data, meta] = [await fetchText(ctx.fetch, queryUrl(domain, params), opts), await fetchText(ctx.fetch, metaUrl(domain, params.dataset), opts)];
  const parsed = parseValue(JSON.parse(data.text), params.valueField || 'value');
  const evidenceUrl = fillTemplate(criteria.evidenceUrl, params);
  if (parsed.ambiguous) return { ok: true, ambiguous: true, reason: parsed.reason, evidenceUrl };
  return { ok: true, value: parsed.value, sourceUpdated: parseUpdated(JSON.parse(meta.text)), evidenceUrl, numbers: { value: parsed.value } };
}
