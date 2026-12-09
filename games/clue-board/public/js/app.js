// Clue Board shell: home, join, lobby, editor and rules screens, and the three ways to play:
//   room    the Host's device runs a room; players join on their own phones with a 6-letter code
//   tv      a read-only screen for a laptop on the TV (shows the board, never an answer)
//   local   one device, no network: the Host judges and taps who buzzed (works offline)
import { h, mark, keepFocus, field, drafts } from './dom.js';
import { newRoom, reduce, viewFor, MAX_PLAYERS, MAX_TEAMS, unitFor } from './room.js';
import { connect } from './net.js';
import { session, local as localStore } from './store.js';
import { loadStarter, pool, editorScreen } from './editor.js';
import { gameScreen } from './game-ui.js';
import { COLS } from './engine.js';
import { deal } from './content.js';
import { loadFresh, freshLine } from './fresh.js';

const app = document.getElementById('app');
const S = { screen: 'home', starter: { categories: [], finals: [] }, st: null, conn: null, localRoom: null, hostId: null, kind: null, error: '', net: 'online', joinCode: '', starterLoaded: false, fresh: [], freshState: 'idle' };
// The starter clues hold answers, so only the Host's paths fetch them. A player's phone or the TV never does.
const needStarter = async () => { needFresh(); if (!S.starterLoaded) { S.starter = await loadStarter(); S.starterLoaded = true; } };
// Fresh categories are a bonus: started in the background, never awaited, and the built-in set is what a game uses until they arrive.
function needFresh() {
  if (S.freshState !== 'idle') return;
  S.freshState = 'loading';
  let storage = null; try { storage = localStorage; } catch { /* blocked */ }
  loadFresh({ storage }).then((r) => { S.fresh = r.categories; S.freshState = r.status; if (S.screen === 'lobby' || S.screen === 'editor') render(); });
}

const btn = (label, onclick, look = 'secondary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${look}`, onclick, ...extra }, label);
const link = (label, href, look = 'secondary') => h('a', { class: `f-btn f-btn--${look}`, href }, label);
const title = (t) => h('h2', { class: 'screen-title' }, t);

// ---- one-phone game: a local room run by the same reducer the Worker uses ----
function actorFor(room, msg) {
  if (msg.type !== 'buzz') return { playerId: S.hostId };
  const p = room.players.find((x) => !x.host && unitFor(room, x) === msg.unit);
  return { playerId: p?.id };
}
function localSend(msg) {
  const room = S.localRoom;
  const r = reduce(room, actorFor(room, msg), msg);
  if (r.error) S.error = r.error; else S.error = '';
  localStore.save(room);
  if (S.screen === 'lobby' || S.screen === 'play') S.screen = room.game ? 'play' : 'lobby';
  render();
}
function newLocal() {
  S.kind = 'local'; S.localRoom = newRoom('LOCAL', 'local');
  S.hostId = reduce(S.localRoom, {}, { type: 'join', name: 'Host', hostKey: 'local' }).data.playerId;
  S.screen = 'lobby'; localStore.save(S.localRoom);
}
function resumeLocal() {
  const room = localStore.load();
  if (!room) return false;
  S.kind = 'local'; S.localRoom = room; S.hostId = room.players.find((p) => p.host)?.id;
  S.screen = room.game ? 'play' : 'lobby';
  return true;
}
const localState = () => viewFor(S.localRoom, { playerId: S.hostId }, new Set(S.localRoom.players.map((p) => p.id)));

// ---- rooms ----
async function createRoom() {
  S.error = ''; render();
  try {
    await needStarter();
    const r = await fetch('/api/create', { method: 'POST' });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || 'Could not create a room.');
    session.save({ code: d.code, hostKey: d.hostKey, host: true });
    S.kind = 'room'; S.screen = 'lobby'; join({ code: d.code, host: true, hostKey: d.hostKey, name: 'Host' });
  } catch (e) { S.error = navigator.onLine ? e.message : 'Rooms need a connection. One phone works offline.'; render(); }
}

function join({ code, name, host, hostKey }) {
  S.conn?.close();
  const saved = session.load();
  const sess = saved && saved.code === code ? saved : { code, hostKey: hostKey || null, host: !!host };
  S.kind = 'room'; S.st = null;
  S.conn = connect({
    code,
    hello: () => (sess.playerId ? { type: 'hello', playerId: sess.playerId, token: sess.token } : { type: 'hello', join: name, hostKey: sess.hostKey || undefined }),
    onJoined: (m) => { sess.playerId = m.playerId; sess.token = m.token; session.save(sess); },
    onState: (m) => { S.st = m; S.error = ''; S.screen = m.phase === 'lobby' ? 'lobby' : 'play'; render(); },
    onError: (e) => { S.error = e; render(); },
    onFatal: (m) => { S.error = m.error; if (m.clear) session.clear(); S.conn = null; S.st = null; S.screen = 'home'; render(); },
    onStatus: (n) => { S.net = n; render(); },
  });
  S.screen = 'wait'; render();
}
function watchTv(code) {
  S.conn?.close(); S.kind = 'tv'; S.st = null;
  S.conn = connect({ code, hello: () => ({ type: 'hello', screen: true }), onState: (m) => { S.st = m; S.screen = m.phase === 'lobby' ? 'lobby' : 'play'; render(); },
    onFatal: (m) => { S.error = m.error; S.screen = 'home'; render(); }, onStatus: (n) => { S.net = n; render(); } });
  S.screen = 'wait'; render();
}

const roomApi = () => ({ send: (m) => S.conn?.send(m), home: leave });
const localApi = () => ({ send: localSend, local: true, buzzAs: (unit) => localSend({ type: 'buzz', unit }), home: leave });
function leave() {
  if (S.kind === 'local' && S.localRoom?.game?.phase === 'over') localStore.clear();
  S.conn?.close(); S.conn = null; S.st = null; S.screen = 'home'; session.clear(); history.replaceState(null, '', location.pathname); render(); }

// ---- screens ----
function home() {
  const saved = localStore.load();
  return h('main', { class: 'wrap' }, mark('hero-mark'), h('h1', { class: 'wordmark' }, 'Clue Board'),
    h('p', { class: 'lede' }, 'Trivia on a big board. Pick a clue, buzz in from your phone, and bet it all on the final.'),
    h('div', { class: 'spacer' }),
    S.error ? h('p', { class: 'error', role: 'alert' }, S.error) : null,
    h('div', { class: 'stack' },
      btn('Host a game', createRoom, 'primary'),
      btn('Join a game', () => { S.screen = 'join'; render(); }),
      btn('One phone, no room', async () => { await needStarter(); newLocal(); render(); }),
      saved?.game && saved.phase !== 'lobby' ? btn('Resume one-phone game', async () => { await needStarter(); resumeLocal(); render(); }) : null,
      btn('Board editor', async () => { await needStarter(); S.screen = 'editor'; render(); }),
      btn('How to play', () => { S.screen = 'how'; render(); }),
      link('All games', 'https://gamenight.hatethespurs.com/')));
}

function how() {
  const p = (t) => h('p', { class: 'lede' }, t);
  return h('main', { class: 'wrap' }, title('How to play'),
    p('Each round has a board of six categories with five clues each. The player in control picks a clue. The Host reads it and opens the buzzers. First to buzz answers out loud.'),
    p('The Host judges: right adds the clue value and gives you control; wrong takes it away and reopens the buzzers for everyone else.'),
    p('Some clues are wager clues. Only the player in control plays one, and bets from 5 up to their score (or the top clue value if that is more).'),
    p('Round two doubles the values. Then everyone with a positive score makes a secret wager and answers the final clue on paper. Most money wins.'),
    p('Teams: players share a team score. One phone: the Host taps who buzzed, and the phone is the whole game.'),
    h('div', { class: 'spacer' }), btn('Back', () => { S.screen = 'home'; render(); }, 'primary'));
}

function joinScreen() {
  const code = field('j-code', { maxlength: 6, autocapitalize: 'characters', autocomplete: 'off', 'aria-label': 'Room code', placeholder: 'ABCDEF' });
  const name = field('j-name', { maxlength: 20, autocomplete: 'nickname', 'aria-label': 'Your name', placeholder: 'Your name' });
  if (S.joinCode && !('j-code' in drafts)) { code.value = S.joinCode; drafts['j-code'] = S.joinCode; }
  return h('main', { class: 'wrap' }, title('Join a game'),
    h('form', { class: 'stack', onsubmit: async (e) => {
      e.preventDefault();
      const c = (drafts['j-code'] || '').trim().toUpperCase(); const n = (drafts['j-name'] || '').trim();
      if (!/^[A-Z]{6}$/.test(c)) { S.error = 'The code is 6 letters.'; return render(); }
      if (!n) { S.error = 'Type a name to join.'; return render(); }
      try { const r = await fetch(`/api/room/${c}`); if (!(await r.json()).exists) { S.error = 'No room with that code.'; return render(); } } catch { S.error = 'Could not reach the game. Check your connection.'; return render(); }
      session.clear(); join({ code: c, name: n });
    } }, h('label', { for: 'j-code' }, 'Room code'), code, h('label', { for: 'j-name' }, 'Your name'), name,
    S.error ? h('p', { class: 'error', role: 'alert' }, S.error) : null,
    h('button', { type: 'submit', class: 'f-btn f-btn--primary' }, 'Join'),
    btn('Back', () => { S.error = ''; S.screen = 'home'; render(); })));
}

function lobby() {
  const st = S.kind === 'local' ? localState() : S.st;
  const L = st.lobby; const host = st.role === 'host'; const teams = L.settings.mode === 'teams';
  const api = S.kind === 'local' ? localApi() : roomApi();
  const seated = L.players.filter((p) => !p.host);
  const poolNow = pool(S.starter, S.fresh);
  const rounds = S.rounds ?? (L.settings.rounds === 1 ? 1 : 2);
  const code = L.code;
  const url = `${location.origin}/#join=${code}`;
  const rows = seated.map((p) => h('li', { class: 'prow' }, h('span', { class: 'pname' }, p.name, p.id === st.me?.id ? ' (you)' : '', S.kind === 'room' && !p.connected ? ' (away)' : ''),
    teams ? h('select', { 'aria-label': `Team for ${p.name}`, disabled: !host && p.id !== st.me?.id, onchange: (e) => api.send({ type: 'team', id: p.id, team: Number(e.target.value) }) },
      [...Array(L.settings.teams).keys()].map((i) => h('option', { value: i + 1, selected: p.team === i + 1 }, `Team ${i + 1}`))) : null,
    host ? h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'aria-label': `Remove ${p.name}`, onclick: () => api.send({ type: 'kick', id: p.id }) }, 'Remove') : null));
  const out = [title(S.kind === 'local' ? 'One phone' : 'Lobby')];
  if (S.kind === 'room' && host) out.push(h('div', { class: 'codebox' }, h('p', { class: 'label' }, 'Room code'), h('p', { class: 'code', 'aria-label': code.split('').join(' ') }, code),
    h('p', { class: 'muted' }, `Players go to ${location.host}, tap Join a game and type the code, or open ${url}`),
    h('p', { class: 'muted' }, `For a TV, open ${location.origin}/#tv=${code} on a laptop.`)));
  if (S.kind === 'room' && !host) out.push(h('p', { class: 'lede' }, `You are in room ${code}. Waiting for the Host to start.`));
  if (S.kind === 'tv') out.push(h('div', { class: 'codebox' }, h('p', { class: 'label' }, 'Join at ' + location.host), h('p', { class: 'code' }, code)));
  out.push(h('h3', { class: 'sub' }, `Players (${seated.length}/${MAX_PLAYERS})`), seated.length ? h('ul', { class: 'plist' }, rows) : h('p', { class: 'muted' }, 'Nobody has joined yet.'));
  if (S.kind === 'local' && host) {
    const nm = field('l-name', { maxlength: 20, 'aria-label': 'Player name', placeholder: 'Player name', autocomplete: 'off' });
    out.push(h('form', { class: 'addrow', onsubmit: (e) => { e.preventDefault(); const n = (drafts['l-name'] || '').trim(); delete drafts['l-name']; if (n) localSend({ type: 'join', name: n }); else render(); } },
      nm, h('button', { type: 'submit', class: 'f-btn f-btn--secondary' }, 'Add player')));
    // joining needs no socket here: the local room joins players directly
  }
  if (host) {
    const opt = (label, on, fn) => h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'aria-pressed': String(on), onclick: fn }, label);
    out.push(h('h3', { class: 'sub' }, 'Setup'),
      h('div', { class: 'f-btn-row' }, opt('Everyone for themselves', !teams, () => api.send({ type: 'settings', mode: 'players' })), opt('Teams', teams, () => api.send({ type: 'settings', mode: 'teams' }))),
      teams ? h('div', { class: 'f-btn-row' }, [2, 3, 4].filter((n) => n <= MAX_TEAMS).map((n) => opt(`${n} teams`, L.settings.teams === n, () => api.send({ type: 'settings', teams: n })))) : null,
      h('div', { class: 'f-btn-row' }, opt('Two rounds', rounds === 2, () => { S.rounds = 2; localSettingRounds(2); }), opt('One round', rounds === 1, () => { S.rounds = 1; localSettingRounds(1); })),
      h('p', { class: 'muted' }, `${poolNow.categories.length} categories and ${poolNow.finals.length} final clues in your pool. Two rounds need ${COLS * 2} categories, one round ${COLS}.`),
      h('p', { class: 'muted', role: 'status' }, freshLine(S.freshState)),
      btn('Board editor', () => { S.screen = 'editor'; render(); }));
    if (S.error) out.push(h('p', { class: 'error', role: 'alert' }, S.error));
    out.push(h('div', { class: 'spacer' }), h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: () => startGame(api, poolNow, rounds) }, 'Start game'));
  } else if (S.kind === 'room') {
    if (teams) out.push(h('p', { class: 'muted' }, 'The Host set up teams. Pick yours in the list above.'));
  }
  out.push(btn('Leave', leave));
  return h('main', { class: 'wrap lobby' }, out);
}
// Deal on the Host's device and send only the 6 or 12 categories and the one final the game uses, so the message stays small.
function startGame(api, poolNow, rounds) {
  const d = deal(poolNow.categories, poolNow.finals, { rounds, seed: Math.floor(Math.random() * 4294967296) });
  if (d.error) { S.error = d.error; return render(); }
  S.error = '';
  api.send({ type: 'start', rounds, content: { categories: d.boards.flat(), finals: [d.final] } });
}
// The round count rides on the start message; keep the toggle in the UI only.
function localSettingRounds(n) { S.rounds = n; render(); }

function waiting() {
  return h('main', { class: 'wrap' }, h('p', { class: 'lede', role: 'status' }, S.net === 'offline' ? 'Reconnecting…' : 'Joining the room…'),
    S.error ? h('p', { class: 'error', role: 'alert' }, S.error) : null, h('div', { class: 'spacer' }), btn('Cancel', leave));
}

// ---- render ----
function build() {
  const sc = S.screen;
  if (sc === 'how') return how();
  if (sc === 'editor') return editorScreen(S.starter, { back: () => { S.screen = S.kind && (S.localRoom || S.st) ? 'lobby' : 'home'; render(); }, redraw: render, fresh: S.fresh });
  if (sc === 'join') return joinScreen();
  if (sc === 'wait') return waiting();
  if (sc === 'lobby') return lobby();
  if (sc === 'play') {
    const st = S.kind === 'local' ? localState() : S.st;
    if (!st?.game) return waiting();
    const el = gameScreen(st, S.kind === 'local' ? localApi() : roomApi());
    if (S.error) el.prepend(h('p', { class: 'error', role: 'alert' }, S.error));
    if (S.net === 'offline') el.prepend(h('p', { class: 'error', role: 'status' }, 'Offline. Reconnecting…'));
    return el;
  }
  return home();
}
function render() { keepFocus(() => app.replaceChildren(build())); document.documentElement.dataset.pwaQuiet = S.screen === 'play' ? '1' : ''; }
document.addEventListener('cb-redraw', render);

// ---- boot ----
function route() {
  const hash = location.hash;
  const t = hash.match(/^#tv=([A-Za-z]{6})$/); const j = hash.match(/^#join=([A-Za-z]{6})$/);
  if (t) return watchTv(t[1].toUpperCase());
  if (j) { S.joinCode = j[1].toUpperCase(); S.screen = 'join'; return render(); }
  const saved = session.load();
  if (saved?.playerId && navigator.onLine) { if (saved.host) needStarter(); return join({ code: saved.code, host: saved.host }); }
  render();
}
render();
route();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
