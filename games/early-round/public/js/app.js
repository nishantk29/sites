// Early Round: the home page, the list of tracks, choosing a cart, playing with friends, and the way into and out of a
// race (js/playing.js).
import { homeHtml, startMascot } from './home.js';
import { backStack, guardLeave, mountMenu, confirmSheet, painted } from './play.js';
import { makeRace } from './playing.js';
import { h, icon, ICONS, nth, time } from './words.js';
import { PACES } from './core/bot.js';
import { makeProgress } from './progress.js';
import { makeSound } from './sound.js';
import { TRACKS, find } from './tracks/index.js';
import { CARTS, cartOf } from './core/carts.js';
import { makeParty } from './party.js';
import { codeFromLink } from '../rooms/client.js';
import { lobbyScreen, hostStep, joinStep } from '../rooms/lobby.js';
import { awake } from '../rooms/device.js';

const app = document.getElementById('app');
const progress = makeProgress(), sound = makeSound(progress.all);
const bench = new URLSearchParams(location.search).get('bench') || '';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'off';
const open = (i) => i === 0 || progress.of(TRACKS[i - 1].id).done || progress.of(TRACKS[i].id).done;
const upNext = () => { const i = TRACKS.findIndex((t) => !progress.of(t.id).done); return i < 0 ? 0 : i; };
const button = (label, kind, onclick) => h('button', { class: `f-btn f-btn--${kind}`, type: 'button', onclick }, label);
let now = null, playing = null, track = upNext(), alone = false; // the race on screen; which round of the room it is; the track being set up

const stack = backStack({ onBack: (depth, screen) => { if (playing) party.leave(); show(depth === 0 ? 'home' : screen === 'play' ? 'tracks' : screen || 'home'); } });
guardLeave({ inProgress: () => !!now?.busy(), goHome: async () => { if (party.S.view) party.leave(); await stack.reset(); show('home'); } });

function put(race) { now?.close(); now = race; app.replaceChildren(now.root); awake(true); }
const lost = () => { now = null; app.replaceChildren(h('main', { class: 'er-page', id: 'main' }, h('h1', {}, 'This browser can’t draw the city'), h('p', {}, 'Early Round needs WebGL 2, which is turned off or missing here. A newer version of Safari, Chrome, Edge or Firefox will play it.'), h('a', { class: 'f-btn f-btn--primary', href: '/' }, 'Back to Early Round'))); };

// ---- alone: against the computer, or against your own best run
// everyone else's cart, in an order that changes from race to race; you start at the back
function grid(mine, seed) { const rest = CARTS.map((_, i) => i).filter((i) => i !== mine); for (let i = rest.length - 1, r = seed; i > 0; i--) { r = (r * 48271) % 2147483647; const j = r % (i + 1); [rest[i], rest[j]] = [rest[j], rest[i]]; } return [...rest, mine]; }
function race(i, { push = true } = {}) {
  track = i; const mine = cartOf(progress.all.cart), seed = 1 + Math.floor(Math.random() * 1e9), next = i + 1 < TRACKS.length ? i + 1 : null, again = () => race(i, { push: false }), kinds = alone ? [mine] : grid(mine, seed);
  put(makeRace({
    spec: { ...TRACKS[i], last: !next }, mode: alone ? 'alone' : 'race', kinds, me: kinds.length - 1, seed, pace: progress.all.pace, next, progress, sound, calm: calm(), bench,
    on: { next: () => race(next, { push: false }), again, tracks: toTracks, noPicture: lost, ways: [{ label: 'Start again', go: again }, { label: 'Change cart', go: () => toCarts(i) }, { label: 'Choose a track', go: toTracks }] },
  }));
  if (push) stack.push('play');
  mountMenu({
    mount: now.bar, stack, config: { items: ['home', 'newRound', 'help'], labels: { newRound: 'Start again' }, hints: { newRound: 'Back to the line' }, extra: [{ id: 'tracks', label: 'Choose a track' }] },
    ctx: () => ({ inProgress: !!now?.busy(), roundOver: true }), on: { newRound: again, tracks: toTracks },
  });
  sound.open(); // here, inside the tap, or an iPhone keeps it silent
  const shown = now; globalThis.earlyRound = undefined;
  painted().then(() => { if (now === shown && now.start()) globalThis.earlyRound = bench ? now.hand : undefined; });
}
async function toTracks() { await stack.reset(); show('tracks'); stack.push('tracks'); }
async function toCarts(i) { await stack.reset(); track = i; show('tracks'); stack.push('tracks'); go('carts'); }

// ---- everyone on their own phone
const party = makeParty({ onChange: roomChanged, onCart: (m) => { const v = party.S.view; if (!playing || !v?.game) return; now?.hear(m, v.game.seats.find((q) => q.id === m.by)?.n, !!v.lobby.players.find((p) => p.id === m.by)?.host); } });
let partyMode = 'host', linkCode = null;
function roomChanged(S) {
  const v = S.view, g = v?.game;
  if (!v) { if (playing) { playing = null; now?.close(); now = null; } if (['host', 'join'].includes(partyMode) && app.querySelector('.er-room')) show('room'); return; }
  if (v.phase === 'play' && g?.kinds && !v.me.waiting) {
    if (playing !== `${v.lobby.code}/${v.round}`) { if (g.order) return show('room'); return enter(v, g); }
    now?.lead(v.me.host); now?.gone(missing(v, g)); if (g.order) now?.over(g.order);
    const slot = app.querySelector('.er-after'); if (slot) slot.replaceWith(afterRow());
    return;
  }
  if (playing) { playing = null; now?.close(); now = null; awake(false); }
  show('room');
}
// whoever has left or lost their connection: the Host's device drives for them until they are back
const missing = (v, g) => g.seats.filter((q) => g.gone.includes(q.n) || !v.lobby.players.find((p) => p.id === q.id)?.connected).map((q) => q.n);
function enter(v, g) {
  playing = `${v.lobby.code}/${v.round}`; const seat = g.seats.find((q) => q.id === v.me.id), names = CARTS.map(() => null); for (const q of g.seats) names[q.n] = q.name;
  const leave = async () => { if (await confirmSheet({ title: 'Leave this game?', body: 'Your friends carry on without you.', ok: 'Leave', cancel: 'Stay', danger: true, stack })) { party.leave(); await stack.reset(); show('home'); } };
  put(makeRace({
    spec: TRACKS[find(g.track)], mode: 'room', kinds: g.kinds, me: seat ? seat.n : null, names, host: v.me.host, seed: g.seed, pace: g.pace, progress, sound, calm: calm(), bench,
    pass: (m) => (m.type === 'end' ? party.send(m) : party.pass(m)),
    on: { noPicture: lost, over: afterRow, ways: [...(v.me.host ? [{ label: 'Back to the lobby', go: () => party.send({ type: 'lobby' }) }] : []), { label: 'Leave game', go: leave }] },
  }));
  now.gone(missing(v, g)); if (now.start()) globalThis.earlyRound = bench ? now.hand : undefined;
}
// under the result: the Host picks what is next, everyone else waits
function afterRow() {
  const v = party.S.view, at = find(v.game.track), go = (i) => { party.send({ type: 'settings', settings: { track: TRACKS[i].id } }); party.send({ type: 'start' }); };
  if (!v.me.host) return h('p', { class: 'er-after', role: 'status' }, 'Waiting for the Host to pick the next track.');
  return h('div', { class: 'er-after er-actions' }, button(`Next: ${TRACKS[(at + 1) % TRACKS.length].name}`, 'primary', () => go((at + 1) % TRACKS.length)), button('Race again', 'secondary', () => go(at)), button('Back to the lobby', 'secondary', () => party.send({ type: 'lobby' })));
}
const choose = (legend, name, list, value, onpick) => h('fieldset', { class: 'er-choose' }, h('legend', {}, legend), list.map(([v, label]) => h('label', {}, h('input', { type: 'radio', name, value: v, checked: v === value, onchange: () => onpick(v) }), h('span', {}, label))));
const paces = (value, onpick) => choose('The computer’s drivers', 'er-pace', Object.entries(PACES).map(([k, p]) => [k, p.name]), value, onpick);
// the six carts, one to a row. has: who already took it, by cart
const stable = (value, onpick, has = {}) => h('fieldset', { class: 'er-carts' }, h('legend', { class: 'f-sr-only' }, 'Your cart'), CARTS.map((c, i) => h('label', { class: 'er-cart' }, h('input', { type: 'radio', name: 'er-cart', value: c.id, id: `er-cart-${c.id}`, checked: i === value, disabled: !!has[i], onchange: () => onpick(i) }),
  h('img', { src: `/art/cart-${c.id}.webp`, alt: '', width: 480, height: 360 }), h('span', { class: 'er-cart__name' }, c.name), h('span', { class: 'er-cart__words' }, has[i] ? `${has[i]} has this one` : `${c.item} ${c.what}.`))));

function roomScreen() {
  const S = party.S, v = S.view, wrap = (...kids) => h('main', { class: 'er-page er-room', id: 'main', tabindex: '-1' }, ...kids), back = async () => { party.clearError(); await stack.reset(); show('friends'); stack.push('friends'); };
  if (!v) {
    if (partyMode === 'join') return wrap(h('h1', {}, 'Join a race'), joinStep({ code: linkCode, name: party.savedName(), busy: S.busy, error: S.error, onSubmit: (c, n) => party.join(c, n), onBack: back }));
    return wrap(h('h1', {}, 'Host a race'), hostStep({ title: 'Your name', name: party.savedName(), busy: S.busy, error: S.error, note: 'Everyone drives on their own phone and joins with a code. It needs an internet connection.', submitLabel: 'Make a room', onSubmit: (n) => party.host(n), onBack: back }));
  }
  const g = v.game, seat = g?.seats.find((q) => q.id === v.me.id);
  if (v.phase === 'play' && g && !g.kinds && !v.me.waiting) {
    const has = {}, here = g.seats.filter((q) => !g.gone.includes(q.n)), left = here.filter((q) => q.kind == null && q !== seat).map((q) => q.name); for (const q of here) if (q !== seat && q.kind != null) has[q.kind] = q.name;
    const wait = left.length ? `Waiting for ${left.join(left.length === 2 ? ' and ' : ', ')} to choose.` : 'Everybody else is ready.';
    return wrap(h('h1', {}, seat ? 'Choose your cart' : TRACKS[find(g.track)].name), h('p', { role: 'status' }, !seat ? wait : seat.kind == null ? `${TRACKS[find(g.track)].name}. ${wait}` : `You have the ${CARTS[seat.kind].name.toLowerCase()}. ${wait}`), S.error ? h('p', { class: 'er-error', role: 'alert' }, S.error) : null, seat ? stable(seat.kind, (kind) => party.send({ type: 'pick', kind }), has) : h('img', { class: 'er-wait', src: `/art/${g.track}.webp`, alt: '', width: 960, height: 600 }));
  }
  const set = v.lobby.settings, mine = v.me.host, tell = (settings) => party.send({ type: 'settings', settings }), driving = v.lobby.players.length - (set.screen ? 1 : 0);
  const picker = h('div', { class: 'er-field' }, h('label', { for: 'er-track' }, 'Track'), h('select', { id: 'er-track', class: 'er-select', onchange: (e) => tell({ track: e.target.value }) }, TRACKS.map((t, i) => h('option', { value: t.id, selected: t.id === set.track }, `${i + 1}. ${t.name}`))));
  return wrap(h('h1', {}, 'This morning’s drivers'), lobbyScreen(party, {
    startLabel: 'Choose carts', ready: () => (driving > 4 ? 'Four drivers at most. Let this screen just show the race.' : null),
    blurb: v.phase === 'play' ? 'A race is under way. You join at the next one.' : driving < 6 ? 'The computer drives the carts nobody takes.' : null,
    settings: mine ? h('div', { class: 'er-settings' }, picker, paces(set.pace, (pace) => tell({ pace })), choose('This screen', 'er-screen', [['play', 'Drives too'], ['show', 'Just shows the race']], set.screen === v.me.id ? 'show' : 'play', (k) => tell({ screen: k === 'play' ? null : v.me.id }))) : h('p', {}, `Track: ${TRACKS[find(set.track)].name}`),
    onLeave: async () => { await stack.reset(); show('home'); },
  }));
}

const screens = {
  home() {
    const begun = progress.begun(), i = upNext(), all = TRACKS.every((t) => progress.of(t.id).done);
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Early Round', tagline: 'Race your delivery cart home before the city wakes.',
      facts: ['1 to 4 players', `${TRACKS.length} tracks`, 'Plays offline alone'],
      primary: { label: !begun ? 'Start' : all ? 'Race again' : `Race ${TRACKS[i].name}`, act: 'play' }, secondary: [{ label: 'Race your friends', act: 'friends' }, { label: 'Choose a track', act: 'tracks' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="play"]').addEventListener('click', () => { track = i; alone = false; go('carts'); });
    main.querySelector('[data-act="friends"]').addEventListener('click', () => go('friends'));
    main.querySelector('[data-act="tracks"]').addEventListener('click', () => go('tracks'));
    return main;
  },
  tracks() {
    const row = (t, i) => {
      const q = progress.of(t.id), ok = open(i), under = q.time && q.time <= t.par * 60, marks = [[q.place === 1, 'cup', 'home first'], [under, 'clock', `under ${time(t.par * 60)}`], [q.clean, 'clean', 'a clean round']];
      return h('li', {}, h('button', { class: 'er-stop', type: 'button', disabled: !ok, onclick: () => { track = i; go('carts'); } },
        h('img', { src: `/art/${t.id}.webp`, alt: '', width: 640, height: 400, loading: i > 3 ? 'lazy' : 'eager' }),
        h('span', { class: 'er-stop__name' }, `${i + 1}. ${t.name}`), h('span', { class: 'er-stop__words' }, !ok ? `Come home in the first three on ${TRACKS[i - 1].name}` : q.time ? `Best ${nth(q.place)}, ${time(q.time)}` : `${time(t.par * 60)} to beat`),
        h('span', { class: 'er-marks', role: 'img', 'aria-label': marks.filter((m) => m[0]).map((m) => m[2]).join(', ') || 'nothing earned yet' }, marks.map(([on, k, label]) => { const s = icon(ICONS[k], 'er-mark'); s.toggleAttribute('data-got', !!on); s.title = label; return s; }))));
    };
    return h('main', { class: 'er-page', id: 'main', tabindex: '-1' }, h('h1', {}, 'Choose a track'), h('p', {}, 'Come home first, beat the time, and get round without hitting anything or falling off.'),
      h('ol', { class: 'er-tracks' }, TRACKS.map(row)), progress.begun() ? h('button', { class: 'f-btn f-btn--secondary er-erase', type: 'button', onclick: erase }, 'Erase my progress') : null);
  },
  carts() {
    const t = TRACKS[track], q = progress.of(t.id), all = progress.all, words = h('p', {}), tell = () => { words.textContent = alone ? (q.own ? `Just you and your best run, ${time(q.own)}.` : 'Just you and the road. Your best run is kept to race against.') : t.line; paceRow.hidden = alone; };
    const paceRow = paces(all.pace, (k) => { all.pace = k; progress.write(); }), who = choose('Against', 'er-against', [['race', 'Five drivers'], ['alone', 'My own best run']], alone ? 'alone' : 'race', (k) => { alone = k === 'alone'; tell(); }); tell();
    return h('main', { class: 'er-page er-setup', id: 'main', tabindex: '-1' }, h('div', { class: 'er-setup__head' }, h('h1', {}, t.name), words), stable(cartOf(all.cart), (i) => { all.cart = CARTS[i].id; progress.write(); }), h('div', { class: 'er-setup__go' }, who, paceRow, h('div', { class: 'er-setup__race' }, button('Race', 'primary', () => race(track)))));
  },
  friends() {
    const room = (mode) => { partyMode = mode; linkCode = null; go('room'); };
    return h('main', { class: 'er-page er-friends', id: 'main', tabindex: '-1' }, h('img', { class: 'er-wait', src: '/art/under.webp', alt: '', width: 960, height: 600 }), h('div', { class: 'er-friends__words' }, h('h1', {}, 'Race your friends'), h('p', {}, 'Up to four of you, each driving on your own phone. Put the race on a TV or a laptop as well if you have one.'), h('div', { class: 'er-actions' }, button('Host a race', 'primary', () => room('host')), button('Join with a code', 'secondary', () => room('join')))));
  },
  room: roomScreen,
};
async function erase() {
  if (!(await confirmSheet({ title: 'Erase your progress?', body: 'Your times, places and best runs all go. This can’t be undone.', ok: 'Erase it', cancel: 'Keep it', danger: true, stack }))) return;
  Object.assign(progress.all, { tracks: {}, slid: false }); progress.write(); show('tracks');
}

function show(name) {
  now?.close(); now = null; if (name !== 'room') { playing = null; awake(false); }
  const at = name === 'room' && app.querySelector('.er-room') ? app.querySelector('.er-room :is(input,select):focus')?.id : '', again = !!app.querySelector('.er-room') && name === 'room'; // the lobby redraws under people
  app.replaceChildren(screens[name]());
  if (at) document.getElementById(at)?.focus({ preventScroll: true }); else if (name !== 'home' && name !== 'room') app.firstElementChild.focus({ preventScroll: true });
  if (!again) scrollTo(0, 0);
}
function go(name) { show(name); stack.push(name); }
startMascot();
show('home');
linkCode = codeFromLink();
if (linkCode) { partyMode = 'join'; go('room'); } else if (party.saved()) party.resume().then((ok) => { if (ok) stack.push('room'); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
