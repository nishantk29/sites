import { test } from 'node:test';
import assert from 'node:assert/strict';
import { understand, DAILY_CAP, VISITOR_CAP } from '../src/lib/ai-search.js';
import { reading } from '../src/lib/reader.js';
import { findInArchive } from '../src/lib/live.js';

const lists = { brands: ['Samsung', 'LG'], types: ['Kitchen and laundry', 'TVs and video'] };
const counter = (start = {}) => {
  const n = new Map(Object.entries(start));
  return { add: async (k) => { n.set(k, (n.get(k) ?? 0) + 1); return n.get(k); } };
};
const says = (response) => ({ calls: 0, async run() { this.calls += 1; return { response }; } });
const sentence = 'my black samsung fridge with the water dispenser';
const now = new Date('2026-12-22T13:00:00Z');

test('a sentence becomes a brand and a device type', async () => {
  const ai = says('Sure: {"brand":"samsung","type":"Kitchen and laundry","model":""}');
  const r = await understand(sentence, { ...lists, ai, usage: counter(), now });
  assert.deepEqual([r.used, r.q, r.brand, r.type], [true, 'Samsung', 'Samsung', 'Kitchen and laundry']);
});

test('the model is never taken from the AI unless the visitor typed it, and unknown brands are ignored', async () => {
  const ai = says('{"brand":"Acme","type":"nonsense","model":"RF28R7351SG"}');
  const r = await understand(sentence, { ...lists, ai, usage: counter(), now });
  assert.deepEqual([r.used, r.q, r.model], [false, sentence, '']);
});

test('short searches, the limits and errors all fall back to plain search', async () => {
  const ai = says('{"brand":"LG"}');
  assert.equal((await understand('lg wm3900', { ...lists, ai, usage: counter(), now })).used, false);
  assert.equal((await understand(sentence, { ...lists, ai, usage: counter({ '2026-12-22': DAILY_CAP }), now })).limited, true);
  assert.equal((await understand(sentence, { ...lists, ai, usage: counter({ '2026-12-22|v': VISITOR_CAP }), visitor: 'v', now })).limited, true);
  assert.equal(ai.calls, 0);
  assert.equal((await understand(sentence, { ...lists, ai: says('not json'), usage: counter(), now })).used, false);
  assert.equal((await understand(sentence, { ...lists, ai: { run: async () => { throw new Error('3040'); } }, usage: counter(), now })).used, false);
});

test('a repeated question does not call the AI again', async () => {
  const ai = says('{"brand":"LG"}');
  const cache = new Map();
  const opts = { ...lists, ai, usage: counter(), cache: { get: (k) => cache.get(k), set: (k, v) => cache.set(k, v) }, now };
  await understand(sentence, opts);
  await understand(sentence, opts);
  assert.equal(ai.calls, 1);
});

test('archive documents read inside the site; others keep the view route', () => {
  assert.equal(reading({ title: 'T', url: 'https://archive.org/details/abc-1' }).embedUrl, 'https://archive.org/embed/abc-1');
  assert.equal(reading({ title: 'T', url: 'https://archive.org/details/abc-1' }).firstPageUrl, 'https://archive.org/download/abc-1/page/n0_w800.jpg');
  const own = reading({ title: 'T', url: 'https://example.com/a.pdf' }, { viewUrl: '/v/a/b/c' });
  assert.deepEqual([own.embedUrl, own.viewUrl], [null, '/v/a/b/c']);
});

test('an outside field shows only what the archive returned', async () => {
  const fetchFn = async () => ({ ok: true, json: async () => ({ response: { docs: [{ identifier: 'civic-2019', title: 'Civic 2019' }, { identifier: '../x' }] } }) });
  assert.deepEqual(await findInArchive("2019 Honda Civic owner's manual", { fetchFn }), [{ title: 'Civic 2019', url: 'https://archive.org/details/civic-2019' }]);
  assert.deepEqual(await findInArchive('2019 honda civic', { fetchFn: async () => { throw new Error('down'); } }), []);
});
