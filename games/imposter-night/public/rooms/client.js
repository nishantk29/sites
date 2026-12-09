// The phone's side of a room: make one, join one, get back in after a reload, and send moves.
// One per game page. `onChange()` runs whenever there is something new to draw.
// Copied from packages/rooms; edit it there.
import { connect } from './net.js';

const read = (k) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } };
const write = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };

export const CODE_RE = /^[A-Z]{6}$/;
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6);

// The exact address a player opens to join; the QR, Copy and Share all use it.
export const joinUrl = (code, origin = location.origin) => `${origin}/?room=${code}`;

// A room code in the address (?room=ABCDEF, or #join=ABCDEF from older links). Removes it, so a reload does not rejoin.
export function codeFromLink() {
  const url = new URL(location.href);
  const raw = url.searchParams.get('room') || (url.hash.match(/join[=/]([A-Za-z]{6})/) || [])[1];
  if (!raw) return null;
  url.searchParams.delete('room');
  if (/join/.test(url.hash)) url.hash = '';
  try { history.replaceState(history.state, '', url.pathname + url.search + url.hash); } catch { /* sandboxed */ }
  const code = cleanCode(raw);
  return CODE_RE.test(code) ? code : null;
}

export function roomClient({ key, onChange = () => {} }) {
  const SKEY = `${key}:room`, NKEY = `${key}:name`;
  const S = { view: null, net: 'idle', error: '', busy: false, code: null, received: 0 };
  let conn = null, sess = read(SKEY);
  const changed = () => onChange(S);

  function open(s) {
    sess = s; write(SKEY, s);
    S.code = s.code; S.net = 'connecting'; S.error = '';
    conn?.close();
    conn = connect({
      code: s.code,
      hello: () => (sess.playerId && sess.token ? { type: 'hello', playerId: sess.playerId, token: sess.token } : { type: 'hello', join: sess.name, hostKey: sess.hostKey || undefined }),
      onJoined: (m) => { sess = { ...sess, playerId: m.playerId, token: m.token }; write(SKEY, sess); },
      onState: (m) => { S.view = m; S.received = Date.now(); S.busy = false; changed(); },
      onError: (e) => { S.error = e; S.busy = false; if (!S.view) { conn?.close(); conn = null; S.net = 'idle'; if (!sess.playerId) { write(SKEY, null); sess = null; } } changed(); },
      onFatal: (m) => { S.error = m.error; S.view = null; S.net = 'idle'; conn = null; if (m.clear) { write(SKEY, null); sess = null; } changed(); },
      onStatus: (st) => { S.net = st; changed(); },
    });
    changed();
  }

  return {
    S,
    get active() { return !!conn; },
    savedName: () => read(NKEY) || '',
    saved: () => sess,

    // Make a room and join it as its Host.
    async host(name) {
      S.busy = true; S.error = ''; changed();
      write(NKEY, name);
      try {
        const r = await fetch('/api/create', { method: 'POST' });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Couldn’t make a room. Try again.');
        open({ code: d.code, hostKey: d.hostKey, name });
      } catch (e) {
        S.busy = false;
        S.error = navigator.onLine === false ? 'Rooms need an internet connection.' : (e.message || 'Couldn’t make a room. Try again.');
        changed();
      }
    },

    // Join someone else's room by its code.
    async join(code, name) {
      code = cleanCode(code);
      if (!CODE_RE.test(code)) { S.error = 'The room code is 6 letters.'; changed(); return; }
      S.busy = true; S.error = ''; changed();
      write(NKEY, name);
      try {
        const d = await (await fetch(`/api/room/${code}`)).json();
        if (!d.exists) { S.busy = false; S.error = `There is no room ${code}. Check the code with the Host.`; changed(); return; }
      } catch {
        S.busy = false; S.error = 'Rooms need an internet connection.'; changed(); return;
      }
      const same = sess && sess.code === code && sess.playerId ? sess : null;
      open(same || { code, name });
    },

    // Back into the room this phone was in before a reload. False when there is none.
    async resume() {
      if (!sess?.code || !sess.playerId) return false;
      try { if (!(await (await fetch(`/api/room/${sess.code}`)).json()).exists) { write(SKEY, null); sess = null; return false; } } catch { /* offline: try anyway */ }
      open(sess);
      return true;
    },

    send(msg) {
      S.error = '';
      if (!conn?.send(msg)) { S.error = 'Not connected yet. Try again in a moment.'; changed(); }
    },

    // Leave for good: the seat goes, and this phone forgets the room.
    leave() {
      if (S.view?.me) conn?.send({ type: 'leave' });
      setTimeout(() => conn?.close(), 150);
      write(SKEY, null); sess = null; conn = null;
      S.view = null; S.net = 'idle'; S.code = null; S.error = '';
      changed();
    },

    // Stop drawing the room on this phone but keep the seat (for a "back to menu" that can come back).
    pause() { conn?.close(); conn = null; S.view = null; S.net = 'idle'; changed(); },
    clearError() { S.error = ''; changed(); },
  };
}
