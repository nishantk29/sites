// The committed public/sw.js holds the 'dev' placeholder; the deploy build (scripts/stamp-assets.mjs, run by wrangler)
// stamps a content hash into dist/public/sw.js. These tests pin both halves and that the stamp works.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { rd, ROOT } from './lib.mjs';
import { stampAssets, verifyStamped } from '../../../scripts/stamp-assets.mjs';

test('sw.js keeps the build-time stamp placeholder and wrangler serves the stamped copy', () => {
  assert.match(rd('public/sw.js'), /^const VERSION = 'dev';$/m);
  const cfg = rd('wrangler.jsonc');
  assert.match(cfg, /"command": "node \.\.\/\.\.\/scripts\/stamp-assets\.mjs"/);
  assert.match(cfg, /"directory": "\.\/dist\/public"/);
});
test('the build stamps sw.js as hub-<10 hex> without touching public/', () => {
  const out = join(mkdtempSync(join(tmpdir(), 'hub-stamp-')), 'public');
  const v = stampAssets(ROOT, { out });
  assert.match(v, /^hub-[0-9a-f]{10}$/);
  assert.equal(verifyStamped(out, 'hub'), v);
  assert.match(rd('public/sw.js'), /VERSION = 'dev'/);
});
test('sw.js precaches the family and own stylesheets, the scripts, both error pages and the help page', () => {
  const sw = rd('public/sw.js');
  for (const f of ['/family.css', '/signature.css', '/404.html', '/error.html', '/help.html', '/styles.css', '/app.js']) assert.ok(sw.includes(`'${f}'`), f);
});
