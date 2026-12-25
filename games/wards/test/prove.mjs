// For each lock: the warden and all three labelled keys can be reached, and a test player beats it with the five pins everybody has.
import assert from 'node:assert/strict';
import test from 'node:test';
import { read } from '../public/js/core/logic.js';
import { LOCKS } from '../public/js/locks/index.js';
import { way, inside } from './show.mjs';
import { play } from './bot.mjs';

export function prove(numbers) {
  for (const n of numbers) {
    const p = read(LOCKS[n - 1]);
    test(`${p.lock.name}: the warden can be reached`, () => { assert.ok(way(p, inside(p))?.length > 3); });
    for (const k of [0, 1, 2]) test(`${p.lock.name}: labelled key ${k + 1} can be found`, () => { assert.ok(way(p, (q, L) => L.done[p.labels[k]], true)); });
    test(`${p.lock.name}: a test player opens it`, () => { const r = play(n); assert.ok(r.won, JSON.stringify(r)); });
    test(`${p.lock.name}: and opens it with arrow keys`, () => { const r = play(n, { keys: true }); assert.ok(r.won, JSON.stringify(r)); });
  }
}
