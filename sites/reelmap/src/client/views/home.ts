import { api, getMode } from '../api';
import { clear, h } from '../dom';
import { navigate, type Route } from '../router';
import { searchBox } from '../search';
import { prefs } from '../store';
import { panes, recentSection, skeletonGrid, titleGrid, titleHref } from './panes';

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
  const heading = h('h1', { class: 'page-h', tabindex: -1 }, 'Watch any show from anywhere');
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
  }

  // With nothing to show beside the search (no recent titles yet), the page is one column rather than an empty pane.
  main.append(
    panes(
      [
        heading,
        q ? null : h('p', { class: 'lede' }, 'Find where any show or movie is streaming, in any country. Use the VPN and subscriptions you already have to watch it.'),
        q ? null : h('ol', { class: 'home-steps', 'aria-label': 'How it works' }, h('li', null, 'Search for a title.'), h('li', null, 'Pick your country.'), h('li', null, 'Watch it with your VPN.')),
        box,
        status,
        q ? null : h('p', { class: 'home-help' }, 'New here? ', h('a', { href: '/about' }, 'See how it works'), '.'),
      ],
      side,
      side.length ? undefined : 'panes-single',
    ),
  );
  return () => ctrl.abort();
}
