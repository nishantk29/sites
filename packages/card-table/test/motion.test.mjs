import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { invert, still, frames, dealDelays, tallyAt, transformOf, DUR, EASE } from '../motion.js';

const r = (left, top, width, height) => ({ left, top, width, height });

test('invert puts the new box back where the old one was, centre to centre', () => {
  const inv = invert(r(0, 0, 72, 100), r(100, 50, 72, 100));
  assert.deepEqual(inv, { dx: -100, dy: -50, sx: 1, sy: 1 });
  assert.ok(still(invert(r(10, 10, 72, 100), r(10.4, 10.2, 72, 100))), 'a sub-pixel change does not animate');
});

test('a flight from a zone keeps the card shape and never grows', () => {
  const strip = r(0, 0, 300, 40); // a wide, short seat strip
  const card = r(0, 200, 72, 100);
  const inv = invert(strip, card, { uniform: true });
  assert.equal(inv.sx, inv.sy);
  assert.ok(inv.sx >= 0.4 && inv.sx <= 1);
});

test('frames animate transform and opacity only, ending at rest', () => {
  for (const opts of [{}, { flip: true }, { fade: true }, { out: true }]) {
    const f = frames({ dx: 10, dy: 20, sx: 1, sy: 1 }, opts);
    for (const k of f) for (const prop of Object.keys(k)) assert.ok(['transform', 'opacity', 'offset'].includes(prop), prop);
    if (!opts.out) assert.equal(f.at(-1).transform, 'none');
    else assert.equal(f.at(-1).opacity, 0);
  }
  assert.match(transformOf({ dx: 1.26, dy: -3, sx: 0.5, sy: 0.5 }), /^translate\(1\.3px, -3px\) scale\(0\.5, 0\.5\)$/);
});

test('one flight is 150 to 250 ms with the kit ease, and a deal stays brisk', () => {
  assert.ok(DUR >= 150 && DUR <= 250, `DUR ${DUR}`);
  const kit = readFileSync(new URL('../../game-kit/family.css', import.meta.url), 'utf8');
  assert.ok(kit.includes(`--f-ease:${EASE}`), 'motion uses the kit ease');
  const d = dealDelays(13);
  assert.equal(d[0], 0);
  assert.ok(d.every((x, i) => i === 0 || x > d[i - 1]), 'staggered in order');
  assert.ok(d.at(-1) + DUR <= 900, `a 13-card deal ends by 900 ms (${d.at(-1) + DUR})`);
  assert.deepEqual(dealDelays(1), [0]);
});

test('a tally counts from the old score to the new one', () => {
  assert.equal(tallyAt(10, 30, 0), 10);
  assert.equal(tallyAt(10, 30, 1), 30);
  assert.equal(tallyAt(10, 30, 2), 30);
  const mid = tallyAt(10, 30, 0.5);
  assert.ok(mid > 20 && mid < 30, 'eased out: past half-way at half time');
  assert.equal(tallyAt(30, 10, 1), 10);
});
