import assert from 'node:assert/strict';
import test from 'node:test';
import { newClock, start, pause, pass, unpass, elapsed, face, running, timeUsed, after, clockText } from '../public/js/timer.js';

const T = 1_800_000_000_000;
const going = (limit = 60000) => start({ ...newClock(limit), turn: 0 }, T);

test('the time is right after the screen sleeps: it is read from the clock, not counted in ticks', () => {
  const c = going();
  assert.equal(face(c, T + 1000), 59000);
  // the phone locks for seven minutes and nothing runs; the saved state alone gives the answer, as after a reload
  const woken = JSON.parse(JSON.stringify(c));
  assert.equal(face(woken, T + 7 * 60000), 60000 - 7 * 60000);
  assert.equal(clockText(face(woken, T + 7 * 60000)), '+6:00');
});

test('pausing holds the time, however long, and starting goes on from there', () => {
  let c = pause(going(), T + 10000);
  assert.equal(elapsed(c, T + 999999), 10000);
  assert.equal(running(c), false);
  c = start(c, T + 100000);
  assert.equal(elapsed(c, T + 105000), 15000);
});

test('passing adds the turn to that player, and undo gives it back, paused', () => {
  let c = pass(going(), 1, T + 8000);
  assert.deepEqual([c.turn, c.used[0], elapsed(c, T + 8000)], [1, 8000, 0]);
  assert.equal(timeUsed(c, 1, T + 11000), 3000);
  c = unpass(c, T + 11000);
  assert.deepEqual([c.turn, c.used[0], running(c), elapsed(c, T + 50000)], [0, 0, false, 11000]);
  assert.equal(unpass(newClock(), T).passes.length, 0);
});

test('a wall clock set backwards never takes time away', () => {
  const c = pause(going(), T + 5000);
  assert.equal(elapsed(start(c, T + 10000), T - 3600000), 5000);
});

test('with no limit the face counts up', () => {
  assert.equal(face(going(0), T + 65000), 65000);
  assert.equal(clockText(65000), '1:05');
});

test('the face reads 0:00 only once the time is gone, and hours show when needed', () => {
  assert.equal(clockText(59001), '1:00');
  assert.equal(clockText(1), '0:01');
  assert.equal(clockText(0), '0:00');
  assert.equal(clockText(-999), '0:00');
  assert.equal(clockText(-1000), '+0:01');
  assert.equal(clockText(3_600_000 + 61000), '1:01:01');
});

test('turns go round the seats', () => {
  const players = [{ id: 0 }, { id: 2 }, { id: 5 }];
  assert.deepEqual([after(players, 0), after(players, 5), after(players, 9)], [2, 0, 0]);
});
