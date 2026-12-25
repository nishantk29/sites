// The TV socket and the clock, run against a stand-in for the shared room class. 'cloudflare:workers' only exists
// inside Workers, so the module is loaded with a stand-in for it.
import assert from 'node:assert/strict';
import test from 'node:test';
import { register } from 'node:module';

register(`data:text/javascript,export function resolve(s, c, next) { return s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject {}', shortCircuit: true } : next(s, c); }`);
const { withStage } = await import('../src/worker.js');
const { room } = await import('../public/js/room.js');

class Fake {
  constructor() {
    this.ready = Promise.resolve(); this.list = []; this.seen = []; this.ended = 0;
    this.kept = {}; this.alarmAt = null;
    this.ctx = { storage: { put: async (k, v) => { this.kept[k] = structuredClone(v); }, setAlarm: async (at) => { this.alarmAt = at; } } };
  }
  sockets() { return this.list.map((ws) => ({ ws, ...ws.att })); }
  connectedIds() { return new Set(this.sockets().filter((s) => s.playerId).map((s) => s.playerId)); }
  send(ws, obj) { ws.got.push(obj); }
  async webSocketMessage(ws, raw) { this.seen.push(raw); }
  async webSocketClose() {}
  async alarm() { this.ended++; }
}
const socket = (playerId = null) => ({ att: { playerId }, got: [], serializeAttachment(a) { this.att = a; }, deserializeAttachment() { return this.att; } });

function table(game = 'lines') {
  const host = new (withStage(Fake, 60_000))();
  host.room = room.newRoom('ABCDEF', 'key');
  const phones = ['Mira', 'Theo', 'Ana'].map((name) => {
    const ws = socket(room.reduce(host.room, { connected: host.connectedIds() }, { type: 'join', name }).data.playerId);
    host.list.push(ws);
    return ws;
  });
  const say = (i, msg) => room.reduce(host.room, { playerId: phones[i].att.playerId, connected: host.connectedIds() }, msg);
  say(0, { type: 'settings', settings: { game, rounds: 1 } });
  return { host, phones, say };
}

test('a socket that says screen gets the open view; phones learn a TV is there', async () => {
  const { host, phones, say } = table();
  const tv = socket();
  host.list.push(tv);
  await host.webSocketMessage(tv, '{"type":"screen"}');
  assert.equal(tv.att.screen, true);
  assert.equal(tv.got.at(-1).phase, 'lobby');
  assert.equal(phones[0].got.at(-1).tv, 1);
  await host.webSocketMessage(tv, '{"type":"start"}');
  assert.deepEqual(host.seen, ['{"type":"start"}'], 'anything else goes to the room, which refuses a socket with no seat');

  assert.ok(!say(0, { type: 'start' }).error);
  host.broadcast();
  assert.equal(tv.got.at(-1).game.phase, 'draw');
  assert.equal(tv.got.at(-1).me, null);
  assert.ok(phones[1].got.at(-1).game.prompt, 'each phone gets its own thing to draw');
  assert.doesNotMatch(JSON.stringify(tv.got.at(-1)), new RegExp(phones[1].got.at(-1).game.prompt), 'and the TV is not told it');

  await host.webSocketClose(tv);
  host.list.pop();
  host.broadcast();
  assert.equal(phones[0].got.at(-1).tv, 0, 'with the TV gone, phones show the stage themselves');
});

test('the alarm is the clock: it rings at the game deadline, moves the game on and tells everyone', async () => {
  const { host, phones, say } = table('hands');
  await host.save();
  assert.ok(host.alarmAt > Date.now() + 30_000, 'in the lobby the alarm is the end of the room');
  say(0, { type: 'start' });
  await host.save();
  assert.equal(host.alarmAt, host.room.game.until);

  const real = Date.now;
  try {
    const due = host.room.game.until;
    Date.now = () => due - 5;
    const n = host.room.game.n;
    await host.alarm();
    assert.equal(host.room.game.n, n, 'woken early, it only sets the alarm again');
    Date.now = () => due + 5;
    const sent = phones[2].got.length;
    await host.alarm();
    assert.ok(host.room.game.n > n);
    assert.equal(phones[2].got.length, sent + 1);
    assert.equal(host.kept.room.game.n, host.room.game.n, 'and the move is saved');
    assert.equal(host.ended, 0);
  } finally { Date.now = real; }
});

test('an idle room still ends at its time to live', async () => {
  const { host } = table();
  await host.save();
  const real = Date.now;
  try { Date.now = () => host.room.updated + 60_001; await host.alarm(); } finally { Date.now = real; }
  assert.equal(host.ended, 1);
});
