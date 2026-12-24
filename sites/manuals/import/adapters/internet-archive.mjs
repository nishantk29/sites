// Internet Archive's Manual Library. We read titles through its search API and link to each item's page; no file is
// copied. The "manualzilla" upload is a bulk scrape full of junk, so it is never asked for.
// Uses advancedsearch.php: on 2026-12-22 the scrape API, asked for 100 at a time, returned the same items whatever
// title was asked for. advancedsearch stops at 10,000 results a query, which is enough for one brand's share.
export const id = 'internet-archive';
export const label = 'Internet Archive';

const ENDPOINT = 'https://archive.org/advancedsearch.php';
const ROWS = 1000;
const MOST = 10_000;
const AGENT = 'manuals-import/1.0 (+https://manuals.hatethespurs.com)';
const OTHER_LANGUAGES = 'ger OR fre OR ita OR spa OR dut OR por OR rus OR jpn OR chi';

export function query(brand, range = null) {
  const names = [brand.name, ...brand.also].map((n) => `"${n}"`).join(' OR ');
  const when = range ? ` AND publicdate:[${range[0]} TO ${range[1]}]` : '';
  return `collection:manuals AND title:(${names}) AND -subject:manualzilla AND -language:(${OTHER_LANGUAGES})${when}`;
}

export const pageUrl = (identifier) => `https://archive.org/details/${encodeURIComponent(identifier)}`;
export const embedUrl = (identifier) => `https://archive.org/embed/${encodeURIComponent(identifier)}`;

// Most-downloaded first, so a capped import keeps what people look for.
export async function* items(brand, { limit = 100, fetchFn = fetch, range = null } = {}) {
  const want = Math.min(limit, MOST);
  let sent = 0;
  for (let page = 1; sent < want; page += 1) {
    const params = new URLSearchParams([['q', query(brand, range)], ['fl[]', 'identifier'], ['fl[]', 'title'], ['fl[]', 'subject'], ['sort[]', 'downloads desc'], ['rows', String(ROWS)], ['page', String(page)], ['output', 'json']]);
    const res = await fetchFn(`${ENDPOINT}?${params}`, { headers: { 'user-agent': AGENT } });
    if (!res.ok) throw new Error(`internet-archive: HTTP ${res.status} for ${brand.name}`);
    const docs = (await res.json()).response?.docs ?? [];
    for (const d of docs) {
      if (sent >= want) return;
      sent += 1;
      yield { source: id, title: String(d.title ?? ''), subject: [].concat(d.subject ?? []).slice(0, 12), url: pageUrl(d.identifier), embed: embedUrl(d.identifier) };
    }
    if (docs.length < ROWS) return;
  }
}

// How many items the Archive holds for a brand (used to size the load before it runs).
export async function count(brand, { fetchFn = fetch, range = null } = {}) {
  const params = new URLSearchParams([['q', query(brand, range)], ['fl[]', 'identifier'], ['rows', '0'], ['output', 'json']]);
  const res = await fetchFn(`${ENDPOINT}?${params}`, { headers: { 'user-agent': AGENT } });
  if (!res.ok) throw new Error(`internet-archive: HTTP ${res.status} for ${brand.name}`);
  return (await res.json()).response?.numFound ?? 0;
}

// advancedsearch stops at 10,000 results a query, so a brand with more is read in date windows (by the day an item was
// added), each window halved until it holds 10,000 or fewer. Every item falls in exactly one window.
export async function* allItems(brand, { fetchFn = fetch, from = '2005-01-01', to = '2026-12-31', total = null } = {}) {
  const n = total ?? await count(brand, { fetchFn });
  if (n <= MOST) { yield* items(brand, { limit: MOST, fetchFn }); return; }
  yield* windowed(brand, from, to, { fetchFn });
}

async function* windowed(brand, from, to, { fetchFn }) {
  const range = [`${from}T00:00:00Z`, `${to}T23:59:59Z`];
  const n = await count(brand, { fetchFn, range });
  if (n === 0) return;
  const days = (Date.parse(to) - Date.parse(from)) / 86_400_000;
  if (n <= MOST || days < 1) { yield* items(brand, { limit: MOST, fetchFn, range }); return; }
  const mid = new Date(Date.parse(from) + Math.floor(days / 2) * 86_400_000).toISOString().slice(0, 10);
  const next = new Date(Date.parse(mid) + 86_400_000).toISOString().slice(0, 10);
  yield* windowed(brand, from, mid, { fetchFn });
  yield* windowed(brand, next, to, { fetchFn });
}
