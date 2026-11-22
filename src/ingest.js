// Authenticated ingest endpoint used by the weekly GitHub Action.
// POST /ingest  with Authorization: Bearer <INGEST_TOKEN>
// Body: { kind: 'roster' | 'congress', writes: [{ key, value }, ...] }
// or a full roster payload { kind: 'roster', members, seats, ... } which is
// packed into a few KV keys. KV writes are batched and capped well under the
// free-plan 1000 writes/day limit. The token is a Worker secret and is never
// committed.

import { safeEqual } from './review.js';

const NO_STORE = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
const ALLOWED_PREFIXES = ['roster:', 'congress:'];
const MAX_WRITES = 40;
const MAX_VALUE_BYTES = 24 * 1024 * 1024; // KV limit is 25 MB

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...NO_STORE },
  });
}

export function allowedIngestKey(key) {
  return typeof key === 'string' && ALLOWED_PREFIXES.some((p) => key.startsWith(p) && key.length < 128 && !key.includes('..'));
}

export async function checkIngestToken(request, env) {
  const expected = env.INGEST_TOKEN;
  if (!expected) {
    return json(503, { error: 'ingest is not configured' });
  }
  const header = request.headers.get('authorization') || request.headers.get('Authorization') || '';
  const bearer = header.match(/^Bearer\s+(\S+)$/i);
  const token = bearer ? bearer[1] : request.headers.get('x-ingest-token');
  if (!token) return json(401, { error: 'authentication required' });
  const ok = await safeEqual(token, expected);
  if (!ok) return json(401, { error: 'authentication required' });
  return null;
}

export function packRosterWrites(payload) {
  const builtAt = payload.builtAt || new Date().toISOString();
  const writes = [
    { key: 'roster:meta', value: { builtAt, coverage: payload.coverage || null, sources: payload.sources || [], zipMeta: payload.zipMeta || null } },
    { key: 'roster:members', value: payload.members },
    { key: 'roster:seats', value: payload.seats },
    { key: 'roster:vacancies', value: payload.vacancies || [] },
    { key: 'roster:indexes', value: payload.indexes },
  ];
  if (payload.zipToDistrict) writes.push({ key: 'roster:zip', value: { meta: payload.zipMeta || null, lookup: payload.zipToDistrict } });
  return writes;
}

export function packCongressWrites(payload) {
  const builtAt = payload.builtAt || new Date().toISOString();
  const writes = [
    { key: 'congress:meta', value: { builtAt, coverage: payload.coverage || null, sources: payload.sources || [], stubbed: payload.stubbed || [] } },
  ];
  if (payload.votes) writes.push({ key: 'congress:votes', value: payload.votes });
  if (payload.votesByMember) writes.push({ key: 'congress:votes-by-member', value: payload.votesByMember });
  if (payload.bills) writes.push({ key: 'congress:bills', value: payload.bills });
  if (payload.billsByMember) writes.push({ key: 'congress:bills-by-member', value: payload.billsByMember });
  if (payload.votesByBill) writes.push({ key: 'congress:votes-by-bill', value: payload.votesByBill });
  // Allow pre-chunked writes from the build script if a blob is too large.
  if (Array.isArray(payload.writes)) writes.push(...payload.writes);
  return writes;
}

function sizeOf(value) {
  const s = typeof value === 'string' ? value : JSON.stringify(value);
  return new TextEncoder().encode(s).length;
}

export async function handleIngest(request, env = {}) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { allow: 'POST, OPTIONS', ...NO_STORE } });
  }
  if (request.method !== 'POST') {
    return new Response('method not allowed', { status: 405, headers: { allow: 'POST, OPTIONS', ...NO_STORE } });
  }
  const denied = await checkIngestToken(request, env);
  if (denied) return denied;
  if (!env.QUEUE) return json(503, { error: 'kv is not configured' });

  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'invalid json' });
  }
  if (!body || typeof body !== 'object') return json(400, { error: 'invalid payload' });

  let writes = [];
  if (Array.isArray(body.writes) && body.kind !== 'congress' && body.kind !== 'roster') {
    writes = body.writes;
  } else if (body.kind === 'roster') {
    writes = body.writes ? body.writes : packRosterWrites(body);
  } else if (body.kind === 'congress') {
    writes = packCongressWrites(body);
  } else {
    return json(400, { error: 'kind must be roster or congress' });
  }

  if (!Array.isArray(writes) || writes.length === 0) return json(400, { error: 'no writes' });
  if (writes.length > MAX_WRITES) return json(400, { error: `too many writes (max ${MAX_WRITES})` });

  const keys = [];
  for (const w of writes) {
    if (!w || !allowedIngestKey(w.key) || w.value === undefined) {
      return json(400, { error: `invalid write key ${w && w.key}` });
    }
    const bytes = sizeOf(w.value);
    if (bytes > MAX_VALUE_BYTES) return json(413, { error: `value too large for ${w.key}` });
    keys.push(w.key);
  }

  for (const w of writes) {
    const raw = typeof w.value === 'string' ? w.value : JSON.stringify(w.value);
    await env.QUEUE.put(w.key, raw);
  }

  return json(200, { ok: true, wrote: keys.length, keys });
}
