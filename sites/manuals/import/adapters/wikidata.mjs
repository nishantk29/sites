// Wikidata items that carry a "user manual URL" (property P2078). Wikidata data is CC0. One SPARQL request, no key;
// the User-Agent names the site only. Software is left out here by class name; the rest is kept for the library.
const ENDPOINT = 'https://query.wikidata.org/sparql';
const QUERY = `SELECT ?item ?itemLabel ?url ?makerLabel ?classLabel WHERE {
  ?item wdt:P2078 ?url .
  OPTIONAL { ?item wdt:P176 ?maker . }
  OPTIONAL { ?item wdt:P31 ?class . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`;
const SOFTWARE = /software|program|application|app\b|video game|website|operating system|library|framework|programming language/i;

export async function fetchManualLinks(fetchFn = fetch) {
  const res = await fetchFn(`${ENDPOINT}?query=${encodeURIComponent(QUERY)}`, {
    headers: { accept: 'application/sparql-results+json', 'user-agent': 'manuals.hatethespurs.com library loader' },
  });
  if (!res.ok) throw new Error(`Wikidata answered ${res.status}`);
  const rows = (await res.json()).results.bindings.map((b) => ({
    id: b.item.value.split('/').pop(), title: b.itemLabel?.value ?? '', url: b.url.value, maker: b.makerLabel?.value ?? '', cls: b.classLabel?.value ?? '',
  }));
  const seen = new Set();
  return rows.filter((r) => /^https?:\/\//.test(r.url) && !SOFTWARE.test(r.cls) && !/^Q\d+$/.test(r.title) && !seen.has(r.url) && seen.add(r.url));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = await fetchManualLinks();
  const by = (f) => Object.entries(rows.reduce((m, r) => ((m[f(r)] = (m[f(r)] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]);
  console.log(`links kept: ${rows.length}; with a maker: ${rows.filter((r) => r.maker).length}`);
  console.log('top classes:', by((r) => r.cls || '(none)').slice(0, 25).map(([c, n]) => `${c} ${n}`).join('; '));
  console.log('top hosts:', by((r) => new URL(r.url).host).slice(0, 15).map(([c, n]) => `${c} ${n}`).join('; '));
  console.log('sample:'); rows.slice(0, 15).forEach((r) => console.log(`  ${r.maker} | ${r.title} | ${r.cls} | ${r.url}`));
}
