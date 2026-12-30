// Waystone screens: home, setup, the road and the result. Rules live in engine.js; this file draws the state and sends
// moves. Everything is face up, so one phone can go round the table with nothing to hide.
import { homeHtml } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu } from './play.js';
import { computerMove } from './ai.js';
import { LEVELS, loadLevel, saveLevel } from './card-table/ai/levels.js';
import {
  newGame, apply, standing, totalWeight, weightOf, InvalidMove, MIN_PLAYERS, MAX_PLAYERS, RAISE_TO_END, CAP_POINT,
} from './engine.js';
import { KIND_WORD, SIZE_WORD, stoneName } from './art.js';

const app = document.getElementById('app');
const KEY = 'waystone';
// Version 2: the stones game. An older save belongs to other rules and is not read.
const saved = savedGame({ key: KEY, version: 2 });
const BOTS = ['Ada', 'Bram', 'Cora'];
const LEVEL_WORD = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const BOT_WAIT = 1100;

// The game in progress: { game, mode, log, pick }. null on the home screen.
let session = null;
let botTimer = null;
// What the setup screen starts with, kept so "Play again" deals the same table.
let table = { mode: 'bot', seats: 2, names: [] };

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== false));
  return el;
};
const btn = (label, onclick, kind = 'primary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${kind}`, onclick, ...extra }, label);
const points = (n) => `${n} point${n === 1 ? '' : 's'}`;

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
guardLeave({ inProgress: () => session !== null && session.game.phase === 'play' });
const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New game', end: 'End game' } };

const isBot = (seat) => session.mode === 'bot' && seat > 0;
const isYou = (seat) => session.mode === 'bot' && seat === 0;
const who = (seat) => (isYou(seat) ? 'You' : session.game.names[seat]);

function persist() {
  if (session) saved.save({ game: session.game, mode: session.mode, log: session.log });
}

function startGame() {
  const names = Array.from({ length: table.seats }, (_, i) => (table.mode === 'bot'
    ? (i === 0 ? 'You' : BOTS[i - 1])
    : (table.names[i] || '').trim() || `Player ${i + 1}`));
  saved.clear();
  session = { game: newGame({ names, seed: `${Date.now()}` }), mode: table.mode, log: [], pick: null };
  persist();
  go('table');
}

function resumeGame() {
  const rec = saved.load();
  if (!rec || !rec.game) return go('home');
  session = { game: rec.game, mode: rec.mode, log: rec.log || [], pick: null };
  table = { mode: rec.mode, seats: rec.game.names.length, names: rec.game.names.slice() };
  go('table');
}

// One plain sentence for a move that has just been made; a second when it raised a waystone.
function tell(game, move) {
  const { last } = game;
  const name = who(last.seat);
  if (last.type === 'keep') return [`${name} pocketed ${stoneName(last.stone)}.`];
  // The road has already moved on when a waystone was raised, so read its name from the record.
  const w = last.raised || game.road[move.at];
  const lines = [`${name}: ${stoneName(last.stone)} on ${w.size} ${w.kind}.`];
  if (last.raised) {
    const gains = last.raised.gains.map((g, seat) => (g ? `${who(seat)} +${g}` : null)).filter(Boolean).join(', ');
    lines.push(`${SIZE_WORD[w.size]} ${w.kind} raised! ${gains}.`);
  }
  return lines;
}

function dispatch(move) {
  if (!session) return;
  const before = session.game;
  try {
    session.game = apply(before, move);
  } catch (err) {
    if (!(err instanceof InvalidMove)) throw err;
    return;
  }
  session.pick = null;
  // What the next drawing plays once: the stone that lands, or the waystone that has just been raised and lifts away.
  const { last } = session.game;
  const old = last.raised ? before.road[move.at] : null;
  session.anim = { at: move.at, raised: old && { ...old, stones: [...old.stones, { seat: last.seat, w: weightOf(last.stone, old) }] } };
  session.log = [...session.log, ...tell(session.game, move)].slice(-8);
  persist();
  show('table');
}

// ---------- screens ----------

function choices(label, options, current, set) {
  const id = `ws-${label.toLowerCase().replace(/\W+/g, '-')}`;
  return h('div', { class: 'ws-choice' }, h('p', { class: 'ws-label', id }, label),
    h('div', { class: 'ws-choice__row', role: 'group', 'aria-labelledby': id },
      options.map(([value, word]) => h('button', { type: 'button', class: 'ws-chip', 'aria-pressed': String(value === current), 'data-value': value, onclick: () => set(value) }, word))));
}

const screens = {
  home: () => {
    const resume = resumeAction(saved);
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Waystone',
      tagline: 'Lay stones. Take the waystones.',
      players: `For ${MIN_PLAYERS} to ${MAX_PLAYERS} players, or you and the computers`,
      primary: resume ? { label: 'Resume game', act: 'resume', note: 'Pick up where you left off.' } : { label: 'Start a game', act: 'setup' },
      secondary: resume ? [{ label: 'New game', act: 'setup' }] : [{ label: 'How to play', href: '/help' }],
      steps: [{ icon: 'draw', text: 'Pick a stone' }, { icon: 'play', text: 'Lay it on a\u00a0waystone' }, { icon: 'crown', text: 'Heaviest share wins it' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="setup"]')?.addEventListener('click', () => go('setup'));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', resumeGame);
    return main;
  },

  setup: () => {
    const main = h('main', { class: 'screen ws-setup', id: 'main' });
    const paint = (focus) => {
      const set = (key) => (value) => {
        if (key === 'level') saveLevel(KEY, value); else table[key] = value;
        paint(`[data-value="${value}"]`);
      };
      const names = h('div', { class: 'ws-names' }, Array.from({ length: table.seats }, (_, i) => h('label', { class: 'ws-field' }, h('span', {}, `Player ${i + 1}`),
        h('input', { class: 'ws-input', type: 'text', maxlength: 16, autocomplete: 'off', placeholder: `Player ${i + 1}`, value: table.names[i] || '', oninput: (e) => { table.names[i] = e.target.value; } }))));
      main.replaceChildren(
        h('h1', { class: 'ws-h1' }, 'Set up the game'),
        choices('Who is playing', [['bot', 'You and computers'], ['pass', 'One phone, passed round']], table.mode, set('mode')),
        choices('Players', [[2, '2'], [3, '3'], [4, '4']], table.seats, set('seats')),
        table.mode === 'bot' ? choices('Computers', LEVELS.map((l) => [l, LEVEL_WORD[l]]), loadLevel(KEY), set('level')) : names,
        btn('Start', startGame));
      if (focus) main.querySelector(focus)?.focus();
    };
    paint();
    return main;
  },

  table: () => (session.game.phase === 'play' ? tableScreen() : resultScreen()),
};

// ---------- the road ----------

function scheduleBot() {
  if (botTimer) clearTimeout(botTimer);
  const game = session.game;
  botTimer = setTimeout(() => {
    botTimer = null;
    if (session && session.game === game) dispatch(computerMove(game, loadLevel(KEY)));
  }, BOT_WAIT);
}

const picked = () => {
  const g = session.game;
  const { pick } = session;
  if (!pick) return null;
  return pick.from === 'pocket' ? g.pocket[g.turn] : g.quarry[pick.i];
};

// What laying the picked stone on this waystone would do, in a few words.
function foresee(w, stone, seat) {
  const weight = weightOf(stone, w);
  const after = { ...w, stones: [...w.stones, { seat, w: weight }] };
  const rows = standing(after);
  const place = rows.findIndex((r) => r.seat === seat);
  if (totalWeight(after) >= w.height) {
    const gain = CAP_POINT + (place === 0 ? w.first : place === 1 ? w.second : 0);
    return { weight, text: `Raises it: ${points(gain)}` };
  }
  return { weight, text: place === 0 ? 'You lead' : place === 1 ? 'You’re 2nd' : `You’re ${place + 1}${place === 2 ? 'rd' : 'th'}` };
}

function initials(seat) {
  if (isYou(seat)) return 'You';
  const name = session.game.names[seat];
  return /^Player \d$/.test(name) ? `P${name.slice(-1)}` : name.slice(0, 4);
}

function column(w, at, live) {
  const g = session.game;
  if (!w) return h('div', { class: 'ws-way ws-way--gone' }, h('p', {}, 'No more waystones here'));
  const stone = live ? picked() : null;
  const see = stone ? foresee(w, stone, g.turn) : null;
  const fresh = g.last?.type === 'lay' && g.last.at === at && !g.last.raised ? w.stones.length - 1 : -1;
  const lead = standing(w)[0];
  const state = `${SIZE_WORD[w.size]} ${w.kind} waystone, ${totalWeight(w)} of ${w.height}. ${w.first} points to the heaviest share, ${w.second} to the next.${lead ? ` ${who(lead.seat)} ${isYou(lead.seat) ? 'lead' : 'leads'} with ${lead.weight}.` : ''}${see ? ` Lay here: adds ${see.weight}. ${see.text}.` : ''}`;
  const anim = session.anim?.at === at ? session.anim : null;
  return h('button', { type: 'button', class: `ws-way${see ? ' ws-way--aim' : ''}`, 'aria-label': state, 'aria-disabled': see ? null : 'true',
    onclick: () => { if (see) dispatch({ type: 'lay', ...session.pick, at }); } },
  h('span', { class: 'ws-way__name' }, h('strong', {}, KIND_WORD[w.kind]), ' ', SIZE_WORD[w.size]),
  h('span', { class: 'ws-way__prize' }, h('strong', {}, `${w.first} pts`), h('span', {}, `2nd ${w.second}`)),
  h('span', { class: 'ws-way__stand' },
    slab(w, { fresh, drop: !!anim, rise: !!anim?.raised },
      see ? h('span', { class: `ws-block ws-block--ghost ws-seat${g.turn}`, style: share(Math.min(see.weight, w.height - totalWeight(w)), w) }, h('span', {}, `+${see.weight}`)) : null),
    anim?.raised ? slab(anim.raised, { cls: ' ws-slab--away' }) : null),
  h('span', { class: 'ws-way__foot' }, see ? see.text : `${totalWeight(w)} of ${w.height}`));
}

// A standing waystone with the stones laid against it, to scale: the pile reaches the top when it is raised. A low one
// stands lower than a tall one.
const share = (n, w) => `flex:0 0 ${(n / w.height) * 100}%`;
const slab = (w, { fresh = -1, drop = false, rise = false, cls = '' } = {}, ghost = null) => h('span', { class: `ws-slab ws-slab--${w.kind}${rise ? ' is-rising' : ''}${cls}`, style: `height:${40 + w.height * 5}%` },
  w.stones.map((x, i) => h('span', { class: `ws-block ws-seat${x.seat}${i === fresh ? ' ws-block--new' : ''}${i === fresh && drop ? ' is-landing' : ''}`, style: `${share(x.w, w)};--in:${3 + ((i * 5 + x.w * 3) % 4) * 3}%` }, h('span', {}, `${initials(x.seat)} ${x.w}`))), ghost);

function stoneButton(stone, pick, label, live, keep = null) {
  const chosen = live && session.pick && session.pick.from === pick.from && session.pick.i === pick.i;
  // With a quarry stone picked, an empty pocket is the button that keeps it.
  if (!stone && keep) return h('button', { type: 'button', class: 'ws-stone ws-stone--keep', 'aria-label': 'Keep it in your pocket', onclick: keep }, h('span', { class: 'ws-stone__kind' }, 'Keep it'), h('span', { class: 'ws-stone__none' }, 'Pocket'));
  if (!stone) return h('div', { class: 'ws-stone ws-stone--empty' }, h('span', { class: 'ws-stone__kind' }, label), h('span', { class: 'ws-stone__none' }, 'Empty'));
  return h('button', { type: 'button', class: `ws-stone ws-stone--${stone.kind}`, 'aria-pressed': String(!!chosen), disabled: live ? null : true,
    'aria-label': `${label}: ${KIND_WORD[stone.kind]} stone, weight ${stone.n}`, 'data-pick': `${pick.from}${pick.i ?? ''}`,
    onclick: () => { session.pick = chosen ? null : pick; show('table'); app.querySelector(`[data-pick="${pick.from}${pick.i ?? ''}"]`)?.focus(); } },
  h('span', { class: 'ws-stone__n', 'aria-hidden': 'true' }, String(stone.n)),
  h('span', { class: 'ws-stone__kind', 'aria-hidden': 'true' }, KIND_WORD[stone.kind]));
}

function scores() {
  const g = session.game;
  return h('ul', { class: `ws-scores ws-scores--${g.names.length}`, 'aria-label': 'Scores' },
    g.names.map((_, seat) => h('li', { class: `ws-score ws-seat${seat}`, 'aria-current': g.phase === 'play' && seat === g.turn ? 'true' : null },
      h('span', { class: 'ws-score__name' }, who(seat)),
      h('strong', {}, String(g.scores[seat])))));
}

function hint(live) {
  const g = session.game;
  if (!live) return `${g.names[g.turn]} is choosing.`;
  const stone = picked();
  if (stone) return `Tap a waystone. It weighs 1 more on ${KIND_WORD[stone.kind]}.`;
  return 'Tap a stone, then the waystone to lay it on.';
}

function tableScreen() {
  const g = session.game;
  const seat = g.turn;
  const live = !isBot(seat);
  if (!live) scheduleBot();
  const bar = h('div', { class: 'ws-bar' });
  mountMenu({ mount: bar, config: MENU, stack, ctx: () => ({ inProgress: true }), on: {
    home: () => { session = null; show('home'); stack.reset(); },
    newRound: () => go('setup'),
    end: () => { saved.clear(); session = null; stack.reset(); show('home'); },
  } });
  const heading = isYou(seat) ? 'Your turn' : `${g.names[seat]}’s turn`;
  const news = session.log.slice(live && session.mode === 'bot' ? -g.names.length : -2);
  const canKeep = live && session.pick?.from === 'quarry' && !g.pocket[seat];
  return h('main', { class: 'screen ws-table', id: 'main' },
    h('div', { class: 'ws-top' },
      h('div', { class: 'ws-headline' }, h('h1', { class: 'ws-h1' }, heading), h('span', { class: 'ws-left' }, `${g.raised.length} of ${RAISE_TO_END} raised`), bar),
      scores(),
      h('p', { class: 'ws-news', role: 'status' }, news.length ? news.join(' ') : `${RAISE_TO_END} waystones to raise. Most points wins.`)),
    h('section', { class: 'ws-road', 'aria-label': `The road, ${g.raised.length} of ${RAISE_TO_END} waystones raised` }, g.road.map((w, at) => column(w, at, live))),
    h('section', { class: 'ws-hand', 'aria-label': 'Your stones' },
      h('p', { class: 'ws-hint' }, hint(live)),
      h('div', { class: 'ws-stones' },
        g.quarry.map((stone, i) => stoneButton(stone, { from: 'quarry', i }, 'Quarry', live)),
        h('div', { class: 'ws-pocket' }, stoneButton(g.pocket[seat], { from: 'pocket' }, 'Pocket', live, canKeep ? () => dispatch({ type: 'keep', i: session.pick.i }) : null)))));
}

function resultScreen() {
  const g = session.game;
  const order = g.names.map((_, i) => i).sort((a, b) => g.scores[b] - g.scores[a]);
  const winners = g.winners.map((s) => who(s));
  const title = winners.length > 1 ? `${winners.join(' and ')} share it` : isYou(g.winners[0]) ? 'You win' : `${winners[0]} wins`;
  return h('main', { class: 'screen ws-result', id: 'main' },
    h('div', { class: 'ws-road ws-road--end', role: 'img', 'aria-label': `The ${g.raised.length} waystones raised, each under a stone of whoever took it` },
      g.raised.map((w, i) => h('span', { class: `ws-won ws-won--${w.size}`, style: `--i:${i}` }, h('span', { class: `ws-block ws-seat${w.first}` }), h('span', { class: `ws-slab ws-slab--${w.kind}` })))),
    h('div', { class: 'ws-result__head' },
      h('h1', { class: 'ws-h1' }, title),
      h('p', { class: 'f-text' }, session.log.slice(-1)[0] || ''),
      btn('Play again', () => { table = { mode: session.mode, seats: g.names.length, names: g.names.slice() }; startGame(); }),
      btn('Change players', () => { saved.clear(); session = null; go('setup'); }, 'secondary')),
    h('ul', { class: 'ws-final', 'aria-label': 'Final scores' }, order.map((seat) => {
      const taken = g.raised.filter((r) => r.first === seat).length;
      return h('li', { class: `ws-final__row ws-seat${seat}` },
        h('span', { class: 'ws-final__name' }, who(seat)),
        h('span', {}, `${taken} waystone${taken === 1 ? '' : 's'} taken`),
        h('strong', {}, points(g.scores[seat])));
    })));
}

// ---------- routing ----------

function show(name) {
  if (botTimer) { clearTimeout(botTimer); botTimer = null; }
  const build = name === 'table' && !session ? screens.home : screens[name] ?? screens.home;
  app.replaceChildren(build());
  if (session) session.anim = null;
  app.querySelector('main')?.setAttribute('tabindex', '-1');
}
function go(name) {
  show(name);
  window.scrollTo(0, 0);
  if (name !== 'home') stack.push(name);
}

show('home');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
