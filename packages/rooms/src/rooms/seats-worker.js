// The Durable Object for a seats game (public/rooms/seats.js): the shared room class plus a clock, so computers play,
// a phone that has gone quiet is noticed, and a game with nobody in it costs nothing. The base class is unchanged, so
// the games that don't use seats run exactly as before.
//
//   import { DurableObject } from 'cloudflare:workers';
//   import { roomWorker } from './rooms/worker.js';
//   import { seatsClass } from './rooms/seats-worker.js';
//   import { room } from '../public/js/room.js';
//   export default roomWorker();
//   export const Room = seatsClass(DurableObject, room);
//
// Waits of a few seconds (a computer's turn) use a timer, which keeps the room in memory. Longer waits (someone who
// may come back) use the room's one alarm, so the room can hibernate and is not billed while people think.
// Copied from packages/rooms; edit it there and run `npm run sync-kit`.
import { roomClass, ROOM_TTL_MS } from './worker.js';

export const QUIET_MS = 55000; // a phone on screen pings every 20 s (net.js); this long without one and it is gone
const TIMER_MAX = 5000;

export function seatsClass(Base, room, { ttlMs = ROOM_TTL_MS, timers = { set: (fn, ms) => setTimeout(fn, ms), clear: (t) => clearTimeout(t) }, ...opts } = {}) {
  return class SeatsRoom extends roomClass(Base, room, { ttlMs, ...opts }) {
    constructor(ctx, env) {
      super(ctx, env);
      this.timer = null;
      this.alarmAt = null;
      this.ready = this.ready.then(async () => { this.alarmAt = (await ctx.storage.getAlarm()) ?? null; });
    }

    // One write per change, not two: the alarm is only moved when there is none. alarm() works out what is due.
    async save() {
      this.room.updated = Date.now();
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          await this.ctx.storage.put('room', this.room);
          if (this.alarmAt === null) await this.setAlarm(this.room.updated + ttlMs);
          return true;
        } catch (e) { console.error(`save failed (attempt ${attempt}):`, e?.message || e); }
      }
      return false;
    }

    async setAlarm(at) { this.alarmAt = at; await this.ctx.storage.setAlarm(at); }

    // When we last heard from a phone: its last message, or the last ping the runtime answered for us. A socket that has
    // only just said hello has no time yet, so that is now.
    heard(ws) {
      const pinged = this.ctx.getWebSocketAutoResponseTimestamp?.(ws);
      return Math.max(ws.deserializeAttachment()?.heard ?? Date.now(), pinged ? pinged.getTime() : 0);
    }

    // A phone counts as here when its page is on screen and it has been heard from lately. A locked iPhone keeps its
    // socket open for minutes, so an open socket alone proves nothing.
    connectedIds(except = null) {
      const now = Date.now();
      return new Set(this.sockets().filter((s) => s.playerId && s.ws !== except && !s.hidden && now - this.heard(s.ws) < QUIET_MS).map((s) => s.playerId));
    }

    note(ws, extra = {}) { ws.serializeAttachment({ ...(ws.deserializeAttachment() || {}), heard: Date.now(), ...extra }); }

    async webSocketMessage(ws, raw) {
      await this.ready;
      this.note(ws);
      if (this.room && typeof raw === 'string' && raw.length < 64 && raw.includes('"away"')) {
        let msg = null; try { msg = JSON.parse(raw); } catch { /* not ours */ }
        if (msg?.type === 'away') { this.note(ws, { hidden: !!msg.away }); this.broadcast(); return; }
      }
      await super.webSocketMessage(ws, raw);
      this.note(ws); // a hello replaces the attachment
    }

    broadcast(except = null) {
      if (this.update(except)) this.save();
      super.broadcast(except);
      this.arm(except);
    }

    // Presence, then anything already due. Returns true when the room changed.
    update(except = null) {
      const now = Date.now(), connected = this.connectedIds(except);
      const last = (id) => Math.max(0, ...this.sockets().filter((s) => s.playerId === id && !s.hidden).map((s) => this.heard(s.ws)));
      // A phone that went quiet was last here when we last heard from it; one that closed or was hidden, just now.
      const since = (id) => { const t = last(id); return t && now - t >= QUIET_MS ? t : now; };
      const moved = room.presence(this.room, { connected, since });
      return room.tick(this.room, { connected, now }) || moved;
    }

    arm(except = null) {
      timers.clear(this.timer); this.timer = null;
      if (!this.room) return;
      const now = Date.now(), connected = this.connectedIds(except);
      let at = room.wake(this.room, { connected, now });
      // While the game waits for people, look again when the first of them could have gone quiet.
      if (this.room.phase === 'play' && connected.size > 1) {
        const quiet = Math.min(...this.sockets().filter((s) => connected.has(s.playerId) && !s.hidden).map((s) => this.heard(s.ws) + QUIET_MS));
        at = Math.min(at ?? Infinity, Math.max(quiet, now + TIMER_MAX + 1));
      }
      if (at === null || at === Infinity) return;
      if (at - now <= TIMER_MAX) { this.timer = timers.set(() => this.due(), Math.max(0, at - now)); return; }
      if (this.alarmAt === null || at < this.alarmAt) this.setAlarm(at).catch((e) => console.error('alarm not set:', e?.message || e));
    }

    // Only tell the phones when something changed for them.
    async due() {
      await this.ready;
      this.timer = null;
      if (!this.room) return;
      if (this.update()) { await this.save(); super.broadcast(); }
      this.arm();
    }

    async alarm() {
      await this.ready;
      this.alarmAt = null;
      if (!this.room) return;
      if (Date.now() >= this.room.updated + ttlMs) { timers.clear(this.timer); await super.alarm(); return; }
      await this.due();
      if (this.alarmAt === null) await this.setAlarm(this.room.updated + ttlMs);
    }
  };
}
