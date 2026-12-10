// Starter shell: a home screen, a how-to-play screen and a play screen.
// Replace `play()` with the game. Keep: sentence-case labels, one primary button per screen.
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
  home: () => h('main', { class: 'screen', id: 'main' },
    h('h1', { class: 'f-h1' }, '__TITLE__'),
    h('p', { class: 'f-lede' }, '__TAGLINE__'),
    h('div', { class: 'spacer' }),
    h('div', { class: 'stack' },
      h('button', { class: 'f-btn f-btn--primary', onclick: () => go('play') }, 'Start game'),
      h('button', { class: 'f-btn f-btn--secondary', onclick: () => go('how') }, 'How to play'),
      h('a', { class: 'f-btn f-btn--secondary', href: '/help' }, 'Rules and help'))),
  how: () => h('main', { class: 'screen', id: 'main' },
    h('h2', { class: 'f-h2' }, 'How to play'),
    h('p', { class: 'f-lede' }, 'Replace this with the rules, in plain sentences.'),
    h('div', { class: 'spacer' }),
    h('button', { class: 'f-btn f-btn--primary', onclick: () => go('home') }, 'Back')),
  play: () => h('main', { class: 'screen', id: 'main' },
    h('p', { class: 'big' }, 'Game goes here'),
    h('div', { class: 'spacer' }),
    h('button', { class: 'f-btn f-btn--secondary', onclick: () => go('home') }, 'Leave game')),
};

function go(name) {
  app.replaceChildren(screens[name]());
  window.scrollTo(0, 0);
}
go('home');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
