// Table Tools screens: home, then three tools that share one table of players (scores, turn timer, who starts).
// The sums are in score.js and games.js, the clock in timer.js, the fair choice in pick.js; this file draws.
import { homeHtml } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, confirmSheet } from './play.js';
import { SHEETS, sheet, sheetTies, sheetTotal } from './games.js';
import { points, fields, undo, standings } from './score.js';
import { newClock, face, running, start, pause, pass, unpass, after, timeUsed, clockText } from './timer.js';
import { randomBelow, shuffle } from './pick.js';
import { MIN_PLAYERS, MAX_PLAYERS, addPlayer, nameOf, colourOf, startingPlayers } from './players.js';

if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));

const app = document.getElementById('app');
const saved = savedGame({ key: 'table-tools', version: 1, maxAgeMs: 30 * 24 * 60 * 60 * 1000 });
const fresh = () => ({ players: startingPlayers(), game: 'any', lowWins: false, events: [], clock: newClock() });
let state = saved.load() ?? fresh();
const persist = () => saved.save(state);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== false));
  return el;
};
const btn = (label, onclick, kind = 'secondary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${kind} tt-btn`, onclick, ...extra }, label);
const paintSeat = (el, p) => { const [bg, ink] = colourOf(p); el.style.setProperty('--seat', bg); el.style.setProperty('--seat-ink', ink); el.style.setProperty('--seat-far', ink === '#FFFFFF' ? '#000' : '#FFF'); return el; };
const signed = (v) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0');
const player = (id) => (id === 'team' ? { id: 0, name: sheet(state.game)?.team ?? 'The table' } : state.players.find((p) => p.id === id));

const TOOLS = [['score', 'Scores'], ['timer', 'Timer'], ['first', 'Who starts']];
let screen = 'home';

const stack = backStack({ onBack: (depth, s) => show(depth === 0 ? 'home' : s || 'home') });
guardLeave({ inProgress: () => running(state.clock) });
const MENU = { items: ['home', 'newRound', 'help'], labels: { newRound: 'Clear scores and clock' }, extra: [{ id: 'players', label: 'Players' }] };

function go(next) { if (next !== screen) stack.push(next); show(next); }
function show(next) { screen = next; releaseScreen(); draw(); window.scrollTo(0, 0); }

// ---------- a sheet that stays up to date while you use it ----------
let open = null;
function sheetDialog(title, body) {
  closeDialog();
  const d = h('dialog', { class: 'f-sheet tt-sheet', 'aria-labelledby': 'tt-sheet-title' });
  const fill = () => d.replaceChildren(
    h('div', { class: 'f-sheet__head' }, h('h2', { class: 'f-sheet__title', id: 'tt-sheet-title' }, title()), h('button', { type: 'button', class: 'f-sheet__close', onclick: closeDialog }, 'Close')),
    h('div', { class: 'tt-sheet__body' }, ...[].concat(body()).filter(Boolean)));
  fill();
  document.body.append(d);
  d.addEventListener('cancel', (e) => { e.preventDefault(); closeDialog(); });
  d.showModal();
  open = { d, fill, release: stack.layer(() => { if (open?.d === d) { open = null; d.remove(); draw(); } }) };
}
function closeDialog() {
  if (!open) return;
  const { d, release } = open;
  open = null;
  d.remove();
  release();
  draw();
}

// ---------- scores ----------
const tieOf = (id) => sheetTies(state.game, fields(state.events, id));
// A co-op sheet has one seat for the whole table; its sums still know how many are playing.
const TEAM = 'team';
const seatList = () => {
  const s = sheet(state.game);
  return s?.team ? [{ id: TEAM, name: s.team }] : state.players;
};
const table = () => sheet(state.game)?.team
  ? [{ id: TEAM, total: state.events.length ? sheetTotal(state.game, fields(state.events, TEAM), undefined, state.players.length) : 0, place: 1 }]
  : standings(state.players, state.events, { game: state.game, lowWins: state.game === 'any' && state.lowWins, tie: tieOf });
function record(event) {
  state.events = [...state.events, event];
  persist();
  draw();
  open?.fill();
}
function takeBack() {
  if (!state.events.length) return;
  state.events = undo(state.events);
  persist();
  draw();
  open?.fill();
}

function describe(e) {
  if (e.round) return `Round: ${state.players.filter((p) => e.round[p.id]).map((p) => `${nameOf(p)} ${signed(e.round[p.id])}`).join(', ') || 'no points'}`;
  const p = player(e.p);
  const who = p ? nameOf(p) : 'A player who left';
  if (!e.k) return `${who} ${signed(e.v)}`;
  const f = sheet(state.game)?.fields.find((x) => x.k === e.k);
  return `${who}: ${f?.label ?? e.k} ${f?.check !== undefined ? (e.v ? 'yes' : 'no') : e.v}`;
}

function quickAdd(id) {
  sheetDialog(() => `${nameOf(player(id))}: ${table().find((r) => r.id === id).total}`, () => {
    const input = h('input', { class: 'tt-input', type: 'text', inputmode: 'numeric', 'aria-label': 'Points to add', placeholder: 'Points', autocomplete: 'off' });
    const minus = btn('Take away', () => commit(-1));
    const commit = (sign) => { const v = points(input.value); if (v === null || v === 0) return input.focus(); record({ p: id, v: sign < 0 ? -Math.abs(v) : v }); };
    const add = h('form', { class: 'tt-add', onsubmit: (e) => { e.preventDefault(); commit(1); } }, input, h('button', { type: 'submit', class: 'f-btn f-btn--primary tt-btn' }, 'Add'), minus);
    return [
      h('div', { class: 'tt-quick' }, [1, 2, 3, 5, 10, -1].map((v) => btn(signed(v), () => record({ p: id, v })))),
      add,
      btn('Undo last change', takeBack, 'secondary', { disabled: !state.events.length }),
    ];
  });
}

function addRound() {
  const inputs = state.players.map((p) => [p, h('input', { class: 'tt-input', type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': `Points for ${nameOf(p)}`, placeholder: '0' })]);
  const note = h('p', { class: 'tt-error', role: 'alert' });
  const save = (e) => {
    e.preventDefault();
    const round = {};
    for (const [p, input] of inputs) {
      const v = input.value.trim() === '' ? 0 : points(input.value);
      if (v === null) { note.textContent = `${nameOf(p)}: enter a whole number.`; return input.focus(); }
      round[p.id] = v;
    }
    record({ round });
    closeDialog();
  };
  const form = h('form', { class: 'tt-round', onsubmit: save },
    inputs.map(([p, input]) => h('label', { class: 'tt-round__row' }, paintSeat(h('span', { class: 'tt-dot' }), p), h('span', {}, nameOf(p)), input)),
    note,
    h('div', { class: 'tt-foot' }, h('button', { type: 'submit', class: 'f-btn f-btn--primary tt-btn' }, 'Save the round')));
  sheetDialog(() => 'Add a round', () => [h('p', { class: 'f-text' }, 'For a minus score, type a minus sign.'), form]);
  inputs[0]?.[1].focus();
}

function fieldSheet(id) {
  const s = sheet(state.game);
  const set = (f, v) => {
    const min = f.signed ? -999 : 0;
    const next = Math.min(f.max ?? 999, Math.max(min, v));
    if (next !== (fields(state.events, id)[f.k] ?? 0)) record({ p: id, k: f.k, v: next });
    else open?.fill();
  };
  const row = (f) => {
    const v = fields(state.events, id)[f.k] ?? 0;
    if (f.check !== undefined) return h('div', { class: 'tt-field' }, h('span', { class: 'tt-field__label' }, f.label), btn(v ? 'Yes' : 'No', () => record({ p: id, k: f.k, v: v ? 0 : 1 }), v ? 'primary' : 'secondary', { 'aria-pressed': String(!!v), 'aria-label': f.label, 'data-k': f.k }));
    const input = h('input', { class: 'tt-input tt-num', type: 'text', inputmode: 'numeric', value: v, 'aria-label': f.label, 'data-k': f.k, autocomplete: 'off', onchange: (e) => { const x = e.target.value.trim() === '' ? 0 : points(e.target.value); if (x === null) e.target.value = v; else set(f, x); }, onfocus: (e) => e.target.select() });
    return h('div', { class: 'tt-field' }, h('span', { class: 'tt-field__label' }, f.label),
      h('span', { class: 'tt-step' }, btn('−', () => set(f, v - 1), 'secondary', { 'aria-label': `One less: ${f.label}` }), input, btn('+', () => set(f, v + 1), 'secondary', { 'aria-label': `One more: ${f.label}` })));
  };
  const at = () => seatList().findIndex((p) => p.id === id);
  sheetDialog(() => `${nameOf(player(id))}: ${table().find((r) => r.id === id).total}`, () => {
    const next = seatList()[at() + 1];
    return [
      ...s.fields.filter((f) => !f.tie).map(row),
      s.fields.some((f) => f.tie) && h('p', { class: 'tt-sub' }, 'Only to break a tie'),
      ...s.fields.filter((f) => f.tie).map(row),
      btn(next ? `Next: ${nameOf(next)}` : 'Done', () => { closeDialog(); if (next) fieldSheet(next.id); }, 'primary'),
      btn('Undo last change', takeBack, 'secondary', { disabled: !state.events.length }),
    ];
  });
}

function scoreScreen() {
  const s = sheet(state.game);
  const rows = table();
  const place = new Map(rows.map((r) => [r.id, r]));
  const scored = state.events.length > 0;
  const select = h('select', { class: 'tt-input tt-select', 'aria-label': 'Which game', onchange: (e) => chooseGame(e.target.value) },
    h('option', { value: 'any' }, 'Any game'), SHEETS.map((x) => h('option', { value: x.key }, x.name)));
  select.value = state.game;
  const seats = h('ul', { class: 'tt-seats' }, seatList().map((p) => {
    const r = place.get(p.id);
    const lead = scored && r.place === 1 && !s?.noRank;
    const line = s?.line?.((k) => Number(fields(state.events, p.id)[k]) || 0);
    return h('li', {}, paintSeat(h('button', { type: 'button', class: 'tt-seat', 'data-player': p.id, onclick: () => (s ? fieldSheet(p.id) : quickAdd(p.id)), 'aria-label': `${nameOf(p)}, ${r.total}${lead ? ', in the lead' : ''}. Change score` },
      h('span', { class: 'tt-seat__name' }, nameOf(p), lead ? h('span', { class: 'tt-seat__lead' }, rows[1]?.place === 1 ? 'Level' : 'Leading') : null, line ? h('span', { class: 'tt-seat__lead' }, line) : null),
      h('span', { class: 'tt-seat__total' }, String(r.total))), p.id === TEAM ? { id: 0 } : p));
  }));
  const fits = !s || (state.players.length >= s.players[0] && state.players.length <= s.players[1]);
  return [
    seats,
    h('div', { class: 'tt-side' },
      h('label', { class: 'tt-label' }, h('span', {}, 'Which game'), select),
      !fits ? h('p', { class: 'tt-note' }, `${s.name} is for ${s.players[0]} to ${s.players[1]} players.`) : null,
      s?.note ? h('p', { class: 'tt-note' }, s.note) : h('p', { class: 'tt-note' }, s ? 'Tap a player to count their points.' : 'Tap a player to add points.'),
      !s ? btn('Add a round', addRound, 'primary') : null,
      btn('Undo', takeBack, 'secondary', { disabled: !scored, 'data-undo': true }),
      !s ? btn(state.lowWins ? 'Lowest score wins' : 'Highest score wins', () => { state.lowWins = !state.lowWins; persist(); draw(); }, 'secondary', { 'aria-pressed': String(state.lowWins) }) : null,
      btn('Players', playersSheet),
      scored ? h('details', { class: 'tt-history' }, h('summary', {}, 'History'), h('ol', { reversed: true }, state.events.slice(-30).reverse().map((e) => h('li', {}, describe(e))))) : null),
  ];
}

async function chooseGame(key) {
  if (state.events.length && !(await confirmSheet({ title: 'Change the game?', body: 'The scores on this sheet are cleared.', ok: 'Clear and change', cancel: 'Keep scores', danger: true, stack }))) return draw();
  state.game = key;
  state.events = [];
  persist();
  draw();
}

// ---------- players ----------
function playersSheet() {
  sheetDialog(() => 'Players', () => [
    ...state.players.map((p) => h('div', { class: 'tt-player' }, paintSeat(h('span', { class: 'tt-dot' }), p),
      h('input', { class: 'tt-input', type: 'text', maxlength: 14, value: p.name, placeholder: `Player ${p.id + 1}`, 'aria-label': `Name of player ${p.id + 1}`, autocomplete: 'off', oninput: (e) => { p.name = e.target.value; persist(); } }),
      btn('Remove', () => removePlayer(p.id), 'secondary', { disabled: state.players.length <= MIN_PLAYERS, 'aria-label': `Remove ${nameOf(p)}` }))),
    btn('Add a player', () => { state.players = addPlayer(state.players); persist(); open.fill(); }, 'secondary', { disabled: state.players.length >= MAX_PLAYERS }),
    h('div', { class: 'tt-foot' }, btn('Done', closeDialog, 'primary')),
  ]);
}

function removePlayer(id) {
  if (state.players.length <= MIN_PLAYERS) return;
  const c = state.clock;
  // Someone leaving mid-turn hands the clock to the next seat.
  if (c.turn === id) state.clock = { ...pause(c, Date.now()), turn: after(state.players, id), held: 0 };
  state.clock = { ...state.clock, passes: state.clock.passes.filter((x) => x.id !== id) };
  state.players = state.players.filter((p) => p.id !== id);
  state.events = state.events.filter((e) => e.p !== id);
  persist();
  draw();
  open.fill();
}

// ---------- timer ----------
const LIMITS = [[0, 'No limit'], [30, '30 seconds'], [60, '1 minute'], [90, '90 seconds'], [120, '2 minutes'], [180, '3 minutes'], [300, '5 minutes'], [600, '10 minutes']];
let tick = null, awake = null, audio = null, rung = false, turnedRound = false;

async function keepAwake(on) {
  try {
    if (on && !awake && navigator.wakeLock) { awake = await navigator.wakeLock.request('screen'); awake.addEventListener('release', () => { awake = null; }); }
    else if (!on && awake) { const a = awake; awake = null; await a.release(); }
  } catch { /* not allowed or not there: the time is still right, the screen just sleeps */ }
}
function sound() {
  try {
    audio ??= new AudioContext();
    for (const at of [0, 0.25, 0.5]) {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = 880; g.gain.value = 0.2; o.connect(g).connect(audio.destination);
      o.start(audio.currentTime + at); o.stop(audio.currentTime + at + 0.15);
    }
  } catch { /* no sound here */ }
  navigator.vibrate?.([200, 80, 200]);
}
function setClock(c) {
  state.clock = c;
  rung = !!c.limit && face(c, Date.now()) <= 0;
  persist();
  draw();
}
const turnPlayer = () => player(state.clock.turn) ?? state.players[0];
function tapFace() {
  const now = Date.now();
  const c = { ...state.clock, turn: turnPlayer().id };
  audio?.resume?.();
  try { audio ??= new AudioContext(); } catch { /* no sound */ }
  setClock(running(c) ? pass(c, after(state.players, c.turn), now) : start(c, now));
}

function paintFace() {
  const c = state.clock, text = document.querySelector('[data-time]');
  if (!text) return;
  const left = face(c, Date.now());
  const t = clockText(left);
  text.textContent = t;
  text.closest('svg').setAttribute('viewBox', `0 0 ${Math.max(4, t.length) * 76} 120`);
  text.setAttribute('x', String(Math.max(4, t.length) * 38));
  const over = !!c.limit && left <= 0;
  document.querySelector('.tt-face')?.classList.toggle('tt-face--over', over);
  const level = document.querySelector('.tt-face__level');
  if (level) level.style.transform = `scaleY(${c.limit ? Math.max(0, Math.min(1, left / c.limit)).toFixed(4) : 1})`;
  const word = document.querySelector('[data-state]');
  if (word) word.textContent = over ? 'Time is up. Tap for the next player.' : running(c) ? 'Tap for the next player' : c.held ? 'Paused. Tap to go on.' : 'Tap to start';
  if (over && running(c) && !rung) { rung = true; sound(); }
}

function timerScreen() {
  const c = state.clock;
  const p = turnPlayer();
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 304 120');
  svg.setAttribute('class', 'tt-face__time');
  svg.innerHTML = '<text data-time x="152" y="96" text-anchor="middle" font-size="120"></text>';
  const faceEl = paintSeat(h('button', { type: 'button', class: `tt-face${turnedRound ? ' tt-face--round' : ''}`, onclick: tapFace },
    h('span', { class: 'tt-face__level', 'aria-hidden': 'true' }), h('span', { class: 'tt-face__name' }, nameOf(p)), svg, h('span', { class: 'tt-face__state', 'data-state': true })), p);
  const select = h('select', { class: 'tt-input tt-select', 'aria-label': 'Time for each turn', onchange: (e) => setClock({ ...state.clock, limit: Number(e.target.value) * 1000 }) },
    LIMITS.map(([v, label]) => h('option', { value: v }, label)));
  select.value = String(c.limit / 1000);
  const now = Date.now();
  return [
    faceEl,
    h('div', { class: 'tt-side' },
      h('div', { class: 'tt-pair' },
        btn(running(c) ? 'Pause' : 'Start', () => setClock(running(c) ? pause(state.clock, Date.now()) : start({ ...state.clock, turn: turnPlayer().id }, Date.now())), 'primary', { 'data-run': true }),
        btn('Undo tap', () => setClock(unpass(state.clock, Date.now())), 'secondary', { disabled: !c.passes.length, 'data-unpass': true })),
      h('label', { class: 'tt-label' }, h('span', {}, 'Time for each turn'), select),
      btn('Turn the clock round', () => { turnedRound = !turnedRound; draw(); }, 'secondary', { 'aria-pressed': String(turnedRound) }),
      h('h2', { class: 'tt-sub' }, 'Time used'),
      h('ul', { class: 'tt-used' }, state.players.map((x) => h('li', {}, paintSeat(h('span', { class: 'tt-dot' }), x), h('span', {}, nameOf(x)), h('span', { 'data-used': x.id }, clockText(Math.floor(timeUsed(c, x.id, now) / 1000) * 1000))))),
      h('div', { class: 'tt-pair' },
        btn('Reset the clock', () => setClock({ ...newClock(state.clock.limit), turn: state.players[0].id })),
        btn('Players', playersSheet))),
  ];
}

// ---------- who starts ----------
const HOLD = 2500;
let picked = null, spin = null, fingers = new Map(), holdTimer = null, order = null;

function releaseScreen() {
  clearInterval(tick); tick = null;
  clearTimeout(holdTimer); clearTimeout(spin);
  fingers = new Map(); picked = null; order = null;
  keepAwake(false);
}

function pickName() {
  clearTimeout(spin);
  // Chosen first, shown after: the flicker is only show.
  const winner = state.players[randomBelow(state.players.length)];
  order = null;
  if (calm()) { picked = winner; return draw(); }
  let i = 0;
  const steps = 14 + state.players.findIndex((p) => p.id === winner.id);
  const step = () => {
    const last = i >= steps;
    picked = last ? winner : state.players[(state.players.findIndex((p) => p.id === winner.id) - steps + i + state.players.length * 20) % state.players.length];
    draw();
    if (!last) { i++; spin = setTimeout(step, 50 + i * 8); }
  };
  step();
}

const seatDots = (cls) => h('span', { class: cls, 'aria-hidden': 'true' }, state.players.map((p) => paintSeat(h('i', {}), p)));

function fingerPad() {
  const pad = h('div', { class: 'tt-pad', 'data-pad': true });
  const hint = h('p', { class: 'tt-pad__hint', role: 'status' }, 'Everyone holds one finger here');
  // One ring per player shows how many fingers belong here.
  pad.append(seatDots('tt-pad__rings'), hint);
  let done = false;
  const arm = () => {
    clearTimeout(holdTimer);
    if (done || fingers.size < 2) return;
    hint.textContent = 'Hold still';
    holdTimer = setTimeout(() => {
      done = true;
      const ids = [...fingers.keys()];
      const win = ids[randomBelow(ids.length)];
      for (const [id, dot] of fingers) dot.classList.add(id === win ? 'tt-finger--won' : 'tt-finger--lost');
      pad.style.setProperty('--seat', fingers.get(win).style.getPropertyValue('--seat'));
      pad.style.setProperty('--seat-ink', fingers.get(win).style.getPropertyValue('--seat-ink'));
      pad.classList.add('tt-pad--won');
      hint.textContent = 'You start';
      navigator.vibrate?.(120);
    }, HOLD);
  };
  const place = (dot, e) => { const r = pad.getBoundingClientRect(); dot.style.left = `${e.clientX - r.left}px`; dot.style.top = `${e.clientY - r.top}px`; };
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (done) { done = false; for (const d of fingers.values()) d.remove(); fingers.clear(); pad.classList.remove('tt-pad--won'); }
    if (fingers.size >= MAX_PLAYERS) return;
    let seat = 0;
    const taken = new Set([...fingers.values()].map((d) => Number(d.dataset.seat)));
    while (taken.has(seat)) seat++;
    const dot = paintSeat(h('span', { class: 'tt-finger', 'data-seat': seat }), { id: seat });
    fingers.set(e.pointerId, dot);
    pad.append(dot);
    place(dot, e);
    try { pad.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ }
    arm();
  });
  pad.addEventListener('pointermove', (e) => { const d = fingers.get(e.pointerId); if (d && !done) place(d, e); });
  const lift = (e) => {
    if (done) return;
    fingers.get(e.pointerId)?.remove();
    if (fingers.delete(e.pointerId)) { hint.textContent = 'Everyone holds one finger here'; arm(); }
  };
  pad.addEventListener('pointerup', lift);
  pad.addEventListener('pointercancel', lift);
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  return pad;
}

function firstScreen() {
  const result = h('div', { class: `tt-pick${picked ? ' tt-pick--on' : ''}`, role: 'status' },
    h('p', { class: 'tt-pick__name' }, picked ? nameOf(picked) : 'Who starts?'),
    picked ? null : seatDots('tt-pick__dots'),
    h('p', { class: 'tt-pick__line' }, picked ? 'starts' : `${state.players.length} players, each as likely as the next`));
  if (picked) paintSeat(result, picked);
  const touch = matchMedia('(pointer: coarse)').matches;
  return [
    h('div', { class: 'tt-main' }, picked || !touch ? result : fingerPad()),
    h('div', { class: 'tt-side' },
      btn(picked ? 'Pick again' : 'Pick a name', pickName, 'primary', { 'data-pick': true }),
      picked ? btn('Start the timer with them', () => { setClock({ ...newClock(state.clock.limit), turn: picked.id }); go('timer'); }) : null,
      btn('Shuffle the turn order', () => { order = shuffle(state.players); state.players = order; persist(); draw(); }, 'secondary', { disabled: state.players.length < 2 }),
      order ? h('ol', { class: 'tt-order' }, order.map((p) => h('li', {}, paintSeat(h('span', { class: 'tt-dot' }), p), nameOf(p)))) : null,
      btn('Players', playersSheet),
      picked && touch ? btn('Use fingers instead', () => { picked = null; order = null; draw(); }) : null,
      touch ? null : h('p', { class: 'tt-note' }, 'On a touch screen, everyone can also hold a finger down and one is chosen.')),
  ];
}

// ---------- the page ----------
function tabs() {
  return h('nav', { class: 'tt-tabs', 'aria-label': 'Tools' }, TOOLS.map(([key, label]) => btn(label, () => go(key), screen === key ? 'primary' : 'secondary', { 'aria-current': screen === key ? 'page' : null })));
}

function home() {
  const resume = state.events.length || state.clock.passes.length ? resumeAction(saved) : null;
  const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
    title: 'Table Tools',
    tagline: 'Keep score, time turns and pick who starts, for any game on your table.',
    facts: ['1 to 10 players', 'One phone', `Score sheets for ${SHEETS.length} games`],
    primary: resume ? { label: 'Back to the table', act: 'score' } : { label: 'Keep score', act: 'score' },
    secondary: [{ label: 'Time turns', act: 'timer' }, { label: 'Pick who starts', act: 'first' }],
  }), 'text/html').body.firstElementChild);
  for (const b of main.querySelectorAll('[data-act]')) b.addEventListener('click', () => go(b.dataset.act));
  return main;
}

// What just changed moves once: a total runs to its new number, and the timer's next colour washes in. Off under reduced motion.
let shown = { totals: new Map(), turn: null };
function settle() {
  const was = shown;
  const seats = [...app.querySelectorAll('.tt-seat')];
  const faceEl = app.querySelector('.tt-face');
  shown = { totals: new Map(seats.map((el) => [el.dataset.player, Number(el.querySelector('.tt-seat__total').textContent)])), turn: faceEl ? state.clock.turn : null };
  if (calm()) return;
  for (const el of seats) {
    const from = was.totals.get(el.dataset.player), to = shown.totals.get(el.dataset.player);
    if (from === undefined || from === to) continue;
    const out = el.querySelector('.tt-seat__total'), t0 = performance.now();
    const step = (t) => {
      if (!out.isConnected) return;
      const k = Math.min(1, Math.max(0, (t - t0) / 300));
      out.textContent = String(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    out.textContent = String(from);
    requestAnimationFrame(step);
  }
  if (faceEl && was.turn !== null && was.turn !== shown.turn) {
    faceEl.querySelector('.tt-face__name').animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
    faceEl.querySelector('.tt-face__level').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
  }
}

function draw() {
  const focus = document.activeElement?.closest?.('#app [data-player], #app [data-undo], #app [data-run], #app [data-unpass], #app [data-pick]');
  const again = focus && [...focus.attributes].find((a) => a.name.startsWith('data-'));
  clearInterval(tick); tick = null;
  if (screen === 'home') { app.replaceChildren(home()); return; }
  const body = screen === 'timer' ? timerScreen() : screen === 'first' ? firstScreen() : scoreScreen();
  const bar = h('div', { class: 'tt-bar' }, h('h1', { class: 'f-sr-only' }, TOOLS.find(([k]) => k === screen)[1]), tabs());
  app.replaceChildren(h('main', { class: `tt tt--${screen}`, id: 'main' }, bar, ...body));
  mountMenu({
    mount: bar, config: MENU, stack,
    on: { home: () => { stack.reset().then(() => show('home')); }, newRound: () => { state.events = []; setClock(newClock(state.clock.limit)); }, players: playersSheet },
  });
  if (again) app.querySelector(`[${again.name}="${again.value}"]`)?.focus();
  settle();
  if (screen === 'timer') {
    rung = !!state.clock.limit && face(state.clock, Date.now()) <= 0;
    paintFace();
    keepAwake(running(state.clock));
    if (running(state.clock)) tick = setInterval(() => { paintFace(); const u = document.querySelector(`[data-used="${state.clock.turn}"]`); if (u) u.textContent = clockText(Math.floor(timeUsed(state.clock, state.clock.turn, Date.now()) / 1000) * 1000); }, 200);
  } else keepAwake(false);
}

// A phone that wakes shows the right time at once, and asks for the screen to stay on again.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && screen === 'timer') { paintFace(); if (running(state.clock)) keepAwake(true); }
});

draw();
