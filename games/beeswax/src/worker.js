// Beeswax's Worker: the static pages, the shared room server (packages/rooms), and one thing this game adds. The Host's
// screen runs the night, so while a floor is being played the room only passes messages on: the Host's picture of the
// night to everyone else, and everyone's steering to the Host. Neither is saved; the lobby and results are, as usual.
import { DurableObject } from 'cloudflare:workers';
import { roomWorker, roomClass } from './rooms/worker.js';
import { room } from '../public/js/room.js';

export const NIGHT = '{"type":"night"', STEER = '{"type":"steer"', BIGGEST = 6000;

export function withRelay(Base) {
  return class extends Base {
    async webSocketMessage(ws, raw) {
      const night = typeof raw === 'string' && raw.startsWith(NIGHT), steer = !night && typeof raw === 'string' && raw.startsWith(STEER);
      if (!night && !steer) return super.webSocketMessage(ws, raw);
      await this.ready;
      const me = this.room?.players.find((p) => p.id === (ws.deserializeAttachment() || {}).playerId);
      if (!me || this.room.phase !== 'play' || raw.length > BIGGEST) return;
      if (night) { if (me.host) for (const s of this.sockets()) if (s.playerId && s.ws !== ws) this.pass(s.ws, raw); return; }
      let way; try { way = JSON.parse(raw).way; } catch { return; }
      const host = this.room.players.find((p) => p.host); if (!host || ![0, 1, 2, 3].includes(way)) return;
      for (const s of this.sockets()) if (s.playerId === host.id) this.send(s.ws, { type: 'steer', by: me.id, way });
    }
    pass(ws, raw) { try { ws.send(raw); } catch { /* that phone is gone */ } }
  };
}

export default roomWorker();
export const Room = withRelay(roomClass(DurableObject, room));
