// Legistar Web API (https://webapi.legistar.com/v1/{client}/matters).
// NYC's client requires a token (403 "Token is required" without one).
// Tokens are free on request from the Council; store as a Worker secret
// whose name is config.tokenSecret. Without it we skip, never fail.

export function legistarUrl(config, since, token) {
  const client = encodeURIComponent(config.client);
  const filter = `MatterLastModifiedUtc ge datetime'${since}T00:00:00' or MatterIntroDate ge datetime'${since}T00:00:00'`;
  const params = new URLSearchParams({
    $filter: filter,
    $orderby: 'MatterLastModifiedUtc desc',
    $top: String(Math.min(Number(config.top) || 200, 1000)),
    token,
  });
  return `https://webapi.legistar.com/v1/${client}/matters?${params}`;
}

export function detailHost(config) {
  return config.detailHost || `${config.client}.legistar.com`;
}

/** Maps Legistar Matter objects to docs. Pure; exported for tests. */
export function parseMatters(matters, config) {
  const host = config.client === 'nyc' && !config.detailHost ? 'legistar.council.nyc.gov' : detailHost(config);
  return (Array.isArray(matters) ? matters : []).filter((m) => m && m.MatterId).map((m) => ({
    url: `https://${host}/LegislationDetail.aspx?ID=${m.MatterId}&GUID=${m.MatterGuid || ''}`,
    title: [m.MatterFile, m.MatterName || m.MatterTitle].filter(Boolean).join(': ').replace(/\s+/g, ' ').trim(),
    summary: m.MatterTitle || '',
    date: String(m.MatterIntroDate || m.MatterLastModifiedUtc || '').slice(0, 10) || null,
    kind: m.MatterTypeName ? `legislation (${m.MatterTypeName}${m.MatterStatusName ? `, ${m.MatterStatusName}` : ''})` : 'legislation',
    adapter: 'legistar',
  }));
}

export default async function legistar(config, fetch, since, ctx = {}) {
  const token = ctx.env?.[config.tokenSecret || 'LEGISTAR_TOKEN'];
  if (!token) {
    ctx.skip?.('skipped: no token');
    return [];
  }
  const res = await fetch(legistarUrl(config, since, token), { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`legistar: HTTP ${res.status}`);
  return parseMatters(await res.json(), config);
}
