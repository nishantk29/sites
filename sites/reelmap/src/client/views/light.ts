/** The globe's shadow on a page. It is drawn once the page has settled; without WebGL a still picture stands in. */
import { h } from '../dom';
import type { Shadow } from '../shadow';

export interface Light {
  el: HTMLElement;
  lamps(n: number): void;
  country(cc: string | null): void;
  ball(on: boolean): void;
}

const isDark = () => {
  const t = document.documentElement.getAttribute('data-theme');
  return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
};
/** The band's colour as #rrggbb, so the picture has no edge. */
const groundOf = (el: HTMLElement) => {
  for (let at: HTMLElement | null = el; at; at = at.parentElement) {
    const m = getComputedStyle(at).backgroundColor.match(/[\d.]+/g);
    if (m && (m.length < 4 || Number(m[3]) > 0)) return `#${m.slice(0, 3).map((x) => Math.round(Number(x)).toString(16).padStart(2, '0')).join('')}`;
  }
  return isDark() ? '#0d2529' : '#dbeaea';
};

export function globeLight(lamps = 1, country: string | null = null): Light {
  const el = h('div', { class: 'hero-art light', 'aria-hidden': 'true', 'data-testid': 'light' });
  const want = { lamps, country, ball: false };
  let live: Shadow | null = null;
  const start = async () => {
    const { shadow } = await import('../shadow');
    if (!el.isConnected) return;
    live?.destroy();
    live = shadow({ page: groundOf(el), dark: isDark(), lamps: want.lamps, country: want.country, size: isDark() ? 0.285 : 0.325 });
    if (live && want.ball) live.ball(true);
    el.replaceChildren(live ? live.el : h('img', { src: `/img/globe-${isDark() ? 'dark' : 'light'}.webp`, alt: '', width: 944, height: 800 }));
    requestAnimationFrame(() => el.classList.add('is-lit'));
  };
  const soon = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 120));
  soon(() => void start().catch(() => {}));
  // The colours are fixed when the picture is made, so a change of theme makes it again.
  const again = () => (el.isConnected ? void start() : theme.disconnect());
  const theme = new MutationObserver(again);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', again);
  // The view is thrown away when the reader moves on; give the graphics memory back with it.
  const gone = new MutationObserver(() => {
    if (el.isConnected || !live) return;
    live.destroy();
    gone.disconnect();
    theme.disconnect();
  });
  gone.observe(document.getElementById('main') ?? document.body, { childList: true });
  return {
    el,
    lamps(n) { want.lamps = n; live?.lamps(n); },
    country(cc) { want.country = cc; live?.country(cc); },
    ball(on) { want.ball = on; live?.ball(on); },
  };
}
