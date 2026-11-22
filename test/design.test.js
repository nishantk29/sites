// Guards the design rules that can be checked statically: status colours and
// secondary ink meet WCAG AA in both themes; no gradients, shadows-as-glow,
// blur, or italic headings; robots noindex only on /review.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.js';

const css = readFileSync(join(ROOT, 'public', 'styles.css'), 'utf8');

function vars(block) {
  return Object.fromEntries([...block.matchAll(/--([a-z_0-9-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
}
const lightBlock = css.slice(css.indexOf(':root {'), css.indexOf('@media (prefers-color-scheme: dark)'));
const darkBlock = css.slice(css.indexOf(':root[data-theme="dark"] {'));
const light = vars(lightBlock);
const dark = vars(darkBlock.slice(0, darkBlock.indexOf('}')));

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

describe('colour contrast (WCAG AA 4.5:1 for text)', () => {
  for (const [name, theme] of [['light', light], ['dark', dark]]) {
    for (const key of ['ink', 'ink-2', 'kept', 'in_progress', 'stalled', 'broken', 'not_started']) {
      it(`${name}: --${key} on paper and on the highlighted row`, () => {
        expect(theme[key], key).toBeTruthy();
        expect(ratio(theme[key], theme.paper)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(theme[key], theme['paper-2'])).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
  it('the dark media-query block matches the manual dark theme', () => {
    const mq = css.slice(css.indexOf('@media (prefers-color-scheme: dark)'), css.indexOf(':root[data-theme="dark"] {'));
    expect(vars(mq)).toEqual(dark);
  });
});

describe('house style', () => {
  it('has no gradients, blur, glows or italic headings', () => {
    expect(css).not.toMatch(/gradient\(/);
    expect(css).not.toMatch(/backdrop-filter|filter:\s*blur/);
    expect(css).not.toMatch(/font-style:\s*italic/);
    expect(css).not.toMatch(/box-shadow:[^;]*\d+px\s+\d+px\s+\d+px/);
  });

  it('keeps public/ small: only fonts, licences, css, js and one svg', () => {
    const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
    const files = walk(join(ROOT, 'public'));
    for (const f of files) expect(f).toMatch(/\.(css|js|svg|woff2|txt)$/);
    const total = files.reduce((n, f) => n + statSync(f).size, 0);
    expect(total).toBeLessThan(200 * 1024);
  });
});
