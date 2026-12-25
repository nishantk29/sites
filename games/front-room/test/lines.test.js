// Line by Line's rules, played through without a browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import { game, T, worth, cleanDrawing, CHOICES } from '../public/js/games/lines.js';
import { GROUPS } from '../public/js/games/lines-bank.js';

const seeded = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const players = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` }));
const line = [{ c: 0, w: 0, p: [10, 10, 500, 500, 900, 100] }];
const ok = (r) => { assert.equal(r.error, undefined, r.error); return r.state; };

function drawAll(s, rng, now) {
  for (const id of s.order) s = ok(game.act(s, { type: 'done', by: id, drawing: line }, { now, rng }));
  return s;
}

test('every group has enough wrong answers, and nothing is listed twice', () => {
  const all = Object.values(GROUPS).flat();
  assert.equal(new Set(all).size, all.length);
  for (const [name, items] of Object.entries(GROUPS)) assert.ok(items.length >= CHOICES, name);
});

test('a right answer is worth less the longer the drawing has run', () => {
  assert.equal(worth(0), 1000);
  assert.equal(worth(T.replay / 2), 650);
  assert.equal(worth(T.replay), 300);
  assert.equal(worth(T.replay + 1), 250);
});

test('a drawing that is too big or malformed is refused', () => {
  assert.deepEqual(cleanDrawing(line), line);
  assert.equal(cleanDrawing([{ c: 0, w: 0, p: [1, 2, 3] }]), null);
  assert.equal(cleanDrawing([{ c: 0, w: 0, p: [1, 2000] }]), null);
  assert.equal(cleanDrawing(Array.from({ length: 301 }, () => line[0])), null);
  assert.equal(cleanDrawing([{ c: 0, w: 0, p: Array.from({ length: 6002 }, () => 5) }]), null);
});

test('a whole game: everyone draws, every drawing is shown, the artist earns the average', () => {
  const rng = seeded();
  let now = 1000;
  let s = game.start({ players: players(4), settings: { rounds: 2 }, rng, now });
  assert.equal(s.phase, 'draw');
  assert.equal(new Set(Object.values(s.prompts)).size, 4, 'four different things to draw');

  for (let round = 1; round <= 2; round++) {
    s = drawAll(s, rng, now + 5000);
    assert.equal(s.until, now + 5000 + T.grace, 'the round moves on once everyone has handed in');
    now = s.until; s = game.tick(s, { now, rng });
    for (let i = 0; i < 4; i++) {
      assert.equal(s.phase, 'show');
      const { artist, choices, startsAt } = s.show;
      const truth = choices.indexOf(s.prompts[artist]);
      assert.ok(truth >= 0); assert.equal(choices.length, CHOICES);
      const before = { ...s.scores };
      const others = s.order.filter((id) => id !== artist);
      assert.match(game.act(s, { type: 'guess', by: others[0], pick: truth }, { now: startsAt - 1, rng }).error, /first line/);
      assert.match(game.act(s, { type: 'guess', by: artist, pick: truth }, { now: startsAt + 10, rng }).error, /yours/);
      s = ok(game.act(s, { type: 'guess', by: others[0], pick: truth }, { now: startsAt, rng }));               // 1000
      s = ok(game.act(s, { type: 'guess', by: others[1], pick: (truth + 1) % CHOICES }, { now: startsAt + 100, rng })); // wrong: 0
      assert.match(game.act(s, { type: 'guess', by: others[1], pick: truth }, { now: startsAt + 200, rng }).error, /already/);
      s = ok(game.act(s, { type: 'guess', by: others[2], pick: truth }, { now: startsAt + T.replay, rng }));    // 300
      assert.equal(s.until, startsAt + T.replay + T.grace);
      now = s.until; s = game.tick(s, { now, rng });
      assert.equal(s.phase, 'reveal');
      assert.equal(s.scores[others[0]] - before[others[0]], 1000);
      assert.equal(s.scores[others[1]] - before[others[1]], 0);
      assert.equal(s.scores[others[2]] - before[others[2]], 300);
      assert.equal(s.scores[artist] - before[artist], 430, 'the average of 1000, 0 and 300, to the nearest ten');
      now = s.until; s = game.tick(s, { now, rng });
    }
    if (round === 1) { assert.equal(s.phase, 'scores'); now = s.until; s = game.tick(s, { now, rng }); assert.equal(s.round, 2); }
  }
  assert.equal(s.phase, 'over');
  assert.ok(game.isOver(s));
  assert.equal(game.screen(s).best.ms, 0);
  assert.equal(game.screen(s).standings[0].place, 1);
});

test('nobody is sent the answer early, or someone else\'s thing to draw', () => {
  const rng = seeded(3);
  let s = game.start({ players: players(3), settings: {}, rng, now: 0 });
  const mine = game.view(s, 'p1');
  assert.equal(mine.prompt, s.prompts.p1);
  assert.ok(!JSON.stringify(mine).includes(s.prompts.p2));
  const tv = JSON.stringify(game.screen(s));
  for (const it of Object.values(s.prompts)) assert.ok(!tv.includes(JSON.stringify(it)), 'the TV never shows a thing to draw during drawing');
  s = drawAll(s, rng, 10);
  s = game.tick(s, { now: s.until, rng });
  const answer = s.prompts[s.show.artist];
  assert.equal(JSON.stringify(game.screen(s)).includes(JSON.stringify(answer)), false, 'the TV does not name it during the playback');
  const guesser = s.order.find((id) => id !== s.show.artist);
  const gv = game.view(s, guesser);
  assert.equal(gv.choices.length, CHOICES);
  assert.equal(gv.prompt, undefined);
  assert.equal(game.view(s, s.show.artist).choices, undefined, 'the artist is not asked');
  assert.deepEqual(game.view(s, 'nobody'), { watching: true });
  assert.equal(game.screen(s, { lean: true }).show.drawing, null);
});

test('one swap a round, an empty hand-in is refused, the clock ends drawing', () => {
  const rng = seeded(11);
  let s = game.start({ players: players(3), settings: { rounds: 1 }, rng, now: 0 });
  const first = s.prompts.p1;
  s = ok(game.act(s, { type: 'swap', by: 'p1' }, { now: 1, rng }));
  assert.notEqual(s.prompts.p1, first);
  assert.match(game.act(s, { type: 'swap', by: 'p1' }, { now: 2, rng }).error, /once/);
  assert.match(game.act(s, { type: 'done', by: 'p1', drawing: [] }, { now: 3, rng }).error, /Draw something/);
  s = ok(game.act(s, { type: 'done', by: 'p1', drawing: line }, { now: 4, rng }));
  s = ok(game.act(s, { type: 'done', by: 'p2', drawing: [], auto: true }, { now: 5, rng }));
  s = game.tick(s, { now: T.draw, rng });
  assert.equal(s.phase, 'show');
  assert.deepEqual(s.queue, ['p1'], 'only real drawings are shown');
  s = game.tick(s, { now: s.until, rng });
  assert.equal(s.show.artistPts, 0);
  s = game.tick(s, { now: s.until, rng });
  assert.equal(s.phase, 'over');
});

test('nobody drew: the round ends without a show', () => {
  const rng = seeded(5);
  let s = game.start({ players: players(2), settings: { rounds: 1 }, rng, now: 0 });
  s = game.tick(s, { now: T.draw, rng });
  assert.equal(s.phase, 'over');
});

test('someone can leave or join in the middle', () => {
  const rng = seeded(9);
  let s = game.start({ players: players(4), settings: { rounds: 1 }, rng, now: 0 });
  s = ok(game.join(s, { id: 'p9', name: 'Late' }, { now: 1000, rng }));
  assert.ok(s.prompts.p9, 'with time left, a late joiner draws too');
  s = drawAll(s, rng, 2000);
  s = game.tick(s, { now: s.until, rng });
  const waiting = s.queue[s.queue.length - 1];
  s = ok(game.leave(s, waiting, { now: s.show.startsAt }));
  assert.ok(!s.queue.includes(waiting) || s.queue.indexOf(waiting) <= s.at);
  assert.ok(!s.order.includes(waiting));
  const truth = s.show.choices.indexOf(s.prompts[s.show.artist]);
  for (const id of s.order) if (id !== s.show.artist) s = ok(game.act(s, { type: 'guess', by: id, pick: truth }, { now: s.show.startsAt + 50, rng }));
  s = game.tick(s, { now: s.until, rng });
  assert.equal(s.phase, 'reveal');
  // Down to one player: the game ends.
  for (const id of s.order.slice(1)) s = ok(game.leave(s, id, { now: 0 }));
  assert.equal(s.phase, 'over');
});

test('only the Host skips ahead', () => {
  const rng = seeded(2);
  const s = game.start({ players: players(2), settings: {}, rng, now: 0 });
  assert.match(game.act(s, { type: 'skip', by: 'p2', host: false }, { now: 1, rng }).error, /Host/);
  assert.equal(ok(game.act(s, { type: 'skip', by: 'p1', host: true }, { now: 1, rng })).phase, 'scores');
});
