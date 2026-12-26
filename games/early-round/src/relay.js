// Passing carts between phones without saving them: see worker.js. The server writes who sent each one.
const CART = '{"type":"cart"', BIGGEST = 9000;

export function withRelay(Base) {
  return class extends Base {
    async webSocketMessage(ws, raw) {
      if (typeof raw !== 'string' || !raw.startsWith(CART)) return super.webSocketMessage(ws, raw);
      await this.ready;
      const me = this.room?.players.find((p) => p.id === (ws.deserializeAttachment() || {}).playerId);
      if (!me || this.room.phase !== 'play' || raw.length > BIGGEST) return;
      let d; try { d = JSON.parse(raw).d; } catch { return; }
      if (!Array.isArray(d) || d.length !== 4) return;
      const out = JSON.stringify({ type: 'cart', by: me.id, d });
      for (const s of this.sockets()) if (s.playerId && s.ws !== ws) try { s.ws.send(out); } catch { /* that phone is gone */ }
    }
  };
}
