import { api, ApiError, getMode, visitorCountry } from '../api';
import { countryName, flag } from '../countries';
import { announce, clear, h, type Child } from '../dom';
import { icon } from '../icons';
import { poster, providerLogo } from '../poster';
import { navigate } from '../router';
import { searchBox } from '../search';
import { onChange, prefs } from '../store';
import { openServicesSheet } from '../services-sheet';
import { openWatchSheet } from '../watch-sheet';
import { recentSection } from './grid';
import { hero } from './hero';
import { globeLight, type Light } from './light';
import { countryMatcher, groupAvailability, type ServiceGroup } from '../../shared/availability';
import { otherServices, pickWatch, type WatchPick } from '../../shared/pick';
import { OFFER_LABELS, OFFER_TYPES, type OfferType, type TitleDetail } from '../../shared/types';
import { manualSteps } from '../../shared/watch';

const CHIP_LIMIT = 16;

function metaLine(d: TitleDetail): string {
  const parts: string[] = [d.type === 'tv' ? 'Series' : 'Movie'];
  if (d.year) parts.push(d.year);
  if (d.type === 'movie' && d.runtime) {
    const hrs = Math.floor(d.runtime / 60);
    parts.push(hrs ? `${hrs} h ${d.runtime % 60} min` : `${d.runtime} min`);
  }
  if (d.type === 'tv' && d.seasons) parts.push(`${d.seasons} season${d.seasons === 1 ? '' : 's'}`);
  return parts.join(' · ');
}

/** One button: the system share sheet where there is one, otherwise it copies the link. */
function shareButton(title: string): HTMLElement {
  const label = h('span', null, 'Share');
  let reset = 0;
  const say = (msg: string) => {
    label.textContent = msg;
    announce(msg);
    window.clearTimeout(reset);
    reset = window.setTimeout(() => (label.textContent = 'Share'), 2000);
  };
  return h(
    'button',
    {
      class: 'quiet',
      type: 'button',
      'data-testid': 'share',
      onclick: async () => {
        if (typeof navigator.share === 'function') {
          navigator.share({ title, url: location.href }).catch(() => {});
          return;
        }
        try {
          await navigator.clipboard.writeText(location.href);
          say('Link copied');
        } catch {
          say("Couldn't copy the link");
        }
      },
    },
    icon('share'),
    label,
  );
}

/** The poster, heading and watch action share one band of colour. */
const band = (attrs: Record<string, string> | null, ...children: Child[]) => h('div', { class: 'title-band', ...attrs }, h('div', { class: 'wrap title-layout' }, children));

function skeleton(): HTMLElement {
  return band(
    { 'aria-hidden': 'true' },
    h('span', { class: 'sk sk-art title-art' }),
    h('div', { class: 'title-head' }, h('span', { class: 'sk sk-h1' }), h('span', { class: 'sk sk-line short' })),
    h('div', { class: 'title-watch' }, h('span', { class: 'sk sk-panel' })),
  );
}

/** A failed title load: what happened and the next step, with recent titles under it. */
function message(heading: string, text: string, action: Child): HTMLElement {
  return h(
    'div',
    { class: 'home' },
    h('div', { class: 'band', role: 'alert' }, hero(false, h('h1', { class: 'page-h', tabindex: -1 }, heading), h('p', { class: 'lede' }, text), h('p', null, action))),
    h('div', { class: 'wrap below' }, recentSection()),
  );
}

export function renderTitle(main: HTMLElement, type: 'movie' | 'tv', id: number): () => void {
  const ctrl = new AbortController();
  const top = h(
    'div',
    { class: 'title-top-band' },
    h(
      'div',
      { class: 'wrap title-top' },
      h('a', { class: 'back', href: '/', 'aria-label': 'Back to search' }, icon('back')),
      searchBox({
        compact: true,
        onPick: (it) => {
          prefs.addRecent(it);
          navigate(`/title/${it.type}/${it.id}`);
        },
        onSubmit: (q) => navigate(`/search?q=${encodeURIComponent(q)}`),
      }),
    ),
  );
  const body = h('div', { class: 'title-body', 'aria-busy': 'true' }, skeleton());
  main.append(top, body);
  let off: (() => void) | null = null;

  const load = () => {
    body.setAttribute('aria-busy', 'true');
    clear(body, skeleton());
    api
      .title(type, id, ctrl.signal)
      .then((d) => {
        body.removeAttribute('aria-busy');
        document.title = `${d.title}${d.year ? ` (${d.year})` : ''} · Reelmap`;
        prefs.addRecent({ id: d.id, type: d.type, title: d.title, year: d.year, poster: d.poster, overview: '' });
        off = mount(body, d);
      })
      .catch((err: Error) => {
        if (err.name === 'AbortError') return;
        body.removeAttribute('aria-busy');
        const missing = err instanceof ApiError && err.status === 404;
        clear(
          body,
          missing
            ? message('Title not found', 'It may have been removed from TMDB, or the link is wrong. Search for it again.', h('a', { class: 'nk-btn nk-btn--primary', href: '/' }, 'Back to search'))
            : message("This title didn't load", 'Check your connection, then try again.', h('button', { class: 'nk-btn nk-btn--primary', type: 'button', onclick: load }, 'Try again')),
        );
      });
  };
  load();
  return () => {
    ctrl.abort();
    off?.();
  };
}

function mount(root: HTMLElement, d: TitleDetail): () => void {
  const live = getMode() === 'live';
  const available = d.regions.map((r) => r.cc);
  const state = {
    types: new Set<OfferType>(),
    onlyMine: prefs.onlyMine(),
    query: '',
    mine: prefs.myServices(),
  };
  const ctx = () => ({ mine: state.mine, home: visitorCountry(), preferred: prefs.region() });
  const watch = (p: { provider: { id: number }; cc: string }) => openWatchSheet({ detail: d, providerId: p.provider.id, cc: p.cc });
  const via = (p: WatchPick) => (p.needsVpn ? `${p.provider.name} via ${countryName(p.cc)}` : p.provider.name);

  /* ---------- head ---------- */
  const art = h('div', { class: 'title-art' }, poster({ title: d.title, year: d.year, type: d.type, path: d.poster, sizes: '(min-width: 60rem) 16rem, 6rem', eager: true }));
  const head = h(
    'div',
    { class: 'title-head' },
    h('h1', { class: 'page-h title-h', tabindex: -1, 'data-testid': 'title-heading' }, d.title),
    h('p', { class: 'title-meta tnum' }, metaLine(d)),
  );
  const about = h(
    'div',
    { class: 'title-about' },
    d.tagline ? h('p', { class: 'tagline' }, d.tagline) : null,
    h('p', { class: 'overview' }, d.overview || 'No overview yet.'),
    d.genres.length ? h('p', { class: 'genres' }, d.genres.join(', ')) : null,
    shareButton(d.title),
  );

  /* ---------- the watch action ---------- */
  const watchCard = h('section', { class: 'title-watch watch-card', 'aria-labelledby': 'watch-h', 'data-testid': 'watch-card' });
  const altRow = (p: WatchPick, note: string) =>
    h(
      'li',
      { class: 'alt' },
      providerLogo(p.provider.name, p.provider.logo, live),
      h('span', { class: 'alt-text' }, h('span', { class: 'alt-name' }, via(p)), h('span', { class: 'alt-note' }, note)),
      h('button', { class: 'nk-btn nk-btn--secondary', type: 'button', 'aria-label': `Watch on ${via(p)}`, onclick: () => watch(p) }, 'Watch'),
    );
  const countries = (n: number) => `${n} ${n === 1 ? 'country' : 'countries'}`;

  /* The globe turns to the country with the answer, and the light comes through its shape. */
  const lightBox = h('div', { class: 'title-light' });
  let light: Light | null = null;
  const shine = (cc: string | null, lamps: number) => {
    if (!cc) {
      lightBox.remove();
      light = null;
      return;
    }
    if (!light) {
      light = globeLight(lamps, cc);
      lightBox.replaceChildren(light.el);
      watchCard.before(lightBox);
    } else {
      light.lamps(lamps);
      light.country(cc);
    }
  };

  const renderWatch = () => {
    const heading = (text: string) => h('h2', { id: 'watch-h', class: 'watch-h' }, text);
    if (!d.regions.length) {
      clear(watchCard, heading('Not streaming yet'), h('p', { class: 'watch-note', 'data-testid': 'watch-none' }, 'No country lists this title on a streaming, rental or store service yet. New releases often appear a few weeks after cinemas.'));
      return;
    }
    const picks = pickWatch(d, ctx());
    shine(picks[0]?.cc ?? null, picks.length);
    if (picks.length) {
      const best = picks[0]!;
      const name = countryName(best.cc);
      clear(
        watchCard,
        h(
          'p',
          { class: 'watch-where' },
          providerLogo(best.provider.name, best.provider.logo, live),
          h(
            'span',
            null,
            h('span', { id: 'watch-h', class: 'watch-h' }, best.needsVpn ? `${best.provider.name} has it in ${name}` : `${best.provider.name} has it where you are`),
            h('span', { class: 'watch-type' }, `${flag(best.cc)} ${name} · ${best.type === 'stream' ? 'In your subscription' : OFFER_LABELS[best.type]}`),
          ),
        ),
        h(
          'button',
          { class: 'nk-btn nk-btn--primary watch-cta', type: 'button', 'data-testid': 'watch-primary', 'aria-haspopup': 'dialog', onclick: () => watch(best) },
          icon('play'),
          h('span', null, `Watch on ${via(best)}`),
        ),
        h('ol', { class: 'watch-steps', 'data-testid': 'watch-steps' }, manualSteps(prefs.vpn(), name, best.provider.name, best.needsVpn).map((s) => h('li', null, s))),
        picks.length > 1
          ? h(
              'div',
              { class: 'alts' },
              h('h3', { class: 'alts-h' }, 'Also on your services'),
              h('ul', { class: 'alt-list', 'data-testid': 'watch-alts' }, picks.slice(1).map((p) => altRow(p, countries(p.countries.length)))),
            )
          : null,
      );
      return;
    }
    const others = otherServices(d, ctx());
    const list = others.length
      ? h('div', { class: 'alts' }, h('h3', { class: 'alts-h' }, 'Services that have it'), h('ul', { class: 'alt-list', 'data-testid': 'watch-alts' }, others.map((p) => altRow(p, countries(p.countries.length)))))
      : h('p', { class: 'watch-note' }, 'No subscription service lists it. The list below has the places to rent or buy it.');
    if (!state.mine.size) {
      clear(
        watchCard,
        heading('Which services do you pay for?'),
        h('p', { class: 'watch-note' }, 'Tick them once and Reelmap picks the service and country for you.'),
        h('button', { class: 'nk-btn nk-btn--primary watch-cta', type: 'button', 'data-testid': 'watch-setup', 'aria-haspopup': 'dialog', onclick: () => openServicesSheet(Object.values(d.providers)) }, 'Pick my services'),
        list,
      );
    } else {
      clear(
        watchCard,
        heading('None of your services has this'),
        h('p', { class: 'watch-note', 'data-testid': 'watch-none' }, 'It is not in any of your subscriptions, in any country.'),
        list,
        h('p', null, h('button', { class: 'quiet', type: 'button', 'aria-haspopup': 'dialog', onclick: () => openServicesSheet(Object.values(d.providers)) }, 'Change my services')),
      );
    }
  };

  /* ---------- every service and country ---------- */
  const typeGroup = h('div', { class: 'chips', role: 'group', 'aria-label': 'Offer types' });
  const mineBtn = h('button', { class: 'chip chip-toggle', type: 'button', 'data-testid': 'only-mine', 'aria-pressed': String(state.onlyMine) }, icon('check', 'icon chip-check'), 'Only my services');
  const countryInput = h('input', {
    id: 'country-filter',
    class: 'nk-search__input',
    type: 'search',
    placeholder: 'Filter by country',
    'aria-label': 'Filter by country name or code',
    autocomplete: 'off',
    maxlength: 40,
    'data-testid': 'country-filter',
  });
  const countryHint = h('div', { class: 'country-hint' });
  const summary = h('span', { class: 'summary tnum', 'data-testid': 'summary' });
  const cards = h('ul', { class: 'services', 'data-testid': 'services' });

  mineBtn.addEventListener('click', () => {
    if (!state.mine.size && !state.onlyMine) {
      openServicesSheet(Object.values(d.providers));
      return;
    }
    state.onlyMine = !state.onlyMine;
    prefs.setOnlyMine(state.onlyMine);
    renderList();
  });
  let qTimer = 0;
  countryInput.addEventListener('input', () => {
    window.clearTimeout(qTimer);
    qTimer = window.setTimeout(() => {
      state.query = countryInput.value.trim();
      renderList();
    }, 120);
  });

  const everything = h(
    'details',
    { class: 'title-all everything', 'data-testid': 'everything' },
    h('summary', { class: 'everything-sum' }, h('span', { class: 'everything-h' }, 'Every service and country'), summary, icon('chevron', 'icon everything-icon')),
    h('div', { class: 'toolbar' }, typeGroup, h('div', { class: 'toolbar-row' }, mineBtn, h('label', { class: 'nk-search__field country-field' }, icon('globe', 'icon nk-search__icon'), countryInput))),
    countryHint,
    cards,
  );

  // A type with nothing in it gets no chip (unless it is still switched on, so it can be switched off).
  const renderTypes = (counts: Record<OfferType, number>) => {
    clear(
      typeGroup,
      OFFER_TYPES.filter((t) => counts[t] || state.types.has(t)).map((t) =>
        h(
          'button',
          {
            class: ['chip', 'chip-toggle'],
            type: 'button',
            'aria-pressed': String(state.types.has(t)),
            'data-type': t,
            onclick: () => {
              if (state.types.has(t)) state.types.delete(t);
              else state.types.add(t);
              renderList();
              (typeGroup.querySelector(`[data-type="${t}"]`) as HTMLElement | null)?.focus();
            },
          },
          icon('check', 'icon chip-check'),
          OFFER_LABELS[t],
          h('span', { class: 'chip-count tnum' }, String(counts[t])),
        ),
      ),
    );
  };

  const expanded = new Set<string>();

  const card = (g: ServiceGroup) => {
    const pid = g.provider.id;
    return h(
      'li',
      { class: ['service', g.mine && 'is-mine'], 'data-provider': String(pid) },
      h(
        'div',
        { class: 'service-head' },
        providerLogo(g.provider.name, g.provider.logo, live),
        h('h3', { class: 'svc-name' }, g.provider.name, g.mine ? h('span', { class: 'mine-tag' }, 'Yours') : null),
        h('span', { class: 'svc-count tnum' }, countries(g.countries.length)),
      ),
      OFFER_TYPES.filter((t) => g.byType[t]?.length).map((t) => {
        const list = g.byType[t]!;
        const key = `${pid}:${t}`;
        const open = expanded.has(key) || list.length <= CHIP_LIMIT + 2;
        const shown = open ? list : list.slice(0, CHIP_LIMIT);
        return h(
          'div',
          { class: 'offer', 'data-offer': t },
          h('h4', { class: 'offer-h' }, OFFER_LABELS[t], h('span', { class: 'tnum offer-n' }, String(list.length))),
          h(
            'ul',
            { class: 'cc-chips' },
            shown.map((cc) =>
              h(
                'li',
                null,
                h(
                  'button',
                  { class: 'cc', type: 'button', title: countryName(cc), 'aria-label': `${countryName(cc)}: watch on ${g.provider.name}`, onclick: () => openWatchSheet({ detail: d, providerId: pid, cc }) },
                  h('span', { class: 'flag', 'aria-hidden': 'true' }, flag(cc)),
                  h('span', { class: 'cc-code' }, cc),
                ),
              ),
            ),
            open ? null : h('li', null, h('button', { class: 'cc cc-more', type: 'button', onclick: () => { expanded.add(key); renderList(); } }, `${list.length - CHIP_LIMIT} more`)),
          ),
        );
      }),
    );
  };

  const renderList = () => {
    const r = groupAvailability(d, { types: state.types, onlyMine: state.onlyMine, mine: state.mine, countryQuery: state.query, countryName });
    renderTypes(r.counts);
    mineBtn.setAttribute('aria-pressed', String(state.onlyMine));
    const n = r.groups.length;
    summary.textContent = n ? `${n} ${n === 1 ? 'service' : 'services'}, ${countries(r.countryCount)}` : 'No matches';
    clear(countryHint);
    if (state.query && !available.some(countryMatcher(state.query, countryName))) {
      countryHint.append(h('p', { class: 'empty' }, `No country matching "${state.query}" has this title.`));
    }
    if (!n) {
      clear(
        cards,
        h(
          'li',
          { class: 'empty-card' },
          h('p', null, state.onlyMine ? 'None of your services has this title with these filters.' : 'No services match these filters.'),
          h(
            'button',
            {
              class: 'nk-btn nk-btn--secondary',
              type: 'button',
              onclick: () => {
                state.types.clear();
                state.onlyMine = false;
                prefs.setOnlyMine(false);
                state.query = '';
                countryInput.value = '';
                renderList();
              },
            },
            'Clear filters',
          ),
        ),
      );
    } else clear(cards, r.groups.map(card));
  };

  clear(
    root,
    band(null, art, head, watchCard),
    h(
      'div',
      { class: 'wrap title-more' },
      about,
      d.regions.length ? everything : null,
      h(
        'p',
        { class: 'title-all small jw' },
        'Streaming data from ',
        h('a', { href: 'https://www.justwatch.com', rel: 'noopener', target: '_blank' }, 'JustWatch'),
        ' via TMDB. Catalogs change often.',
      ),
    ),
  );
  renderWatch();
  if (d.regions.length) {
    renderList();
    // With nothing of yours to lead with, the full list is the page.
    if (!pickWatch(d, ctx()).length) everything.open = true;
  }
  announce(`${d.title} loaded.`);

  return onChange((name) => {
    if (name === 'services') {
      state.mine = prefs.myServices();
      if (!state.mine.size) state.onlyMine = false;
      renderWatch();
      if (d.regions.length) renderList();
    } else if (name === 'vpn' || name === 'region') renderWatch();
  });
}
