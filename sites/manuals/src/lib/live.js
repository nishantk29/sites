// For a field we do not index (cars, tools, toys): ask the Internet Archive at search time and show only items it
// really returned. Nothing is made up and nothing is copied. An empty list means "none found".
const ENDPOINT = 'https://archive.org/advancedsearch.php';

export async function findInArchive(q, { fetchFn = fetch, timeoutMs = 4000 } = {}) {
  const words = String(q ?? '').toLowerCase().match(/[a-z0-9-]+/g)?.filter((w) => !/^(manual|owners?|s|the|for|a|my|pdf)$/.test(w)).slice(0, 6) ?? [];
  if (words.length < 2) return [];
  const params = new URLSearchParams({ q: `collection:manuals AND -subject:manualzilla AND title:(${words.map((w) => `"${w}"`).join(' AND ')})`, rows: '5', output: 'json' });
  params.append('fl[]', 'identifier');
  params.append('fl[]', 'title');
  try {
    const res = await fetchFn(`${ENDPOINT}?${params}`, { signal: AbortSignal.timeout(timeoutMs), cf: { cacheEverything: true, cacheTtl: 86400 } });
    if (!res.ok) return [];
    const data = await res.json();
    return (data?.response?.docs ?? [])
      .filter((d) => typeof d.identifier === 'string' && /^[\w.-]+$/.test(d.identifier))
      .map((d) => ({ title: String(d.title ?? d.identifier).slice(0, 140), url: `https://archive.org/details/${d.identifier}` }));
  } catch {
    return [];
  }
}
