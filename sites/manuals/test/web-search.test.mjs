import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchWeb, DAILY_CAP, VISITOR_CAP } from '../src/lib/web-search.js';

const counter = () => { const n = new Map(); return { add: async (k) => n.set(k, (n.get(k) ?? 0) + 1).get(k) }; };
const stand = (calls, results = [{ title: 'Sony X1 manual', url: 'https://a.example/x1' }, { title: 'bad', url: 'javascript:alert(1)' }]) =>
  async (url, init) => { calls.push({ url, init }); return { ok: true, json: async () => ({ results }) }; };
const ask = (extra) => ({ key: 'k', agreed: true, usage: counter(), ...extra });

test('a search uses the cheap mode, leaves out IKEA and returns only web links', async () => {
  const calls = [];
  const out = await searchWeb('sony x1', ask({ fetchFn: stand(calls) }));
  assert.deepEqual(out, [{ title: 'Sony X1 manual', url: 'https://a.example/x1' }]);
  const body = JSON.parse(calls[0].init.body);
  assert.equal(body.mode, 'fast');
  assert.deepEqual(body.advanced_settings.source_policy.exclude_domains, ['ikea.com']);
});

test('nothing is sent without a key or before the visitor agrees', async () => {
  const calls = [];
  assert.equal(await searchWeb('sony x1', ask({ key: '', fetchFn: stand(calls) })), null);
  assert.equal(await searchWeb('sony x1', ask({ agreed: false, fetchFn: stand(calls) })), null);
  assert.equal(calls.length, 0);
});

test('the daily and per-visitor limits stop the spending', async () => {
  for (const [cap, visitor] of [[DAILY_CAP, (i) => `v${i}`], [VISITOR_CAP, () => 'same']]) {
    const calls = [];
    const usage = counter();
    for (let i = 0; i < cap + 5; i += 1) await searchWeb('sony x1', ask({ usage, visitor: visitor(i), fetchFn: stand(calls) }));
    assert.equal(calls.length, cap);
  }
});

test('a failure falls back to the usual links', async () => {
  assert.equal(await searchWeb('sony x1', ask({ fetchFn: async () => { throw new Error('down'); } })), null);
  assert.equal(await searchWeb('sony x1', ask({ fetchFn: async () => ({ ok: false }) })), null);
});
