import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { FakeKV, seedPoliticians } from './helpers.js';
import { packRosterWrites, allowedIngestKey } from '../src/ingest.js';

const TOKEN = 'test-ingest-token';

async function post(kv, body, { token = TOKEN, env } = {}) {
  const a = createApp(seedPoliticians());
  return a.fetch(new Request('https://x.example/ingest', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: token ? `Bearer ${token}` : '' },
    body: JSON.stringify(body),
  }), { QUEUE: kv, INGEST_TOKEN: TOKEN, ...env });
}

describe('ingest endpoint', () => {
  it('refuses requests when the token is not configured, missing, or wrong', async () => {
    const kv = new FakeKV();
    const a = createApp(seedPoliticians());
    const unconfigured = await a.fetch(new Request('https://x.example/ingest', { method: 'POST', body: '{}' }), { QUEUE: kv });
    expect(unconfigured.status).toBe(503);
    expect((await post(kv, { kind: 'roster', members: [] }, { token: '' })).status).toBe(401);
    expect((await post(kv, { kind: 'roster', members: [] }, { token: 'nope' })).status).toBe(401);
  });

  it('stores a roster in a handful of KV keys and rejects unknown keys', async () => {
    const kv = new FakeKV();
    const payload = {
      kind: 'roster',
      members: [{ id: 'zohran-mamdani', name: 'Zohran Mamdani' }],
      seats: [{ seatId: 'nyc-mayor' }],
      vacancies: [],
      indexes: { search: [] },
      coverage: { members: 1 },
      sources: [],
      zipToDistrict: { '10001': [{ state: 'NY', district: '12', landShare: 1 }] },
      zipMeta: { source: 'https://www2.census.gov/example' },
    };
    const res = await post(kv, payload);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.wrote).toBeGreaterThanOrEqual(5);
    expect(body.wrote).toBeLessThanOrEqual(40);
    expect(kv.writes.every((k) => k.startsWith('roster:'))).toBe(true);
    const members = await kv.get('roster:members', 'json');
    expect(members[0].id).toBe('zohran-mamdani');
    expect(allowedIngestKey('roster:members')).toBe(true);
    expect(allowedIngestKey('secrets:token')).toBe(false);

    const bad = await post(kv, { writes: [{ key: 'secrets:token', value: 'x' }] });
    expect(bad.status).toBe(400);
  });

  it('packs a roster into few large writes', () => {
    const writes = packRosterWrites({ members: [1], seats: [2], vacancies: [], indexes: {}, coverage: {}, sources: [] });
    expect(writes.map((w) => w.key)).toEqual([
      'roster:meta', 'roster:members', 'roster:seats', 'roster:vacancies', 'roster:indexes',
    ]);
  });

  it('does not treat /ingest as a GET politician page', async () => {
    const a = createApp(seedPoliticians());
    const res = await a.fetch(new Request('https://x.example/ingest'));
    expect(res.status).toBe(405);
  });
});
