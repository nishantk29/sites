// The hub tile is the source of truth for a game's logo and accent (owner, 2026-12-21: "The logos and colors on the games night page
// should be synced with the games"). For every game with a hub row in app.json (hub.mark, hub.color, hub.ink) this fails when the game
// drifts: favicon.svg and favicon-dark.svg (and the app-icon SVG copies), the PNG icons' pixels, and --f-accent / --f-on-accent in
// styles.css. `npm run sync-logos` writes all but the PNGs (scripts/make-app-icons.mjs draws those from favicon.svg). No browser.
// scripts/logo-sync-known.json lists what a game cannot mirror yet, with the reason; it only shrinks.
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { contrast } from '../packages/nk-design-system/scripts/palettes.mjs';
import { ROOT, DARK_GROUND, hex, resolve, hubGames, brand, accentOf, markFor, faviconSvg, iconSvgs, accentFiles, syncKnown, darkSvg, darkFile } from './logos.mjs';

const rd = (f) => fs.readFileSync(f, 'utf8');
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
function oklch(L, C, H) {
  const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    .map((v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))));
}
const mix = (a, b, p) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * p + parseInt(b.slice(i, i + 2), 16) * (1 - p)).toString(16).padStart(2, '0')).join('');

// The first pixel row of a PNG at x (RGBA/RGB, 8 bit): enough to read a tile colour without a browser.
export function pixel(file, x, y) {
  const b = fs.readFileSync(file);
  let o = 8, w, h, type; const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), kind = b.toString('latin1', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + len);
    if (kind === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; assert.equal(d[8], 8, `${file}: 8-bit only`); assert.equal(d[12], 0, `${file}: not interlaced`); }
    if (kind === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const bpp = type === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp;
  let prev = Buffer.alloc(stride);
  for (let r = 0; r <= y; r++) {
    const f = raw[r * (stride + 1)], line = Buffer.from(raw.subarray(r * (stride + 1) + 1, (r + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      const pr = (() => { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? up : c; })();
      line[i] = (line[i] + (f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : f === 4 ? pr : 0)) & 255;
    }
    prev = line;
  }
  const px = [...prev.subarray(x * bpp, x * bpp + 3)];
  return { hex: '#' + px.map((v) => v.toString(16).padStart(2, '0')).join(''), alpha: bpp === 4 ? prev[x * bpp + 3] : 255 };
}

for (const g of hubGames()) {
  const h = g.hub, pub = path.join(g.dir, 'public');
  test(`${g.name}: the logo is the hub tile`, () => {
    const fav = rd(path.join(pub, 'icons/favicon.svg'));
    assert.equal(fav, faviconSvg(h), `${g.name}: favicon.svg differs from the hub tile (npm run sync-logos)`);
    assert.ok(fav.includes(markFor(h)), `${g.name}: favicon.svg does not carry hub.mark`);
    const [, x, y, k] = /translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)/.exec(fav);
    assert.ok(Math.abs(+x + 24 * k - 32) < 0.01 && Math.abs(+y + 24 * k - 32) < 0.01, `${g.name}: the mark's 48 grid is centred on the 64 tile`);
    const b = brand(h);
    for (const mode of ['light', 'dark']) {
      const s = resolve(fav, mode);
      assert.equal(hex(s[0].fill), b[mode].tile, `${g.name} (${mode}): tile`);
      assert.ok(s.slice(1).some((x) => hex(x.fill) === b[mode].glyph), `${g.name} (${mode}): mark colour is ${b[mode].glyph}`);
      assert.ok(contrast(b[mode].glyph, b[mode].tile) >= 3, `${g.name} (${mode}): the mark keeps 3:1 on the tile`);
    }
    assert.ok(contrast(b.dark.tile, DARK_GROUND) >= 1.4, `${g.name}: the dark tile stands off the dark ground`);
    const dark = path.join(pub, 'icons/favicon-dark.svg');
    assert.equal(rd(dark), darkSvg(fav), `${g.name}: favicon-dark.svg is current`);
    assert.equal(darkFile(path.join(pub, 'icons/favicon.svg')), dark);
    for (const [rel, want] of Object.entries(iconSvgs(h))) if (fs.existsSync(path.join(g.dir, rel))) assert.equal(rd(path.join(g.dir, rel)), want, `${g.name}: ${rel} differs from the hub tile`);
  });

  test(`${g.name}: the PNG icons are drawn in the hub colour`, () => {
    for (const [file, x, y] of [['apple-touch-icon.png', 2, 2], ['icon-maskable-512.png', 2, 2], ['icon-512.png', 256, 3], ['icon-192.png', 96, 2], ['favicon-32.png', 16, 1]]) {
      const f = path.join(pub, 'icons', file);
      if (!fs.existsSync(f)) continue;
      const p = pixel(f, x, y);
      assert.equal(p.hex, brand(h).light.tile, `${g.name}/${file} at ${x},${y} is ${p.hex}, the hub tile is ${brand(h).light.tile} (node scripts/make-app-icons.mjs ${path.basename(g.dir)})`);
    }
  });

  const files = accentFiles(g);
  if (files.length) test(`${g.name}: --f-accent and --f-on-accent are the hub tile's`, (t) => {
    if (syncKnown[g.name]?.accent) return t.skip(syncKnown[g.name].accent);
    const want = accentOf(h);
    for (const f of files) {
      const css = rd(f), acc = hex(/--f-accent:\s*(#[0-9a-fA-F]{3,6})/.exec(css)[1]), on = hex(/--f-on-accent:\s*(#[0-9a-fA-F]{3,6})/.exec(css)[1]);
      assert.equal(acc, want.accent, `${path.relative(ROOT, f)}: --f-accent is ${acc}, the hub tile gives ${want.accent}`);
      assert.equal(on, want.on, `${path.relative(ROOT, f)}: --f-on-accent is ${on}, the hub tile gives ${want.on}`);
      assert.ok(contrast(acc, on) >= 4.5, `${path.relative(ROOT, f)}: ${on} on ${acc} is ${contrast(acc, on).toFixed(2)}:1, under 4.5:1`);
    }
  });

  // No game escapes the check because of how it writes its colours: Brass Wallet uses oklch(), so its accent is read as a colour here.
  if (!files.length) test(`${g.name}: every --f-accent is the hub tile's, whatever notation it uses`, () => {
    const all = [...rd(path.join(pub, 'styles.css')).matchAll(/--f-accent:\s*oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)\)/g)];
    assert.ok(all.length, `${g.name}: styles.css sets no --f-accent this test can read`);
    const want = rgb(accentOf(h).accent);
    for (const m of all) oklch(m[1] / 100, +m[2], +m[3]).forEach((v, i) => assert.ok(Math.abs(v - want[i]) <= 3, `${g.name}: ${m[0]} is rgb ${oklch(m[1] / 100, +m[2], +m[3])}, the hub tile gives ${want}`));
  });

  // A game that draws its accent as text, icons or lines uses the kit's --f-accent-text (packages/game-kit/family.css: the accent
  // mixed 55% with the ink). It must keep 4.5:1 on the page ground, in every ground the game sets.
  const css = files.map(rd).join('\n') + (fs.existsSync(path.join(pub, 'redesign.css')) ? rd(path.join(pub, 'redesign.css')) : '');
  if (/var\(--f-accent-text/.test(css)) test(`${g.name}: the accent as text keeps 4.5:1 on its ground, light and dark`, () => {
    const styles = rd(path.join(pub, 'styles.css'));
    const vars = (re) => { const m = re.exec(styles); return m ? Object.fromEntries([...m[1].matchAll(/(--f-[\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((x) => [x[1], hex(x[2])])) : {}; };
    const base = { '--f-bg': '#0b0b0d', '--f-ink': '#f1e6d2', ...vars(/:root\s*\{([^}]*)\}/) };
    const light = { ...base, '--f-bg': '#f4efe6', '--f-ink': '#1b1a17', ...vars(/:root\[data-theme="light"\]\s*\{([^}]*)\}/) };
    for (const [mode, v] of [['base', base], ['light', light]]) {
      const text = mix(accentOf(h).accent, v['--f-ink'], 0.55);
      assert.ok(contrast(text, v['--f-bg']) >= 4.5, `${g.name} (${mode}): accent text ${text} on ${v['--f-bg']} is ${contrast(text, v['--f-bg']).toFixed(2)}:1`);
    }
  });
}
