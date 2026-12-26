// The room around the games: who hosts, which game runs, the clock, and what a TV may be told.
import assert from 'node:assert/strict';
import test from 'node:test';
import { room, GAMES, GAME_LIST } from '../public/js/room.js';
import { CATALOG } from '../public/js/games/catalog.js';

const open = (names) => {
  const r = room.newRoom('ABCDEF', 'key');
  const connected = new Set();
  const ids = names.map((name) => { const d = room.reduce(r, { connected }, { type: 'join', name }, 1000).data; connected.add(d.playerId); return d.playerId; });
  const say = (i, msg, now = 2000) => room.reduce(r, { playerId: ids[i], connected }, msg, now);
  return { r, ids, connected, say };
};

test('the TV makes the room, so the first phone in is the Host', () => {
  const { r, say } = open(['Mira', 'Theo', 'Ana']);
  assert.deepEqual(r.players.map((p) => !!p.host), [true, false, false]);
  assert.ok(say(1, { type: 'start' }).error, 'only the Host starts');
});

test('the menu and the rules list the same games', () => {
  assert.deepEqual(CATALOG.map((g) => g.id).sort(), Object.keys(GAMES).sort());
  for (const g of GAME_LIST) assert.ok(g.min >= 2 && g.max <= 8, g.id);
});

test('the Host picks the game and its length; a game that needs three will not start with two', () => {
  const { r, say } = open(['Mira', 'Theo']);
  assert.ok(say(0, { type: 'settings', settings: { game: 'chess' } }).error);
  assert.ok(!say(0, { type: 'settings', settings: { game: 'words', rounds: 9 } }).error);
  assert.deepEqual(r.settings, { game: 'words', rounds: 3 });
  assert.match(say(0, { type: 'start' }).error, /at least 3/);
  say(0, { type: 'settings', settings: { game: 'lines' } });
  assert.ok(!say(0, { type: 'start' }).error);
  assert.equal(r.game.id, 'lines');
});

for (const id of Object.keys(GAMES)) {
  test(`${id}: the clock alone carries a game to its end, and a TV is never told a secret`, () => {
    const { r, ids, connected, say } = open(['Mira', 'Theo', 'Ana']);
    say(0, { type: 'settings', settings: { game: id, rounds: 1 } });
    assert.ok(!say(0, { type: 'start' }).error);
    assert.equal(room.deadline(r), r.game.until);
    assert.equal(room.tick(r, r.game.until - 1), false, 'not before time');
    let steps = 0;
    while (!GAMES[id].isOver(r.game) && steps++ < 200) {
      const before = r.game.n;
      const tv = room.screenFor(r, connected, r.game.until);
      const phone = room.viewFor(r, { playerId: ids[1] }, connected, r.game.until);
      assert.equal(tv.me, null, 'a TV has no seat');
      assert.ok(tv.game && phone.game);
      assert.ok(room.tick(r, r.game.until), 'the clock moves it on');
      assert.ok(r.game.n > before, 'every move is numbered');
    }
    assert.ok(GAMES[id].isOver(r.game), `over after ${steps} steps`);
    assert.equal(room.deadline(r), null, 'nothing left to wait for');
  });
}
