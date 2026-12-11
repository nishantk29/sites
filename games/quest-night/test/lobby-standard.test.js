// The standard host, join and lobby (docs/design-standard.md): the room's own words are the shared MSG strings, and a guest can leave.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRoom, reduce } from '../public/js/room.js';
import { MSG, startNote } from '../public/rooms/views.js';
import { FATAL } from '../public/js/error-screen.js';
import { setupState } from '../public/js/setup.js';

const join = (room, name, hostKey) => reduce(room, {}, { type: 'join', name, hostKey });

test('join errors use the shared messages', () => {
  const room = newRoom('ABCDEF', 'hk');
  assert.equal(join(room, '   ').error, MSG.name);
  join(room, 'Asha', 'hk');
  assert.equal(join(room, 'asha').error, MSG.nameTaken);
  for (let i = 0; i < 9; i++) assert.ok(join(room, `P${i}`).ok);
  assert.equal(join(room, 'Late').error, MSG.full);
});

test('the not-found screen and the Players step say what every room game says', () => {
  assert.equal(FATAL.noRoom('ZZZZZZ').line, MSG.notFound('ZZZZZZ'));
  const view = { players: [{ id: 'p0', name: 'A', host: true }], settings: {}, mode: { play: 'phone' } };
  assert.equal(setupState(view, []).problems[0].text, startNote({ count: 1, min: 5, max: 10, isHost: true }));
});

test('a guest leaves from the lobby and the seat is freed; the Host cannot, and nobody leaves mid-game', () => {
  const room = newRoom('ABCDEF', 'hk');
  const host = join(room, 'A', 'hk').data.playerId;
  const ids = ['B', 'C', 'D', 'E'].map((n) => join(room, n).data.playerId);
  assert.ok(reduce(room, { playerId: ids[0] }, { type: 'leave' }).ok);
  assert.equal(room.players.some((p) => p.id === ids[0]), false);
  assert.ok(reduce(room, { playerId: host }, { type: 'leave' }).error, 'the Host closes the room instead');
  join(room, 'F');
  assert.ok(reduce(room, { playerId: host }, { type: 'start' }).ok);
  assert.ok(reduce(room, { playerId: ids[1] }, { type: 'leave' }).error);
});
