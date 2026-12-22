// The phone's side of a seats game (seats.js): opening a room at once, joining from a link, the lobby with its seats, the
// connection line, sending moves that survive a dropped connection, and the "your turn" cue. The game draws its own
// table; this hands it each new view. Load it only when Play together is used (import() from the game's app.js), so a
// game on one phone never pays for it.
//
//   const table = seatTable({
//     key: 'hearts', gameName: 'Hearts', seats: 4,
//     onScreen: (node) => {…},      // show this instead of the table (joining, or the lobby)
//     onTable: (view, info) => {…}, // draw the table. info.refused: why the last move was not taken
//     onClosed: (message) => {…},   // no longer in the room (left, removed, or it could not be opened)
//   });
//   table.host() | table.join(code) | table.resume() | table.open(code from a link)
//   table.send('play', { id })      // resent by itself after a reconnect; the server ignores a repeat
// Copied from packages/rooms; edit it there and run `npm run sync-kit`.
import { roomClient, joinUrl } from './client.js';
import { h, btn, ask, errorLine, codeCard, playerRows, joinStep, startNote, field, plural, MSG } from './views.js';
import { awake, buzz } from './device.js';

const LEVEL_WORD = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const SLOW_MS = 1500; // a blink in the connection is not worth a message

// Loaded with this file, before the game's own styles so the game can still adjust them.
export const styles = ['/rooms/rooms.css', '/rooms/seats.css'];
const loadStyles = () => Promise.all(styles.map((href) => new Promise((resolve) => {
  if (document.querySelector(`link[href="${href}"]`)) return resolve();
  const l = h('link', { rel: 'stylesheet', href, onload: resolve, onerror: resolve });
  document.head.insertBefore(l, document.querySelector('link[href^="/styles.css"]'));
})));

export function seatTable({ key, gameName, seats, onScreen, onTable, onClosed, askFn = ask }) {
  const NKEY = `${key}:name`, PAUSED = `${key}:room-paused`;
  const paused = (on) => { try { if (on) sessionStorage.setItem(PAUSED, '1'); else sessionStorage.removeItem(PAUSED); } catch { /* storage blocked */ } };
  const forgetName = () => { try { localStorage.removeItem(NKEY); } catch { /* storage blocked */ } };
  const saveName = (n) => { try { localStorage.setItem(NKEY, JSON.stringify(n)); } catch { /* storage blocked */ } };

  let joining = null;     // { code } while the join form is up
  let refused = '';       // the server's reason for turning a move down, shown once
  let sent = null;        // the move on its way: { msg, step, online }
  let online = 0;         // counts connections, so a move sent on an old one is sent again
  let shown = '';         // what the last drawn screen was made of
  let renaming = false, named = true, wasTurn = false, held = false, late = null, closed = false;
  const title = document.title;

  // One line for the connection, moved into whichever screen is up. Empty when all is well.
  const net = h('p', { class: 'st-net', role: 'status' });
  let slow = null;
  function showNet(state) {
    const bad = client.active && state !== 'online';
    if (!bad) { clearTimeout(slow); slow = null; net.textContent = ''; return; }
    if (!slow) slow = setTimeout(() => { net.textContent = navigator.onLine === false ? 'You are offline. Your seat is kept.' : 'Reconnecting. Your seat is kept.'; }, SLOW_MS);
  }

  // Never redraw under a finger: a card being dragged, or a button between press and click, would be replaced mid-tap.
  const down = () => { held = true; };
  const up = () => { setTimeout(() => { held = false; if (late) { const f = late; late = null; f(); } }, 0); };
  addEventListener('pointerdown', down, true);
  for (const e of ['pointerup', 'pointercancel']) addEventListener(e, up, true);
  const whenFree = (f) => { if (held) late = f; else f(); };

  // Tell the room when this page is off screen (another app, a locked phone), so nobody waits on a dark screen.
  const seen = () => { if (client.S.view?.me) client.send({ type: 'away', away: document.hidden }); };
  document.addEventListener('visibilitychange', seen);

  const client = roomClient({ key, onChange: changed });

  function changed(S) {
    if (closed) return;
    if (S.net === 'online' && !S.was) { online += 1; }
    S.was = S.net === 'online';
    showNet(S.net);
    if (S.view) {
      joining = null;
      if (S.error) { refused = S.error; S.error = ''; sent = null; shown = ''; }
      const g = S.view.game;
      // A move the room has not answered: gone once the table has moved on, sent again after a new connection.
      if (sent && (g?.step !== sent.step || (S.view.now !== sent.now && !g.waiting.includes(g.seat)))) sent = null;
      else if (sent && S.was && sent.online !== online && S.view.now !== sent.now) { sent.online = online; client.send(sent.msg); }
      return whenFree(draw);
    }
    if (S.busy || S.net === 'connecting' || S.net === 'offline') return whenFree(draw);
    if (S.error) {
      if (joining) return whenFree(draw);
      const m = S.error; S.error = '';
      return end(m);
    }
  }

  function draw() {
    if (closed) return;
    const S = client.S, v = S.view;
    if (!v) return paint(['wait', joining, S.busy, S.error, S.net], () => (joining ? joinForm() : waiting()));
    if (v.phase === 'lobby') { cue(false); awake(true); return paint(['lobby', v.lobby, v.me, renaming, refused, named], lobby); }
    awake(!v.over);
    const mine = v.game.seat !== null && !v.over && v.game.waiting.includes(v.game.seat) && !sent;
    const key = JSON.stringify(['table', v.game, v.over, v.me, v.lobby.players, refused, !!sent]);
    if (key === shown) return;
    shown = key;
    const why = refused; refused = '';
    onTable(v, { refused: why, sent: !!sent, newTurn: mine && !wasTurn });
    cue(mine);
  }

  // Draw a screen only when something on it changed, and keep what is being typed and where the cursor is.
  function paint(parts, build) {
    const k = JSON.stringify(parts);
    if (k === shown) return;
    shown = k; wasTurn = false;
    const old = document.activeElement?.closest?.('.rm') ? document.activeElement : null;
    const typed = old?.matches('input') ? { id: old.id, value: old.value, at: old.selectionStart } : null;
    const label = old?.getAttribute('aria-label') || old?.textContent;
    const node = build();
    node.prepend(net);
    onScreen(node);
    refused = '';
    if (typed) {
      const el = document.getElementById(typed.id);
      if (el) { el.value = typed.value; el.focus({ preventScroll: true }); try { el.setSelectionRange(typed.at, typed.at); } catch { /* not a text field */ } }
    } else if (old && label) [...node.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || b.textContent) === label)?.focus({ preventScroll: true });
  }

  // Your turn: the page's title says so (a tab in the background, a watch of the app switcher) and the phone buzzes once.
  function cue(mine) {
    if (mine && !wasTurn) buzz(30);
    document.title = mine ? `Your turn: ${title}` : title;
    wasTurn = mine;
  }

  // ---- screens ----
  const waiting = () => h('div', { class: 'rm rm-entry' }, h('p', { class: 'rm-status', role: 'status' }, 'Opening the room.'), h('div', { class: 'f-btn-row' }, btn('Back', () => end(''))));

  const joinForm = () => joinStep({
    code: joining.code, name: client.savedName(), busy: client.S.busy, error: client.S.error,
    onSubmit: (code, name) => { named = true; client.join(code, name); }, onBack: () => end(''),
  });

  const people = (v) => v.lobby.players.map((p) => ({ ...p, me: p.id === v.me?.id, away: !p.connected }));

  function levelPicker(v) {
    const now = v.lobby.settings.level;
    if (!v.me.host) return h('p', { class: 'rm-note' }, `Computers: ${LEVEL_WORD[now]}.`);
    return h('div', { class: 'st-levels' },
      h('p', { class: 'rm-label', id: 'st-level' }, 'Computer level'),
      h('div', { class: 'st-levels__row', role: 'group', 'aria-labelledby': 'st-level' }, Object.keys(LEVEL_WORD).map((l) =>
        btn(LEVEL_WORD[l], () => client.send({ type: 'settings', settings: { level: l } }), 'secondary', { class: 'f-btn f-btn--secondary st-level', 'aria-pressed': String(l === now) }))));
  }

  function nameForm(v) {
    const input = () => form.querySelector('input');
    const form = h('form', { class: 'st-name', onsubmit: (e) => {
      e.preventDefault();
      const name = input().value.trim();
      if (!name) return input().focus();
      renaming = false; named = true; saveName(name);
      if (name === v.me.name) { shown = ''; draw(); } else client.send({ type: 'rename', name });
    } },
    field('Your name', { id: 'st-name', type: 'text', maxlength: 16, autocomplete: 'nickname', autocapitalize: 'words', enterkeyhint: 'done', value: named ? v.me.name : '', placeholder: named ? null : v.me.name }),
    h('button', { type: 'submit', class: 'f-btn f-btn--secondary' }, 'Save'));
    return form;
  }

  function seatRows(v) {
    const rename = btn('Change name', () => { renaming = true; draw(); document.getElementById('st-name')?.focus(); }, 'secondary', { class: 'f-btn f-btn--secondary st-rename' });
    const list = playerRows(people(v).map((p) => (p.me && v.phase === 'lobby' && named && !renaming ? { ...p, node: rename } : p)),
      { onRemove: v.me?.host ? (p) => client.send({ type: 'kick', id: p.id }) : null, roundWord: 'game', askFn });
    if (v.phase === 'lobby') for (let i = v.lobby.players.length; i < seats; i += 1) list.append(h('li', { class: 'rm-player st-open' }, h('span', { class: 'rm-dot', 'aria-hidden': 'true' }), h('span', { class: 'rm-name' }, 'Open seat'), h('span', { class: 'rm-tag' }, 'a computer plays it')));
    return list;
  }

  const code = (v) => codeCard({ code: v.lobby.code, url: joinUrl(v.lobby.code), gameName, note: 'Scan the code, or open the link, to join on your own phone.' });

  function lobby() {
    const v = client.S.view, host = v.me.host, n = v.lobby.players.length;
    return h('div', { class: 'rm rm-lobby' },
      h('div', { class: 'rm-lead' }, code(v)),
      h('div', { class: 'rm-side' },
        h('h1', { class: 'rm-title' }, `${plural(n, 'player')} in the room`),
        renaming || !named ? nameForm(v) : null,
        seatRows(v),
        n < seats ? levelPicker(v) : null,
        h('p', { class: 'rm-status', role: 'status' }, startNote({ count: n, min: 1, max: seats, isHost: host })),
        errorLine(refused),
        host ? h('div', { class: 'rm-actions' }, btn('Start game', () => client.send({ type: 'start' }), 'primary')) : null,
        h('div', { class: 'rm-actions' }, btn('Leave game', leave))));
  }

  // The same people and code while a game is on, for the game's own sheet.
  const roomPanel = () => { const v = client.S.view; return v ? [h('div', { class: 'rm' }, code(v), seatRows(v))] : []; };

  // ---- ways in and out ----
  function end(message) {
    if (closed) return;
    closed = true;
    client.pause();
    clearTimeout(slow);
    removeEventListener('pointerdown', down, true);
    for (const e of ['pointerup', 'pointercancel']) removeEventListener(e, up, true);
    document.removeEventListener('visibilitychange', seen);
    awake(false);
    document.title = title;
    onClosed(message || '');
  }
  async function leave() {
    if (!(await askFn({ title: 'Leave this game?', body: client.S.view?.phase === 'play' && !client.S.view.over ? 'A computer takes your seat.' : '', ok: 'Leave', danger: true }))) return false;
    client.leave();
    end('');
    return true;
  }

  return {
    ready: loadStyles(),
    net,
    get view() { return client.S.view; },
    get isHost() { return !!client.S.view?.me?.host; },
    roomPanel,
    leave,
    // Open a room straight away. The name can wait: it is asked for in the lobby, next to the code.
    async host() {
      paused(false);
      named = !!client.savedName();
      const making = client.host(client.savedName() || 'Player 1');
      if (!named) forgetName();
      await making;
    },
    // Join with a code from a link, or type one. A phone that has given its name before is not asked again.
    join(c = null) {
      paused(false);
      joining = { code: c };
      if (c && client.savedName()) client.join(c, client.savedName()); else draw();
    },
    async resume() {
      paused(false);
      draw();
      if (!(await client.resume()) && !closed) end('That room has closed.');
    },
    // Back to the game's home, seat kept.
    away() { paused(true); if (client.S.view?.me) client.send({ type: 'away', away: true }); end(''); },
    send(type, fields = {}) {
      const g = client.S.view?.game;
      if (!g || sent) return;
      const msg = { type, step: g.step, ...fields };
      sent = { msg, step: g.step, online, now: client.S.view.now };
      if (client.S.net === 'online') client.send(msg); else sent.online = -1; // goes out when the connection is back
    },
    again() { client.send({ type: 'start' }); },
    lobby() { client.send({ type: 'lobby' }); },
  };
}
