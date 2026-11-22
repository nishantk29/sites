// Congress.gov API v3 client. The key is read from CONGRESS_GOV_API_KEY and
// is never logged, written, or placed in the request URL of error messages.
// Official short titles are preferred as the plain-English title. CRS
// summaries are copied when the API provides them; nothing is invented.

export const API_BASE = 'https://api.congress.gov/v3';

const TYPE_PATH = {
  HR: 'house-bill',
  S: 'senate-bill',
  HJRES: 'house-joint-resolution',
  SJRES: 'senate-joint-resolution',
  HCONRES: 'house-concurrent-resolution',
  SCONRES: 'senate-concurrent-resolution',
  HRES: 'house-resolution',
  SRES: 'senate-resolution',
};

export function billPathType(type) {
  const t = String(type || '').replace(/[.\s]/g, '').toUpperCase();
  return TYPE_PATH[t] || `house-bill`;
}

export function congressGovBillUrl(congress, type, number) {
  return `https://www.congress.gov/bill/${congress}th-congress/${billPathType(type)}/${number}`;
}

export function pickPlainTitle(bill) {
  const titles = bill?.title || bill?.titles || [];
  // API bill object may have title (official) plus titles[] with titleType
  if (Array.isArray(bill?.titles)) {
    const short = bill.titles.find((t) => /short title/i.test(t.titleType || t.type || '') && t.title);
    if (short?.title) return { title: short.title, kind: 'short-title' };
  }
  if (bill?.shortTitle) return { title: bill.shortTitle, kind: 'short-title' };
  if (typeof bill?.title === 'string' && bill.title) return { title: bill.title, kind: 'official-title' };
  return { title: null, kind: null };
}

export function pickCrsSummary(bill) {
  const list = bill?.summaries || bill?.summary || [];
  const arr = Array.isArray(list) ? list : list?.summaries || [];
  const crs = arr.find((s) => /crs/i.test(s.source || s.versionCode || '') && (s.text || s.textUrl));
  const any = crs || arr.find((s) => s.text);
  if (!any?.text) return null;
  return { text: any.text, source: any.source || 'CRS', date: any.updateDate || any.actionDate || null };
}

async function getJson(url, { apiKey, fetchFn = fetch } = {}) {
  if (!apiKey) throw new Error('CONGRESS_GOV_API_KEY is not set');
  const u = new URL(url);
  u.searchParams.set('api_key', apiKey);
  u.searchParams.set('format', 'json');
  const res = await fetchFn(u.toString(), { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`congress.gov HTTP ${res.status} for ${u.pathname}`);
  return res.json();
}

export async function paged(url, listKey, { apiKey, fetchFn, limit = 250, maxPages = 20 } = {}) {
  const items = [];
  let offset = 0;
  for (let page = 0; page < maxPages; page++) {
    const u = new URL(url);
    u.searchParams.set('limit', String(limit));
    u.searchParams.set('offset', String(offset));
    const json = await getJson(u.toString(), { apiKey, fetchFn });
    const batch = json[listKey] || [];
    items.push(...batch);
    const pag = json.pagination || {};
    offset += batch.length;
    if (!batch.length || (pag.count != null && items.length >= pag.count) || batch.length < limit) break;
  }
  return items;
}

export async function memberSponsored(bioguide, { apiKey, fetchFn, congress } = {}) {
  const url = `${API_BASE}/member/${encodeURIComponent(bioguide)}/sponsored-legislation`;
  const items = await paged(url, 'sponsoredLegislation', { apiKey, fetchFn });
  return congress ? items.filter((b) => Number(b.congress) === Number(congress)) : items;
}

export async function memberCosponsored(bioguide, { apiKey, fetchFn, congress } = {}) {
  const url = `${API_BASE}/member/${encodeURIComponent(bioguide)}/cosponsored-legislation`;
  const items = await paged(url, 'cosponsoredLegislation', { apiKey, fetchFn });
  return congress ? items.filter((b) => Number(b.congress) === Number(congress)) : items;
}

export async function billDetail(congress, type, number, { apiKey, fetchFn } = {}) {
  const typ = String(type).replace(/[.\s]/g, '').toLowerCase();
  const json = await getJson(`${API_BASE}/bill/${congress}/${typ}/${number}`, { apiKey, fetchFn });
  return json.bill || json;
}

export function normalizeBill(bill, { role, memberBioguide } = {}) {
  const type = bill.type || bill.number?.replace?.(/\d+/g, '') || bill.type;
  const number = bill.number || bill.billNumber;
  const congress = bill.congress;
  const picked = pickPlainTitle(bill);
  const summary = pickCrsSummary(bill);
  const url = bill.url && String(bill.url).startsWith('https://www.congress.gov')
    ? bill.url.split('?')[0]
    : congressGovBillUrl(congress, type, String(number).replace(/^[A-Za-z.]+/, '') || number);
  const num = String(number).replace(/^[A-Za-z.\s]+/, '');
  return {
    id: `${congress}-${String(type).replace(/[.\s]/g, '').toLowerCase()}-${num}`,
    congress: Number(congress),
    type: String(type).replace(/[.\s]/g, '').toUpperCase(),
    number: num,
    title: picked.title,
    titleKind: picked.kind,
    officialTitle: typeof bill.title === 'string' ? bill.title : null,
    summary: summary?.text || null,
    summarySource: summary ? 'CRS' : null,
    introducedDate: bill.introducedDate || null,
    latestAction: bill.latestAction?.text || bill.latestAction?.description || null,
    latestActionDate: bill.latestAction?.actionDate || null,
    url,
    sponsorBioguide: bill.sponsors?.[0]?.bioguideId || (role === 'sponsor' ? memberBioguide : null),
    sources: [url, 'https://api.congress.gov/v3'],
  };
}


export function htmlToText(html) {
  if (!html) return null;
  let s = String(html);
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<\/p>/gi, '\n');
  s = s.replace(/<\/div>/gi, '\n');
  s = s.replace(/<[^>]+>/g, '');
  s = s.replace(/&nbsp;/gi, ' ');
  s = s.replace(/&amp;/g, '&');
  s = s.replace(/&lt;/g, '<');
  s = s.replace(/&gt;/g, '>');
  s = s.replace(/&quot;/g, '"');
  s = s.replace(/&#39;|&apos;/g, "'");
  s = s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
  s = s.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
  s = s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/[ \t]{2,}/g, ' ').trim();
  return s || null;
}

export function isBillItem(item) {
  if (!item) return false;
  const url = String(item.url || item.URL || '');
  if (/\/amendment\//i.test(url)) return false;
  if (item.type && item.number != null && item.congress != null) return true;
  return /\/bill\//i.test(url);
}

export function billIdFromItem(item, congress = item?.congress) {
  if (!item) return null;
  const type = String(item.type || '').replace(/[.\s]/g, '').toLowerCase();
  const number = String(item.number ?? '').replace(/^[A-Za-z.\s]+/, '');
  if (!type || !number || congress == null) return null;
  return `${congress}-${type}-${number}`;
}
