import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PARTS, POINTS, REACH, TALL, WIDE, closeUp, copper, layoutFor, nearest, sources, thickness } from '../public/js/filings-scene.js';
import { eggAt, start } from '../public/js/filings.js';

test('the wide and tall pictures hold five parts in the order of the sections, each with room for its name', () => {
  for (const [name, layout] of [['wide', WIDE], ['tall', TALL]]) {
    assert.deepEqual(POINTS[name].map((p) => p.name), PARTS);
    for (const p of POINTS[name]) for (const v of [p.x, p.y, p.label.x, p.label.y]) assert.ok(v > 0 && v < 100, `${name} ${p.name}`);
    const [w, h] = layout.size;
    for (const p of PARTS) assert.ok(Math.abs(layout[p][0]) + REACH[p] <= w / 2 + 0.2 && Math.abs(layout[p][1]) + REACH[p] <= h / 2, `${name} ${p} fits`);
  }
  assert.equal(layoutFor(1280, 490), WIDE);
  assert.equal(layoutFor(390, 741), TALL);
});

test('on a phone every part is at least 96px across', () => {
  for (const p of PARTS) assert.ok(REACH[p] * 2 * (390 / TALL.size[0]) >= 96, p);
});

test('no filing lies where a name goes', () => {
  for (const layout of [WIDE, TALL]) for (const [x, y] of layout.labels) assert.equal(thickness(layout, x, y, nearest(copper(layout), x, y)), 0);
});

test('the copper runs on without a break from the magnet to the wall socket', () => {
  for (const layout of [WIDE, TALL, closeUp('dial')]) {
    const runs = copper(layout);
    assert.equal(runs.length, 5);
    const along = runs.flat().map((p) => p.along);
    along.reduce((a, b) => { assert.ok(b >= a); return b; }, 0);
  }
});

test('with the power off there is no current anywhere, and each coil pair carries the same current both ways', () => {
  assert.ok(sources(WIDE, { angle: 1, power: 0 }).wires.every((w) => Math.abs(w[2]) < 1e-9));
  const { wires } = sources(WIDE, { angle: 1 });
  for (const k of [0, 1, 2]) assert.ok(Math.abs(wires[k][2] + wires[k + 3][2]) < 1e-9);
});

test('the switch is shut before the power comes up, and the needle settles on sixty', () => {
  assert.ok(start(0).open > 0.6 && start(0).power === 0);
  for (let t = 0; t < 5; t += 0.05) if (start(t).power > 0) assert.equal(start(t).open, 0);
  assert.ok(Math.abs(start(9).needle) < 0.001 && start(9).power === 1);
});

test('the surprise comes and goes', () => {
  assert.equal(eggAt(0), 0);
  assert.equal(eggAt(3), 1);
  assert.equal(eggAt(7), 0);
});
