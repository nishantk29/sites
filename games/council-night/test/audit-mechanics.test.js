// Mechanics audit (2026-12-10): a full table plus a late watcher can still Restart or Play again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newRoom, reduce } from '../public/js/room.js';

test('Restart and Play again with a full table and a late watcher: the watcher keeps watching, the game deals', () => {
  for (const type of ['restart', 'again']) {
    const room = newRoom('ABCDEF', 'HK'); const ids = [];
    for (let i = 0; i < 10; i++) ids.push(reduce(room, { anon: true }, { type: 'join', name: `P${i}`, hostKey: i === 0 ? 'HK' : undefined }).data.playerId);
    assert.ok(reduce(room, { playerId: ids[0] }, { type: 'start' }).ok);
    const late = reduce(room, { anon: true }, { type: 'join', name: 'Late' }).data.playerId;
    if (type === 'again') { room.phase = 'over'; assert.ok(reduce(room, { playerId: ids[0] }, { type: 'again' }).ok); assert.ok(reduce(room, { playerId: ids[0] }, { type: 'start' }).ok, 'the lobby can deal'); }
    else assert.ok(reduce(room, { playerId: ids[0] }, { type: 'restart' }).ok);
    assert.equal(room.players.find((p) => p.id === late).watch, true);
    assert.equal(room.game.order.length, 10);
  }
});
