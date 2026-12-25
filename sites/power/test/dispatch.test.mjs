// Which plants run: cheapest fuel first, supply meets demand, and the last plant in sets the price.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dispatch, split, FUEL, HEAT } from '../public/js/dispatch.js';

const every = [];
for (const day of ['hot', 'mild']) for (const windy of [true, false]) for (const gas of [2, 3.85, 10]) for (let hour = 0; hour < 24; hour++) every.push({ hour, gas, day, windy });

test('demand is met every hour, cheapest first', () => {
  for (const s of every) {
    const r = dispatch(s);
    const made = r.stack.reduce((n, p) => n + p.runs, 0);
    assert.ok(Math.abs(made - r.demand) < 1e-6, JSON.stringify(s));
    r.stack.forEach((p, i) => {
      if (i) assert.ok(p.cost >= r.stack[i - 1].cost);
      if (p.runs > 0) for (const q of r.stack.slice(0, i)) assert.ok(q.runs >= q.can - 1e-9, 'a dearer plant runs only when the cheaper ones are full');
    });
    assert.equal(r.price, r.last.cost);
  }
});

test('gas passes coal when it is cheap enough', () => {
  const order = (gas) => dispatch({ hour: 19, gas, day: 'hot', windy: false }).stack.map((p) => p.id);
  const swap = (FUEL.coal * HEAT.coal) / HEAT.cc;
  assert.ok(swap > 3.1 && swap < 3.3, 'the page says about $3.20');
  assert.ok(order(3).indexOf('cc') < order(3).indexOf('coal'));
  assert.ok(order(4).indexOf('cc') > order(4).indexOf('coal'));
});

test('the page’s own examples hold', () => {
  const calm = dispatch({ hour: 19, gas: 3.85, day: 'hot', windy: false });
  assert.equal(calm.last.id, 'oil');
  const free = dispatch({ hour: 13, gas: 3.85, day: 'mild', windy: true });
  assert.equal(free.price, 0);
  assert.ok(free.spare > 1);
});

test('a full line splits the price, a roomy one does not', () => {
  assert.deepEqual([split(4).full, Math.round(split(4).west), Math.round(split(4).east)], [true, 29, 42]);
  assert.equal(split(6).full, false);
  assert.equal(split(6).east, split(6).west);
  assert.equal(split(0).flow, 0);
});
