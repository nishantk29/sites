// Every broken page is a styled page with two ways out and no raw error text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';

register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(s, c, n) { return s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}', shortCircuit: true } : n(s, c); }`), import.meta.url);
const worker = (await import('../src/worker.js')).default;
const { errorPage } = await import('../src/error-page.js');
const { errorBody, crashHtml, FATAL, ENDED } = await import('../public/js/error-screen.js');

const HUB = 'https://gamenight.hatethespurs.com';
const clean = (html) => { assert.doesNotMatch(html, /Error:|\n\s+at |TypeError|stack|undefined|\[object/); };
const twoLinks = (html) => { assert.ok(html.includes(`href="${HUB}"`)); assert.ok(html.includes('href="/"')); assert.match(html, /Go to Game Night home/); assert.match(html, /Back to Quest Night home/); assert.match(html, /class="f-btn f-btn--secondary" href="\/"/); };
// The 404 uses the kit's not-found block: one primary back to Quest Night, one to Game Night.
const notFoundLinks = (html) => { assert.match(html, /<main id="main" class="f-textpage f-notfound"><h1>Page not found<\/h1>/); assert.match(html, /class="f-btn f-btn--primary" href="\/">Back to Quest Night<\/a>/); assert.match(html, /class="f-btn f-btn--secondary" href="https:\/\/gamenight\.hatethespurs\.com\/">All the games on Game Night<\/a>/); };
const env = (over = {}) => ({ ASSETS: { fetch: async () => new Response('nope', { status: 404 }) }, ROOM: { idFromName: (n) => n, get: () => ({ fetch: async () => new Response(null, { status: 404 }) }) }, ...over });
const req = (path, init) => new Request('https://x.test' + path, init);

test('unknown path: styled 404 with both links', async () => {
  const res = await worker.fetch(req('/nope/nothing'), env());
  assert.equal(res.status, 404);
  assert.match(res.headers.get('content-type'), /text\/html/);
  const html = await res.text(); notFoundLinks(html); clean(html);
});
test('unknown /api route: HTML for browsers, JSON for API callers', async () => {
  const b = await worker.fetch(req('/api/zzz', { headers: { accept: 'text/html' } }), env());
  assert.equal(b.status, 404); assert.match(b.headers.get('content-type'), /html/);
  const j = await worker.fetch(req('/api/zzz'), env());
  assert.equal(j.status, 404); assert.match(j.headers.get('content-type'), /json/);
  const r = await worker.fetch(req('/api/room/ZZZZZZ'), env());
  assert.equal(r.status, 200); assert.deepEqual(await r.json(), { exists: false });
});
test('/ws/ without an upgrade: styled 426', async () => {
  const res = await worker.fetch(req('/ws/ABCDEF'), env());
  assert.equal(res.status, 426); twoLinks(await res.text());
});
test('a thrown error becomes a styled 500 with no stack', async () => {
  const origErr = console.error; const logged = []; console.error = (...a) => logged.push(a);
  try {
    const boom = env({ ROOM: { idFromName: () => 'x', get: () => { throw new Error('SECRET boom'); } } });
    const res = await worker.fetch(req('/api/room/ABCDEF', { headers: { accept: 'text/html' } }), boom);
    assert.equal(res.status, 500);
    const html = await res.text(); twoLinks(html); clean(html); assert.doesNotMatch(html, /SECRET|boom/);
    assert.equal(logged.length, 1);
    const api = await worker.fetch(req('/api/create', { method: 'POST' }), boom);
    assert.equal(api.status, 500); assert.match(api.headers.get('content-type'), /json/); assert.doesNotMatch(await api.text(), /SECRET/);
  } finally { console.error = origErr; }
});
test('found assets pass through untouched', async () => {
  const res = await worker.fetch(req('/styles.css'), env({ ASSETS: { fetch: async () => new Response('body{}', { status: 200 }) } }));
  assert.equal(res.status, 200); assert.equal(await res.text(), 'body{}');
});
test('embedded ASSETS serves the 404 page for a missing file', () => {
  const src = fs.readFileSync(new URL('../scripts/build-embedded.mjs', import.meta.url), 'utf8');
  assert.match(src, /if \(!f\) return new Response\(bytes\(FILES\['\/404\.html'\]\.b\), \{ status: 404/);
  assert.doesNotMatch(src, /new Response\('Not found'/);
});
test('wrangler serves the 404 page for unknown assets', () => assert.match(fs.readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'), /"not_found_handling": "404-page"/));
test('public/404.html is in sync with the template', () => assert.equal(fs.readFileSync(new URL('../public/404.html', import.meta.url), 'utf8'), errorPage({ status: 404 })));
test('404 copy and shell: plain sentence-case title in the kit error template (docs/design-standard.md)', () => {
  const h = errorPage({ status: 404 });
  assert.match(h, /<title>Page not found \| Quest Night<\/title>/);
  assert.match(h, /<h1>Page not found<\/h1>/);
  assert.match(h, /There’s nothing at this address\. It may have moved\./);
  assert.match(h, /<body class="f-std">\n<a class="f-skip" href="#main">/);
  // The kit's top bar and footer, as marker blocks (sync-kit fills them; the bytes are the kit's own).
  assert.match(h, /<!-- gk-header \{"name":"Quest Night","menu":true\} --><header class="f-header f-header--game">[\s\S]*class="f-nav-btn"[\s\S]*<!-- \/gk-header -->/);
  assert.match(h, /<!-- gk-notfound \{"name":"Quest Night"\} -->/);
  assert.match(h, /<!-- gk-footer \{"sites":true\} --><footer class="f-footer f-footer--game">[\s\S]*<!-- \/gk-footer -->/);
  assert.doesNotMatch(h, /f-header--std|f-box f-card/);
  assert.ok(h.indexOf('href="/family.css"') > -1 && h.indexOf('href="/family.css"') < h.indexOf('href="/styles.css"'), 'the kit loads first');
});
test('404.html is self-contained: works with JS off', () => { const h = errorPage({ status: 404 }); assert.doesNotMatch(h.replace(/<!-- gk-theme[\s\S]*?<!-- \/gk-theme -->/, ''), /<script/); assert.match(h, /styles\.css/); });

test('client error screens: bad code, expired, ended, closed all carry both buttons', () => {
  const all = [FATAL.noRoom('ZZZZZZ'), FATAL.closed, FATAL.gone, ENDED.host];
  for (const e of all) { const h = errorBody(e); twoLinks(h); clean(h); assert.match(h, /class="f-btn f-btn--primary"/); assert.match(h, /class="f-btn f-btn--secondary"/); assert.match(h, /<h1 class="f-h2">/); assert.match(h, /class="f-error-page"/); assert.doesNotMatch(h, /phase-title|class="btn/); }
  assert.match(errorBody(FATAL.noRoom('ZZZZZZ')), /There is no room ZZZZZZ\. Check the code with the Host\./);
});
test('error text is escaped', () => assert.doesNotMatch(errorBody({ title: '<img onerror=1>', line: '<b>' }), /<img|<b>/));
test('crash handler output never includes the error message or stack', () => {
  const h = crashHtml(); twoLinks(h); clean(h);
  const app = fs.readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  assert.match(app, /\$app\.innerHTML = crashHtml\(\)/);
  assert.doesNotMatch(app.slice(app.indexOf('function crash(')).split('\n').slice(0, 4).join('\n'), /innerHTML = .*(e\.message|e\.stack|String\(e\))/);
  assert.match(app, /addEventListener\('error'/); assert.match(app, /addEventListener\('unhandledrejection'/);
  assert.match(app, /try \{ morph\(\$app, screen\(\)\); \} catch \(e\) \{ console\.error\(e\); crash\(\); return; \}/); // a render that throws still ends on the crash screen
});

test('long disconnect keeps the banner and adds both home buttons; labels never wrap', () => {
  const app = fs.readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  assert.match(app, /banner-lost' : ''\}" role="status">.*\$\{MSG\.lost\}\$\{S\.connLong \? errorButtons\(\) : ''\}/);
  assert.match(app, /setTimeout\(\(\) => \{ if \(!S\.conn && !closed\) \{ S\.connLong = true; render\(\); \} \}, 20000\)/);
  // the buttons are the kit's, whose labels never wrap
  const css = fs.readFileSync(new URL('../public/family.css', import.meta.url), 'utf8');
  assert.match(css, /\.f-btn\{[^}]*white-space:nowrap/);
});
test('error page has no motion of its own (the kit template is still)', () => {
  const h = errorPage({ status: 404 });
  assert.doesNotMatch(h, /@keyframes|animation:|<style/);
});
test('service worker precaches the error screen module and 404 page', () => {
  const sw = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  assert.match(sw, /'\/js\/error-screen\.js'/); assert.match(sw, /'\/404\.html'/);
});
