// Front Room: party games for a TV, with every phone as a controller. This file is the front door: the home screen,
// then either the TV view (this screen shows the game) or the phone view (this screen plays it).
// Rules live in js/games/ and run on the server; nothing here decides anything.
import { homeHtml } from './home.js';
import { savedGame, backStack, guardLeave } from './play.js';
import { roomClient, codeFromLink } from '../rooms/client.js';
import { roomsScreen } from '../rooms/lobby.js';
import { h } from './ui.js';
import { runPhone } from './phone.js';
import { runTv } from './tv.js';
import { CATALOG } from './games/catalog.js';
import { hero } from './hero.js';

const app = document.getElementById('app');
const tvRoom = savedGame({ key: 'front-room-tv', version: 1 }); // the room this screen last showed as the TV
const linked = codeFromLink();
let screen = 'home';   // home | tv | host | join | room
let tv = null, phone = null, joinCode = linked;

const client = roomClient({ key: 'front-room', onChange: () => {
  if (client.S.view) { if (screen !== 'room') { screen = 'room'; stack.push('room'); } }
  else if (screen === 'room') { phone?.stop(); phone = null; screen = 'home'; }
  draw();
} });

const stack = backStack({ onBack: (depth) => { if (screen === 'room') return; closeTv(); client.clearError(); screen = 'home'; draw(depth); } });
const goHome = () => { if (client.S.view) phone?.leave(); closeTv(); screen = 'home'; stack.reset(); draw(); };
guardLeave({ inProgress: () => !!client.S.view, isHost: () => false, goHome, saves: false });

function closeTv() { tv?.stop(); tv = null; }
function go(next) { screen = next; stack.push(next); draw(); }

function home() {
  const saved = client.saved();
  // A big screen is most likely the TV; a phone is most likely joining one.
  const big = matchMedia('(min-width: 48rem) and (min-height: 30rem)').matches;
  const asTv = { label: big ? 'Use this screen as the TV' : 'Show the game on this screen', act: 'tv', note: big ? 'Everyone joins on their phone with the code it shows.' : 'For a tablet or laptop everyone can see.' };
  const join = { label: 'Join with a code', act: 'join', note: big ? '' : 'The code is on the TV.' };
  const host = { label: 'Play without a TV', act: 'host', note: 'Everything shows on the phones instead.' };
  const back = saved?.playerId ? { label: `Back to room ${saved.code}`, act: 'rejoin' } : null;
  const ways = [back, ...(big ? [asTv, join, host] : [join, host, asTv])].filter(Boolean);
  const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
    title: 'Front Room',
    tagline: 'Party games for the TV. Your phone is the controller.',
    facts: ['2 to 8 players', 'One TV, every phone', CATALOG.length === 1 ? '1 game so far' : `${CATALOG.length} games`],
    emblem: '<div class="fr-hero"></div>',
    primary: ways[0], secondary: ways.slice(1),
  }), 'text/html').body.firstElementChild);
  main.querySelector('.fr-hero').replaceWith(hero());
  const on = (act, f) => main.querySelector(`[data-act="${act}"]`)?.addEventListener('click', f);
  on('tv', () => go('tv'));
  on('join', () => go('join'));
  on('host', () => go('host'));
  on('rejoin', async () => { if (!(await client.resume())) { draw(); } });
  return main;
}

function entry(mode) {
  const onBack = () => history.back();
  return h('main', { class: 'fr-entry', id: 'main' }, roomsScreen(client, {
    mode, code: mode === 'join' ? joinCode : null, onBack,
    hostNote: 'Makes a room for phones only. For a TV, open this page on the TV instead.',
  }));
}

function draw() {
  if (screen === 'room') {
    if (!phone) { app.replaceChildren(); phone = runPhone(app, { client, stack, onLeft: () => { phone = null; screen = 'home'; stack.reset(); draw(); } }); }
    phone.draw();
    return;
  }
  if (screen === 'tv') {
    if (!tv) { app.replaceChildren(); tv = runTv(app, { store: tvRoom, onClose: () => { tv = null; screen = 'home'; stack.reset(); draw(); } }); }
    return;
  }
  app.replaceChildren(screen === 'home' ? home() : entry(screen));
  if (screen === 'home') window.scrollTo(0, 0);
}

// Straight in from a link or QR code; else back into the room this phone was in before a reload.
if (linked) { screen = 'join'; stack.push('join'); draw(); }
else if (new URLSearchParams(location.search).has('tv')) { screen = 'tv'; stack.push('tv'); draw(); }
else { draw(); client.resume(); }

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
