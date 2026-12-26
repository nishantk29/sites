// Beeswax: the home page, the list of floors, playing with friends, and the way into and out of a night (js/playing.js).
import { homeHtml, startMascot } from './home.js';
import { backStack, guardLeave, mountMenu, confirmSheet, painted } from './play.js';
import { makePlay, h, icon, ICONS, clock, lostWords } from './playing.js';
import { makeProgress } from './progress.js';
import { makeSound } from './sound.js';
import { PLANS, find } from './floors/index.js';
import { TICK } from './core/step.js';
import { makeParty } from './party.js';
import { codeFromLink } from '../rooms/client.js';
import { lobbyScreen, hostStep, joinStep, roomBar } from '../rooms/lobby.js';
import { awake } from '../rooms/device.js';

const app = document.getElementById('app');
const progress = makeProgress(), sound = makeSound(progress.all);
const bench = new URLSearchParams(location.search).get('bench') || '';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'off';
const open = (i) => i === 0 || progress.of(PLANS[i - 1].id).done || progress.of(PLANS[i].id).done;
const upNext = () => { const i = PLANS.findIndex((f) => !progress.of(f.id).done); return i < 0 ? 0 : i; };
let now = null, people = 2, playing = null; // the night on screen; how many share this screen; which round of the room it is

const stack = backStack({ onBack: (depth, screen) => { if (now && playing) party.leave(); show(depth === 0 ? 'home' : screen === 'play' ? 'floors' : screen || 'home'); } });
guardLeave({ inProgress: () => !!now?.busy(), goHome: async () => { if (party.S.view) party.leave(); await stack.reset(); show('home'); } });

function put(play) { now?.close(); now = play; app.replaceChildren(now.root); awake(true); }
const lost = () => { now = null; app.replaceChildren(h('main', { class: 'bx-page', id: 'main' }, h('h1', {}, 'This browser can’t draw the museum'), h('p', {}, 'Beeswax needs WebGL 2, which is turned off or missing here. A newer version of Safari, Chrome, Edge or Firefox will play it.'), h('a', { class: 'f-btn f-btn--primary', href: '/' }, 'Back to Beeswax'))); };

// ---- alone, or together on this screen
function play(i, { run = false, push = true, together = false } = {}) {
  const f = PLANS[i], next = i + 1 < PLANS.length ? i + 1 : null, again = () => { progress.drop(); play(i, { push: false, together }); };
  put(makePlay({
    floor: f, role: together ? 'shared' : 'alone', people: together ? people : 1, seed: 1 + Math.floor(Math.random() * 1e9), night: run ? progress.all.run?.night : null, next, progress, sound, calm: calm(), bench,
    on: { next: () => play(next, { push: false, together }), again, floors: toFloors, noPicture: lost, ways: [{ label: 'Start the floor again', go: again }, { label: 'Choose floor', go: toFloors }] },
  }));
  if (push) stack.push('play');
  mountMenu({
    mount: now.bar, stack, config: { items: ['home', 'newRound', 'help'], labels: { newRound: 'Start the floor again' }, hints: { newRound: 'All the shine goes' }, extra: [{ id: 'floors', label: 'Choose floor' }] },
    ctx: () => ({ inProgress: !!now?.busy(), roundOver: true }), on: { newRound: again, floors: toFloors },
  });
  sound.open(); // here, inside the tap, or an iPhone keeps it silent
  const shown = now; globalThis.beeswax = undefined;
  painted().then(() => { if (now === shown && now.start()) globalThis.beeswax = bench ? now.hand : undefined; });
}
async function toFloors() { await stack.reset(); show('floors'); stack.push('floors'); }

// ---- everyone on their own phone
const party = makeParty({ onChange: roomChanged, onNight: (m) => now?.receive(m), onSteer: (m) => { const seat = party.S.view?.game?.seats.find((q) => q.id === m.by); if (seat) now?.steer(seat.n, m.way); } });
let partyMode = 'host', linkCode = null, screenPlays = true, showHere = false;
function roomChanged(S) {
  const v = S.view, g = v?.game;
  if (!v) { if (playing) { playing = null; now?.close(); now = null; } if (['host', 'join'].includes(partyMode) && app.querySelector('.bx-room')) show('room'); return; }
  if (v.phase === 'play' && g && !v.me.waiting) {
    if (playing !== `${v.lobby.code}/${v.round}`) { if (g.over) return show('room'); return enter(v, g); }
    // a phone that takes over runs the night on from its own copy, and phones that only steered show the museum if the big screen is gone
    if (now && !g.over && (v.me.host !== now.role.host || steersOnly(v) !== now.role.pad)) enter(v, g, now.save());
    now?.people({ gone: g.gone }); if (g.over) now?.over(); else now?.stranded(v.lobby.hostAway != null && !v.me.host ? roomBar(party) : null, v.lobby.players.find((p) => p.host)?.name);
    const slot = app.querySelector('.bx-after'); if (slot) slot.replaceWith(afterRow());
    return;
  }
  if (playing) { playing = null; now?.close(); now = null; awake(false); }
  show('room');
}
const steersOnly = (v) => { const big = v.lobby.settings.screen; return !!big && big !== v.me.id && !v.me.host && !showHere && !!v.lobby.players.find((p) => p.id === big)?.connected; };
function enter(v, g, night = null) {
  playing = `${v.lobby.code}/${v.round}`; const seat = g.seats.find((q) => q.id === v.me.id), big = v.lobby.settings.screen, leave = async () => { if (await confirmSheet({ title: 'Leave this game?', body: 'Your friends carry on without you.', ok: 'Leave', cancel: 'Stay', danger: true, stack })) { party.leave(); await stack.reset(); show('home'); } };
  put(makePlay({
    floor: PLANS[find(g.floor)], role: v.me.host ? 'host' : 'guest', seats: g.seats, me: seat ? seat.n : null, seed: g.seed, pad: steersOnly(v), night, progress, sound, calm: calm(), bench,
    pass: (m) => (m.type === 'end' ? party.send(m) : party.pass(m)),
    on: { noPicture: lost, over: afterRow, ways: [...(big && big !== v.me.id && !v.me.host ? [{ label: showHere ? 'Just steer from here' : 'Show the museum here', go: () => { showHere = !showHere; const q = party.S.view; enter(q, q.game, now.save()); } }] : []), ...(v.me.host ? [{ label: 'Back to the lobby', go: () => party.send({ type: 'lobby' }) }] : []), { label: 'Leave game', go: leave }] },
  }));
  if (!now.start()) return;
  globalThis.beeswax = bench ? now.hand : undefined; now.people({ gone: g.gone });
}
// under the result: the Host picks what is next, everyone else waits
function afterRow() {
  const v = party.S.view, at = find(v.game.floor), won = v.game.over?.how !== undefined ? v.game.over.how === 'won' : now?.hand.s.state === 'won', go = (i) => { party.send({ type: 'settings', settings: { floor: PLANS[i].id } }); party.send({ type: 'start' }); }, b = (label, kind, onclick) => h('button', { class: `f-btn f-btn--${kind}`, type: 'button', onclick }, label);
  if (!v.me.host) return h('p', { class: 'bx-after', role: 'status' }, 'Waiting for the Host to pick the next floor.');
  return h('div', { class: 'bx-after bx-actions' }, won && at + 1 < PLANS.length ? b(`Next: ${PLANS[at + 1].name}`, 'primary', () => go(at + 1)) : b(won ? 'Polish it again' : 'Try again', 'primary', () => go(at)), b('Back to the lobby', 'secondary', () => party.send({ type: 'lobby' })));
}
const picker = (value, onpick) => { const s = h('select', { id: 'bx-floor', class: 'bx-select', onchange: (e) => onpick(e.target.value) }, PLANS.map((f, i) => h('option', { value: f.id, selected: f.id === value }, `${i + 1}. ${f.name}`))); return h('div', { class: 'bx-field' }, h('label', { for: 'bx-floor' }, 'Floor'), s); };
const choose = (legend, name, list, value, onpick) => h('fieldset', { class: 'bx-choose' }, h('legend', {}, legend), list.map(([v, label]) => h('label', {}, h('input', { type: 'radio', name, value: v, checked: v === value, onchange: () => onpick(v) }), h('span', {}, label))));

function roomScreen() {
  const S = party.S, v = S.view, wrap = (...kids) => h('main', { class: 'bx-page bx-room', id: 'main', tabindex: '-1' }, ...kids), back = async () => { party.clearError(); await stack.reset(); show('friends'); stack.push('friends'); };
  if (!v) {
    if (partyMode === 'join') return wrap(h('h1', {}, 'Join a game'), joinStep({ code: linkCode, name: party.savedName(), busy: S.busy, error: S.error, onSubmit: (c, n) => party.join(c, n), onBack: back }));
    return wrap(h('h1', {}, 'Host a game'), hostStep({ title: 'Your name', name: party.savedName(), busy: S.busy, error: S.error, note: 'Friends join from their own phones with a code. It needs an internet connection.', submitLabel: 'Make a room', onSubmit: (n) => party.host(n), onBack: back }));
  }
  const set = v.lobby.settings, mine = v.me.host, tell = (settings) => party.send({ type: 'settings', settings }), cleaning = v.lobby.players.length - (set.screen ? 1 : 0);
  return wrap(h('h1', {}, 'Tonight’s cleaners'), lobbyScreen(party, {
    startLabel: 'Start the night', ready: () => (cleaning > 4 ? 'Four cleaners at most. Let this screen just show the museum.' : null),
    blurb: v.phase === 'play' ? 'A floor is being polished. You join at the next one.' : cleaning > 2 ? 'With three or four cleaners, every tile needs two coats.' : null,
    settings: mine ? h('div', { class: 'bx-settings' }, picker(set.floor, (floor) => tell({ floor })), choose('This screen', 'bx-screen', [['play', 'Has a cleaner too'], ['show', 'Just shows the museum']], set.screen === v.me.id ? 'show' : 'play', (k) => { screenPlays = k === 'play'; tell({ screen: screenPlays ? null : v.me.id }); })) : h('p', {}, `Floor: ${PLANS[find(set.floor)].name}`),
    onLeave: async () => { await stack.reset(); show('home'); },
  }));
}

const screens = {
  home() {
    const run = progress.all.run, at = run ? find(run.id) : -1, begun = progress.begun(), i = upNext(), all = PLANS.every((f) => progress.of(f.id).done);
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Beeswax', tagline: 'Polish the museum before it opens. The exhibits would rather you didn’t.',
      facts: ['1 to 4 players', `${PLANS.length} floors`, 'Plays offline'],
      primary: at >= 0 ? { label: `Carry on in ${PLANS[at].name}`, act: 'resume', detail: 'Your floor is as you left it' } : { label: !begun ? 'Start' : all ? 'Play again' : `Play ${PLANS[i].name}`, act: 'play' },
      secondary: [{ label: 'Play with friends', act: 'friends' }, { label: 'Choose floor', act: 'floors' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="play"]')?.addEventListener('click', () => play(i));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', () => play(at, { run: true }));
    main.querySelector('[data-act="friends"]').addEventListener('click', () => go('friends'));
    main.querySelector('[data-act="floors"]').addEventListener('click', () => go('floors'));
    return main;
  },
  floors() {
    const row = (f, i) => {
      const q = progress.of(f.id), ok = open(i), run = progress.all.run?.id === f.id, got = (on, k, label) => { const s = icon(ICONS[k], 'bx-mark'); s.toggleAttribute('data-got', on); s.title = label; return s; };
      const marks = [[q.done && q.time <= f.par * TICK, 'clock', `under ${clock(f.par * TICK)}`], [q.clean, 'key', 'no spare keys used'], [q.item, 'find', `found ${lostWords(f)}`]];
      return h('li', {}, h('button', { class: 'bx-stop', type: 'button', disabled: !ok, onclick: () => play(i, { run }) },
        h('img', { src: `/art/${f.id}.webp`, alt: '', width: 640, height: 400, loading: i > 3 ? 'lazy' : 'eager' }),
        h('span', { class: 'bx-stop__name' }, `${i + 1}. ${f.name}`), h('span', { class: 'bx-stop__words' }, !ok ? `Finish ${PLANS[i - 1].name} first` : q.done ? `Best time ${clock(q.time)}` : run ? 'Half done' : `${clock(f.par * TICK)} to beat`),
        h('span', { class: 'bx-marks', role: 'img', 'aria-label': marks.filter((m) => m[0]).map((m) => m[2]).join(', ') || 'nothing earned yet' }, marks.map(([on, k, label]) => got(!!on, k, label)))));
    };
    return h('main', { class: 'bx-page', id: 'main', tabindex: '-1' }, h('h1', {}, 'Choose a floor'), h('p', {}, 'Each floor has a time to beat, spare keys to save, and something left behind to find.'),
      h('ol', { class: 'bx-floors' }, PLANS.map(row)),
      h('div', { class: 'bx-switches bx-gentle' }, h('button', { class: 'bx-switch', type: 'button', role: 'switch', 'aria-checked': String(!!progress.all.gentle), onclick: (e) => { progress.all.gentle = !progress.all.gentle; progress.write(); e.currentTarget.setAttribute('aria-checked', String(progress.all.gentle)); } }, h('span', {}, 'Slower exhibits'), h('i', { 'aria-hidden': 'true' }))),
      progress.begun() ? h('button', { class: 'f-btn f-btn--secondary bx-erase', type: 'button', onclick: erase }, 'Erase my progress') : null);
  },
  friends() {
    let floor = PLANS[upNext()].id; const b = (label, kind, onclick) => h('button', { class: `f-btn f-btn--${kind}`, type: 'button', onclick }, label);
    const room = (mode) => { partyMode = mode; linkCode = null; go('room'); };
    return h('main', { class: 'bx-page bx-friends', id: 'main', tabindex: '-1' }, h('h1', {}, 'Play with friends'),
      h('section', {}, h('h2', {}, 'On your own phones'), h('p', {}, 'Everyone steers from their phone. Put the museum on a TV or a laptop if you have one.'), h('div', { class: 'bx-actions' }, b('Host a game', 'primary', () => room('host')), b('Join a game', 'secondary', () => room('join')))),
      h('section', {}, h('h2', {}, 'Around this screen'), h('p', {}, 'Two people share a keyboard. Three or four need controllers as well.'),
        choose('Cleaners', 'bx-people', [[2, '2'], [3, '3'], [4, '4']], people, (n) => { people = Number(n); }), picker(floor, (id) => { floor = id; }), h('div', { class: 'bx-actions' }, b('Start the night', 'secondary', () => play(find(floor), { together: true })))));
  },
  room: roomScreen,
};
async function erase() {
  if (!(await confirmSheet({ title: 'Erase your progress?', body: 'Every floor goes dull again. This can’t be undone.', ok: 'Erase it', cancel: 'Keep it', danger: true, stack }))) return;
  Object.assign(progress.all, { floors: {}, run: null }); progress.write(); show('floors');
}

function show(name) {
  now?.close(); now = null; if (name !== 'room') { playing = null; awake(false); }
  const typing = name === 'room' && app.querySelector('.bx-room input:focus, .bx-room select:focus')?.id; // the lobby redraws under people
  app.replaceChildren(screens[name]());
  if (typing) document.getElementById(typing)?.focus({ preventScroll: true }); else if (name !== 'home' && name !== 'room') app.firstElementChild.focus({ preventScroll: true });
  if (!typing) scrollTo(0, 0);
}
function go(name) { show(name); stack.push(name); }
startMascot();
show('home');
linkCode = codeFromLink();
if (linkCode) { partyMode = 'join'; go('room'); } else if (party.saved()) party.resume().then((ok) => { if (ok) stack.push('room'); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
