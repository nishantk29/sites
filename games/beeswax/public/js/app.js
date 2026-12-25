// Starter shell: the kit's home screen and a play screen. Replace `play()` with the game.
// Keep: sentence-case labels, one primary button per screen. The top bar and footer are static (index.html, filled by
// `npm run sync-kit` from packages/game-kit/chrome.mjs); How to play and the FAQ live on /help, behind the top bar's icon.
// The play helpers (js/play.js, docs/design-standard.md "Play helpers") are wired in: the game saves after every move and
// offers Resume, Back steps through screens and closes the menu, the top bar asks before leaving a game, and the Host
// menu sits at the end of the play bar. Pick the menu items that fit the game (the matrix in the design standard).
import { homeHtml, startMascot } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu } from './play.js';

const app = document.getElementById('app');
const saved = savedGame({ key: 'beeswax', version: 1 });
let state = null; // the game in progress, or null on the home screen

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};

// Back: closes the menu first, then steps back through the game's screens to its home.
const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
guardLeave({ inProgress: () => state !== null });

const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New game' } };

function newGame() {
  saved.clear();
  state = { moves: 0 };
  saved.save(state);
  go('play');
}

const screens = {
  // The kit's template: hero (mascot or icon, title, tagline, player count) and one action panel. Fixed text only.
  home: () => {
    const resume = resumeAction(saved);
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Beeswax',
      tagline: 'Polish the museum before it opens. The exhibits would rather you didn't.',
      players: 'For 2 to 8 players',
      primary: resume || { label: 'Start game', act: 'play' },
      secondary: resume ? [{ label: 'New game', act: 'play' }] : [],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="play"]').addEventListener('click', newGame);
    main.querySelector('[data-act="resume"]')?.addEventListener('click', () => { state = saved.load(); go('play'); });
    return main;
  },
  play: () => {
    const bar = h('div', { class: 'f-playbar' }, h('p', { class: 'f-text' }, `Moves: ${state.moves}`));
    mountMenu({
      mount: bar, config: MENU, stack,
      ctx: () => ({ inProgress: true, roundOver: true }),
      on: { home: () => { state = null; show('home'); stack.reset(); }, newRound: newGame, end: () => { saved.clear(); state = null; stack.reset(); show('home'); } },
    });
    return h('main', { class: 'screen', id: 'main' }, bar,
      h('p', { class: 'big' }, 'Game goes here'),
      h('button', { class: 'f-btn f-btn--primary', onclick: () => { state.moves++; saved.save(state); show('play'); } }, 'Make a move'));
  },
};

// show() draws a screen; go() also adds a history entry, so Back returns to the screen before it.
function show(name) {
  if (name === 'home') state = null;
  app.replaceChildren(screens[name]());
  window.scrollTo(0, 0);
}
function go(name) {
  show(name);
  if (name !== 'home') stack.push(name);
}
startMascot();
show('home');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
