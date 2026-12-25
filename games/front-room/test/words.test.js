// Last Word's rules, played through without a browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import { game, T, PTS, MAX_CHARS, cleanEnding } from '../public/js/games/words.js';
import { OPENERS } from '../public/js/games/words-bank.js';

const seeded = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const players = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` }));
const ok = (r) => { assert.equal(r.error, undefined, r.error); return r.state; };
const begin = (n, rounds = 1, rng = seeded()) => ({ rng, s: game.start({ players: players(n), settings: { rounds }, rng, now: 0 }) });
const write = (s, by, text, now, rng) => ok(game.act(s, { type: 'done', by, text }, { now, rng }));
const writeAll = (s, texts, now, rng) => Object.entries(texts).reduce((st, [id, text]) => write(st, id, text, now, rng), s);
// Votes are given by the words picked, since the order on the TV is shuffled.
const vote = (s, by, text, now, rng) => ok(game.act(s, { type: 'vote', by, pick: s.lines.findIndex((l) => l.text === text) }, { now, rng }));
const next = (s, rng) => game.tick(s, { now: s.until, rng });

test('the openers are all different, short and plainly written', () => {
  assert.ok(OPENERS.length >= 90, `${OPENERS.length} openers`);
  assert.equal(new Set(OPENERS.map((o) => o.toLowerCase())).size, OPENERS.length);
  for (const o of OPENERS) { assert.ok(o.length <= 60, o); assert.doesNotMatch(o, /[\u2013\u2014!]|\s$/, o); }
});

test('what people type is tidied', () => {
  assert.equal(cleanEnding('  two \n  words '), 'two words');
  assert.equal(cleanEnding('a\u202Eb\u200B'), 'ab');
  assert.equal(cleanEnding(' \u200B '), '');
  assert.equal(cleanEnding({ text: 'x' }), '');
  const { s, rng } = begin(3);
  assert.match(game.act(s, { type: 'done', by: 'p1', text: '   ' }, { now: 1, rng }).error, /Type an ending/);
  assert.match(game.act(s, { type: 'done', by: 'p1', text: 'x'.repeat(MAX_CHARS + 1) }, { now: 1, rng }).error, /60/);
  assert.equal(write(s, 'p1', 'x'.repeat(MAX_CHARS), 1, rng).endings.p1.length, 60);
});

test('a whole game: three openers, no repeats, votes scored, the best line kept', () => {
  let { s, rng } = begin(4);
  const seen = new Set();
  for (let round = 1; round <= 3; round++) {
    assert.equal(s.phase, 'write'); assert.equal(s.round, round); assert.equal(s.rounds, 3);
    seen.add(s.opener);
    const t0 = s.until - T.write;
    s = writeAll(s, { p1: 'one', p2: 'two', p3: 'three', p4: 'four' }, t0 + 1000, rng);
    assert.equal(s.until, t0 + 1000 + T.grace, 'moves on once everyone has handed in');
    s = next(s, rng);
    assert.equal(s.phase, 'vote');
    const t1 = s.until - T.vote;
    s = vote(s, 'p2', 'one', t1 + 10, rng);
    s = vote(s, 'p3', 'one', t1 + 10, rng);
    s = vote(s, 'p4', 'two', t1 + 10, rng);
    assert.equal(s.until, t1 + T.vote);
    s = vote(s, 'p1', 'two', t1 + 20, rng);
    assert.equal(s.until, t1 + 20 + T.grace, 'moves on once everyone has picked');
    s = vote(s, 'p1', 'four', t1 + 30, rng); // a pick can change until the time is up
    s = next(s, rng);
    assert.equal(s.phase, 'reveal');
    assert.deepEqual(game.screen(s).reveal.lines.map((l) => l.votes), [2, 1, 1, 0]);
    s = next(s, rng);
  }
  assert.equal(seen.size, 3);
  assert.ok(game.isOver(s)); assert.equal(s.until, null);
  assert.deepEqual(s.scores, { p1: 3 * 400, p2: 3 * 150, p3: 3 * 50, p4: 3 * 100 });
  const tv = game.screen(s);
  assert.equal(tv.standings[0].id, 'p1');
  assert.deepEqual({ ending: tv.best.ending, by: tv.best.by, votes: tv.best.votes }, { ending: 'one', by: ['Player 1'], votes: 2 });
  assert.ok(seen.has(tv.best.opener));
  assert.equal(game.view(s, 'p1').place, 1);
});

test('1, 2 or 3 rounds means 3, 5 or 7 openers', () => {
  assert.deepEqual([1, 2, 3, undefined].map((r) => game.start({ players: players(3), settings: { rounds: r }, rng: seeded(), now: 0 }).rounds), [3, 5, 7, 5]);
});

test('a tie for the most votes pays every tied line and everyone who picked one', () => {
  let { s, rng } = begin(3);
  s = next(writeAll(s, { p1: 'one', p2: 'two', p3: 'three' }, 1, rng), rng);
  s = vote(vote(vote(s, 'p1', 'two', 2, rng), 'p2', 'one', 2, rng), 'p3', 'one', 2, rng);
  let r = next(s, rng);
  assert.deepEqual(r.scores, { p1: 2 * PTS.vote + PTS.best, p2: PTS.vote + PTS.taste, p3: PTS.taste });
  s = vote(s, 'p3', 'two', 3, rng); // now two has 2 and one has 1
  s = vote(s, 'p1', 'three', 3, rng); // one each, all tied
  r = next(s, rng);
  assert.deepEqual(r.scores, { p1: 350, p2: 350, p3: 350 });
  assert.equal(game.screen(r).reveal.lines.filter((l) => l.best).length, 3);
});

test('the same ending twice is one line with two authors, and neither can pick it', () => {
  let { s, rng } = begin(4);
  s = next(writeAll(s, { p1: 'Soggy, Biscuit!', p2: 'soggy biscuit', p3: 'other', p4: 'more' }, 1, rng), rng);
  assert.equal(s.lines.length, 3);
  const pick = s.lines.findIndex((l) => l.authors.length === 2);
  assert.equal(s.lines[pick].text, 'Soggy, Biscuit!');
  for (const id of ['p1', 'p2']) {
    assert.equal(game.view(s, id).mine, pick);
    assert.match(game.act(s, { type: 'vote', by: id, pick }, { now: 2, rng }).error, /yours/);
  }
  s = ok(game.act(s, { type: 'vote', by: 'p3', pick }, { now: 2, rng }));
  s = next(s, rng);
  assert.deepEqual([s.scores.p1, s.scores.p2, s.scores.p3], [300, 300, 50], 'both authors earn the full points');
  assert.deepEqual(game.screen(s).reveal.lines[0].by, ['Player 1', 'Player 2']);
});

test('endings that are only punctuation are not all the same line', () => {
  let { s, rng } = begin(3);
  s = next(writeAll(s, { p1: '???', p2: '...', p3: '???' }, 1, rng), rng);
  assert.equal(s.lines.length, 2);
});

test('nobody is told an ending early, or whose it is before the reveal', () => {
  let { s, rng } = begin(4);
  s = writeAll(s, { p1: 'alpha', p2: 'bravo', p3: 'charlie' }, 1, rng);
  assert.doesNotMatch(JSON.stringify(game.screen(s)), /alpha|bravo|charlie/);
  assert.deepEqual(game.screen(s).write.done, ['p1', 'p2', 'p3']);
  assert.match(JSON.stringify(game.view(s, 'p1')), /alpha/);
  assert.doesNotMatch(JSON.stringify(game.view(s, 'p1')), /bravo|charlie/);
  assert.doesNotMatch(JSON.stringify(game.view(s, 'p4')), /alpha|bravo|charlie/);
  s = next(s, rng);
  s = vote(s, 'p1', 'bravo', 2, rng);
  const tv = game.screen(s, { lean: true });
  assert.deepEqual(Object.keys(tv.vote).sort(), ['lines', 'ms', 'voted', 'voters']);
  assert.deepEqual([...tv.vote.lines].sort(), ['alpha', 'bravo', 'charlie'], 'text only, no names or votes');
  assert.equal(tv.vote.voted, 1);
  assert.deepEqual(game.view(s, 'p4'), { score: 0, mine: -1, pick: null });
  assert.deepEqual(game.view(s, 'nobody'), { watching: true });
  assert.equal(game.screen(next(s, rng)).reveal.lines[0].by[0], 'Player 2');
});

test('the lines are not in the order people sit', () => {
  const orders = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    let { s, rng } = begin(4, 1, seeded(seed * 1000));
    s = next(writeAll(s, { p1: 'a', p2: 'b', p3: 'c', p4: 'd' }, 1, rng), rng);
    orders.add(s.lines.map((l) => l.text).join(''));
  }
  assert.ok(orders.size > 4);
});

test('fewer than two endings: no vote and no points', () => {
  let { s, rng } = begin(3);
  s = next(write(s, 'p1', 'alone', 1, rng), rng);
  assert.equal(s.phase, 'reveal');
  assert.deepEqual(s.scores, { p1: 0, p2: 0, p3: 0 });
  assert.equal(game.screen(s).reveal.lines[0].best, false);
  s = next(next(s, rng), rng); // nobody writes anything
  assert.equal(s.phase, 'reveal');
  assert.deepEqual(game.screen(s).reveal.lines, []);
  s = next(next(next(s, rng), rng), rng);
  assert.ok(game.isOver(s));
  assert.equal(game.screen(s).best, undefined);
});

test('changing an ending makes the room wait again, and the old one counts until then', () => {
  let { s, rng } = begin(3);
  s = writeAll(s, { p1: 'first try', p2: 'two', p3: 'three' }, 1000, rng);
  s = ok(game.act(s, { type: 'edit', by: 'p1' }, { now: 1100, rng }));
  assert.equal(s.until, T.write);
  assert.deepEqual(game.view(s, 'p1'), { score: 0, ending: 'first try', done: false });
  assert.deepEqual(next(s, rng).lines.map((l) => l.text).sort(), ['first try', 'three', 'two']);
  s = write(s, 'p1', 'second try', 2000, rng);
  assert.equal(s.until, 2000 + T.grace);
  assert.ok(next(s, rng).lines.some((l) => l.text === 'second try'));
});

test('someone can join in the middle and plays from the next opener', () => {
  let { s, rng } = begin(3);
  s = ok(game.join(s, { id: 'p9', name: 'Late' }, { now: 10, rng }));
  assert.equal(game.view(s, 'p9').late, true);
  assert.match(game.act(s, { type: 'done', by: 'p9', text: 'hi' }, { now: 11, rng }).error, /next opener/);
  s = writeAll(s, { p1: 'one', p2: 'two', p3: 'three' }, 20, rng);
  assert.equal(s.until, 20 + T.grace, 'nobody waits for the late one');
  s = next(next(next(s, rng), rng), rng);
  assert.equal(s.round, 2);
  assert.equal(game.view(s, 'p9').late, undefined);
  write(s, 'p9', 'hello', s.until - 5000, rng);
});

test('someone can leave in the middle; with one player left the game is over', () => {
  let { s, rng } = begin(4);
  s = writeAll(s, { p1: 'one', p2: 'two', p3: 'three' }, 10, rng);
  s = ok(game.leave(s, 'p4', { now: 50, rng }));
  assert.equal(s.until, 50 + T.grace, 'the one everyone was waiting for has gone');
  s = next(s, rng);
  s = vote(vote(s, 'p1', 'two', s.until - 100, rng), 'p2', 'three', s.until - 100, rng);
  s = ok(game.leave(s, 'p3', { now: s.until - 50, rng }));
  assert.equal(s.lines.length, 3, 'their ending stays up');
  s = next(s, rng);
  assert.deepEqual(s.scores, { p1: 50, p2: 350 });
  assert.ok(game.screen(s).reveal.lines.some((l) => l.by[0] === 'Player 3'), 'and stays signed');
  s = ok(game.leave(s, 'p1', { now: 0, rng }));
  assert.ok(game.isOver(s));
});

test('only the Host skips ahead', () => {
  let { s, rng } = begin(3);
  s = writeAll(s, { p1: 'one', p2: 'two' }, 1, rng);
  assert.match(game.act(s, { type: 'skip', by: 'p2', host: false }, { now: 1, rng }).error, /Host/);
  const skip = () => { s = ok(game.act(s, { type: 'skip', by: 'p1', host: true }, { now: 1, rng })); return s.phase; };
  assert.deepEqual([skip(), skip(), skip()], ['vote', 'reveal', 'write']);
});
