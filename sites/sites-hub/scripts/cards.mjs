// A site may keep a card.json beside its app.json saying how it looks on the homepage. The homepage is built from it, so a
// site that changes its words, colours, type or art changes its screen here at the next deploy, whether or not it is up.
// Anything that does not add up (a missing file or colour, words the site no longer says) throws, so it is noticed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITES = fileURLToPath(new URL('../../', import.meta.url));

// The custom properties of one rule of a stylesheet, such as :root.
function tokens(css, selector) {
  const rule = new RegExp(`${selector.replace(/[[\]().]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css.replace(/\/\*[\s\S]*?\*\//g, ''));
  if (!rule) return null;
  const body = rule[1];
  return new Map([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)].map((m) => [m[1], m[2].trim()]));
}

export function readCard(host) {
  const dir = path.join(SITES, host);
  if (!fs.existsSync(path.join(dir, 'card.json'))) return null;
  const fail = (why) => { throw new Error(`sites/${host}/card.json: ${why}`); };
  const file = (name) => { const p = path.join(dir, name); if (!fs.existsSync(p)) fail(`there is no ${name}`); return fs.readFileSync(p, 'utf8'); };
  const card = JSON.parse(file('card.json'));
  if (!card.name || !card.desc) fail('it needs a name and a desc');
  if (!file(card.descFrom).includes(card.desc)) fail(`${card.descFrom} no longer says "${card.desc}"`);
  const out = { name: card.name, desc: card.desc };
  if (card.css) {
    const css = file(card.css);
    const light = tokens(css, ':root'), dark = tokens(css, ':root[data-theme="dark"]');
    if (!light || !dark) fail(`${card.css} needs a :root and a :root[data-theme="dark"] rule`);
    const value = (set, name) => {
      const v = set.get(name) ?? light.get(name);
      if (!v) fail(`${card.css} has no ${name}`);
      return v.replace(/var\((--[\w-]+)\)/g, (_, inner) => value(set, inner));
    };
    const pick = (set) => ({ tint: value(set, card.colours.tint), mark: value(set, card.colours.mark) });
    out.light = pick(light);
    out.dark = pick(dark);
    if (card.font) out.font = value(light, card.font);
  }
  if (card.art) out.art = { svg: file(card.art.still), ink: !!card.art.ink, alt: card.art.alt ?? '' };
  return out;
}

// The stylesheet that lays each card's colours and type over the homepage's own.
export function cardsCss(cards) {
  const colours = (mode) => cards.filter(([, c]) => c[mode]).map(([h, c]) => `--t-${h}:${c[mode].tint};--m-${h}:${c[mode].mark}`).join(';');
  // A one-colour ink drawing is black in its file; in the dark it is turned over to stay visible.
  const inked = cards.filter(([, c]) => c.art?.ink).flatMap(([h]) => [`.site--${h} .site__art`, `.jump--${h} .jump__art`]);
  const invert = (scope) => (inked.length ? `${inked.map((s) => `${scope} ${s}`).join(',')}{filter:invert(1)}\n` : '');
  return `/* Written by scripts/build.mjs from each site's card.json. Do not edit. */
:root{${colours('light')}}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){${colours('dark')}}
${invert(':root:not([data-theme="light"])')}}
:root[data-theme="dark"]{${colours('dark')}}
${invert(':root[data-theme="dark"]')}${cards.filter(([, c]) => c.font).map(([h, c]) => `.site--${h} .site__name{font-family:${c.font};font-weight:var(--w-strong)}\n`).join('')}`;
}
