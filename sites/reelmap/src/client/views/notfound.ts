import { h } from '../dom';
import { navigate } from '../router';
import { searchBox } from '../search';
import { prefs } from '../store';
import { panes, recentSection, titleHref } from './panes';

export function renderNotFound(main: HTMLElement): void {
  const box = searchBox({
    onPick: (it) => {
      prefs.addRecent(it);
      navigate(titleHref(it));
    },
    onSubmit: (q) => navigate(`/search?q=${encodeURIComponent(q)}`),
  });
  main.append(
    panes(
      [
        h('h1', { class: 'page-h', tabindex: -1 }, 'Page not found'),
        h('p', { class: 'lede' }, 'The link may be old or mistyped. Search for a title instead.'),
        h('p', null, h('a', { class: 'nk-btn nk-btn--primary', href: '/' }, 'Back to search')),
      ],
      [h('section', { class: 'block', 'aria-label': 'Search' }, box), recentSection()],
    ),
  );
}
