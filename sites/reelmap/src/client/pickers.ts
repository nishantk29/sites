/** The two choices Reelmap asks for, used by the first-run screen and the Settings page: your services and your VPN. */
import { api, getMode } from './api';
import { clear, h } from './dom';
import { icon } from './icons';
import { providerLogo } from './poster';
import { mergeProviders } from '../shared/normalize';
import { byPopularity } from '../shared/popular';
import { isMineProvider, providerIds, type Provider } from '../shared/types';
import { VPNS, type VpnId } from '../shared/watch';

const POPULAR = 12;
const MATCHES = 24;

export interface ServicePicker {
  el: HTMLElement;
  /** Saved TMDB ids for the ticked services. */
  ids(): Set<number>;
}

/**
 * Tiles for the most used services, plus a search for the rest. The ticked ones always stay in view.
 * `extra` adds services the full list may lack (the ones on the title being viewed).
 */
export function servicePicker(initial: ReadonlySet<number>, onChange: (ids: Set<number>, names: string[]) => void = () => {}, extra: Provider[] = []): ServicePicker {
  const chosen = new Set(initial);
  const input = h('input', { class: 'nk-search__input', type: 'search', placeholder: 'Find another service', 'aria-label': 'Find another service', autocomplete: 'off', 'data-testid': 'services-search' });
  const count = h('p', { class: 'small tnum', role: 'status', 'data-testid': 'services-count' });
  const list = h('ul', { class: 'tiles', 'aria-label': 'Services', 'data-testid': 'services-list', 'aria-busy': 'true' },
    // Blank cases hold the room, so nothing under the list moves when the services arrive.
    Array.from({ length: POPULAR }, () => h('li', { class: 'tile tile-blank', 'aria-hidden': 'true' })));
  let all: Provider[] = [];
  let names: string[] = [];

  const updateCount = () => {
    const n = all.filter((p) => isMineProvider(p, chosen)).length;
    count.textContent = n ? `${n} picked` : 'None picked yet';
  };
  const render = () => {
    const q = input.value.trim().toLowerCase();
    const shown = q
      ? all.filter((p) => p.name.toLowerCase().includes(q)).slice(0, MATCHES)
      : all.filter((p, i) => i < POPULAR || isMineProvider(p, chosen));
    if (!shown.length) return clear(list, h('li', { class: 'empty' }, `No service called "${input.value.trim()}".`));
    clear(
      list,
      shown.map((p) => {
        const box = h('input', { type: 'checkbox', class: 'tile-input', value: String(p.id), checked: isMineProvider(p, chosen) });
        box.addEventListener('change', () => {
          for (const id of providerIds(p)) {
            if (box.checked) chosen.add(id);
            else chosen.delete(id);
          }
          updateCount();
          // The names in the order they were ticked, so the last one is the newest.
          names = [...names.filter((n) => n !== p.name), ...(box.checked ? [p.name] : [])];
          onChange(new Set(chosen), names);
        });
        return h('li', null, h('label', { class: 'tile' }, box, providerLogo(p.name, p.logo, getMode() === 'live'), h('span', { class: 'tile-name' }, p.name), icon('check', 'icon tile-check')));
      }),
    );
  };
  input.addEventListener('input', render);
  api
    .providers()
    .then((ps) => {
      list.removeAttribute('aria-busy');
      all = mergeProviders([...ps, ...extra]).sort(byPopularity);
      names = all.filter((p) => isMineProvider(p, chosen)).map((p) => p.name);
      render();
      updateCount();
    })
    .catch(() => {
      list.removeAttribute('aria-busy');
      clear(list, h('li', { class: 'empty' }, "Services didn't load. Check your connection and reload the page."));
    });

  const el = h('div', { class: 'picker' }, list, h('label', { class: 'nk-search__field' }, icon('search', 'icon nk-search__icon'), input), count);
  return { el, ids: () => new Set(chosen) };
}

/** One radio per VPN. Nothing is ticked until `current` names one. */
export function vpnPicker(current: VpnId | null, onChange: (id: VpnId) => void): HTMLElement {
  return h(
    'fieldset',
    { class: 'tiles-set', 'data-testid': 'vpn-options' },
    h('legend', { class: 'sr-only' }, 'Your VPN'),
    h(
      'div',
      { class: 'tiles tiles-radio' },
      VPNS.map((v) => {
        const r = h('input', { type: 'radio', name: 'vpn', value: v.id, class: 'tile-input', checked: v.id === current });
        r.addEventListener('change', () => onChange(v.id));
        return h('label', { class: 'tile' }, r, h('span', { class: 'tile-name' }, v.id === 'other' ? 'Another VPN, or none yet' : v.name), icon('check', 'icon tile-check'));
      }),
    ),
  );
}
