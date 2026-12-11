// Rules from RULES.md that no other unit test checked: rejoining, open seats, Play again, the action counter, turn
// ends, when undo is cleared and what is fixed once the game starts. These pin the code as it is today.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newTable, reduce, seatById } from '../public/js/table.js';
import { hello, isStale, socketsToDrop } from '../public/js/room.js';

const H = { host: true };
const rng = () => 0.4;
const go = (t, actor, msg) => reduce(t, actor, msg, rng, 10);
function table() {
  const t = newTable('RULE', 'host-key');
  const ana = go(t, H, { type: 'addSeat', name: 'Ana', isHost: true }).data.seatId;
  const ben = go(t, H, { type: 'addSeat', name: 'Ben' }).data.seatId;
  const cal = reduce(t, { host: false }, { type: 'join', name: 'Cal' }, rng, 1).data;
  return { t, ana, ben, cal: cal.seatId, token: cal.token };
}

test('rejoin: a seat token gets the same seat back; a wrong token is refused for good', () => {
  const x = table();
  assert.deepEqual(hello(x.t, { seatId: x.cal, token: x.token }, rng, 2).att, { who: 'seat', seatId: x.cal, token: x.token });
  const bad = hello(x.t, { seatId: x.cal, token: 'nope' }, rng, 2);
  assert.equal(bad.fatal, true); assert.match(bad.error, /Join again/);
  assert.ok(hello(x.t, {}, rng, 2).lobby, 'a phone with no key or seat just peeks');
});

test('a socket whose seat moved to the host phone or was opened is stale and dropped', () => {
  const x = table();
  go(x.t, H, { type: 'start' });
  const sock = { ws: 'c', who: 'seat', seatId: x.cal, token: x.token };
  assert.equal(isStale(x.t, sock), false);
  go(x.t, H, { type: 'toLocal', seat: x.cal });
  assert.equal(isStale(x.t, sock), true);
  assert.deepEqual(socketsToDrop(x.t, [sock, { ws: 'h', who: 'host' }]), ['c']);
});

test('after the start a new name can’t join, but a phone can take an open seat', () => {
  const x = table();
  go(x.t, H, { type: 'start' });
  assert.match(reduce(x.t, { host: false }, { type: 'join', name: 'Dee' }, rng, 3).error, /already started/);
  assert.ok(go(x.t, H, { type: 'release', seat: x.ben }).ok);
  const lobby = hello(x.t, {}, rng, 3).lobby;
  assert.deepEqual(lobby.open, [{ id: x.ben, name: 'Ben' }]); assert.equal(lobby.started, true);
  const j = reduce(x.t, { host: false }, { type: 'join', name: 'Dee', seat: x.ben }, rng, 4);
  assert.ok(j.ok); assert.equal(seatById(x.t, x.ben).name, 'Ben', 'the seat keeps its name');
  assert.equal(seatById(x.t, x.ben).open, false);
  assert.match(reduce(x.t, { host: false }, { type: 'join', name: 'Eve', seat: x.ben }, rng, 5).error, /taken/);
});

test('seats can only be added or removed before the start', () => {
  const x = table();
  go(x.t, H, { type: 'start' });
  assert.match(go(x.t, H, { type: 'addSeat', name: 'Dee' }).error, /before the game starts/);
  assert.match(go(x.t, H, { type: 'remove', seat: x.ben }).error, /before the game starts/);
  assert.match(go(x.t, H, { type: 'start' }).error, /already started/);
});

test('the action counter goes from 0 to the round’s maximum; ending a turn resets it and can’t happen twice', () => {
  const x = table();
  go(x.t, H, { type: 'start' });
  assert.match(go(x.t, H, { type: 'action', seat: x.ana, n: 2 }).error, /0 to 1/, 'canal round 1 has one action');
  assert.ok(go(x.t, H, { type: 'action', seat: x.ana, n: 1 }).ok);
  assert.ok(go(x.t, H, { type: 'endTurn', seat: x.ana }).ok);
  assert.equal(seatById(x.t, x.ana).actions, 0);
  assert.match(go(x.t, H, { type: 'endTurn', seat: x.ana }).error, /already ended/);
  assert.equal(x.t.phase, 'turns', 'the round waits for every seat');
});

test('undo works until the round is collected, then the round’s changes are kept', () => {
  const x = table();
  go(x.t, H, { type: 'start' });
  go(x.t, H, { type: 'spend', seat: x.ana, amount: 3, kind: 'canal' });
  go(x.t, H, { type: 'endRound' });
  assert.equal(x.t.phase, 'endround');
  assert.match(go(x.t, H, { type: 'spend', seat: x.ana, amount: 3 }).error, /round is over/);
  go(x.t, H, { type: 'spend', seat: x.ana, amount: 3 }); // refused, so nothing to undo from it
  go(x.t, H, { type: 'collect' });
  assert.match(go(x.t, H, { type: 'undo', seat: x.ana }).error, /nothing to undo/);
  assert.equal(seatById(x.t, x.ana).money, 14);
});

test('at game over only Play again works; it keeps the seats and resets every wallet', () => {
  const x = table();
  go(x.t, H, { type: 'start' });
  const ana = seatById(x.t, x.ana); ana.vp = 12; ana.money = 40; ana.loans = 2;
  x.t.phase = 'over'; x.t.final = [x.ana, x.ben, x.cal];
  assert.match(go(x.t, H, { type: 'spend', seat: x.ana, amount: 1 }).error, /game is over/);
  assert.match(go(x.t, { host: false, seatId: x.cal }, { type: 'again' }).error, /Only the Host/);
  assert.ok(go(x.t, H, { type: 'again' }).ok);
  assert.equal(x.t.phase, 'setup'); assert.equal(x.t.seats.length, 3); assert.equal(x.t.log.length, 0);
  assert.deepEqual([ana.money, ana.vp, ana.loans, ana.space], [17, 0, 0, 10]);
  assert.equal(seatById(x.t, x.cal).token, x.token, 'phones keep their seats');
});
