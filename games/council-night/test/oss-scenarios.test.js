// Edge cases from the open-source code check (sites-audit 2026-12-10, oss-logic-check.md), compared against the most
// used online version of this game: the rebalanced deck keeps 16 cards in play, chaos after a veto with an empty pile,
// and a chaos-enacted Decree never gives a power or skips the win check. Also the knowledge list order (RULES.md R2).
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRoom, reduce, viewForPlayer } from '../public/js/room.js';
import { act } from './kit/logged.mjs';

const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const must = (r) => { assert.ok(r.ok, r.error); return r; };
const HK = 'HOSTKEY-oss';

function started(n, { house = {}, seed = 1 } = {}) {
  const rng = seeded(seed); const room = newRoom('ABCDEF', HK); const ids = [];
  for (let i = 0; i < n; i++) ids.push(must(reduce(room, {}, { type: 'join', name: `P${i}`, hostKey: i === 0 ? HK : undefined }, rng)).data.playerId);
  const host = ids[0];
  if (Object.keys(house).length) must(act(room, host, { type: 'house', house }));
  must(act(room, host, { type: 'start' }, rng));
  must(act(room, host, { type: 'skipReveal' }));
  return { room, ids, host, rng, get g() { return room.game; } };
}
const nominable = (t) => viewForPlayer(t.room, t.host).game.alive.find((id) => id !== t.g.speaker && !viewForPlayer(t.room, t.host).game.ineligible.includes(id));
const voters = (t) => t.ids.filter((id) => t.g.alive[id] || t.g.exiled[id]);
function vote(t, aye) {
  must(act(t.room, t.g.speaker, { type: 'nominate', id: nominable(t) }, t.rng));
  for (const id of voters(t)) if (t.room.phase === 'vote') must(act(t.room, id, { type: 'vote', aye: typeof aye === 'function' ? aye() : aye }, t.rng));
}

test('rebalanced 6-player game: pile + discards + hand + policies on the board (less the pre-placed Decree) is always 16', () => {
  let reshuffled = 0;
  for (let seed = 1; seed <= 25; seed++) {
    const t = started(6, { house: { rebalance: true }, seed });
    assert.equal(t.g.decree, 1, 'one Decree starts on the board');
    const total = () => t.g.deck.length + t.g.discard.length + t.g.hand.length + t.g.reform + t.g.decree - 1;
    for (let step = 0; step < 200 && t.room.phase !== 'over'; step++) {
      assert.equal(total(), 16, `seed ${seed}, step ${step}, phase ${t.room.phase}`);
      if (t.room.phase === 'nominate') vote(t, () => t.rng() < 0.6);
      else if (t.room.phase === 'legislate') must(act(t.room, t.host, { type: 'skip' }, t.rng)); // a random discard, then a random enact
      else if (t.room.phase === 'power') must(act(t.room, t.host, { type: 'skip' }, t.rng));
      else assert.fail(`unexpected phase ${t.room.phase}`);
    }
    assert.equal(total(), 16);
    reshuffled += t.g.reshuffles;
  }
  assert.ok(reshuffled > 0, 'some games went through a reshuffle');
});

test('chaos after a veto with 0 cards in the pile: the discards are shuffled in first, the top one is enacted, and 3 or more are left', () => {
  const t = started(5, { seed: 3 });
  t.g.decree = 5; t.g.tracker = 2;
  vote(t, true);
  assert.equal(t.room.phase, 'legislate');
  // Empty the pile into the discards, all Reforms so the chaos policy can't end the game on a sixth Decree.
  t.g.discard = Array(t.g.deck.length + t.g.discard.length).fill('R'); t.g.deck = [];
  must(act(t.room, t.g.speaker, { type: 'discard', i: 0 }, t.rng));
  must(act(t.room, t.g.nominee, { type: 'veto' }, t.rng));
  const reformBefore = t.g.reform; const shuffles = t.g.reshuffles;
  must(act(t.room, t.g.speaker, { type: 'vetoReply', accept: true }, t.rng));
  assert.ok(t.g.reshuffles > shuffles, 'the pile was rebuilt before the chaos draw');
  assert.equal(t.g.reform, reformBefore + 1, 'the top policy was enacted');
  assert.equal(t.g.tracker, 0);
  assert.equal(t.room.phase, 'nominate');
  assert.ok(t.g.deck.length >= 3, `pile has ${t.g.deck.length}`);
});

test('a chaos-enacted Decree that is the sixth: the Syndicate win, with no power phase', () => {
  const t = started(7, { seed: 4 });
  t.g.decree = 5; t.g.tracker = 2; t.g.deck.unshift('D');
  vote(t, false);
  assert.equal(t.room.phase, 'over');
  assert.equal(t.g.winner, 'cabal'); assert.equal(t.g.reason, 'decrees');
  assert.equal(t.g.power, null);
});

test('a chaos-enacted Decree on an Execution slot: no power, and the next Speaker comes in rotation', () => {
  const t = started(5, { seed: 5 });
  t.g.decree = 3; t.g.tracker = 2; t.g.deck.unshift('D');
  const order = t.g.order; const was = t.g.speaker;
  vote(t, false);
  assert.equal(t.g.decree, 4, 'slot 4 is an Execution at 5 players');
  assert.equal(t.room.phase, 'nominate');
  assert.equal(t.g.power, null);
  assert.equal(t.g.speaker, order[(order.indexOf(was) + 1) % order.length]);
  for (const id of t.ids) assert.equal(t.g.alive[id], true, 'nobody was executed');
});

test('RULES.md R2: a knowledge list follows the seat order (roles are dealt at random, so the order gives nothing away)', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const t = started(7, { seed });
    for (const id of t.ids) {
      const sees = viewForPlayer(t.room, id).me.sees.map((k) => k.id);
      const seatOrder = t.g.order.filter((x) => sees.includes(x));
      assert.deepEqual(sees, seatOrder, `seed ${seed}`);
    }
  }
});
