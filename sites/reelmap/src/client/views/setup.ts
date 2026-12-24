/** First visit: two questions on one screen, then search. Answers are kept in this browser. */
import { h } from '../dom';
import { servicePicker, vpnPicker } from '../pickers';
import { prefs } from '../store';
import type { VpnId } from '../../shared/watch';
import { hero } from './hero';
import { sign } from './sign';

export function renderSetup(main: HTMLElement, done: () => void): void {
  // Each service puts its name on the sign and lights more bulbs.
  const front = sign(['Now showing', 'on your services']);
  const picker = servicePicker(prefs.myServices(), (_, names) => {
    front.say('Now showing', names.length ? `on ${names[names.length - 1]}` : 'on your services');
    front.light(names.length);
  });
  let vpn: VpnId | null = null;
  const finish = (save: boolean) => {
    if (save) {
      prefs.setMyServices(picker.ids());
      if (vpn) prefs.setVpn(vpn);
    }
    prefs.setSetupDone();
    done();
  };
  main.append(
    h(
      'div',
      { class: 'setup', 'data-testid': 'setup' },
      h(
        'section',
        { class: 'band setup-q', 'aria-labelledby': 'setup-services-h' },
        hero(
          front,
          h('h1', { id: 'setup-services-h', class: 'page-h', tabindex: -1 }, 'Which services do you pay for?'),
          h('p', { class: 'setup-intro' }, 'Reelmap finds a country where a service you already pay for has the show, then tells you how to switch your VPN there.'),
        ),
        h('div', { class: 'wrap setup-services-q' }, picker.el),
      ),
      h(
        'div',
        { class: 'wrap setup-rest' },
        h(
          'section',
          { class: 'setup-q setup-vpn-q', 'aria-labelledby': 'setup-vpn-h' },
          h('h2', { id: 'setup-vpn-h', class: 'section-h' }, 'Which VPN do you use?'),
          vpnPicker(null, (id) => (vpn = id)),
        ),
        h('p', { class: 'small' }, 'Your answers stay in this browser. Change them any time in ', h('a', { href: '/settings' }, 'Settings'), '.'),
      ),
      h(
        'div',
        { class: 'setup-bar' },
        h(
          'div',
          { class: 'wrap setup-actions' },
          h('button', { class: 'nk-btn nk-btn--primary', type: 'button', 'data-testid': 'setup-done', onclick: () => finish(true) }, 'Start searching'),
          h('button', { class: 'nk-btn nk-btn--secondary', type: 'button', 'data-testid': 'setup-skip', onclick: () => finish(false) }, 'Skip for now'),
        ),
      ),
    ),
  );
}
