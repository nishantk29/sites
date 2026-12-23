/** The help page behind the top bar's help icon. It uses the shared text page. */
import { h, type Child } from '../dom';
import { hero } from './hero';

function section(id: string, title: string, ...body: Child[]): HTMLElement {
  return h('section', { class: 'nk-textpage__section', 'aria-labelledby': `${id}-h` }, h('h2', { id: `${id}-h`, class: 'section-h' }, title), body);
}

const howItWorks = () =>
  section(
    'how',
    'How it works',
    h(
      'ol',
      { class: 'steps' },
      h('li', null, h('h3', null, 'Tell Reelmap what you have'), h('p', null, 'Tick the streaming services you pay for and pick your VPN. You do this once.')),
      h('li', null, h('h3', null, 'Search for a show or movie'), h('p', null, 'Reelmap checks every country and finds one where a service of yours has it.')),
      h('li', null, h('h3', null, 'Switch your VPN and watch'), h('p', null, 'Tap ', h('strong', null, 'Watch'), ' for the steps: connect your VPN to that country, then close and reopen the streaming app.')),
    ),
  );

const tips = () =>
  section(
    'tips',
    'Good to know',
    h(
      'ul',
      { class: 'tips' },
      h('li', null, 'Catalogs change every month and a listing can be out of date. Check the service before movie night.'),
      h('li', null, 'After you switch your VPN, fully close the streaming app and open it again. It only checks your country when it starts.'),
      h('li', null, 'Some services block VPNs or forbid them in their terms. Read the terms of the services you use.'),
      h('li', null, 'A web page has no way to switch your VPN, so you do that step yourself. On an iPhone, iPad or Mac you can set up a shortcut that does it in one tap.'),
      h('li', null, 'Your services and VPN are saved in this browser. Change them in ', h('a', { href: '/settings' }, 'Settings'), '.'),
    ),
  );

const about = () =>
  section(
    'about',
    'About',
    h('p', null, 'Reelmap is free and makes no money from the services it links to.'),
    h('p', null, 'Streaming data comes from JustWatch through TMDB. The credits page lists everything else Reelmap uses.'),
  );

// The TMDB logo and notice its terms ask for.
const attribution = () =>
  section(
    'data',
    'Data',
    h('a', { class: 'tmdb', href: 'https://www.themoviedb.org', rel: 'noopener', target: '_blank' }, h('img', { class: 'tmdb-logo', src: '/img/tmdb-logo.svg', width: 108, height: 14, alt: 'TMDB' })),
    h('p', { class: 'tmdb-line' }, 'This product uses the TMDB API but is not endorsed or certified by TMDB.'),
  );

export function renderAbout(main: HTMLElement): void {
  main.append(
    h(
      'div',
      { class: 'page-band' },
      hero(
        false,
        h('h1', { class: 'page-h', tabindex: -1 }, 'How Reelmap works'),
        h('p', { class: 'lede' }, 'Reelmap finds a country where a streaming service you already pay for has the show you want, then gives you the steps to watch it there with your VPN.'),
      ),
    ),
    h('div', { class: 'nk-textpage' }, howItWorks(), tips(), about(), attribution(), h('p', null, h('a', { class: 'nk-btn nk-btn--primary', href: '/' }, 'Search for a show'))),
  );
}
