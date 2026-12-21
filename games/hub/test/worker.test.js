// The worker behaviour, for both builds: src/worker.js (assets binding) and the embedded worker inside the deploy file.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, rd } from './lib.mjs';
import src from '../src/worker.js';
import { workerCode, deployFunction, wranglerConfig, workersDevConfig, listFiles, SECURITY_HEADERS } from '../scripts/embed.mjs';

const embedded = (await import('data:text/javascript;base64,' + Buffer.from(workerCode(path.join(ROOT, 'public'))).toString('base64'))).default;
const pub = (p) => fs.readFileSync(path.join(ROOT, 'public', p));
const req = (url, init) => new Request(url, init);
// a fake assets binding over the real public/ folder: found files 200, everything else 404 (like Cloudflare with no not_found_handling)
const assets = (over = {}) => ({
  fetch: async (r) => {
    if (over.fetch) return over.fetch(r);
    let p = new URL(r.url).pathname; if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, 'public', p);
    if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return new Response('Not found', { status: 404 });
    return new Response(fs.readFileSync(f), { headers: { 'content-type': p.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' } });
  },
});
const call = {
  'src/worker.js': (r, over) => src.fetch(r, { ASSETS: assets(over) }),
  'embedded worker': (r) => embedded.fetch(r),
};

for (const [name, run] of Object.entries(call)) {
  test(`${name}: an unknown path answers the 404 page with status 404, no-cache`, async () => {
    for (const p of ['/nope', '/a/b/c', '/index.htmlx', '/.env']) {
      const res = await run(req('https://gamenight.hatethespurs.com' + p));
      assert.equal(res.status, 404, p);
      assert.match(res.headers.get('content-type'), /text\/html/);
      assert.equal(res.headers.get('cache-control'), 'no-cache');
      const body = await res.text();
      assert.equal(body, pub('404.html').toString('utf8'));
      assert.match(body, /Page not found/);
    }
  });
  test(`${name}: the home page and assets pass through with status 200`, async () => {
    for (const p of ['/', '/styles.css', '/family.css', '/fonts/geist-var.woff2']) {
      const res = await run(req('https://gamenight.hatethespurs.com' + p));
      assert.equal(res.status, 200, p);
    }
    assert.match(await (await run(req('https://gamenight.hatethespurs.com/'))).text(), /<title>Game Night<\/title>[\s\S]*<h1>What are we playing\?<\/h1>/);
  });
  test(`${name}: games.hatethespurs.com keeps its 301 redirect (path and query kept)`, async () => {
    const res = await run(req('https://games.hatethespurs.com/foo/bar?x=1'));
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), 'https://gamenight.hatethespurs.com/foo/bar?x=1');
  });
}
test('src/worker.js: a throwing assets binding answers the error page with status 500', async () => {
  const res = await src.fetch(req('https://gamenight.hatethespurs.com/'), { ASSETS: { fetch: async (r) => { if (new URL(r.url).pathname === '/error.html') return new Response(pub('error.html'), { headers: { 'content-type': 'text/html' } }); throw new Error('SECRET boom'); } } });
  assert.equal(res.status, 500);
  const body = await res.text();
  assert.match(body, /Something went wrong/);
  assert.doesNotMatch(body, /SECRET|boom/);
  assert.equal(res.headers.get('cache-control'), 'no-cache');
});
test('src/worker.js: even if the error page cannot load, a plain 500 comes back (never an unhandled throw)', async () => {
  const res = await src.fetch(req('https://gamenight.hatethespurs.com/'), { ASSETS: { fetch: async () => { throw new Error('down'); } } });
  assert.equal(res.status, 500);
});
test('embedded worker: a throw while serving answers /error.html with status 500', async () => {
  const code = workerCode(path.join(ROOT, 'public'));
  // break the base64 of the home page only: atob throws inside the handler
  const broken = code.replace(/("\/index\.html":\["text\/html",")[^"]+/, '$1!!!not base64!!!');
  assert.notEqual(broken, code);
  const w = (await import('data:text/javascript;base64,' + Buffer.from(broken).toString('base64'))).default;
  const res = await w.fetch(req('https://gamenight.hatethespurs.com/'));
  assert.equal(res.status, 500);
  assert.equal(res.headers.get('cache-control'), 'no-cache');
  assert.equal(await res.text(), pub('error.html').toString('utf8'));
});
test('embedded worker: found files keep the old headers (html/sw/manifest/css/js no-cache, fonts and icons 5 minutes, nosniff)', async () => {
  const h = async (p) => (await embedded.fetch(req('https://gamenight.hatethespurs.com' + p))).headers;
  assert.equal((await h('/index.html')).get('cache-control'), 'no-cache');
  assert.equal((await h('/')).get('cache-control'), 'no-cache');
  assert.equal((await h('/sw.js')).get('cache-control'), 'no-cache');
  assert.equal((await h('/manifest.webmanifest')).get('cache-control'), 'no-cache');
  assert.equal((await h('/styles.css')).get('cache-control'), 'no-cache');
  assert.equal((await h('/app.js')).get('cache-control'), 'no-cache');
  assert.equal((await h('/styles.css')).get('content-type'), 'text/css; charset=utf-8');
  assert.equal((await h('/fonts/geist-var.woff2')).get('content-type'), 'font/woff2');
  assert.equal((await h('/styles.css')).get('x-content-type-options'), 'nosniff');
  // fonts and icons are not content-versioned names, so they are never long-cached or immutable
  for (const p of ['/fonts/geist-var.woff2', '/icons/icon-512.png']) assert.equal((await h(p)).get('cache-control'), 'public, max-age=300', p);
});
const SEC = {
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'content-security-policy': "frame-ancestors 'none'",
};
test('both builds send the same security headers', () => assert.deepEqual(SECURITY_HEADERS, SEC));
for (const [name, run] of Object.entries(call)) {
  test(`${name}: pages, files, the 404 page and the error page carry the security headers`, async () => {
    const res = [];
    for (const p of ['/', '/index.html', '/styles.css', '/fonts/geist-var.woff2', '/icons/icon-512.png', '/sw.js', '/nope']) res.push([p, await run(req('https://gamenight.hatethespurs.com' + p))]);
    for (const [p, r] of res) for (const [k, v] of Object.entries(SEC)) assert.equal(r.headers.get(k), v, `${p} ${k}`);
  });
}
test('src/worker.js: the error page carries the security headers too', async () => {
  const res = await src.fetch(req('https://gamenight.hatethespurs.com/'), { ASSETS: { fetch: async (r) => { if (new URL(r.url).pathname === '/error.html') return new Response(pub('error.html')); throw new Error('boom'); } } });
  assert.equal(res.status, 500);
  for (const [k, v] of Object.entries(SEC)) assert.equal(res.headers.get(k), v, k);
});
test('src/worker.js: a 304 from the assets binding passes through with its ETag', async () => {
  const res = await src.fetch(req('https://gamenight.hatethespurs.com/styles.css'), { ASSETS: assets({ fetch: async () => new Response(null, { status: 304, headers: { etag: '"x"' } }) }) });
  assert.equal(res.status, 304);
  assert.equal(res.headers.get('etag'), '"x"');
});
test('embedded worker: found files carry a content-hash ETag; If-None-Match answers 304 with no body', async () => {
  const get = (p, h) => embedded.fetch(req('https://gamenight.hatethespurs.com' + p, { headers: h }));
  const tags = new Set();
  for (const p of ['/', '/styles.css', '/fonts/geist-var.woff2', '/icons/icon-512.png', '/sw.js']) {
    const a = await get(p);
    const tag = a.headers.get('etag');
    assert.match(tag, /^"[0-9a-f]{16}"$/, p);
    tags.add(tag);
    assert.equal((await get(p)).headers.get('etag'), tag, p + ' stable');
    for (const inm of [tag, 'W/' + tag, '"zzz", ' + tag, '*']) {
      const b = await get(p, { 'if-none-match': inm });
      assert.equal(b.status, 304, `${p} ${inm}`);
      assert.equal(b.headers.get('etag'), tag);
      assert.equal(b.headers.get('cache-control'), a.headers.get('cache-control'), p + ' same cache-control on 304');
      assert.equal(b.headers.get('x-content-type-options'), 'nosniff');
      assert.equal((await b.arrayBuffer()).byteLength, 0);
    }
    const c = await get(p, { 'if-none-match': '"0000000000000000"' });
    assert.equal(c.status, 200, p + ' stale tag gets the file');
    assert.ok(Buffer.from(await c.arrayBuffer()).equals(pub(p === '/' ? 'index.html' : p.slice(1))), p);
  }
  assert.equal(tags.size, 5, 'every file has its own tag');
  assert.equal((await get('/index.html')).headers.get('etag'), (await get('/')).headers.get('etag'), '/ and /index.html are one file');
});
test('embedded worker: the 404 page never answers 304 and carries no ETag', async () => {
  const res = await embedded.fetch(req('https://gamenight.hatethespurs.com/nope', { headers: { 'if-none-match': '*' } }));
  assert.equal(res.status, 404);
  assert.equal(res.headers.get('etag'), null);
});
test('embedded worker carries every file of public/ byte for byte, including family.css and both error pages', async () => {
  const files = listFiles(path.join(ROOT, 'public'));
  for (const f of ['/family.css', '/404.html', '/error.html', '/help.html', '/sw.js']) assert.ok(files.includes(f), f);
  for (const f of files) {
    const res = await embedded.fetch(req('https://gamenight.hatethespurs.com' + f));
    assert.equal(res.status, 200, f);
    assert.ok(Buffer.from(await res.arrayBuffer()).equals(pub(f.slice(1))), f);
  }
});
test('wrangler.jsonc: games-home, assets binding with run_worker_first, no bindings or migrations', () => {
  const c = wranglerConfig();
  assert.equal(c.name, 'games-home');
  assert.equal(c.assets.binding, 'ASSETS');
  assert.equal(c.assets.run_worker_first, true);
  for (const k of ['durable_objects', 'migrations', 'kv_namespaces', 'd1_databases', 'r2_buckets', 'vars', 'services']) assert.equal(c[k], undefined, k);
});

// ---- the deploy function file: same shape as deploy-game-night-home-3.js ----
const fn = deployFunction(workerCode(path.join(ROOT, 'public')), wranglerConfig().compatibility_date, workersDevConfig(wranglerConfig()));
test('deploy function: one async function, code string, meta main_module worker.js, PUT games-home then subdomain POST', async () => {
  assert.ok(fn.startsWith('async () => { const code = "const F={'));
  assert.ok(fn.includes("const meta={main_module:'worker.js',compatibility_date:'2026-10-01'};"));
  const calls = [];
  const g = globalThis;
  g.accountId = 'ACC'; g.cloudflare = { request: async (o) => { calls.push(o); return { success: true, result: { etag: 'e' } }; } };
  try {
    const out = await (0, eval)('(' + fn + ')')();
    assert.deepEqual(out, [true, true, 'e']);
  } finally { delete g.accountId; delete g.cloudflare; }
  assert.equal(calls.length, 2);
  assert.equal(calls[0].method, 'PUT');
  assert.equal(calls[0].path, '/accounts/ACC/workers/scripts/games-home');
  assert.equal(calls[0].rawBody, true);
  assert.match(calls[0].contentType, /^multipart\/form-data; boundary=F\d+$/);
  assert.match(calls[0].body, /"main_module":"worker.js"/);
  assert.match(calls[0].body, /"compatibility_date":"2026-10-01"/);
  assert.doesNotMatch(calls[0].body, /bindings|migrations|durable_objects/);
  assert.match(calls[0].body, /export default\{async fetch\(req\)\{try\{/);
  assert.equal(calls[1].method, 'POST');
  assert.equal(calls[1].path, '/accounts/ACC/workers/scripts/games-home/subdomain');
  assert.deepEqual(calls[1].body, { enabled: true, previews_enabled: true }); // live games-home, Oct 30 2026
});
test('deploy function: no tokens or secrets in it', () => {
  assert.doesNotMatch(fn.replace(/[A-Za-z0-9+/=]{200,}/g, ''), /Bearer |api[_-]?key|secret[_-]?key|CLOUDFLARE_API|[0-9a-f]{32}/i);
});
