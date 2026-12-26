// How each site looks on the homepage comes from the site. It keeps a card.json beside its app.json that points at its own
// stylesheet, words and art, and the homepage is built from those, so a site that changes its colours or its words changes its
// screen here at the next deploy, whether or not it is up. data/sites.json only says which sites are listed, and in what order.
// Anything that does not add up (a missing file or colour, words the site no longer says, text that is hard to read) throws,
// and scripts/site-cards.test.mjs at the root runs this for every site on every pull request.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const HUB = fileURLToPath(new URL('../', import.meta.url));

// The rules of a stylesheet outside any @media, as [selector, body].
function rules(css) {
  const out = [];
  let depth = 0, start = 0, open = 0;
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (let i = 0; i < text.length; i++) {
    if (text[i] === ';' && depth === 0) start = i + 1; // an @import or @charset line
    if (text[i] === '{' && depth++ === 0) open = i;
    if (text[i] === '}' && --depth === 0) { out.push([text.slice(start, open).trim(), text.slice(open + 1, i)]); start = i + 1; }
  }
  return out;
}
const declared = (body, re) => [...body.matchAll(re)].map((m) => [m[1], m[2].trim()]);
const tokens = (list, match) => new Map(list.filter(([s]) => match.test(s)).flatMap(([, b]) => declared(b, /(--[\w-]+)\s*:\s*([^;]+)/g)));

const channels = (hex) => { const h = hex.slice(1), long = h.length < 6 ? [...h].map((c) => c + c).join('') : h; return [0, 2, 4].map((i) => parseInt(long.slice(i, i + 2), 16) / 255); };
const light = (hex) => channels(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (a, b, share) => `#${channels(a).map((c, i) => Math.round((c * share + channels(b)[i] * (1 - share)) * 255).toString(16).padStart(2, '0')).join('')}`;

export function readCard(dir) {
  const at = path.join(ROOT, dir);
  if (!fs.existsSync(path.join(at, 'card.json'))) return null;
  const fail = (why) => { throw new Error(`${dir}/card.json: ${why}`); };
  const find = (name) => { const p = path.join(at, name); return fs.existsSync(p) ? p : fail(`there is no ${name}`); };
  const read = (name) => fs.readFileSync(find(name), 'utf8');
  const card = JSON.parse(read('card.json'));
  for (const k of ['name', 'desc', 'descFrom', 'css', 'colours']) if (!card[k]) fail(`it has no "${k}"`);
  if (!read(card.descFrom).includes(card.desc)) fail(`${card.descFrom} no longer says "${card.desc}"`);
  const out = { name: card.name, desc: card.desc };

  // Colours: tokens of the site's own stylesheet, or plain colours that it uses.
  const css = [card.css].flat().map(read).join('\n'), list = rules(css);
  const base = tokens(list, /^(:root)+$/), dark = new Map([...base, ...tokens(list, /^(:root)+\[data-theme=["']dark["']\]$/)]);
  const value = (set, name) => {
    if (!name.startsWith('--')) return css.includes(name) ? name : fail(`the stylesheet no longer uses ${name}`);
    const v = set.get(name) ?? fail(`the stylesheet has no ${name}`);
    return v.replace(/var\((--[\w-]+)[^)]*\)/g, (_, inner) => value(set, inner));
  };
  for (const [mode, set] of [['light', base], ['dark', dark]]) {
    const [tint, ink, mark] = ['tint', 'ink', 'mark'].map((k) => {
      const v = value(set, card.colours[k] ?? fail(`"colours" has no "${k}"`)).toLowerCase();
      return /^#([\da-f]{3}|[\da-f]{6})$/.test(v) ? v : fail(`${card.colours[k]} is "${v}", and the homepage needs a # colour`);
    });
    const soft = [mix(ink, tint, 0.88), mix(ink, tint, 0.76)];
    for (const c of [ink, ...soft]) if (contrast(c, tint) < 4.5) fail(`in ${mode}, words in ${c} on ${tint} are too faint`);
    if (contrast(mark, tint) < 3) fail(`in ${mode}, the mark ${mark} on ${tint} is too faint`);
    out[mode] = { tint, ink, soft, mark, deep: light(tint) < 0.18 };
  }

  // The lettering of its name. "size" evens out a face that looks much smaller or larger than the others at the same size.
  // A web font needs a small file of just those letters (tools/names.mjs).
  if (card.font) {
    if (![400, 700, 900].includes(card.weight ?? 700)) fail('"weight" is 400, 700 or 900, like the rest of the page');
    const family = value(base, card.font), first = family.split(',')[0].trim().replace(/["']/g, '');
    const face = list.filter(([s]) => s === '@font-face').map(([, b]) => new Map(declared(b, /([\w-]+)\s*:\s*([^;]+)/g)))
      .find((f) => f.get('font-family').replace(/["']/g, '') === first && covers(f, card.weight ?? 700));
    out.font = { family, size: card.size ?? 1, weight: card.weight ?? 700, style: face?.get('font-style') ?? 'normal' };
    if (face) {
      out.font.file = find(path.join('public', /url\(["']?([^"')]+)/.exec(face.get('src'))[1]));
      out.font.stamp = crypto.createHash('sha256').update(fs.readFileSync(out.font.file)).update(card.name).digest('hex').slice(0, 16);
    }
  }

  if (card.art) {
    const { still, list, motion } = card.art, pair = (v) => (typeof v === 'string' ? { light: v } : v), both = pair(still);
    if (!card.art.alt || card.art.alt.length < 20) fail('"art" needs an "alt" that says what the picture shows');
    out.art = { ink: !!card.art.ink, alt: card.art.alt, light: find(both.light), dark: both.dark && find(both.dark), list: list && Object.fromEntries(Object.entries(pair(list)).map(([k, f]) => [k, find(f)])), motion: motion && find(motion) };
    if (out.art.motion) out.art.motion = parts(out.art.motion, (why) => fail(`${motion}: ${why}`));
  }
  return out;
}
// A moving picture and the files beside it that it imports, the picture first.
function parts(file, fail, seen = []) {
  if (seen.includes(file)) return seen;
  if (!fs.existsSync(file)) fail(`there is no ${path.basename(file)}`);
  seen.push(file);
  for (const [, from] of fs.readFileSync(file, 'utf8').matchAll(/(?:^\s*(?:import|export)\b[^'";]*|\bimport\s*\(\s*)['"]([^'"]+)['"]/gm)) {
    if (!/^\.\/[\w-]+\.js$/.test(from)) fail(`it imports ${from}, but only files in the same folder are copied`);
    parts(path.join(path.dirname(file), from), fail, seen);
  }
  return seen;
}
// Latin faces come first in every stylesheet here, so the first face with the right weight is the one the name uses.
const covers = (face, weight) => { const [lo, hi = lo] = (face.get('font-weight') ?? '400').split(/\s+/).map((w) => +w || (w === 'bold' ? 700 : 400)); return weight >= lo && weight <= hi; };

// Every site on the homepage, in order: its line in data/sites.json with its card laid over it.
export function loadSites() {
  return JSON.parse(fs.readFileSync(path.join(HUB, 'data/sites.json'), 'utf8')).map((s) => {
    const dir = s.dir ?? `sites/${s.host}`, card = readCard(dir);
    if (!card) throw new Error(`${s.host} is in data/sites.json, but there is no ${dir}/card.json`);
    return { ...s, dir, ...card };
  });
}

export const NAMES = path.join(HUB, 'data/names.json');
export const lettered = (s) => { try { return JSON.parse(fs.readFileSync(NAMES, 'utf8'))[s.host] === s.font.stamp; } catch { return false; } };

// Copies each card's art into the homepage and says where it went.
export function placeArt(sites, dir = path.join(HUB, 'public/art/cards')) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const put = (from, name) => { const file = `${name}${path.extname(from)}`; fs.copyFileSync(from, path.join(dir, file)); return `/art/cards/${file}`; };
  const move = (files, host) => { fs.mkdirSync(path.join(dir, host)); files.forEach((f, i) => fs.copyFileSync(f, path.join(dir, host, i ? path.basename(f) : 'card.js'))); return `/art/cards/${host}/card.js`; };
  return new Map(sites.filter((s) => s.art).map((s) => [s.host, {
    light: put(s.art.light, s.host), dark: s.art.dark && put(s.art.dark, `${s.host}-dark`), list: s.art.list && { light: put(s.art.list.light, `${s.host}-list`), dark: s.art.list.dark && put(s.art.list.dark, `${s.host}-list-dark`) }, motion: s.art.motion && move(s.art.motion, s.host),
  }]));
}

// A stripe of every site's colour for the top of the foot. It is a file because the page allows no pictures inside its CSS.
export function stripe(sites) {
  const lively = (s) => [s.light.mark, s.dark.mark, s.light.tint, s.dark.tint].filter((c) => contrast(c, '#2b0a16') >= 3)
    .sort((a, b) => spread(b) - spread(a))[0] ?? s.light.tint;
  const spread = (c) => Math.max(...channels(c)) - Math.min(...channels(c));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sites.length} 1" preserveAspectRatio="none">${sites.map((s, i) => `<path fill="${lively(s)}" d="M${i} 0h1v1h-1z"/>`).join('')}</svg>\n`;
}

// The stylesheet that gives every site its own ground, ink, mark and lettering, in light and in dark.
export function cardsCss(sites, placed = new Map()) {
  const set = (mode) => sites.map(({ host: h, [mode]: c }) => `--t-${h}:${c.tint};--i-${h}:${c.ink};--i2-${h}:${c.soft[0]};--i3-${h}:${c.soft[1]};--m-${h}:${c.mark};--d-${h}:${+c.deep}`).join(';');
  const auto = ':root:not([data-theme="light"])', chosen = ':root[data-theme="dark"]';
  // A one-colour ink drawing is black in its file, so on a deep ground it is turned over.
  const turned = (scope, mode) => sites.filter((s) => s.art?.ink && s.thing === 'booklet').map(({ host: h, [mode]: c }) => `${scope}.site--${h} .site__art,${scope}.jump--${h} .jump__art{filter:${c.deep ? 'invert(1)' : 'none'}}\n`).join('');
  // "crop" in data/sites.json: [scale, right, down], for a still with empty margins: it is drawn larger and centred in the first screen's list, to match the rest.
  // Art with a picture of its own for the dark.
  const swapped = (scope) => sites.flatMap(({ host: h }) => {
    const own = placed.get(h), small = own?.list ?? own, into = (at, file) => (file ? [`${scope} ${at}{content:url("${file}")}\n`] : []);
    return [...into(`.site--${h} .site__art`, own?.dark), ...into(`.jump--${h} .jump__art`, small?.dark)];
  }).join('');
  // The thin rule at the foot: one stretch for each site, in whichever of its colours is the liveliest there.
  return `/* Written by scripts/build.mjs from each site's card.json. Do not edit. */
${sites.filter((s) => s.font?.file && lettered(s)).map((s) => `@font-face{font-family:"${s.host} name";font-style:${s.font.style};font-weight:${s.font.weight};${s.font.size === 1 ? '' : `size-adjust:${Math.round(s.font.size * 100)}%;`}font-display:swap;src:url("/fonts/names/${s.host}.woff2") format("woff2")}\n`).join('')}:root{${set('light')}}
@media (prefers-color-scheme:dark){${auto}{${set('dark')}}}
${chosen}{${set('dark')}}
${sites.map(({ host: h }) => `.site--${h},.jump--${h},:root[data-showing="${h}"] .walk{--tint:var(--t-${h});--ink:var(--i-${h});--ink-2:var(--i2-${h});--ink-3:var(--i3-${h});--mark:var(--m-${h});--stage-dark:var(--d-${h})}\n.tick--${h}{--mark:var(--m-${h})}`).join('\n')}
${sites.filter((s) => s.crop).map(({ host: h, crop: [k, x, y] }) => `.jump--${h} .jump__art{transform:scale(${k}) translate(${x}%,${y}%)}\n`).join('')}${turned('', 'light')}@media (prefers-color-scheme:dark){${turned(`${auto} `, 'dark')}${swapped(auto)}}
${turned(`${chosen} `, 'dark')}${swapped(chosen)}${sites.filter((s) => s.font && (!s.font.file || lettered(s))).map((s) => `.site--${s.host} .site__name{font-family:${s.font.file ? `"${s.host} name",` : ''}${s.font.family};font-weight:${s.font.weight};font-style:${s.font.style}}\n`).join('')}.home .nk-foot__in::before{background-image:url("/art/cards/stripe.svg")}
`;
}
