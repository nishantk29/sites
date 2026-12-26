// The room's rules, and passing the night between phones, run against a stand-in for the shared room class.
import assert from 'node:assert/strict';
import test from 'node:test';
import { room } from '../public/js/room.js';
import { withRelay } from '../src/relay.js';
import { PLANS } from '../public/js/floors/index.js';
import { begin } from '../public/js/core/step.js';
import { pack } from '../public/js/core/pack.js';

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

test('everyone gets a cleaner, and a screen that only shows the museum does not', () => {
  const { say, view, phones } = table(['Tele', 'Ana', 'Bo']);
  assert.ok(!say(0, { type: 'settings', settings: { floor: 'whale', screen: phones[0].att.playerId } }).error); assert.ok(!say(0, { type: 'start' }).error);
  const g = view(1).game; assert.equal(g.floor, 'whale'); assert.deepEqual(g.seats.map((s) => [s.name, s.n]), [['Ana', 0], ['Bo', 1]]); assert.ok(g.seed > 0);
});
test('four cleaners at most, and a floor that does not exist is refused', () => {
  const { say, phones } = table(['A', 'B', 'C', 'D', 'E']); assert.match(say(0, { type: 'start' }).error, /Four cleaners/); assert.ok(say(0, { type: 'settings', settings: { floor: 'roof' } }).error); assert.ok(say(1, { type: 'settings', settings: { floor: 'whale' } }).error, 'only the Host picks');
  say(0, { type: 'settings', settings: { screen: phones[4].att.playerId } }); assert.ok(!say(0, { type: 'start' }).error);
});
test('only the Host’s screen ends a floor, once, with sensible numbers', () => {
  const { say, view } = table(['Ana', 'Bo']); say(0, { type: 'start' }); assert.ok(say(1, { type: 'end', how: 'won' }).error);
  assert.ok(!say(0, { type: 'end', how: 'won', time: 1e12, used: -4, left: 'x', item: 1 }).error); assert.deepEqual(view(1).game.over, { how: 'won', time: 99999, used: 0, left: 0, item: true });
  say(0, { type: 'end', how: 'shut' }); assert.equal(view(1).game.over.how, 'won');
});
test('someone who leaves gives up their cleaner, and the floor goes on', () => {
  const { say, view } = table(['Ana', 'Bo', 'Cy']); say(0, { type: 'start' }); say(1, { type: 'leave' }); assert.deepEqual(view(0).game.gone, [1]); assert.equal(view(0).game.over, null);
});
test('the night goes from the Host to everyone else, steering goes to the Host, and nothing else gets through', async () => {
  const { host, phones: [h, a, b], say } = table(['Ana', 'Bo', 'Cy']), f = PLANS[0];
  const night = JSON.stringify({ type: 'night', hold: 0, swap: 0, rest: 0, s: pack(f, begin(f, { cleaners: 3 })) });
  await host.webSocketMessage(h, night); assert.equal(a.got.length, 0, 'not before the floor starts'); say(0, { type: 'start' });
  await host.webSocketMessage(h, night); assert.deepEqual([h.got, a.got, b.got], [[], [night], [night]]);
  await host.webSocketMessage(a, night); assert.equal(b.got.length, 1, 'only the Host runs the night'); assert.equal(h.got.length, 0);
  await host.webSocketMessage(b, '{"type":"steer","way":2,"by":"somebody else"}'); assert.deepEqual(JSON.parse(h.got[0]), { type: 'steer', by: b.att.playerId, way: 2 });
  for (const bad of ['{"type":"steer","way":9}', '{"type":"steer"', `{"type":"steer","way":1,"x":"${'x'.repeat(7000)}"}`]) await host.webSocketMessage(b, bad); assert.equal(h.got.length, 1);
  const stranger = { att: {}, got: [], send() {}, deserializeAttachment() { return {}; } }; await host.webSocketMessage(stranger, night); assert.equal(a.got.length, 1);
  await host.webSocketMessage(b, '{"type":"leave"}'); assert.deepEqual(host.seen, ['{"type":"leave"}'], 'everything else goes to the room');
});
test('the biggest night fits through', () => { for (const f of PLANS) assert.ok(JSON.stringify(pack(f, begin(f, { cleaners: 4 }))).length < 4000, f.name); });
