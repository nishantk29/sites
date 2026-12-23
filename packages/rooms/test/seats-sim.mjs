// A seats room (public/rooms/seats.js) played by simulated phones on a clock the test controls: minutes of a game pass in
// milliseconds, and a phone can lock, drop, reload or come back at any moment. Games import it from their own tests.
import { seatsClass } from '../src/rooms/seats-worker.js';

class Socket {
  constructor() { this.att = null; this.inbox = []; this.closed = false; this.pinged = null; }
  serializeAttachment(a) { this.att = structuredClone(a); }
  deserializeAttachment() { return this.att; }
  send(s) { if (this.closed) throw new Error('closed'); this.inbox.push(JSON.parse(s)); }
  close() { this.closed = true; }
}

export async function makeTable(room, opts = {}) {
  let now = 1_800_000_000_000;
  const realNow = Date.now;
  Date.now = () => now;
  const store = new Map(), sockets = [];
  let alarm = null, timers = [], writes = 0, busy = Promise.resolve();
  const clock = { set: (fn, ms) => { const t = { fn, at: now + ms }; timers.push(t); return t; }, clear: (t) => { timers = timers.filter((x) => x !== t); } };
  const ctx = {
    storage: {
      get: async (k) => structuredClone(store.get(k)),
      put: async (k, v) => { writes += 1; store.set(k, structuredClone(v)); },
      getAlarm: async () => alarm,
      setAlarm: async (at) => { writes += 1; alarm = at; },
      deleteAll: async () => { store.clear(); alarm = null; },
    },
    blockConcurrencyWhile: (fn) => fn(),
    acceptWebSocket: (ws) => sockets.push(ws),
    getWebSockets: () => sockets.filter((s) => !s.closed),
    getWebSocketAutoResponseTimestamp: (ws) => (ws.pinged ? new Date(ws.pinged) : null),
  };
  globalThis.WebSocketPair = function WebSocketPair() { const s = new Socket(); return [s, s]; };
  const Room = seatsClass(class { constructor() {} }, room, { timers: clock, ...opts });
  let obj = new Room(ctx, {});
  await obj.fetch(new Request('https://room/init', { method: 'POST', body: JSON.stringify({ code: 'ABCDEF', hostKey: 'key' }) }));
  const flush = async () => { for (let i = 0; i < 20; i += 1) await Promise.resolve(); await busy; };

  // One person's phone. It keeps its seat token across reconnects, as the real one does in localStorage.
  function phone(name, { hostKey } = {}) {
    let ws = null, token = null;
    const p = {
      name, on: false,
      get ws() { return ws; },
      async connect() {
        ws = obj.open(); p.on = true;
        await p.say(token ? { type: 'hello', ...token } : { type: 'hello', join: name, hostKey });
        const joined = p.last('joined');
        if (joined) token = { playerId: joined.playerId, token: joined.token };
        return p;
      },
      say: async (m) => { await obj.webSocketMessage(ws, JSON.stringify(m)); await flush(); },
      // The page went away without a goodbye: `clean` false is a phone that lost its signal (the socket still looks open).
      async drop({ clean = true } = {}) { p.on = false; if (clean) { ws.closed = true; await obj.webSocketClose(ws); await flush(); } },
      all: () => ws.inbox,
      last: (type = 'state') => ws.inbox.filter((m) => m.type === type).at(-1),
      get view() { return p.last(); },
      get id() { return token?.playerId; },
    };
    return p;
  }

  return {
    phone, store, flush,
    get room() { return obj.room; },
    get now() { return now; },
    get writes() { return writes; },
    get alarm() { return alarm; },
    get timer() { return timers.length ? Math.min(...timers.map((t) => t.at)) : null; },
    // Put the room to sleep: a new object, the same storage and sockets. Only possible when no timer is running.
    async hibernate() { if (timers.length) return false; obj = new Room(ctx, {}); await obj.ready; return true; },
    // Let time pass. Open phones ping every 20 s, as net.js does; timers and the alarm go off when they are due.
    async wait(ms, phones = []) {
      const end = now + ms;
      for (;;) {
        const ping = Math.min(end, ...phones.filter((p) => p.on).map((p) => Math.max(now + 1, (p.ws.pinged || now) + 20000)));
        const next = Math.min(end, ping, ...timers.map((t) => t.at), alarm ?? Infinity);
        now = Math.max(now, next);
        for (const p of phones) if (p.on && now >= (p.ws.pinged || 0) + 20000) p.ws.pinged = now;
        const due = timers.filter((t) => t.at <= now);
        timers = timers.filter((t) => t.at > now);
        for (const t of due) { await t.fn(); await flush(); }
        if (alarm !== null && alarm <= now) { alarm = null; await obj.alarm(); await flush(); }
        if (now >= end) return;
      }
    },
    done() { Date.now = realNow; },
  };
}
