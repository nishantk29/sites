// Live trivia: Worker-side conversion and caching (src/fresh.js) and the browser loader (public/js/fresh.js).
// A stubbed fetch only: no network in the unit suite.
import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeEntities, plain, toClue, buildCategory, fetchCategory, serveFresh, state, SUBJECTS, MIN_GAP_MS, TTL_MS } from '../src/fresh.js';
import { loadFresh, sanitize, FRESH_KEY, MAX_FRESH, freshLine } from '../public/js/fresh.js';
import { validCategory } from '../public/js/content.js';

const item = (i, difficulty = 'easy', over = {}) => ({ type: 'multiple', difficulty, category: 'x', question: `Question number ${i} about a thing?`, correct_answer: `Answer ${i}`, incorrect_answers: ['No one', 'Nobody', 'None here'], ...over });
const batch = () => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => item(i, ['easy', 'easy', 'easy', 'medium', 'medium', 'medium', 'hard', 'hard'][i]));
const upstream = (results, code = 0) => async () => new Response(JSON.stringify({ response_code: code, results }), { status: 200 });
const memStore = () => { let v = null; return { get: async () => v, put: async (o) => { v = o; }, peek: () => v }; };
const noRng = () => 0.5;

test('entities decode to plain text, and unknown ones drop the clue', () => {
  assert.equal(decodeEntities('Caf&eacute; &amp; &quot;bar&quot; &#039;s &#x41;'), 'Café & "bar" \'s A');
  assert.equal(decodeEntities('&bogus; thing'), null);
  assert.equal(decodeEntities('&#0; bad'), null);
  assert.equal(plain('  two   spaces '), 'two spaces');
});
test('markup never gets through: tags, angle brackets, controls and encoded tags are refused', () => {
  assert.equal(plain('<script>alert(1)</script>'), null);
  assert.equal(plain('a &lt;b&gt; c'), null);
  assert.equal(plain('x\u0007y'), null);
  assert.equal(plain(42), null);
});
test('toClue filters: needs choices, answer given away, too long, wrong type, blocked words', () => {
  assert.ok(toClue(item(1)));
  assert.equal(toClue(item(1, 'easy', { question: 'Which of the following is a fruit?' })), null);
  assert.equal(toClue(item(1, 'easy', { question: 'The Amazon river runs through Amazon.', correct_answer: 'Amazon' })), null);
  assert.equal(toClue(item(1, 'easy', { question: 'q'.repeat(300) })), null);
  assert.equal(toClue(item(1, 'easy', { correct_answer: 'a'.repeat(100) })), null);
  assert.equal(toClue(item(1, 'easy', { type: 'boolean' })), null);
  assert.equal(toClue(item(1, 'easy', { difficulty: 'nightmare' })), null);
  assert.equal(toClue(item(1, 'easy', { question: 'Who was murdered in the play?' })), null);
  assert.equal(toClue(item(1, 'easy', { incorrect_answers: ['Beer', 'b', 'c'] })), null);
  assert.deepEqual(toClue(item(1, 'hard', { question: 'Caf&eacute; owner?' })), { q: 'Café owner?', a: 'Answer 1', rank: 2 });
});
test('buildCategory makes exactly 5 valid clues, easiest first, and refuses a thin batch', () => {
  const c = buildCategory('History', batch(), noRng);
  assert.equal(c.name, 'Fresh: History');
  assert.equal(c.clues.length, 5);
  assert.ok(validCategory(c));
  const ranks = c.clues.map((x) => Number(/\d/.exec(x.a)[0]) ).map((n) => (n < 3 ? 0 : n < 6 ? 1 : 2));
  assert.deepEqual(ranks, [...ranks].sort());
  assert.equal(buildCategory('History', batch().slice(0, 4)), null);
  assert.equal(buildCategory('History', 'nope'), null);
  const dup = Array.from({ length: 8 }, () => item(1));
  assert.equal(buildCategory('History', dup), null, 'duplicates count once');
});

test('fetchCategory: success, bad JSON, bad code, HTTP error, rate limit, oversized body, timeout', async () => {
  const s = SUBJECTS[0];
  let seen;
  const ok = await fetchCategory(s, { fetchImpl: async (u, o) => { seen = { u, o }; return upstream(batch())(); }, rng: noRng });
  assert.equal(ok.category.clues.length, 5);
  assert.match(seen.u, /^https:\/\/opentdb\.com\/api\.php\?amount=50&type=multiple&category=9$/);
  assert.equal(seen.o.headers.cookie, undefined); assert.ok(seen.o.signal);
  assert.ok((await fetchCategory(s, { fetchImpl: async () => new Response('{not json') })).error);
  assert.ok((await fetchCategory(s, { fetchImpl: upstream([], 1) })).error);
  assert.ok((await fetchCategory(s, { fetchImpl: async () => new Response('x', { status: 500 }) })).error);
  assert.equal((await fetchCategory(s, { fetchImpl: async () => new Response('x', { status: 429 }) })).rateLimited, true);
  assert.equal((await fetchCategory(s, { fetchImpl: upstream([], 5) })).rateLimited, true);
  assert.ok((await fetchCategory(s, { fetchImpl: async () => new Response('x'.repeat(300 * 1024)) })).error);
  const t0 = Date.now();
  const slow = await fetchCategory(s, { fetchImpl: () => new Promise(() => {}), timeoutMs: 30 });
  assert.equal(slow.error, 'timeout'); assert.ok(Date.now() - t0 < 1000);
  assert.ok((await fetchCategory(s, { fetchImpl: async () => { throw new Error('offline'); } })).error);
});

test('serveFresh: first call waits for one category, caches it, and respects the 5 second rate limit', async () => {
  state.lastUpstream = 0;
  const store = memStore(); let calls = 0;
  const fetchImpl = async () => { calls++; return upstream(batch())(); };
  const now = 1_000_000;
  const a = await serveFresh({ store, now, fetchImpl, rng: noRng });
  assert.equal(a.categories.length, 1); assert.equal(calls, 1);
  const b = await serveFresh({ store, now: now + 1000, fetchImpl, rng: noRng });   // too soon: cached only
  assert.equal(b.categories.length, 1); assert.equal(calls, 1);
  const bg = []; const c = await serveFresh({ store, now: now + MIN_GAP_MS + 1, fetchImpl, rng: noRng, waitUntil: (p) => bg.push(p) });
  assert.equal(c.categories.length, 1, 'the top-up runs in the background');
  await Promise.all(bg); assert.equal(calls, 2);
  assert.equal((await serveFresh({ store, now: now + MIN_GAP_MS + 2, fetchImpl, rng: noRng })).categories.length, 2);
});
test('serveFresh: expired entries are not served; failures and rate limits give an empty list, never an error', async () => {
  state.lastUpstream = 0;
  const store = memStore();
  const stale = { at: 0, category: buildCategory('Art', batch(), noRng) };
  await store.put({ entries: { 25: stale } });
  const r = await serveFresh({ store, now: TTL_MS + 5, fetchImpl: async () => { throw new Error('down'); } });
  assert.deepEqual(r.categories, []);
  state.lastUpstream = 0;
  assert.deepEqual((await serveFresh({ store: memStore(), now: 1e6, fetchImpl: async () => new Response('x', { status: 429 }) })).categories, []);
  assert.ok(state.lastUpstream > 1e6 + MIN_GAP_MS, 'backs off after a rate limit');
  assert.deepEqual((await serveFresh({ store: { get: async () => { throw new Error('cache'); }, put: async () => {} }, now: 1e9, fetchImpl: async () => { throw new Error('x'); } })).categories, []);
});
test('serveFresh caps the list and never sends more than the ten family-safe subjects', async () => {
  const store = memStore(); const entries = {};
  for (let i = 0; i < 30; i++) entries[i] = { at: 1, category: { name: `Fresh: ${i}`, clues: [] } };
  await store.put({ entries });
  const r = await serveFresh({ store, now: 2, fetchImpl: async () => { throw new Error('no'); } });
  assert.ok(r.categories.length <= 10);
  assert.equal(SUBJECTS.length, 10);
});

const mem = (init = {}) => { const m = { ...init }; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; }, m }; };
const good = () => ({ categories: [buildCategory('Film', batch(), noRng)] });
const jsonRes = (o, status = 200) => async () => new Response(JSON.stringify(o), { status });

test('loadFresh: success stores a copy and reports fresh', async () => {
  const storage = mem();
  const r = await loadFresh({ fetchImpl: jsonRes(good()), storage, now: 1000 });
  assert.equal(r.status, 'fresh'); assert.equal(r.categories.length, 1);
  assert.equal(JSON.parse(storage.m[FRESH_KEY]).at, 1000);
  assert.equal(freshLine('fresh'), 'Fresh questions loaded.'); assert.equal(freshLine('builtin'), 'Fresh questions didn’t load, so you’ll play with the built-in clues.');
});
test('loadFresh: a recent saved copy is used without a request', async () => {
  const storage = mem(); await loadFresh({ fetchImpl: jsonRes(good()), storage, now: 1000 });
  const r = await loadFresh({ fetchImpl: async () => { throw new Error('must not fetch'); }, storage, now: 2000 });
  assert.equal(r.status, 'fresh');
});
test('loadFresh: timeout, bad JSON, HTTP error, empty list and no fetch all fall back to the built-in set', async () => {
  const t0 = Date.now();
  assert.equal((await loadFresh({ fetchImpl: () => new Promise(() => {}), storage: mem(), timeoutMs: 30 })).status, 'builtin');
  assert.ok(Date.now() - t0 < 1000);
  assert.equal((await loadFresh({ fetchImpl: async () => new Response('<html>'), storage: mem() })).status, 'builtin');
  assert.equal((await loadFresh({ fetchImpl: jsonRes({}, 500), storage: mem() })).status, 'builtin');
  assert.equal((await loadFresh({ fetchImpl: jsonRes({ categories: [] }), storage: mem() })).status, 'builtin');
  assert.equal((await loadFresh({ fetchImpl: async () => { throw new TypeError('offline'); }, storage: null })).status, 'builtin');
  assert.equal((await loadFresh({ fetchImpl: null, storage: null })).status, 'builtin');
});
test('loadFresh: an old saved copy still serves when the fetch fails, until it is a week old', async () => {
  const storage = mem(); await loadFresh({ fetchImpl: jsonRes(good()), storage, now: 0 });
  const down = async () => { throw new Error('offline'); };
  assert.equal((await loadFresh({ fetchImpl: down, storage, now: 24 * 3600e3 })).status, 'fresh');
  assert.equal((await loadFresh({ fetchImpl: down, storage, now: 8 * 24 * 3600e3 })).status, 'builtin');
});
test('sanitize: invalid, oversized and extra fields are dropped, count is capped, text stays text', () => {
  const ok = buildCategory('Film', batch(), noRng);
  const many = Array.from({ length: 40 }, (_, i) => ({ ...ok, name: `Fresh: ${i}`, evil: '<img onerror=x>' }));
  const out = sanitize({ categories: [...many, { name: 'bad', clues: [] }, null, 'x'] });
  assert.equal(out.length, MAX_FRESH);
  assert.ok(out.every((c) => validCategory(c) && !('evil' in c)));
  assert.deepEqual(sanitize(null), []); assert.deepEqual(sanitize({ categories: 'no' }), []);
});
