import { h } from './dom';
import { servicePicker } from './pickers';
import { openSheet, type Sheet } from './sheet';
import { prefs } from './store';
import type { Provider } from '../shared/types';

/** The service picker in a sheet, saved as you tick. */
export function openServicesSheet(extra: Provider[] = []): Sheet {
  return openSheet(
    'My services',
    (body, sheet) => {
      const picker = servicePicker(prefs.myServices(), (ids) => prefs.setMyServices(ids), extra);
      body.append(
        h('p', { class: 'small' }, 'Tick the services you pay for. Reelmap looks for titles on these first.'),
        picker.el,
        h('div', { class: 'sheet-actions' }, h('button', { class: 'nk-btn nk-btn--primary', type: 'button', onclick: () => sheet.close() }, 'Done')),
      );
    },
    { testid: 'services-sheet', size: 'medium' },
  );
}
