// The ink drawings: stills match the pen, every device type has one, and movement starts and ends on the still.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stills } from '../tools/ink/build.mjs';
import { DRAWINGS } from '../public/ink/drawings.js';
import { cameraFrame, CAMERA_SECONDS } from '../public/ink/camera-parts.js';
import { GROUPS } from '../src/groups.js';
import { page, home } from '../src/render.js';

const all = { ...DRAWINGS, hero: { draw: cameraFrame, seconds: CAMERA_SECONDS } };

test('the stills in public/art are what the pen draws now (npm run build-ink)', async () => {
  for (const [name, svg] of Object.entries(stills())) assert.ok(await readFile(new URL(`../public/art/${name}.svg`, import.meta.url), 'utf8') === svg, `${name}.svg is stale`);
});

test('every device type has a drawing', () => {
  // Types only the library has (Furniture, Everything else) borrow another type's drawing until they get their own.
  assert.deepEqual(Object.keys(DRAWINGS).sort(), [...new Set(GROUPS.map((g) => g.drawing))].sort());
});

test('a movement starts and ends on the still, draws real ink all the way, and is over within six seconds', () => {
  for (const [name, { draw, seconds }] of Object.entries(all)) {
    assert.equal(draw(0, 0).path, draw(1, 0).path, `${name}: a jump at the start or end`);
    assert.ok(seconds <= 6, name);
    for (let i = 1; i < 10; i++) assert.match(draw(i / 10, i).path, /^M[\d\s.qzM-]+$/, `${name} at ${i / 10}`);
  }
});

test('drawings are hidden from screen readers and load the player only where there is one', () => {
  const html = page(home({ entries: [], brands: [] }));
  assert.match(html, /<svg class="hero__art" data-ink="hero"[^>]*aria-hidden="true"/);
  assert.match(html, /<script type="module" src="\/ink\/play\.js"><\/script>/);
  assert.doesNotMatch(page({ title: 'x', description: 'x', body: '<p>x</p>' }), /ink\/play/);
});
