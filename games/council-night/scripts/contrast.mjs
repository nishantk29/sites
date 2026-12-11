// Checks every text colour pair of the theme in light, dark and low-light mode (WCAG 2 contrast).
// Usage: node scripts/contrast.mjs   (exits 1 if any pair is under 4.5:1)
// test/design.test.js runs the same check, so a token change that breaks contrast fails the suite.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// The three palettes. The game sets only --f-bg and --f-ink per mode (theme block at the end of styles.css) and the
// accent once; every other colour is mixed from them the way family.css and the team rule in styles.css mix it
// (color-mix in srgb), so this computes the same mixes. Anything a mode doesn't set comes from light.
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, p) => hex(rgb(a).map((v, i) => v * p + rgb(b)[i] * (1 - p)));
const DANGER = '#F26B66'; // the kit's --f-danger
const FILLS = { 'reform-fill': '#2F5A8A', 'cabal-fill': '#8A1913', 'on-fill': '#FFF8EC' }; // card art, kept

export function palettes(css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8')) {
  const theme = css.slice(css.lastIndexOf('The Gilded Chamber theme'));
  const vars = (s) => Object.fromEntries([...(s || '').matchAll(/--([a-z0-9-]+):(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));
  const light = vars(theme.match(/:root\{[\s\S]*?\n\}/)?.[0]);
  const derive = (t) => ({ ...FILLS, ...t,
    'f-muted': mix(t['f-ink'], t['f-bg'], 0.72), 'f-surface': mix(t['f-ink'], t['f-bg'], 0.05), 'f-danger-ink': mix(DANGER, t['f-ink'], 0.62),
    town: mix(FILLS['reform-fill'], t['f-ink'], 0.55), mafia: mix(FILLS['cabal-fill'], t['f-ink'], 0.45) });
  const dark = { ...light, ...vars(theme.match(/@media \(prefers-color-scheme:dark\)\{\s*:root(?::not\(\[data-theme="light"\]\))?\{[\s\S]*?\}\s*\}/)?.[0]) };
  const dim = { ...light, ...vars(theme.match(/html\[data-dim="1"\]\{[\s\S]*?\}/)?.[0]) };
  return { light: derive(light), dark: derive(dark), 'low light': derive(dim) };
}

// [foreground, background]. Every pair is text, so every pair needs 4.5:1. The 3px ink outlines and the hard shadow are
// ink on the paper, the first pair, so they clear the 3:1 for outlines too; a filled surface always carries that outline.
export const PAIRS = [
  ['f-ink', 'f-bg'], ['f-muted', 'f-bg'], ['f-ink', 'f-surface'], ['f-muted', 'f-surface'],
  ['f-on-accent', 'f-accent'], ['on-fill', 'reform-fill'], ['on-fill', 'cabal-fill'],
  ['town', 'f-bg'], ['mafia', 'f-bg'], ['town', 'f-surface'], ['mafia', 'f-surface'], ['f-danger-ink', 'f-bg'],
];

export const check = (p = palettes()) => Object.entries(p).flatMap(([mode, t]) => PAIRS.map(([f, b]) => ({ mode, pair: `${f} on ${b}`, r: ratio(t[f], t[b]), min: 4.5 })));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rows = check(); let bad = 0;
  for (const x of rows) { const ok = x.r >= x.min; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${x.mode.padEnd(9)} ${x.pair.padEnd(26)} ${x.r.toFixed(2)}:1`); }
  console.log(bad ? `${bad} pairs below their minimum` : 'Every pair passes.');
  process.exit(bad ? 1 : 0);
}
