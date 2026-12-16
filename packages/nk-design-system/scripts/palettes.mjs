// Builds css/palettes.css: one colour set per game and site, so each one is its own colour on the shared paper.
// `node scripts/palettes.mjs` writes the file; `--check` exits 1 if it is stale. test/palettes.test.mjs checks contrast.
// Each set is made in OKLCH from a hue, so the sets sit evenly around the colour wheel at matched lightness:
//   fill  the big colour (primary buttons, cards, washes in drawings). Ink text sits on it, in light and dark mode.
//   deep  accent text and links. Dark on paper in light mode, light on the dark ground in dark mode.
//   tint  a pale wash behind a panel or drawing. Pale in light mode, dim in dark mode.
// Games alternate light (.86) and mid (.74) fills around the wheel; sites are deeper (.70), each next to a light game.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Games and sites stand on the same warm paper (owner ask 2026-12-16; the sites' cool ground of 2026-12-12 is gone).
// SITE_PAPER stays as a name so the sites' sets are still checked against the ground they really sit on.
export const PAPER = '#f4efe6', SITE_PAPER = PAPER, INK = '#1b1a17', DARK = '#1b1a17', DARK_INK = '#f4efe6';

// Hues in OKLCH degrees: the 12 games about 30 degrees apart. Each site sits next to a light game, where its deeper fill stands apart.
export const PALETTES = [
  ['imposter-night', 'Imposter Night', 'game', 345],
  ['mafia-night', 'Mafia Night', 'game', 15],
  ['table-questions', 'Table Questions', 'game', 45],
  ['gilded-chamber', 'The Gilded Chamber', 'game', 75],
  ['brass-wallet', 'Brass Wallet', 'game', 100],
  ['two-truths', 'Two Truths', 'game', 130],
  ['odd-card', 'The Odd Card', 'game', 155],
  ['last-letter', 'Last Letter', 'game', 185],
  ['code-breaker', 'Code Breaker', 'game', 220],
  ['quest-night', 'Quest Night', 'game', 255],
  ['clue-board', 'Clue Board', 'game', 285],
  ['bluff-dice', 'Bluff Dice', 'game', 315],
  ['front-page', 'Front Page', 'site', 350],
  ['reelmap', 'Reelmap', 'site', 50],
  ['policy-receipts', 'Policy Receipts', 'site', 145],
  ['nyc-trains', 'NYC Trains', 'site', 240],
  ['sites-hub', 'Sites home', 'site', 280],
];

// OKLCH to sRGB (Björn Ottosson's OKLab matrices).
function oklchToRgb(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b, m_ = L - 0.1055613458 * a - 0.0638541728 * b, s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return lin.map((v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
}
const inGamut = (rgb) => rgb.every((v) => v >= -0.0005 && v <= 1.0005);
// The most colourful sRGB colour at this lightness and hue, up to a chroma cap.
function pick(L, h, cap) {
  let C = cap;
  while (C > 0 && !inGamut(oklchToRgb(L, C, h))) C -= 0.002;
  return hex(oklchToRgb(L, C, h));
}
const hex = (rgb) => '#' + rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');

export function luminance(h) {
  const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export function build() {
  let g = 0;
  return PALETTES.map(([slug, name, kind, h]) => {
    // Neighbouring games alternate light and mid fills, so hues next to each other on the wheel still look apart.
    const Lf = kind === 'game' ? (g++ % 2 ? 0.74 : 0.86) : 0.7;
    const fill = pick(Lf, h, kind === 'game' ? 0.17 : 0.16);
    const paper = kind === 'game' ? PAPER : SITE_PAPER;
    let L = 0.5, deep = pick(L, h, 0.17);
    while (contrast(deep, paper) < 5 && L > 0.2) deep = pick((L -= 0.01), h, 0.17);
    let Ld = 0.78, deepDark = pick(Ld, h, 0.14);
    while (contrast(deepDark, DARK) < 6 && Ld < 0.98) deepDark = pick((Ld += 0.01), h, 0.14);
    const tint = pick(0.935, h, 0.04), tintDark = pick(0.3, h, 0.05);
    return { slug, name, kind, h, fill, deep, deepDark, tint, tintDark };
  });
}

export function css(sets = build()) {
  const line = (s, deep, tint) => `  --pal-${s.slug}: ${s.fill}; --pal-${s.slug}-deep: ${deep}; --pal-${s.slug}-tint: ${tint};`;
  const light = sets.map((s) => `${line(s, s.deep, s.tint)} /* ${s.name} */`).join('\n');
  const dark = sets.map((s) => `  ${line(s, s.deepDark, s.tintDark).trim()}`).join('\n');
  const pick = sets.map((s) => `[data-palette="${s.slug}"] { --pal: var(--pal-${s.slug}); --pal-deep: var(--pal-${s.slug}-deep); --pal-tint: var(--pal-${s.slug}-tint); }`).join('\n');
  return `/* nk design system: one colour set per game and site. Generated by scripts/palettes.mjs; edit that, not this.
   Each app has three colours. Ink text (${INK}) reads on all of them in both modes except where noted.
     --pal-<app>        fill: primary buttons, cards, the wash in drawings. Ink text on top. Same in light and dark.
     --pal-<app>-deep   accent text and links: at least 5:1 on the paper, and at least 6:1 on the dark ground in dark mode.
                        Paper text on it in light mode only.
     --pal-<app>-tint   pale wash behind a panel or a drawing (dim in dark mode, where paper text sits on it).
   Set data-palette="<app>" on <html> to get the same three as --pal, --pal-deep and --pal-tint.
   Games alternate light and mid fills, sites are deeper, and every hue is its own, so no two apps look alike. */
:root {
${light}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
${dark.split('\n').map((l) => '  ' + l).join('\n')}
  }
}
:root[data-theme="dark"] {
${dark}
}
${pick}
`;
}

const here = dirname(fileURLToPath(import.meta.url));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = join(here, '../css/palettes.css');
  const next = css();
  if (process.argv.includes('--check')) {
    let now = ''; try { now = readFileSync(file, 'utf8'); } catch {}
    if (now !== next) { console.error('css/palettes.css is stale: run node scripts/palettes.mjs'); process.exit(1); }
    console.log('palettes.css is up to date');
  } else {
    writeFileSync(file, next);
    for (const s of build()) console.log(s.slug.padEnd(16), s.fill, s.deep, s.deepDark, s.tint, s.tintDark,
      'ink/fill', contrast(INK, s.fill).toFixed(1), 'deep/paper', contrast(s.deep, s.kind === 'game' ? PAPER : SITE_PAPER).toFixed(1), 'deepDark/dark', contrast(s.deepDark, DARK).toFixed(1));
  }
}
