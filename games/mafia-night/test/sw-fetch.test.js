// Runs public/sw.js in a fake service-worker scope, so the caching strategy is checked by behaviour, not by regex.
// Policy since 2026-12-17 (scripts/cache-policy.test.mjs): a cached page, script or stylesheet is served from the cache at
// once and revalidated in the background; uncached requests go to the network; lookups read only this version's cache and
// activation deletes every other cache (2026-12-10: cached code from an older build used to meet newer files).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const SRC = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
const VERSION = SRC.match(/const VERSION = '([0-9a-f]+)'/)[1];
const CACHE = 'mafia-night-' + VERSION;
const ORIGIN = 'https://mafianight.hatethespurs.com';

class FakeResponse {
  constructor(body, { status = 200 } = {}) { this.body = body; this.status = status; this.ok = status >= 200 && status < 300; this.redirected = false; this.type = 'basic'; }
  clone() { return new FakeResponse(this.body, { status: this.status }); }
  static error() { return new FakeResponse('error', { status: 0 }); }
}

function scope({ online = true, network = (p) => `net:${p}` } = {}) {
  const stores = new Map(); // insertion-ordered, like CacheStorage
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    return { match: async (k) => m.get(typeof k === 'string' ? k : new URL(k.url).pathname), put: async (k, r) => { m.set(typeof k === 'string' ? k : new URL(k.url).pathname, r); } };
  };
  const caches = {
    open,
    keys: async () => [...stores.keys()],
    delete: async (n) => stores.delete(n),
    // CacheStorage.match reads caches oldest first; the worker must never rely on it.
    match: async (k) => { for (const m of stores.values()) { const hit = m.get(typeof k === 'string' ? k : new URL(k.url).pathname); if (hit) return hit; } },
  };
  const fetched = [];
  const fetch = async (req) => {
    const p = typeof req === 'string' ? req : new URL(req.url).pathname;
    fetched.push(p);
    if (!online) throw new TypeError('offline');
    return new FakeResponse(network(p));
  };
  const handlers = {};
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (t, fn) => { handlers[t] = fn; },
    skipWaiting: async () => {},
    clients: { claim: async () => {}, matchAll: async () => [] },
  };
  vm.runInNewContext(SRC, { self, caches, fetch, Response: FakeResponse, URL, Promise, console, Set, AbortController, setTimeout, clearTimeout });
  const get = async (p, mode = 'cors') => {
    let out; const req = { method: 'GET', url: ORIGIN + p, mode, headers: { has: () => false } };
    handlers.fetch({ request: req, respondWith: (pr) => { out = pr; }, waitUntil: () => {} });
    const res = await out; await new Promise((r) => setTimeout(r, 5)); // let the background cache write land
    return res;
  };
  const lifecycle = async (type) => { let w; handlers[type]({ waitUntil: (pr) => { w = pr; } }); await w; };
  return { stores, open, fetched, get, lifecycle, setOnline: (v) => { online = v; } };
}

test('a cached navigation is answered from the cache at once, then revalidated for the next visit', async () => {
  const sw = scope();
  const c = await sw.open(CACHE);
  await c.put('/', new FakeResponse('cached shell'));
  const res = await sw.get('/', 'navigate');
  assert.equal(res.body, 'cached shell', 'the cached page is what the visitor sees now');
  assert.deepEqual(sw.fetched, ['/'], 'one background revalidate');
  assert.equal((await c.match('/')).body, 'net:/', 'and the next visit gets the fresh copy');
});

test('offline, a navigation is the cached shell and an unknown navigation falls back to it', async () => {
  const sw = scope({ online: false });
  await (await sw.open(CACHE)).put('/', new FakeResponse('cached shell'));
  assert.equal((await sw.get('/', 'navigate')).body, 'cached shell');
  assert.equal((await sw.get('/nowhere', 'navigate')).body, 'cached shell');
});

test('cached JS and CSS are served from the cache at once and refreshed in the background; uncached ones use the network', async () => {
  const sw = scope();
  const c = await sw.open(CACHE);
  await c.put('/js/app.js', new FakeResponse('old app'));
  assert.equal((await sw.get('/js/app.js')).body, 'old app');
  assert.equal((await c.match('/js/app.js')).body, 'net:/js/app.js', 'the fresh copy replaces the cached one for the next visit');
  assert.equal((await sw.get('/js/new.js')).body, 'net:/js/new.js', 'not cached: network');
  assert.equal((await c.match('/js/new.js')).body, 'net:/js/new.js');
  sw.setOnline(false);
  assert.equal((await sw.get('/js/app.js')).body, 'net:/js/app.js', 'offline, the last copy is served');
  assert.equal((await sw.get('/js/missing.js')).status, 0, 'a missing script is a network error, never the HTML shell');
});

test('fonts and images are cache-first, from this version only', async () => {
  const sw = scope();
  await (await sw.open('mafia-1792581055234')).put('/icons/icon.svg', new FakeResponse('old build icon'));
  await (await sw.open(CACHE)).put('/icons/icon.svg', new FakeResponse('this build icon'));
  assert.equal((await sw.get('/icons/icon.svg')).body, 'this build icon');
  assert.deepEqual(sw.fetched, [], 'icons are not revalidated');
});

test('activation deletes every other cache, whatever an older build named it', async () => {
  const sw = scope();
  for (const n of ['mafia-1792581055234', 'mafia-night-0123456789', CACHE]) await sw.open(n);
  await sw.lifecycle('activate');
  assert.deepEqual([...sw.stores.keys()], [CACHE]);
});

test('PRECACHE lists every file in public/ except the ones the VERSION hash and the precache leave out', () => {
  const pub = new URL('../public/', import.meta.url).pathname;
  const disk = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name), rel = '/' + path.relative(pub, f).split(path.sep).join('/');
      if (e.isDirectory()) walk(f);
      else if (rel === '/sw.js' || rel === '/index.html' || e.name.startsWith('.') || rel === '/_headers' || rel === '/_redirects' || rel.endsWith('.txt')) continue;
      else disk.push(rel);
    }
  })(pub);
  const list = [...SRC.match(/const PRECACHE = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(list.filter((p) => p !== '/').sort(), disk.sort());
});
