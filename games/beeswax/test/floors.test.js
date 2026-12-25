import test from 'node:test';
import assert from 'node:assert/strict';
import { PLANS, find } from '../public/js/floors/index.js';
import { plan } from '../public/js/core/floor.js';
import { LOOKS } from '../public/js/draw/looks.js';
import { limit, KEYS } from '../public/js/core/step.js';
import { faults } from './maps.mjs';
import { playOut } from './bot.mjs';

test('fifteen floors, each named, joined up and free of dead ends', () => {
  assert.equal(PLANS.length, 15); assert.equal(new Set(PLANS.map((f) => f.id)).size, 15); assert.equal(new Set(PLANS.map((f) => f.item)).size, 15);
  for (const f of PLANS) {
    assert.deepEqual(faults(f), [], f.name); assert.equal(PLANS[find(f.id)], f);
    assert.ok(LOOKS[f.look], f.name); assert.ok(f.line && f.tip && f.par < f.time, f.name);
  }
  assert.ok(PLANS.at(-1).last); assert.equal(typeof plan, 'function');
});

// The computer player looks ahead but cannot know what chance will bring (test/bot.mjs).
for (const f of PLANS) test(`${f.name} can be finished alone before six`, () => {
  const s = playOut(f, { seed: 3 });
  assert.equal(s.state, 'won'); assert.ok(s.t < limit(f)); assert.equal(s.left, 0); assert.ok(s.used <= KEYS);
});
for (const id of ['cloakroom', 'bones', 'whale']) test(`${id} can be finished by two`, () => assert.equal(playOut(PLANS[find(id)], { cleaners: 2, seed: 3 }).state, 'won'));
test('four cleaners go over every tile twice', () => { const f = PLANS[0], s = playOut(f, { cleaners: 4, seed: 2 }); assert.equal(s.state, 'won'); assert.ok(f.polish.every((i) => s.shine[i] === 2)); });
