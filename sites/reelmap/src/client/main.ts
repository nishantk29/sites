import './styles.css';
import './glass.css';
import { getMode, init, onModeChange } from './api';
import { clear, h } from './dom';
import { icon } from './icons';
import { parse, start, type Route } from './router';
import { renderHome } from './views/home';
import { renderTitle } from './views/title';
import { renderNotFound } from './views/notfound';
import { renderAbout } from './views/about';
import { renderSettings } from './views/settings';

// A page opened on the site's old address goes on to the new one (packages/hosts).
if (location.hostname === 'watch.hatethespurs.com') location.replace(`https://reelmap.hatethespurs.com${location.pathname}${location.search}${location.hash}`);

const main = document.getElementById('main')!;
const banner = document.getElementById('banner')!;

let cleanup: (() => void) | void;

function renderBanner(): void {
  if (getMode() !== 'preview') {
    banner.hidden = true;
    return;
  }
  banner.hidden = false;
  clear(
    banner,
    h(
      'div',
      { class: 'wrap banner', role: 'status', 'data-testid': 'preview-banner' },
      icon('info'),
      h('p', null, h('strong', null, 'Preview mode:'), ' these are sample titles until live data is connected.'),
    ),
  );
}

/* ---------- routing ---------- */

const TITLES: Record<Route['name'], string> = {
  home: 'Reelmap: watch any show with your own subscription',
  search: 'Search results · Reelmap',
  title: 'Reelmap',
  about: 'How it works · Reelmap',
  settings: 'Settings · Reelmap',
  notfound: 'Page not found · Reelmap',
};

const CURRENT: Partial<Record<Route['name'], string>> = { about: '/about', settings: '/settings' };

let firstRender = true;
function render(): void {
  cleanup?.();
  const route = parse(location);
  document.title = TITLES[route.name];
  document.body.dataset.route = route.name;
  for (const a of document.querySelectorAll('.nk-top__icon-link')) {
    if (a.getAttribute('href') === CURRENT[route.name]) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  main.replaceChildren();
  main.className = '';
  if (route.name === 'title') cleanup = renderTitle(main, route.type, route.id);
  else if (route.name === 'notfound') cleanup = renderNotFound(main);
  else if (route.name === 'about') cleanup = renderAbout(main);
  else if (route.name === 'settings') cleanup = renderSettings(main);
  else cleanup = renderHome(main, route);
  if (!firstRender) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  firstRender = false;
}

/* ---------- global keys ---------- */

document.addEventListener('keydown', (e) => {
  if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
  const t = e.target as HTMLElement;
  if (t.closest('input, textarea, select, [contenteditable="true"], dialog')) return;
  const input = document.getElementById('search') as HTMLInputElement | null;
  if (input) {
    e.preventDefault();
    input.focus();
    input.select();
  }
});

/* ---------- boot ---------- */

onModeChange(renderBanner);
void init().then(() => {
  renderBanner();
  start(render);
});

// The glass at the top and the end of the page is an extra: it comes after the page itself.
void import('./glass');
