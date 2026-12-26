// scripts/deploy-apps.mjs: a shared change redeploys every app built from it (Reelmap kept the old header, 2026-12-26).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { apps, deployApps } from './deploy-apps.mjs';

const ROOT = path.join(import.meta.dirname, '..');

test('a change to the shared header redeploys Reelmap, which copies it at build time', () => {
  assert.ok(deployApps(['packages/nk-design-system/css/tokens.css']).includes('sites/reelmap'));
  // foundation feeds the design system, so it reaches Reelmap too.
  assert.ok(deployApps(['packages/foundation/tokens.mjs']).includes('sites/reelmap'));
});

test('every app whose build reads a package or a shared script is redeployed when that file changes', () => {
  for (const app of apps()) {
    const dir = path.join(ROOT, app, 'scripts');
    const sources = [path.join(ROOT, app, 'wrangler.jsonc'), ...(fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.mjs')).map((f) => path.join(dir, f)) : [])];
    for (const file of sources) {
      const code = fs.readFileSync(file, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*)/.test(l)).join('\n');
      for (const [, shared] of code.matchAll(/\.\.\/\.\.\/(?:\.\.\/)?(packages\/[\w-]+\/[\w./-]+|scripts\/i18n\/[\w./-]*|scripts\/stamp-assets\.mjs)/g)) {
        assert.ok(deployApps([shared.endsWith('/') ? `${shared}x.mjs` : shared]).includes(app), `${app} reads ${shared}`);
      }
    }
  }
});

test('an app folder redeploys that app only; docs and tests redeploy nothing', () => {
  assert.deepEqual(deployApps(['sites/power/public/index.html']), ['sites/power']);
  assert.deepEqual(deployApps(['docs/voice.md', 'packages/nk-design-system/test/x.test.mjs', 'packages/game-kit/README.md']), []);
});

test('the deploy workflow asks this script, and a shared change starts it', () => {
  const dom = fs.readFileSync(path.join(ROOT, '.github/workflows/deploy-on-merge.yml'), 'utf8');
  assert.match(dom, /node scripts\/deploy-apps\.mjs/);
  for (const p of ['packages/**', 'scripts/i18n/**', 'scripts/stamp-assets.mjs']) assert.ok(dom.includes(`- '${p}'`), p);
});
