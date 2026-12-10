// The shared room screens, the same in every Game Night game: make or join a room, the lobby (code, QR, link,
// players, Host controls), the room bar (code, reconnecting, take over as Host), play again, and this phone's
// settings. They return DOM nodes; each game puts them inside its own page. Colours come from the game's own
// --f-accent, --f-bg and --f-ink, so every game keeps its look. Styles are in rooms.css.
// Text always goes in as text, never as HTML, so a player's name cannot inject markup.
// Copied from packages/rooms; edit it there.
import { qrSvg } from './qr.js';
import { joinUrl, cleanCode } from './client.js';
import { SETTINGS, get as getPref, set as setPref } from './device.js';

export const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter((x) => x != null && x !== false));
  return el;
};
const btn = (label, onclick, look = 'secondary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${look}`, onclick, ...extra }, label);
let uid = 0;
const field = (label, attrs, note) => {
  const id = attrs.id || `rm-f${++uid}`;
  const noteId = note ? `${id}-note` : null;
  return h('div', { class: 'rm-field' }, h('label', { for: id }, label), h('input', { id, 'aria-describedby': noteId, ...attrs }), note ? h('p', { class: 'rm-note', id: noteId }, note) : null);
};
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const errorLine = (client) => (client.S.error ? h('p', { class: 'rm-error', role: 'alert' }, client.S.error) : null);

// Make a room, or join one. With `code` (from a link), only the join form shows, with the code filled in.
export function roomsScreen(client, { code = null, onBack, hostNote = 'Everyone plays on their own phone. Needs an internet connection.' } = {}) {
  const name = client.savedName();
  const busy = client.S.busy;
  const nameField = (id) => field('Your name', { id, type: 'text', maxlength: 16, autocomplete: 'nickname', autocapitalize: 'words', enterkeyhint: 'go', value: name, required: true });
  const nameOf = (form, id) => form.querySelector(`#${id}`).value.trim();

  const joinForm = h('form', { class: 'rm-card', onsubmit: (e) => {
    e.preventDefault();
    const n = nameOf(e.target, 'rm-join-name');
    const c = cleanCode(e.target.querySelector('#rm-join-code').value);
    if (n) client.join(c, n); else e.target.querySelector('#rm-join-name').focus();
  } },
  h('h2', { class: 'rm-title' }, code ? `Join room ${code}` : 'Join a game'),
  field('Room code', { id: 'rm-join-code', type: code ? 'hidden' : 'text', maxlength: 6, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', value: code || '', required: true, oninput: (e) => { e.target.value = cleanCode(e.target.value); } }, code ? null : 'Six letters, on the Host’s phone.'),
  nameField('rm-join-name'),
  h('button', { type: 'submit', class: `f-btn f-btn--${code ? 'primary' : 'secondary'}`, disabled: busy }, busy ? 'Joining' : 'Join'));

  if (code) joinForm.querySelector('#rm-join-code').closest('.rm-field').hidden = true;

  const hostForm = code ? null : h('form', { class: 'rm-card', onsubmit: (e) => {
    e.preventDefault();
    const n = nameOf(e.target, 'rm-host-name');
    if (n) client.host(n);
  } },
  h('h2', { class: 'rm-title' }, 'Host a game'),
  h('p', { class: 'rm-note' }, hostNote),
  nameField('rm-host-name'),
  h('button', { type: 'submit', class: 'f-btn f-btn--primary', disabled: busy }, busy ? 'Making the room' : 'Host a game'));

  return h('div', { class: 'rm rm-entry' }, errorLine(client), hostForm, joinForm,
    onBack ? h('div', { class: 'f-btn-row' }, btn('Back', onBack)) : null);
}

// The code, a QR to scan, and a link to send. The lead pane of the lobby.
export function codeCard(code, { gameName = document.title } = {}) {
  const url = joinUrl(code);
  const qr = h('div', { class: 'rm-qr' });
  qr.innerHTML = qrSvg(url, `QR code to join room ${code}`); // our own SVG; the code is 6 letters A to Z
  const say = code.split('').join(' ');
  const share = async (e) => {
    const b = e.currentTarget;
    try {
      if (navigator.share) { await navigator.share({ title: gameName, text: `Join my game of ${gameName}. Room code ${code}.`, url }); return; }
      await navigator.clipboard.writeText(url);
      b.textContent = 'Link copied';
      setTimeout(() => { b.textContent = 'Share link'; }, 2000);
    } catch { /* closed the sheet, or no clipboard */ }
  };
  return h('section', { class: 'rm-code', 'aria-label': `Room code ${say}` },
    h('p', { class: 'rm-label' }, 'Room code'),
    h('p', { class: 'rm-big', 'aria-hidden': 'true' }, code),
    qr,
    h('p', { class: 'rm-note' }, 'Scan the code, or open the link, to join on your own phone.'),
    h('p', { class: 'rm-link' }, url.replace(/^https?:\/\//, '')),
    h('div', { class: 'f-btn-row' }, btn('Share link', share)));
}

// Who is here. The Host sees a Remove button by each player.
export function playerList(client, { scores = false } = {}) {
  const v = client.S.view;
  const meHost = v.me?.host;
  return h('ul', { class: 'rm-players', 'aria-label': 'Players' }, v.lobby.players.map((p) => {
    const bits = [p.host ? 'Host' : null, p.id === v.me?.id ? 'you' : null, p.waiting ? `plays next ${v.lobby.roundWord || 'round'}` : null, p.connected ? null : 'phone away'].filter(Boolean);
    return h('li', { class: `rm-player${p.connected ? '' : ' is-away'}` },
      h('span', { class: 'rm-dot', 'aria-hidden': 'true' }),
      h('span', { class: 'rm-name' }, p.name),
      bits.length ? h('span', { class: 'rm-tag' }, bits.join(', ')) : null,
      scores ? h('span', { class: 'rm-score' }, plural(p.score, 'point')) : null,
      meHost && p.id !== v.me.id ? btn('Remove', () => { if (confirm(`Remove ${p.name} from the room?`)) client.send({ type: 'kick', id: p.id }); }, 'danger', { class: 'f-btn f-btn--danger rm-remove', 'aria-label': `Remove ${p.name}` }) : null);
  }));
}

// The lobby: code card on one side; players, the game's settings and Start on the other.
// `settings` is a node the game draws (only shown to the Host), `ready` may block Start with a reason.
export function lobbyScreen(client, { settings = null, startLabel = 'Start game', blurb = null, ready = null, onLeave } = {}) {
  const v = client.S.view;
  const n = v.lobby.players.length;
  const short = n < v.lobby.min ? `Waiting for ${plural(v.lobby.min - n, 'more player')}.` : null;
  const block = short || (ready ? ready(v) : null);
  const host = v.me?.host;
  return h('div', { class: 'rm rm-lobby' },
    h('div', { class: 'rm-lead' }, codeCard(v.lobby.code)),
    h('div', { class: 'rm-side' },
      roomBar(client),
      h('h2', { class: 'rm-title' }, `${plural(n, 'player')} in the room`),
      blurb ? h('p', { class: 'rm-note' }, blurb) : null,
      playerList(client),
      host && settings ? h('div', { class: 'rm-settings' }, settings) : null,
      h('p', { class: 'rm-status', role: 'status' }, block || (host ? `Start when everyone is in. ${v.lobby.min} to ${v.lobby.max} players.` : 'The Host starts the game when everyone is in.')),
      errorLine(client),
      h('div', { class: 'rm-actions' },
        host ? btn(startLabel, () => client.send({ type: 'start' }), 'primary', { disabled: !!block }) : null,
        btn('Leave game', () => { if (confirm('Leave this game?')) { client.leave(); onLeave?.(); } }))));
}

// The line above every room screen: the code, whether this phone is connected, and a way to take over as Host
// when the Host's phone has been away for a while.
export function roomBar(client) {
  const S = client.S, v = S.view;
  if (!v) return null;
  const away = v.lobby.hostAway;
  let takeover = null;
  if (away != null && !v.me?.host && !v.me?.waiting) {
    const hostName = v.lobby.players.find((p) => p.host)?.name || 'The Host';
    const wait = Math.max(0, away - (Date.now() - S.received));
    const b = btn('Take over as Host', () => client.send({ type: 'claimHost' }), 'secondary', { disabled: wait > 0 });
    if (wait > 0) setTimeout(() => { b.disabled = false; }, wait + 50);
    takeover = h('div', { class: 'rm-away', role: 'status' }, h('p', {}, `${hostName}’s phone is away. If they don’t come back, someone can take over as Host.`), b);
  }
  return h('div', { class: 'rm-barwrap' },
    h('p', { class: 'rm-bar' }, h('span', {}, `Room ${v.lobby.code}`), S.net === 'online' ? null : h('span', { class: 'rm-offline', role: 'status' }, 'Reconnecting')),
    takeover);
}

// Shown to someone who joined mid-round: they watch and come in at the next round.
export function waitingNote(client) {
  const v = client.S.view;
  return v?.me?.waiting ? h('p', { class: 'rm-status rm-waiting', role: 'status' }, `You are in. You play from the next ${v.lobby.roundWord || 'round'}.`) : null;
}

// End of a round. The Host can play again or go back to the lobby; everyone else waits for the Host.
export function againRow(client, { againLabel = 'Play again', canAgain = true } = {}) {
  const v = client.S.view;
  if (!v.me?.host) return h('p', { class: 'rm-status', role: 'status' }, `Waiting for the Host to start the next ${v.lobby.roundWord || 'round'}.`);
  return h('div', { class: 'rm-actions' },
    canAgain ? btn(againLabel, () => client.send({ type: 'start' }), 'primary') : null,
    btn('Back to the lobby', () => client.send({ type: 'lobby' })));
}

// The Host's way out of a round in progress, and everyone's way out of the room. Put it in a menu or footer.
export function roomMenu(client, { onLeave } = {}) {
  const v = client.S.view;
  if (!v) return null;
  return h('div', { class: 'rm-actions rm-menu' },
    v.me?.host && v.phase === 'play' && !v.over ? btn(`End this ${v.lobby.roundWord || 'round'}`, () => { if (confirm(`End this ${v.lobby.roundWord || 'round'} for everyone and go back to the lobby?`)) client.send({ type: 'lobby' }); }) : null,
    // Mid-round in a game where players leave only between rounds, the server would refuse, and this phone would
    // still forget the room and leave a seat with no phone behind it. Say when they can leave instead.
    v.me && v.me.canLeave === false
      ? h('p', { class: 'rm-status' }, `You can leave between ${v.lobby.roundWord || 'round'}s.`)
      : btn('Leave game', () => { if (confirm('Leave this game?')) { client.leave(); onLeave?.(); } }));
}

// This phone's settings: animations, vibration, sound, keep screen on. Changes apply at once.
// `only` lists the keys a game uses (a game with no timer leaves out sound).
export function settingsPanel({ only = null } = {}) {
  return h('fieldset', { class: 'rm-prefs' }, h('legend', {}, 'On this phone'),
    SETTINGS.filter((s) => (!only || only.includes(s.key)) && (!s.when || s.when())).map((s) => {
      const id = `rm-pref-${s.key}`;
      return h('div', { class: 'rm-pref' },
        h('input', { type: 'checkbox', id, role: 'switch', checked: !!getPref(s.key), 'aria-describedby': `${id}-n`, onchange: (e) => setPref(s.key, e.target.checked) }),
        h('label', { for: id }, s.label),
        h('p', { class: 'rm-note', id: `${id}-n` }, s.note));
    }));
}
