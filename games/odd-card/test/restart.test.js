// The Host can restart a room at any time without making a new room: everyone returns to the lobby, players and settings stay.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRoom, reduce } from '../public/js/room.js';

const seeded = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const must = r => { assert.ok(r.ok, r.error); return r; };
const act = (room, id, msg, rng) => reduce(room, { playerId: id }, msg, rng);
function started(n = 4) {
  const rng = seeded(1), room = newRoom('ABCDEF', 'hk'), ids = [];
  for (let i = 0; i < n; i++) ids.push(must(reduce(room, {}, { type: 'join', name: `P${i}`, hostKey: i === 0 ? 'hk' : undefined }, rng)).data.playerId);
  must(act(room, ids[0], { type: 'settings', target: 7 }));
  must(act(room, ids[0], { type: 'start' }, rng));
  return { room, ids, host: ids[0], rng };
}

test('the Host can restart mid-game: back to the lobby, same players and settings, no game state', () => {
  const t = started();
  assert.notEqual(t.room.phase, 'lobby');
  must(act(t.room, t.host, { type: 'restart' }));
  assert.equal(t.room.phase, 'lobby');
  assert.equal(t.room.game, null);
  assert.equal(t.room.players.length, 4);
  assert.equal(t.room.settings.target, 7);
});
test('after a restart the Host can start a new game in the same room', () => {
  const t = started();
  must(act(t.room, t.host, { type: 'restart' }));
  must(act(t.room, t.host, { type: 'start' }, t.rng));
  assert.notEqual(t.room.phase, 'lobby');
  assert.ok(t.room.game);
});
test('only the Host can restart', () => {
  const t = started();
  assert.match(act(t.room, t.ids[1], { type: 'restart' }).error, /Host/);
  assert.notEqual(t.room.phase, 'lobby');
});
test('a room the Host ended stays ended: restart does not reopen it', () => {
  const t = started();
  must(act(t.room, t.host, { type: 'end' }));
  assert.match(act(t.room, t.host, { type: 'restart' }).error, /ended/);
});
