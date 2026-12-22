// The seats layer on a tiny game, so its rules are tested apart from any real card game: highest card wins, two rounds.
// Round 1 starts with everyone setting one card aside at once (the "together" phase), then each plays one card in turn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { seatsRoom, GRACE_MS, READY_MS, strongSeed } from '../public/rooms/seats.js';
import { makeTable } from './seats-sim.mjs';

class InvalidMove extends Error {}
const deal = (n) => Array.from({ length: n }, (_, i) => [i * 10 + 1, i * 10 + 2, i * 10 + 3]);
const spec = {
  seats: 3,
  newGame: ({ names, seed }) => ({ names, seed, round: 1, phase: 'aside', turn: 0, hands: deal(names.length), aside: names.map(() => null), table: [], score: names.map(() => 0) }),
  apply(s, m) {
    const n = structuredClone(s), seats = n.names.length;
    if (m.type === 'next') { if (n.phase !== 'round') throw new InvalidMove('not yet'); return { ...n, round: 2, phase: 'play', turn: 0, hands: deal(seats), table: [] }; }
    const at = n.hands[n.turn].indexOf(m.card);
    if (at < 0) throw new InvalidMove('that is not your card');
    n.hands[n.turn].splice(at, 1);
    if (m.type === 'aside') {
      if (n.phase !== 'aside') throw new InvalidMove('too late');
      n.aside[n.turn] = m.card;
      n.turn += 1;
      if (n.turn === seats) { n.phase = 'play'; n.turn = 0; }
      return n;
    }
    if (n.phase !== 'play') throw new InvalidMove('not now');
    n.table.push(m.card);
    n.turn += 1;
    if (n.turn === seats) { n.score[seats - 1] += 1; n.phase = n.round === 2 ? 'over' : 'round'; n.turn = 0; }
    return n;
  },
  InvalidMove,
  moves: { aside: ['card'], play: ['card'] },
  open: ['play'],
  together: (s) => (s.phase === 'aside' ? `aside${s.round}` : null),
  chosen: (s, seat) => s.aside[seat] !== null,
  handOver: (s) => s.phase === 'round',
  nextHand: { type: 'next' },
  over: (s) => s.phase === 'over',
  computer: (s) => ({ type: s.phase === 'aside' ? 'aside' : 'play', card: s.hands[s.turn][0] }),
  fallback: (s) => ({ type: s.phase === 'aside' ? 'aside' : 'play', card: s.hands[s.turn][0] }),
  view: (s, seat) => ({ phase: s.phase, round: s.round, turn: s.turn, table: s.table, score: s.score, hand: seat === null ? [] : s.hands[seat] }),
};
const room = seatsRoom(spec);
const withTable = (name, fn) => test(name, async () => { const t = await makeTable(room); try { await fn(t); } finally { t.done(); } });
const move = (p, type, extra) => p.say({ type, step: p.view.game.step, ...extra });

async function seated(t, names) {
  const phones = [];
  for (const [i, n] of names.entries()) phones.push(await t.phone(n, i ? {} : { hostKey: 'key' }).connect());
  return phones;
}

withTable('one person can start; computers take the other seats and play by themselves', async (t) => {
  const [a] = await seated(t, ['Ana']);
  await a.say({ type: 'start' });
  assert.deepEqual(a.view.game.names, ['Ana', 'Ada', 'Bo']);
  assert.equal(a.view.game.seat, 0);
  assert.deepEqual(a.view.game.waiting, [0, 1, 2], 'everyone chooses at once');
  await t.wait(1000, [a]);
  assert.deepEqual(a.view.game.waiting, [0], 'the computers have chosen; only Ana is left');
  await move(a, 'aside', { card: 2 });
  assert.equal(a.view.game.table.phase, 'play');
  await move(a, 'play', { card: 1 });
  await t.wait(1000, [a]);
  assert.equal(a.view.game.table.table.length, 2, 'one computer card at a time');
  await t.wait(1000, [a]);
  assert.equal(a.view.game.table.phase, 'round');
});

withTable('illegal, out-of-turn and made-up moves are refused; repeats and stale moves change nothing', async (t) => {
  const [a, b, c] = await seated(t, ['Ana', 'Ben', 'Cat']);
  await a.say({ type: 'start' });
  await move(b, 'aside', { card: 1 });
  assert.match(b.last('error').error, /not your card/);
  await move(b, 'aside', { card: 11 });
  const queued = structuredClone(t.room.game);
  await move(b, 'aside', { card: 12 }); // changed their mind: too late, and not an error
  assert.deepEqual(t.room.game, queued);
  assert.equal(b.view.game.mine.card, 11);
  await move(a, 'aside', { card: 1 });
  await move(c, 'aside', { card: 21 });
  assert.equal(a.view.game.table.phase, 'play');
  await move(b, 'play', { card: 12 });
  assert.match(b.last('error').error, /not your turn/);
  const step = a.view.game.step;
  await a.say({ type: 'play', step, card: 2 });
  const after = structuredClone(t.room.game);
  await a.say({ type: 'play', step, card: 3 }); // the same tap sent twice, or an old screen
  assert.deepEqual(t.room.game, after);
  await b.say({ type: 'next', step: b.view.game.step });
  assert.match(b.last('error').error, /not a move/);
  await b.say({ type: 'play', step: b.view.game.step, card: 12, by: a.id, seat: 0 }); // cannot speak for someone else
  assert.deepEqual(t.room.game.s.table, [2, 12]);
});

withTable('a dropped phone keeps its seat; a computer plays for it after the grace period, and it takes over again', async (t) => {
  const [a, b] = await seated(t, ['Ana', 'Ben']);
  await a.say({ type: 'start' });
  await move(a, 'aside', { card: 1 });
  await b.drop();
  await t.wait(GRACE_MS - 1000, [a]);
  assert.ok(a.view.game.waiting.includes(1), 'still waiting for Ben');
  assert.equal(a.view.lobby.players[1].connected, false);
  await t.wait(2000, [a]);
  assert.equal(a.view.game.table.phase, 'play', 'a computer chose for Ben');
  await b.connect();
  assert.equal(b.view.game.seat, 1);
  await move(a, 'play', { card: 2 });
  await t.wait(60000, [a, b]);
  assert.deepEqual(a.view.game.waiting, [1], 'Ben is back, so nobody plays for him');
  await move(b, 'play', { card: b.view.game.table.hand[0] });
  assert.equal(t.room.game.s.table.length, 2);
});

withTable('a phone that goes silent without closing is noticed', async (t) => {
  const [a, b] = await seated(t, ['Ana', 'Ben']);
  await a.say({ type: 'start' });
  await move(a, 'aside', { card: 1 });
  await b.drop({ clean: false });
  await t.wait(90000, [a]);
  assert.equal(a.view.game.table.phase, 'play');
  assert.equal(a.view.lobby.players[1].connected, false);
});

withTable('a hidden page counts as away and comes back when it is shown', async (t) => {
  const [a, b] = await seated(t, ['Ana', 'Ben']);
  await b.say({ type: 'away', away: true });
  assert.equal(a.view.lobby.players[1].connected, false);
  await b.say({ type: 'away', away: false });
  assert.equal(a.view.lobby.players[1].connected, true);
});

withTable('the Host leaving does not stop the game: the next person here becomes Host, and the maker gets it back', async (t) => {
  const [a, b] = await seated(t, ['Ana', 'Ben']);
  await a.say({ type: 'start' });
  await a.drop();
  await t.wait(16000, [b]);
  assert.equal(b.view.me.host, true);
  await a.connect();
  assert.equal(a.view.me.host, true);
  await a.say({ type: 'leave' });
  assert.equal(b.view.me.host, true);
  assert.equal(b.view.game.seats[0], null, 'a computer has Ana’s seat');
  await move(b, 'aside', { card: 11 });
  await t.wait(2000, [b]);
  assert.equal(b.view.game.table.phase, 'play');
});

withTable('someone who joins mid-game takes a computer’s seat; a full table says so', async (t) => {
  const [a] = await seated(t, ['Ana']);
  await a.say({ type: 'start' });
  const b = await t.phone('Bo').connect(); // the name a computer already has
  assert.equal(b.view.game.seat, 1);
  assert.equal(new Set(b.view.game.names).size, 3, 'no two seats share a name');
  await t.phone('Cat').connect();
  const d = await t.phone('Dan').connect();
  assert.match(JSON.stringify(d.all()), /full/);
});

withTable('the next hand waits for everyone, or for the time limit once someone has tapped', async (t) => {
  const [a, b] = await seated(t, ['Ana', 'Ben']);
  await a.say({ type: 'start' });
  await move(a, 'aside', { card: 1 }); await move(b, 'aside', { card: 11 });
  await t.wait(1000, [a, b]);
  await move(a, 'play', { card: 2 }); await move(b, 'play', { card: 12 });
  await t.wait(1000, [a, b]);
  assert.equal(a.view.game.table.phase, 'round');
  await t.wait(120000, [a, b]);
  assert.equal(a.view.game.table.phase, 'round', 'nobody has tapped, so the scores stay up');
  await move(a, 'ready');
  assert.deepEqual(a.view.game.waiting, [1]);
  await t.wait(READY_MS + 1000, [a, b]);
  assert.equal(a.view.game.table.round, 2);
});

withTable('nothing runs, and nothing is billed, while nobody is here', async (t) => {
  const [a] = await seated(t, ['Ana']);
  await a.say({ type: 'start' });
  await a.drop();
  await t.wait(60000);
  const at = structuredClone(t.room.game);
  assert.equal(t.timer, null, 'no timer keeps the room in memory');
  await t.wait(3600_000);
  assert.deepEqual(t.room.game, at);
  await a.connect();
  assert.equal(a.view.game.seat, 0, 'the seat is still there an hour later');
  await a.drop();
  await t.wait(13 * 3600_000);
  assert.equal(t.store.size, 0, 'the room is deleted after 12 hours');
});

withTable('the room can sleep between moves and picks up where it was', async (t) => {
  const [a, b] = await seated(t, ['Ana', 'Ben']);
  await a.say({ type: 'start' });
  await move(a, 'aside', { card: 1 });
  await t.wait(5000, [a, b]);
  assert.equal(await t.hibernate(), true, 'no timer while waiting for a person');
  await b.drop();
  await t.hibernate();
  await t.wait(GRACE_MS + 1000, [a]);
  assert.equal(a.view.game.table.phase, 'play');
});

test('seeds are 128 random bits, never the same twice', () => {
  const r = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
  const a = strongSeed(r);
  assert.match(a, /^~[0-9a-f]{32}$/);
  assert.notEqual(a, strongSeed(r));
});
