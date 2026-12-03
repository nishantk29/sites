import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIFFICULTIES, DIFFICULTY_ORDER, SYMBOLS, MAX_HINTS, scoreGuess, validateGuess, codeCount, codeAt, newGame, submitGuess, applyHint,
  knownAbsent, revealedSlots, makeRng, possibilitiesLeft, possibilityCurve, actionLog, deductionNotes, eliminationOptions, saveGame, loadGame, symbolsFor,
} from '../public/js/engine.js';

// An independent reference scorer (marks pegs off one by one) so the engine is checked against a different algorithm.
function reference(secret, guess) {
  const s = secret.map((x) => x), g = guess.map((x) => x);
  let exact = 0, misplaced = 0;
  for (let i = 0; i < s.length; i++) if (s[i] === g[i]) { exact++; s[i] = g[i] = -1; }
  for (let i = 0; i < g.length; i++) {
    if (g[i] === -1) continue;
    const j = s.indexOf(g[i]);
    if (j !== -1) { misplaced++; s[j] = -2; }
  }
  return { exact, misplaced };
}

test('difficulty table matches the spec', () => {
  assert.deepEqual(DIFFICULTY_ORDER, ['easy', 'medium', 'hard', 'expert']);
  const t = (id) => { const c = DIFFICULTIES[id]; return [c.name, c.slots, c.symbols, c.duplicates, c.guesses]; };
  assert.deepEqual(t('easy'), ['Rookie', 4, 6, false, 10]);
  assert.deepEqual(t('medium'), ['Detective', 4, 6, true, 10]);
  assert.deepEqual(t('hard'), ['Inspector', 4, 8, true, 10]);
  assert.deepEqual(t('expert'), ['Mastermind', 5, 8, true, 12]);
});

test('every peg differs in colour, letter and shape', () => {
  assert.equal(SYMBOLS.length, 8);
  for (const k of ['color', 'letter', 'shape', 'name']) assert.equal(new Set(SYMBOLS.map((s) => s[k])).size, 8, k);
  assert.ok(SYMBOLS.every((s, i) => s.id === i && /^#[0-9A-F]{6}$/i.test(s.color) && /^[A-Z]$/.test(s.letter)));
});

test('scoreGuess: known duplicate cases', () => {
  const cases = [
    [[1, 1, 2, 3], [1, 2, 1, 1], 1, 2],
    [[0, 0, 0, 0], [0, 0, 0, 0], 4, 0],
    [[0, 0, 1, 1], [1, 1, 0, 0], 0, 4],
    [[0, 1, 2, 3], [3, 2, 1, 0], 0, 4],
    [[0, 0, 1, 2], [0, 3, 0, 0], 1, 1],
    [[5, 5, 5, 4], [5, 4, 4, 4], 2, 0],
    [[0, 1, 2, 3], [4, 4, 4, 4], 0, 0],
    [[2, 2, 3, 3], [2, 3, 2, 3], 2, 2],
    [[1, 2, 3, 4, 5], [5, 1, 2, 3, 4], 0, 5],
    [[7, 7, 6, 6, 5], [7, 6, 7, 6, 4], 2, 2],
    [[0, 1, 2, 3], [0, 0, 0, 0], 1, 0],
    [[0, 0, 1, 2], [0, 0, 0, 0], 2, 0],
  ];
  for (const [secret, guess, exact, misplaced] of cases) assert.deepEqual(scoreGuess(secret, guess), { exact, misplaced }, `${secret} vs ${guess}`);
});

test('scoreGuess agrees with the reference scorer on every pair (easy, medium)', () => {
  for (const id of ['easy', 'medium']) {
    const N = codeCount(id);
    const secrets = Array.from({ length: N }, (_, i) => codeAt(id, i));
    for (const s of secrets) for (const g of secrets) {
      const a = scoreGuess(s, g), b = reference(s, g);
      if (a.exact !== b.exact || a.misplaced !== b.misplaced) assert.fail(`${id}: ${s} vs ${g}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
    }
  }
});

test('scoreGuess agrees with the reference scorer on a million random pairs (hard, expert)', () => {
  for (const id of ['hard', 'expert']) {
    const rng = makeRng(id === 'hard' ? 11 : 12), N = codeCount(id);
    for (let k = 0; k < 500000; k++) {
      const s = codeAt(id, Math.floor(rng() * N)), g = codeAt(id, Math.floor(rng() * N));
      const a = scoreGuess(s, g), b = reference(s, g);
      if (a.exact !== b.exact || a.misplaced !== b.misplaced) assert.fail(`${id}: ${s} vs ${g}`);
    }
  }
});

test('scoreGuess invariants hold on every difficulty', () => {
  for (const id of DIFFICULTY_ORDER) {
    const c = DIFFICULTIES[id], rng = makeRng(5), N = codeCount(id);
    for (let k = 0; k < 20000; k++) {
      const s = codeAt(id, Math.floor(rng() * N)), g = codeAt(id, Math.floor(rng() * N));
      const f = scoreGuess(s, g), r = scoreGuess(g, s);
      assert.deepEqual(f, r, 'feedback is symmetric');
      assert.ok(f.exact >= 0 && f.misplaced >= 0 && f.exact + f.misplaced <= c.slots);
      assert.deepEqual(scoreGuess(s, s), { exact: c.slots, misplaced: 0 });
      const shuffled = s.slice().reverse();
      assert.equal(scoreGuess(s, shuffled).exact + scoreGuess(s, shuffled).misplaced, c.slots, 'a permutation keeps every peg');
    }
  }
});

test('code space sizes and the no-repeat rule', () => {
  assert.equal(codeCount('easy'), 360);
  assert.equal(codeCount('medium'), 1296);
  assert.equal(codeCount('hard'), 4096);
  assert.equal(codeCount('expert'), 32768);
  for (let i = 0; i < 360; i++) { const c = codeAt('easy', i); assert.equal(new Set(c).size, 4); assert.ok(validateGuess('easy', c).ok); }
  assert.equal(new Set(Array.from({ length: 360 }, (_, i) => codeAt('easy', i).join(''))).size, 360);
  assert.equal(new Set(Array.from({ length: 4096 }, (_, i) => codeAt('hard', i).join(''))).size, 4096);
});

test('validateGuess enforces slots, symbols and the Rookie no-repeat rule', () => {
  assert.equal(validateGuess('easy', [0, 1, 2, 3]).ok, true);
  assert.equal(validateGuess('easy', [0, 0, 1, 2]).ok, false);
  assert.equal(validateGuess('easy', [0, 1, 2, 6]).ok, false);
  assert.equal(validateGuess('easy', [0, 1, 2]).ok, false);
  assert.equal(validateGuess('medium', [0, 0, 0, 0]).ok, true);
  assert.equal(validateGuess('hard', [7, 7, 7, 7]).ok, true);
  assert.equal(validateGuess('hard', [8, 0, 0, 0]).ok, false);
  assert.equal(validateGuess('expert', [0, 1, 2, 3]).ok, false);
  assert.equal(validateGuess('expert', [7, 7, 7, 7, 7]).ok, true);
  assert.equal(validateGuess('medium', [0, 1, 2, 1.5]).ok, false);
});

function fixed(difficulty, secret) { return { ...newGame({ difficulty, rng: makeRng(1) }), secret }; }

test('a game is won by the exact code and lost on the last guess', () => {
  let g = fixed('medium', [0, 1, 2, 3]);
  g = submitGuess(g, [0, 1, 2, 3]);
  assert.equal(g.status, 'won');
  assert.throws(() => submitGuess(g, [0, 0, 0, 0]), /closed/);

  let l = fixed('medium', [0, 1, 2, 3]);
  for (let i = 0; i < 10; i++) { assert.equal(l.status, 'playing'); l = submitGuess(l, [5, 5, 5, 5]); }
  assert.equal(l.status, 'lost');
  assert.equal(l.guesses.length, 10);

  let e = fixed('expert', [0, 1, 2, 3, 4]);
  for (let i = 0; i < 11; i++) e = submitGuess(e, [7, 7, 7, 7, 7]);
  assert.equal(e.status, 'playing');
  e = submitGuess(e, [7, 7, 7, 7, 7]);
  assert.equal(e.status, 'lost');
});

test('winning on the very last guess still wins', () => {
  let g = fixed('hard', [7, 6, 5, 4]);
  for (let i = 0; i < 9; i++) g = submitGuess(g, [0, 0, 0, 0]);
  g = submitGuess(g, [7, 6, 5, 4]);
  assert.equal(g.status, 'won');
});

test('submitGuess does not mutate the old game and rejects bad guesses', () => {
  const g = fixed('easy', [0, 1, 2, 3]);
  const g2 = submitGuess(g, [3, 2, 1, 0]);
  assert.equal(g.guesses.length, 0);
  assert.equal(g2.guesses.length, 1);
  assert.deepEqual(g2.guesses[0], { guess: [3, 2, 1, 0], exact: 0, misplaced: 4 });
  assert.throws(() => submitGuess(g, [0, 0, 1, 2]), RangeError);
});

test('hints: counted, capped, never lie, and never undo the puzzle', () => {
  for (const id of DIFFICULTY_ORDER) {
    for (let seed = 1; seed <= 40; seed++) {
      let g = newGame({ difficulty: id, rng: makeRng(seed) });
      const rng = makeRng(seed * 7);
      for (let n = 1; n <= MAX_HINTS; n++) {
        const r = applyHint(g, { rng });
        assert.ok(!r.error, r.error);
        g = r.game;
        assert.equal(g.hints.length, n);
        if (r.hint.kind === 'eliminate') assert.ok(!g.secret.includes(r.hint.symbol), 'eliminated symbol is truly absent');
        else assert.equal(g.secret[r.hint.slot], r.hint.symbol, 'revealed slot is truly right');
        assert.equal(g.status, 'playing');
      }
      assert.ok(applyHint(g, { rng }).error, 'cap reached');
      assert.equal(new Set(Object.keys(revealedSlots(g))).size + [...knownAbsent(g)].length, g.hints.length, 'each hint gives something new');
    }
  }
});

test('hint kinds: auto starts with an elimination, reveal prefers slots still wrong', () => {
  const g = fixed('medium', [0, 1, 2, 3]);
  assert.equal(applyHint(g, { rng: makeRng(2) }).hint.kind, 'eliminate');
  const afterGuess = submitGuess(g, [0, 1, 5, 5]);
  for (let s = 1; s < 30; s++) {
    const h = applyHint(afterGuess, { rng: makeRng(s), kind: 'reveal' }).hint;
    assert.ok(h.slot === 2 || h.slot === 3, 'does not waste a hint on slots already placed');
  }
  const r = applyHint(g, { kind: 'reveal', rng: makeRng(3) });
  assert.equal(r.hint.kind, 'reveal');
  assert.equal(r.game.hints[0].after, 0);
});

test('hints are tracked on the game and do not touch the guess count', () => {
  let g = fixed('easy', [0, 1, 2, 3]);
  g = applyHint(g, { rng: makeRng(1) }).game;
  assert.equal(g.hints.length, 1);
  assert.equal(g.guesses.length, 0);
  assert.equal(g.status, 'playing');
});

test('eliminationOptions only ever lists absent symbols', () => {
  for (const id of DIFFICULTY_ORDER) for (let seed = 1; seed < 50; seed++) {
    const g = newGame({ difficulty: id, rng: makeRng(seed) });
    for (const s of eliminationOptions(g)) assert.ok(!g.secret.includes(s));
    assert.ok(eliminationOptions(g).length >= 2);
  }
});

test('possibilities: the true code always fits, and counts only shrink', () => {
  let g = fixed('medium', [3, 1, 4, 1]);
  assert.equal(possibilityCurve(g)[0], 1296);
  for (const guess of [[0, 0, 1, 1], [1, 3, 4, 5], [3, 1, 4, 1]]) {
    g = submitGuess(g, guess);
    const curve = possibilityCurve(g);
    for (let i = 1; i < curve.length; i++) assert.ok(curve[i] <= curve[i - 1] && curve[i] >= 1);
  }
  assert.equal(possibilitiesLeft(g), 1);
});

test('possibilities account for hints in order', () => {
  let g = fixed('easy', [0, 1, 2, 3]);
  g = applyHint(g, { kind: 'reveal', rng: makeRng(4) }).game;
  const after = possibilityCurve(g);
  assert.equal(after[0], 360);
  assert.equal(after[1], 60);
  g = submitGuess(g, [4, 5, 0, 1]);
  assert.ok(possibilityCurve(g)[2] < 60);
});

test('action log lists every step, with deductions, in order', () => {
  let g = fixed('medium', [0, 1, 2, 3]);
  g = submitGuess(g, [4, 4, 5, 5]);
  g = applyHint(g, { kind: 'reveal', rng: makeRng(2) }).game;
  g = submitGuess(g, [3, 2, 1, 0]);
  g = submitGuess(g, [0, 1, 2, 3]);
  const log = actionLog(g);
  assert.deepEqual(log.map((e) => e.type), ['open', 'guess', 'hint', 'guess', 'guess', 'end']);
  assert.match(log[0].text, /4 slots, 6 symbols, repeats allowed, 10 guesses/);
  assert.match(log[1].notes.join(' '), /None of/);
  assert.match(log[3].notes.join(' '), /Only the order is wrong/);
  assert.equal(log[5].result, 'won');
  assert.ok(log.filter((e) => e.type === 'guess').every((e) => e.possibilities >= 1));
  const lost = fixed('easy', [0, 1, 2, 3]);
  let l = lost; for (let i = 0; i < 10; i++) l = submitGuess(l, [5, 4, 3, 2]);
  assert.equal(actionLog(l).at(-1).result, 'lost');
  assert.match(actionLog(l).at(-1).text, /code was R B G Y/);
});

test('deduction notes read correctly', () => {
  const g = submitGuess(fixed('hard', [0, 1, 2, 3]), [0, 4, 5, 6]);
  assert.match(deductionNotes(g, 0)[0], /1 peg of 4 match the code: 1 in place, 0 in the wrong slot/);
});

test('a case in progress survives a reload, and a closed one does not', () => {
  const mem = new Map();
  const st = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  let g = fixed('hard', [0, 1, 2, 3]);
  g = submitGuess(g, [1, 1, 1, 1]);
  saveGame(st, g);
  assert.deepEqual(loadGame(st), g);
  saveGame(st, { ...g, status: 'won' });
  assert.equal(loadGame(st), null);
  st.setItem('cb:game', '{"v":1,"difficulty":"nope"}');
  assert.equal(loadGame(st), null);
  st.setItem('cb:game', 'not json');
  assert.equal(loadGame(st), null);
});

test('symbolsFor gives the right palette size', () => {
  assert.deepEqual(DIFFICULTY_ORDER.map((id) => symbolsFor(id).length), [6, 6, 8, 8]);
});
