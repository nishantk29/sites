// Checkbook NYC (the Comptroller's spending and budget API): an XML POST to
// https://www.checkbooknyc.com/api. No key. The request asks for one type of
// data with search criteria; the answer's matching <column> values are summed.
// Checkbook gives no last-updated date, so the value counts as of the check.
// Built from the published API guide; see docs/auto-rating.md for what is not
// yet checked against a live answer.
import { fetchText, fillTemplate } from './http.js';

export const ENDPOINT = 'https://www.checkbooknyc.com/api';
const xmlEscape = (s) => String(s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
const NAME_RE = /^[a-z_]+$/;

/** Pure: request body. params: { typeOfData, criteria: { name: value }, column, maxRecords? } */
export function buildRequest(params) {
  const crit = Object.entries(params.criteria || {})
    .filter(([name]) => NAME_RE.test(name))
    .map(([name, value]) => `<criteria><name>${name}</name><type>value</type><value>${xmlEscape(value)}</value></criteria>`)
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?><request><type_of_data>${xmlEscape(params.typeOfData)}</type_of_data><records_from>1</records_from><max_records>${Math.min(Number(params.maxRecords) || 1000, 20000)}</max_records><search_criteria>${crit}</search_criteria><response_columns><column>${params.column}</column></response_columns></request>`;
}

/** Pure: sums every <column> value; ambiguous on failure, no rows, or more rows than returned. */
export function parseResponse(xml, column) {
  if (!NAME_RE.test(column || '')) return { ambiguous: true, reason: 'bad column name' };
  const result = /<result>\s*([a-z]+)\s*<\/result>/i.exec(xml)?.[1]?.toLowerCase();
  if (result && result !== 'success') return { ambiguous: true, reason: `Checkbook answered ${result}` };
  const values = [...xml.matchAll(new RegExp(`<${column}>\\s*([-0-9.,]+)\\s*</${column}>`, 'g'))].map((m) => Number(m[1].replace(/,/g, '')));
  if (!values.length || values.some((v) => !Number.isFinite(v))) return { ambiguous: true, reason: 'no numeric values in the answer' };
  const total = Number(/<record_count>\s*(\d+)\s*<\/record_count>/.exec(xml)?.[1] || values.length);
  if (total > values.length) return { ambiguous: true, reason: `answer has ${total} records but only ${values.length} were returned` };
  return { value: values.reduce((a, b) => a + b, 0), records: values.length };
}

export default async function checkbook(criteria, ctx) {
  const params = criteria.params || {};
  if (!params.typeOfData || !NAME_RE.test(params.column || '')) return { ok: false, reason: 'criteria needs params.typeOfData and params.column' };
  const res = await fetchText(ctx.fetch, ENDPOINT, { method: 'POST', body: buildRequest(params), headers: { 'content-type': 'application/xml', accept: 'application/xml' }, cache: ctx.cache, sleep: ctx.sleep });
  const parsed = parseResponse(res.text, params.column);
  const evidenceUrl = fillTemplate(criteria.evidenceUrl, params);
  if (parsed.ambiguous) return { ok: true, ambiguous: true, reason: parsed.reason, evidenceUrl };
  return { ok: true, value: parsed.value, sourceUpdated: ctx.today, evidenceUrl, numbers: { value: parsed.value, records: parsed.records }, note: 'Checkbook gives no update date; value is as of the check' };
}
