// Odd One Out shell: home, how to play, and the two ways to play.
//   table   one phone passed around the table (works offline)
//   online  everyone on their own phone, joined by a 6-letter room code (needs a connection)
import { h, mark, keepFocus } from './dom.js';
import { btn, link, title, note } from './ui.js';
import { startTable, tableScreen } from './table.js';
import { startOnline, resumeOnline, onlineScreen, onlineInGame } from './online.js';
import { PUZZLES } from './puzzles.js';
import { POINTS } from './engine.js';

const app = document.getElementById('app');
let screen = 'home', notice = '';

const ctx = { render: () => render(), home: (msg = '') => { notice = msg; screen = 'home'; render(); } };
const go = (s) => { notice = ''; screen = s; render(); };

function home() {
  return h('main', { class: 'wrap' },
    mark('hero-mark'),
    h('h1', { class: 'wordmark' }, 'Odd One Out'),
    h('p', { class: 'lede' }, 'Four items. One doesn’t belong. Tap it fast, then argue why.'),
    notice ? h('p', { class: 'error', role: 'alert' }, notice) : null,
    h('div', { class: 'spacer' }),
    h('div', { class: 'stack' },
      btn('Pass the phone', () => { startTable(ctx); go('table'); }, 'primary'),
      btn('Host a game', () => { startOnline(ctx, 'host'); go('online'); }),
      btn('Join a game', () => { startOnline(ctx, 'join'); go('online'); }),
      btn('How to play', () => go('how')),
      link('All games', 'https://gamenight.hatethespurs.com/')),
    note('Passing the phone works with no signal. Hosting and joining need a connection.'));
}

function how() {
  const p = (t) => h('p', { class: 'lede' }, t);
  return h('main', { class: 'wrap' },
    title('How to play'),
    p('Each round shows four items. Three belong together and one doesn’t. Tap the odd one out as fast as you can.'),
    p(`A right answer scores ${POINTS.right} point. The three fastest right answers also get ${POINTS.speed.join(', ')} bonus points.`),
    p(`Then the table argues: why doesn’t it belong? Say your reason out loud, or post it in a room. The table picks the best one, and its author gets ${POINTS.reason} extra points.`),
    p('You play 10 rounds unless you change it before you start. The most points wins.'),
    p('Pass the phone: everyone takes a turn on one phone, and it hides each tap so nobody sees your pick. Host a game: each player uses their own phone and a room code.'),
    note(`${PUZZLES.length} puzzles, and the same one never comes up twice in a game.`),
    h('div', { class: 'spacer' }),
    btn('Back', () => go('home'), 'primary'));
}

function render() {
  keepFocus(() => app.replaceChildren(
    screen === 'table' ? tableScreen() : screen === 'online' ? onlineScreen() : screen === 'how' ? how() : home()));
  // Hold back the install hint while a game is running.
  document.documentElement.dataset.pwaQuiet = screen === 'table' || (screen === 'online' && onlineInGame()) ? '1' : '';
}

// A shared link (?join=CODE) opens the join form; a saved room session rejoins.
const params = new URLSearchParams(location.search);
const shared = params.get('join');
if (shared && /^[A-Za-z]{6}$/.test(shared)) { startOnline(ctx, 'join', shared); screen = 'online'; history.replaceState(null, '', '/'); }
else if (resumeOnline(ctx)) screen = 'online';
render();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
