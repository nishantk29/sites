import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain Node script with no types
import { checkAll, classify, decide } from '../scripts/check-service-links.mjs';

const entries = [
  { ids: [1], name: 'Alpha', url: 'https://alpha.test/search?q={q}' },
  { ids: [2], name: 'Beta', url: 'https://beta.test/s/{q}' },
  { ids: [3], name: 'Gamma', url: 'https://gamma.test/?q={q}' },
];
const stub = (answers: Record<string, (number | string)[]>) => {
  const calls: string[] = [];
  const fetchImpl = async (url: string) => {
    calls.push(url);
    const host = new URL(url).hostname.split('.')[0]!;
    const list = answers[host]!;
    const a = list.length > 1 ? list.shift()! : list[0]!;
    if (typeof a === 'string') throw Object.assign(new Error('fetch failed'), { cause: { code: a } });
    return { status: a };
  };
  return { fetchImpl, calls };
};

describe('weekly service link check', () => {
  it('only a plain not-found or a vanished host is dead', () => {
    expect(classify({ status: 404 })).toBe('dead');
    expect(classify({ status: 410 })).toBe('dead');
    expect(classify({ error: 'ENOTFOUND TypeError fetch failed' })).toBe('dead');
    expect(classify({ status: 200 })).toBe('ok');
    expect(classify({ status: 302 })).toBe('ok');
    for (const status of [401, 403, 429, 500, 503]) expect(classify({ status })).toBe('unknown');
    expect(classify({ error: 'TimeoutError The operation timed out' })).toBe('unknown');
    expect(classify({ error: 'ECONNRESET TypeError fetch failed' })).toBe('unknown');
  });

  it('drops an entry that is dead twice and keeps bot-walled ones', async () => {
    const { fetchImpl, calls } = stub({ alpha: [200], beta: [404], gamma: [403] });
    const results = await checkAll(entries, { fetchImpl, wait: 0 });
    expect(results.map((r: { verdict: string }) => r.verdict)).toEqual(['ok', 'dead', 'unknown']);
    expect(calls.filter((u) => u.includes('beta'))).toHaveLength(2);
    expect(calls[0]).toBe('https://alpha.test/search?q=the%20office');
    const d = decide(entries, results);
    expect(d.drop.map((e: { name: string }) => e.name)).toEqual(['Beta']);
    expect(d.keep.map((e: { name: string }) => e.name)).toEqual(['Alpha', 'Gamma']);
  });

  it('a 404 that recovers on the second try is kept', async () => {
    const { fetchImpl } = stub({ alpha: [200], beta: [404, 200], gamma: [200] });
    const results = await checkAll(entries, { fetchImpl, wait: 0 });
    expect(decide(entries, results).drop).toEqual([]);
  });

  it('removes nothing when half or more look dead at once', async () => {
    const { fetchImpl } = stub({ alpha: ['ENOTFOUND'], beta: ['ENOTFOUND'], gamma: [200] });
    const d = decide(entries, await checkAll(entries, { fetchImpl, wait: 0 }));
    expect(d.drop).toEqual([]);
    expect(d.keep).toHaveLength(3);
    expect(d.reason).toContain('network problem');
  });
});
