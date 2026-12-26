import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { read, ROOT } from './helpers.js';
import { deployConfig, deployFunction, stripComments, metadataOf, workersDevOf } from '../scripts/deploy-config.mjs';
import { serveAsset, cacheControl, etagMatches, SECURITY_HEADERS } from '../scripts/embedded-assets.mjs';
import worker from '../src/worker.js';

const wrangler = JSON.parse(stripComments(read('wrangler.jsonc')));

test('wrangler.jsonc matches the Game Night spec for a solo game', () => {
  assert.equal(wrangler.name, 'code-breaker');
  assert.equal(wrangler.compatibility_date, '2026-10-01');
  assert.equal(wrangler.main, 'src/worker.js');
  assert.equal(wrangler.workers_dev, true);
  assert.equal(wrangler.preview_urls, false);
  assert.deepEqual(wrangler.assets, { directory: './public', binding: 'ASSETS', not_found_handling: '404-page', run_worker_first: ['/healthz'] });
  for (const k of ['durable_objects', 'migrations', 'ai', 'kv_namespaces', 'd1_databases', 'r2_buckets', 'vars']) assert.equal(wrangler[k], undefined, `no ${k}`);
});

test('deployConfig derives the upload from wrangler.jsonc, with no bindings', () => {
  const d = deployConfig(read('wrangler.jsonc'));
  assert.equal(d.name, 'code-breaker');
  assert.deepEqual(d.metadata, { main_module: 'worker.js', compatibility_date: '2026-10-01', bindings: [] });
  assert.deepEqual(d.workersDev, { enabled: true, previews_enabled: false });
  const fn = deployFunction({ ...d, worker: 'export default {}' });
  assert.deepEqual(metadataOf(fn), d.metadata);
  assert.deepEqual(workersDevOf(fn), { enabled: true, previews_enabled: false });
  assert.throws(() => deployConfig('{"name":"x"}'), /workers_dev/);
  assert.throws(() => deployConfig('{"name":"x","workers_dev":true,"preview_urls":false,"kv_namespaces":[]}'), /kv_namespaces/);
});

test('scripts the spec asks for are present, and esbuild is installed', () => {
  for (const f of ['build-embedded', 'embedded-assets', 'deploy-config', 'build-deploy']) assert.ok(fs.existsSync(`${ROOT}/scripts/${f}.mjs`), f);
  const pkg = JSON.parse(read('package.json'));
  assert.ok(pkg.devDependencies.esbuild, 'esbuild devDependency');
  assert.equal(pkg.scripts.test, 'node --test test/*.test.js');
  assert.match(read('scripts/build-deploy.mjs'), /runGate/);
});

const FILES = {
  '/index.html': { t: 'text/html; charset=utf-8', b: Buffer.from('<h1>home</h1>').toString('base64'), e: '"abc"' },
  '/404.html': { t: 'text/html; charset=utf-8', b: Buffer.from('<h1>shadows</h1>').toString('base64'), e: '"nf"' },
  '/sw.js': { t: 'application/javascript; charset=utf-8', b: Buffer.from('//').toString('base64'), e: '"sw"' },
  '/fonts/rubik-var.woff2': { t: 'font/woff2', b: Buffer.from('x').toString('base64'), e: '"f"' },
};
const req = (p, h = {}) => new Request('https://x.test' + p, { headers: h });

test('embedded assets: home, caching, 304s and the 404 page', async () => {
  const home = await serveAsset(req('/'), FILES);
  assert.equal(home.status, 200);
  assert.equal(await home.text(), '<h1>home</h1>');
  assert.equal(home.headers.get('cache-control'), 'no-cache');
  assert.equal((await serveAsset(req('/', { 'if-none-match': '"abc"' }), FILES)).status, 304);
  const gone = await serveAsset(req('/nope'), FILES);
  assert.equal(gone.status, 404);
  assert.equal(await gone.text(), '<h1>shadows</h1>');
  assert.match(gone.headers.get('content-type'), /text\/html/);
  assert.equal(cacheControl('/sw.js'), 'no-cache');
  assert.match(cacheControl('/fonts/rubik-var.woff2'), /immutable/);
  assert.ok(etagMatches('W/"abc"', '"abc"') && !etagMatches('"x"', '"abc"'));
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) assert.equal(home.headers.get(k), v);
});

test('worker: serves assets with security headers, health check, GET and HEAD only', async () => {
  const env = { ASSETS: { fetch: async (r) => serveAsset(r, FILES) } };
  const r = await worker.fetch(req('/'), env);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal((await worker.fetch(req('/missing'), env)).status, 404);
  assert.equal(await (await worker.fetch(req('/healthz'), env)).text(), 'ok');
  assert.equal((await worker.fetch(new Request('https://x.test/', { method: 'POST' }), env)).status, 405);
  assert.equal((await worker.fetch(req('/'), {})).status, 404);
});

test('the worker has no Durable Object and no daily state', () => {
  const src = read('src/worker.js');
  assert.ok(!/DurableObject|cloudflare:workers|env\.ROOM|WebSocket/.test(src));
});

test('the embedded build bundles the whole app into one worker file', async () => {
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync(process.execPath, ['scripts/build-embedded.mjs'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const out = fs.readFileSync(`${ROOT}/dist-embedded/worker.js`, 'utf8');
  assert.match(out, /export\s*\{[^}]*default/);
  const mod = await import(`${ROOT}/dist-embedded/worker.js?${Date.now()}`);
  const home = await mod.default.fetch(req('/'), {});
  assert.equal(home.status, 200);
  assert.match(await home.text(), /Running Order/);
  const nf = await mod.default.fetch(req('/no/such/page'), {});
  assert.equal(nf.status, 404);
  assert.match(await nf.text(), /Page not found/);
  assert.equal((await mod.default.fetch(req('/_headers'), {})).status, 404, '_headers is not served');
  assert.equal((await mod.default.fetch(req('/family.css'), {})).status, 200);
});
