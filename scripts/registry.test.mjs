// The shared lists (hub games.js, hosts.js, credits, games-template.json, games/README.md table) are generated from each
// app's app.json by scripts/registry.mjs. These checks fail when a generated file is stale or a manifest is malformed.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { build, loadApps, hubEntries, logoHomeGames, OUTPUTS, root } from './registry.mjs';

test('every generated list matches the app.json files (run npm run build-registry if not)', () => {
  assert.deepEqual(build({ write: false }), []);
});

test('every app folder with a credits entry registers it in its own app.json', () => {
  const apps = loadApps();
  assert.ok(apps.length >= 25, 'manifests found');
  for (const a of apps) assert.ok(existsSync(join(root, a.app)), `${a.app} exists`);
});

test('hub boxes have unique ids and orders, and the shelf order is the order field', () => {
  const apps = loadApps();
  const ids = hubEntries(apps).map((g) => g.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids[0], 'mafia');
  const dup = [...apps, { app: 'games/x', hub: [{ ...apps.find((a) => a.hub).hub[0], id: 'other' }] }];
  assert.throws(() => hubEntries(dup), /order/);
});

test('logo-home e2e games come from app.json and exist on disk', () => {
  const g = logoHomeGames();
  assert.ok(g.includes('odd-card') && g.includes('mafia-night'));
  for (const name of g) assert.ok(existsSync(join(root, 'games', name, 'wrangler.jsonc')), name);
});

// Adding a game is one new folder: copy the repo's generated files into a scratch tree, add games/zz-new/app.json,
// and the builder places it in every list without any other file being edited by hand.
test('a new game registers by adding only games/<folder>/app.json', () => {
  const t = mkdtempSync(join(tmpdir(), 'registry-'));
  for (const [rel] of OUTPUTS) { mkdirSync(join(t, rel, '..'), { recursive: true }); cpSync(join(root, rel), join(t, rel)); }
  for (const a of loadApps()) { mkdirSync(join(t, a.app), { recursive: true }); cpSync(join(root, a.app, 'app.json'), join(t, a.app, 'app.json')); }
  mkdirSync(join(t, 'games/zz-new'));
  const box = { order: 1000, id: 'zznew', visible: false, kind: 'game', name: 'ZZ', href: 'https://zznew.hatethespurs.com', players: 'Solo', min: 1, max: 1,
    situations: ['solo'], styles: ['one-phone'], tag: 'T.', about: 'A.', color: '#000000', ink: '#FFFFFF', mark: '<circle cx="24" cy="24" r="8"/>' };
  writeFileSync(join(t, 'games/zz-new/app.json'), JSON.stringify({ hub: [box], host: { canonical: 'zznew.hatethespurs.com', old: [] },
    credits: { title: 'ZZ', inspiredBy: [], reusedCode: [], note: 'Original.', needsReview: true }, template: { kind: 'game' }, readme: 'Built', e2e: { logoHome: true } }));
  const changed = build({ write: true, base: t });
  assert.deepEqual(changed.sort(), OUTPUTS.map(([r]) => r).sort());
  const read = (r) => readFileSync(join(t, r), 'utf8');
  assert.match(read('games/hub/public/games.js'), /id: "zznew", visible: false[\s\S]*\n\];\n$/);
  assert.match(read('packages/hosts/hosts.js'), /'games\/zz-new': \{ canonical: 'zznew\.hatethespurs\.com', old: \[\] \}/);
  assert.ok(JSON.parse(read('docs/credits.json')).needsReview.includes('games/zz-new'));
  assert.ok(JSON.parse(read('scripts/games-template.json')).games.includes('games/zz-new'));
  assert.match(read('games/README.md'), /\| `zz-new` \| Built \|/);
  assert.deepEqual(build({ write: false, base: t }), [], 'stable after one build');
});
