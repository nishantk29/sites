// Matching by meaning: what leaves the phone, what comes back, and that every failure is harmless.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { meaning, MODEL, unpack, weigh } from '../src/meaning.js';
import { blend, decide, loadIndex, rank, setConcepts } from '../public/js/search.js';

const rd = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const table = unpack(rd('../src/meaning.json'));
const post = (body, headers = {}) => new Request('https://help.test/api/meaning', { method: 'POST', body: JSON.stringify(body), headers: { origin: 'https://help.test', ...headers } });
const vector = () => Array.from({ length: table.size }, (_, i) => Math.sin(i));
const db = { prepare: () => ({ bind: () => ({ first: async () => ({ sent: 1, kept: 1 }) }) }) };
const env = (seen = []) => ({ DB: db, ASKS: { limit: async () => ({ success: true }) }, AI: { run: async (model, input) => { seen.push([model, input]); return { data: [vector()] }; } } });

test('a question goes out without its numbers, codes and addresses, and comes back as scores that add up to 1', async () => {
  const seen = [], r = await meaning(post({ text: 'code is 482913 mail sam@example.com my phone is hot' }), env(seen), table);
  assert.equal(r.status, 200); assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal(seen[0][0], MODEL); assert.doesNotMatch(JSON.stringify(seen), /482913|example\.com/); assert.match(seen[0][1].input[0], /my phone is hot$/);
  const { scores } = await r.json();
  assert.deepEqual(Object.keys(scores), table.names); assert.ok(Math.abs(Object.values(scores).reduce((a, b) => a + b) - 1) < 0.01);
});

test('other sites, long bodies, a full allowance and a broken model all get an empty answer', async () => {
  assert.equal((await meaning(post({ text: 'hot' }, { origin: 'https://other.test' }), env(), table)).status, 403);
  assert.equal((await meaning(post({ text: 'hot' }, { 'content-length': '9000' }), env(), table)).status, 413);
  assert.equal((await meaning(post({ text: '123456' }), env(), table)).status, 400);
  assert.equal((await meaning(post({ text: 'hot' }), { ...env(), ASKS: { limit: async () => ({ success: false }) } }, table)).status, 429);
  for (const run of [async () => { throw new Error('4006: allowance used'); }, async () => ({ data: [[1, 2, 3]] }), async () => ({})]) {
    const r = await meaning(post({ text: 'hot' }), { ...env(), AI: { run } }, table);
    assert.equal(r.status, 503); assert.deepEqual(await r.json(), {});
  }
});

test('matching by meaning stays off until it knows the same problems as the page, and together still put someone in danger first', () => {
  setConcepts(rd('../public/data/concepts.json'));
  const index = loadIndex(rd('../public/data/search-latn.json')), far = weigh(table, vector());
  const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  if (/name="meaning"/.test(page)) assert.deepEqual([...table.names].sort(), [...index.names].sort(), 'train src/meaning.json again first');
  assert.equal(blend([], far).length, table.names.length);
  const q = 'my husband fell and is not breathing';
  assert.equal(decide(index, q, undefined, blend(rank(index, q), far)).kind, 'danger');
});

test('the page only sends questions when it is switched on; the privacy page says who gets them, and the front page links there', () => {
  const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8'), app = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  const en = JSON.parse(readFileSync(new URL('../public/lang/en.json', import.meta.url), 'utf8')), front = app.slice(app.indexOf('function home('), app.indexOf('\n}', app.indexOf('function home(')));
  assert.match(front, /t\('search\.note'\)[^\n]*href="#privacy"/);
  assert.match(app, /function privacy\(\)[^\n]*t\('privacy\.text'\)/);
  assert.match(en['privacy.text'], /Cloudflare.*90 days/);
  for (const [k, v] of Object.entries(en)) if (k !== 'privacy.text') assert.doesNotMatch(String(v), /Cloudflare/, k); // a name that says nothing to a visitor who only wants help
  if (/name="meaning"/.test(page)) assert.match(page, /name="meaning" content="\/api\/meaning"/);
});
