// Starter shell: the kit's home screen and a play screen. Replace `play()` with the game.
// Keep: sentence-case labels, one primary button per screen. The top bar and footer are static (index.html, filled by
// `npm run sync-kit` from packages/game-kit/chrome.mjs); How to play and the FAQ live on /help, behind the top bar's icon.
import { homeHtml, startMascot } from './home.js';

const app = document.getElementById('app');

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};

const screens = {
  // The kit's template: hero (mascot or icon, title, tagline, player count) and one action panel. Fixed text only.
  home: () => {
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: '__TITLE__',
      tagline: '__TAGLINE__',
      players: 'For 2 to 8 players',
      primary: { label: 'Start game', act: 'play' },
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="play"]').addEventListener('click', () => go('play'));
    return main;
  },
  play: () => h('main', { class: 'screen', id: 'main' },
    h('p', { class: 'big' }, 'Game goes here'),
    h('div', { class: 'spacer' }),
    h('button', { class: 'f-btn f-btn--secondary', onclick: () => go('home') }, 'Leave game')),
};

function go(name) {
  app.replaceChildren(screens[name]());
  window.scrollTo(0, 0);
}
startMascot();
go('home');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
