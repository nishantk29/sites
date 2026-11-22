// Open States API v3: bills sponsored by a state legislator.
// Needs a free key stored as the Worker secret named in config.apiKeySecret
// (default OPENSTATES_API_KEY). config: { jurisdiction, sponsor }.

export default async function openstates(config, fetch, since, ctx = {}) {
  const key = ctx.env?.[config.apiKeySecret || 'OPENSTATES_API_KEY'];
  if (!key) {
    ctx.skip?.('skipped: no key');
    return [];
  }
  const params = new URLSearchParams({ jurisdiction: config.jurisdiction, sponsor: config.sponsor, updated_since: since, sort: 'updated_desc', per_page: '20' });
  const res = await fetch(`https://v3.openstates.org/bills?${params}`, { headers: { 'X-API-KEY': key } });
  if (!res.ok) throw new Error(`openstates: HTTP ${res.status}`);
  const json = await res.json();
  return (json.results || []).filter((b) => b.openstates_url && b.title).map((b) => ({
    url: b.openstates_url.replace(/^http:/, 'https:'),
    title: `${b.identifier}: ${b.title}`,
    date: String(b.latest_action_date || b.first_action_date || '').slice(0, 10) || null,
    kind: 'legislation',
    adapter: 'openstates',
  }));
}
