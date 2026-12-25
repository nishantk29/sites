// Host, join and the room lobby, drawn by the shared views (public/rooms/views.js, copied from packages/rooms), the same
// screens as Clue Board and every other room game. The page is string-templated, so a screen holds a placeholder
// (<div data-mount="name"></div>) and paintScreen() calls mountViews() right after it sets innerHTML. The nodes use their own
// listeners, so the document-level data-a delegation keeps working around them.
import { S, store } from './state.js';
import { hostStep, joinStep, codeCard, playerRows, startNote, lobbyView, MSG, h, plural } from '../rooms/views.js';
import { joinUrl } from './qr.js';
import { MIN_PLAYERS, MAX_PLAYERS } from './engine.js';
import { whereOf } from './seat-model.js';
import { town } from './town.js';

export { MSG };
const NAME_KEY = 'mafia.hostName';
export const savedName = () => store.get(NAME_KEY) || '';
export const rememberName = (n) => store.set(NAME_KEY, n);

// What the host and join pages hold between paints: the typed values, a message, and whether a request is out.
export const entry = () => (S.ui.entry ||= { name: '', code: '', error: '', busy: false });
export const resetEntry = (patch = {}) => { S.ui.entry = { name: '', code: '', error: '', busy: false, ...patch }; };

// One code card per room: a repaint puts the same node back, so "Copied" does not reset.
const cards = new Map();
function cardFor(code) {
  if (!cards.has(code)) { cards.clear(); cards.set(code, codeCard({ code, url: joinUrl(location.origin, code), gameName: 'Mafia Night', note: 'Scan the code, or open the link, to join on your own phone.' })); }
  return cards.get(code);
}

// Seats the Host added by name play on the Host's phone: the row says so (the tag "This phone" is the Host's own row).
const seatTag = (p) => { const w = whereOf(p); return w === 'local' ? 'on the Host phone' : w === 'open' ? 'open seat' : w === 'remote' ? 'on their phone' : w === 'dropped' ? 'phone away' : null; };
const seatNode = (p) => h('button', { type: 'button', class: 'f-btn f-btn--secondary rm-seat', 'data-a': 'seatOpen', 'data-id': p.id, 'aria-label': `Seat options for ${p.name}` }, 'Seat');

// ---- the Host's lobby: step 1 of the setup ("Who's playing?") ---------------------------------------------------------------
function hostLobby() {
  const v = S.view; const n = v.players.length;
  // The Host runs the night and does not play, so the Host is not listed: the heading counts exactly the rows below it.
  const rows = v.players.map((p) => ({ id: p.id, name: p.name, away: whereOf(p) === 'dropped', tag: seatTag(p), node: seatNode(p) }));
  const status = h('p', { class: 'rm-status', role: 'status', id: 'setup-why' }, startNote({ count: n, min: v.limits.min, max: v.limits.max, isHost: true, reason: 'Everyone in? Tap Next to pick the roles.' }));
  // Players without a phone are added here. The field's text lives in S.ui.draft, so a repaint keeps it.
  const add = h('form', { class: 'add-name', 'data-a-submit': 'addNames' },
    h('input', { class: 'f-input add-input', 'data-i': 'names', id: 'add-name', placeholder: 'Add a name', 'aria-label': 'Add a name for a player without a phone', autocomplete: 'off', enterkeyhint: 'done', value: S.ui.draft.names || '' }),
    h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'data-a': 'addNames' }, 'Seat on this phone'));
  return h('div', { class: 'rm rm-lobby rm-lobby--setup' },
    h('div', { class: 'rm-lead' }, cardFor(v.code)),
    h('div', { class: 'rm-side' },
      h('h3', { class: 'rm-title' }, `Players (${n} of ${v.limits.max})`),
      rows.length ? playerRows(rows, { onRemove: (p) => S.send({ type: 'removePlayer', playerId: p.id }) }) : null,
      status, add));
}

// ---- a player's lobby: the shared lobby, before the deal -------------------------------------------------------------------
function playerLobby() {
  const v = S.view; const me = v.me; const n = v.players.length;
  // The Host does not play, so only the players are listed; the heading counts those rows.
  const players = v.players.map((p) => ({ id: p.id, name: p.name, me: p.id === me.id, away: !p.connected }));
  return lobbyView({
    code: v.code, url: joinUrl(location.origin, v.code), gameName: 'Mafia Night', players, count: n, min: MIN_PLAYERS, max: MAX_PLAYERS, isHost: false,
    countLabel: `Players (${n} of ${MAX_PLAYERS})`, blurb: `You’re in, ${me.name}. The Host deals the roles when everyone is in.`,
    onLeave: () => S.leave(),
  });
}

// ---- host and join steps ------------------------------------------------------------------------------------------------------
function hostPage() {
  const e = entry();
  return hostStep({ name: e.name || savedName(), busy: e.busy, error: e.error, note: 'You run the night and don’t play. Everyone else joins on their own phone with the room code.',
    onSubmit: (name) => S.hostSubmit(name), onBack: () => { location.hash = '#/'; } });
}
function joinPage() {
  const e = entry();
  return joinStep({ code: e.link || null, codeValue: e.code, name: e.name || savedName(), busy: e.busy, error: e.error, onSubmit: (c, n) => S.joinSubmit(c, n), onBack: () => { location.hash = '#/'; } });
}

const MOUNTS = { hostpage: hostPage, joinpage: joinPage, hostlobby: hostLobby, playerlobby: playerLobby };
export function mountViews(root) {
  for (const el of root.querySelectorAll('[data-mount]')) {
    const make = MOUNTS[el.dataset.mount];
    if (make) el.replaceChildren(make());
  }
}
// What the page puts where a view goes.
export const mount = (name) => `<div data-mount="${name}"></div>`;
export const entryMain = (name) => `<main id="main" class="f-wrap rm-entrypage"><div class="f-pane f-pane--lead"><h1 class="f-sr-only">Mafia Night</h1><div class="town-strip">${town()}</div>${mount(name)}</div></main>`;

// A typed value is kept as it is typed, so a repaint (an error line, a busy button) puts it back.
export function trackTyping(root = document) {
  root.addEventListener('input', (ev) => {
    const id = ev.target.id; const e = entry();
    if (id === 'rm-host-name' || id === 'rm-join-name') e.name = ev.target.value;
    else if (id === 'rm-join-code') e.code = ev.target.value;
  });
}
export { plural };
