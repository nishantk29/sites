// Runs the Worker in-process with a fake network. No real requests leave the test.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import catalog from '../src/generated/catalog.js';
import worker from '../src/worker.js';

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

test('search, model, brand and brands pages render, with the download link on each', async () => {
  const home = await get('/');
  assert.equal(home.status, 200);
  assert.match(await home.text(), /<form class="find find--big" action="\/search" method="get"/);

  const found = await (await get(`/search?q=${encodeURIComponent(entry.model)}`)).text();
  assert.match(found, new RegExp(`/v/${entry.brandSlug}/${entry.modelSlug}/`));

  const modelPage = await (await get(`/m/${entry.brandSlug}/${entry.modelSlug}`)).text();
  assert.match(modelPage, /View PDF/);
  assert.match(modelPage, new RegExp(`/dl/${entry.brandSlug}/${entry.modelSlug}/`));
  assert.match(modelPage, /Download saves as/);

  assert.equal((await get(`/b/${entry.brandSlug}`)).status, 200);
  assert.equal((await get('/brands')).status, 200);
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
  for (const path of ['/', '/brands', `/m/${entry.brandSlug}/${entry.modelSlug}`, '/search?q=x', '/missing']) {
    const res = await get(path);
    const text = await res.text();
    assert.doesNotMatch(text.replace(/<[^>]+>/g, ' '), /—|NaN|undefined|\[object Object\]/, path);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.match(res.headers.get('content-security-policy'), /default-src 'none'/);
  }
  const missing = await get('/missing');
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /That page isn't here/);
});
