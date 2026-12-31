// scripts/layout-ci.mjs: what counts as a new fault, which pages are opened, and that the list holds real apps only.
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { RTL, compare, keyOf, knownFile, pagesFor, liveArgs, liveHost, withoutResting } from './layout-ci.mjs';

const ROOT = join(import.meta.dirname, '..');

test('a fault keeps its key when only its pixel count differs', () => {
  assert.equal(keyOf('/', 'sideways scroll', 'page is 12px wider than the screen'), keyOf('/', 'sideways scroll', 'page is 9px wider than the screen'));
});

test('a new fault and a fixed one that is still listed are both reported', () => {
  assert.deepEqual(compare(['a', 'b'], ['b', 'c']), { fresh: ['a'], gone: ['c'] });
});

test('a game opens its home and How to play; a site opens its listed pages', () => {
  assert.deepEqual(pagesFor('games/hearts', {}), ['/', '/help']);
  assert.deepEqual(pagesFor('sites/x', { 'sites/x': ['/a'] }), ['/a']);
});

test('each known list belongs to an app that exists and is not empty', () => {
  const apps = ['games', 'sites'].flatMap((d) => readdirSync(join(ROOT, d)).map((a) => `${d}/${a}`)).filter((a) => existsSync(join(ROOT, a, 'wrangler.jsonc')));
  const files = apps.map(knownFile);
  for (const f of readdirSync(join(ROOT, 'scripts/layout-known'))) {
    assert.ok(files.includes(`scripts/layout-known/${f}`), f);
    assert.ok(JSON.parse(readFileSync(join(ROOT, 'scripts/layout-known', f), 'utf8')).length, `${f} is empty: delete it`);
  }
});

test('CI runs the layout check and the merge waits for it', () => {
  const ci = readFileSync(join(ROOT, '.github/workflows/ci.yml'), 'utf8');
  assert.match(ci, /node scripts\/layout-ci\.mjs/);
  assert.match(ci, /node scripts\/lines-check\.mjs/);
  assert.match(ci, /needs: \[plan, quick, checks, rendered, layout, /);
});

test('after a release the same check opens each live front page once, on an iPhone', () => {
  assert.equal(liveHost('games/hub'), 'gamenight.hatethespurs.com');
  assert.deepEqual(liveArgs('x.example'), ['--engines', 'webkit', '--sizes', 'phone', 'https://x.example/']);
  const deploy = readFileSync(join(ROOT, '.github/workflows/deploy-on-merge.yml'), 'utf8');
  assert.match(deploy, /layout-ci\.mjs --live/);
  assert.match(deploy, /lines-check\.mjs --live/);
});

test('a resting Manuals library is not counted as a fault, any other answer is', () => {
  const found = [{ key: '/ | script error | /manuals.hatethespurs.com/count.json due to access control checks.' }, { key: '/ | page scrolls sideways | N px' }];
  assert.equal(withoutResting(found, 503).length, 1);
  assert.equal(withoutResting(found, 200).length, 2);
});

test('every app with an Arabic translation has an Arabic page in the layout check', () => {
  for (const app of Object.keys(RTL)) assert.ok(pagesFor(app).some((p) => /\/ar(\/|$)|lang=ar/.test(p)), app);
  assert.deepEqual(pagesFor('games/hub', {}), ['/', '/help', '/ar/']);
});

test('no stylesheet asks for balanced or pretty lines: they stop before the edge', () => {
  const sheets = ['packages/game-kit/family.css', 'packages/foundation', 'packages/nk-design-system/css/chrome.css'];
  const walk = (p) => (p.endsWith('.css') || p.endsWith('.mjs') ? [p] : readdirSync(join(ROOT, p), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (/^(node_modules|ds|dist|vendor)$/.test(e.name) ? [] : walk(`${p}/${e.name}`)) : e.name.endsWith('.css') ? [`${p}/${e.name}`] : [])));
  for (const f of [...sheets, ...['sites', 'games'].flatMap((d) => readdirSync(join(ROOT, d)).filter((n) => existsSync(join(ROOT, d, n, 'public'))).map((n) => `${d}/${n}/public`))].flatMap(walk)) {
    assert.doesNotMatch(readFileSync(join(ROOT, f), 'utf8'), /text-wrap(-style)?\s*:\s*(balance|pretty)\s*[;}]/, f);
  }
});
