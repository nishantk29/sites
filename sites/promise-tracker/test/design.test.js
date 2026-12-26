// Guards the design rules that can be checked statically: text colours meet
// WCAG AA in both themes (from the vendored design-system tokens), the site
// stylesheet uses tokens only, no gradients / blur / italic / glows, and
// public/ stays small.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.js';

const tokens = readFileSync(join(ROOT, 'public', 'ds', 'css', 'tokens.css'), 'utf8');
const css = readFileSync(join(ROOT, 'public', 'styles.css'), 'utf8');

function vars(block) {
  return Object.fromEntries([...block.matchAll(/--([a-z_0-9-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
}
const light = vars(tokens.slice(tokens.indexOf(':root {'), tokens.indexOf('@media (prefers-color-scheme: dark)')));
const darkBlock = tokens.slice(tokens.indexOf(':root[data-theme="dark"] {'));
const dark = { ...light, ...vars(darkBlock.slice(0, darkBlock.indexOf('}'))) };

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

describe('colour contrast (WCAG AA 4.5:1 for text)', () => {
  const textVars = ['ink', 'ink-2', 'link', 'st-done-text', 'st-working-text', 'st-stuck-text', 'st-broken-text', 'st-none-text'];
  for (const [name, theme] of [['light', light], ['dark', dark]]) {
    for (const key of textVars) {
      it(`${name}: --${key} on --bg and --bg-alt`, () => {
        expect(theme[key], key).toBeTruthy();
        expect(ratio(theme[key], theme.bg)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(theme[key], theme['bg-alt'])).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});

describe('the guide: words on every colour of land', () => {
  const css = readFileSync(join(ROOT, 'public', 'upstream.css'), 'utf8');
  const day = vars(css.slice(css.indexOf(':root {'), css.indexOf('@media')));
  const night = { ...day, ...vars(css.slice(css.indexOf(':root[data-theme="dark"] {'))) };
  for (const [name, t] of [['light', day], ['dark', night]]) {
    it(name, () => {
      for (const land of Object.keys(t).filter((k) => k.startsWith('land-'))) for (const ink of ['ink', 'ink-2', 'ink-3']) expect(ratio(t[ink], t[land]), `${ink} on ${land}`).toBeGreaterThanOrEqual(4.5);
      for (const [ink, ground] of [['deep-ink', 'deep'], ['water-ink', 'water-deep'], ['band-ink', 'band']]) expect(ratio(t[ink], t[ground]), ground).toBeGreaterThanOrEqual(4.5);
    });
  }
  it('says the same thing for a dark device and a chosen dark', () => {
    const device = css.slice(css.indexOf('@media'), css.indexOf(':root[data-theme="dark"]'));
    expect(vars(device)).toEqual(vars(css.slice(css.indexOf(':root[data-theme="dark"] {'))));
  });
});

describe('house style', () => {
  it('site CSS uses tokens only: no raw colours', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toMatch(/\brgba?\(|\bhsla?\(/);
  });

  it('has no gradients, blur, glows, italic or bold headings', () => {
    for (const sheet of [css]) {
      expect(sheet).not.toMatch(/gradient\(/);
      expect(sheet).not.toMatch(/backdrop-filter|filter:\s*blur/);
      expect(sheet).not.toMatch(/font-style:\s*italic/);
      // Nothing has a shadow at rest (none); a tappable card shows the shared interaction tokens on hover and press, in the
      // same ink; controls and everything else stay flat.
      expect(sheet.replace(/box-shadow:\s*(none|var\(--(shadow|nk-ix-rest|nk-ix-hover-offset)\)(\s+(var\(--ink\)|rgb\(0 0 0 \/ \.36\)))?)/g, '')).not.toMatch(/box-shadow/);
      expect(sheet).not.toMatch(/font-weight:\s*(700|bold)/);
    }
  });

  it('does not edit the vendored design system', () => {
    expect(readFileSync(join(ROOT, 'public', 'ds', 'ds.lock'), 'utf8')).toMatch(/^nk-design-system v4\.0\.0 [0-9a-f]{40}/);
  });

  it('keeps public/ small: fonts, licences, css, js, svg, and a few images', () => {
    const walk = (d) => readdirSync(d).filter((f) => !(d === join(ROOT, 'public') && f === 'data')).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
    const files = walk(join(ROOT, 'public'));
    for (const f of files) expect(f).toMatch(/\.(css|js|svg|woff2|txt|md|lock|jpg|png)$|\/_headers$/);
    const total = files.reduce((n, f) => n + statSync(f).size, 0);
    expect(total).toBeLessThan(1024 * 1024);
  });
});
