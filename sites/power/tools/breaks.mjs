// Keeps line breaks tidy in the pages' own words: dates and numbers stay with what they belong to, and no paragraph ends on
// one stray word. Lists each section's sources one to a line. node tools/breaks.mjs rewrites the pages; a test runs tidy()
// over them and fails if anything would change.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const NB = '&nbsp;';
const MONTH = '(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Aug|Sept|Oct|Nov|Dec)';
const UNIT = '(?:kV|MW|GW|MWh|GWh|kWh|megawatts?|gigawatts?|megawatt-hours?|gigawatt-hours?|kilowatts?|volts|percent|billion|million|trillion|hours?|minutes|seconds|days|months|years?|miles|cents|metres|cycles|pm|am|times|states|plants|projects)';

/** Ties the words in one stretch of text that must not be parted. */
export function tie(text) {
  return text
    .replace(new RegExp(`\\b(${MONTH}) (\\d)`, 'g'), `$1${NB}$2`)
    .replace(new RegExp(`(\\b${MONTH}&nbsp;\\d{1,2},) (\\d{4})`, 'g'), `$1${NB}$2`)
    .replace(new RegExp(`(\\d) (${UNIT})\\b`, 'g'), `$1${NB}$2`)
    .replace(/\b(Order(?: No\.)?|[Ss]ections?|[Tt]able|H\.R\.|No\.) (\d)/g, `$1${NB}$2`)
    // a word joiner after the hyphen, so these never split at it
    .replace(/\b(kilowatt|megawatt|gigawatt|mid|EOP|EOP-(?:&#8288;)?012)-(?=hours?\b|Atlantic|0?\d)/g, '$1-&#8288;')
    .replace(/(012)-(?=\d)/g, '$1-&#8288;')
    .replace(/\bLower 48\b/g, 'Lower&nbsp;48')
    .replace(/ ([×=+]) (\d)/g, `${NB}$1${NB}$2`);
}

/** Headings balance themselves; this is for running text. Ties a block's last words together, two of them or three when they are short, so none is left alone on a line. */
export function tail(html) {
  const m = html.match(/^([\s\S]*[\s>])((?:[^\s<>]+ ){2,}[^\s<>]+)$/);
  if (!m || /&nbsp;[^ ]*$/.test(m[2])) return html; // too short, or tied already
  const words = m[2].split(' '), last = words.pop(), before = words.pop();
  if (before.length + last.length > 15) return html; // long enough to stand on a line without looking lost
  const third = (before + last).length < 9 && words.length > 1 ? words.pop() : null;
  return `${m[1]}${words.join(' ')} ${third ? `${third}${NB}` : ''}${before}${NB}${last}`;
}

const sources = (inner) => {
  const list = inner.replace(/^Source: /, '').replace(/\.$/, '').split(/;\s+(?=<a )/);
  const one = (s) => s.replace(/ (\([^()<]{1,28}\))/g, (_, p) => ` ${p.replace(/ /g, NB)}`);
  return `<b>${list.length > 1 ? 'Sources' : 'Source'}</b>${list.map((s) => `<span>${one(s)}</span>`).join('')}`;
};

export function tidy(page) {
  const from = page.indexOf('<main'), to = page.indexOf('</main>');
  let main = page.slice(from, to);
  main = main.replace(/<p class="src">(Source: [\s\S]*?)<\/p>/g, (_, s) => `<p class="src">${sources(s)}</p>`);
  main = main.replace(/>([^<]+)</g, (_, t) => `>${tie(t)}<`);
  main = main.replace(/(<(p|li|figcaption)\b(?![^>]*class="src")[^>]*>)([^\n]*?)(<\/\2>)/g, (all, open, tag, inner, close) => (/<(p|li|ul|ol|div|h\d)\b/.test(inner) ? all : `${open}${tail(inner)}${close}`));
  return page.slice(0, from) + main + page.slice(to);
}

export const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
export const pages = () => fs.readdirSync(PUBLIC, { recursive: true }).filter((f) => f.endsWith('index.html')).map((f) => path.join(PUBLIC, f));
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const f of pages()) { const was = fs.readFileSync(f, 'utf8'), now = tidy(was); if (now !== was) { fs.writeFileSync(f, now); console.log(path.relative(PUBLIC, f)); } }
