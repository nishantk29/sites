// R-158: every site, game and helper has one logo from the one family (docs/logo-family.md). No browser, no network.
// This checks the drawings and their colours, which live in packages/foundation/logos. A tile in an app's own folder is
// checked by scripts/logo-tiles.test.mjs, and once an app is switched over `npm run logo-family -- --check` compares it to the
// family's drawing.
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { ENTITIES } from '../packages/foundation/logos/entities.mjs';
import { SYMBOLS } from '../packages/foundation/logos/symbols.mjs';
import { GRID, bounds, centred, mask, overlap } from '../packages/foundation/logos/geometry.mjs';
import { INK, colours, faviconSvg, tileSvg, ratio } from '../packages/foundation/logos/render.mjs';
import { ROOT, resolve, darkSvg, hex } from './logos.mjs';

const SAFE = GRID.tile - 2 * GRID.margin; // 44: the box a symbol and its stroke must fit in
const symbols = Object.fromEntries(Object.keys(SYMBOLS).map((id) => [id, centred(SYMBOLS[id]()).shapes]));

test('every logo has a symbol and every symbol a logo; names and ids are unique', () => {
  const ids = ENTITIES.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate id');
  assert.equal(new Set(ENTITIES.map((e) => e.name)).size, ids.length, 'duplicate name');
  assert.deepEqual(ids.filter((i) => !SYMBOLS[i]), [], 'no symbol drawn for');
  assert.deepEqual(Object.keys(SYMBOLS).filter((i) => !ids.includes(i)), [], 'a symbol with no site or game');
});

for (const e of ENTITIES) {
  test(`${e.name}: one symbol, on the grid, in the family's weight`, () => {
    const shapes = symbols[e.id];
    const b = bounds(shapes);
    assert.ok(shapes.length >= 1 && shapes.length <= 8, `${shapes.length} pieces: keep it to 8 or fewer`);
    assert.ok(shapes.filter((s) => s.kind === 'solid').length <= 1, 'at most one solid shape');
    for (const s of shapes.filter((s) => s.kind === 'dot')) assert.ok(s.r >= 3.5 && s.r <= 7, `a dot of radius ${s.r}: 3.5 to 7`);
    const eps = 0.06;
    assert.ok(b.x0 >= GRID.margin - eps && b.y0 >= GRID.margin - eps && b.x1 <= GRID.tile - GRID.margin + eps && b.y1 <= GRID.tile - GRID.margin + eps,
      `outside the ${GRID.margin} unit margin: ${[b.x0, b.y0, b.x1, b.y1].map((v) => v.toFixed(1)).join(', ')}`);
    assert.ok(Math.max(b.w, b.h) >= 36 - eps, `too small: ${Math.max(b.w, b.h).toFixed(1)} of ${SAFE}; the longer side is 36 to ${SAFE}`);
    assert.ok(Math.abs(b.cx - 32) < 0.01 && Math.abs(b.cy - 32) < 0.01, 'not centred');
    const m = mask(shapes, 64); const ink = m.reduce((a, v) => a + v, 0) / m.length;
    assert.ok(ink >= 0.1 && ink <= 0.3, `${(ink * 100).toFixed(0)}% of the tile is ink: keep 10 to 30% so every logo has the same weight`);
  });

  test(`${e.name}: ink on the tile reads, and the tile stands off both page grounds`, () => {
    const c = colours(e, 'light');
    assert.ok(ratio(c.mark, c.tile) >= 4.5, `symbol on tile ${ratio(c.mark, c.tile).toFixed(2)}:1`);
    assert.ok(ratio(c.tile, '#1B1A17') >= 3, `tile on the dark ground ${ratio(c.tile, '#1B1A17').toFixed(2)}:1`);
    assert.ok(ratio(c.tile, '#F4EFE6') >= 1.5, `tile on the paper ${ratio(c.tile, '#F4EFE6').toFixed(2)}:1`);
    assert.equal(c.mark, INK);
    assert.deepEqual(colours(e, 'dark'), c, 'the logo does not change in dark');
  });
}

test('no two symbols can be mistaken for each other at 16 and 32 px', () => {
  const ids = Object.keys(symbols); const bad = [];
  for (const n of [16, 32]) {
    const m = Object.fromEntries(ids.map((i) => [i, mask(symbols[i], n)]));
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const o = overlap(m[ids[i]], m[ids[j]]);
      if (o > 0.7) bad.push(`${ids[i]} and ${ids[j]} share ${(o * 100).toFixed(0)}% at ${n}px`);
    }
  }
  assert.deepEqual(bad, []);
});

test('the svg is plain: one tile, one group, no text, no images, no gradients, no filters', () => {
  for (const e of ENTITIES) {
    for (const svg of [tileSvg(e), faviconSvg(e)]) {
      assert.ok(svg.startsWith('<svg') && svg.includes('viewBox="0 0 64 64"'));
      assert.ok(!/<(text|image|linearGradient|radialGradient|filter|use|foreignObject)\b/.test(svg), `${e.name}: ${svg.match(/<(text|image|\w*Gradient|filter|use|foreignObject)/)?.[0]}`);
      assert.ok(svg.includes(`rx="${GRID.radius}"`) && svg.includes(`stroke-width="${GRID.stroke}"`));
    }
  }
});

test('a family favicon passes the existing logo tile rules (3:1 glyph on tile, dark copy the same)', () => {
  for (const e of ENTITIES) {
    const svg = faviconSvg(e);
    for (const mode of ['light', 'dark']) {
      const shapes = resolve(svg, mode); const tile = hex(shapes[0].fill);
      assert.ok(tile, `${e.name}: the first shape is the tile`);
      for (const s of shapes.slice(1)) for (const c of [hex(s.fill), hex(s.stroke)].filter((c) => c && c !== tile)) assert.ok(ratio(c, tile) >= 3, `${e.name} ${mode}: ${c} on ${tile}`);
    }
    assert.equal(darkSvg(svg).replace(/<style[^>]*>[\s\S]*?<\/style>/, ''), svg.replace(/<style[^>]*>[\s\S]*?<\/style>/, ''), `${e.name}: the shapes never change in dark`);
  }
});

// A new app without a logo fails here, with the three steps in the message. `app` in entities.mjs names the folder.
test('every app folder has a logo in the family', () => {
  const known = new Set(ENTITIES.map((e) => e.app));
  const missing = [];
  for (const kind of ['games', 'sites']) for (const n of fs.readdirSync(path.join(ROOT, kind))) {
    const dir = path.join(ROOT, kind, n);
    if (!fs.existsSync(path.join(dir, 'public', 'index.html')) && !fs.existsSync(path.join(dir, 'public', 'favicon.svg'))) continue; // a README-only placeholder
    if (!known.has(`${kind}/${n}`)) missing.push(`${kind}/${n}`);
  }
  assert.deepEqual(missing, [], 'No logo for these apps. Draw one symbol in packages/foundation/logos/symbols.mjs, add the app to entities.mjs, run `npm run logo-family -- --write <id>` (docs/logo-family.md).');
});

test('npm run logo-family writes each app its own favicon.svg path, and checks it', async () => {
  const { plan, owners } = await import('./logo-family.mjs');
  const os = await import('node:os');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'logo-family-'));
  fs.mkdirSync(path.join(root, 'games/hearts/public'), { recursive: true });
  fs.mkdirSync(path.join(root, 'sites/power/public'), { recursive: true });
  const todo = plan([], root);
  assert.deepEqual(todo.map((p) => path.relative(root, p.file)).sort(), ['games/hearts/public/icons/favicon.svg', 'sites/power/public/favicon.svg']);
  for (const p of todo) { fs.mkdirSync(path.dirname(p.file), { recursive: true }); fs.writeFileSync(p.file, p.svg); }
  assert.ok(plan(['hearts'], root).every((p) => fs.readFileSync(p.file, 'utf8') === p.svg));
  assert.throws(() => plan(['nope'], root), /no logo for nope/);
  assert.ok(!owners.some((e) => e.sub), 'a tool inside an app has no favicon of its own');
  fs.rmSync(root, { recursive: true });
});
