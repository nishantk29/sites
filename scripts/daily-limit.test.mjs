// The free Cloudflare plan allows 100,000 Worker requests a day across every site and game, and on 2026-12-25 they ran out
// and took most sites down. Files served without running a Worker don't count and keep working over the limit
// (docs/deploying.md, "The daily request limit"), so no app may run its Worker for its pages and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
// Its pages are written per visitor (search, the library, the theme cookie), so "/*" stays; its files are all named with "!".
const RENDERED = ['sites/manuals'];
const apps = ['games', 'sites'].flatMap((d) => readdirSync(join(ROOT, d)).map((n) => `${d}/${n}`)).filter((a) => existsSync(join(ROOT, a, 'wrangler.jsonc')));

for (const app of apps) {
  const config = JSON.parse(readFileSync(join(ROOT, app, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  if (!config.main || !config.assets) continue;
  const { run_worker_first: first, not_found_handling: missing } = config.assets;
  test(`${app}: only the paths that need code run the Worker`, () => {
    assert.ok(Array.isArray(first) && first.length, 'list the paths that need code in assets.run_worker_first');
    if (RENDERED.includes(app)) return assert.ok(first.some((p) => p.startsWith('!/')), 'name its files with "!"');
    for (const path of ['/', '/index.html', '/*', '*']) assert.ok(!first.includes(path), `${path} runs the Worker on every visit`);
    assert.equal(missing, '404-page', 'without it, every request for a file that does not exist runs the Worker');
  });
}
