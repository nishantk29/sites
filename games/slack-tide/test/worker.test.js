// The TV socket, run against the same stand-in Durable Object the rooms package tests with. 'cloudflare:workers' only
// exists inside Workers, so the module is loaded with a stand-in for it.
import assert from 'node:assert/strict';
import test from 'node:test';
import { register } from 'node:module';

register(`data:text/javascript,export function resolve(s, c, next) { return s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject {}', shortCircuit: true } : next(s, c); }`);
const { withScreens } = await import('../src/worker.js');

// The least of a seats room that the TV code leans on.
class Fake {
  constructor() { this.ready = Promise.resolve(); this.list = []; this.seen = []; this.room = null; this.sent = []; }
  sockets() { return this.list.map((ws) => ({ ws, ...ws.att })); }
  connectedIds() { return new Set(this.sockets().filter((s) => s.playerId).map((s) => s.playerId)); }
  send(ws, obj) { ws.got.push(obj); }
  async webSocketMessage(ws, raw) { this.seen.push(raw); }
  broadcast() {}
  async due() {}
}
const socket = () => ({ att: { playerId: null }, got: [], serializeAttachment(a) { this.att = a; } });

test('a socket that says screen is sent the room after every change and after a computer moves', async () => {
  const { room } = await import('../public/js/room.js');
  const host = new (withScreens(Fake))();
  host.room = room.newRoom('ABCDEF', 'key');
  const tv = socket();
  host.list.push(tv);
  await host.webSocketMessage(tv, '{"type":"screen"}');
  assert.equal(tv.att.screen, true);
  assert.equal(tv.att.playerId, null);
  assert.equal(tv.got[0].phase, 'lobby');
  host.broadcast();
  await host.due();
  assert.equal(tv.got.length, 3);
  await host.webSocketMessage(tv, '{"type":"start"}');
  assert.deepEqual(host.seen, ['{"type":"start"}'], 'anything else goes to the room, which refuses a socket with no seat');
});

test('only the Host, with their own token, can set the number of pools', async () => {
  const { room } = await import('../public/js/room.js');
  const host = new (withScreens(Fake))();
  host.room = room.newRoom('ABCDEF', 'key');
  host.save = async () => true;
  const join = (name) => room.reduce(host.room, { connected: new Set() }, { type: 'join', name }).data;
  const a = join('Mira'), b = join('Theo');
  room.tick(host.room, { connected: new Set([a.playerId, b.playerId]), now: 1 });
  const ask = (body) => host.fetch(new Request('https://room/api/seats', { method: 'POST', body: JSON.stringify(body) }));
  assert.equal((await ask({ playerId: a.playerId, token: 'wrong', seats: 4 })).status, 403);
  assert.equal((await ask({ playerId: b.playerId, token: b.token, seats: 4 })).status, 409);
  assert.equal((await ask({ playerId: a.playerId, token: a.token, seats: 4 })).status, 204);
  assert.equal(host.room.settings.seats, 4);
});
