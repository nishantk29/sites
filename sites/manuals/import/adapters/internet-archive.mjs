// Internet Archive's Manual Library. We read titles through its search API and link to each item's page; no file is
// copied. The "manualzilla" upload is a bulk scrape full of junk, so it is never asked for.
// Not yet run against the live API: the build environment cannot reach archive.org.
export const id = 'internet-archive';
export const label = 'Internet Archive';

const ENDPOINT = 'https://archive.org/services/search/v1/scrape';
const AGENT = 'manuals-import/1.0 (+https://manuals.hatethespurs.com)';
const OTHER_LANGUAGES = 'ger OR fre OR ita OR spa OR dut OR por OR rus OR jpn OR chi';

export function query(brand) {
  const names = [brand.name, ...brand.also].map((n) => `"${n}"`).join(' OR ');
  return `collection:manuals AND title:(${names}) AND -subject:manualzilla AND -language:(${OTHER_LANGUAGES})`;
}

export const pageUrl = (identifier) => `https://archive.org/details/${encodeURIComponent(identifier)}`;
export const embedUrl = (identifier) => `https://archive.org/embed/${encodeURIComponent(identifier)}`;

// Most-downloaded first, so a capped import keeps what people look for.
export async function* items(brand, { limit = 100, fetchFn = fetch } = {}) {
  let cursor;
  let sent = 0;
  while (sent < limit) {
    const params = new URLSearchParams({ q: query(brand), fields: 'identifier,title', sorts: 'downloads desc', count: '100' });
    if (cursor) params.set('cursor', cursor);
    const res = await fetchFn(`${ENDPOINT}?${params}`, { headers: { 'user-agent': AGENT } });
    if (!res.ok) throw new Error(`internet-archive: HTTP ${res.status} for ${brand.name}`);
    const data = await res.json();
    for (const d of data.items ?? []) {
      if (sent >= limit) return;
      sent += 1;
      yield { source: id, title: String(d.title ?? ''), url: pageUrl(d.identifier), embed: embedUrl(d.identifier) };
    }
    cursor = data.cursor;
    if (!cursor) return;
  }
}
