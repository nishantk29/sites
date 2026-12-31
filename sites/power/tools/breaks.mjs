// Keeps line breaks tidy in the pages' own words: dates and numbers stay with what they belong to. Nothing else is tied:
// a line breaks only when the next word will not fit (scripts/line-stops.mjs). node tools/breaks.mjs rewrites the pages; a test runs tidy()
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

export function tidy(page) {
  const from = page.indexOf('<main'), to = page.indexOf('</main>');
  let main = page.slice(from, to);
  main = main.replace(/>([^<]+)</g, (_, t) => `>${tie(t)}<`);
  return page.slice(0, from) + main + page.slice(to);
}

export const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
export const pages = () => fs.readdirSync(PUBLIC, { recursive: true }).filter((f) => f.endsWith('index.html')).map((f) => path.join(PUBLIC, f));
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const f of pages()) { const was = fs.readFileSync(f, 'utf8'), now = tidy(was); if (now !== was) { fs.writeFileSync(f, now); console.log(path.relative(PUBLIC, f)); } }
