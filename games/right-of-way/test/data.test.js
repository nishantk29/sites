import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { points, makeRoad } from '../public/js/core/road.js';
import { triangles } from '../public/js/draw/shapes.js';

const file = new URL('../public/data/dubai.json', import.meta.url);
const data = JSON.parse(readFileSync(file, 'utf8'));
const road = makeRoad(points(data.route));

test('the map carries its credit and stays small enough for a phone', () => {
  assert.match(data.credit, /OpenStreetMap contributors/);
  assert.match(data.credit, /Overture Maps Foundation/);
  assert.ok(statSync(file).size < 400_000);
});

test('no building stands on the road you drive', () => {
  for (const [, base, flat] of data.buildings) {
    if (base > 6) continue;
    for (const [x, z] of points(flat)) {
      let near = Infinity;
      for (let s = 0; s <= road.length; s += 8) { const p = road.place(s); near = Math.min(near, Math.hypot(x - p.x, z - p.z)); }
      assert.ok(near > 10, `a corner ${near.toFixed(1)} m from the middle of the road`);
    }
  }
});

// Held back until the owner decides: see DESIGN.md.
test('the map leaves out the Burj Khalifa', () => {
  const tallest = Math.max(...data.buildings.map((b) => b[0]));
  assert.ok(tallest < 500, `${tallest} m`);
});

test('a notched outline is cut into triangles that cover it exactly', () => {
  const ring = [[0, 0], [4, 0], [4, 4], [2, 1], [0, 4]];
  const size = ([a, b, c]) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
  assert.equal(triangles(ring).reduce((sum, t) => sum + size(t), 0), 10);
});
