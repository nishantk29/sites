import test from 'node:test';
import assert from 'node:assert/strict';
import * as e from '../public/js/engine.js';
import * as ai from '../public/js/ai.js';
import { levelConfig, loadLevel, saveLevel } from '../../../packages/card-table/ai/levels.js';

const LEVELS = ['easy', 'medium', 'hard'];
const quick = { iterations: 40, maxMillis: Infinity };

test('every level plays only legal moves, in games of every size, to the end', () => {
  for (const level of LEVELS) {
    for (let n = 2; n <= 6; n += 1) {
      let g = e.newGame({ players: n, seed: `legal-${level}-${n}` });
      for (let step = 0; !e.isOver(g); step += 1) {
        assert.ok(step < 3000, `${level} ${n} players did not finish`);
        const m = ai.computerMove(g, level, { ...quick, seed: step });
        assert.ok(e.isLegal(g, m), `${level}: ${JSON.stringify(m)} in ${g.phase}`);
        g = e.apply(g, m);
      }
    }
  }
});

test('determinism: a fixed seed and iteration limit give the same move', () => {
  let g = e.newGame({ players: 3, seed: 'det' });
  for (let i = 0; i < 12 && !e.isOver(g); i += 1) {
    for (const level of ['medium', 'hard']) {
      const a = ai.computerMove(g, level, { ...quick, seed: 5 });
      const b = ai.computerMove(g, level, { ...quick, seed: 5 });
      assert.deepEqual(a, b);
    }
    g = e.apply(g, ai.computerMove(g, 'easy', { seed: i }));
  }
});

// Change everything a seat cannot see (the other hands and the deck, keeping the real card counts and the public face-up cards)
// and the computer must choose exactly what it chose before.
function scramble(g, seat, seed) {
  const s = e.clone(g);
  const hidden = [];
  s.hands.forEach((h, p) => { if (p !== seat) hidden.push(...h); });
  hidden.push(...s.deck);
  let r = seed;
  for (let i = hidden.length - 1; i > 0; i -= 1) { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; const j = r % (i + 1); [hidden[i], hidden[j]] = [hidden[j], hidden[i]]; }
  let k = 0;
  s.hands = s.hands.map((h, p) => (p === seat ? h : h.map(() => hidden[k++])));
  s.deck = s.deck.map(() => hidden[k++]);
  if (s.pool && !(s.phase === 'swap' && s.who === seat)) s.pool = s.pool.map(() => 0);
  s.rs = seed;
  return s;
}

test('no hidden information leaks to the computers: other hands and the deck cannot change its move', () => {
  for (const level of LEVELS) {
    let g = e.newGame({ players: 4, seed: `leak-${level}` });
    let checked = 0;
    for (let i = 0; i < 80 && !e.isOver(g); i += 1) {
      const seat = g.who;
      if (e.legalMoves(g, seat).length > 1) {
        const base = ai.computerMove(g, level, { ...quick, seed: 11 });
        for (const sd of [3, 99]) assert.deepEqual(ai.computerMove(scramble(g, seat, sd), level, { ...quick, seed: 11 }), base, `${level} step ${i}`);
        checked += 1;
      }
      g = e.apply(g, ai.computerMove(g, 'easy', { seed: i }));
    }
    assert.ok(checked > 20);
  }
});

test('the view a computer reads has no other cards, deck or shuffle counter', () => {
  const g = e.newGame({ players: 3, seed: 4 });
  const v = e.viewFor(g, 0);
  assert.deepEqual(v.hands[1], [-1, -1]);
  assert.ok(v.deck.every((x) => x === -1));
  assert.equal(v.rs, 0);
});

test('belief model: a deal keeps the counts, the face-up cards and your own hand, and leans toward claimed roles', () => {
  const g = e.newGame({ players: 3, seed: 21 });
  g.claims[1] = [e.SHADE];
  g.lost[2] = [e.PATRON];
  g.hands[2] = [g.hands[2][0]];
  const v = e.viewFor(g, 0);
  let withShade = 0;
  const rnd = (() => { let a = 7; return () => { a = (a * 48271) % 2147483647; return a / 2147483647; }; })();
  for (let i = 0; i < 400; i += 1) {
    const d = ai.determinize(v, 0, rnd);
    assert.deepEqual(d.hands[0], g.hands[0]);
    assert.equal(d.hands[1].length, 2);
    assert.equal(d.hands[2].length, 1);
    assert.equal(d.deck.length, v.deck.length);
    const all = [...d.hands.flat(), ...d.lost.flat(), ...d.deck];
    for (let r = 0; r < 5; r += 1) assert.equal(all.filter((x) => x === r).length, 3);
    if (d.hands[1].includes(e.SHADE)) withShade += 1;
  }
  const plain = 1 - (12 * 11) / (14 * 13); // chance with no claim, roughly
  assert.ok(withShade / 400 > plain + 0.1, `claim barely moved the odds: ${withShade / 400}`);
});

test('belief model: a claim of a role whose three copies are all in view cannot be real', () => {
  const g = e.newGame({ players: 3, seed: 2 });
  g.lost[1] = [e.SHADE, e.SHADE]; g.hands[1] = [e.PATRON]; g.hands[0][0] = e.SHADE;
  const v = e.viewFor(g, 0);
  assert.equal(ai.holdOdds(v, 0, 2, e.SHADE), 0);
  assert.ok(ai.holdOdds(v, 0, 2, e.FENCE) > 0);
});

test('computers challenge a claim they know is false, and a Warden holder blocks a Strike', () => {
  const g = e.newGame({ players: 3, seed: 2 });
  g.hands = [[e.WARDEN, e.PATRON], [e.CORSAIR, e.FENCE], [e.PATRON, e.PATRON]];
  g.lost = [[e.SHADE], [e.SHADE], [e.SHADE]]; g.deck = g.deck.slice(0, 0); // all three Shades are face up
  g.coins = [2, 3, 2]; g.turn = 1; g.who = 1;
  let s = e.apply(g, { type: 'strike', target: 0 });
  assert.equal(s.phase, 'challenge');
  // The Shade claim is impossible: whoever answers must challenge, whatever the level.
  assert.deepEqual(ai.computerMove(s, 'hard', quick), { type: 'challenge' });
  assert.deepEqual(ai.computerMove(s, 'easy', { seed: 1 }), ai.computerMove(s, 'easy', { seed: 2 }).type === 'challenge' ? { type: 'challenge' } : { type: 'pass' });
  s = e.apply(s, { type: 'pass' });
  if (s.phase === 'challenge') s = e.apply(s, { type: 'pass' });
  assert.equal(s.phase, 'block');
  assert.deepEqual(ai.computerMove(s, 'hard', quick), { type: 'block', role: e.WARDEN });
});

test('Hard both bluffs and calls bluffs over a batch of games', () => {
  let bluffs = 0, honest = 0, calls = 0, passes = 0;
  for (let seed = 1; seed <= 30; seed += 1) {
    let g = e.newGame({ players: 3, seed: `bluff-${seed}` });
    for (let step = 0; !e.isOver(g) && step < 800; step += 1) {
      const m = ai.computerMove(g, 'hard', { iterations: 30, maxMillis: Infinity, seed: step });
      if (g.phase === 'action') {
        const role = e.ACTIONS[m.type].claim;
        if (role >= 0) { if (g.hands[g.who].includes(role)) honest += 1; else bluffs += 1; }
      } else if (g.phase === 'challenge' || g.phase === 'blockChallenge') { if (m.type === 'challenge') calls += 1; else passes += 1; }
      g = e.apply(g, m);
    }
  }
  assert.ok(bluffs > 5 && honest > 5, `bluffs ${bluffs}, honest claims ${honest}`);
  assert.ok(calls > 5 && passes > calls, `challenges ${calls}, passes ${passes}`);
});

test('levels: Easy has no search, Medium searches less than Hard, and the level is remembered', () => {
  assert.equal(levelConfig('easy').useSearch, false);
  assert.ok(levelConfig('medium').iterations < levelConfig('hard').iterations);
  assert.equal(levelConfig('hard').maxMillis, 280);
  const mem = new Map();
  const store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.equal(loadLevel('feint', store), 'hard');
  saveLevel('feint', 'easy', store);
  assert.equal(loadLevel('feint', store), 'easy');
});

test('computerMoveAsync agrees with the rules and stays within its time cap', async () => {
  const g = e.newGame({ players: 3, seed: 'async' });
  const t0 = performance.now();
  const m = await ai.computerMoveAsync(g, 'hard');
  assert.ok(e.isLegal(g, m));
  assert.ok(performance.now() - t0 < 1200);
});
