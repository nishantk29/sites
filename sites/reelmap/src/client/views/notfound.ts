import { SITES } from '../../../../../packages/foundation/components.mjs';
import { h } from '../dom';
import { hero } from './hero';
import { sign } from './sign';

/**
 * The shared 404's words and list (packages/foundation notFoundMain), built with h() because the lint forbids innerHTML,
 * on Reelmap's colour band: Page not found, one line, a primary button home, then every site.
 */
export function renderNotFound(main: HTMLElement): void {
  main.append(
    h(
      'div',
      { class: 'page-band' },
      hero(
        sign(['Not showing', 'here'], 1, true),
        h('h1', { class: 'page-h', tabindex: -1 }, 'Page not found'),
        h('p', { class: 'lede' }, 'There’s nothing at this address. It may have moved.'),
        h('div', null, h('a', { class: 'nk-btn nk-btn--primary', href: '/' }, 'Back to Reelmap')),
      ),
    ),
    h(
      'div',
      { class: 'nk-textpage nk-notfound' },
      h(
        'section',
        { class: 'nk-textpage__section' },
        h('h2', { class: 'section-h' }, 'All sites'),
        h('ul', { class: 'nk-notfound__list' }, SITES.map((s) => h('li', null, h('a', { href: s.url }, s.name)))),
      ),
    ),
  );
}
