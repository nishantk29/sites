// Congress.gov API v3: legislation sponsored by a member.
// Needs a free api.data.gov key stored as the Worker secret named in
// config.apiKeySecret (default CONGRESS_GOV_API_KEY). config: { bioguideId }.

export default async function congressGov(config, fetch, since, ctx = {}) {
  const key = ctx.env?.[config.apiKeySecret || 'CONGRESS_GOV_API_KEY'];
  if (!key) {
    ctx.skip?.('skipped: no key');
    return [];
  }
  const params = new URLSearchParams({ api_key: key, format: 'json', limit: '100', fromDateTime: `${since}T00:00:00Z` });
  const res = await fetch(`https://api.congress.gov/v3/member/${encodeURIComponent(config.bioguideId)}/sponsored-legislation?${params}`);
  if (!res.ok) throw new Error(`congress-gov: HTTP ${res.status}`);
  const json = await res.json();
  return (json.sponsoredLegislation || []).filter((b) => b.number && b.title).map((b) => ({
    url: `https://www.congress.gov/bill/${b.congress}th-congress/${b.type?.toLowerCase() === 's' ? 'senate' : 'house'}-bill/${b.number}`,
    title: `${b.type} ${b.number}: ${b.title}`,
    date: String(b.introducedDate || b.latestAction?.actionDate || '').slice(0, 10) || null,
    kind: 'legislation',
    adapter: 'congress-gov',
  }));
}
