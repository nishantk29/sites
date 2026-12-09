import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runJob, candidateKey } from '../src/job.js';
import { createApp } from '../src/app.js';
import { FakeKV, ROOT, nycgovFetch, seedPoliticians } from './helpers.js';

// Exact candidate assertions run against the frozen seed file, not the growing real data.
const politicians = seedPoliticians();

const NOW = new Date('2026-11-23T13:00:00Z');
const dataFile = join(ROOT, 'data', 'politicians', 'zohran-mamdani.json');

describe('weekly job (scheduled handler)', () => {
  it('produces candidates from the real nyc.gov fixture, dedupes on a second run, and never touches data', async () => {
    const before = readFileSync(dataFile, 'utf8');
    const snapshot = structuredClone(politicians);
    const kv = new FakeKV();
    const env = { QUEUE: kv };

    const first = await runJob({ env, politicians, fetch: nycgovFetch(), now: NOW });
    const run = first.runs.find((r) => r.politicianId === 'zohran-mamdani');
    expect(run.adapters['nycgov-mayor'].fetched).toBeGreaterThan(0);
    expect(run.adapters['nyc-council-legistar'].skipped).toBe('skipped: no token');
    expect(run.candidatesWritten).toBeGreaterThan(0);

    const cands = [...kv.store.entries()].filter(([k]) => k.startsWith('cand:')).map(([, v]) => JSON.parse(v));
    expect(cands.length).toBe(run.candidatesWritten);
    const titles = cands.map((c) => c.title);
    expect(titles).toContain('Mayor Mamdani Releases City’s First Comprehensive Plan to Close Rikers Island');
    expect(titles).toContain('Mayor Mamdani, NYCHA Move to Put 91 Homes in the Hands of Public Housing Residents');
    expect(titles).not.toContain('Mayor Mamdani Celebrates 15 Projects Reimagining New York City’s Public Spaces'); // no keyword at all: dropped
    for (const c of cands) {
      expect(c).toMatchObject({ politicianId: 'zohran-mamdani', status: 'new', adapter: 'nycgov-news' });
      expect(['action', 'promise']).toContain(c.suggestedSection);
      expect(await candidateKey('zohran-mamdani', c.url)).toMatch(/^cand:zohran-mamdani:[0-9a-f]{16}$/);
      expect(kv.store.has(await candidateKey('zohran-mamdani', c.url))).toBe(true);
    }
    const rikers = cands.find((c) => /Rikers/.test(c.title));
    expect(rikers.unmatched).toBe(true);
    expect(rikers.topics).toContain('public-safety');
    expect(rikers.suggestedSection).toBe('promise');

    // Writes: one per new candidate + one state per adapter that ran + one run log,
    // plus the link check's cursor and run log (no dead links with this fetch).
    const firstWrites = kv.writes.length;
    expect(first.linkCheck.queued).toBe(0);
    expect(firstWrites).toBe(run.candidatesWritten + 1 + 1 + 2);
    expect(kv.writes.every((k) => /^(cand|state|run):/.test(k))).toBe(true);

    // Second run: the state window and URL dedupe mean no new candidates.
    kv.store.delete('state:zohran-mamdani:nycgov-mayor'); // even with the window reset, URLs dedupe
    const second = await runJob({ env, politicians, fetch: nycgovFetch(), now: NOW });
    const run2 = second.runs[0];
    expect(run2.candidatesWritten).toBe(0);
    expect(run2.adapters['nycgov-mayor'].duplicates).toBe(cands.length);
    expect(kv.writes.slice(firstWrites).filter((k) => k.startsWith('cand:'))).toEqual([]);

    // Never changes data.
    expect(readFileSync(dataFile, 'utf8')).toBe(before);
    expect(politicians).toEqual(snapshot);
  });

  it('caps candidate writes per run', async () => {
    const kv = new FakeKV();
    const result = await runJob({ env: { QUEUE: kv }, politicians, fetch: nycgovFetch(), now: NOW, maxWrites: 1 });
    expect(result.runs[0].candidatesWritten).toBe(1);
    expect(result.runs[0].capped).toBe(true);
    expect(kv.writes.filter((k) => k.startsWith('cand:'))).toHaveLength(1);
    expect(kv.store.has('state:zohran-mamdani:nycgov-mayor')).toBe(false); // window not advanced, so the rest arrive next run
  });

  it('records adapter errors without advancing state', async () => {
    const kv = new FakeKV();
    const result = await runJob({ env: { QUEUE: kv }, politicians, fetch: async () => new Response('down', { status: 503 }), now: NOW });
    expect(result.runs[0].adapters['nycgov-mayor'].error).toMatch(/HTTP 503/);
    expect(kv.store.has('state:zohran-mamdani:nycgov-mayor')).toBe(false);
    expect(kv.store.has('run:zohran-mamdani:last')).toBe(true);
  });

  it('the Worker scheduled() entry runs the same job via waitUntil', async () => {
    const kv = new FakeKV();
    const waits = [];
    const app = createApp(politicians);
    const realFetch = globalThis.fetch;
    globalThis.fetch = nycgovFetch();
    // scheduled() uses the real clock; pin it to the fixture's week so its documents fall inside the lookback.
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    try {
      await app.scheduled({ cron: '0 13 * * 1' }, { QUEUE: kv }, { waitUntil: (p) => waits.push(p) });
      await Promise.all(waits);
    } finally {
      vi.useRealTimers();
      globalThis.fetch = realFetch;
    }
    expect(waits).toHaveLength(1);
    expect([...kv.store.keys()].some((k) => k.startsWith('cand:'))).toBe(true);
    expect(kv.store.has('run:zohran-mamdani:last')).toBe(true);
  });
});
