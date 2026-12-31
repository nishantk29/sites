// Runs the Worker in-process with a fake network. No real requests leave the test.
import { THEME_SCRIPT_HASH } from '../../../packages/foundation/theme-hash.mjs';
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import catalog from '../src/generated/catalog.js';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { headersFor } from '../../../scripts/static-rules.mjs';
import worker from '../src/worker.js';
import * as pages from '../src/render.js';

assert.ok(catalog.length > 0, 'the catalog is empty: add files under data/catalog and run npm run build');
const entry = catalog[0];
const doc = entry.docs[0];
const base = 'https://manuals.test';
const env = { ASSETS: { fetch: async () => new Response('not found', { status: 404 }) } };
const get = (path, init) => worker.fetch(new Request(base + path, init), env);

const realFetch = globalThis.fetch;
let calls;
beforeEach(() => { calls = []; });
afterEach(() => { globalThis.fetch = realFetch; });

function fakeOrigin(body, init = {}) {
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    return new Response(body, { status: 200, headers: { 'content-type': 'application/pdf', ...(init.headers ?? {}) }, ...init });
  };
}

test('view serves the same PDF inline, with the same file name', async () => {
  fakeOrigin('%PDF-1.7\nrest of the file');
  const res = await get(`/v/${entry.brandSlug}/${entry.modelSlug}/${doc.slug}`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/pdf');
  assert.match(res.headers.get('content-disposition'), /^inline; filename="/);
  assert.match(res.headers.get('content-disposition'), /\.pdf"/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(calls, [doc.url]);
});

test('view falls back to the maker when the file is not a PDF', async () => {
  fakeOrigin('<html>nope</html>');
  const res = await get(`/v/${entry.brandSlug}/${entry.modelSlug}/${doc.slug}`);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), doc.url);
});

test('download streams the PDF under the right name', async () => {
  fakeOrigin('%PDF-1.7\nrest of the file');
  const res = await get(`/dl/${entry.brandSlug}/${entry.modelSlug}/${doc.slug}`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/pdf');
  const disposition = res.headers.get('content-disposition');
  assert.match(disposition, /^attachment; filename="/);
  assert.match(disposition, new RegExp(`${entry.model.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[^\x20-\x7e]/g, '.')}`));
  assert.match(disposition, /\.pdf"/);
  assert.equal(await res.text(), '%PDF-1.7\nrest of the file');
  assert.deepEqual(calls, [doc.url], 'only the catalog url is fetched');
});

test('download works for every document in the catalog (name and url come only from the catalog)', async () => {
  fakeOrigin('%PDF-1.4 x');
  for (const e of catalog) {
    for (const d of e.docs) {
      const res = await get(`/dl/${e.brandSlug}/${e.modelSlug}/${d.slug}`);
      assert.equal(res.status, 200, `${e.brand} ${e.model} ${d.slug}`);
      assert.match(res.headers.get('content-disposition'), /filename\*=UTF-8''/);
      await res.arrayBuffer();
    }
  }
});

test('a query string cannot change what is fetched', async () => {
  fakeOrigin('%PDF-1.7 x');
  const res = await get(`/dl/${entry.brandSlug}/${entry.modelSlug}/${doc.slug}?url=https://evil.example/x.pdf`);
  assert.equal(res.status, 200);
  await res.arrayBuffer();
  assert.deepEqual(calls, [doc.url]);
});

test('if the maker sends something that is not a PDF, the visitor is sent to the maker instead', async () => {
  fakeOrigin('<html>Please accept cookies</html>', { headers: { 'content-type': 'text/html' } });
  const res = await get(`/dl/${entry.brandSlug}/${entry.modelSlug}/${doc.slug}`);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), doc.url);
  assert.equal(res.headers.get('x-manuals-fallback'), 'not-a-pdf');
});

test('if the maker answers with an error status, the visitor is sent to the maker instead', async () => {
  globalThis.fetch = async () => new Response('no', { status: 403 });
  const res = await get(`/dl/${entry.brandSlug}/${entry.modelSlug}/${doc.slug}`);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('x-manuals-fallback'), 'http 403');
});

test('if the network fails, the visitor is sent to the maker instead', async () => {
  globalThis.fetch = async () => { throw new TypeError('boom'); };
  const res = await get(`/dl/${entry.brandSlug}/${entry.modelSlug}/${doc.slug}`);
  assert.equal(res.status, 302);
});

test('unknown models and documents are 404, and nothing is fetched', async () => {
  fakeOrigin('%PDF-1.7');
  for (const path of ['/dl/nope/nope/user-manual-en', `/dl/${entry.brandSlug}/${entry.modelSlug}/nope`, '/m/nope/nope', '/b/nope', '/dl/%E0%A4%A/x/y', '/dl/a/b']) {
    const res = await get(path);
    assert.equal(res.status, 404, path);
  }
  assert.deepEqual(calls, []);
});

test('only GET and HEAD are allowed', async () => {
  const res = await get('/', { method: 'POST' });
  assert.equal(res.status, 405);
});

test('HEAD on a download returns headers and no body', async () => {
  fakeOrigin('%PDF-1.7 x');
  const res = await get(`/dl/${entry.brandSlug}/${entry.modelSlug}/${doc.slug}`, { method: 'HEAD' });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-disposition'), /^attachment/);
  assert.equal(await res.text(), '');
});

test('home is the search, then device types and a letter index; it never lists every brand', async () => {
  const res = await get('/');
  assert.equal(res.status, 200);
  const text = await res.text();
  assert.match(text, /<form class="find" action="\/search" method="get" role="search">/);
  assert.doesNotMatch(text, /<details|class="jump"|href="\/b\//);
  assert.match(text, /<a href="\/t\/dj">/);
  assert.match(text, /<a href="\/brands\/s" aria-label="Brands starting with S">S<\/a>/);
  // the browser offers brand and model names as you type, with no script
  assert.match(text, /<input type="search" name="q"[^>]* list="names"/);
  assert.match(text, new RegExp(`<option value="${entry.brand.replace(/&/g, '&amp;')}">`));
  assert.match(text, new RegExp(`${catalog.length} models from ${new Set(catalog.map((e) => e.brandSlug)).size} brands\\.`));
});

test('every brand is reachable from its letter, and every model from its device type', async () => {
  const home = await (await get('/')).text();
  const pagesAt = async (re) => Promise.all([...home.matchAll(re)].map(async (m) => (await get(m[1])).text()));
  const byLetter = (await pagesAt(/href="(\/brands\/[^"]+)"/g)).join('');
  for (const e of catalog) assert.match(byLetter, new RegExp(`<a href="/b/${e.brandSlug}">`), e.brandSlug);
  // Home, then a group, then one of its kinds: a model is on the kind page it belongs to (or the group's "other").
  const groups = await Promise.all([...home.matchAll(/href="(\/t\/[^"]+)"/g)].map(async (m) => (await get(m[1])).text()));
  const kindPages = await Promise.all([...new Set(groups.flatMap((g) => [...g.matchAll(/href="(\/t\/[^"/]+\/[^"]+)"/g)].map((m) => m[1])))].map(async (p) => (await get(p)).text()));
  const byType = [...groups, ...kindPages].join('');
  for (const e of catalog) assert.ok(byType.includes(`href="/m/${e.brandSlug}/${e.modelSlug}"`), `${e.brand} ${e.model}`);
  assert.equal((await get('/brands/q1')).status, 404);
  assert.equal((await get('/t/nothing')).status, 404);
});

test('a result list can be narrowed by type and brand, and says where each file comes from', async () => {
  const all = await (await get('/search?q=pioneer')).text();
  assert.match(all, /<span class="row__from">Maker's own<\/span>/);
  const some = await (await get('/search?q=pioneer&type=dj')).text();
  assert.match(some, /aria-current="true" aria-label="Remove filter DJ and music"/);
  assert.match(all, /Search elsewhere/);
});

test('results are whole-row links to the model page; model, brand and brands pages render', async () => {
  const brand = catalog.find((e) => catalog.filter((x) => x.brandSlug === e.brandSlug).length > 1);
  const word = brand.brand.split(' ')[0];
  const found = await (await get(`/search?q=${encodeURIComponent(word)}`)).text();
  assert.match(found, new RegExp(`<a class="row" href="/m/${brand.brandSlug}/${brand.modelSlug}">`));
  assert.doesNotMatch(found, /class="hit__name"|class="nk-btn nk-btn--secondary" href="\/v\//, 'no small link or button inside a row');

  const modelPage = await (await get(`/m/${entry.brandSlug}/${entry.modelSlug}`)).text();
  assert.match(modelPage, /Download PDF/);
  assert.equal((modelPage.match(/nk-btn--primary/g) || []).length, 1, 'one filled button');
  assert.match(modelPage, new RegExp(`class="nk-btn nk-btn--primary" href="/dl/${entry.brandSlug}/${entry.modelSlug}/`));
  assert.match(modelPage, new RegExp(`href="/v/${entry.brandSlug}/${entry.modelSlug}/`));
  assert.match(modelPage, /Saves as <span class="fn">[^<]+\.pdf<\/span>/);

  assert.equal((await get(`/b/${entry.brandSlug}`)).status, 200);
  const all = await get('/brands');
  assert.equal(all.status, 200);
  assert.doesNotMatch(await all.text(), /<details/);
});

test('a query that names one model or one brand exactly goes straight to its page', async () => {
  const m = await get(`/search?q=${encodeURIComponent(`${entry.brand} ${entry.model}`)}`);
  assert.equal(m.status, 303);
  assert.equal(m.headers.get('location'), `/m/${entry.brandSlug}/${entry.modelSlug}`);
  const b = await get(`/search?q=${encodeURIComponent(entry.brand.toLowerCase())}`);
  assert.equal(b.status, 303);
  assert.equal(b.headers.get('location'), `/b/${entry.brandSlug}`);
});

test('a brand that matches part of the query is listed above the models', async () => {
  const sonos = catalog.find((e) => e.brand === 'Sonos');
  assert.ok(sonos, 'expected Sonos in the catalog');
  const text = await (await get('/search?q=sono')).text();
  assert.match(text, /<a class="row" href="\/b\/sonos">/);
  assert.ok(text.indexOf('href="/b/sonos"') < text.indexOf('href="/m/sonos/'));
});

test('rekordbox is filed under its maker, and its old links redirect there', async () => {
  for (const [from, to] of [['/b/rekordbox', '/b/alphatheta'], ['/m/rekordbox/rekordbox', '/m/alphatheta/rekordbox']]) {
    const r = await get(from);
    assert.equal(r.status, 301, `${from} moves for good`);
    assert.equal(r.headers.get('location'), to);
    assert.equal((await get(to)).status, 200, `${to} is a real page`);
  }
  assert.equal((await get('/dl/rekordbox/rekordbox/x')).headers.get('location'), '/dl/alphatheta/rekordbox/x');
  assert.ok(catalog.some((e) => e.brand === 'AlphaTheta' && e.model === 'rekordbox'));
});

const themed = (path, cookie, init = {}) => get(path, { ...init, headers: { ...(cookie ? { cookie } : {}), ...(init.headers ?? {}) } });

test('no theme button: with no choice the page follows the device, and Settings is the shared screen', async () => {
  for (const path of ['/', '/search?q=x', `/m/${entry.brandSlug}/${entry.modelSlug}`, '/help', '/missing']) {
    const res = await get(path);
    const text = await res.text();
    assert.doesNotMatch(text, /data-theme-toggle/, `${path}: no header button`);
    assert.match(text, /<html lang="en">/, `${path}: nothing forced`);
    assert.match(text, /<meta name="color-scheme" content="light dark">/);
    assert.match(text, /data-theme-settings/, `${path}: Settings is in the menu`);
    assert.doesNotMatch(text, /href="\/settings/, `${path}: no settings page of its own`);
    assert.ok(res.headers.get('content-security-policy').includes(THEME_SCRIPT_HASH), `${path}: the head script may run`);
    assert.match(res.headers.get('vary') ?? '', /cookie/i, `${path}: pages vary by the theme cookie`);
  }
});

test('a saved choice is read from the cookie and set on <html> by the server, with the matching tab icon', async () => {
  const dark = await (await themed('/', 'a=1; theme=dark')).text();
  assert.match(dark, /<html lang="en" data-theme="dark">/);
  assert.match(dark, /<meta name="color-scheme" content="dark">/);
  assert.match(dark, /<link rel="icon" href="\/favicon-dark\.svg" type="image\/svg\+xml">/);
  const light = await (await themed('/', 'theme=light')).text();
  assert.match(light, /<html lang="en" data-theme="light">/);
  assert.match(light, /<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml">/);
  assert.match(await (await themed('/', 'theme=blue')).text(), /<html lang="en">/, 'anything else is ignored');
});

test('the old settings address goes to the front page', async () => {
  const res = await get('/settings');
  assert.equal(res.status, 303);
  assert.equal(res.headers.get('location'), '/');
});

test('the help page says a file may be cached for a day, and does not claim nothing is stored', async () => {
  const text = await (await get('/help')).text();
  assert.match(text, /may hold a copy for up to a day/);
  assert.doesNotMatch(text, /Nothing is stored|no copies|sign-up/i);
});

test('the only fonts asked for are the site\'s own two, from this site', async () => {
  const text = await (await get('/')).text();
  const fonts = [...text.matchAll(/(?:https?:)?\/\/?[^"'\s]*\.woff2/g)].map((m) => m[0]);
  assert.deepEqual(fonts, ['/fonts/atkinson-mono-var.woff2', '/fonts/jost-700.woff2']);
});

test('guide titles drop the language codes and name the languages in words', async () => {
  const flx4 = catalog.find((e) => e.docs.some((d) => /\(EN FR DE/.test(d.title)));
  assert.ok(flx4, 'expected a catalog document titled with language codes');
  const page = await (await get(`/m/${flx4.brandSlug}/${flx4.modelSlug}`)).text();
  assert.doesNotMatch(page, /\((?:[A-Z]{2} ){2,}/);
  assert.match(page, /<h2 class="doc__name">Quick Start Guide<\/h2>/);
  assert.match(page, /\d+ languages · PDF/);
  assert.match(page, /In English, French, German, Italian, Dutch, Spanish, Portuguese, Russian, /);
});

const notice = (body, status = 200) => {
  globalThis.fetch = async (url) => { calls.push(String(url)); return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }); };
};

test('a search with no match says so and offers somewhere else to look', async () => {
  notice({ match: 'none', results: [] });
  const res = await get('/search?q=zzqxv9');
  assert.equal(res.status, 200);
  const text = await res.text();
  assert.match(text, /No manual for "zzqxv9" here yet/);
  assert.match(text, /archive\.org/);
});

test('a miss links out to Notice Facile only for an exact match, and says it is not checked', async () => {
  notice({ match: 'exact', results: [{ brand: 'TP-LINK', model: 'Tapo C999', url: 'https://www.notice-facile.com/en/manual/1/x' }, { brand: 'Evil', model: 'Site', url: 'https://evil.example/x' }, { brand: 'TP-LINK', model: 'Other 1', url: 'https://www.notice-facile.com/en/manual/3/z' }] });
  const text = await (await get('/search?q=tapo+c999')).text();
  assert.match(text, /Found on Notice Facile/);
  assert.match(text, /Not checked by us/);
  assert.match(text, /href="https:\/\/www\.notice-facile\.com\/en\/manual\/1\/x"/);
  assert.doesNotMatch(text, /evil\.example/);
  assert.doesNotMatch(text, /manual\/3\/z/, 'a model that is not in the query is dropped');
  assert.match(calls[0], /^https:\/\/www\.notice-facile\.com\/api\/v1\/search\.php\?/);
});

test('a loose Notice Facile match is ignored, and so is a failure', async () => {
  notice({ match: 'approx', results: [{ brand: 'APPLE', model: 'iPhone 13 Pro', url: 'https://www.notice-facile.com/en/manual/2/y' }] });
  assert.doesNotMatch(await (await get('/search?q=iphone+18+pro')).text(), /Notice Facile/);
  notice({}, 500);
  assert.equal((await get('/search?q=zzqxv9')).status, 200);
  globalThis.fetch = async () => { throw new Error('down'); };
  assert.equal((await get('/search?q=zzqxv9')).status, 200);
});

test('a search that hits the catalog never calls Notice Facile', async () => {
  notice({ match: 'exact', results: [] });
  await get(`/search?q=${encodeURIComponent(entry.model)}`);
  assert.deepEqual(calls, []);
});

test('user text is escaped', async () => {
  notice({ match: 'none', results: [] });
  const text = await (await get('/search?q=%3Cscript%3Ealert(1)%3C/script%3E')).text();
  assert.doesNotMatch(text, /<script>alert/);
  assert.match(text, /&lt;script&gt;/);
});

test('pages have no em dash, no NaN and no all-caps styling; every page has a security header set', async () => {
  for (const path of ['/', '/brands', `/b/${entry.brandSlug}`, `/m/${entry.brandSlug}/${entry.modelSlug}`, '/search?q=x', '/help', '/missing']) {
    const res = await get(path);
    const text = await res.text();
    assert.doesNotMatch(text.replace(/<[^>]+>/g, ' '), /—|NaN|undefined|\[object Object\]/, path);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.match(res.headers.get('content-security-policy'), /default-src 'none'/);
  }
  const missing = await get('/missing');
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /Page not found/);
});

test('the collection size is offered to the hub as JSON, and says so when the library cannot be read', async () => {
  const brand = { brand: 'Sony', slug: 'sony', n: 1000 };
  const DB = { prepare: () => ({ all: async () => ({ results: [brand] }) }) };
  const res = await worker.fetch(new Request(`${base}/count.json`), { ...env, DB });
  assert.equal(res.headers.get('access-control-allow-origin'), '*');
  assert.match((await res.json()).words, new RegExp(`^${(1000 + catalog.length).toLocaleString('en-US')} manuals from \\d+ brands$`));
  assert.equal((await get('/count.json')).status, 503);
});

test('the files a page loads skip the Worker, so only the page counts toward the daily request limit', () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const first = JSON.parse(/"run_worker_first": (\[[^\]]*\])/.exec(readFileSync(`${root}wrangler.jsonc`, 'utf8'))[1]);
  const files = readdirSync(`${root}public`, { withFileTypes: true }).filter((e) => !['_headers', '_redirects'].includes(e.name));
  for (const e of files) assert.ok(first.includes(e.isDirectory() ? `!/${e.name}/*` : `!/${e.name}`), `add !/${e.name} to run_worker_first in wrangler.jsonc`);
});

test('files are sent with the same security headers as the pages', async () => {
  const headers = headersFor(fileURLToPath(new URL('../public/', import.meta.url)));
  const page = await get('/help');
  assert.equal(Object.keys(headers).length, 5);
  for (const [name, value] of Object.entries(headers)) assert.equal(page.headers.get(name), value, name);
});

test('a kind page links to the explainer for that kind when there is one', async () => {
  const r = await (await import('../src/worker.js')).default.fetch(new Request('https://x/t/kitchen/dishwashers'), {});
  const html = await r.text();
  assert.match(html, /href="\/how\/dishwasher"/);
});

test('a manual page, a download and an explainer never read the library database', async () => {
  let reads = 0;
  const DB = { prepare: () => { reads += 1; return { all: async () => ({ results: [] }), bind: () => ({ all: async () => ({ results: [] }), first: async () => null }) }; } };
  for (const path of ['/m/sony/kdl-40v4100', '/how/dishwasher', '/library/sony', '/nonexistent/path']) {
    await worker.fetch(new Request(`${base}${path}`), { ...env, DB });
  }
  assert.equal(reads, 0, 'these pages do not need the stats tables');
  await worker.fetch(new Request(`${base}/`), { ...env, DB });
  assert.ok(reads > 0, 'the front page does');
});

test('a kind the brand has none of is answered from the stats, without walking the brand', async () => {
  const docsQueries = [];
  const rows = (sql) => (/FROM brand_stats/.test(sql) ? [{ name: 'Sony', slug: 'sony', n: 500 }] : /FROM type_stats/.test(sql) ? [{ type: 'Cameras', slug: 'sony', n: 500 }] : /FROM device_stats/.test(sql) ? [{ type: 'Cameras', device: 'cameras', slug: 'sony', n: 500 }] : []);
  const DB = { prepare: (sql) => ({ all: async () => ({ results: rows(sql) }), bind: (...a) => ({ all: async () => { if (/FROM docs/.test(sql)) docsQueries.push(a); return { results: [] }; }, first: async () => null }) }) };
  const none = await worker.fetch(new Request(`${base}/b/sony?kind=dishwashers`), { ...env, DB });
  assert.equal(none.status, 200);
  assert.equal(docsQueries.length, 0, 'no lookup for a kind with none');
  await worker.fetch(new Request(`${base}/b/sony?kind=cameras`), { ...env, DB });
  assert.equal(docsQueries.length, 1, 'a kind it has is looked up, bounded');
  assert.equal(docsQueries[0].at(-2), 80);
});

test('cars and tools group pages list free places to look', () => {
  const page = (slug) => pages.typePage({ group: { slug, name: slug, drawing: 'x' }, kinds: [], entries: [], brands: [], count: 0 }).body;
  assert.match(page('cars'), /carfax\.com/);
  assert.match(page('tools'), /stihlusa\.com/);
  assert.doesNotMatch(page('phones'), /Also look here/);
});

test('search reads plain files only when the FILES switch is on', async () => {
  const row = ['wm3400cw', 'lg', 'LG', 'WM3400CW', 'user-manual', 'ia', 'https://archive.org/details/lg-wm3400cw'];
  const assets = { fetch: async (u) => (String(u).endsWith('/lib/s/wm3.json') ? Response.json([row]) : new Response('no', { status: 404 })) };
  const ask = (FILES) => worker.fetch(new Request(`${base}/search?q=wm3400cw`), { ASSETS: assets, FILES }).then((r) => r.text());
  assert.match(await ask('on'), /LG WM3400CW user manual/);
  assert.doesNotMatch(await ask('off'), /LG WM3400CW user manual/);
});
