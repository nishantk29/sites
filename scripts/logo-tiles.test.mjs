// Every app has a dark-safe logo (docs/design-standard.md, "Logo tile"). No browser, no network.
// For each app's favicon.svg, resolved the way a browser would in light and in dark (the SVG's own @media block):
//  - the tile is the first shape; every other colour in the glyph (fills and strokes, except cutouts in the tile's own colour
//    and shapes marked class="x", which sit on another shape) keeps 3:1 against the tile, in dark and in light;
//  - the tile stands off the dark page ground (1.25:1 or more; the kits' 2px ring in the page ink does the rest);
//  - both kits carry the one tile rule: 7px corners and a 2px ring in the page ink.
// scripts/logo-known.json lists apps not migrated yet; the list only shrinks.
// scripts/logo-illustrated.json lists the few full-colour illustrated logos (each owner-approved, with its reason) that skip the
// 3:1 glyph check. They still need a first-shape tile and the dark-ground check. Adding one needs the owner's approval.
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { contrast } from '../packages/nk-design-system/scripts/palettes.mjs';
import { ROOT, DARK_GROUND, hex, resolve, apps, plan, known } from './logos.mjs';

const illustrated = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/logo-illustrated.json'), 'utf8'));

for (const app of apps()) {
  if (known.includes(app.name)) continue;
  test(`${app.name}: the logo is dark-safe`, () => {
    for (const mode of ['light', 'dark']) {
      const shapes = resolve(app.svg, mode);
      const tile = hex(shapes[0].fill);
      assert.ok(tile, `${app.name}: the first shape is the tile and needs a hex fill`);
      for (const s of shapes.slice(1)) {
        if (s.x || illustrated[app.name]) continue;
        for (const c of [hex(s.fill), hex(s.stroke)].filter((c) => c && c !== tile)) {
          assert.ok(contrast(c, tile) >= 3, `${app.name} (${mode}): ${c} on the tile ${tile} is ${contrast(c, tile).toFixed(2)}:1, under 3:1`);
        }
      }
      if (mode === 'dark') assert.ok(contrast(tile, DARK_GROUND) >= 1.25, `${app.name}: the dark tile ${tile} sits on the dark ground at ${contrast(tile, DARK_GROUND).toFixed(2)}:1, under 1.25:1`);
    }
  });
}

test('every favicon.svg has its favicon-dark.svg beside it, current (npm run sync-logos)', () => {
  assert.deepEqual(plan().map((p) => path.relative(ROOT, p.file)), []);
});

test('every page that links the favicon also links its dark one', () => {
  const missing = [];
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.name === 'node_modules' || e.name === 'dist' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const kind of ['sites', 'games']) for (const app of fs.readdirSync(path.join(ROOT, kind))) {
    if (!fs.existsSync(path.join(ROOT, kind, app, 'public'))) continue;
    if (known.includes(`${kind}/${app}`)) continue;
    for (const f of walk(path.join(ROOT, kind, app)).filter((f) => /\.(html|js|mjs|ts)$/.test(f) && !/[\\/]test[\\/]/.test(f))) {
      const text = fs.readFileSync(f, 'utf8');
      const links = (text.match(/<link rel="icon" href="(?:\/icons)?\/favicon\.svg"/g) || []).length;
      const dark = (text.match(/<link rel="icon" href="(?:\/icons)?\/favicon-dark\.svg"[^>]*prefers-color-scheme: dark/g) || []).length;
      if (links && links !== dark) missing.push(path.relative(ROOT, f));
    }
  }
  assert.deepEqual(missing, []);
});

test('the shared kits draw the one logo tile: 7px corners and a 2px ring in the page ink', () => {
  const nk = fs.readFileSync(path.join(ROOT, 'packages/nk-design-system/css/chrome.css'), 'utf8');
  const kit = fs.readFileSync(path.join(ROOT, 'packages/game-kit/family.css'), 'utf8');
  for (const [css, p] of [[fs.readFileSync(path.join(ROOT, 'packages/nk-design-system/css/tokens.css'), 'utf8'), 'nk'], [kit, 'f']]) {
    assert.match(css, new RegExp(`--${p}-logo-r: 7px`));
    assert.match(css, new RegExp(`--${p}-logo-ring: 2px`));
  }
  assert.match(nk, /\.nk-top__icon \{[^}]*border-radius: var\(--nk-logo-r, 7px\);[^}]*outline: var\(--nk-logo-ring, 2px\) solid var\(--ink\)/);
  assert.match(kit, /\.f-header-logo\{[^}]*border-radius:var\(--f-logo-r\);outline:var\(--f-logo-ring\) solid var\(--f-ink\)\}/);
});
