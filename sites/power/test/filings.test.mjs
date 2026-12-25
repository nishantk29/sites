import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PARTS, POINTS, REACH, TALL, WIDE, closeUp, copper, layoutFor, nearest, pagePlate, sources, thickness } from '../public/js/filings-scene.js';
import { eggAt, scatterPage, start } from '../public/js/filings.js';
import { layFrom } from '../public/js/line.js';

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

// The front page: parts down a phone screen, words under each, the cable in the gutter on the left.
const phone = () => {
  const spots = {}, words = [];
  [...PARTS, 'socket'].forEach((name, i) => { spots[name] = [195, 200 + i * 600]; words.push([60, 360 + i * 600, 370, 600 + i * 600]); });
  return layFrom({ width: 390, height: 3700, unit: 105, spots, words, gutter: 34 });
};

test('down the front page the cable runs past every block of words and never through one', () => {
  const layout = phone(), runs = copper(layout);
  assert.equal(runs.length, 5);
  for (const q of runs.flat()) for (const [x, y, w, h] of layout.clear) assert.ok(Math.abs(q.x - x) > w || Math.abs(q.y - y) > h, `${q.x} ${q.y}`);
  for (const run of runs) run.reduce((a, b) => { assert.ok(Math.hypot(b.x - a.x, b.y - a.y) < 0.4 && b.y <= a.y + 1e-9, 'no gap, always downward'); return b; });
});

test('down the front page no filing lies on the words, and the bands cover every filing once', () => {
  const layout = phone(), { data, bands } = scatterPage(layout, 60);
  assert.equal(bands[bands.length - 1], data.length / 60);
  bands.reduce((a, b) => { assert.ok(b >= a); return b; });
  for (let i = 0; i < data.length; i += 60) for (const [x, y, w, h] of layout.clear) assert.ok(Math.abs(data[i] - x) > w || Math.abs(data[i + 1] - y) > h);
});

test('the page plate turns pixels into plate units with the middle at 0', () => {
  const l = phone();
  assert.ok(Math.abs(l.magnet[0]) < 1e-9 && l.magnet[1] > 0 && l.socket[1] < 0);
  assert.deepEqual(l.size, pagePlate({ size: [390 / 105, 3700 / 105], spots: {}, clear: [] }).size);
});
