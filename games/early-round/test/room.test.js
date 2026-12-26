// The room's rules, and passing carts between phones, run against a stand-in for the shared room class.
import assert from 'node:assert/strict';
import test from 'node:test';
import { room } from '../public/js/room.js';
import { withRelay } from '../src/relay.js';

class Fake {
  constructor() { this.ready = Promise.resolve(); this.list = []; this.seen = []; }
  sockets() { return this.list.map((ws) => ({ ws, ...ws.att })); }
  connectedIds() { return new Set(this.sockets().filter((s) => s.playerId).map((s) => s.playerId)); }
  send(ws, o) { ws.send(JSON.stringify(o)); }
  async webSocketMessage(ws, raw) { this.seen.push(raw); }
}
function table(names) {
  const host = new (withRelay(Fake))(); host.room = room.newRoom('ABCDEF', 'key');
  const phones = names.map((name, n) => { const ws = { got: [], send(m) { this.got.push(m); }, deserializeAttachment() { return this.att; } }; ws.att = { playerId: room.reduce(host.room, { connected: host.connectedIds() }, { type: 'join', name, ...(n ? {} : { hostKey: 'key' }) }).data.playerId }; host.list.push(ws); return ws; });
  const say = (i, msg) => room.reduce(host.room, { playerId: phones[i].att.playerId, connected: host.connectedIds() }, msg);
  return { host, phones, say, view: (i) => room.viewFor(host.room, { playerId: phones[i].att.playerId }, host.connectedIds()) };
}

const start = (names, screen) => { const t = table(names); if (screen != null) t.say(0, { type: 'settings', settings: { track: 'pier', screen: t.phones[screen].att.playerId } }); assert.ok(!t.say(0, { type: 'start' }).error); return t; };

test('everybody picks a different cart, and the computer takes the rest', () => {
  const { say, view } = start(['Ana', 'Bo']); assert.equal(view(0).game.kinds, null); assert.ok(!say(0, { type: 'pick', kind: 4 }).error); assert.match(say(1, { type: 'pick', kind: 4 }).error, /Ana has that one/); assert.ok(say(1, { type: 'pick', kind: 9 }).error);
  assert.ok(!say(1, { type: 'pick', kind: 0 }).error); const g = view(1).game; assert.deepEqual([...g.kinds].sort(), [0, 1, 2, 3, 4, 5]); assert.deepEqual(g.seats.map((q) => [q.n, g.kinds[q.n]]), [[4, 4], [5, 0]]); assert.ok(say(0, { type: 'pick', kind: 2 }).error, 'not once it has begun');
});
test('a screen that only shows the race has no cart', () => { const { say, view } = start(['Tele', 'Ana', 'Bo'], 0); assert.deepEqual(view(1).game.seats.map((q) => q.name), ['Ana', 'Bo']); assert.equal(view(1).game.track, 'pier'); assert.ok(say(0, { type: 'pick', kind: 1 }).error); });
test('four drivers at most, and a track or pace that does not exist is refused', () => {
  const { say, phones } = table(['A', 'B', 'C', 'D', 'E']); assert.match(say(0, { type: 'start' }).error, /Four drivers/); assert.ok(say(0, { type: 'settings', settings: { track: 'moon' } }).error); assert.ok(say(0, { type: 'settings', settings: { pace: 'silly' } }).error); assert.ok(say(1, { type: 'settings', settings: { track: 'pier' } }).error);
  say(0, { type: 'settings', settings: { screen: phones[4].att.playerId } }); assert.ok(!say(0, { type: 'start' }).error);
});
test('someone who leaves while others are choosing does not hold up the race', () => { const { say, view } = start(['Ana', 'Bo', 'Cy']); say(0, { type: 'pick', kind: 0 }); say(1, { type: 'pick', kind: 1 }); say(2, { type: 'leave' }); const g = view(0).game; assert.equal(g.kinds.length, 6); assert.deepEqual(g.gone, [5]); assert.equal(g.order, null); });
test('only the Host’s device ends the race, once, with a whole result', () => {
  const { say, view } = start(['Ana', 'Bo']); const order = [4, 5, 0, 1, 2, 3].map((n, i) => [n, 4000 + i]); assert.ok(say(0, { type: 'end', order }).error, 'not before it has begun'); say(0, { type: 'pick', kind: 0 }); say(1, { type: 'pick', kind: 1 });
  assert.ok(say(1, { type: 'end', order }).error); assert.ok(say(0, { type: 'end', order: order.slice(1) }).error); assert.ok(say(0, { type: 'end', order: 'x' }).error); assert.ok(!say(0, { type: 'end', order: order.map(([n]) => [n, n === 4 ? 1e12 : -3]) }).error); assert.deepEqual(view(1).game.order[0], [4, 54000]); assert.deepEqual(view(1).game.order[1], [5, 0]);
  say(0, { type: 'end', order: [...order].reverse() }); assert.equal(view(1).game.order[0][0], 4); assert.ok(!say(0, { type: 'start' }).error, 'and then another can start');
});
test('carts go to everyone else, signed by the server, and nothing else gets through', async () => {
  const { host, phones: [a, b, c], say } = table(['Ana', 'Bo', 'Cy']), cart = '{"type":"cart","d":[10,[],[],0],"by":"somebody else"}'; await host.webSocketMessage(b, cart); assert.equal(a.got.length, 0, 'not before the race'); say(0, { type: 'start' });
  await host.webSocketMessage(b, cart); assert.deepEqual([a.got, b.got, c.got].map((l) => l.length), [1, 0, 1]); assert.deepEqual(JSON.parse(a.got[0]), { type: 'cart', by: b.att.playerId, d: [10, [], [], 0] });
  for (const bad of ['{"type":"cart"', '{"type":"cart","d":5}', `{"type":"cart","d":[1,2,3,"${'x'.repeat(9000)}"]}`]) await host.webSocketMessage(b, bad); assert.equal(a.got.length, 1);
  const stranger = { att: {}, got: [], send() {}, deserializeAttachment() { return {}; } }; await host.webSocketMessage(stranger, cart); assert.equal(a.got.length, 1); await host.webSocketMessage(b, '{"type":"leave"}'); assert.deepEqual(host.seen, ['{"type":"leave"}'], 'everything else goes to the room');
});
