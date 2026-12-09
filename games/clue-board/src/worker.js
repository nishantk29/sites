// Cloudflare Worker: room API and WebSocket entry points. Static files come from Workers Static Assets.
// One SQLite-backed Durable Object per room, using the WebSocket Hibernation API. Every move runs through the
// pure reducer in public/js/room.js; each socket gets only the view it may see.
import { DurableObject } from 'cloudflare:workers';
import { newRoom, reduce, broadcastPlan, socketsToDrop } from '../public/js/room.js';
import { serveFresh } from './fresh.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I/O look-alikes
const ROOM_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_MSG = 96 * 1024; // the host's start message carries the whole board

const randCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map((x) => CODE_CHARS[x % CODE_CHARS.length]).join('');
const randKey = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Fresh trivia from a live source, cached in the Cache API. Always answers 200 (an empty list means "use the built-in set").
    if (url.pathname === '/api/fresh' && request.method === 'GET') {
      const key = new Request('https://fresh.invalid/clue-board/pool');
      const store = {
        get: async () => { const hit = await caches.default.match(key); return hit ? hit.json() : null; },
        put: (obj) => caches.default.put(key, new Response(JSON.stringify(obj), { headers: { 'cache-control': 'max-age=86400' } })),
      };
      try { return json(await serveFresh({ store, waitUntil: (p) => ctx.waitUntil(p) })); } catch { return json({ categories: [], source: 'none' }); }
    }

    if (url.pathname === '/api/create' && request.method === 'POST') {
      for (let i = 0; i < 5; i++) {
        const code = randCode();
        const stub = env.ROOM.get(env.ROOM.idFromName(code));
        const res = await stub.fetch('https://room/init', { method: 'POST', body: JSON.stringify({ code, hostKey: randKey() }) });
        if (res.status === 200) return json(await res.json());
      }
      return json({ error: 'Couldn’t create a room. Try again.' }, 503);
    }

    const exists = url.pathname.match(/^\/api\/room\/([A-Za-z]{6})$/);
    if (exists) {
      const stub = env.ROOM.get(env.ROOM.idFromName(exists[1].toUpperCase()));
      const res = await stub.fetch('https://room/exists');
      return json({ exists: res.status === 200 }); // 200 either way, so a wrong code never logs a console error
    }

    const ws = url.pathname.match(/^\/ws\/([A-Za-z]{6})$/);
    if (ws) {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected websocket', { status: 426 });
      return env.ROOM.get(env.ROOM.idFromName(ws[1].toUpperCase())).fetch(request);
    }

    const res = await env.ASSETS.fetch(request);
    if (res.status !== 404) return res;
    const page = await env.ASSETS.fetch(new URL('/404.html', url));
    return new Response(page.body, { status: 404, headers: page.headers });
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.room = null;
    this.ready = ctx.blockConcurrencyWhile(async () => { this.room = (await ctx.storage.get('room')) || null; });
  }

  // A failed write must never swallow a move: retry once, then keep going from memory (every phone is showing it).
  async save() {
    this.room.updated = Date.now();
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await this.ctx.storage.put('room', this.room);
        await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS);
        return true;
      } catch (e) { console.error(`save failed (attempt ${attempt}) for room ${this.room.code}:`, e?.message || e); }
    }
    return false;
  }

  async alarm() { await this.ctx.storage.deleteAll(); this.room = null; }

  async fetch(request) {
    await this.ready;
    const url = new URL(request.url);
    if (url.pathname === '/init') {
      if (this.room) return new Response('exists', { status: 409 });
      const { code, hostKey } = await request.json();
      this.room = newRoom(code, hostKey);
      await this.save();
      return new Response(JSON.stringify({ code, hostKey }), { status: 200 });
    }
    if (url.pathname === '/exists') return new Response(null, { status: this.room ? 200 : 404 });
    if (!this.room) return new Response('Room not found', { status: 404 });
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ who: null });
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  sockets() { return this.ctx.getWebSockets().map((ws) => ({ ws, ...ws.deserializeAttachment() })); }
  connectedIds(except = null) { return new Set(this.sockets().filter((s) => s.playerId && s.ws !== except).map((s) => s.playerId)); }
  send(ws, obj) { try { ws.send(JSON.stringify(obj)); } catch { /* socket gone */ } }

  drop(playerId, error = 'The Host removed you from the room.') {
    for (const ws of socketsToDrop(this.sockets(), playerId)) {
      ws.serializeAttachment({ who: null });
      this.send(ws, { type: 'fatal', error, clear: true });
      try { ws.close(1008, 'seat gone'); } catch { /* already closed */ }
    }
  }

  broadcast(except = null) {
    const live = this.sockets().filter((s) => s.ws !== except);
    for (const { ws, msgs } of broadcastPlan(this.room, live, this.connectedIds(except), Date.now())) for (const m of msgs) this.send(ws, m);
  }

  async webSocketMessage(ws, raw) {
    await this.ready;
    if (!this.room) { this.send(ws, { type: 'fatal', error: 'This room has closed. Ask the Host for a new room code.' }); ws.close(1000, 'gone'); return; }
    if (typeof raw !== 'string') return;
    if (raw.length > MAX_MSG) { this.send(ws, { type: 'error', error: 'That message was too big to send.' }); return; }
    let msg; try { msg = JSON.parse(raw); } catch { return; }
    const att = ws.deserializeAttachment() || { who: null };

    if (msg.type === 'hello') {
      if (msg.screen) { ws.serializeAttachment({ who: 'screen', screen: true }); }
      else if (msg.playerId) {
        const p = this.room.players.find((x) => x.id === msg.playerId);
        if (!p || p.token !== msg.token) { this.send(ws, { type: 'fatal', error: 'Couldn’t rejoin the room. Join again with your name.', clear: true }); ws.close(1008, 'bad token'); return; }
        ws.serializeAttachment({ who: 'player', playerId: p.id });
      } else if (msg.join) {
        const res = reduce(this.room, { connected: this.connectedIds(), now: Date.now() }, { type: 'join', name: msg.join, hostKey: msg.hostKey });
        if (res.error) { this.send(ws, { type: 'error', error: res.error }); return; }
        await this.save();
        ws.serializeAttachment({ who: 'player', playerId: res.data.playerId });
        this.send(ws, { type: 'joined', ...res.data });
      } else { this.send(ws, { type: 'lobby', phase: this.room.phase, count: this.room.players.length }); return; }
      this.broadcast();
      return;
    }
    if (att.who !== 'player') return;

    const res = reduce(this.room, { playerId: att.playerId, connected: this.connectedIds(), now: Date.now() }, msg);
    if (res.error) { this.send(ws, { type: 'error', error: res.error }); return; }
    await this.save();
    if (res.data?.removed) this.drop(res.data.removed, msg.type === 'leave' ? 'You left the room.' : undefined);
    this.broadcast();
  }

  // A phone went away: note when, so a player can take over as Host after a short wait, and tell everyone.
  async webSocketClose(ws) {
    try { ws.close(); } catch { /* already closed */ }
    await this.ready;
    if (!this.room) return;
    const { playerId } = ws.deserializeAttachment() || {};
    if (playerId && !this.connectedIds(ws).has(playerId)) { (this.room.seen ||= {})[playerId] = Date.now(); await this.save(); }
    this.broadcast(ws);
  }
  async webSocketError(ws) { await this.webSocketClose(ws); }
}
