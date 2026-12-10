/**
 * The help page behind the top bar's help icon: how Reelmap works, tips, and
 * what it is. A page of its own, so the home page stays a search. It uses the shared text page.
 */
import { h, type Child } from '../dom';

function section(id: string, title: string, ...body: Child[]): HTMLElement {
  return h('section', { class: 'nk-textpage__section', 'aria-labelledby': `${id}-h` }, h('h2', { id: `${id}-h` }, title), body);
}

const howItWorks = () =>
  section(
    'how',
    'How it works',
    h(
      'ol',
      { class: 'steps' },
      h('li', null, h('h3', null, 'Search a title'), h('p', null, 'Type a movie or show and pick it from the list.')),
      h('li', null, h('h3', null, 'See every country'), h('p', null, 'Each service lists the countries that carry the title, grouped by stream, free, with ads, rent and buy.')),
      h('li', null, h('h3', null, 'Pick a country and watch'), h('p', null, 'Pick the country to watch from, then tap ', h('strong', null, 'Watch it'), ' next to a service. You get the steps to switch your VPN to that country first.')),
    ),
  );

const tips = () =>
  section(
    'tips',
    'Tips',
    h(
      'ul',
      { class: 'tips' },
      h('li', null, 'Catalogs change monthly and listings can be wrong. Check the service before movie night.'),
      h('li', null, 'After switching your VPN, fully close and reopen the streaming app so it re-detects your region.'),
      h('li', null, "Some services block VPNs or limit them in their terms. Reelmap can't change that."),
      h('li', null, 'Save your services with ', h('strong', null, 'My services'), ' and your VPN with ', h('strong', null, 'My VPN'), '. They stay in this browser. Nothing is sent to a server.'),
    ),
  );

const about = () =>
  section(
    'about',
    'About',
    h('p', null, 'Reelmap is a small, independent tool for travellers and VPN users. It has no ads, no accounts and no affiliate links.'),
    h('p', null, "It can't switch your VPN for you, because a web page has no access to that. ", h('strong', null, 'Watch it'), ' shows you how to do it yourself.'),
    h('p', null, 'Streaming data comes from JustWatch through TMDB. The credits page lists everything else Reelmap uses.'),
  );

// The TMDB logo and notice its terms ask for, in the About section (they used to sit in every page's footer).
const attribution = () =>
  section(
    'data',
    'Data',
    h(
      'div',
      { class: 'tmdb-line' },
      h('a', { class: 'tmdb', href: 'https://www.themoviedb.org', rel: 'noopener', target: '_blank' }, h('img', { class: 'tmdb-logo', src: '/img/tmdb-logo.svg', width: 108, height: 14, alt: 'TMDB' })),
      h('p', null, 'This product uses the TMDB API but is not endorsed or certified by TMDB.'),
    ),
  );

export function renderAbout(main: HTMLElement): void {
  main.className = 'nk-textpage';
  main.append(
    h('h1', { tabindex: -1 }, 'How Reelmap works'),
    h('p', { class: 'nk-textpage__lede' }, 'Find which countries and services carry a movie or show, then get the steps to watch it from there.'),
    howItWorks(),
    tips(),
    about(),
    attribution(),
    h('p', null, h('a', { class: 'nk-btn nk-btn--primary', href: '/' }, 'Search a title')),
  );
}
