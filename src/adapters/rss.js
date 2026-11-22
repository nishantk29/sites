// Generic RSS 2.0 / Atom adapter. config: { url, kind? }
// Regex-based parsing (Workers have no DOMParser); good enough for
// well-formed feeds.

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decode(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m)
    .replace(/<\/?[a-z][^>]*>/gi, '') // entity-encoded markup, e.g. &lt;p&gt;
    .replace(/\s+/g, ' ')
    .trim();
}

const tag = (block, name) => {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i').exec(block);
  return m ? m[1] : '';
};

function toIsoDay(s) {
  const t = Date.parse(decode(s));
  return Number.isNaN(t) ? null : new Date(t).toISOString().slice(0, 10);
}

/** Parses feed XML into docs. Pure; exported for tests. */
export function parseFeed(xml, config = {}) {
  const kind = config.kind || 'feed';
  const docs = [];
  for (const m of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)) {
    const b = m[1];
    const url = decode(tag(b, 'link')) || decode(tag(b, 'guid'));
    docs.push({ url, title: decode(tag(b, 'title')), summary: decode(tag(b, 'description')).slice(0, 500), date: toIsoDay(tag(b, 'pubDate') || tag(b, 'dc:date')), kind, adapter: 'rss' });
  }
  for (const m of xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)) {
    const b = m[1];
    const links = [...b.matchAll(/<link\b([^>]*)\/?>/gi)].map((l) => l[1]);
    const alt = links.find((a) => /rel=["']alternate["']/i.test(a)) || links.find((a) => !/rel=/i.test(a)) || links[0] || '';
    const href = /href=["']([^"']+)["']/i.exec(alt)?.[1] || '';
    docs.push({ url: decode(href), title: decode(tag(b, 'title')), summary: decode(tag(b, 'summary')).slice(0, 500), date: toIsoDay(tag(b, 'published') || tag(b, 'updated')), kind, adapter: 'rss' });
  }
  return docs.filter((d) => /^https:\/\//.test(d.url) && d.title);
}

export default async function rss(config, fetch, since) {
  const res = await fetch(config.url, { headers: { accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' } });
  if (!res.ok) throw new Error(`rss ${config.url}: HTTP ${res.status}`);
  const docs = parseFeed(await res.text(), config);
  return docs.filter((d) => !since || !d.date || d.date >= since);
}
