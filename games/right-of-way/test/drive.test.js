import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { points, makeRoad } from '../public/js/core/road.js';
import { STEP, EDGE, TOP, CAR, begin, step, clock } from '../public/js/core/rules.js';
import { drive } from './bot.js';

const data = JSON.parse(readFileSync(new URL('../public/data/dubai.json', import.meta.url), 'utf8'));
const road = makeRoad(points(data.route));
const run = (state, input, seconds) => { for (let i = 0; i < seconds / STEP; i++) step(road, state, typeof input === 'function' ? input(road, state) : input); return state; };

test('the route is about three and a half kilometres and the carriageway opposite is kept apart', () => {
  assert.ok(road.length > 3300 && road.length < 3900, `${road.length}`);
  const back = makeRoad(points(data.back));
  for (let s = 0; s < back.length; s += 100) {
    const p = back.place(s);
    let near = Infinity;
    for (let q = 0; q <= road.length; q += 5) { const r = road.place(q); near = Math.min(near, Math.hypot(p.x - r.x, p.z - r.z)); }
    if (s > 100 && s < back.length - 100) assert.ok(near > 20, `${near} m at ${s}`);
  }
});

test('the same start and input give the same drive', () => {
  const a = run(begin(road), drive, 20), b = run(begin(road), drive, 20);
  assert.deepEqual(a, b);
});

test('a careful driver finishes the route through traffic', () => {
  const state = run(begin(road), drive, 240);
  assert.ok(state.done, `stopped at ${Math.round(state.s)} m`);
  assert.ok(state.t > road.length / TOP && state.t < 200, `${state.t}`);
  assert.ok(state.bumps <= 3, `${state.bumps} bumps`);
});

test('holding one direction rubs the barrier and counts one bump, never leaving the road', () => {
  const state = begin(road);
  state.traffic = [];
  run(state, { steer: 1, gas: true }, 6);
  assert.ok(Math.abs(state.d) <= EDGE);
  assert.equal(state.bumps, 1);
});

test('running into a slower car does not pass through it', () => {
  const state = begin(road);
  state.traffic = [{ s: state.s + 40, d: state.d, lane: 2, v: 0, want: 0, paint: 0 }];
  for (let i = 0; i < 8 / STEP; i++) {
    step(road, state, { steer: 0, gas: true });
    const car = state.traffic[0];
    assert.ok(Math.abs(car.s - state.s) >= CAR.long - 1e-6 || Math.abs(car.d - state.d) >= CAR.wide - 1e-6);
  }
  assert.ok(state.bumps >= 1);
});

test('braking stops the car and letting go slows it', () => {
  const state = begin(road);
  state.traffic = [];
  run(state, { gas: true }, 5);
  const fast = state.v;
  run(state, {}, 2);
  assert.ok(state.v < fast);
  run(state, { brake: true }, 4);
  assert.equal(state.v, 0);
});

test('a saved drive picks up where it was, with the traffic around it', () => {
  const state = begin(road, { from: 2000 });
  assert.equal(state.s, 2000);
  assert.ok(state.traffic.every((c) => c.s > 2000 && c.s < 2600));
});

test('the clock reads minutes and seconds', () => {
  assert.equal(clock(0), '0:00');
  assert.equal(clock(125.9), '2:05');
});
