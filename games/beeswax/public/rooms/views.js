// The ONE host, join and lobby for every room game (Nishant, 2026-12-10: "the mafia hosting is different from the clue
// board one"). These views take plain data and callbacks, not a roomClient, so a game with its own room rules (Clue
// Board, Brass Wallet, Odd Card, Mafia, Quest, Gilded) draws exactly the same screens as a game on packages/rooms.
// They return DOM nodes; text always goes in as text. Styles: rooms.css; colours: the game's own --f-* variables.
// Copied from packages/rooms; edit it there.
import { qrSvg } from './qr.js';

export const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter((x) => x != null && x !== false));
  return el;
};
export const btn = (label, onclick, look = 'secondary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${look}`, onclick, ...extra }, label);
// The address as it is shown, cut where a line may break (after a slash or "="), so a narrow card never splits the room code.
export const linkParts = (url) => url.replace(/^https?:\/\//, '').split(/(?<=[/=])/);
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// Every message a host or joiner can meet, worded once. Games with their own room rules use these strings too.
export const MSG = {
  badCode: (len = 6) => `The room code is ${len} letters.`,
  notFound: (code) => `There is no room ${code}. Check the code with the Host.`,
  started: 'That game has already started. Ask the Host to start a new one.',
  full: 'This room is full.',
  lost: 'Connection lost. Trying to reconnect.',
  name: 'Type your name to join.',
  nameTaken: 'Someone already has that name. Add a letter.',
  offline: 'Rooms need an internet connection.',
  noRoom: 'Couldn’t make a room. Try again.',
};

// A room code as typed: capitals, letters only (no I or O in made codes, but be kind to what people type).
export const cleanCodeOf = (s, len = 6) => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, len);

// A kit confirm sheet. Resolves true or false. Games may pass their own `ask` (with Back handling) to any view.
export function ask({ title, body = '', ok = 'Yes', cancel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    const d = h('dialog', { class: 'f-sheet f-confirm', 'aria-labelledby': 'rm-ask-title' },
      h('div', { class: 'f-sheet__head' }, h('h2', { class: 'f-sheet__title', id: 'rm-ask-title' }, title)),
      body ? h('p', { class: 'rm-note' }, body) : null,
      h('div', { class: 'f-confirm__actions' },
        h('button', { type: 'button', class: `f-btn ${danger ? 'f-btn--danger' : 'f-btn--primary'}`, 'data-ok': true }, ok),
        h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'data-cancel': true }, cancel)));
    let done = false;
    const finish = (yes) => { if (done) return; done = true; if (d.open) d.close(); d.remove(); resolve(yes); };
    d.addEventListener('click', (e) => { if (e.target.closest('[data-ok]')) finish(true); else if (e.target.closest('[data-cancel]')) finish(false); });
    d.addEventListener('cancel', (e) => { e.preventDefault(); finish(false); });
    document.body.append(d);
    d.showModal();
    d.querySelector('[data-cancel]').focus();
  });
}

let uid = 0;
export const field = (label, attrs, note) => {
  const id = attrs.id || `rm-f${++uid}`;
  const noteId = note ? `${id}-note` : null;
  return h('div', { class: 'rm-field' }, h('label', { for: id }, label), h('input', { id, 'aria-describedby': noteId, ...attrs }), note ? h('p', { class: 'rm-note', id: noteId }, note) : null);
};
export const errorLine = (error) => (error ? h('p', { class: 'rm-error', role: 'alert' }, error) : null);
const nameInput = (id, value) => field('Your name', { id, type: 'text', maxlength: 16, autocomplete: 'nickname', autocapitalize: 'words', enterkeyhint: 'go', value: value || '', required: true });

// Typing a name can scroll the page; the room, or the reason it could not open, is read from the top.
const toTop = () => globalThis.scrollTo?.(0, 0);

// ---- Host a game: your name, then the game's settings step if it has one ------------------------------------------------
// settings: an optional node (the game's own pickers) shown on this same step. onSubmit(name).
export function hostStep({ name = '', busy = false, error = '', note = 'Everyone plays on their own phone. Needs an internet connection.', settings = null, title = 'Host a game', submitLabel = 'Host a game', onSubmit, onBack }) {
  const form = h('form', { class: 'rm-card', onsubmit: (e) => {
    e.preventDefault();
    const input = form.querySelector('#rm-host-name');
    const n = input.value.trim();
    if (n) { toTop(); onSubmit(n); } else input.focus();
  } },
  h('h2', { class: 'rm-title' }, title),
  note ? h('p', { class: 'rm-note' }, note) : null,
  nameInput('rm-host-name', name),
  settings,
  h('button', { type: 'submit', class: 'f-btn f-btn--primary', disabled: busy }, busy ? 'Making the room' : submitLabel));
  return h('div', { class: 'rm rm-entry' }, errorLine(error), form, onBack ? h('div', { class: 'f-btn-row' }, btn('Back', onBack)) : null);
}

// ---- Join a game: the room code and your name -----------------------------------------------------------------------------
// code: from a link or QR (then the code field is hidden). codeLen: 6 (4 for Brass Wallet). onSubmit(code, name).
// A bad code or empty name is caught here, with the same words everywhere; the game checks the room exists.
export function joinStep({ code = null, codeValue = '', name = '', busy = false, error = '', codeLen = 6, title = null, onSubmit, onBack, note = 'Ask the Host for the code, or scan the QR code on their screen.' }) {
  let local = '';
  const form = h('form', { class: 'rm-card', onsubmit: (e) => {
    e.preventDefault();
    const c = cleanCodeOf(code || form.querySelector('#rm-join-code').value, codeLen);
    const nm = form.querySelector('#rm-join-name');
    const n = nm.value.trim();
    if (c.length !== codeLen) { local = MSG.badCode(codeLen); return fail(); }
    if (!n) { local = MSG.name; nm.focus(); return fail(); }
    toTop();
    onSubmit(c, n);
  } },
  h('h2', { class: 'rm-title' }, title || (code ? `Join room ${code}` : 'Room code and name')),
  code ? null : field('Room code', { id: 'rm-join-code', type: 'text', maxlength: codeLen, autocomplete: 'off', autocapitalize: 'characters', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next', required: true,
    value: cleanCodeOf(codeValue, codeLen), oninput: (e) => { e.target.value = cleanCodeOf(e.target.value, codeLen); } }, note),
  nameInput('rm-join-name', name),
  h('button', { type: 'submit', class: 'f-btn f-btn--primary', disabled: busy }, busy ? 'Joining' : 'Join'));
  const slot = h('div', { class: 'rm-errslot' }, errorLine(error));
  function fail() { slot.replaceChildren(errorLine(local)); }
  return h('div', { class: 'rm rm-entry' }, slot, form, onBack ? h('div', { class: 'f-btn-row' }, btn('Back', onBack)) : null);
}

// ---- The code card: the one accent surface in the lobby --------------------------------------------------------------------
export function codeCard({ code, url, gameName = document.title, note = 'Scan the code, or open the link, to join on your own phone.' }) {
  const qr = h('div', { class: 'rm-qr' });
  qr.innerHTML = qrSvg(url, `QR code to join room ${code}`); // our own SVG; the code is letters A to Z
  const say = code.split('').join(' ');
  const flash = (b, text, back) => { b.textContent = text; setTimeout(() => { b.textContent = back; }, 2000); };
  const copy = async (e) => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(url); flash(b, 'Copied', 'Copy link'); } catch { flash(b, 'Select the link above', 'Copy link'); }
  };
  const share = async () => {
    try { await navigator.share({ title: gameName, text: `Join my game of ${gameName}. Room code ${code}.`, url }); } catch { /* closed the sheet */ }
  };
  return h('section', { class: 'rm-code', 'aria-label': `Room code ${say}` },
    h('p', { class: 'rm-label' }, 'Room code'),
    h('p', { class: 'rm-big', 'aria-hidden': 'true' }, code),
    qr,
    h('p', { class: 'rm-note' }, note),
    h('p', { class: 'rm-link' }, linkParts(url).flatMap((part) => part.split(/(?<=^[^.]+\.)/)).map((part, i) => (i ? [h('wbr'), part] : part))),
    h('div', { class: 'f-btn-row rm-share' }, btn('Copy link', copy), navigator.share ? btn('Share link', share) : null));
}

// ---- Players: one row style, a Host badge, a "This phone" tag ---------------------------------------------------------------
// players: [{ id, name, host, me, away, waiting, score, tag, node }] (node: a control the game puts in the row). onRemove(player) shows a Remove button on each other row.
export function playerRows(players, { onRemove = null, scores = false, roundWord = 'round', askFn = ask } = {}) {
  return h('ul', { class: 'rm-players', 'aria-label': 'Players' }, players.map((p) => h('li', { class: `rm-player${p.away ? ' is-away' : ''}` },
    h('span', { class: 'rm-dot', 'aria-hidden': 'true' }),
    h('span', { class: 'rm-name' }, p.name),
    p.host ? h('span', { class: 'rm-badge' }, 'Host') : null,
    p.me ? h('span', { class: 'rm-tag' }, 'This phone') : null,
    p.waiting ? h('span', { class: 'rm-tag' }, `plays next ${roundWord}`) : null,
    p.away ? h('span', { class: 'rm-tag' }, 'phone away') : null,
    p.tag ? h('span', { class: 'rm-tag' }, p.tag) : null,
    p.node || null,
    scores ? h('span', { class: 'rm-score' }, plural(p.score || 0, 'point')) : null,
    onRemove && !p.me && !p.host ? h('button', { type: 'button', class: 'f-btn f-btn--danger rm-remove', 'aria-label': `Remove ${p.name}`, onclick: async () => {
      if (await askFn({ title: `Remove ${p.name}?`, body: 'They leave the room.', ok: 'Remove', danger: true })) onRemove(p);
    } }, 'Remove') : null)));
}

// The one status line under the players. Same words in every game.
export function startNote({ count, min, max, isHost, reason = null }) {
  if (count < min) return `Waiting for ${plural(min - count, 'more player')}. This game needs ${min} to ${max}.`;
  if (reason) return reason;
  return isHost ? `Everyone in? Tap Start. This game takes ${min} to ${max} players.` : 'The Host starts the game when everyone is in.';
}

// ---- The lobby --------------------------------------------------------------------------------------------------------------
// Left (or top on a phone): the code card. Right: players, the game's settings (Host only), Start (Host only, disabled
// with the reason), then anything the game adds (`after`: phone settings, How to play), then Leave.
export function lobbyView({ code, url, gameName, players, min, max, isHost, reason = null, settings = null, blurb = null, startLabel = 'Start game', onStart, onLeave, onRemove = null,
  bar = null, error = '', after = [], showCode = true, codeNote, askFn = ask, roundWord = 'round', countLabel = null, count = null }) {
  // `count`: how many players the min and max apply to (Clue Board's Host judges and is not one of them)
  const n = count ?? players.length;
  const block = n < min ? true : !!reason;
  return h('div', { class: 'rm rm-lobby' },
    showCode ? h('div', { class: 'rm-lead' }, codeCard({ code, url, gameName, note: codeNote })) : null,
    h('div', { class: 'rm-side' },
      bar,
      h('h2', { class: 'rm-title' }, countLabel || `${plural(n, 'player')} in the room`),
      blurb ? h('p', { class: 'rm-note' }, blurb) : null,
      playerRows(players, { onRemove: isHost ? onRemove : null, roundWord, askFn }),
      isHost && settings ? h('div', { class: 'rm-settings' }, settings) : null,
      h('p', { class: 'rm-status', role: 'status' }, startNote({ count: n, min, max, isHost, reason })),
      errorLine(error),
      // on its own, so once it can be pressed it stays at the foot of the screen
      isHost ? h('div', { class: 'rm-actions rm-start' }, btn(startLabel, onStart, 'primary', { disabled: block })) : null,
      after.length ? h('div', { class: 'rm-actions' }, ...after) : null,
      h('div', { class: 'rm-actions' }, btn('Leave game', async () => { if (await askFn({ title: 'Leave this game?', ok: 'Leave', danger: true })) onLeave(); }))));
}
