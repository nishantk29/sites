/** Poster grids shared by the home, search and title views. */
import { h } from '../dom';
import { poster } from '../poster';
import { prefs } from '../store';
import type { SearchItem } from '../../shared/types';

export const titleHref = (it: { type: string; id: number }) => `/title/${it.type}/${it.id}`;

export function titleGrid(items: SearchItem[], testid: string): HTMLElement {
  return h(
    'ul',
    { class: 'cards', 'data-testid': testid },
    items.map((it) =>
      h(
        'li',
        null,
        h(
          'a',
          { class: 'card-title', href: titleHref(it) },
          poster({ title: it.title, year: it.year, type: it.type, path: it.poster, sizes: '(min-width: 60rem) 150px, (min-width: 600px) 22vw, 30vw', decorative: true }),
          h('span', { class: 'card-name' }, it.title),
          h('span', { class: 'card-meta' }, [it.type === 'tv' ? 'Series' : 'Movie', it.year].filter(Boolean).join(' · ')),
        ),
      ),
    ),
  );
}

export function skeletonGrid(n: number): HTMLElement {
  return h(
    'ul',
    { class: 'cards', 'aria-hidden': 'true' },
    Array.from({ length: n }, () => h('li', null, h('span', { class: 'sk sk-card' }), h('span', { class: 'sk sk-line' }))),
  );
}

/** Titles opened in this browser, or null when there are none. */
export function recentSection(): HTMLElement | null {
  const recent = prefs.recent();
  if (!recent.length) return null;
  return h('section', { class: 'block', 'aria-labelledby': 'recent-h' }, h('h2', { id: 'recent-h', class: 'section-h' }, 'Recently viewed'), titleGrid(recent, 'recent-grid'));
}
