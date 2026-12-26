/** Settings: light or dark, your services and your VPN. Everything is kept in this browser. */
import { api, getMode } from '../api';
import { clear, h, type Child } from '../dom';
import { icon } from '../icons';
import { vpnPicker } from '../pickers';
import { providerLogo } from '../poster';
import { openServicesSheet } from '../services-sheet';
import { hero } from './hero';
import { onChange, prefs } from '../store';
import { setTheme, themeChoice, type ThemeChoice } from '../theme';
import { mergeProviders } from '../../shared/normalize';
import { isMineProvider } from '../../shared/types';

const SIZES: [string, string][] = [
  ['standard', 'Standard'],
  ['large', 'Large'],
  ['largest', 'Largest'],
];

// The shared head script (packages/foundation/theme.mjs) saves and applies a click on data-text-choice.
function textSize(): HTMLElement {
  const current = document.documentElement.getAttribute('data-text') ?? 'standard';
  return h(
    'fieldset',
    { class: 'tiles-set', 'data-testid': 'text-options' },
    h('legend', null, 'Text size'),
    h(
      'div',
      { class: 'tiles tiles-radio tiles-3' },
      SIZES.map(([id, name]) => h('label', { class: 'tile' }, h('input', { type: 'radio', name: 'text', class: 'tile-input', 'data-text-choice': id, checked: id === current }), h('span', { class: 'tile-name' }, name), icon('check', 'icon tile-check'))),
    ),
  );
}

const THEMES: [ThemeChoice, string, string][] = [
  ['auto', 'Automatic', 'Follows your device'],
  ['light', 'Light', ''],
  ['dark', 'Dark', ''],
];

function section(id: string, title: string, ...body: Child[]): HTMLElement {
  return h('section', { class: 'settings-section', 'aria-labelledby': `${id}-h` }, h('h2', { id: `${id}-h`, class: 'section-h' }, title), body);
}

function appearance(): HTMLElement {
  const current = themeChoice();
  return section(
    'theme',
    'Appearance',
    h(
      'fieldset',
      { class: 'tiles-set', 'data-testid': 'theme-options' },
      h('legend', { class: 'sr-only' }, 'Light or dark'),
      h(
        'div',
        { class: 'tiles tiles-radio tiles-3' },
        THEMES.map(([id, name, note]) => {
          const r = h('input', { type: 'radio', name: 'appearance', value: id, class: 'tile-input', checked: id === current });
          r.addEventListener('change', () => setTheme(id));
          return h('label', { class: 'tile' }, r, h('span', { class: 'tile-name' }, name, note ? h('span', { class: 'tile-note' }, note) : null), icon('check', 'icon tile-check'));
        }),
      ),
    ),
    textSize(),
    h('p', { class: 'small' }, 'Your choices apply to every Hate the Spurs site.'),
  );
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
    h('div', { class: 'page-band' }, hero(null, h('h1', { class: 'page-h', tabindex: -1 }, 'Settings'), h('p', { class: 'lede' }, 'Your services, your VPN and how Reelmap looks.'))),
    h(
      'div',
      { class: 'wrap settings' },
      appearance(),
      mine.el,
      section('vpn', 'My VPN', vpnPicker(prefs.vpn(), (id) => prefs.setVpn(id)), h('p', { class: 'small' }, 'The watch steps name this VPN.')),
      h('p', { class: 'small' }, 'Your services and VPN are saved in this browser only.'),
    ),
  );
  return onChange((name) => {
    if (name === 'services') mine.refresh();
  });
}
