// Logo helpers shared by scripts/logo-tiles.test.mjs and `npm run sync-logos` (docs/design-standard.md, "Logo tile").
// An app's logo is its favicon.svg: a full-bleed tile whose own <style> block may hold an @media (prefers-color-scheme: dark)
// override. Chromium and Firefox honour that block inside an <img> and a tab icon; Safari does not, so each favicon.svg also gets a
// static favicon-dark.svg next to it (this script writes it) that pages pick with <picture><source media> and <link rel="icon" media>.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrast } from '../packages/nk-design-system/scripts/palettes.mjs';

export const DARK_GROUND = '#1b1a17'; // the dark page ground (--bg in the dark scheme)
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NAMED = { white: '#ffffff', black: '#000000' };

export function hex(v) {
  if (!v) return null;
  v = v.trim().toLowerCase();
  v = NAMED[v] || v;
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(v);
  if (!m) return null;
  return '#' + (m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]);
}

export function rules(css) {
  const out = { light: {}, dark: {} };
  const dark = /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{([\s\S]*?\})\s*\}/.exec(css);
  const base = dark ? css.replace(dark[0], '') : css;
  const read = (text, into) => { for (const m of text.matchAll(/\.([\w-]+)\s*\{([^}]*)\}/g)) into[m[1]] = { ...into[m[1]], ...Object.fromEntries(m[2].split(';').filter(Boolean).map((d) => d.split(':').map((x) => x.trim()))) }; };
  read(base, out.light); read(base, out.dark);
  if (dark) read(dark[1], out.dark);
  return out;
}

// Every shape with its resolved fill and stroke (a group's fill and stroke are inherited).
export function resolve(svg, mode) {
  const css = rules((/<style[^>]*>([\s\S]*?)<\/style>/.exec(svg) || [, ''])[1])[mode];
  const shapes = []; const stack = [{}];
  for (const m of svg.matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>/g)) {
    const [, close, tag, attrs, self] = m;
    if (tag === 'g') { if (close) stack.pop(); else { const a = attr(attrs); stack.push({ ...stack.at(-1), ...pick(a, css) }); if (self) stack.pop(); } continue; }
    if (close || !['rect', 'path', 'circle', 'ellipse', 'polygon', 'text'].includes(tag)) continue;
    const a = attr(attrs); const own = pick(a, css);
    shapes.push({ tag, x: /\bx\b/.test(a.class || '') && true, fill: 'fill' in own ? own.fill : stack.at(-1).fill ?? '#000000', stroke: 'stroke' in own ? own.stroke : stack.at(-1).stroke ?? 'none' });
  }
  return shapes;
}
const attr = (s) => Object.fromEntries([...s.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
function pick(a, css) {
  const out = {}; if ('fill' in a) out.fill = a.fill; if ('stroke' in a) out.stroke = a.stroke;
  for (const c of (a.class || '').split(/\s+/)) { if (css[c]?.fill) out.fill = css[c].fill; if (css[c]?.stroke) out.stroke = css[c].stroke; }
  return out;
}

// Apps listed in scripts/logo-known.json are not migrated to the logo tile yet; the list only shrinks.
export const known = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/logo-known.json'), 'utf8'));

export function apps(root = ROOT) {
  const out = [];
  for (const [kind, rel] of [['sites', 'favicon.svg'], ['games', 'icons/favicon.svg']]) {
    for (const n of fs.readdirSync(path.join(root, kind))) {
      const f = path.join(root, kind, n, 'public', rel);
      if (fs.existsSync(f)) out.push({ name: `${kind}/${n}`, file: f, svg: fs.readFileSync(f, 'utf8') });
    }
  }
  return out;
}


// The same SVG with the dark colours folded into the base rules and no @media block: what a browser would draw in dark.
export function darkSvg(svg) {
  const m = /(<style[^>]*>)([\s\S]*?)(<\/style>)/.exec(svg);
  if (!m) return svg;
  const r = rules(m[2]).dark;
  const css = Object.entries(r).map(([c, d]) => `.${c}{${Object.entries(d).map(([k, v]) => `${k}:${v}`).join(';')}}`).join('');
  return svg.replace(m[0], `${m[1]}${css}${m[3]}`);
}

export const darkFile = (file) => file.replace(/favicon\.svg$/, 'favicon-dark.svg');

// [{ file, want }] for every favicon-dark.svg that is missing or differs from darkSvg(favicon.svg).
export function plan(root = ROOT) {
  return apps(root).filter((a) => !known.includes(a.name)).map((a) => ({ file: darkFile(a.file), want: darkSvg(a.svg) }))
    .filter(({ file, want }) => !fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== want);
}

// ---- The hub tile is the source of truth (owner, 2026-12-21: "The logos and colors on the games night page should be synced
// with the games"). Each games/<game>/app.json holds hub.color, hub.ink and hub.mark (flat paths on a 48 grid); everything a game
// shows of its own logo or accent is written from those three fields: favicon.svg, favicon-dark.svg, the app-icon SVG copies where a
// game keeps them, and --f-accent / --f-on-accent in styles.css. The PNG icons are drawn from favicon.svg by
// scripts/make-app-icons.mjs (it needs a browser); scripts/logo-sync.test.mjs reads their pixels and fails on a drift.
export const INK = '#1b1a17', CREAM = '#fbf6ec';
export const MIN_DARK_STANDOFF = 1.4; // the tile against the dark page ground (docs/design-standard.md, "Game colours")
const SKIP = ['hub']; // the hub's own row (id "aces") is not a game logo

// A mark the way the hub draws it: ink on the tile, but where the hub ink would fall under 3:1 (the graphics minimum), whichever of
// ink or cream reads better. Same rule for every game.
export function glyphOn(tile, wanted) {
  if (contrast(wanted, tile) >= 3) return hex(wanted);
  return contrast(INK, tile) >= contrast(CREAM, tile) ? INK : CREAM;
}
const mixWhite = (c, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - t) + 255 * t).toString(16).padStart(2, '0')).join('');
// The one lift rule: a tile too dark to stand off the dark ground is mixed toward white, in the smallest step that gets it to MIN_DARK_STANDOFF.
export function darkTile(color) {
  let c = hex(color);
  for (let t = 0; contrast(c, DARK_GROUND) < MIN_DARK_STANDOFF && t < 1; t += 0.02) c = mixWhite(hex(color), t + 0.02);
  return c;
}
export function brand(h) {
  const lt = hex(h.color), dt = darkTile(h.color);
  return { light: { tile: lt, glyph: glyphOn(lt, h.ink) }, dark: { tile: dt, glyph: glyphOn(dt, h.ink) } };
}
// A hub mark may cut out in the cover colour with var(--c) (dice pips, a stroke). In a logo that colour is the tile's, written as the
// classes k (fill) and s (stroke) so the dark variant can change it with the tile.
export const usesCut = (h) => h.mark.includes('var(--c)');
export const markFor = (h) => h.mark.replace(/style="fill:var\(--c\)"/g, 'class="k"')
  .replace(/<(\w+) ([^>]*?)style="([^"]*?)stroke:var\(--c\);?([^"]*)"/g, '<$1 $2class="s" style="$3$4"');
export const markSvg = (h, fill) => `<g class="g" fill="${fill}" transform="translate(6.4 6.4) scale(.8)">${markFor(h)}</g>`;

export function faviconSvg(h) {
  const b = brand(h), cut = usesCut(h), same = !cut && b.light.tile === b.dark.tile && b.light.glyph === b.dark.glyph;
  const k = (m) => (cut ? `.k{fill:${b[m].tile}}.s{stroke:${b[m].tile}}` : '');
  const style = same ? '' : `<style>.t{fill:${b.light.tile}}.g{fill:${b.light.glyph}}${k('light')}@media (prefers-color-scheme:dark){.t{fill:${b.dark.tile}}.g{fill:${b.dark.glyph}}${k('dark')}}</style>`;
  const tile = same ? `<rect width="64" height="64" rx="14" fill="${b.light.tile}"/>` : '<rect class="t" width="64" height="64" rx="14"/>';
  const g = same ? markSvg(h, b.light.glyph).replace(' class="g"', '') : markSvg(h, b.light.glyph).replace(/ fill="[^"]*"/, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${style}${tile}${g}</svg>\n`;
}
// App-icon SVG copies some games keep (Mafia Night): the purpose-any tile, the maskable full bleed and the bare mark for the PWA tool.
const big = (h, size, scale, pad) => `<g fill="${brand(h).light.glyph}" transform="translate(${pad} ${pad}) scale(${scale})">${h.mark.replaceAll('var(--c)', brand(h).light.tile)}</g>`;
export function iconSvgs(h) {
  const t = brand(h).light.tile;
  return {
    'public/icons/icon.svg': `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="${t}"/>${big(h, 512, 8.4, 54.4)}</svg>\n`,
    'public/icons/icon-maskable.svg': `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="${t}"/>${big(h, 512, 6.4, 102.4)}</svg>\n`,
    'pwa/logo.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${big(h, 512, 8.4, 54.4)}</svg>\n`,
  };
}

// Games whose hub tile is not yet fully mirrored, and why. The list only shrinks. { "games/<game>": { "accent": "<reason>" } }
export const syncKnown = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/logo-sync-known.json'), 'utf8'));

export function hubGames(root = ROOT) {
  const out = [];
  for (const n of fs.readdirSync(path.join(root, 'games')).sort()) {
    const f = path.join(root, 'games', n, 'app.json');
    if (SKIP.includes(n) || !fs.existsSync(f) || !fs.existsSync(path.join(root, 'games', n, 'public/icons/favicon.svg'))) continue;
    const h = JSON.parse(fs.readFileSync(f, 'utf8')).hub?.[0];
    if (h?.color && h.ink && h.mark) out.push({ name: `games/${n}`, dir: path.join(root, 'games', n), hub: h });
  }
  return out;
}

const ACCENT = /(--f-accent:\s*)#[0-9a-fA-F]{3,6}/, ON_ACCENT = /(--f-on-accent:\s*)#[0-9a-fA-F]{3,6}/;
// styles.css and print.css set the two accent variables in their first :root block; print.css repeats them for paper.
export const accentFiles = (g) => ['styles.css', 'print.css'].map((f) => path.join(g.dir, 'public', f)).filter((f) => fs.existsSync(f) && ACCENT.test(fs.readFileSync(f, 'utf8')));
export function accentWant(text, h) {
  return text.replace(ACCENT, `$1${h.color.toUpperCase()}`).replace(ON_ACCENT, `$1${h.ink.toUpperCase()}`);
}

// Everything written from the hub tiles: [{ file, want }] for each file that is missing or differs.
export function syncPlan(root = ROOT) {
  const out = [];
  for (const g of hubGames(root)) {
    const fav = path.join(g.dir, 'public/icons/favicon.svg');
    out.push({ file: fav, want: faviconSvg(g.hub) });
    for (const [rel, want] of Object.entries(iconSvgs(g.hub))) if (fs.existsSync(path.join(g.dir, rel))) out.push({ file: path.join(g.dir, rel), want });
    if (!syncKnown[g.name]?.accent) for (const f of accentFiles(g)) out.push({ file: f, want: accentWant(fs.readFileSync(f, 'utf8'), g.hub) });
    const pj = path.join(g.dir, 'pwa/pwa.json');
    if (fs.existsSync(pj)) out.push({ file: pj, want: fs.readFileSync(pj, 'utf8').replace(/("icon_bg":\s*")#[0-9a-fA-F]{6}/, `$1${g.hub.color.toUpperCase()}`) });
  }
  return out.filter(({ file, want }) => !fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== want);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  // pass 1: favicons, icon SVGs and accents from the hub; pass 2: each favicon-dark.svg from the new favicon.svg
  const todo = syncPlan();
  for (const p of todo) { if (!check) fs.writeFileSync(p.file, p.want); console.log(`${check ? 'differs' : 'wrote'} ${path.relative(ROOT, p.file)}`); }
  const more = plan();
  for (const p of more) { if (!check) fs.writeFileSync(p.file, p.want); console.log(`${check ? 'differs' : 'wrote'} ${path.relative(ROOT, p.file)}`); }
  if (check && (todo.length || more.length)) process.exit(1);
}
