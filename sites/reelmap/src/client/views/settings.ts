/** My services and VPN. Both are kept in this browser; light or dark and text size are in the menu's Settings. */
import { api, getMode } from '../api';
import { clear, h, type Child } from '../dom';
import { vpnPicker } from '../pickers';
import { providerLogo } from '../poster';
import { openServicesSheet } from '../services-sheet';
import { hero } from './hero';
import { onChange, prefs } from '../store';
import { mergeProviders } from '../../shared/normalize';
import { isMineProvider } from '../../shared/types';

function section(id: string, title: string, ...body: Child[]): HTMLElement {
  return h('section', { class: 'settings-section', 'aria-labelledby': `${id}-h` }, h('h2', { id: `${id}-h`, class: 'section-h' }, title), body);
}

function services(): { el: HTMLElement; refresh(): void } {
  const list = h('ul', { class: 'chosen', 'data-testid': 'my-services' });
  const refresh = () => {
    const mine = prefs.myServices();
    if (!mine.size) return clear(list, h('li', { class: 'empty' }, 'No services picked yet.'));
    void api
      .providers()
      .then((ps) => {
        const chosen = mergeProviders(ps).filter((p) => isMineProvider(p, mine));
        clear(list, chosen.length ? chosen.map((p) => h('li', { class: 'chosen-item' }, providerLogo(p.name, p.logo, getMode() === 'live'), p.name)) : h('li', { class: 'empty' }, `${mine.size} picked.`));
      })
      .catch(() => clear(list, h('li', { class: 'empty' }, `${mine.size} picked. The names didn't load.`)));
  };
  refresh();
  const el = section(
    'services',
    'My services',
    list,
    h('p', null, h('button', { class: 'nk-btn nk-btn--secondary', type: 'button', 'data-testid': 'open-services', 'aria-haspopup': 'dialog', onclick: () => openServicesSheet() }, 'Change services')),
  );
  return { el, refresh };
}

export function renderSettings(main: HTMLElement): () => void {
  const mine = services();
  main.append(
    h('div', { class: 'page-band' }, hero(null, h('h1', { class: 'page-h', tabindex: -1 }, 'My services and VPN'), h('p', { class: 'lede' }, 'What you watch on, so the answers fit you.'))),
    h(
      'div',
      { class: 'wrap settings' },
      mine.el,
      section('vpn', 'My VPN', vpnPicker(prefs.vpn(), (id) => prefs.setVpn(id)), h('p', { class: 'small' }, 'The watch steps name this VPN.')),
      h('p', { class: 'small' }, 'Your services and VPN are saved in this browser only.'),
    ),
  );
  return onChange((name) => {
    if (name === 'services') mine.refresh();
  });
}
