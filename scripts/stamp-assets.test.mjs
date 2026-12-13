// Build-time service-worker stamps (scripts/stamp-assets.mjs). The committed sw.js holds `const VERSION = 'dev';`;
// wrangler's custom build stamps a copy in dist/public and serves that. These tests pin the fail-closed behaviour
// (a deploy must refuse rather than ship the placeholder) and the wiring of every app that uses it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { stampAssets, verifyStamped, assetVersion, usesBuildStamp, PLACEHOLDER } from './stamp-assets.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(root, 'scripts/stamp-assets.mjs');
const BUILD = { command: 'node ../../scripts/stamp-assets.mjs' };

function fixture(sw = `${PLACEHOLDER}\nconst FILES = ['/'];\n`) {
  const app = join(mkdtempSync(join(tmpdir(), 'stamp-')), 'demo-game');
  mkdirSync(join(app, 'public/js'), { recursive: true });
  writeFileSync(join(app, 'public/index.html'), '<h1>hi</h1>');
  writeFileSync(join(app, 'public/js/app.js'), 'console.log(1)');
  writeFileSync(join(app, 'public/sw.js'), sw);
  return app;
}

test('stamps dist/public/sw.js with <folder>-<10 hex> and leaves public/ untouched', () => {
  const app = fixture();
  const before = readFileSync(join(app, 'public/sw.js'), 'utf8');
  const v = stampAssets(app);
  assert.match(v, /^demo-game-[0-9a-f]{10}$/);
  assert.equal(readFileSync(join(app, 'public/sw.js'), 'utf8'), before);
  const out = readFileSync(join(app, 'dist/public/sw.js'), 'utf8');
  assert.ok(out.includes(`const VERSION = '${v}';`));
  assert.ok(!out.includes("'dev'"));
  assert.equal(readFileSync(join(app, 'dist/public/js/app.js'), 'utf8'), 'console.log(1)');
  assert.deepEqual(readdirSync(join(app, 'dist')), ['public'], 'no temp folder left behind');
});

test('changed asset, added file or changed sw.js code => new version; same content => same version', () => {
  const app = fixture();
  const v1 = stampAssets(app);
  assert.equal(stampAssets(app), v1, 'stable for the same content');
  writeFileSync(join(app, 'public/js/app.js'), 'console.log(2)');
  const v2 = stampAssets(app);
  assert.notEqual(v2, v1);
  writeFileSync(join(app, 'public/extra.css'), 'a{}');
  const v3 = stampAssets(app);
  assert.notEqual(v3, v2);
  writeFileSync(join(app, 'public/sw.js'), `${PLACEHOLDER}\nconst FILES = ['/', '/extra.css'];\n`);
  assert.notEqual(stampAssets(app), v3);
});

test('a stale dist/ is replaced, not merged: a file removed from public/ is gone from the output', () => {
  const app = fixture();
  writeFileSync(join(app, 'public/old.js'), 'x');
  stampAssets(app);
  rmSync(join(app, 'public/old.js'));
  stampAssets(app);
  assert.ok(!existsSync(join(app, 'dist/public/old.js')));
});

test('fails closed: no placeholder in the committed sw.js (a committed stamp would ship stale)', () => {
  const app = fixture("const VERSION = 'demo-game-0123456789';\n");
  assert.throws(() => stampAssets(app), /exactly one const VERSION = 'dev'/);
  assert.ok(!existsSync(join(app, 'dist/public')), 'nothing is written for wrangler to serve');
});

test('fails closed: two placeholders, or no sw.js at all', () => {
  assert.throws(() => stampAssets(fixture(`${PLACEHOLDER}\n${PLACEHOLDER}\n`)), /found 2/);
  const app = fixture();
  rmSync(join(app, 'public/sw.js'));
  assert.throws(() => stampAssets(app), /missing/);
});

test('fails closed: verifyStamped rejects an output where the placeholder survived or the stamp is malformed', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stamp-out-'));
  writeFileSync(join(dir, 'sw.js'), `${PLACEHOLDER}\n`);
  assert.throws(() => verifyStamped(dir, 'demo-game'), /placeholder/);
  writeFileSync(join(dir, 'sw.js'), "const VERSION = 'other-game-0123456789';\n");
  assert.throws(() => verifyStamped(dir, 'demo-game'), /no single/);
  writeFileSync(join(dir, 'sw.js'), "const VERSION = 'demo-game-xyz';\n");
  assert.throws(() => verifyStamped(dir, 'demo-game'), /no single/);
  writeFileSync(join(dir, 'sw.js'), "const VERSION = 'demo-game-0123456789';\n");
  assert.equal(verifyStamped(dir, 'demo-game'), 'demo-game-0123456789');
});

test('the CLI (what wrangler runs as build.command) exits 1 when the placeholder is missing, so the deploy stops', () => {
  const bad = fixture("const VERSION = 'demo-game-0123456789';\n");
  const r = spawnSync(process.execPath, [SCRIPT], { cwd: bad, encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /DEPLOY BLOCKED/);
  const good = fixture();
  const ok = spawnSync(process.execPath, [SCRIPT], { cwd: good, encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /VERSION = demo-game-[0-9a-f]{10}/);
});

// Every app on build-time stamps must be wired so wrangler (deploy and dev) serves the stamped copy, and every app
// wired that way must carry the placeholder. Either half missing would serve 'dev' or a stale committed stamp.
const apps = ['games', 'sites'].flatMap((d) => readdirSync(join(root, d)).map((n) => `${d}/${n}`))
  .filter((a) => existsSync(join(root, a, 'wrangler.jsonc')));
const jsonc = (p) => JSON.parse(readFileSync(p, 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/,(\s*[}\]])/g, '$1'));

for (const app of apps) {
  const cfg = jsonc(join(root, app, 'wrangler.jsonc'));
  const stamped = usesBuildStamp(join(root, app));
  const wired = cfg.build?.command === BUILD.command;
  if (!stamped && !wired) continue;
  test(`${app}: placeholder in public/sw.js, wrangler builds with stamp-assets and serves ./dist/public`, () => {
    assert.ok(stamped, `${app}/public/sw.js must hold ${PLACEHOLDER}`);
    assert.ok(wired, `${app}/wrangler.jsonc build.command must be "${BUILD.command}"`);
    assert.equal(cfg.assets?.directory, './dist/public');
    assert.ok([cfg.build.watch_dir].flat().includes('./public'), 'wrangler dev must rebuild when public/ changes');
    const out = join(mkdtempSync(join(tmpdir(), 'stamp-app-')), 'public');
    const name = app.split('/')[1];
    const v = stampAssets(join(root, app), { out });
    assert.equal(v, `${name}-${assetVersion(join(root, app, 'public'))}`);
    assert.equal(verifyStamped(out, name), v);
  });
}

test('the game-kit template starts new games on build-time stamps', () => {
  const t = join(root, 'packages/game-kit/template');
  assert.ok(readFileSync(join(t, 'public/sw.js'), 'utf8').includes(PLACEHOLDER));
  const cfg = jsonc(join(t, 'wrangler.jsonc'));
  assert.equal(cfg.build?.command, BUILD.command);
  assert.equal(cfg.assets?.directory, './dist/public');
  assert.match(readFileSync(join(t, '_gitignore'), 'utf8'), /^dist\/$/m);
});

test('both game deploy workflows check the served sw.js for a real stamp after deploying', () => {
  for (const wf of ['deploy-on-merge.yml', 'deploy-game.yml']) {
    const src = readFileSync(join(root, '.github/workflows', wf), 'utf8');
    assert.match(src, /- name: Service-worker stamp check\n/, wf);
    assert.ok(src.includes(`grep -q "^const VERSION = 'dev';"`), `${wf}: the check must pick the build-time-stamped apps`);
    assert.match(src, /want="\^const VERSION = '.+-\[0-9a-f\]\{10\}';"/, `${wf}: the check must require <folder>-<10 hex>`);
    assert.ok(src.indexOf('- name: Service-worker stamp check') > src.indexOf('wrangler@'), `${wf}: the check runs after the deploy`);
  }
});

test('the hub workflow checks the served sw.js for hub-<10 hex> after deploying, and the hub build embeds the stamped copy', () => {
  const src = readFileSync(join(root, '.github/workflows/deploy-hub.yml'), 'utf8');
  assert.match(src, /- name: Service-worker stamp check\n/);
  assert.ok(src.includes("want=\"^const VERSION = 'hub-[0-9a-f]{10}';\""));
  assert.ok(src.indexOf('- name: Service-worker stamp check') > src.indexOf('wrangler@'));
  assert.match(readFileSync(join(root, 'games/hub/scripts/build-deploy.mjs'), 'utf8'), /workerCode\('dist\/public'\)/);
});
