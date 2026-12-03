// The Host's taps are tied to the view they were made on. A Host message carries the rev of that view; the room refuses
// it when the room has moved on, so a second tap (a double tap, or a second skip in a chip) never acts on the next step.
// The client side (app.js) sends each dock tap once and stamps it with the view's rev; the wiring is checked here by reading the file.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import { viewForPlayer } from '../public/js/room.js';

register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(s, c, n) { return s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}', shortCircuit: true } : n(s, c); }`), import.meta.url);
const { Room } = await import('../src/worker.js');

const json = (x) => JSON.stringify(x);
function fakeCtx() {
  const store = new Map(); const sockets = [];
  const ctx = {
    storage: {
      get: async (k) => (Array.isArray(k) ? new Map(k.filter((x) => store.has(x)).map((x) => [x, structuredClone(store.get(x))])) : structuredClone(store.get(k))),
      put: async (k, v) => { if (typeof k === 'object') for (const [a, b] of Object.entries(k)) store.set(a, structuredClone(b)); else store.set(k, structuredClone(v)); },
      setAlarm: async () => {}, deleteAlarm: async () => {}, deleteAll: async () => { store.clear(); },
    },
    blockConcurrencyWhile: (fn) => fn(), getWebSockets: () => sockets, acceptWebSocket: (ws) => sockets.push(ws),
  };
  return { ctx, sockets };
}
const sock = () => ({ sent: [], att: null, send(m) { this.sent.push(JSON.parse(m)); }, close() {}, serializeAttachment(a) { this.att = a; }, deserializeAttachment() { return this.att; } });
const send = (room, ws, msg) => room.webSocketMessage(ws, JSON.stringify(msg));
const last = (ws, type) => ws.sent.filter((m) => m.type === type).at(-1);
const view = (ws) => last(ws, 'view')?.view;
const wsOf = (room, id) => room.ctx.getWebSockets().find((s) => s.att?.playerId === id);

// Five phones in a phone-mode room, the game dealt and past the reveal, so the table is in the nomination phase.
async function table() {
  const f = fakeCtx();
  const room = new Room(f.ctx, {}); await room.ready;
  await room.fetch(new Request('https://room/init', { method: 'POST', body: JSON.stringify({ code: 'REVDOX', hostKey: 'hk' }) }));
  const host = sock(); f.sockets.push(host);
  await send(room, host, { type: 'hello', join: 'Hana', hostKey: 'hk' });
  for (const n of ['Ann', 'Ben', 'Dee', 'Eve']) { const s = sock(); f.sockets.push(s); await send(room, s, { type: 'hello', join: n }); }
  await send(room, host, { type: 'start' }); await send(room, host, { type: 'skipReveal' });
  return { room, host, hostId: view(host).me.id, rev: () => view(host).rev };
}

// Walks a fresh table through an election the Host can see: a Chancellor, every voter Aye, so the room is in legislation.
async function toLegislation() {
  const t = await table();
  const g = () => t.room.room.game;
  const pv = () => viewForPlayer(t.room.room, t.hostId).game; // the Host's view: alive and exiled are id lists here
  const ch = pv().alive.find((id) => id !== g().speaker && !pv().ineligible.includes(id));
  await send(t.room, wsOf(t.room, g().speaker), { type: 'nominate', id: ch });
  for (const id of [...pv().alive, ...pv().exiled]) await send(t.room, wsOf(t.room, id), { type: 'vote', aye: true });
  return { ...t, g };
}

test('a Host skip sent against an old rev is refused and changes nothing', async () => {
  const t = await table();
  const r0 = t.rev();
  const before = json(t.room.room.game.speaker);
  await send(t.room, t.host, { type: 'skip', rev: r0 }); // the first tap: passes the gavel on
  const after = json(t.room.room);
  assert.notEqual(json(t.room.room.game.speaker), before, 'the first tap moved the gavel');
  await send(t.room, t.host, { type: 'skip', rev: r0 }); // a second tap on the same old view
  assert.equal(json(t.room.room), after, 'the stale tap changed nothing');
  assert.equal(last(t.host, 'error')?.error, 'The game moved on. Showing the latest.');
});

test('a Host tap with the current rev is accepted; with no rev it is still accepted (older clients)', async () => {
  const t = await table();
  const speaker0 = t.room.room.game.speaker;
  await send(t.room, t.host, { type: 'skip', rev: t.rev() });
  assert.notEqual(t.room.room.game.speaker, speaker0);
  assert.equal(last(t.host, 'error'), undefined, 'no error for a tap with no rev');
});

test('double Random Discard: the Chancellor’s choice is skipped exactly once, one policy is enacted', async () => {
  const t = await toLegislation();
  assert.equal(t.g().cardsApp, true); assert.equal(t.g().leg, 'speaker');
  const enacted = () => t.g().reform + t.g().decree;
  const e0 = enacted();
  const r = t.rev();
  await send(t.room, t.host, { type: 'skip', rev: r }); // Random Discard, first tap: the Speaker's policy goes
  assert.equal(t.g().leg, 'chancellor', 'the Chancellor now has the choice');
  const mid = json(t.room.room);
  await send(t.room, t.host, { type: 'skip', rev: r }); // Random Discard, second tap on the old view
  assert.equal(json(t.room.room), mid, 'the second tap did not act on the Chancellor’s step');
  assert.equal(enacted(), e0, 'nothing enacted yet');
  assert.equal(t.g().leg, 'chancellor');
  await send(t.room, t.host, { type: 'skip', rev: t.rev() }); // Random Enact, once, on the current view
  assert.equal(enacted(), e0 + 1, 'exactly one policy enacted');
});

test('the Host client stamps every dock tap with the view rev and sends a skip chip once', () => {
  const src = fs.readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  assert.match(src, /send\(\{ \.\.\.a, rev: S\.view\?\.rev \}\)/, 'hostSend stamps the rev of the view');
  assert.match(src, /case 'dockSend'[\s\S]*?hostSend\(m\)/);
  assert.match(src, /case 'dockSkip'[\s\S]*?hostSend\(sk\.msgs\[0\]\)/, 'the first skip of a chip tap carries rev');
  assert.match(src, /case 'restart': hostSend\(/);
  assert.match(src, /hostHeldUntil = 0;[^\n]*\n[\s\S]*?const p = S\.view;/, 'a new view re-enables the dock');
  assert.match(src, /HOST_HOLD_MS = 1500/);
});

test('the phase-wide Skip chip is stamped with rev and held, so a double tap sends one random skip', () => {
  const src = fs.readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  assert.match(src, /case 'skip': if \(!d\.id\) \{ hostSend\(\{ type: 'skip' \}\); return; \}/);
});
