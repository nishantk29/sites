// Congress.gov API v3 bill detail, for criteria of kind "exists": has the bill
// become law? Uses the Worker secret CONGRESS_GOV_API_KEY when set, otherwise
// api.data.gov's shared DEMO_KEY (a low hourly limit, fine for a few bills a day).
// params: { congress, type (hr, s, ...), number }.
import { fetchText, fillTemplate } from './http.js';

const TYPE_RE = /^(hr|s|hjres|sjres|hconres|sconres|hres|sres)$/;

/** Pure: { exists, sourceUpdated } from a bill detail answer. */
export function parseBill(json) {
  const bill = json?.bill;
  if (!bill) return { ambiguous: true, reason: 'answer has no bill' };
  const laws = Array.isArray(bill.laws) ? bill.laws : [];
  const updated = String(bill.updateDate || bill.latestAction?.actionDate || '').slice(0, 10) || null;
  return { exists: laws.length > 0, sourceUpdated: updated, laws: laws.map((l) => `${l.type || 'Law'} ${l.number}`) };
}

export default async function congressBill(criteria, ctx) {
  const p = criteria.params || {};
  const type = String(p.type || '').toLowerCase();
  if (!Number.isInteger(Number(p.congress)) || !TYPE_RE.test(type) || !Number.isInteger(Number(p.number))) return { ok: false, reason: 'criteria needs params.congress, params.type and params.number' };
  const key = ctx.env?.CONGRESS_GOV_API_KEY || 'DEMO_KEY';
  const url = `https://api.congress.gov/v3/bill/${Number(p.congress)}/${type}/${Number(p.number)}?format=json&api_key=${encodeURIComponent(key)}`;
  const res = await fetchText(ctx.fetch, url, { headers: { accept: 'application/json' }, cache: ctx.cache, sleep: ctx.sleep });
  const parsed = parseBill(JSON.parse(res.text));
  const evidenceUrl = fillTemplate(criteria.evidenceUrl, p);
  if (parsed.ambiguous) return { ok: true, ambiguous: true, reason: parsed.reason, evidenceUrl };
  return { ok: true, exists: parsed.exists, sourceUpdated: parsed.sourceUpdated, evidenceUrl, numbers: { laws: parsed.laws.length } };
}
