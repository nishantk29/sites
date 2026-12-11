// The words a joiner meets are the shared ones (MSG in public/rooms/views.js, copied from packages/rooms).
import test from 'node:test';
import assert from 'node:assert/strict';
import { MSG } from '../public/rooms/views.js';
import { newRoom, reduce, viewForHost, viewForPlayer } from '../public/js/room.js';
import { FATAL } from '../public/js/error-screen.js';
import { MAX_PLAYERS } from '../public/js/engine.js';

test('a room refuses a joiner with the standard words: started, full, name taken', () => {
  const room = newRoom('ABCDEF', 'k');
  assert.ok(reduce(room, { anon: true }, { type: 'join', name: 'Ann' }).ok);
  assert.equal(reduce(room, { anon: true }, { type: 'join', name: 'ann' }).error, MSG.nameTaken);
  while (room.players.length < MAX_PLAYERS) reduce(room, { host: true }, { type: 'addPlayers', names: [`P${room.players.length}`] });
  assert.equal(reduce(room, { anon: true }, { type: 'join', name: 'Late' }).error, MSG.full);
  room.phase = 'dealt';
  assert.equal(reduce(room, { anon: true }, { type: 'join', name: 'Later' }).error, MSG.started);
});

test('the not-found page says what the join step says', () => {
  assert.equal(FATAL.noRoom('ZZZZZZ').line, MSG.notFound('ZZZZZZ'));
});

test('the Host’s name is in every view, with no name for an older room', () => {
  const room = newRoom('ABCDEF', 'k');
  assert.equal(viewForHost(room).hostName, null);
  room.hostName = 'Asha';
  const { data } = reduce(room, { anon: true }, { type: 'join', name: 'Ben' });
  assert.equal(viewForHost(room).hostName, 'Asha');
  assert.equal(viewForPlayer(room, data.playerId).hostName, 'Asha');
});
