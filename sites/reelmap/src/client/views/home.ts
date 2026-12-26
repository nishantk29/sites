import { api, getMode } from '../api';
import { clear, h } from '../dom';
import { providerLogo } from '../poster';
import { navigate, type Route } from '../router';
import { searchBox } from '../search';
import { prefs } from '../store';
import { mergeProviders } from '../../shared/normalize';
import { isMineProvider } from '../../shared/types';
import { vpnById } from '../../shared/watch';
import { recentSection, skeletonGrid, titleGrid, titleHref } from './grid';
import { hero } from './hero';
import { sign, type Sign } from './sign';
import { renderSetup } from './setup';

const SHOWN_SERVICES = 5;
const POSTERS = 12;
const MOST_LETTERS = 26; // more than this and the letters on the sign get too small to read

/** What Reelmap knows about you, under the search: your services and VPN, with the way to change them. */
function yourSetup(front: Sign): HTMLElement {
  const services = h('span', { class: 'setup-services' });
  const mine = prefs.myServices();
  if (!mine.size) services.textContent = 'No services picked';
  else {
    services.textContent = `${mine.size === 1 ? '1 service' : 'Your services'}`;
    void api
      .providers()
      .then((ps) => {
        const list = mergeProviders(ps).filter((p) => isMineProvider(p, mine));
        if (!list.length) return;
        front.light(list.length);
        clear(
          services,
          list.slice(0, SHOWN_SERVICES).map((p) => h('span', { class: 'setup-service' }, providerLogo(p.name, p.logo, getMode() === 'live'), h('span', { class: 'sr-only' }, p.name))),
          list.length > SHOWN_SERVICES ? h('span', { class: 'tnum' }, `+${list.length - SHOWN_SERVICES}`) : null,
        );
      })
      .catch(() => {});
  }
  const vpn = vpnById(prefs.vpn());
  return h(
    'p',
    { class: 'your-setup', 'data-testid': 'your-setup' },
    services,
    h('span', { class: 'setup-vpn' }, vpn.id === 'other' ? 'No VPN picked' : vpn.name),
    h('a', { href: '/settings' }, 'Change'),
  );
}

export function renderHome(main: HTMLElement, route: Route): () => void {
  const q = route.name === 'search' ? route.q : '';
  // The two first-run questions come before the home search only: a shared link to a title or a search still opens.
  if (!q && !prefs.setupDone()) {
    renderSetup(main, () => navigate('/', true));
    return () => {};
  }
  if (q) document.title = `${q} · Reelmap`;
  const front = q ? null : sign(['Now showing', 'worldwide'], 1);
  const box = searchBox({
    initial: q,
    onPick: (it) => {
      prefs.addRecent(it);
      navigate(titleHref(it));
    },
    onSubmit: (text) => navigate(`/search?q=${encodeURIComponent(text)}`),
  });
  // What you type goes up on the sign. Fever Pitch is an Arsenal story, and the sign knows it.
  const say = 'Pick a show. We find a country where a service you already pay for has it, and tell you how to switch your VPN there.';
  const lede = h('p', { class: 'lede', 'aria-live': 'polite' }, say);
  if (front) {
    box.addEventListener('input', (e) => {
      const text = (e.target as HTMLInputElement).value.replace(/\s+/g, ' ').trim();
      const egg = /^(fever pitch|arsenal|highbury)$/i.test(text);
      if (egg) front.say('Anfield 26 May 1989', 'Up for grabs now');
      else if (text.length < 2) front.say('Now showing', 'worldwide');
      else if (text.length <= MOST_LETTERS) front.say('Looking for', text);
      const words = egg ? 'Anfield, 26 May 1989. Arsenal needed to win by two. The second goal came in stoppage time.' : say;
      if (lede.textContent !== words) lede.textContent = words;
    });
  }
  const ctrl = new AbortController();
  const below: (HTMLElement | null)[] = [];
  let status: HTMLElement | null = null;

  if (q) {
    // The heading over the posters says the same, so this line is for screen readers only.
    status = h('p', { class: 'sr-only', role: 'status' }, 'Searching…');
    const results = h('section', { class: 'block', 'aria-labelledby': 'results-h' });
    const title = (text: string) => h('h2', { id: 'results-h', class: 'section-h' }, text);
    clear(results, title(`Looking for “${q}”`), skeletonGrid(6));
    below.push(results);
    api
      .search(q, ctrl.signal)
      .then((items) => {
        status!.textContent = items.length ? `${items.length} ${items.length === 1 ? 'title' : 'titles'} found.` : 'No titles found.';
        clear(
          results,
          title(items.length ? `${items.length} ${items.length === 1 ? 'title' : 'titles'} for “${q}”` : `Nothing found for “${q}”`),
          items.length ? titleGrid(items, 'results-grid') : h('p', { class: 'lede' }, 'Check the spelling, or try the original title.'),
        );
      })
      .catch((err: Error) => {
        if (err.name === 'AbortError') return;
        status!.textContent = "Search isn't working right now.";
        clear(results, title("Search isn't working right now"), h('p', { class: 'lede' }, 'Check your connection, then search again.'));
      });
  } else {
    below.push(recentSection());
    if (getMode() === 'live') {
      const week = h('section', { class: 'block', 'aria-labelledby': 'week-h' });
      const title = () => h('h2', { id: 'week-h', class: 'section-h' }, 'Popular this week');
      clear(week, title(), skeletonGrid(POSTERS));
      below.push(week);
      // The posters are an extra, so a failure takes the row away and the search stays.
      api.popular().then((items) => (items.length ? clear(week, title(), titleGrid(items.slice(0, POSTERS), 'popular-grid')) : week.remove())).catch(() => week.remove());
    }
    if (getMode() === 'preview') {
      const sample = h('section', { class: 'block', 'aria-labelledby': 'sample-h' });
      const title = () => h('h2', { id: 'sample-h', class: 'section-h' }, 'Sample titles');
      clear(sample, title(), skeletonGrid(8));
      below.push(sample);
      void api.featured?.().then((items) => clear(sample, title(), h('p', { class: 'section-note' }, 'These titles are made up, so you can try every feature.'), titleGrid(items, 'featured-grid')));
    }
  }

  main.append(
    h(
      'div',
      { class: ['home', q && 'home-results'] },
      h(
        'div',
        { class: 'band' },
        hero(
          front,
          h('h1', { class: 'page-h', tabindex: -1 }, q ? 'Search' : 'Watch any show from anywhere'),
          q ? null : lede,
          box,
          status,
          front ? yourSetup(front) : null,
        ),
      ),
      h('div', { class: 'wrap below' }, below),
    ),
  );
  return () => ctrl.abort();
}
