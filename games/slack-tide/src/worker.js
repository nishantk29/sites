// Slack Tide's Worker: the static game, rooms so everyone plays from their own phone, and a TV that watches a room.
// The room server is shared (packages/rooms). The only thing added here is the TV: a socket that says `screen` gets the
// open table after every change and can do nothing else.
import { DurableObject } from 'cloudflare:workers';
import { roomWorker } from './rooms/worker.js';
import { seatsClass } from './rooms/seats-worker.js';
import { room, screenView } from '../public/js/room.js';

export function withScreens(Base) {
  return class extends Base {
    screens(except = null) { return this.sockets().filter((s) => s.screen && s.ws !== except); }

    tellScreens(except = null) {
      const list = this.screens(except);
      if (!this.room || !list.length) return;
      const view = screenView(this.room, this.connectedIds(except));
      for (const { ws } of list) this.send(ws, view);
    }

    // The Host's table size. The shared lobby has no way to send a game's own setting, so it comes as a request that
    // carries the phone's saved seat token.
    async fetch(request) {
      if (new URL(request.url).pathname !== '/api/seats') return super.fetch(request);
      await this.ready;
      let body; try { body = await request.json(); } catch { body = null; }
      const me = this.room && body && room.rejoin(this.room, body.playerId, body.token);
      if (!me) return new Response('Not your room', { status: 403 });
      const res = room.reduce(this.room, { playerId: me.id, connected: this.connectedIds() }, { type: 'settings', settings: { seats: body.seats } });
      if (res.error) return new Response(res.error, { status: 409 });
      await this.save();
      this.broadcast();
      return new Response(null, { status: 204 });
    }

    async webSocketMessage(ws, raw) {
      await this.ready;
      if (this.room && raw === '{"type":"screen"}') {
        ws.serializeAttachment({ playerId: null, screen: true });
        this.send(ws, screenView(this.room, this.connectedIds()));
        return;
      }
      await super.webSocketMessage(ws, raw);
    }

    broadcast(except = null) { super.broadcast(except); this.tellScreens(except); }

    // A computer's turn is sent from inside the base class, past broadcast(), so the TV is told here too.
    async due() { await super.due(); this.tellScreens(); }
  };
}

// POST /api/seats { code, playerId, token, seats }: handed to that room.
async function routes(request, env, ctx, url) {
  if (url.pathname !== '/api/seats' || request.method !== 'POST') return null;
  const text = await request.text();
  let code; try { code = String(JSON.parse(text).code).toUpperCase(); } catch { code = ''; }
  if (!/^[A-Z]{6}$/.test(code)) return new Response('No such room', { status: 404 });
  return env.ROOM.get(env.ROOM.idFromName(code)).fetch('https://room/api/seats', { method: 'POST', body: text });
}

export default roomWorker({ routes });
export const Room = withScreens(seatsClass(DurableObject, room));
