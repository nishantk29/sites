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
import { globeLight, type Light } from './light';
import { renderSetup } from './setup';

const SHOWN_SERVICES = 5;

/** What Reelmap knows about you, under the search: your services and VPN, with the way to change them. */
function yourSetup(light: Light): HTMLElement {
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
        light.lamps(list.length);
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
  const light = q ? null : globeLight();
  const box = searchBox({
    initial: q,
    onPick: (it) => {
      prefs.addRecent(it);
      navigate(titleHref(it));
    },
    onSubmit: (text) => navigate(`/search?q=${encodeURIComponent(text)}`),
  });
  // Fever Pitch is an Arsenal story, and the globe knows it.
  const say = 'Pick a show. We find a country where a service you already pay for has it, and tell you how to switch your VPN there.';
  const lede = h('p', { class: 'lede', 'aria-live': 'polite' }, say);
  if (light) {
    let on = false;
    box.addEventListener('input', (e) => {
      const is = /^\s*(fever pitch|arsenal|highbury)\s*$/i.test((e.target as HTMLInputElement).value);
      if (is === on) return;
      on = is;
      light.ball(is);
      lede.textContent = is ? 'Anfield, 26 May 1989. Two goals needed. Two scored, the second in stoppage time.' : say;
    });
  }
  const ctrl = new AbortController();
  const below: (HTMLElement | null)[] = [];
  let status: HTMLElement | null = null;

  if (q) {
    status = h('p', { class: 'page-status', role: 'status' }, 'Searching…');
    const results = h('section', { class: 'block', 'aria-labelledby': 'results-h' });
    const title = () => h('h2', { id: 'results-h', class: 'section-h' }, `Results for "${q}"`);
    clear(results, title(), skeletonGrid(6));
    below.push(results);
    api
      .search(q, ctrl.signal)
      .then((items) => {
        status!.textContent = items.length ? `${items.length} ${items.length === 1 ? 'title' : 'titles'} found.` : 'No titles found.';
        clear(
          results,
          title(),
          items.length ? titleGrid(items, 'results-grid') : h('p', { class: 'empty' }, 'Nothing matches. Check the spelling, or try the original title or the release year.'),
        );
      })
      .catch((err: Error) => {
        if (err.name === 'AbortError') return;
        status!.textContent = "Search isn't working right now.";
        clear(results, title(), h('p', { class: 'empty' }, "Search isn't working right now. Try again in a moment."));
      });
  } else {
    below.push(recentSection());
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
          light ?? false,
          h('h1', { class: 'page-h', tabindex: -1 }, q ? 'Search' : 'Watch any show from anywhere'),
          q ? null : lede,
          box,
          status,
          light ? yourSetup(light) : null,
        ),
      ),
      h('div', { class: 'wrap below' }, below),
    ),
  );
  return () => ctrl.abort();
}
