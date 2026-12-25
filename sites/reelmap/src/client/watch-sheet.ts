import { getMode, visitorCountry } from './api';
import { countryName, flag, place } from './countries';
import { clear, h } from './dom';
import { icon } from './icons';
import { providerLogo } from './poster';
import { openSheet } from './sheet';
import { prefs } from './store';
import { manualSteps, serviceLink, shortcutRecipe, shortcutUrl, SHORTCUT_NAME, SYSTEM_VPN_STEPS, VPNS, vpnById, type VpnId } from '../shared/watch';
import { OFFER_LABELS, OFFER_TYPES, type TitleDetail } from '../shared/types';

export interface WatchTarget {
  detail: TitleDetail;
  providerId: number;
  cc: string;
}

const APPLE_URL_DOC = 'https://support.apple.com/guide/shortcuts/run-a-shortcut-from-a-url-apd624386f42/ios';
const isApple = () => /iPhone|iPad|Macintosh|Mac OS X/.test(navigator.userAgent);

/** The steps for one service and country, as a list you tick off, ending in the link that opens the service. */
export function openWatchSheet(t: WatchTarget): void {
  const { detail: d } = t;
  const provider = d.providers[t.providerId];
  if (!provider) return;
  const regions = d.regions
    .filter((r) => OFFER_TYPES.some((ty) => r.offers[ty]?.includes(provider.id)))
    .sort((a, b) => countryName(a.cc).localeCompare(countryName(b.cc)));
  const state = { cc: regions.some((r) => r.cc === t.cc) ? t.cc : regions[0]?.cc ?? t.cc, vpn: prefs.vpn() };

  openSheet(
    `Watch on ${provider.name}`,
    (body) => {
      const countrySel = h('select', { id: 'watch-country', class: 'select', 'data-testid': 'watch-country' }, regions.map((r) => h('option', { value: r.cc }, `${flag(r.cc)} ${countryName(r.cc)}`)));
      const vpnSel = h('select', { id: 'watch-vpn', class: 'select', 'data-testid': 'watch-vpn' }, VPNS.map((v) => h('option', { value: v.id }, v.name)));
      countrySel.value = state.cc;
      vpnSel.value = state.vpn;
      const how = h('div', { class: 'watch-how' });

      countrySel.addEventListener('change', () => {
        state.cc = countrySel.value;
        prefs.setRegion(state.cc);
        render();
      });
      vpnSel.addEventListener('change', () => {
        state.vpn = vpnSel.value as VpnId;
        prefs.setVpn(state.vpn);
        render();
      });

      body.classList.add('watch-body');
      body.append(
        h('div', { class: 'watch-intro' }, providerLogo(provider.name, provider.logo, getMode() === 'live'), h('p', null, h('strong', null, d.title), d.year ? ` (${d.year})` : '')),
        h(
          'div',
          { class: 'field-row' },
          h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Country'), countrySel),
          h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'My VPN'), vpnSel),
        ),
        how,
      );

      const render = () => {
        const cc = state.cc;
        const name = countryName(cc);
        const vpn = vpnById(state.vpn);
        const needsVpn = cc !== visitorCountry();
        const region = d.regions.find((r) => r.cc === cc);
        const types = OFFER_TYPES.filter((ty) => region?.offers[ty]?.includes(provider.id)).map((ty) => OFFER_LABELS[ty].toLowerCase());
        const link = serviceLink(provider.id, provider.name, d.title, region?.link ?? null);
        const target = link.url || region?.link || `https://www.themoviedb.org/${d.type}/${d.id}`;
        const steps = manualSteps(vpn.id, place(cc), provider.name, needsVpn);

        // One step is just the instruction: a lone tick box would read as a setting to change before the button.
        const checklist = steps.length === 1 ? h('p', { class: 'watch-one', 'data-testid': 'manual-steps' }, steps[0]) : h(
          'ol',
          { class: 'ticks', 'data-testid': 'manual-steps' },
          steps.map((s, i) => h('li', null, h('label', { class: 'tick' }, h('input', { type: 'checkbox', class: 'tick-input', 'aria-label': `Step ${i + 1} done` }), h('span', { class: 'tick-box', 'aria-hidden': 'true' }, icon('check')), h('span', { class: 'tick-text' }, s)))),
        );

        const openIt = h(
          'div',
          { class: 'watch-open' },
          link.url ? h('a', { class: 'nk-btn nk-btn--primary', href: link.url, rel: 'noopener', target: '_blank', 'data-testid': 'open-service' }, `Open ${provider.name}`, icon('external')) : null,
          h('p', { class: 'small' }, link.label, types.length ? `. In ${name}: ${types.join(', ')}.` : '.'),
        );

        const shortcut = needsVpn
          ? h(
              'details',
              { class: 'recipe', 'data-testid': 'shortcut', open: isApple() },
              h('summary', null, 'Do it in one tap on iPhone, iPad or Mac'),
              h(
                'p',
                { class: 'small' },
                vpn.shortcuts.takesLocation
                  ? `A shortcut can switch ${vpn.name} to ${name} and open ${provider.name} for you. You build it once.`
                  : `A shortcut can open ${provider.name} for you, and switch the VPN for countries you set up in it. You build it once.`,
              ),
              h('a', { class: 'nk-btn nk-btn--secondary', href: shortcutUrl(cc, target), 'data-testid': 'run-shortcut' }, `Run ${SHORTCUT_NAME}`),
              h(
                'details',
                { class: 'recipe recipe-inner' },
                h('summary', null, 'Set up the shortcut'),
                h('ol', { class: 'numbered' }, shortcutRecipe(vpn.id).map((s) => h('li', null, h('strong', null, s.action), h('span', null, s.detail)))),
                vpn.shortcuts.takesLocation ? null : h('p', { class: 'small' }, 'To let Set VPN switch countries:'),
                vpn.shortcuts.takesLocation ? null : h('ol', { class: 'numbered' }, SYSTEM_VPN_STEPS.map((s) => h('li', null, h('span', null, s)))),
                h('p', { class: 'small' }, 'It takes about five minutes. ', h('a', { href: APPLE_URL_DOC, rel: 'noopener', target: '_blank' }, 'How Apple runs shortcuts from a link'), '.'),
              ),
            )
          : null;

        clear(
          how,
          needsVpn ? null : h('p', { class: 'notice' }, icon('info'), h('span', null, `You are in ${name}, so there is no VPN step.`)),
          checklist,
          openIt,
          shortcut,
          region?.link ? h('p', { class: 'small' }, h('a', { href: region.link, rel: 'noopener', target: '_blank', 'data-testid': 'more-options' }, `Everything in ${name} on TMDB`)) : null,
        );
      };
      render();
    },
    { size: 'wide', testid: 'watch-sheet' },
  );
}
