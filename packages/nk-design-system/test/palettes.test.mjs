// Colour sets in css/palettes.css: readable in both modes, each app its own colour, and the file not stale.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build, css, contrast, PAPER, SITE_PAPER, INK, DARK, DARK_INK, PALETTES } from '../scripts/palettes.mjs';

const sets = build();
const file = readFileSync(new URL('../css/palettes.css', import.meta.url), 'utf8');

test('css/palettes.css is what scripts/palettes.mjs builds', () => {
  assert.equal(file, css(sets), 'run node packages/nk-design-system/scripts/palettes.mjs');
});

test('every game and site has its own slug', () => {
  assert.equal(new Set(PALETTES.map((p) => p[0])).size, PALETTES.length);
});

test('text contrast: ink on fill and tint, deep on paper and dark, paper on dark tint', () => {
  for (const s of sets) {
    assert.ok(contrast(INK, s.fill) >= 4.5, `${s.slug}: ink on fill ${contrast(INK, s.fill).toFixed(2)}`);
    assert.ok(contrast(INK, s.tint) >= 4.5, `${s.slug}: ink on tint`);
    const paper = s.kind === 'game' ? PAPER : SITE_PAPER;
    assert.ok(contrast(s.deep, paper) >= 4.5, `${s.slug}: deep on paper`);
    assert.ok(contrast(paper, s.deep) >= 4.5, `${s.slug}: paper text on deep`);
    assert.ok(contrast(s.deepDark, DARK) >= 4.5, `${s.slug}: deep on the dark ground`);
    assert.ok(contrast(DARK_INK, s.tintDark) >= 4.5, `${s.slug}: paper text on dark tint`);
  }
});

// Distance in sRGB, weighted the usual "redmean" way: a cheap stand-in for how different two colours look.
function distance(a, b) {
  const [r1, g1, b1] = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const [r2, g2, b2] = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const r = (r1 + r2) / 2;
  return Math.sqrt((2 + r / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - r) / 256) * (b1 - b2) ** 2);
}

test('no two apps share a colour: every fill is clearly apart from every other', () => {
  for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) {
    const d = distance(sets[i].fill, sets[j].fill);
    assert.ok(d >= 65, `${sets[i].slug} and ${sets[j].slug} are too alike (${d.toFixed(0)})`);
  }
});

test('data-palette picks each set', () => {
  for (const s of sets) assert.match(file, new RegExp(`\\[data-palette="${s.slug}"\\] \\{ --pal: var\\(--pal-${s.slug}\\);`));
});
