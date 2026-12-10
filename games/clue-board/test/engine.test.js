// Rules: board setup, buzz ordering, wager clues, the final, undo, and secrecy of every view.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../public/js/engine.js';
import { deal } from '../public/js/content.js';

const starter = JSON.parse(readFileSync(new URL('../public/data/categories.json', import.meta.url), 'utf8'));
const units = (n) => Array.from({ length: n }, (_, i) => ({ id: `u${i + 1}`, name: `Unit ${i + 1}` }));
const mk = ({ n = 3, rounds = 2, seed = 5 } = {}) => {
  const d = deal(starter.categories, starter.finals, { rounds, seed });
  return E.createGame({ units: units(n), boards: d.boards, final: d.final, seed, startUnit: 0 });
};
const ok = (s, a) => { const r = E.play(s, a); assert.ok(!r.error, `${a.type}: ${r.error}`); return r.state; };
const bad = (s, a) => { const r = E.play(s, a); assert.ok(r.error, `${a.type} should fail`); return r.error; };
const ddCell = (s) => { for (const [c, col] of s.boards[s.round].entries()) for (const [r, cell] of col.cells.entries()) if (cell.dd) return [c, r]; };
const plainCell = (s) => { for (const [c, col] of s.boards[s.round].entries()) for (const [r, cell] of col.cells.entries()) if (!cell.dd && !cell.used) return [c, r]; };
const pickPlain = (s) => { const [col, row] = plainCell(s); return ok(s, { type: 'PICK', col, row }); };

test('boards: 6 categories x 5 clues, values rise in round 2, wager clues are placed once and twice, never in the top row', () => {
  const s = mk();
  assert.deepEqual(s.boards.map((b) => b.length), [6, 6]);
  assert.deepEqual(s.boards[0][0].cells.map((c) => c.value), [200, 400, 600, 800, 1000]);
  assert.deepEqual(s.boards[1][0].cells.map((c) => c.value), [400, 800, 1200, 1600, 2000]);
  for (let seed = 1; seed < 60; seed++) {
    const g = mk({ seed });
    const dds = g.boards.map((b) => b.flatMap((col, ci) => col.cells.map((c, ri) => (c.dd ? [ci, ri] : null)).filter(Boolean)));
    assert.equal(dds[0].length, 1); assert.equal(dds[1].length, 2);
    assert.notEqual(dds[1][0][0], dds[1][1][0], 'different columns');
    assert.ok(dds.flat().every(([, r]) => r > 0), 'never the top row');
  }
});
test('a game can be set up the same way twice from one seed, and differs across seeds', () => {
  assert.deepEqual(mk({ seed: 9 }), mk({ seed: 9 }));
  assert.notDeepEqual(mk({ seed: 9 }).boards[0].map((c) => c.name), mk({ seed: 10 }).boards[0].map((c) => c.name));
});
test('state is never mutated by play()', () => {
  const s = mk(); const before = JSON.stringify(s);
  E.play(s, { type: 'PICK', col: 0, row: 0 });
  assert.equal(JSON.stringify(s), before);
});

test('buzz ordering: closed until opened; first buzz wins; later buzzes are refused', () => {
  let s = pickPlain(mk());
  assert.equal(s.phase, 'clue');
  bad(s, { type: 'BUZZ', unit: 'u2' });
  s = ok(s, { type: 'OPEN' });
  s = ok(s, { type: 'BUZZ', unit: 'u3' });
  assert.equal(s.cur.buzzed, 'u3');
  bad(s, { type: 'BUZZ', unit: 'u1' }); bad(s, { type: 'BUZZ', unit: 'u3' });
  bad(s, { type: 'OPEN' });
});
test('right answer: scores the value, gives control, reveals; Next returns to the board', () => {
  let s = pickPlain(mk());
  const v = s.cur.value;
  s = ok(s, { type: 'OPEN' }); s = ok(s, { type: 'BUZZ', unit: 'u2' }); s = ok(s, { type: 'JUDGE', correct: true });
  assert.equal(s.units[1].score, v); assert.equal(s.control, 'u2'); assert.equal(s.phase, 'reveal');
  s = ok(s, { type: 'NEXT' }); assert.equal(s.phase, 'board'); assert.equal(s.cur, null);
});
test('wrong answer: subtracts, locks that unit out, and reopens for the others', () => {
  let s = pickPlain(mk());
  const v = s.cur.value;
  s = ok(s, { type: 'OPEN' }); s = ok(s, { type: 'BUZZ', unit: 'u1' }); s = ok(s, { type: 'JUDGE', correct: false });
  assert.equal(s.units[0].score, -v); assert.equal(s.phase, 'clue'); assert.equal(s.cur.open, true); assert.deepEqual(s.cur.locked, ['u1']);
  bad(s, { type: 'BUZZ', unit: 'u1' });
  s = ok(s, { type: 'BUZZ', unit: 'u2' }); s = ok(s, { type: 'JUDGE', correct: true });
  assert.equal(s.units[1].score, v); assert.equal(s.control, 'u2');
});
test('everyone wrong reveals the answer and control stays put; the host can also give up', () => {
  let s = pickPlain(mk({ n: 2 }));
  s = ok(s, { type: 'OPEN' });
  for (const u of ['u1', 'u2']) { s = ok(s, { type: 'BUZZ', unit: u }); s = ok(s, { type: 'JUDGE', correct: false }); }
  assert.equal(s.phase, 'reveal'); assert.equal(s.control, 'u1');
  let t = pickPlain(mk()); t = ok(t, { type: 'REVEAL' }); assert.equal(t.phase, 'reveal');
  assert.ok(t.units.every((u) => u.score === 0));
});
test('judge needs a buzzer; reveal is refused while someone is answering; played tiles cannot be picked again', () => {
  let s = pickPlain(mk());
  bad(s, { type: 'JUDGE', correct: true });
  s = ok(s, { type: 'OPEN' }); s = ok(s, { type: 'BUZZ', unit: 'u1' }); bad(s, { type: 'REVEAL' });
  s = ok(s, { type: 'JUDGE', correct: true }); s = ok(s, { type: 'NEXT' });
  const used = s.boards[0].flatMap((c, ci) => c.cells.map((x, ri) => [ci, ri, x.used])).find((x) => x[2]);
  assert.match(bad(s, { type: 'PICK', col: used[0], row: used[1] }), /already played/);
  bad(s, { type: 'PICK', col: 9, row: 0 });
});

test('wager clue: question hidden until the wager; limits; only the player in control answers; wrong loses the wager', () => {
  let s = mk();
  s = ok(s, { type: 'PICK', col: ddCell(s)[0], row: ddCell(s)[1] });
  assert.equal(s.phase, 'dd-wager');
  assert.equal(E.viewOf(s, 'host').cur.q, null);
  assert.deepEqual(E.wagerRange(s, 'u1'), { min: 5, max: 1000 });
  for (const w of [0, 4, 1001, 10.5, '50']) bad(s, { type: 'DD_WAGER', wager: w });
  bad(s, { type: 'OPEN' }); bad(s, { type: 'BUZZ', unit: 'u2' });
  s = ok(s, { type: 'DD_WAGER', wager: 300 });
  assert.equal(s.cur.buzzed, 'u1'); bad(s, { type: 'BUZZ', unit: 'u2' }); bad(s, { type: 'REVEAL' });
  s = ok(s, { type: 'JUDGE', correct: false });
  assert.equal(s.units[0].score, -300); assert.equal(s.phase, 'reveal');
});
test('wager clue: a leader may bet their whole score when it is above the top clue value', () => {
  let s = mk(); s.units[0].score = 2400;
  s = ok(s, { type: 'PICK', col: ddCell(s)[0], row: ddCell(s)[1] });
  assert.equal(E.wagerRange(s, 'u1').max, 2400);
  s = ok(s, { type: 'DD_WAGER', wager: 2400 }); s = ok(s, { type: 'JUDGE', correct: true });
  assert.equal(s.units[0].score, 4800);
});

function playOut(s, { pickUnit = () => 'u1', right = () => true } = {}) {
  // plays every tile of the current board: the player in control answers each one
  const r0 = s.round;
  while (s.phase === 'board' && s.round === r0) {
    const [col, row] = [...s.boards[s.round].entries()].flatMap(([c, k]) => k.cells.map((x, r) => (x.used ? null : [c, r]))).find(Boolean);
    s = ok(s, { type: 'PICK', col, row });
    if (s.phase === 'dd-wager') s = ok(s, { type: 'DD_WAGER', wager: E.MIN_WAGER });
    else { s = ok(s, { type: 'OPEN' }); s = ok(s, { type: 'BUZZ', unit: pickUnit(s) }); }
    s = ok(s, { type: 'JUDGE', correct: right(s) }); if (s.phase === 'clue') s = ok(s, { type: 'REVEAL' });
    s = ok(s, { type: 'NEXT' });
  }
  return s;
}
test('round 2 starts with the lowest score in control; the final follows round 2', () => {
  let s = playOut(mk({ n: 3 }), { pickUnit: (st) => (st.cur.row % 2 ? 'u2' : 'u3'), right: () => true });
  assert.equal(s.round, 1); assert.equal(s.phase, 'board');
  const low = Math.min(...s.units.map((u) => u.score));
  assert.equal(s.units.find((u) => u.id === s.control).score, low);
  s = playOut(s, { pickUnit: () => 'u1' });
  assert.equal(s.phase, 'final-wager');
});

function toFinal(scores) {
  let s = mk({ n: scores.length, rounds: 1 });
  s = playOut(s, { pickUnit: () => 'u1', right: () => false });
  // everyone is negative or zero now; set exact scores for the final
  s.units.forEach((u, i) => { u.score = scores[i]; });
  s.phase = 'board'; s.boards[0].forEach((c) => c.cells.forEach((x) => { x.used = true; }));
  s.cur = null;
  return ok({ ...s, phase: 'reveal', cur: { col: 0, row: 0, value: 0, dd: false, wager: null, open: false, buzzed: null, locked: [], revealed: true, history: [] } }, { type: 'NEXT' });
}
test('final: only positive scores play; wagers 0..score, locked; secret until judged; judged from the lowest score up', () => {
  let s = toFinal([1000, 400, 0, -200]);
  assert.equal(s.phase, 'final-wager'); assert.deepEqual(s.fin.eligible, ['u1', 'u2']);
  bad(s, { type: 'FINAL_WAGER', unit: 'u3', wager: 0 }); bad(s, { type: 'FINAL_WAGER', unit: 'u2', wager: 401 }); bad(s, { type: 'FINAL_WAGER', unit: 'u2', wager: -1 });
  s = ok(s, { type: 'FINAL_WAGER', unit: 'u2', wager: 400 });
  bad(s, { type: 'FINAL_WAGER', unit: 'u2', wager: 0 });
  assert.equal(s.phase, 'final-wager');
  s = ok(s, { type: 'FINAL_WAGER', unit: 'u1', wager: 600 });
  assert.equal(s.phase, 'final-clue');
  s = ok(s, { type: 'FINAL_JUDGING' });
  assert.deepEqual(s.fin.order, ['u2', 'u1']);
  s = ok(s, { type: 'FINAL_JUDGE', correct: true });   // u2 +400
  s = ok(s, { type: 'FINAL_JUDGE', correct: false });  // u1 -600
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.units.map((u) => u.score), [400, 800, 0, -200]);
  assert.deepEqual(E.winners(s), ['u2']);
});
test('final: the host can start without a late wager (it counts as 0); with nobody positive the game ends', () => {
  let s = toFinal([500, 500]);
  s = ok(s, { type: 'FINAL_WAGER', unit: 'u1', wager: 500 }); s = ok(s, { type: 'FINAL_FORCE' });
  assert.equal(s.phase, 'final-clue'); assert.equal(s.fin.wagers.u2, 0);
  assert.equal(toFinal([0, -100]).phase, 'over');
});
test('ties are winners together', () => assert.deepEqual(E.winners({ units: [{ id: 'a', score: 5 }, { id: 'b', score: 5 }, { id: 'c', score: 1 }] }), ['a', 'b']));

test('undo steps back exactly one move; adjust fixes a score; end ends', () => {
  let s = mk();
  bad(s, { type: 'UNDO' });
  const picked = ok(s, { type: 'PICK', col: plainCell(s)[0], row: plainCell(s)[1] });
  const back = ok(picked, { type: 'UNDO' });
  assert.deepEqual({ ...back, prev: null }, { ...s, prev: null }); bad(back, { type: 'UNDO' });
  s = ok(s, { type: 'ADJUST', unit: 'u2', delta: -150 }); assert.equal(s.units[1].score, -150);
  bad(s, { type: 'ADJUST', unit: 'zz', delta: 5 }); bad(s, { type: 'ADJUST', unit: 'u1', delta: 0 });
  s = ok(s, { type: 'END' }); assert.equal(s.phase, 'over'); bad(s, { type: 'END' });
});

test('simulated games: random play always reaches the end, scores add up, and no view leaks an answer early', () => {
  const answers = new Set([...starter.categories.flatMap((c) => c.clues.map((x) => x.a)), ...starter.finals.map((f) => f.a)]);
  for (let seed = 1; seed <= 40; seed++) {
    const rng = E.mulberry32(seed * 7);
    let s = mk({ n: 2 + (seed % 4), rounds: seed % 2 ? 2 : 1, seed });
    for (let step = 0; step < 4000 && s.phase !== 'over'; step++) {
      for (const role of ['player', 'screen']) {
        const v = JSON.stringify(E.viewOf(s, role, 'u1'));
        const open = s.cur && !s.cur.revealed;
        if (open) assert.ok(![...answers].some((a) => v.includes(`"${a}"`)) || s.phase === 'final-judge', `seed ${seed}: ${role} saw an answer in ${s.phase}`);
        assert.ok(!/"q":"/.test(JSON.stringify(E.viewOf(s, role).board)), 'board cells carry no clue text');
      }
      const pick = (arr) => arr[Math.floor(rng() * arr.length)];
      const u = s.units.map((x) => x.id);
      const moves = {
        board: () => { const cells = s.boards[s.round].flatMap((c, ci) => c.cells.map((x, ri) => (x.used ? null : { type: 'PICK', col: ci, row: ri }))).filter(Boolean); return pick(cells); },
        'dd-wager': () => ({ type: 'DD_WAGER', wager: E.wagerRange(s, s.control).min }),
        clue: () => (s.cur.buzzed ? { type: 'JUDGE', correct: rng() < 0.6 } : s.cur.open ? (rng() < 0.8 ? { type: 'BUZZ', unit: pick(u) } : { type: 'REVEAL' }) : { type: 'OPEN' }),
        reveal: () => ({ type: 'NEXT' }),
        'final-wager': () => ({ type: 'FINAL_WAGER', unit: s.fin.waiting?.[0] ?? s.fin.eligible.find((x) => !(x in s.fin.wagers)), wager: 0 }),
        'final-clue': () => ({ type: 'FINAL_JUDGING' }),
        'final-judge': () => ({ type: 'FINAL_JUDGE', correct: rng() < 0.5 }),
      };
      const r = E.play(s, moves[s.phase]());
      if (!r.error) s = r.state;
      else if (s.phase === 'clue' && s.cur.open) s = E.play(s, { type: 'REVEAL' }).state ?? s;
    }
    assert.equal(s.phase, 'over', `seed ${seed} finished`);
  }
});

test('views: the host sees only the current answer; players see it after the reveal; the question of a wager clue waits for the wager', () => {
  let s = pickPlain(mk());
  const cell = s.boards[0][s.cur.col].cells[s.cur.row];
  assert.equal(E.viewOf(s, 'host').cur.a, cell.a);
  assert.equal(E.viewOf(s, 'local').cur.a, cell.a);
  for (const r of ['player', 'screen']) { assert.equal(E.viewOf(s, r).cur.a, null); assert.equal(E.viewOf(s, r).cur.q, cell.q); }
  s = ok(s, { type: 'REVEAL' });
  assert.equal(E.viewOf(s, 'player').cur.a, cell.a);
  const hv = JSON.stringify(E.viewOf(mk(), 'host'));
  const g = mk(); const all = g.boards.flat().flatMap((c) => c.cells.flatMap((x) => [x.q, x.a]));
  assert.ok(!all.some((t) => hv.includes(JSON.stringify(t))), 'a fresh board view contains no clue or answer text');
  let d = mk(); d = ok(d, { type: 'PICK', col: ddCell(d)[0], row: ddCell(d)[1] });
  const dq = d.boards[0][d.cur.col].cells[d.cur.row];
  for (const r of ['host', 'player', 'screen']) assert.ok(!JSON.stringify(E.viewOf(d, r)).includes(JSON.stringify(dq.q)) && !JSON.stringify(E.viewOf(d, r)).includes(JSON.stringify(dq.a)), `${r} before the wager`);
});
test('views: a secret final wager reaches only its own unit, and nobody sees the others until judged', () => {
  let s = toFinal([900, 500, 300]);
  s = ok(s, { type: 'FINAL_WAGER', unit: 'u1', wager: 777 });
  assert.equal(E.viewOf(s, 'player', 'u1').final.mine, 777);
  for (const [role, unit] of [['player', 'u2'], ['screen', null], ['host', null]]) assert.ok(!JSON.stringify(E.viewOf(s, role, unit)).includes('777'), `${role} sees the wager`);
  s = ok(s, { type: 'FINAL_WAGER', unit: 'u2', wager: 123 }); s = ok(s, { type: 'FINAL_WAGER', unit: 'u3', wager: 11 });
  assert.equal(E.viewOf(s, 'player', 'u2').final.q, E.viewOf(s, 'player', 'u2').final.q);
  const clue = s.finalClue;
  assert.equal(E.viewOf(s, 'player', 'u2').final.a, null); assert.equal(E.viewOf(s, 'host').final.a, clue.a);
  s = ok(s, { type: 'FINAL_JUDGING' });
  const hv = JSON.stringify(E.viewOf(s, 'host')); // lowest first: u3 wagered 11, others stay hidden
  assert.ok(hv.includes('11') && !hv.includes('"wager":123') && !hv.includes('777'));
  assert.equal(E.viewOf(s, 'player', 'u1').final.nextWager, 11);
});

// ---- approved 2026-12-10 and oss-logic-check scenarios -------------------------------------------
test('final wager validation: -100, 1.5, NaN, "50" and score+1 are refused and change nothing', () => {
  const s = toFinal([1000, 400]);
  const before = JSON.stringify(s);
  for (const wager of [-100, 1.5, NaN, '50', 1001]) {
    bad(s, { type: 'FINAL_WAGER', unit: 'u1', wager });
    assert.equal(JSON.stringify(s), before);
  }
  assert.equal(ok(s, { type: 'FINAL_WAGER', unit: 'u1', wager: 1000 }).fin.wagers.u1, 1000, 'the whole score is allowed');
});
test('no winner: everyone at $0 or less after round 2 ends the game with no winner', () => {
  const s = toFinal([0, -100, -400]);
  assert.equal(s.phase, 'over');
  assert.deepEqual(E.winners(s), []);
  assert.deepEqual(E.viewOf(s, 'player').winners, []);
  assert.deepEqual(E.winners({ units: [{ id: 'a', score: 0 }, { id: 'b', score: 0 }] }), [], 'a tie at $0 is still no winner');
});
test('no winner: two players at 1000 who both wager it all and both miss end at 0', () => {
  let s = toFinal([1000, 1000]);
  s = ok(s, { type: 'FINAL_WAGER', unit: 'u1', wager: 1000 });
  s = ok(s, { type: 'FINAL_WAGER', unit: 'u2', wager: 1000 });
  s = ok(s, { type: 'FINAL_JUDGING' });
  s = ok(s, { type: 'FINAL_JUDGE', correct: false });
  s = ok(s, { type: 'FINAL_JUDGE', correct: false });
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.units.map((u) => u.score), [0, 0]);
  assert.deepEqual(E.winners(s), []);
});
test('round 2: two players tied for the lowest score give control to the earlier seat', () => {
  // The last tile of round 1 is done, with u2 and u3 tied for the lowest score.
  let t = mk({ n: 3 });
  t.boards[0].forEach((c) => c.cells.forEach((x) => { x.used = true; }));
  t.units = [{ id: 'u1', name: 'Unit 1', score: 800 }, { id: 'u2', name: 'Unit 2', score: -200 }, { id: 'u3', name: 'Unit 3', score: -200 }];
  t.control = 'u1';
  t = ok({ ...t, phase: 'reveal', cur: { col: 0, row: 0, value: 0, dd: false, wager: null, open: false, buzzed: null, locked: [], revealed: true, history: [] } }, { type: 'NEXT' });
  assert.equal(t.round, 1);
  assert.equal(t.control, 'u2', 'the earlier seat of the two lowest');
});
test('wager clue with a score of -400 in round 1: the range is $5 to $1,000', () => {
  let s = mk({ n: 2 });
  s.units[0].score = -400;
  const [col, row] = ddCell(s);
  s = ok(s, { type: 'PICK', col, row });
  assert.equal(s.phase, 'dd-wager');
  assert.deepEqual(E.wagerRange(s, 'u1'), { min: 5, max: 1000 });
  bad(s, { type: 'DD_WAGER', wager: 4 });
  bad(s, { type: 'DD_WAGER', wager: 1001 });
  assert.equal(ok(s, { type: 'DD_WAGER', wager: 1000 }).cur.wager, 1000);
});
test('Host override of a final wager: allowed after it is locked and before judging, and public on every screen', () => {
  let s = toFinal([1000, 400]);
  s = ok(s, { type: 'FINAL_WAGER', unit: 'u1', wager: 200 });
  bad(s, { type: 'FINAL_WAGER', unit: 'u1', wager: 300 }, 'a normal wager stays locked');
  s = ok(s, { type: 'FINAL_WAGER', unit: 'u1', wager: 300, override: true });
  assert.equal(s.fin.wagers.u1, 300);
  bad(s, { type: 'FINAL_WAGER', unit: 'u1', wager: 1001, override: true });
  // u2 is still choosing; every player and the TV see the override, but not u2's secret wager.
  for (const [role, unit] of [['player', 'u2'], ['screen', null], ['player', 'u1']]) {
    assert.deepEqual(E.viewOf(s, role, unit).final.overrides, [{ unit: 'u1', wager: 300 }]);
  }
  s = ok(s, { type: 'FINAL_WAGER', unit: 'u2', wager: 100 });
  assert.equal(s.phase, 'final-clue');
  assert.equal(E.viewOf(s, 'player', 'u1').final.mine, 300);
  s = ok(s, { type: 'FINAL_WAGER', unit: 'u2', wager: 50, override: true });
  assert.equal(s.phase, 'final-clue', 'an override during the clue keeps the phase');
  assert.deepEqual(E.viewOf(s, 'player', 'u1').final.overrides, [{ unit: 'u1', wager: 300 }, { unit: 'u2', wager: 50 }]);
  s = ok(s, { type: 'FINAL_JUDGING' });
  bad(s, { type: 'FINAL_WAGER', unit: 'u2', wager: 10, override: true }, 'no override once judging starts');
});
test('a final saved before overrides existed still views and plays', () => {
  let s = toFinal([1000, 400]);
  delete s.fin.overrides;
  assert.deepEqual(E.viewOf(s, 'player', 'u1').final.overrides, []);
  s = ok(s, { type: 'FINAL_WAGER', unit: 'u1', wager: 10, override: true });
  assert.deepEqual(s.fin.overrides, [{ unit: 'u1', wager: 10 }]);
});
