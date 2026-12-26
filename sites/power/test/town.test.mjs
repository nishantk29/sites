import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import POINTS from '../public/js/town-points.js';
import { END, LAST, STEPS, alongAt, at, wire } from '../public/js/town.js';

const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

test('the light runs along one unbroken wire from the plant to the meter, past the towers and the control room', () => {
  for (const [name, L] of Object.entries(POINTS)) {
    const pts = wire(L), { plant, pylon, storage, meter } = L.stops;
    assert.equal(pts[0].along, 0); assert.equal(pts.at(-1).along, 1);
    pts.reduce((a, b) => { assert.ok(b.along >= a.along && b.along - a.along < 0.12, name); return b; });
    const order = [plant, pylon, storage, meter].map((p) => alongAt(pts, p));
    order.reduce((a, b) => { assert.ok(b > a, `${name} ${order}`); return b; });
    for (const { x, y } of pts) assert.ok(x > 0 && x < 100 && y > 0 && y < 100, name);
  }
});

test('one thing happens at a time: the light only runs while power is moving or coming home', () => {
  const still = (a, b) => { for (let t = a; t < b; t += 0.1) for (const k of ['toKeep', 'toHome']) assert.equal(at(t)[k], at(a)[k], `${k} at ${t}`); };
  still(0, 3.5); still(8.1, 11.7); still(14, END);
  assert.equal(at(11.7).toHome, 0);
  assert.equal(at(13.6).lit.pay, 0, 'the house is dark until the light gets there');
});

test('each part has its turn, long enough to read the line that goes with it, and the end lights everything', () => {
  [...STEPS, { from: END }].reduce((a, b) => { assert.ok(b.from - a.from >= 1.5 + a.say.split(' ').length / 5, a.say); return b; });
  for (const s of STEPS) { assert.equal(at(s.from + 0.1).part, s.part); assert.ok(html.includes(`data-part="${s.part}"`) && html.includes(`id="${s.part}"`), s.part); }
  assert.deepEqual(at(END), { part: null, say: LAST, toKeep: 1, toHome: 1, lit: { make: 1, keep: 1, pay: 1, run: 1 } });
});

test('without the script the picture, the names and every link are there, and no dead buttons', () => {
  assert.match(html, /class="nk-btn nk-btn--primary town__play" hidden/);
  assert.match(html, /class="town__ground"[^>]* hidden/);
  assert.equal((html.match(/<section class="band" id/g) ?? []).length, 5);
});
