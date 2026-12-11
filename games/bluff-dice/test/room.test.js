// Bluff Dice in a room: each phone sees only its own cup, moves go through the rules, and people can come and go.
import assert from 'node:assert/strict';
import test from 'node:test';
import { room, leaveGame } from '../public/js/room.js';

const seq = (...values) => { let i = 0; return () => values[i++ % values.length]; };

function seated(n = 3) {
  const r = room.newRoom('ABCDEF', 'key');
  const ids = [];
  for (let i = 0; i < n; i++) {
    const out = room.reduce(r, {}, { type: 'join', name: `P${i}`, hostKey: i === 0 ? 'key' : undefined }, 0, seq(0.3));
    ids.push(out.data.playerId);
  }
  return { r, ids, all: new Set(ids) };
}

function started(n = 3) {
  const t = seated(n);
  const out = room.reduce(t.r, { playerId: t.ids[0], connected: t.all }, { type: 'start' }, 0, seq(0.1, 0.5, 0.9, 0.2, 0.7));
  assert.equal(out.ok, true);
  return t;
}

const say = (t, id, msg) => room.reduce(t.r, { playerId: id, connected: t.all }, msg, 0, seq(0.4, 0.6));
const look = (t, id) => room.viewFor(t.r, { playerId: id }, t.all, 0);

test('a phone sees its own dice and only the count of everyone else’s', () => {
  const t = started();
  const v = look(t, t.ids[1]);
  assert.deepEqual(v.game.mine, t.r.game.dice[t.ids[1]]);
  assert.equal(v.game.counts[t.ids[0]], 5);
  assert.equal(JSON.stringify(v).includes('"dice"'), false);
  assert.equal(v.game.cups, null);
  assert.equal(v.lobby.roundWord, 'game');
});

test('only the player whose turn it is can bid or call, and bids must raise', () => {
  const t = started();
  const turn = t.r.game.turn;
  const other = t.ids.find((id) => id !== turn);
  assert.match(say(t, other, { type: 'bid', qty: 1, face: 2 }).error, /not your turn/);
  assert.equal(say(t, turn, { type: 'bid', qty: 2, face: 3 }).ok, true);
  const next = t.r.game.turn;
  assert.match(say(t, next, { type: 'bid', qty: 2, face: 2 }).error, /Bid higher than the last bid/);
  assert.equal(say(t, next, { type: 'call' }).ok, true);
  assert.equal(t.r.game.phase, 'reveal');
  // Once liar is called, every cup is on every phone.
  assert.ok(look(t, t.ids[0]).game.reveal.cups[t.ids[2]].length === 5);
});

test('the last cup standing wins the game and a point; a second Continue changes nothing', () => {
  const t = started(2);
  const g = t.r.game;
  const [a, b] = t.ids;
  g.dice[a] = [1]; g.dice[b] = [2];
  g.turn = a; g.bid = null;
  assert.equal(say(t, a, { type: 'bid', qty: 2, face: 6 }).ok, true);
  assert.equal(say(t, b, { type: 'call' }).ok, true); // only one six with ones wild: the bid is short
  assert.equal(say(t, b, { type: 'continue' }).ok, true);
  assert.equal(t.r.game.phase, 'done');
  assert.equal(t.r.game.winnerId, b);
  assert.equal(t.r.scores[b], 1);
  assert.equal(say(t, a, { type: 'continue' }).ok, true);
  assert.equal(t.r.scores[b], 1);
  const v = look(t, a);
  assert.equal(v.over, true);
  assert.deepEqual(v.game.cups[b], [2]);
});

test('someone joining mid-game watches and is dealt in at the next game', () => {
  const t = started(2);
  const late = room.reduce(t.r, {}, { type: 'join', name: 'Late' }, 0, seq(0.2)).data;
  assert.equal(late.waiting, true);
  const v = look(t, late.playerId);
  assert.equal(v.game.mine, null);
  assert.match(say({ ...t, all: new Set([...t.all, late.playerId]) }, late.playerId, { type: 'call' }).error, /next game/);
  t.r.game.phase = 'done';
  assert.equal(say(t, t.ids[0], { type: 'start' }).ok, true);
  assert.equal(t.r.game.players.length, 3);
});

test('a player who leaves mid-game drops their cup and play moves on', () => {
  const t = started(3);
  const turn = t.r.game.turn;
  assert.equal(say(t, turn, { type: 'leave' }).ok, true);
  assert.equal(t.r.game.dice[turn].length, 0);
  assert.notEqual(t.r.game.turn, turn);
  assert.equal(t.r.game.phase, 'bid');
  const rest = t.ids.filter((id) => id !== turn);
  assert.equal(say(t, rest[0], { type: 'leave' }).ok, true);
  assert.equal(t.r.game.phase, 'done');
  assert.equal(t.r.game.winnerId, rest[1]);  assert.equal(t.r.scores[rest[1]], 1, 'the last cup left scores the win');
});

test('a leaver’s open bid is withdrawn, since nobody can count their cup', () => {
  const t = started(3);
  const g = t.r.game;
  const bidder = g.turn;
  say(t, bidder, { type: 'bid', qty: 3, face: 4 });
  const { state } = leaveGame(t.r.game, bidder);
  assert.equal(state.bid, null);
});

test('the room holds two to six players', () => {
  const t = seated(6);
  assert.match(room.reduce(t.r, {}, { type: 'join', name: 'Seventh' }, 0, seq(0.5)).error, /full/);
  assert.equal(room.reduce(t.r, { playerId: t.ids[0], connected: t.all }, { type: 'start' }, 0, seq(0.1, 0.5, 0.9, 0.2, 0.7)).ok, true);
  assert.equal(t.r.game.players.length, 6);
  assert.ok(t.ids.every((id) => t.r.game.dice[id].length === 5));
  const two = seated(1);
  assert.match(room.reduce(two.r, { playerId: two.ids[0], connected: two.all }, { type: 'start' }, 0, seq(0.5)).error, /at least 2/);
});

test('Calza in a room: only the player to move, shows every cup, and the caller gains or loses a die', () => {
  const t = started(3);
  const g = t.r.game;
  const [a, b, c] = t.ids;
  g.dice[a] = [2, 2]; g.dice[b] = [5, 3]; g.dice[c] = [5, 1];
  g.turn = a; g.bid = null;
  assert.match(say(t, a, { type: 'calza' }).error, /first bid/);
  assert.equal(say(t, a, { type: 'bid', qty: 1, face: 5 }).ok, true);
  assert.match(say(t, c, { type: 'calza' }).error, /not your turn/);
  const turn = t.r.game.turn;
  const res = say(t, turn, { type: 'calza' });
  assert.equal(res.ok, true);
  assert.equal(t.r.game.phase, 'reveal');
  const v = look(t, a).game;
  assert.equal(v.reveal.kind, 'calza');
  assert.ok(v.reveal.cups[b].length === 2);
  say(t, turn, { type: 'continue' });
  assert.equal(t.r.game.phase, 'bid');
  assert.equal(t.r.game.turn, turn, 'the caller opens the next round');
});

test('a palifico round reaches every phone, and a bid that changes the locked face is refused', () => {
  const t = started(3);
  const g = t.r.game;
  const [a, b, c] = t.ids;
  g.dice[a] = [2, 2]; g.dice[b] = [3, 3]; g.dice[c] = [5, 5];
  g.turn = c; g.bid = null; g.palifico = null; g.palificoUsed = [];
  assert.equal(say(t, c, { type: 'bid', qty: 2, face: 5 }).ok, true);
  assert.equal(say(t, a, { type: 'call' }).ok, true); // two fives: right, so a loses a die and drops to one
  assert.equal(say(t, a, { type: 'continue' }).ok, true);
  assert.equal(t.r.game.palifico, a);
  assert.equal(look(t, b).game.palifico, a);
  assert.equal(t.r.game.turn, a);
  assert.equal(say(t, a, { type: 'bid', qty: 1, face: 4 }).ok, true);
  assert.match(say(t, t.r.game.turn, { type: 'bid', qty: 2, face: 6 }).error, /higher/);
  assert.equal(say(t, t.r.game.turn, { type: 'bid', qty: 2, face: 4 }).ok, true);
});

test('a room saved before palifico existed still plays', () => {
  const t = started(2);
  delete t.r.game.palifico;
  delete t.r.game.palificoUsed;
  const turn = t.r.game.turn;
  const other = t.ids.find((id) => id !== turn);
  assert.equal(say(t, turn, { type: 'bid', qty: 1, face: 2 }).ok, true);
  assert.equal(say(t, other, { type: 'call' }).ok, true);
  assert.equal(say(t, other, { type: 'continue' }).ok, true);
});
