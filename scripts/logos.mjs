// Logo helpers shared by scripts/logo-tiles.test.mjs and `npm run sync-logos` (docs/design-standard.md, "Logo tile").
// An app's logo is its favicon.svg: a full-bleed tile whose own <style> block may hold an @media (prefers-color-scheme: dark)
// override. Chromium and Firefox honour that block inside an <img> and a tab icon; Safari does not, so each favicon.svg also gets a
// static favicon-dark.svg next to it (this script writes it) that pages pick with <picture><source media> and <link rel="icon" media>.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DARK_GROUND = '#1b1a17'; // the dark page ground (--bg in the dark scheme)
export const LIGHT_GROUND = '#fbf9f5'; // the paper ground (--bg in the light scheme)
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

// A logo is either a tile (its first shape is a rect that fills the whole viewBox) or a mark (a shape of its own, nothing behind it).
export function hasTile(svg) {
  const box = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
  const first = /<rect\b([^>]*)>/.exec(svg.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<defs>[\s\S]*?<\/defs>/g, ''));
  if (!box || !first) return false;
  const a = attr(first[1]);
  const n = (v) => (v === undefined ? NaN : parseFloat(v));
  return n(a.width) === +box[1] && n(a.height) === +box[2] && !(n(a.x) > 0) && !(n(a.y) > 0);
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const todo = plan();
  for (const p of todo) { if (!check) fs.writeFileSync(p.file, p.want); console.log(`${check ? 'differs' : 'wrote'} ${path.relative(ROOT, p.file)}`); }
  if (check && todo.length) process.exit(1);
}
