/** The cinema sign at the top of a page. It is drawn once the page has settled; without WebGL a still picture stands in. */
import { countryName } from '../countries';
import { h } from '../dom';
import type { Marquee } from '../marquee';

export type Lines = [string, string];
export interface Sign {
  el: HTMLElement;
  say(...lines: Lines): void;
  light(services: number): void;
}

const THE = new Set(['US', 'GB', 'NL', 'AE', 'PH', 'BS', 'DO', 'CF', 'CD', 'CG', 'MV', 'SC', 'GM', 'KM', 'TC', 'VG', 'VI', 'FK', 'KY']);
/** "in Canada", "in the United States". */
export const inCountry = (cc: string) => `in ${THE.has(cc) ? 'the ' : ''}${countryName(cc)}`;

const isDark = () => {
  const t = document.documentElement.getAttribute('data-theme');
  return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
};
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The sign as a picture: a wide one, and a narrower one for a phone. */
const picture = () => {
  const look = isDark() ? 'dark' : 'light';
  return h('picture', null, h('source', { media: '(min-width: 40rem)', srcset: `/img/sign-wide-${look}.webp` }), h('img', { src: `/img/sign-${look}.webp`, alt: '', width: 780, height: 368 }));
};

export function sign(first: Lines = ['', ''], services = 0, small = false): Sign {
  const el = h('div', { class: ['sign', small && 'sign-small'], 'aria-hidden': 'true', 'data-testid': 'sign' });
  const want = { lines: first, services };
  let live: Marquee | null = null;
  const start = async () => {
    const [{ marquee }] = await Promise.all([import('../marquee'), document.fonts.load('800 40px "Big Shoulders"').catch(() => [])]);
    if (!el.isConnected) return;
    live?.destroy();
    const canvas = h('canvas', null);
    el.replaceChildren(canvas);
    live = marquee(canvas, { night: isDark(), still: calm(), lines: want.lines, services: want.services });
    if (!live) el.replaceChildren(picture());
    el.classList.add('is-lit');
  };
  const soon = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 60));
  soon(() => void start().catch(() => {}), { timeout: 500 });
  // Day or night is fixed when the sign is made, so a change of theme makes it again.
  const again = () => void start().catch(() => {});
  const theme = new MutationObserver(again), device = matchMedia('(prefers-color-scheme: dark)');
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  device.addEventListener('change', again);
  // The view is thrown away when the reader moves on; give the graphics memory back with it.
  const gone = new MutationObserver(() => {
    if (el.isConnected) return;
    live?.destroy();
    live = null;
    gone.disconnect();
    theme.disconnect();
    device.removeEventListener('change', again);
  });
  gone.observe(document.getElementById('main') ?? document.body, { childList: true, subtree: true });
  return {
    el,
    say(...lines) { want.lines = lines; live?.say(lines); },
    light(n) { want.services = n; live?.light(n); },
  };
}
