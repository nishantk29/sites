// Show of Hands' rules, played through without a browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import { game, T, COUNT, LENGTH, handsUp, counted } from '../public/js/games/hands.js';
import { STATEMENTS } from '../public/js/games/hands-bank.js';

const seeded = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const players = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` }));
const ok = (r) => { assert.equal(r.error, undefined, r.error); return r.state; };
const begin = (n, rounds = 1) => game.start({ players: players(n), settings: { rounds }, rng: seeded(), now: 0 });
const step = (s) => game.tick(s, { now: s.until });
const say = (s, by, yes, now = 100) => ok(game.act(s, { type: 'answer', by, yes }, { now }));
const guess = (s, by, count, now = s.until - T.guess + 100) => ok(game.act(s, { type: 'guess', by, count }, { now }));
// Everyone answers (a list of true, false or null for no answer), then the clock moves to guessing.
const answerAll = (s, list) => step(list.reduce((st, yes, i) => (yes === null ? st : say(st, `p${i + 1}`, yes, s.until - T.answer + 100)), s));

test('the bank: enough statements, no repeats, short, first person', () => {
  assert.ok(STATEMENTS.length >= 100, `${STATEMENTS.length} statements`);
  assert.equal(new Set(STATEMENTS.map((x) => x.toLowerCase())).size, STATEMENTS.length);
  for (const x of STATEMENTS) { assert.match(x, /^I /); assert.ok(x.length < 64, x); assert.doesNotMatch(x, /[.!\u2014]$/); }
});

test('the rounds setting gives 5, 8 or 11 different statements', () => {
  for (const r of [1, 2, 3]) {
    const s = begin(3, r);
    assert.equal(s.rounds, LENGTH[r]);
    assert.equal(new Set(s.deck).size, [5, 8, 11][r - 1]);
  }
  assert.equal(game.min, 3);
});

test('a whole game by the clock', () => {
  let s = begin(4);
  const seen = new Set();
  for (let i = 1; i <= 5; i++) {
    assert.equal(s.phase, 'answer'); assert.equal(s.round, i);
    seen.add(game.screen(s).statement);
    const began = s.until - T.answer;
    s = answerAll(s, [true, true, false, false]);
    assert.equal(s.phase, 'guess');
    assert.equal(s.until, began + 100 + T.grace + T.guess, 'everyone answered, so guessing began early');
    s = guess(s, 'p1', 2);
    s = step(s);
    assert.equal(s.phase, 'reveal');
    assert.equal(s.scores.p1, 300 * i);
    s = step(s);
  }
  assert.equal(seen.size, 5);
  assert.equal(s.phase, 'over'); assert.equal(s.until, null);
  assert.ok(game.isOver(s));
  assert.deepEqual(game.screen(s).standings.map((r) => r.place), [1, 2, 2, 2]);
  assert.equal(game.screen(s).history.length, 5);
  assert.equal(game.view(s, 'p1').place, 1);
});

test('scoring: exact 300, one away 100, further off or no guess 0', () => {
  let s = answerAll(begin(6), [true, true, true, false, false, null]);
  assert.equal(game.screen(s).of, 5, 'someone who did not answer is left out of the count');
  s = guess(s, 'p1', 3); s = guess(s, 'p2', 2); s = guess(s, 'p3', 4); s = guess(s, 'p4', 0); s = guess(s, 'p6', 3);
  s = step(s);
  assert.deepEqual(s.scores, { p1: 300, p2: 100, p3: 100, p4: 0, p5: 0, p6: 300 });
  assert.equal(game.screen(s).yes, 3);
  assert.equal(s.results.find((r) => r.id === 'p5').guess, null);
});

test('the only yes, or the only no, earns 100 extra with at least three answers in', () => {
  const run = (list) => { const s = step(answerAll(begin(list.length), list)); return [s.scores, s.results.filter((r) => r.odd).map((r) => r.id)]; };
  assert.deepEqual(run([true, false, false]), [{ p1: 100, p2: 0, p3: 0 }, ['p1']]);
  assert.deepEqual(run([true, false, true, true])[1], ['p2']);
  assert.deepEqual(run([true, true, true])[1], []);
  assert.deepEqual(run([false, false, false])[1], []);
  assert.deepEqual(run([true, true, false, false])[1], []);
  assert.deepEqual(run([true, false, null])[1], [], 'two answers are not enough');
  let s = guess(answerAll(begin(3), [true, false, false]), 'p1', 1);
  s = step(s);
  assert.equal(s.scores.p1, 400, 'on top of a right guess');
});

test('nobody is told who answered what, or how many, before the reveal', () => {
  let a = begin(4), b = begin(4);
  const both = (fn) => { a = fn(a, true); b = fn(b, false); };
  // Two games that differ only in what p1 and p2 said must look the same to the TV and to p3.
  const same = (when) => {
    for (const lean of [true, false]) assert.deepEqual(game.screen(a, { lean }), game.screen(b, { lean }), when);
    assert.deepEqual(game.view(a, 'p3'), game.view(b, 'p3'), when);
    assert.deepEqual(game.view(a, 'nobody'), { watching: true });
  };
  both((s, yes) => say(s, 'p1', yes)); same('one answer in');
  assert.deepEqual(game.screen(a).done, ['p1'], 'who has answered is open');
  both((s, yes) => say(say(say(s, 'p2', yes), 'p3', true), 'p4', false)); same('all answers in');
  both(step); same('guessing');
  assert.equal(game.screen(a).yes, undefined); assert.equal(game.screen(a).hands, undefined);
  both((s) => guess(s, 'p1', 3)); same('a guess in');
  assert.ok(!JSON.stringify(game.view(a, 'p3')).includes('3'), 'nor what someone else guessed');
  assert.equal(game.view(a, 'p1').answer, true); assert.equal(game.view(a, 'p1').guess, 3);
  both(step);
  assert.equal(game.screen(a).yes, 3); assert.equal(game.screen(b).yes, 1);
});

test('an answer and a guess can change until time runs out; nonsense is refused', () => {
  let s = say(say(begin(3), 'p1', true), 'p1', false);
  assert.equal(s.until, T.answer, 'two still to answer');
  assert.match(game.act(s, { type: 'answer', by: 'p2', yes: 'yes' }, { now: 1 }).error, /Yes or No/);
  assert.match(game.act(s, { type: 'guess', by: 'p2', count: 1 }, { now: 1 }).error, /Not now/);
  s = answerAll(s, [false, true, true]);
  for (const count of [-1, 4, 1.5, '2', undefined]) assert.match(game.act(s, { type: 'guess', by: 'p1', count }, { now: s.until - 1 }).error, /numbers/);
  s = guess(guess(s, 'p1', 0), 'p1', 2);
  assert.equal(step(s).scores.p1, 400);
});

test('each part ends early once everyone is in, and never runs longer for it', () => {
  let s = say(say(say(begin(3), 'p1', true, 5000), 'p2', true, 5000), 'p3', false, 6000);
  assert.equal(s.until, 6000 + T.grace);
  s = step(s);
  const now = s.until - 500;
  for (const id of ['p1', 'p2', 'p3']) s = guess(s, id, 1, now);
  assert.equal(s.until, now + 500, 'the clock was nearly out already');
});

test('nobody answered: the next statement comes up, and after the last one the game ends', () => {
  let s = begin(3);
  for (let i = 1; i < 5; i++) { s = step(s); assert.equal(s.phase, 'answer'); assert.equal(s.round, i + 1); }
  assert.equal(step(s).phase, 'over');
});

test('a late joiner plays from the next statement', () => {
  let s = say(begin(3), 'p1', true);
  s = ok(game.join(s, { id: 'p9', name: 'Late' }, { now: 200 }));
  assert.equal(game.view(s, 'p9').playing, false);
  assert.match(game.act(s, { type: 'answer', by: 'p9', yes: true }, { now: 300 }).error, /next statement/);
  s = say(say(s, 'p2', true, 400), 'p3', true, 400);
  assert.equal(s.until, 400 + T.grace, 'nobody waits for them');
  s = step(step(step(s)));
  assert.equal(s.phase, 'answer');
  assert.equal(game.view(s, 'p9').playing, true);
  s = say(s, 'p9', true, s.until - 100);
  assert.deepEqual(game.screen(s).done, ['p9']);
});

test('someone can leave at any point', () => {
  let s = say(say(say(begin(4), 'p1', true), 'p2', true), 'p3', false);
  const early = ok(game.leave(s, 'p4', { now: 500 }));
  assert.equal(early.until, 500 + T.grace, 'the last one we were waiting for left');
  assert.equal(step(ok(game.leave(s, 'p1', { now: 500 }))).hands.length, 2, 'their answer goes with them');

  s = step(early);
  s = guess(s, 'p1', 2); s = guess(s, 'p2', 3);
  s = ok(game.leave(s, 'p1', { now: s.until - T.guess + 200 }));
  assert.equal(game.screen(s).of, 3, 'the number being guessed does not move');
  s = guess(s, 'p3', 2);
  s = step(s);
  assert.equal(game.screen(s).yes, 2);
  assert.deepEqual(s.scores, { p2: 100, p3: 400 });
  s = ok(game.leave(s, 'p2', { now: 0 }));
  assert.equal(s.phase, 'over', 'one player left: the game is over');
  assert.equal(ok(game.leave(s, 'nobody', { now: 0 })), s);
});

test('only the Host skips ahead', () => {
  let s = say(begin(3), 'p1', true);
  assert.match(game.act(s, { type: 'skip', by: 'p2', host: false }, { now: 1 }).error, /Host/);
  const skip = () => { s = ok(game.act(s, { type: 'skip', by: 'p1', host: true }, { now: 1 })); return s.phase; };
  assert.deepEqual([skip(), skip(), skip()], ['guess', 'reveal', 'answer']);
  for (let i = 0; i < 4; i++) skip(); // nobody answers the other four
  assert.equal(s.phase, 'over');
  assert.equal(skip(), 'over');
});

test('the count: one hand at a time, all up and read well before the reveal ends', () => {
  assert.equal(handsUp(0, 8), 0);
  assert.equal(handsUp(COUNT.wait, 8), 1);
  assert.equal(handsUp(COUNT.wait + COUNT.each, 8), 2);
  assert.equal(handsUp(T.reveal, 8), 8);
  assert.equal(handsUp(T.reveal, 0), 0);
  assert.equal(counted(COUNT.wait + COUNT.each * 8, 8), false);
  assert.ok(counted(T.reveal - 4500, 8), 'four and a half seconds left to read the names');
});
