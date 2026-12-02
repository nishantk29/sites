// The deploy file must leave games-home's workers.dev route and preview URLs exactly as wrangler.jsonc says, and
// wrangler.jsonc must say it explicitly. Nothing may default to on. The deploy function is run against a fake
// cloudflare.request, so this checks the request it would really send.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deployFunction, wranglerConfig, workersDevConfig } from '../scripts/embed.mjs';

const w = wranglerConfig(new URL('../wrangler.jsonc', import.meta.url).pathname);
// Live state, read with GET /accounts/{account}/workers/scripts/games-home/subdomain on Oct 30 2026, 3:10 AM ET.
// If you change workers_dev or preview_urls on purpose, re-read live and update this line in the same change.
const LIVE = { enabled: true, previews_enabled: true };

async function subdomainBody(cfg) {
  const fn = deployFunction('export default {}', '2026-10-01', workersDevConfig(cfg));
  const calls = []; const g = globalThis;
  g.accountId = 'ACC'; g.cloudflare = { request: async (o) => { calls.push(o); return { success: true, result: {} }; } };
  try { await (0, eval)('(' + fn + ')')(); } finally { delete g.accountId; delete g.cloudflare; }
  const post = calls.find((c) => c.path.endsWith('/subdomain'));
  return post && post.body;
}

test('wrangler.jsonc sets workers_dev and preview_urls explicitly, to the live values', () => {
  assert.equal(typeof w.workers_dev, 'boolean', 'wrangler.jsonc must set "workers_dev"');
  assert.equal(typeof w.preview_urls, 'boolean', 'wrangler.jsonc must set "preview_urls"');
  assert.deepEqual({ enabled: w.workers_dev, previews_enabled: w.preview_urls }, LIVE);
});

test('the generated deploy posts exactly the workers.dev settings wrangler.jsonc declares', async () => {
  assert.deepEqual(await subdomainBody(w), { enabled: w.workers_dev, previews_enabled: w.preview_urls });
});

test('workers_dev false in the config never becomes enabled in the deploy', async () => {
  assert.deepEqual(await subdomainBody({ workers_dev: false, preview_urls: false }), { enabled: false, previews_enabled: false });
  assert.deepEqual(await subdomainBody({ workers_dev: false, preview_urls: true }), { enabled: false, previews_enabled: true });
});

test('a config that leaves workers_dev or preview_urls unset produces no deploy', async () => {
  await assert.rejects(subdomainBody({}), /workers_dev/);
  await assert.rejects(subdomainBody({ workers_dev: true }), /preview_urls/);
  assert.throws(() => deployFunction('x', '2026-10-01'), /workersDev/);
});
