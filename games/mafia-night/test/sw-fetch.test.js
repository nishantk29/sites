// Runs public/sw.js in a fake service-worker scope, so the caching strategy is checked by behaviour, not by regex.
// Policy (packages/game-kit/sw-core.js): a page and all its files come from one whole build. Opening a page asks the server
// which build is live; a newer one is opened when it is whole, else the saved one. Nothing writes a page, script or stylesheet
// into an installed build, lookups never read another build's cache, and activation deletes the older ones.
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
  async text() { return this.body; }
  async json() { return JSON.parse(this.body); }
  static error() { return new FakeResponse('error', { status: 0 }); }
}

function scope({ online = true, live = VERSION, network = (p) => (p === '/sw.js' ? `const VERSION = '${live}';` : `net:${p}`) } = {}) {
  const stores = new Map(); // insertion-ordered, like CacheStorage
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    return { match: async (k) => m.get(typeof k === 'string' ? k : new URL(k.url).pathname), put: async (k, r) => { m.set(typeof k === 'string' ? k : new URL(k.url).pathname, r); } };
  };
  const caches = {
    open,
    keys: async () => [...stores.keys()],
    has: async (n) => stores.has(n),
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
    registration: { update: async () => {} },
    clients: { claim: async () => {}, matchAll: async () => [] },
  };
  vm.runInNewContext(SRC, { self, caches, fetch, Response: FakeResponse, URL, Promise, console, Set, Map, Date, JSON, AbortController, setTimeout, clearTimeout });
  const get = async (p, mode = 'cors') => {
    let out; const req = { method: 'GET', url: ORIGIN + p, mode, headers: { has: () => false } };
    handlers.fetch({ request: req, clientId: 'page', resultingClientId: mode === 'navigate' ? 'page' : '', respondWith: (pr) => { out = pr; }, waitUntil: () => {} });
    const res = await out; await new Promise((r) => setTimeout(r, 5)); // let the background cache write land
    return res;
  };
  const lifecycle = async (type) => { let w; handlers[type]({ waitUntil: (pr) => { w = pr; } }); await w; };
  return { stores, open, fetched, get, lifecycle, setOnline: (v) => { online = v; } };
}

test('the live build: a page opens from the cache, and the only question to the server is which build is live', async () => {
  const sw = scope();
  const c = await sw.open(CACHE);
  await c.put('/', new FakeResponse('cached shell'));
  assert.equal((await sw.get('/', 'navigate')).body, 'cached shell');
  assert.deepEqual(sw.fetched, ['/sw.js']);
  assert.equal((await c.match('/')).body, 'cached shell', 'nothing writes into an installed build');
});

test('a newer build that is whole: the page and its scripts all come from it', async () => {
  const sw = scope({ live: '1111111111' });
  await (await sw.open(CACHE)).put('/', new FakeResponse('old shell'));
  await (await sw.open(CACHE)).put('/js/app.js', new FakeResponse('old app'));
  const next = await sw.open('mafia-night-1111111111');
  for (const [k, v] of [['/__whole', ''], ['/', 'new shell'], ['/js/app.js', 'new app']]) await next.put(k, new FakeResponse(v));
  assert.equal((await sw.get('/', 'navigate')).body, 'new shell');
  assert.equal((await sw.get('/js/app.js')).body, 'new app');
});

test('a newer build that is not whole in time: everything comes from the saved one', async () => {
  const sw = scope({ live: '1111111111' });
  await (await sw.open(CACHE)).put('/', new FakeResponse('old shell'));
  await (await sw.open(CACHE)).put('/js/app.js', new FakeResponse('old app'));
  await (await sw.open('mafia-night-1111111111')).put('/', new FakeResponse('new shell'));
  assert.equal((await sw.get('/', 'navigate')).body, 'old shell');
  assert.equal((await sw.get('/js/app.js')).body, 'old app');
});

test('offline, a navigation is the cached shell and an unknown navigation falls back to it', async () => {
  const sw = scope({ online: false });
  await (await sw.open(CACHE)).put('/', new FakeResponse('cached shell'));
  assert.equal((await sw.get('/', 'navigate')).body, 'cached shell');
  assert.equal((await sw.get('/nowhere', 'navigate')).body, 'cached shell');
});

test('scripts and styles come from the installed build and are never replaced one by one', async () => {
  const sw = scope();
  const c = await sw.open(CACHE);
  await c.put('/js/app.js', new FakeResponse('app'));
  assert.equal((await sw.get('/js/app.js')).body, 'app');
  assert.deepEqual(sw.fetched, []);
  assert.equal((await sw.get('/js/new.js')).body, 'net:/js/new.js', 'not in the build: network');
  assert.equal(await c.match('/js/new.js'), undefined, 'and not kept');
  sw.setOnline(false);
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
