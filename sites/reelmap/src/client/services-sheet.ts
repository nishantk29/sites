import { api, getMode } from './api';
import { clear, h } from './dom';
import { icon } from './icons';
import { providerLogo } from './poster';
import { openSheet, type Sheet } from './sheet';
import { prefs } from './store';
import { mergeProviders } from '../shared/normalize';
import { isMineProvider, providerIds, type Provider } from '../shared/types';

export function openServicesSheet(extra: Provider[] = []): Sheet {
  return openSheet(
    'My services',
    (body, sheet) => {
      const input = h('input', { class: 'nk-search__input', type: 'search', placeholder: 'Find a service', 'aria-label': 'Find a service', autocomplete: 'off', 'data-testid': 'services-search' });
      const count = h('p', { class: 'small tnum', role: 'status' });
      const list = h('ul', { class: 'pick-list', 'aria-label': 'Services' }, h('li', { class: 'empty' }, 'Loading services…'));
      body.append(
        h('p', { class: 'small' }, 'Pick the services you pay for. They show first, marked Yours. Saved in this browser only.'),
        h('label', { class: 'nk-search__field' }, icon('search', 'icon nk-search__icon'), input),
        count,
        list,
        h('div', { class: 'sheet-actions' }, h('button', { class: 'nk-btn nk-btn--primary', type: 'button', onclick: () => sheet.close() }, 'Done')),
      );

      let all: Provider[] = [];
      const initial = prefs.myServices();
      const updateCount = () => {
        const saved = prefs.myServices();
        const n = all.filter((p) => isMineProvider(p, saved)).length;
        count.textContent = n ? `${n} selected` : 'None selected';
      };
      const render = () => {
        const q = input.value.trim().toLowerCase();
        const mine = prefs.myServices();
        const shown = all.filter((p) => !q || p.name.toLowerCase().includes(q));
        if (!shown.length) return clear(list, h('li', { class: 'empty' }, `No service called "${input.value.trim()}".`));
        clear(
          list,
          shown.slice(0, 120).map((p) => {
            const box = h('input', { type: 'checkbox', class: 'check', value: String(p.id), checked: isMineProvider(p, mine) });
            box.addEventListener('change', () => {
              const ids = providerIds(p);
              const saved = prefs.myServices();
              for (const id of ids) {
                if (box.checked) saved.add(id);
                else saved.delete(id);
              }
              prefs.setMyServices(saved);
              updateCount();
            });
            return h('li', null, h('label', { class: 'pick' }, box, providerLogo(p.name, p.logo, getMode() === 'live'), h('span', null, p.name)));
          }),
        );
      };
      input.addEventListener('input', render);
      api
        .providers()
        .then((ps) => {
          all = mergeProviders([...extra, ...ps]).sort((a, b) => Number(isMineProvider(b, initial)) - Number(isMineProvider(a, initial)));
          render();
          updateCount();
          input.focus();
        })
        .catch(() => clear(list, h('li', { class: 'empty' }, "Services didn't load. Close this and try again.")));
    },
    { testid: 'services-sheet', size: 'medium' },
  );
}
