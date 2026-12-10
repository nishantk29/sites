// The rules: roles, secrecy, turn order, drawing, voting, ties, the imposter's guess and points.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/js/engine.js';
import { WORDS, CATEGORIES } from '../public/js/words.js';

// mulberry32: a small seeded generator that behaves well on consecutive seeds
const rngFrom = (seed) => () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const people = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `Player${i + 1}` }));
const make = (n = 5, seed = 1, extra = {}) => E.createGame({ players: people(n), rng: rngFrom(seed), now: 0, ...extra }).state;
const must = (r) => { assert.ok(!r.error, r.error); return r.state; };
const line = [[100, 100], [300, 300], [500, 400]];

function toDraw(s, now = 0) { for (const p of s.players) s = must(E.act(s, { type: 'ready', by: p.id }, now)); return s; }
function playOut(s, now = 0) { // everyone draws one stroke each turn, until the vote
  while (s.phase === 'draw') s = must(E.act(s, { type: 'stroke', by: s.order[s.turn], points: line }, now));
  return s;
}
const voteAll = (s, pick) => { for (const p of s.players) if (s.phase === 'vote') s = must(E.act(s, { type: 'vote', by: p.id, target: pick(p.id, s) })); return s; };
const otherThan = (s, id) => s.players.find((p) => p.id !== id).id;
// a vote for a crew player who is not the voter (so the imposter is never the suspect on a unanimous table)
const crewOther = (s, id) => s.players.find((p) => p.id !== id && p.id !== s.imposter).id;

test('needs 4 to 10 players with distinct ids', () => {
  assert.match(E.createGame({ players: people(3) }).error, /at least 4/);
  assert.match(E.createGame({ players: people(11) }).error, /No more than 10/);
  assert.match(E.createGame({ players: [...people(4).slice(0, 3), { id: 'p1', name: 'x' }] }).error, /own id/);
  for (const n of [4, 7, 10]) assert.ok(make(n));
});

test('role assignment: exactly one imposter, chosen from the players, and the choice is spread over everyone', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 300; seed++) {
    const s = make(5, seed);
    assert.ok(s.players.some((p) => p.id === s.imposter));
    assert.equal(s.players.filter((p) => p.id === s.imposter).length, 1);
    seen.add(s.imposter);
  }
  assert.equal(seen.size, 5, 'every seat gets to be the imposter');
});

test('the word comes from the chosen category, or from any category when none is chosen', () => {
  for (const cat of CATEGORIES) { const s = make(4, 3, { settings: { category: cat } }); assert.equal(s.category, cat); assert.ok(WORDS[cat].includes(s.word)); }
  const cats = new Set(Array.from({ length: 200 }, (_, i) => make(4, i + 1).category));
  assert.ok(cats.size >= 8);
  assert.ok(CATEGORIES.includes(make(4, 1, { settings: { category: 'Nonsense' } }).category), 'an unknown category falls back to random');
});

test('settings are clamped to the allowed choices', () => {
  const s = make(4, 1, { settings: { turns: 9, seconds: 7 } });
  assert.deepEqual([s.settings.turns, s.settings.seconds], [E.DEFAULTS.turns, E.DEFAULTS.seconds]);
  const t = make(4, 1, { settings: { turns: 3, seconds: 45 } });
  assert.deepEqual([t.settings.turns, t.settings.seconds, t.order.length], [3, 45, 12]);
});

test('secrecy: the imposter never receives the word, and neither does a spectator, until the result', () => {
  for (let seed = 1; seed <= 60; seed++) {
    let s = make(6, seed);
    const check = () => {
      for (const p of s.players) {
        const v = E.viewFor(s, p.id), json = JSON.stringify(v);
        if (s.phase !== 'result') assert.ok(!('imposter' in v), 'the imposter is not named before the result');
        if (p.id === s.imposter && s.phase !== 'result') {
          assert.ok(!('word' in v), `imposter view has no word key (${s.phase})`);
          assert.ok(!json.includes(`"${s.word}"`), `imposter view leaks the word in ${s.phase}`);
          assert.equal(v.category, s.category);
          assert.equal(v.role, 'imposter');
        }
        if (p.id !== s.imposter) { assert.equal(v.word, s.word); assert.equal(v.role, 'crew'); }
      }
      const spectator = E.viewFor(s, null);
      if (s.phase !== 'result') assert.ok(!JSON.stringify(spectator).includes(`"${s.word}"`), `spectator view leaks the word in ${s.phase}`);
    };
    check();
    s = toDraw(s); check();
    s = playOut(s); check();
    // vote for a crew player so the imposter lives; then check the guess phase with a caught imposter on a second game
    s = voteAll(s, (id) => crewOther(s, id)); check();
    let g = playOut(toDraw(make(6, seed))); g = voteAll(g, (id) => (id === g.imposter ? otherThan(g, id) : g.imposter));
    assert.equal(g.phase, 'guess');
    for (const p of g.players) if (p.id === g.imposter) assert.ok(!JSON.stringify(E.viewFor(g, p.id)).includes(`"${g.word}"`), 'no word while guessing');
  }
});

test('the word is revealed to everyone once the result is in', () => {
  let s = playOut(toDraw(make(5, 9)));
  s = voteAll(s, (id) => crewOther(s, id));
  assert.equal(s.phase, 'result');
  for (const p of s.players) { const v = E.viewFor(s, p.id); assert.equal(v.word, s.word); assert.equal(v.imposter, s.imposter); }
  assert.equal(E.viewFor(s, null).word, s.word);
});

test('reveal: the game starts when every player has seen their role', () => {
  let s = make(4, 2);
  s = must(E.act(s, { type: 'ready', by: 'p1' }));
  assert.equal(s.phase, 'reveal');
  assert.match(E.act(s, { type: 'ready', by: 'zz' }).error, /not in this game/);
  for (const id of ['p2', 'p3', 'p4']) s = must(E.act(s, { type: 'ready', by: id }, 1000));
  assert.equal(s.phase, 'draw');
  assert.equal(s.deadline, 1000 + 20 * 1000);
  assert.match(E.act(s, { type: 'ready', by: 'p1' }).error, /already dealt/);
});

test('turn order: everyone draws exactly `turns` times, laps are complete, and nobody goes twice in a row', () => {
  for (const turns of [1, 2, 3]) for (const n of [4, 5, 10]) for (let seed = 1; seed <= 40; seed++) {
    const s = make(n, seed, { settings: { turns } });
    assert.equal(s.order.length, n * turns);
    for (let lap = 0; lap < turns; lap++) assert.equal(new Set(s.order.slice(lap * n, (lap + 1) * n)).size, n, 'each lap has everyone once');
    for (const p of s.players) assert.equal(s.order.filter((x) => x === p.id).length, turns);
    for (let i = 1; i < s.order.length; i++) assert.notEqual(s.order[i], s.order[i - 1]);
  }
});

test('only the player whose turn it is can draw, and the game moves to the vote after the last turn', () => {
  let s = toDraw(make(4, 5));
  const cur = s.order[0], other = s.players.find((p) => p.id !== cur).id;
  assert.match(E.act(s, { type: 'stroke', by: other, points: line }, 1000).error, /not your turn/);
  while (s.phase === 'draw') s = must(E.act(s, { type: 'stroke', by: s.order[s.turn], points: line }, 1000));
  assert.equal(s.phase, 'vote');
  assert.equal(s.marks.length, 8);
  assert.deepEqual(s.marks.map((m) => m.n), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.match(E.act(s, { type: 'stroke', by: 'p1', points: line }).error, /over/);
});

test('a stroke must be one line of points inside the board; a sticker needs a known shape and a spot', () => {
  const s = toDraw(make(4, 5)), by = s.order[0];
  for (const bad of [null, [], [[1, 1]], [[1, 1], [2000, 3]], [[1, 1], ['a', 2]], [[1, 1], [-5, 2]], [[1, 1], 'x']]) assert.ok(E.act(s, { type: 'stroke', by, points: bad }, 1).error, JSON.stringify(bad));
  const big = Array.from({ length: 900 }, (_, i) => [i % 1000, 50]);
  assert.equal(must(E.act(s, { type: 'stroke', by, points: big }, 1)).marks[0].points.length, E.MAX_POINTS);
  assert.equal(must(E.act(s, { type: 'stroke', by, points: [[1.4, 2.6], [10, 10]] }, 1)).marks[0].points[0].join(), '1,3');
  assert.ok(E.act(s, { type: 'shape', by, shape: 'dragon', x: 5, y: 5 }, 1).error);
  assert.ok(E.act(s, { type: 'shape', by, shape: 'star', x: 5000, y: 5 }, 1).error);
  const m = must(E.act(s, { type: 'shape', by, shape: 'heart', x: 500, y: 250, size: 'large' }, 1)).marks[0];
  assert.deepEqual([m.kind, m.shape, m.size], ['shape', 'heart', 240]);
  assert.equal(must(E.act(s, { type: 'shape', by, shape: 'heart', x: 1, y: 1, size: 'huge' }, 1)).marks[0].size, 150, 'unknown size falls back to medium');
});

test('the turn timer: a stroke just after time still counts, a late one does not, and a timeout skips the turn', () => {
  const s = toDraw(make(4, 5), 0); // deadline 20000
  const by = s.order[0];
  assert.ok(E.act(s, { type: 'stroke', by, points: line }, 20000 + E.GRACE_MS).state);
  assert.match(E.act(s, { type: 'stroke', by, points: line }, 20000 + E.GRACE_MS + 1).error, /Time ran out/);
  assert.match(E.act(s, { type: 'timeout', by: 'p1' }, 19999).error, /still time/);
  const t = must(E.act(s, { type: 'timeout', by: 'p3' }, 20000));
  assert.deepEqual([t.marks[0].kind, t.marks[0].by, t.turn], ['skip', by, 1]);
  assert.equal(t.deadline, 40000, 'the next turn gets a fresh timer');
});

test('one phone: with autoStart off the next turn waits for Begin, and the timer starts then', () => {
  let s = toDraw(make(4, 5, { autoStart: false }), 0);
  assert.equal(s.waiting, true); assert.equal(s.deadline, null);
  const by = s.order[0];
  assert.match(E.act(s, { type: 'stroke', by, points: line }, 1).error, /not started/);
  assert.match(E.act(s, { type: 'begin', by: s.order[1] }, 1).error, /not your turn/);
  s = must(E.act(s, { type: 'begin', by }, 5000));
  assert.deepEqual([s.waiting, s.deadline], [false, 25000]);
  s = must(E.act(s, { type: 'stroke', by, points: line }, 6000));
  assert.equal(s.waiting, true);
});

test('act never changes the state it was given', () => {
  const s = toDraw(make(4, 5)); const copy = structuredClone(s);
  E.act(s, { type: 'stroke', by: s.order[0], points: line }, 1);
  assert.deepEqual(s, copy);
});

test('vote tally: most votes names the suspect; a tie names nobody; no votes names nobody', () => {
  const ids = ['a', 'b', 'c', 'd'];
  assert.deepEqual(E.tally({ a: 'b', c: 'b', d: 'a' }, ids), { counts: { a: 1, b: 2, c: 0, d: 0 }, top: ['b'], suspect: 'b', tie: false });
  const tie = E.tally({ a: 'b', b: 'a', c: 'b', d: 'a' }, ids);
  assert.deepEqual([tie.top, tie.suspect, tie.tie], [['a', 'b'], null, true]);
  assert.deepEqual([E.tally({}, ids).suspect, E.tally({}, ids).tie], [null, false]);
  assert.equal(E.tally({ a: 'zzz' }, ids).suspect, null, 'a vote for a stranger counts for nobody');
});

test('voting rules: not before the vote, not for yourself, not for a stranger, only once', () => {
  let s = toDraw(make(4, 5));
  assert.match(E.act(s, { type: 'vote', by: 'p1', target: 'p2' }).error, /not time/);
  s = playOut(s);
  assert.match(E.act(s, { type: 'vote', by: 'p1', target: 'p1' }).error, /yourself/);
  assert.match(E.act(s, { type: 'vote', by: 'p1', target: 'nobody' }).error, /Pick a player/);
  s = must(E.act(s, { type: 'vote', by: 'p1', target: 'p2' }));
  assert.match(E.act(s, { type: 'vote', by: 'p1', target: 'p3' }).error, /already voted/);
  assert.deepEqual(E.viewFor(s, 'p1').voted, ['p1']);
  assert.equal(E.viewFor(s, 'p3').myVote, null);
  assert.equal(E.viewFor(s, 'p1').myVote, 'p2');
  assert.ok(!('votes' in E.viewFor(s, 'p3')), 'who voted for whom stays hidden during the vote');
});

test('a tie, or the wrong player, lets the imposter escape (imposter +3)', () => {
  let s = playOut(toDraw(make(5, 11)));
  const imp = s.imposter, crew = s.players.filter((p) => p.id !== imp).map((p) => p.id);
  // crew all vote for crew[0] (who votes for crew[1]); the imposter votes for crew[0]
  s = voteAll(s, (id) => (id === crew[0] ? crew[1] : crew[0]));
  assert.equal(s.phase, 'result');
  assert.equal(s.result.outcome, 'escaped'); assert.equal(s.result.winner, 'imposter');
  assert.equal(s.result.points[imp], 3);
  assert.ok(crew.every((id) => s.result.points[id] === 0));

  let t = playOut(toDraw(make(4, 11)));
  const ti = t.imposter, c = t.players.filter((p) => p.id !== ti).map((p) => p.id);
  // 4 players: split votes 2 v 2 between the imposter and a crew player -> tie
  const votes = { [c[0]]: ti, [c[1]]: c[2], [c[2]]: ti, [ti]: c[2] };
  t = voteAll(t, (id) => votes[id]);
  assert.equal(t.tally.tie, true);
  assert.equal(t.result.outcome, 'escaped');
  assert.equal(t.result.points[c[0]], 1, 'a crew player who named the imposter still earns 1');
  assert.equal(t.result.points[c[1]], 0);
  assert.equal(t.result.points[ti], 3);
});

test('caught imposter: a wrong guess (or a skipped one) gives the crew the win', () => {
  const caught = () => { let s = playOut(toDraw(make(5, 21))); return voteAll(s, (id) => (id === s.imposter ? otherThan(s, id) : s.imposter)); };
  let s = caught();
  assert.equal(s.phase, 'guess'); assert.equal(s.tally.suspect, s.imposter);
  assert.match(E.act(s, { type: 'guess', by: otherThan(s, s.imposter), text: s.word }).error, /Only the imposter/);
  const wrong = must(E.act(s, { type: 'guess', by: s.imposter, text: 'Definitely not it' }));
  assert.equal(wrong.phase, 'result');
  assert.deepEqual([wrong.result.outcome, wrong.result.winner], ['caught', 'crew']);
  for (const p of wrong.players) assert.equal(wrong.result.points[p.id], p.id === wrong.imposter ? 0 : 3, 'crew get 2 for the win and 1 for the right vote');
  const skipped = must(E.act(s, { type: 'guess', by: s.imposter, text: '' }));
  assert.equal(skipped.result.winner, 'crew');
});

test('caught imposter who guesses the word wins it back (imposter +2)', () => {
  let s = playOut(toDraw(make(5, 21))); s = voteAll(s, (id) => (id === s.imposter ? otherThan(s, id) : s.imposter));
  const won = must(E.act(s, { type: 'guess', by: s.imposter, text: `  ${s.word.toUpperCase()}  ` }));
  assert.deepEqual([won.result.outcome, won.result.winner], ['guessed', 'imposter']);
  assert.equal(won.result.points[won.imposter], 2);
  assert.ok(won.players.filter((p) => p.id !== won.imposter).every((p) => won.result.points[p.id] === 1), 'crew still earn the vote point');
  assert.deepEqual(won.guess, { text: s.word.toUpperCase(), correct: true });
  assert.match(E.act(won, { type: 'guess', by: won.imposter, text: 'again' }).error, /Nobody is guessing/);
});

test('guess matching is forgiving about case, spaces, punctuation, plurals and one typo in a long word', () => {
  const yes = [['Ice cream', 'icecream'], ['Ice cream', 'ICE-CREAM!'], ['Elephant', 'elephants'], ['Elephant', 'elephnt'], ['Hot air balloon', 'hot air baloon'], ['Yo-yo', 'yoyo'], ['Taco', 'tacos'], ['Pizza', ' pizza ']];
  for (const [w, g] of yes) assert.ok(E.guessMatches(w, g), `${g} should match ${w}`);
  const no = [['Pizza', 'pasta'], ['Owl', 'owls and bats'], ['Owl', 'ow'], ['Crab', 'cab'], ['Elephant', 'giraffe'], ['Piano', ''], ['Piano', '   '], ['Chess', 'chef']];
  for (const [w, g] of no) assert.ok(!E.guessMatches(w, g), `${g} should not match ${w}`);
});

test('the result says why: a vote nobody cast is not a wrong vote', () => {
  assert.match(E.outcomeReason('escaped', E.tally({}, ['p1', 'p2', 'p3'])), /Nobody voted/);
  assert.match(E.outcomeReason('escaped', E.tally({ p1: 'p2', p2: 'p1' }, ['p1', 'p2', 'p3'])), /tied/);
  assert.match(E.outcomeReason('escaped', E.tally({ p1: 'p2', p3: 'p2' }, ['p1', 'p2', 'p3'])), /wrong player/);
  assert.match(E.outcomeReason('caught', null), /guess was wrong/);
});

test('the Host can move a stuck table along (force) in each phase', () => {
  let s = make(4, 3);
  s = must(E.act(s, { type: 'force' }, 100)); assert.equal(s.phase, 'draw');
  assert.match(E.act(s, { type: 'force' }).error, /Nothing is stuck/);
  s = playOut(s);
  s = must(E.act(s, { type: 'vote', by: 'p1', target: 'p2' }));
  s = must(E.act(s, { type: 'force' }));
  assert.ok(['guess', 'result'].includes(s.phase));
  assert.equal(s.tally.counts.p2, 1);
  if (s.phase === 'guess') { s = must(E.act(s, { type: 'force' })); assert.equal(s.result.winner, 'crew'); }
  assert.equal(must(E.act(playOut(toDraw(make(4, 3))), { type: 'force' })).result.outcome, 'escaped', 'no votes at all names nobody');
});

test('points always add up: the crew win gives every crew player at least 2', () => {
  for (let seed = 1; seed <= 50; seed++) {
    let s = playOut(toDraw(make(7, seed)));
    s = voteAll(s, (id) => (id === s.imposter ? otherThan(s, id) : s.imposter));
    s = must(E.act(s, { type: 'guess', by: s.imposter, text: 'nope' }));
    assert.ok(s.players.filter((p) => p.id !== s.imposter).every((p) => s.result.points[p.id] === 3));
    assert.equal(s.result.points[s.imposter], 0);
  }
});

test('describeMark puts every mark into words', () => {
  assert.equal(E.describeMark({ kind: 'skip' }), 'ran out of time and added nothing');
  assert.equal(E.describeMark({ kind: 'shape', shape: 'star', x: 100, y: 100, size: 150 }), 'placed a medium star sticker near the top left');
  assert.equal(E.describeMark({ kind: 'shape', shape: 'heart', x: 500, y: 500, size: 90 }), 'placed a small heart sticker near the center');
  assert.equal(E.describeMark({ kind: 'shape', shape: 'cross', x: 900, y: 500, size: 240 }), 'placed a large cross sticker near the middle right');
  assert.equal(E.describeMark({ kind: 'stroke', points: [[100, 100], [900, 900]] }), 'drew a line from the top left to the bottom right');
  assert.equal(E.describeMark({ kind: 'stroke', points: [[500, 100], [520, 130]] }), 'drew a short squiggle near the top middle');
  assert.equal(E.describeMark({ kind: 'stroke', points: [[100, 500], [300, 100], [300, 900], [100, 500]] }), 'drew a loop around the middle left');
});

// ---- approved 2026-12-10 ---------------------------------------------------------------------
test('zero votes cast: nobody is caught, and the imposter wins the round (+3)', () => {
  const s = must(E.act(playOut(toDraw(make(5, 9))), { type: 'force' }));
  assert.equal(s.tally.suspect, null);
  assert.deepEqual(s.tally.top, []);
  assert.equal(s.result.outcome, 'escaped');
  assert.equal(s.result.winner, 'imposter');
  assert.equal(s.result.points[s.imposter], 3);
  for (const p of s.players) if (p.id !== s.imposter) assert.equal(s.result.points[p.id], 0);
  assert.equal(E.outcomeReason(s.result.outcome, s.tally), 'Nobody voted, so nobody was caught.');
});

test('turn order with 3 laps and 4 players: everyone draws 3 times, nobody twice in a row, over many seeds', () => {
  const ids = ['a', 'b', 'c', 'd'];
  for (let seed = 1; seed <= 500; seed++) {
    const order = E.turnOrder(ids, 3, rngFrom(seed));
    assert.equal(order.length, 12);
    for (const id of ids) assert.equal(order.filter((x) => x === id).length, 3, `seed ${seed}`);
    for (let i = 1; i < order.length; i++) assert.notEqual(order[i], order[i - 1], `seed ${seed} at ${i}`);
    for (let lap = 0; lap < 3; lap++) assert.deepEqual([...order.slice(lap * 4, lap * 4 + 4)].sort(), ids, 'every lap is complete');
  }
});

test('the game target: first to 5 by default, other choices kept, anything else falls back to 5', () => {
  assert.equal(E.DEFAULTS.target, 5);
  assert.equal(make(5, 1).settings.target, 5);
  assert.equal(make(5, 1, { settings: { target: 10 } }).settings.target, 10);
  assert.equal(make(5, 1, { settings: { target: 4 } }).settings.target, 5);
  assert.equal(E.targetOf({}), 5, 'a game saved before the target plays to 5');
  assert.equal(E.targetOf(undefined), 5);
});

test('first to 5: the game ends after the round in which someone reaches the target', () => {
  const ids = ['a', 'b', 'c', 'd'];
  assert.deepEqual(E.gameResult({ a: 4, b: 3 }, ids, 5), { over: false, winners: [], top: 4 });
  assert.deepEqual(E.gameResult({ a: 5, b: 3 }, ids, 5), { over: true, winners: ['a'], top: 5 });
  assert.deepEqual(E.gameResult({ a: 6, b: 7, c: 2 }, ids, 5), { over: true, winners: ['b'], top: 7 }, 'two past the target: the higher score wins');
  assert.deepEqual(E.gameResult({ a: 6, b: 6, c: 2 }, ids, 5), { over: true, winners: ['a', 'b'], top: 6 }, 'equal highest scores share the win');
  assert.deepEqual(E.gameResult({}, ids, 5), { over: false, winners: [], top: 0 });
  // Played out: the crew wins three rounds at +2 (+1 for naming the imposter) and someone crosses 5 in round 2.
  let scores = {};
  let rounds = 0;
  for (let seed = 1; !E.gameResult(scores, ids.map((_, i) => `p${i + 1}`), 5).over; seed++) {
    let s = playOut(toDraw(make(4, seed)));
    s = voteAll(s, (id, st) => (id === st.imposter ? crewOther(st, id) : st.imposter));
    s = must(E.act(s, { type: 'guess', by: s.imposter, text: 'not the word at all' }));
    for (const [id, n] of Object.entries(s.result.points)) scores[id] = (scores[id] || 0) + n;
    rounds += 1;
    assert.ok(rounds < 10);
  }
  assert.ok(rounds <= 2);
});
