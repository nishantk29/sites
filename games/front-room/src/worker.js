// Front Room's Worker: the static pages, the shared room server (packages/rooms), and two things the pack adds.
// A TV: a socket that says `screen` is sent the open view after every change and can do nothing else. And a clock: the
// room's one alarm fires when the game's `until` passes, so a round ends on time even when every phone is asleep.
import { DurableObject } from 'cloudflare:workers';
import { roomWorker, roomClass, ROOM_TTL_MS } from './rooms/worker.js';
import { room } from '../public/js/room.js';

const MAX_MSG = 64 * 1024; // a drawing is the biggest thing a phone sends

export function withStage(Base, ttlMs = ROOM_TTL_MS) {
  return class extends Base {
    screens(except = null) { return this.sockets().filter((s) => s.screen && s.ws !== except); }

    // One alarm does both jobs: the game's next deadline if it has one, else the room's end of life.
    async save() {
      this.room.updated = Date.now();
      const at = room.deadline(this.room) ?? this.room.updated + ttlMs;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          await this.ctx.storage.put('room', this.room);
          await this.ctx.storage.setAlarm(Math.max(at, Date.now() + 1));
          return true;
        } catch (e) { console.error(`save failed (attempt ${attempt}) for room ${this.room.code}:`, e?.message || e); }
      }
      return false;
    }

    async alarm() {
      await this.ready;
      if (!this.room) return;
      const now = Date.now();
      if (room.tick(this.room, now)) { await this.save(); this.broadcast(); return; }
      if (now >= this.room.updated + ttlMs) { await super.alarm(); return; }
      await this.save(); // woke early: set the alarm again without changing anything
    }

    // Each phone gets its own view plus the open one (without the strokes when a TV is showing them).
    broadcast(except = null) {
      const now = Date.now();
      const connected = this.connectedIds(except);
      const tvs = this.screens(except);
      const lean = room.screenFor(this.room, connected, now, { lean: tvs.length > 0 });
      for (const s of this.sockets()) {
        if (s.ws === except || !s.playerId) continue;
        const v = room.viewFor(this.room, s, connected, now);
        this.send(s.ws, { ...v, stage: lean.game, tv: tvs.length });
      }
      if (!tvs.length) return;
      const full = room.screenFor(this.room, connected, now);
      for (const { ws } of tvs) this.send(ws, { ...full, tv: tvs.length });
    }

    async webSocketMessage(ws, raw) {
      await this.ready;
      if (this.room && raw === '{"type":"screen"}') {
        ws.serializeAttachment({ playerId: null, screen: true });
        this.broadcast(); // the phones learn a TV is here, and stop drawing the stage themselves
        return;
      }
      if (this.room && room.tick(this.room, Date.now())) await this.save();
      await super.webSocketMessage(ws, raw);
    }

    async webSocketClose(ws) {
      const { screen } = ws.deserializeAttachment() || {};
      await super.webSocketClose(ws);
      if (screen && this.room) this.broadcast(ws);
    }
  };
}

export default roomWorker();
export const Room = withStage(roomClass(DurableObject, room, { maxMsg: MAX_MSG }));
