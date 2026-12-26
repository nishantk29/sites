// Tests for the site checklist (scripts/check-checklist.mjs), on small made-up apps in a temp folder.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkApp, judge, unitFaults, visibleText } from './check-checklist.mjs';

function makeApp(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'checklist-'));
  const app = path.join(root, 'games', 'demo');
  for (const [f, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(app, f)), { recursive: true });
    fs.writeFileSync(path.join(app, f), body);
  }
  return app;
}
const good = {
  'wrangler.jsonc': '{ "assets": { "directory": "./public", "not_found_handling": "404-page" } }',
  'public/index.html': '<header class="f-header">Demo</header><button>How to play</button>',
  'public/404.html': '<h1>Page not found</h1>',
  'public/styles.css': '.bg-scene .fog{animation:drift 9s ease-in-out infinite alternate}\n#join-code{text-transform:uppercase}\n@media (min-width:60rem){.panes{display:grid}}',
};
const checks = (app) => checkApp(app).map((g) => g.check).sort();

test('a game with every checklist item passes', () => {
  assert.deepEqual(checks(makeApp(good)), []);
});

test('each missing item is its own gap', () => {
  const { 'public/404.html': _, ...no404 } = good;
  const app = makeApp({
    ...no404,
    'public/index.html': '<header>Demo</header><button>Rules &amp; FAQ</button><p>NaN points</p><p>Plain \u2014 text</p>',
    'public/styles.css': '.mascot{animation:blink 3s infinite}\n.label{text-transform:uppercase}',
    'public/rooms/rooms.js': 'export {}',
  });
  assert.deepEqual([...new Set(checks(app))], ['all-caps', 'header', 'how-to-play', 'laptop', 'motion', 'not-found', 'rooms', 'text']);
});

test('the kit copy of family.css counts as a laptop layout only when the game uses the kit frame', () => {
  const kit = '@media (min-width:60rem){.f-wrap{display:grid}}';
  const plain = { ...good, 'public/styles.css': '.a{color:red}', 'public/family.css': kit };
  assert.deepEqual(checks(makeApp(plain)), ['laptop']);
  assert.deepEqual(checks(makeApp({ ...plain, 'public/index.html': good['public/index.html'] + '<main class="f-wrap"></main>' })), []);
});

test('a Worker that sends 404.html counts as a 404 page', () => {
  const app = makeApp({ ...good, 'wrangler.jsonc': '{ "main": "src/worker.js" }', 'src/worker.js': "const page = '/404.html';" });
  assert.deepEqual(checks(app), []);
});

test('room files are fine in a game with a Durable Object', () => {
  const app = makeApp({ ...good, 'wrangler.jsonc': good['wrangler.jsonc'].replace('{', '{ "durable_objects": {}, '), 'public/rooms/rooms.js': 'export {}' });
  assert.deepEqual(checks(app), []);
});

test('visible text leaves out comments, scripts and tags', () => {
  assert.equal(visibleText('<!-- NaN --><script>let x = undefined</script><p>Hi</p>').trim(), 'Hi');
});

test('the known list only shrinks: a fixed gap left on it fails', () => {
  const found = new Map([['games/a', [{ check: 'header', detail: 'x' }]], ['games/b', []]]);
  const { fail, warn } = judge(found, [{ app: 'games/a', check: 'header', reason: 'r' }, { app: 'games/b', check: 'motion', reason: 'r' }]);
  assert.equal(warn.length, 1);
  assert.deepEqual(fail, ['games/b motion: fixed now, so take it off scripts/checklist-known.json']);
});

test('a new gap that is not on the known list fails', () => {
  const { fail } = judge(new Map([['games/a', [{ check: 'text', detail: 'shows "NaN"' }]]]), []);
  assert.equal(fail.length, 1);
});

test('money and units written wrongly are found, and correct ones are not', () => {
  for (const bad of ['<p>$ 5</p>', '<p>$10000</p>', '<p>12000 MW</p>', '<p>5MWh</p>', '<p>5 Mwh</p>', '<p>$5 dollars</p>']) assert.equal(unitFaults(bad).length, 1, bad);
  assert.deepEqual(unitFaults('<p>$<b>1,521</b> per kW, 5 MWh, 80 km, $2.5 million, $<span>40</span>, 25000 people</p>'), []);
});
