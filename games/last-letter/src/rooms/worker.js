// Shared room Worker for Game Night games: the room API, the WebSocket entry and the Durable Object around the pure
// rules in public/rooms/core.js. One SQLite-backed Durable Object per room, using the WebSocket Hibernation API.
// Copied into every game from packages/rooms. Edit it there and run `npm run sync-kit`.
//
// A game's src/worker.js is three lines:
//   import { DurableObject } from 'cloudflare:workers';
//   import { roomWorker, roomClass } from './rooms/worker.js';
//   import { room } from '../public/js/room.js';           // makeRoom({...}) from public/rooms/core.js
//   export default roomWorker();
//   export const Room = roomClass(DurableObject, room);
//
// Protocol (JSON over one WebSocket per phone; every message has a `type`):
//   phone -> room   hello { playerId, token } to rejoin, hello { join: name, hostKey? } to join, hello {} to peek;
//                   then any move, which goes through room.reduce.
//   room -> phone   joined { playerId, token, host }, state (that phone's view), error { error }, fatal { error, clear }.
//   "ping" (plain text) gets "pong" without waking the room, so a phone can tell a dead socket from a quiet one.

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I/O look-alikes
export const ROOM_TTL_MS = 12 * 60 * 60 * 1000;
export const CODE_RE = /^[A-Za-z]{6}$/;

const randCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map((x) => CODE_CHARS[x % CODE_CHARS.length]).join('');
const randKey = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

// The Worker's fetch handler. `routes(request, env, ctx, url)` may answer extra paths first (return null to pass).
export function roomWorker({ routes } = {}) {
  return {
    async fetch(request, env, ctx) {
      const url = new URL(request.url);
      if (routes) { const res = await routes(request, env, ctx, url); if (res) return res; }

      if (url.pathname === '/api/create' && request.method === 'POST') {
        for (let i = 0; i < 5; i++) {
          const code = randCode();
          const stub = env.ROOM.get(env.ROOM.idFromName(code));
          const res = await stub.fetch('https://room/init', { method: 'POST', body: JSON.stringify({ code, hostKey: randKey() }) });
          if (res.status === 200) return json(await res.json());
        }
        return json({ error: 'Couldn’t make a room. Try again.' }, 503);
      }

      const exists = url.pathname.match(/^\/api\/room\/([A-Za-z]{6})$/);
      if (exists) {
        const res = await env.ROOM.get(env.ROOM.idFromName(exists[1].toUpperCase())).fetch('https://room/exists');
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
}

// The Durable Object class. `Base` is DurableObject from 'cloudflare:workers' (tests pass a stand-in).
export function roomClass(Base, room, { maxMsg = 16 * 1024, ttlMs = ROOM_TTL_MS } = {}) {
  return class Room extends Base {
    constructor(ctx, env) {
      super(ctx, env);
      this.ctx = ctx;
      this.room = null;
      this.ready = ctx.blockConcurrencyWhile(async () => { this.room = (await ctx.storage.get('room')) || null; });
      if (typeof WebSocketRequestResponsePair === 'function' && ctx.setWebSocketAutoResponse) {
        ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
      }
    }

    // A failed write must never swallow a move: retry once, then keep going from memory (every phone is showing it).
    async save() {
      this.room.updated = Date.now();
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          await this.ctx.storage.put('room', this.room);
          await this.ctx.storage.setAlarm(Date.now() + ttlMs);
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
        this.room = room.newRoom(code, hostKey);
        await this.save();
        return new Response(JSON.stringify({ code, hostKey }), { status: 200 });
      }
      if (url.pathname === '/exists') return new Response(null, { status: this.room ? 200 : 404 });
      if (!this.room) return new Response('Room not found', { status: 404 });
      return new Response(null, { status: 101, webSocket: this.open() });
    }

    // Accept a socket and hand back the phone's end. Split out so tests can open sockets without HTTP.
    open() {
      const pair = new WebSocketPair();
      this.ctx.acceptWebSocket(pair[1]);
      pair[1].serializeAttachment({ playerId: null });
      return pair[0];
    }

    sockets() { return this.ctx.getWebSockets().map((ws) => ({ ws, ...(ws.deserializeAttachment() || {}) })); }
    connectedIds(except = null) { return new Set(this.sockets().filter((s) => s.playerId && s.ws !== except).map((s) => s.playerId)); }
    send(ws, obj) { try { ws.send(JSON.stringify(obj)); } catch { /* socket gone */ } }

    broadcast(except = null) {
      const now = Date.now();
      const live = this.sockets().filter((s) => s.ws !== except);
      for (const { ws, msgs } of room.broadcastPlan(this.room, live, this.connectedIds(except), now)) for (const m of msgs) this.send(ws, m);
    }

    // Sockets signed in as someone who is no longer in the room get told and closed.
    dropGone() {
      for (const ws of room.socketsToDrop(this.room, this.sockets())) {
        ws.serializeAttachment({ playerId: null });
        this.send(ws, { type: 'fatal', error: 'You left the room, or the Host removed you.', clear: true });
        try { ws.close(1008, 'seat gone'); } catch { /* already closed */ }
      }
    }

    async webSocketMessage(ws, raw) {
      await this.ready;
      if (!this.room) { this.send(ws, { type: 'fatal', error: 'This room has ended. Make a new one.', clear: true }); try { ws.close(1000, 'gone'); } catch { /* closed */ } return; }
      if (typeof raw !== 'string') return;
      if (raw === 'ping') { try { ws.send('pong'); } catch { /* closed */ } return; }
      if (raw.length > maxMsg) { this.send(ws, { type: 'error', error: 'That was too big to send.' }); return; }
      let msg; try { msg = JSON.parse(raw); } catch { return; }
      if (!msg || typeof msg.type !== 'string') return;
      const att = ws.deserializeAttachment() || {};
      const now = Date.now();

      if (msg.type === 'hello') {
        if (msg.playerId) {
          const p = room.rejoin(this.room, msg.playerId, msg.token);
          if (!p) { this.send(ws, { type: 'fatal', error: 'Couldn’t get back into the room. Join again with your name.', clear: true }); try { ws.close(1008, 'bad token'); } catch { /* closed */ } return; }
          ws.serializeAttachment({ playerId: p.id });
        } else if (msg.join) {
          const res = room.reduce(this.room, { connected: this.connectedIds() }, { type: 'join', name: msg.join, hostKey: msg.hostKey }, now);
          if (res.error) { this.send(ws, { type: 'error', error: res.error }); return; }
          await this.save();
          ws.serializeAttachment({ playerId: res.data.playerId });
          this.send(ws, { type: 'joined', ...res.data });
        } else {
          this.send(ws, { type: 'lobby', phase: this.room.phase, count: this.room.players.length });
          return;
        }
        this.broadcast();
        return;
      }
      if (!att.playerId) return;

      const res = room.reduce(this.room, { playerId: att.playerId, connected: this.connectedIds() }, msg, now);
      if (res.error) { this.send(ws, { type: 'error', error: res.error }); return; }
      await this.save();
      this.dropGone();
      this.broadcast();
    }

    // A phone went away: note when, so others can take over as Host after a short wait, and tell everyone.
    async webSocketClose(ws) {
      try { ws.close(); } catch { /* already closed */ }
      await this.ready;
      if (!this.room) return;
      const { playerId } = ws.deserializeAttachment() || {};
      if (playerId && !this.connectedIds(ws).has(playerId)) { this.room.seen[playerId] = Date.now(); await this.save(); }
      this.broadcast(ws);
    }

    async webSocketError(ws) { await this.webSocketClose(ws); }
  };
}
