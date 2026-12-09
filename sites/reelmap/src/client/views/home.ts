import { api, getMode } from '../api';
import { clear, h } from '../dom';
import { navigate, type Route } from '../router';
import { searchBox } from '../search';
import { prefs } from '../store';
import { panes, recentSection, skeletonGrid, titleGrid, titleHref } from './panes';

function howItWorks(): HTMLElement {
  return h(
    'section',
    { class: 'block', id: 'how', 'aria-labelledby': 'how-h' },
    h('h2', { id: 'how-h', class: 'section-h' }, 'How it works'),
    h(
      'ol',
      { class: 'steps' },
      h('li', null, h('h3', null, 'Search a title'), h('p', null, 'Type a movie or show and pick it from the list.')),
      h('li', null, h('h3', null, 'See every country'), h('p', null, 'Each service lists the countries that carry the title, grouped by stream, free, with ads, rent and buy.')),
      h('li', null, h('h3', null, 'Pick a country and watch'), h('p', null, 'Pick the country to watch from, then tap ', h('strong', null, 'Watch it'), ' next to a service. You get the steps to switch your VPN to that country first.')),
    ),
  );
}

function tips(): HTMLElement {
  return h(
    'section',
    { class: 'block', id: 'tips', 'aria-labelledby': 'tips-h' },
    h('h2', { id: 'tips-h', class: 'section-h' }, 'Tips'),
    h(
      'ul',
      { class: 'tips' },
      h('li', null, 'Catalogs change monthly and listings can be wrong. Check the service before movie night.'),
      h('li', null, 'After switching your VPN, fully close and reopen the streaming app so it re-detects your region.'),
      h('li', null, "Some services block VPNs or limit them in their terms. Reelmap can't change that."),
      h('li', null, 'Your saved services and VPN stay in this browser. Nothing is sent to a server.'),
    ),
  );
}

function credits(): HTMLElement {
  return h(
    'section',
    { class: 'block credits', id: 'about', 'aria-labelledby': 'about-h' },
    h('h2', { id: 'about-h', class: 'section-h' }, 'About'),
    h('p', null, 'Reelmap is a small, independent tool for travellers and VPN users. It has no ads, no accounts and no affiliate links.'),
    h('p', null, "It can't switch your VPN for you, because a web page has no access to that. ", h('strong', null, 'Watch it'), ' shows you how to do it yourself.'),
  );
}

export function renderHome(main: HTMLElement, route: Route): () => void {
  const q = route.name === 'search' ? route.q : '';
  if (q) document.title = `${q} · Reelmap`;
  const box = searchBox({
    initial: q,
    onPick: (it) => {
      prefs.addRecent(it);
      navigate(titleHref(it));
    },
    onSubmit: (text) => navigate(`/search?q=${encodeURIComponent(text)}`),
  });
  const ctrl = new AbortController();
  const heading = h('h1', { class: 'page-h', tabindex: -1 }, 'Where is it streaming?');
  const side: HTMLElement[] = [];
  let status: HTMLElement | null = null;

  if (q) {
    status = h('p', { class: 'page-status', role: 'status' }, 'Searching…');
    const results = h('section', { class: 'block', 'aria-labelledby': 'results-h' });
    const title = () => h('h2', { id: 'results-h', class: 'section-h' }, `Results for "${q}"`);
    clear(results, title(), skeletonGrid(6));
    side.push(results);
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
    const recent = recentSection();
    if (recent) side.push(recent);
    if (getMode() === 'preview') {
      const sample = h('section', { class: 'block', 'aria-labelledby': 'sample-h' });
      const title = () => h('h2', { id: 'sample-h', class: 'section-h' }, 'Sample titles');
      clear(sample, title(), skeletonGrid(8));
      side.push(sample);
      void api.featured?.().then((items) => clear(sample, title(), h('p', { class: 'section-note' }, 'These titles are made up, so you can try every feature.'), titleGrid(items, 'featured-grid')));
    }
    if (!side.length) {
      side.push(h('section', { class: 'block', 'aria-labelledby': 'recent-h' }, h('h2', { id: 'recent-h', class: 'section-h' }, 'Recently viewed'), h('p', { class: 'empty' }, 'Titles you open show up here.')));
    }
  }

  main.append(
    panes(
      [heading, q ? null : h('p', { class: 'lede' }, 'Search a movie or show to see which streaming services carry it in each country. Then pick a country and get the steps to watch from there.'), box, status],
      side,
    ),
    h('div', { class: 'wrap info' }, howItWorks(), h('div', { class: 'info-col' }, tips(), credits())),
  );
  if (route.name === 'about') {
    document.getElementById('about')?.scrollIntoView();
    document.getElementById('how')?.scrollIntoView();
  }
  return () => ctrl.abort();
}
