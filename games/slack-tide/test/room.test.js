import assert from 'node:assert/strict';
import test from 'node:test';
import { room, screenView } from '../public/js/room.js';
import { legalMoves } from '../public/js/engine.js';

const rng = () => 0.42;
const make = () => room.newRoom('ABCDEF', 'key');
// The TV makes the room, so no phone brings the host key.
const join = (r, name) => room.reduce(r, { connected: new Set() }, { type: 'join', name }, 0, rng).data.playerId;
const all = (r) => new Set(r.players.map((p) => p.id));
const act = (r, id, msg, now = 1000) => room.reduce(r, { playerId: id, connected: all(r) }, msg, now, rng);

function table(people = 2, seats) {
  const r = make();
  const ids = ['Mira', 'Theo', 'Ana', 'Jun'].slice(0, people).map((n) => join(r, n));
  room.tick(r, { connected: all(r), now: 500 });
  if (seats) assert.ok(act(r, ids[0], { type: 'settings', settings: { seats } }).ok);
  assert.ok(act(r, ids[0], { type: 'start' }).ok);
  return { r, ids };
}

test('in a room the TV made, the first phone in becomes Host', () => {
  const r = make();
  const a = join(r, 'Mira');
  join(r, 'Theo');
  room.tick(r, { connected: all(r), now: 500 });
  assert.equal(r.players.find((p) => p.host).id, a);
});

test('only the Host picks the number of pools, and computers fill the rest', () => {
  const r = make();
  const a = join(r, 'Mira'), b = join(r, 'Theo');
  room.tick(r, { connected: all(r), now: 500 });
  assert.match(act(r, b, { type: 'settings', settings: { seats: 4 } }).error, /Host/);
  assert.ok(act(r, a, { type: 'settings', settings: { seats: 9 } }).error);
  assert.ok(act(r, a, { type: 'settings', settings: { seats: 4 } }).ok);
  act(r, a, { type: 'start' });
  assert.equal(r.game.names.length, 4);
  assert.deepEqual(r.game.seats.slice(2), [null, null]);
});

test('one person alone gets one computer by default', () => {
  const { r } = table(1);
  assert.equal(r.game.names.length, 2);
});

test('only the player to act can move, and a repeat of a move does nothing', () => {
  const { r, ids } = table();
  const view = () => room.viewFor(r, { playerId: ids[0] }, all(r)).game;
  const step = view().step;
  const move = { type: 'take', step, current: 0, cols: [0] };
  assert.match(act(r, ids[1], move).error, /turn/);
  assert.ok(act(r, ids[0], move).ok);
  const after = JSON.stringify(r.game.s);
  act(r, ids[0], move);
  assert.equal(JSON.stringify(r.game.s), after);
});

test('a whole room game with two phones and a computer reaches the final scores', () => {
  const { r, ids } = table(2, 3);
  let now = 1000, guard = 0;
  while (r.game.s.phase === 'play' && guard++ < 100) {
    now += 3000;
    const seat = r.game.s.turn, id = r.game.seats[seat];
    if (id === null) { assert.ok(room.tick(r, { connected: all(r), now })); continue; }
    const view = room.viewFor(r, { playerId: id }, all(r), now).game;
    assert.ok(act(r, id, { ...legalMoves(r.game.s)[0], step: view.step }, now).ok);
  }
  assert.equal(r.game.s.phase, 'over');
  assert.equal(room.viewFor(r, { playerId: ids[0] }, all(r), now).over, true);
});

test('a phone that drops out is played for after 20 seconds and gets its seat back', () => {
  const { r, ids } = table();
  const gone = new Set([ids[1]]);
  room.presence(r, { connected: gone, since: () => 2000 });
  room.tick(r, { connected: gone, now: 10_000 });
  assert.equal(r.game.s.moves, 0);
  room.tick(r, { connected: gone, now: 2000 + 21_000 });
  assert.equal(r.players.find((p) => p.host).id, ids[1], 'the Host passes on');
  assert.equal(r.game.s.moves, 1);
  assert.ok(room.rejoin(r, ids[0], r.players[0].token));
  assert.equal(r.game.seats[0], ids[0]);
});

test('neither a phone nor the TV is ever sent the seed, the bag or a token', () => {
  const { r, ids } = table();
  for (const view of [screenView(r, all(r)), room.viewFor(r, { playerId: ids[0] }, all(r)), room.viewFor(r, { playerId: ids[1] }, all(r))]) {
    const sent = JSON.stringify(view);
    assert.doesNotMatch(sent, /"seed"|"stock"|"bags"|token|hostKey|~[0-9a-f]{32}/);
    for (const c of view.game.table.currents) assert.equal(c.length, 4);
  }
});

test('the TV holds no seat: its view has no player and it cannot move', () => {
  const { r } = table();
  assert.equal(screenView(r, all(r)).me, null);
  assert.match(room.reduce(r, { playerId: null, connected: all(r) }, { type: 'take', current: 0, cols: [0] }).error, /Join/);
});
