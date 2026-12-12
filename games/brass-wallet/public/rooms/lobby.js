// The shared room screens, the same in every Game Night game: make or join a room, the lobby (code, QR, link,
// players, Host controls), the room bar (code, reconnecting, take over as Host), play again, and this phone's
// settings. They return DOM nodes; each game puts them inside its own page. Colours come from the game's own
// --f-accent, --f-bg and --f-ink, so every game keeps its look. Styles are in rooms.css.
// Text always goes in as text, never as HTML, so a player's name cannot inject markup.
// Copied from packages/rooms; edit it there.
import { joinUrl } from './client.js';
import { SETTINGS, get as getPref, set as setPref } from './device.js';
import { h, btn, ask, MSG, hostStep, joinStep, codeCard as codeCardView, playerRows, lobbyView, errorLine } from './views.js';
export { h, ask, hostStep, joinStep, lobbyView, playerRows, MSG } from './views.js';

// Make a room, or join one, from a roomClient. mode: 'host' shows only Host a game, 'join' only Join a game; with
// neither, both cards show (older games). With `code` (from a link), only the join form shows, with the code filled in.
export function roomsScreen(client, { code = null, mode = null, onBack, hostNote, settings = null } = {}) {
  const S = client.S;
  if (code || mode === 'join') return joinStep({ code, name: client.savedName(), busy: S.busy, error: S.error, onBack, onSubmit: (c, n) => client.join(c, n) });
  const host = hostStep({ name: client.savedName(), busy: S.busy, error: S.error, note: hostNote, settings, onBack: mode ? onBack : null, onSubmit: (n) => client.host(n) });
  if (mode === 'host') return host;
  const join = joinStep({ name: client.savedName(), busy: S.busy, onSubmit: (c, n) => client.join(c, n) });
  return h('div', { class: 'rm rm-entry rm-entry--both' }, errorLine(S.error), host.querySelector('form'), join.querySelector('form'), onBack ? h('div', { class: 'f-btn-row' }, btn('Back', onBack)) : null);
}

// The code, a QR to scan, and a link to send. The lead pane of the lobby.
export function codeCard(code, { gameName = document.title } = {}) {
  return codeCardView({ code, url: joinUrl(code), gameName });
}

// Who is here (a roomClient's view). The Host sees a Remove button by each other player.
export function playerList(client, { scores = false } = {}) {
  const v = client.S.view;
  return playerRows(v.lobby.players.map((p) => ({ id: p.id, name: p.name, host: p.host, me: p.id === v.me?.id, away: !p.connected, waiting: p.waiting, score: p.score })),
    { scores, roundWord: v.lobby.roundWord || 'round', onRemove: v.me?.host ? (p) => client.send({ type: 'kick', id: p.id }) : null });
}

// The lobby for a game on packages/rooms. `settings` is a node the game draws (only shown to the Host), `ready` may
// block Start with a reason, `after` are extra nodes (phone settings, How to play) between Start and Leave.
export function lobbyScreen(client, { settings = null, startLabel = 'Start game', blurb = null, ready = null, onLeave, after = [] } = {}) {
  const v = client.S.view;
  return lobbyView({
    code: v.lobby.code, url: joinUrl(v.lobby.code), gameName: document.title,
    players: v.lobby.players.map((p) => ({ id: p.id, name: p.name, host: p.host, me: p.id === v.me?.id, away: !p.connected, waiting: p.waiting })),
    min: v.lobby.min, max: v.lobby.max, isHost: !!v.me?.host, reason: ready ? ready(v) : null,
    settings, blurb, startLabel, after, bar: roomBar(client), error: client.S.error, roundWord: v.lobby.roundWord || 'round',
    onStart: () => client.send({ type: 'start' }),
    onRemove: (p) => client.send({ type: 'kick', id: p.id }),
    onLeave: () => { client.leave(); onLeave?.(); },
  });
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
    // The code is already big on this screen and in the link, so the bar only speaks up when this phone is offline.
    S.net === 'online' ? null : h('p', { class: 'rm-bar' }, h('span', { class: 'rm-offline', role: 'status' }, MSG.lost)),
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
    v.me?.host && v.phase === 'play' && !v.over ? btn(`End this ${v.lobby.roundWord || 'round'}`, async () => { if (await ask({ title: `End this ${v.lobby.roundWord || 'round'}?`, body: 'Everyone goes back to the lobby.', ok: 'End it', danger: true })) client.send({ type: 'lobby' }); }) : null,
    // Mid-round in a game where players leave only between rounds, the server would refuse, and this phone would
    // still forget the room and leave a seat with no phone behind it. Say when they can leave instead.
    v.me && v.me.canLeave === false
      ? h('p', { class: 'rm-status' }, `You can leave between ${v.lobby.roundWord || 'round'}s.`)
      : btn('Leave game', async () => { if (await ask({ title: 'Leave this game?', ok: 'Leave', danger: true })) { client.leave(); onLeave?.(); } }));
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
