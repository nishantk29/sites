// A stand-in for the Durable Object runtime, so the room Worker can be played by several simulated phones in Node.
import { roomClass } from '../src/rooms/worker.js';

class FakeSocket {
  constructor(room) { this.room = room; this.att = null; this.inbox = []; this.closed = false; }
  serializeAttachment(a) { this.att = structuredClone(a); }
  deserializeAttachment() { return this.att; }
  send(s) { if (this.closed) throw new Error('closed'); this.inbox.push(s); }
  close() { this.closed = true; }
}

export function makeHarness(room, opts) {
  const store = new Map();
  const sockets = [];
  const ctx = {
    storage: {
      get: async (k) => structuredClone(store.get(k)),
      put: async (k, v) => { store.set(k, structuredClone(v)); },
      setAlarm: async () => {},
      deleteAll: async () => { store.clear(); },
    },
    blockConcurrencyWhile: (fn) => fn(),
    acceptWebSocket: (ws) => sockets.push(ws),
    getWebSockets: () => sockets.filter((s) => !s.closed),
  };
  globalThis.WebSocketPair = function WebSocketPair() { const s = new FakeSocket(); return [s, s]; };
  const Room = roomClass(class { constructor() {} }, room, opts);
  let obj = new Room(ctx, {});
  return {
    ctx, store, sockets,
    async init(code = 'ABCDEF', hostKey = 'key') {
      await obj.fetch(new Request('https://room/init', { method: 'POST', body: JSON.stringify({ code, hostKey }) }));
    },
    // The room went to sleep (hibernation): a new object, same storage and sockets.
    async hibernate() { obj = new Room(ctx, {}); await obj.ready; },
    phone() {
      const ws = obj.open();
      const p = {
        ws,
        say: async (m) => { await obj.webSocketMessage(ws, typeof m === 'string' ? m : JSON.stringify(m)); },
        all: () => ws.inbox.map((s) => (s === 'pong' ? s : JSON.parse(s))),
        last: (type = 'state') => p.all().filter((m) => m.type === type).at(-1),
        drop: async () => { ws.closed = true; await obj.webSocketClose(ws); },
      };
      return p;
    },
    get room() { return obj.room; },
  };
}
