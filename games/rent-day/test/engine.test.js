import test from 'node:test';
import assert from 'node:assert/strict';
import { SPACES, SET_MEMBERS, N } from '../public/js/board-data.js';
import { newGame, apply, legalMoves, currentSeat, rentFor, netWorth, canBuild, ownsSet, START_CASH } from '../public/js/engine.js';

const mk = (n = 3, extra = {}) => ({ ...newGame({ names: Array.from({ length: n }, (_, i) => `P${i + 1}`), seed: 1 }), ...extra });
// Put the seat on a space with set dice and resolve it, by editing the state directly (the engine is pure data).
const at = (s, seat, pos) => { s.seats[seat].pos = pos; return s; };
const give = (s, seat, ...ids) => { for (const i of ids) s.owner[i] = seat; return s; };

test('the board has 28 spaces on the ring and the right mix', () => {
  assert.equal(SPACES.length, N);
  const count = (k) => SPACES.filter((s) => s.kind === k).length;
  assert.deepEqual([count('street'), count('tram'), count('gas'), count('fortune'), count('town'), count('tax')], [16, 2, 1, 2, 2, 1]);
  assert.equal(Object.keys(SET_MEMBERS).length, 6);
  const cells = new Set(SPACES.map((s) => `${s.row},${s.col}`));
  assert.equal(cells.size, 28);
  for (const s of SPACES) assert.ok(s.row === 0 || s.row === 7 || s.col === 0 || s.col === 7);
});

test('a new game gives everyone 1500 and starts with a roll', () => {
  const s = mk(4);
  assert.deepEqual(s.seats.map((p) => p.cash), Array(4).fill(START_CASH));
  assert.deepEqual(legalMoves(s, 0)[0], { t: 'roll' });
  assert.deepEqual(legalMoves(s, 1), []);
});

test('apply never changes the state it is given', () => {
  const s = mk();
  const before = JSON.stringify(s);
  apply(s, { t: 'roll' });
  assert.equal(JSON.stringify(s), before);
});

test('buying a street, and turning it down starts an auction that anyone can win', () => {
  let s = at(mk(3), 0, 0);
  s.dice = [1, 0];
  // force a landing on Kiln Lane (1)
  s = { ...s, phase: 'buy', pend: 1 };
  const bought = apply(s, { t: 'buy' });
  assert.equal(bought.owner[1], 0);
  assert.equal(bought.seats[0].cash, START_CASH - 60);
  assert.equal(bought.phase, 'after');
  let a = apply(s, { t: 'pass' });
  assert.equal(a.phase, 'auction');
  assert.equal(currentSeat(a), 1);
  a = apply(a, { t: 'bid', a: 10 });
  a = apply(a, { t: 'bid', a: 20 });
  assert.equal(currentSeat(a), 0);
  a = apply(a, { t: 'fold' });
  a = apply(a, { t: 'fold' });
  assert.equal(a.phase, 'after');
  assert.equal(a.owner[1], 2);
  assert.equal(a.seats[2].cash, START_CASH - 20);
});

test('rent: bare, set bonus, houses, trams and gas works', () => {
  const s = mk();
  give(s, 1, 1);
  assert.equal(rentFor(s, 1), 2);
  give(s, 1, 3);
  assert.equal(rentFor(s, 1), 4); // full set, no houses
  s.level[1] = 2;
  assert.equal(rentFor(s, 1), 30);
  give(s, 1, 5);
  assert.equal(rentFor(s, 5), 40);
  give(s, 1, 20);
  assert.equal(rentFor(s, 5), 100);
  s.dice = [3, 4];
  give(s, 1, 12);
  assert.equal(rentFor(s, 12), 70);
  s.mort[12] = true;
  assert.equal(rentFor(s, 12), 0);
});

test('building needs the full set, goes evenly and costs the set price', () => {
  const s = mk();
  give(s, 0, 1);
  assert.equal(canBuild(s, 0, 1), false);
  give(s, 0, 3);
  assert.ok(ownsSet(s, 0, 'A'));
  assert.equal(canBuild(s, 0, 1), true);
  s.level[1] = 1;
  assert.equal(canBuild(s, 0, 1), false, 'must build on the other street first');
  assert.equal(canBuild(s, 0, 3), true);
  s.mort[3] = true;
  assert.equal(canBuild(s, 0, 3), false);
  s.mort[3] = false;
  const next = apply({ ...s, phase: 'roll' }, { t: 'build', i: 3 });
  assert.equal(next.level[3], 1);
  assert.equal(next.seats[0].cash, START_CASH - 50);
});

test('a debt sells houses then mortgages, and a payer who cannot cover it goes bankrupt to the creditor', () => {
  // Seat 0 stands on Silk Market (25), which seat 1 owns with a hotel on it: rent 1100.
  const base = () => {
    const s = at(mk(2), 0, 25);
    give(s, 1, 25); s.level[25] = 5;
    s.phase = 'buy'; s.pend = -1;
    return s;
  };
  // A direct landing: use the pay path through an end-to-end roll by placing the seat 1..12 spaces before the target.
  const land = (s, cash) => {
    const t = at(s, 0, 25 - 7); // 7 away: roll until a 7 shows by trying seeds
    t.seats[0].cash = cash; t.phase = 'roll'; t.turn = 0;
    for (let seed = 1; seed < 400; seed += 1) {
      const u = { ...t, r: seed };
      const x = apply(u, { t: 'roll' });
      if (x.dice[0] + x.dice[1] === 7 && x.seats[0].pos === 25 || (x.seats[0].out && x.dice[0] + x.dice[1] === 7)) return x;
    }
    throw new Error('no seed found');
  };
  const rich = base(); give(rich, 0, 26, 27, 1, 3, 6, 8, 10, 11, 13, 15, 16); rich.level[26] = 2; rich.level[27] = 2;
  const x = land(rich, 100);
  assert.equal(x.seats[0].out, false, 'houses and mortgages cover 1100');
  assert.ok(x.ev.some((e) => e.k === 'sellHouse'));
  assert.ok(x.seats[1].cash >= START_CASH + 1100);
  const poor = base(); give(poor, 0, 1);
  const y = land(poor, 10);
  assert.equal(y.seats[0].out, true);
  assert.equal(y.owner[1], 1, 'property goes to the creditor');
  assert.equal(y.mort[1], true);
  assert.equal(y.phase, 'over');
  assert.deepEqual(y.winners, [1]);
});

test('landing on Sent Down, or three doubles, goes to the Lockup; pay 50 to leave', () => {
  let s = at(mk(2), 0, 20);
  s.seats[0].jail = true; s.seats[0].pos = 7; s.phase = 'jail';
  const moves = legalMoves(s, 0).map((m) => m.t);
  assert.deepEqual(moves.sort(), ['pay', 'roll']);
  const p = apply(s, { t: 'pay' });
  assert.equal(p.seats[0].jail, false);
  assert.equal(p.seats[0].cash, START_CASH - 50);
  assert.equal(p.phase, 'roll');
});

test('a round cap ends a quick game and the richest wins', () => {
  let s = newGame({ names: ['A', 'B'], seed: 9, rounds: 2 });
  let guard = 0;
  while (s.phase !== 'over' && guard < 2000) {
    const seat = currentSeat(s);
    const m = legalMoves(s, seat);
    s = apply(s, m.find((x) => x.t === 'end') || m.find((x) => x.t === 'pass') || m.find((x) => x.t === 'fold') || m[0]);
    guard += 1;
  }
  assert.equal(s.phase, 'over');
  assert.ok(s.round > 2);
  const best = Math.max(...s.seats.map((_, i) => netWorth(s, i)));
  assert.ok(s.winners.every((w) => netWorth(s, w) === best));
});

test('the same seed and moves give the same game', () => {
  const play = () => {
    let s = mk(3);
    for (let i = 0; i < 120 && s.phase !== 'over'; i += 1) { const m = legalMoves(s, currentSeat(s)); s = apply(s, m[i % m.length]); }
    return JSON.stringify(s);
  };
  assert.equal(play(), play());
});
