// This phone's side of a room. It has the same shape as packages/rooms' roomClient, so the shared lobby screens work
// with it, and adds what only this game needs: messages passed straight between phones while a floor is played.
import { connect } from '../rooms/net.js';
import { cleanCode, CODE_RE } from '../rooms/client.js';
import { MSG } from '../rooms/views.js';

const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const write = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };
const ROOM = 'beeswax:room', NAME = 'beeswax:name';

export function makeParty({ onChange, onNight, onSteer }) {
  const S = { view: null, net: 'idle', error: '', busy: false, code: null, received: 0 };
  let conn = null, sess = read(ROOM);
  const changed = () => onChange(S);
  function open(s) {
    sess = s; write(ROOM, s); S.code = s.code; S.net = 'connecting'; S.error = ''; conn?.close();
    conn = connect({
      code: s.code,
      hello: () => (sess.playerId && sess.token ? { type: 'hello', playerId: sess.playerId, token: sess.token } : { type: 'hello', join: sess.name, hostKey: sess.hostKey || undefined }),
      onJoined: (m) => { sess = { ...sess, playerId: m.playerId, token: m.token }; write(ROOM, sess); },
      onState: (m) => { S.view = m; S.received = Date.now(); S.busy = false; changed(); },
      onError: (e) => { S.error = e; S.busy = false; if (!S.view) { conn?.close(); conn = null; S.net = 'idle'; if (!sess.playerId) { write(ROOM, null); sess = null; } } changed(); },
      onFatal: (m) => { S.error = m.error; S.view = null; S.net = 'idle'; conn = null; if (m.clear) { write(ROOM, null); sess = null; } changed(); },
      onStatus: (st) => { S.net = st; changed(); },
      onOther: (m) => { if (m.type === 'night') onNight(m); else if (m.type === 'steer') onSteer(m); },
    });
    changed();
  }
  const fail = (e) => { S.busy = false; S.error = e; changed(); };
  return {
    S, savedName: () => read(NAME) || '', saved: () => sess,
    async host(name) {
      S.busy = true; S.error = ''; changed(); write(NAME, name);
      try { const r = await fetch('/api/create', { method: 'POST' }), d = await r.json(); if (!r.ok) throw new Error(d.error || MSG.noRoom); open({ code: d.code, hostKey: d.hostKey, name }); } catch (e) { fail(navigator.onLine === false ? MSG.offline : e instanceof SyntaxError || e instanceof TypeError ? MSG.noRoom : e.message); }
    },
    async join(code, name) {
      code = cleanCode(code); if (!CODE_RE.test(code)) return fail(MSG.badCode(6));
      S.busy = true; S.error = ''; changed(); write(NAME, name);
      try { if (!(await (await fetch(`/api/room/${code}`)).json()).exists) return fail(MSG.notFound(code)); } catch { return fail(MSG.offline); }
      open(sess && sess.code === code && sess.playerId ? sess : { code, name });
    },
    async resume() {
      if (!sess?.code || !sess.playerId) return false;
      try { if (!(await (await fetch(`/api/room/${sess.code}`)).json()).exists) { write(ROOM, null); sess = null; return false; } } catch { /* offline: try anyway */ }
      open(sess); return true;
    },
    send(msg) { S.error = ''; if (!conn?.send(msg)) { S.error = 'Not connected yet. Try again in a moment.'; changed(); } },
    // sent many times a second, so a lost one is simply followed by the next
    pass(msg) { conn?.send(msg); },
    leave() { if (S.view?.me) conn?.send({ type: 'leave' }); const c = conn; setTimeout(() => c?.close(), 150); write(ROOM, null); sess = null; conn = null; Object.assign(S, { view: null, net: 'idle', code: null, error: '' }); changed(); },
    clearError() { S.error = ''; },
  };
}
