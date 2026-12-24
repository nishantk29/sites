// The rules in RULES.md, one test each.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, play, viewOf, winners, nextRung, mulberry32, COLS, ROWS, VERSION } from '../public/js/engine.js';

const board = (r) => Array.from({ length: COLS }, (_, c) => ({ name: `Cat ${r}${c}`, clues: Array.from({ length: ROWS }, (_, i) => ({ q: `Q-${r}-${c}-${i}`, a: `ANSWER-${r}-${c}-${i}` })) }));
const make = (n = 3, rounds = 1, extra = {}) => createGame({
  units: Array.from({ length: n }, (_, i) => ({ id: `u${i}`, name: `P${i}` })),
  boards: Array.from({ length: rounds }, (_, r) => board(r)), final: { category: 'Tie', q: 'TIE-Q', a: 'TIE-A' }, ...extra,
});
const run = (s, ...actions) => actions.reduce((st, a) => { const r = play(st, a); assert.equal(r.error, undefined, `${a.type}: ${r.error}`); return r.state; }, s);
const bad = (s, a) => { const r = play(s, a); assert.ok(r.error, `${a.type} should fail`); return r.error; };
const pick = (col = 0) => ({ type: 'PICK', col });
const yes = { type: 'JUDGE', correct: true };
const no = { type: 'JUDGE', correct: false };
const scores = (s) => s.units.map((u) => u.score);

test('six ladders of five rungs, worth 1 to 5 and doubled on the second board', () => {
  const s = make(2, 2);
  assert.equal(s.v, VERSION);
  assert.deepEqual(s.boards.map((b) => b.length), [6, 6]);
  assert.deepEqual(s.boards[0][0].cells.map((c) => c.value), [1, 2, 3, 4, 5]);
  assert.deepEqual(s.boards[1][5].cells.map((c) => c.value), [2, 4, 6, 8, 10]);
  assert.throws(() => createGame({ units: [], boards: [board(0)], final: {} }));
});

test('climbing: a right answer goes in the pot, then bank it or climb the next rung', () => {
  let s = run(make(), pick(2), yes);
  assert.equal(s.phase, 'choice');
  assert.equal(s.cur.pot, 1);
  assert.deepEqual(scores(s), [0, 0, 0]);
  s = run(s, { type: 'CLIMB' }, yes);
  assert.equal(s.cur.pot, 3);
  s = run(s, { type: 'BANK' });
  assert.deepEqual(scores(s), [3, 0, 0]);
  assert.deepEqual(s.cur.last, { unit: 'u0', how: 'banked', points: 3 });
  s = run(s, { type: 'NEXT' });
  assert.equal(s.control, 'u1');
  assert.equal(nextRung(s.boards[0][2]), 2, 'the next player starts where the ladder was left');
});

test('the top rung doubles the whole pot and banks it', () => {
  let s = run(make(), pick(), yes);
  for (let i = 1; i < ROWS; i++) s = run(s, { type: 'CLIMB' }, yes);
  assert.equal(s.phase, 'reveal');
  assert.deepEqual(scores(s), [30, 0, 0]);
  assert.equal(s.cur.last.how, 'top');
  assert.match(bad(run(s, { type: 'NEXT' }), pick(0)), /finished/);
});

test('a miss drops the pot and opens the buzzers to everyone else; a right steal takes pot and rung', () => {
  let s = run(make(), pick(), yes, { type: 'CLIMB' }, no);
  assert.equal(s.phase, 'steal');
  assert.equal(s.cur.open, true);
  assert.match(bad(s, { type: 'BUZZ', unit: 'u0' }), /missed/);
  s = run(s, { type: 'BUZZ', unit: 'u2' });
  bad(s, { type: 'BUZZ', unit: 'u1' });
  bad(s, { type: 'REVEAL' });
  s = run(s, yes);
  assert.deepEqual(scores(s), [0, 0, 3]);
  assert.equal(s.cur.last.how, 'stolen');
});

test('a wrong steal costs nothing and reopens; when nobody is left the question is gone', () => {
  let s = run(make(), pick(), no, { type: 'BUZZ', unit: 'u1' }, no);
  assert.equal(s.cur.open, true);
  assert.match(bad(s, { type: 'BUZZ', unit: 'u1' }), /missed/);
  s = run(s, { type: 'BUZZ', unit: 'u2' }, no);
  assert.equal(s.phase, 'reveal');
  assert.deepEqual(scores(s), [0, 0, 0]);
  assert.equal(nextRung(s.boards[0][0]), 1);
  const gaveUp = run(make(), pick(), no, { type: 'REVEAL' });
  assert.equal(gaveUp.phase, 'reveal');
});

test('with nobody else able to buzz, a miss goes straight to the answer', () => {
  assert.equal(run(make(1), pick(), no).phase, 'reveal');
  assert.equal(run(make(2), pick(), { ...no, out: ['u1'] }).phase, 'reveal');
});

const playOut = (s, answer = yes) => {
  for (let i = 0; i < 2000 && s.phase !== 'over' && s.phase !== 'tie'; i++) {
    if (s.phase === 'board') s = run(s, pick(s.boards[s.round].findIndex((c) => nextRung(c) >= 0)));
    else if (s.phase === 'clue') s = run(s, answer);
    else if (s.phase === 'choice') s = run(s, { type: 'BANK' });
    else if (s.phase === 'steal') s = run(s, { type: 'REVEAL' });
    else s = run(s, { type: 'NEXT' });
  }
  return s;
};

test('the second board starts with whoever is behind, and the game ends when every rung is used', () => {
  let s = make(3, 2);
  while (s.round === 0) {
    if (s.phase === 'board') s = run(s, pick(s.boards[0].findIndex((c) => nextRung(c) >= 0)));
    else if (s.phase === 'clue') s = run(s, s.control === 'u1' ? no : yes);
    else if (s.phase === 'choice') s = run(s, { type: 'BANK' });
    else if (s.phase === 'steal') s = run(s, { type: 'REVEAL' });
    else s = run(s, { type: 'NEXT' });
  }
  assert.equal(s.control, 'u1');
  assert.ok(['over', 'tie'].includes(playOut(s).phase));
});

const tied = () => {
  const s = make(3);
  s.boards[0].forEach((c) => c.cells.forEach((x) => { x.used = true; }));
  s.units[0].score = 9; s.units[2].score = 9; s.units[1].score = 4;
  s.phase = 'reveal'; s.cur = { col: 0, row: 4, value: 5, pot: 0, open: false, buzzed: null, locked: [], revealed: true, last: null };
  return run(s, { type: 'NEXT' });
};

test('a tie at the top gets one more question: the Host opens it, only the tied may buzz, a right answer wins by 1', () => {
  let s = tied();
  assert.equal(s.phase, 'tie');
  assert.deepEqual(s.cur.tied, ['u0', 'u2']);
  bad(s, { type: 'BUZZ', unit: 'u0' });
  s = run(s, { type: 'OPEN' });
  assert.match(bad(s, { type: 'BUZZ', unit: 'u1' }), /tied/);
  const won = run(s, { type: 'BUZZ', unit: 'u2' }, yes);
  assert.equal(won.phase, 'over');
  assert.deepEqual(winners(won), ['u2']);
  const shared = run(s, { type: 'BUZZ', unit: 'u0' }, no, { type: 'BUZZ', unit: 'u2' }, no);
  assert.deepEqual(winners(shared), ['u0', 'u2']);
  assert.deepEqual(winners(run(tied(), { type: 'REVEAL' })), ['u0', 'u2']);
});

test('nobody scoring means nobody wins', () => {
  const s = playOut(make(2), no);
  assert.equal(s.phase, 'over');
  assert.deepEqual(winners(s), []);
});

test('the Host can undo one move, fix a score and end the game', () => {
  let s = run(make(), pick(), yes, { type: 'BANK' });
  assert.equal(run(s, { type: 'UNDO' }).phase, 'choice');
  bad(run(s, { type: 'UNDO' }), { type: 'UNDO' });
  s = run(s, { type: 'ADJUST', unit: 'u1', delta: -2 });
  assert.equal(s.units[1].score, -2);
  for (const delta of [0, 1.5, NaN, '3', 1001]) bad(s, { type: 'ADJUST', unit: 'u1', delta });
  s = run(s, { type: 'END' });
  bad(s, { type: 'END' });
  assert.equal(run(s, { type: 'UNDO' }).phase, 'reveal');
});

test('views: only the Host sees an unrevealed answer; players never see a rung nobody climbed to', () => {
  const s = run(make(), pick(3));
  assert.equal(viewOf(s, 'host').cur.a, 'ANSWER-0-3-0');
  assert.equal(viewOf(s, 'player').cur.a, null);
  assert.equal(viewOf(s, 'player').cur.q, 'Q-0-3-0');
  for (const role of ['host', 'player', 'screen']) assert.ok(!JSON.stringify(viewOf(s, role)).includes('Q-0-3-1'));
  assert.equal(viewOf(run(s, yes), 'screen').cur.a, 'ANSWER-0-3-0');
  assert.equal(viewOf(tied(), 'player').cur.q, null);
  assert.equal(viewOf(tied(), 'host').cur.q, 'TIE-Q');
  assert.equal(viewOf(run(tied(), { type: 'OPEN' }), 'player').cur.q, 'TIE-Q');
});

test('random play always reaches the end, scores only rise by play, and no player view leaks an answer early', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const rng = mulberry32(seed);
    let s = make(1 + (seed % 5), 1 + (seed % 2));
    for (let i = 0; i < 3000 && s.phase !== 'over'; i++) {
      const before = scores(s);
      if (s.phase === 'board') s = run(s, pick(s.boards[s.round].findIndex((c) => nextRung(c) >= 0)));
      else if (s.phase === 'clue') s = run(s, rng() < 0.6 ? yes : no);
      else if (s.phase === 'choice') s = run(s, rng() < 0.5 ? { type: 'CLIMB' } : { type: 'BANK' });
      else if (s.phase === 'steal' || s.phase === 'tie') {
        if (s.cur.buzzed) s = run(s, rng() < 0.5 ? yes : no);
        else if (!s.cur.open) s = run(s, { type: 'OPEN' });
        else {
          const free = (s.phase === 'tie' ? s.cur.tied : s.units.map((u) => u.id).filter((id) => id !== s.control)).filter((id) => !s.cur.locked.includes(id));
          s = run(s, rng() < 0.2 ? { type: 'REVEAL' } : { type: 'BUZZ', unit: free[0] });
        }
      } else s = run(s, { type: 'NEXT' });
      assert.ok(scores(s).every((n, i2) => n >= before[i2]), 'a score went down');
      const view = viewOf(s, 'player');
      if (view.cur && !view.cur.revealed) assert.equal(view.cur.a, null);
    }
    assert.equal(s.phase, 'over', `seed ${seed}`);
  }
});
