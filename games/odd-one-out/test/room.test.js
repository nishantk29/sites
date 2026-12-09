import test from 'node:test';
import assert from 'node:assert/strict';
import { newRoom, reduce, viewFor, broadcastPlan, socketsToDrop } from '../public/js/room.js';
import { roundOf } from '../public/js/engine.js';

const rng = (() => { let s = 5; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; })();
const opts = (now = 1000) => ({ rng, now });

function lobby(n = 3) {
  const room = newRoom('ABCDEF', 'hostkey');
  const ids = [reduce(room, {}, { type: 'join', name: 'Host', hostKey: 'hostkey' }, opts()).data.playerId];
  for (let i = 1; i < n; i++) ids.push(reduce(room, {}, { type: 'join', name: `P${i}` }, opts()).data.playerId);
  return { room, ids };
}
const as = (room, id, msg, now = 1000) => reduce(room, { playerId: id }, msg, opts(now));

test('joining: names are trimmed and unique, the host key makes the host, the room holds 12', () => {
  const { room } = lobby(2);
  assert.equal(room.players[0].host, true); assert.equal(room.players[1].host, false);
  assert.ok(reduce(room, {}, { type: 'join', name: 'p1' }, opts()).error, 'case-insensitive duplicate');
  assert.ok(reduce(room, {}, { type: 'join', name: '   ' }, opts()).error);
  assert.ok(reduce(room, {}, { type: 'join', name: 'X', hostKey: 'wrong' }, opts()).error);
  for (let i = 0; i < 10; i++) assert.ok(reduce(room, {}, { type: 'join', name: `Q${i}` }, opts()).ok);
  assert.ok(reduce(room, {}, { type: 'join', name: 'Late' }, opts()).error, 'room is full at 12');
});

test('the host rejoining with the key gets a fresh token and the same seat', () => {
  const { room, ids } = lobby(2); const before = room.players[0].token;
  const r = reduce(room, {}, { type: 'join', name: 'Host', hostKey: 'hostkey' }, opts());
  assert.equal(r.data.playerId, ids[0]); assert.notEqual(r.data.token, before);
});

test('only the host starts, with at least two players, and nobody joins after the start', () => {
  const solo = newRoom('ABCDEF', 'k'); const h = reduce(solo, {}, { type: 'join', name: 'Host', hostKey: 'k' }, opts()).data.playerId;
  assert.ok(as(solo, h, { type: 'start' }).error);
  const { room, ids } = lobby(3);
  assert.ok(as(room, ids[1], { type: 'start' }).error);
  assert.ok(as(room, ids[0], { type: 'settings', rounds: 5 }).ok); assert.equal(room.settings.rounds, 5);
  assert.ok(as(room, ids[1], { type: 'settings', rounds: 9 }).error);
  assert.ok(as(room, ids[0], { type: 'start' }).ok); assert.equal(room.game.rounds.length, 5);
  assert.ok(reduce(room, {}, { type: 'join', name: 'Late' }, opts()).error);
});

test('speed is measured by the server from the moment the round opened', () => {
  const { room, ids } = lobby(2); as(room, ids[0], { type: 'start' }, 5000);
  const odd = roundOf(room.game).odd;
  as(room, ids[1], { type: 'answer', pick: odd }, 5750); as(room, ids[0], { type: 'answer', pick: odd }, 6400);
  assert.equal(room.game.answers[ids[1]].ms, 750); assert.equal(room.game.answers[ids[0]].ms, 1400);
  as(room, ids[0], { type: 'finish' });
  as(room, ids[0], { type: 'next' }, 9000); assert.equal(room.game.startedAt, 9000, 'the next round restarts the clock');
});

test('a whole round online: answer, reasons and likes, score, next, final, play again', () => {
  const { room, ids } = lobby(3); const [host, a, b] = ids;
  as(room, host, { type: 'settings', rounds: 1 }); as(room, host, { type: 'start' }, 0);
  const odd = roundOf(room.game).odd;
  as(room, host, { type: 'answer', pick: odd }, 300); as(room, a, { type: 'answer', pick: (odd + 1) % 4 }, 100);
  assert.equal(room.game.phase, 'pick'); assert.ok(as(room, a, { type: 'reveal' }).error, 'only the host reveals');
  assert.ok(as(room, host, { type: 'reveal' }).ok); assert.equal(room.game.phase, 'discuss');
  assert.ok(as(room, a, { type: 'reason', text: 'it has a different number of legs' }).ok); assert.ok(as(room, b, { type: 'reason', text: 'meh' }).ok);
  const keyA = room.game.reasons[a].key; assert.ok(as(room, host, { type: 'like', key: keyA }).ok); assert.ok(as(room, b, { type: 'like', key: keyA }).ok);
  assert.ok(as(room, a, { type: 'finish' }).error); assert.ok(as(room, host, { type: 'finish' }).ok);
  const rows = Object.fromEntries(room.game.last.rows.map((r) => [r.id, r]));
  assert.equal(rows[host].points, 4); assert.equal(rows[a].points, 2); assert.equal(rows[a].best, true); assert.equal(rows[b].points, 0);
  assert.ok(as(room, host, { type: 'next' }).ok); assert.equal(room.game.phase, 'final');
  assert.ok(as(room, host, { type: 'again' }).ok); assert.equal(room.phase, 'lobby'); assert.equal(room.game, null);
});

test('secrecy: before the reveal a phone sees the items and its own pick, never the odd one, others\' picks or reasons', () => {
  const { room, ids } = lobby(3); as(room, ids[0], { type: 'start' });
  const odd = roundOf(room.game).odd; as(room, ids[1], { type: 'answer', pick: odd });
  const v = viewFor(room, { playerId: ids[2] }); const text = JSON.stringify(v);
  assert.equal(v.game.phase, 'pick'); assert.equal(v.game.items.length, 4);
  for (const k of ['odd', 'why', 'picks', 'reasons', 'last']) assert.ok(!(k in v.game), k);
  assert.equal(v.game.myPick, null); assert.deepEqual(v.game.answered, [ids[1]]);
  assert.ok(!text.includes('"token"') && !text.includes('hostkey'), 'no tokens or host key');
  assert.equal(viewFor(room, { playerId: ids[1] }).game.myPick, odd);
  const solo = viewFor(room, {}); assert.equal(solo.game, null, 'a socket that has not joined sees no game');
});

test('after the reveal: reasons come without authors and likes show only my own', () => {
  const { room, ids } = lobby(3); as(room, ids[0], { type: 'start' });
  as(room, ids[0], { type: 'reveal' }); as(room, ids[1], { type: 'reason', text: 'why one' }); as(room, ids[2], { type: 'reason', text: 'why two' });
  as(room, ids[0], { type: 'like', key: room.game.reasons[ids[1]].key });
  const v = viewFor(room, { playerId: ids[0] }).game; assert.equal(v.phase, 'discuss'); assert.equal(typeof v.odd, 'number');
  assert.equal(v.reasons.length, 2); for (const r of v.reasons) assert.deepEqual(Object.keys(r).sort(), ['key', 'liked', 'mine', 'text']);
  assert.equal(v.reasons.find((r) => r.text === 'why one').liked, true);
  const other = viewFor(room, { playerId: ids[2] }).game; assert.ok(other.reasons.find((r) => r.mine).text === 'why two');
  assert.ok(other.reasons.every((r) => !r.liked));
});

test('removing players: host only, lobby only, never the host', () => {
  const { room, ids } = lobby(3);
  assert.ok(as(room, ids[1], { type: 'kick', id: ids[2] }).error); assert.ok(as(room, ids[0], { type: 'kick', id: ids[0] }).error);
  assert.ok(as(room, ids[0], { type: 'kick', id: ids[2] }).ok); assert.equal(room.players.length, 2);
  as(room, ids[0], { type: 'start' }); assert.ok(as(room, ids[0], { type: 'kick', id: ids[1] }).error);
});

test('moves before joining or before the start are refused', () => {
  const { room, ids } = lobby(2);
  assert.ok(reduce(room, {}, { type: 'answer', pick: 0 }, opts()).error);
  assert.ok(as(room, ids[0], { type: 'answer', pick: 0 }).error);
  assert.ok(as(room, ids[0], { type: 'bogus' }).error);
});

test('broadcast goes to joined players only; a removed player\'s sockets are dropped', () => {
  const { room, ids } = lobby(2);
  const plan = broadcastPlan(room, [{ ws: 'a', playerId: ids[0] }, { ws: 'b' }], new Set([ids[0]]));
  assert.equal(plan.length, 1); assert.equal(plan[0].msgs[0].me.id, ids[0]);
  assert.deepEqual(socketsToDrop([{ ws: 'a', playerId: 'p2' }, { ws: 'b', playerId: 'p3' }], 'p2'), ['a']);
});
