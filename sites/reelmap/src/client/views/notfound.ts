import { SITES } from '../../../../../packages/foundation/components.mjs';
import { h } from '../dom';

/**
 * The shared 404 (packages/foundation notFoundMain, same markup and classes, built with h() because the lint forbids
 * innerHTML): Page not found, one line, a primary button home, then every site.
 */
export function renderNotFound(main: HTMLElement): void {
  main.className = 'nk-textpage nk-notfound';
  main.append(
    h('h1', { tabindex: -1 }, 'Page not found'),
    h('p', { class: 'nk-textpage__lede' }, 'There’s nothing at this address. It may have moved.'),
    h('div', { class: 'nk-notfound__actions' }, h('a', { class: 'nk-btn nk-btn--primary', href: '/' }, 'Back to Reelmap')),
    h(
      'section',
      { class: 'nk-textpage__section' },
      h('h2', null, 'All sites'),
      h('ul', { class: 'nk-notfound__list' }, SITES.map((s) => h('li', null, h('a', { href: s.url }, s.name)))),
    ),
  );
}
