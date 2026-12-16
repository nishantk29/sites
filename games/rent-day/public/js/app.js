// Rent Day screens: home, setup, the board and the result. Rules are in engine.js, the computers in ai.js, all drawing of the
// board in view2d.js (swap that file to change how the board looks). This file wires them together and runs the turns.
// Nothing in this game is hidden, so there is no curtain: any seat can be a person or a computer, on one phone.
import { homeHtml, startMascot } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu } from './play.js';
import { LEVELS, loadLevel, saveLevel } from './card-table/ai/levels.js';
import { newGame, apply, currentSeat, netWorth, ownedBy, InvalidMove, QUICK_ROUNDS, FULL_ROUNDS } from './engine.js';
import { computerMoveAsync } from './ai.js';
import { createView2D } from './view2d.js';
import { PIECES, SPACES } from './board-data.js';

const app = document.getElementById('app');
const saved = savedGame({ key: 'rent-day', version: 1 });
const LEVEL_WORD = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const BOT_NAMES = ['Pip', 'Moss', 'Wren', 'Birch', 'Juno'];
const SETUP_KEY = 'rent-day:setup';

let session = null; // { state, names, kinds, mode }
let view = null;
let run = 0; // bumps whenever the game is left, so a thinking computer stops

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
guardLeave({ inProgress: () => session !== null && session.state.phase !== 'over', goHome: () => { leave(); show('home'); stack.reset(); } });
const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New game', end: 'End game' } };

function leave() { run += 1; session = null; view = null; }
const persist = () => { if (session) saved.save({ state: session.state, names: session.names, kinds: session.kinds, mode: session.mode }); };

// ---------- setup memory ----------
function loadSetup() {
  try {
    const v = JSON.parse(localStorage.getItem(SETUP_KEY));
    if (v && Array.isArray(v.kinds) && v.kinds.length >= 2 && v.kinds.length <= 6) return v;
  } catch { /* blocked or empty */ }
  return { kinds: ['human', 'bot', 'bot', 'bot'], names: ['Player 1', ...BOT_NAMES.slice(0, 5)], mode: 'quick' };
}
const rememberSetup = (v) => { try { localStorage.setItem(SETUP_KEY, JSON.stringify(v)); } catch { /* ignore */ } };

function startGame({ names, kinds, mode }) {
  saved.clear();
  run += 1;
  session = { names, kinds, mode, state: newGame({ names, mode, seed: `${Date.now()}` }) };
  persist();
  go('play');
}

// ---------- the turn loop ----------
let thinking = false;
async function dispatch(move) {
  if (!session) return;
  const mine = run;
  try {
    const next = apply(session.state, move);
    session.state = next;
    persist();
    await view.animate(next.ev, next);
    view.render(next);
  } catch (err) {
    if (!(err instanceof InvalidMove)) throw err;
    return;
  }
  if (mine !== run) return;
  if (session.state.phase === 'over') { saved.clear(); await view.settled(); await new Promise((r) => setTimeout(r, 900)); if (mine === run) go('end'); return; }
  await botTurn(mine);
}

async function botTurn(mine) {
  const s = session.state;
  const seat = currentSeat(s);
  if (session.kinds[seat] !== 'bot') { thinking = false; return; }
  thinking = true;
  view.render(s);
  const t0 = Date.now();
  const move = await computerMoveAsync(s, loadLevel('rent-day'));
  await view.settled();
  const pause = Math.max(0, 650 - (Date.now() - t0));
  await new Promise((r) => setTimeout(r, pause));
  if (mine !== run || !session) return;
  thinking = false;
  await dispatch(move);
}

const screens = {
  home: () => {
    const resume = resumeAction(saved);
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Rent Day',
      tagline: 'Buy the streets, collect the rent.',
      players: 'For 2 to 6 players, people or computers',
      primary: resume || { label: 'Start game', act: 'setup' },
      secondary: resume ? [{ label: 'New game', act: 'setup' }] : [{ label: 'How to play', href: '/help' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="setup"]')?.addEventListener('click', () => go('setup'));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', () => {
      const rec = saved.load();
      if (!rec?.state) return;
      run += 1;
      session = { state: rec.state, names: rec.names, kinds: rec.kinds, mode: rec.mode };
      go('play');
    });
    return main;
  },

  setup: () => {
    const cfg = loadSetup();
    const seg = (name, label, options, value, onchange) => h('fieldset', { class: 'f-field rd-fieldset' }, h('legend', { class: 'f-label' }, label),
      h('div', { class: 'f-seg' }, ...options.map(([v, text]) => h('label', { class: 'f-seg__opt' },
        h('input', { type: 'radio', name, value: v, checked: String(v) === String(value), onchange: () => onchange(v) }), text))));
    const seats = h('div', { class: 'rd-seats' });
    const draw = () => {
      seats.replaceChildren(...cfg.kinds.map((kind, i) => h('div', { class: 'rd-seat' },
        h('span', { class: 'rd-seat__mark' }, h('span', { class: `rd-shape rd-shape--${PIECES[i].shape} rd-piece`, style: `--hex:${PIECES[i].hex};--ink:${PIECES[i].ink}`, 'aria-hidden': 'true' }, String(i + 1))),
        h('div', { class: 'f-field rd-seat__name' }, h('label', { class: 'f-label', for: `n${i}` }, `Player ${i + 1}`),
          h('input', { class: 'f-input', id: `n${i}`, maxlength: 12, value: cfg.names[i], autocomplete: 'off', oninput: (e) => { cfg.names[i] = e.target.value; } })),
        h('div', { class: 'f-seg rd-seat__kind', role: 'group', 'aria-label': `Player ${i + 1} is` }, ...[['human', 'Person'], ['bot', 'Computer']].map(([v, t]) => h('label', { class: 'f-seg__opt' },
          h('input', { type: 'radio', name: `k${i}`, value: v, checked: kind === v, onchange: () => { cfg.kinds[i] = v; } }), t))))));
    };
    draw();
    const levelNow = loadLevel('rent-day');
    return h('main', { class: 'screen rd-setup', id: 'main' },
      h('h1', { class: 'f-h2' }, 'Set up the game'),
      seg('count', 'Players', [2, 3, 4, 5, 6].map((n) => [n, String(n)]), cfg.kinds.length, (v) => {
        const n = Number(v);
        while (cfg.kinds.length < n) { cfg.kinds.push('bot'); }
        cfg.kinds.length = n; draw();
      }),
      seats,
      seg('mode', 'Length', [['quick', `Quick game, ${QUICK_ROUNDS} rounds`], ['full', `Full game, up to ${FULL_ROUNDS} rounds`]], cfg.mode, (v) => { cfg.mode = v; }),
      h('p', { class: 'f-text rd-hint' }, 'Quick game: the richest player after the last round wins. Full game: play until one player is left, or the round cap, then the richest wins.'),
      seg('level', 'Computer level', LEVELS.map((l) => [l, LEVEL_WORD[l]]), levelNow, (v) => saveLevel('rent-day', v)),
      h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: () => {
        const names = cfg.names.slice(0, cfg.kinds.length).map((n, i) => (n || '').trim() || (cfg.kinds[i] === 'bot' ? BOT_NAMES[i % 5] : `Player ${i + 1}`));
        const seen = new Set();
        names.forEach((n, i) => { let m = n, k = 2; while (seen.has(m.toLowerCase())) { m = `${n} ${k}`; k += 1; } names[i] = m; seen.add(m.toLowerCase()); });
        rememberSetup({ kinds: cfg.kinds.slice(), names: cfg.names.slice(), mode: cfg.mode });
        startGame({ names, kinds: cfg.kinds.slice(), mode: cfg.mode });
      } }, 'Start game'));
  },

  play: () => {
    const bar = h('div', { class: 'f-playbar rd-bar-top' }, h('p', { class: 'f-text rd-bar-top__t' }, session.mode === 'quick' ? 'Quick game' : 'Full game'));
    mountMenu({
      mount: bar, config: MENU, stack,
      ctx: () => ({ inProgress: true, roundOver: session?.state.phase === 'over' }),
      on: {
        home: () => { leave(); show('home'); stack.reset(); },
        newRound: () => { const { names, kinds, mode } = session; startGame({ names, kinds, mode }); },
        end: () => { saved.clear(); leave(); stack.reset(); show('home'); },
      },
    });
    const holder = h('div', { class: 'rd-holder' });
    const main = h('main', { class: 'rd-screen', id: 'main' }, bar, holder);
    view = createView2D();
    view.mount(holder, {
      meta: { names: session.names, kinds: session.kinds },
      state: () => session.state,
      isHuman: (seat) => session.kinds[seat] === 'human',
      thinking: () => thinking,
      act: (move) => { if (session.kinds[currentSeat(session.state)] === 'human') dispatch(move); },
    });
    queueMicrotask(() => { view.render(session.state); botTurn(run); });
    return main;
  },

  end: () => {
    const s = session.state;
    const order = s.seats.map((p, i) => i).sort((a, b) => netWorth(s, b) - netWorth(s, a));
    const win = s.winners.map((w) => session.names[w]).join(' and ');
    return h('main', { class: 'screen rd-end', id: 'main' },
      h('h1', { class: 'f-h1' }, `${win} won`),
      h('p', { class: 'f-text' }, s.seats.filter((p) => !p.out).length === 1 && s.round <= s.cap ? 'Everyone else went bankrupt.' : `After ${Math.min(s.round, s.cap)} round${s.round > 1 ? 's' : ''}, the richest player wins.`),
      h('ol', { class: 'rd-standings' }, ...order.map((i, rank) => h('li', { class: `rd-stand${s.winners.includes(i) ? ' rd-stand--win' : ''}` },
        h('span', { class: `rd-shape rd-shape--${PIECES[i].shape} rd-piece`, style: `--hex:${PIECES[i].hex};--ink:${PIECES[i].ink}`, 'aria-hidden': 'true' }, String(i + 1)),
        h('div', { class: 'rd-stand__main' }, h('p', { class: 'rd-player__name' }, `${rank + 1}. ${session.names[i]}`),
          h('p', { class: 'rd-player__sub' }, s.seats[i].out ? 'Bankrupt' : `Cash ${Math.round(s.seats[i].cash)}, ${ownedBy(s, i).length} propert${ownedBy(s, i).length === 1 ? 'y' : 'ies'}`)),
        h('p', { class: 'rd-cash' }, `${Math.round(netWorth(s, i))}`)))),
      h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: () => { const { names, kinds, mode } = session; startGame({ names, kinds, mode }); } }, 'Play again'),
      h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: () => { leave(); show('setup'); } }, 'Change players'),
      h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: () => { leave(); stack.reset(); show('home'); } }, 'Game home'));
  },
};

function show(name) {
  if (name === 'home' || name === 'setup') { if (name === 'home') leave(); }
  app.replaceChildren(screens[name]());
  window.scrollTo(0, 0);
}
function go(name) {
  show(name);
  if (name !== 'home') stack.push(name);
}
// For tests and the screenshot tool: a finished or prepared game can be opened straight on the board or the result.
window.__rentDay = { startGame, show, go, get session() { return session; }, SPACES };
startMascot();
show('home');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
