// Every English string one battle page can show: the words in the built page, then the ones its scripts write in.
import { readFileSync } from 'node:fs';
import { translatePage } from '../../../scripts/i18n/lib.mjs';
import { TOLD } from '../battles.mjs';

const root = new URL('../', import.meta.url);
// Written by public/js/engine/player.js, lessons.js and the battle's main.js. {0} and {1} stand for numbers.
export const ENGINE = ['Play the battle', 'Pause', 'Play again', 'Keep going', 'Switch to light mode', '{0} of {1}'];
// What one battle's own scripts write and the others' don't.
const EXTRA = { 'red-cliffs': ['Huang Gai wants', 'The allies want', 'The allies', 'Cao Cao wants', 'Cao Cao'],
  gettysburg: ['{0} July, {1} am', '{0} July, {1} pm'],
  malta: ['May', 'June', 'July', 'August', 'September'].map((m) => `{0} ${m} 1565`).concat('Day {0} of {1}',
    // The captions under the small map, read from the script that writes them.
    [...readFileSync(new URL('public/js/malta/island.js', root), 'utf8').matchAll(/\[[\d.]+, '([^']+)'\]/g)].map((m) => m[1])) };

export const pageHtml = (slug) => readFileSync(new URL(`public/${slug}/index.html`, root), 'utf8');

export async function strings(slug) {
  const seen = new Set();
  translatePage(pageHtml(slug), (k) => void seen.add(k));
  if (TOLD.includes(slug)) return [...seen]; // every word is on the page; its scripts write none
  const b = await import(new URL(`public/js/${slug}/battle.js`, root));
  for (const c of b.CHAPTERS) seen.add(c.title).add(c.text);
  for (const l of b.LESSONS) for (const v of Object.values(l)) seen.add(v);
  if (b.IDEA) seen.add(b.IDEA); // Red Cliffs has none
  seen.add(b.MOMENT.says);
  if (b.MOMENT.scale && /[a-z]/.test(b.MOMENT.scale)) seen.add(b.MOMENT.scale); // "65 to 145"; a bare figure needs no translation
  for (const u of b.UNITS) for (const v of [u.label, u.who]) if (v) seen.add(v);
  if (['midway', 'red-cliffs'].includes(slug)) { // The line that says where the reader stands, all through the battle, and the words of the small chart.
    const { standing } = await import(new URL(`public/js/${slug}/chart.js`, root)); for (let t = 0; t <= b.DURATION; t += 0.5) seen.add(standing(t).where);
    for (const [, words] of pageHtml(slug).matchAll(/<svg id="chart"[^>]*aria-label="([^"]+)"/g)) seen.add(words); for (const [, drawing] of pageHtml(slug).matchAll(/<svg id="chart"([\s\S]*?)<\/svg>/g)) for (const [, words] of drawing.matchAll(/<text[^>]*>([^<]+)</g)) seen.add(words);
    if (slug === 'midway') seen.add('{0}:{1} am').add('{0}:{1} pm');
  }
  for (const s of [...ENGINE, ...(EXTRA[slug] || [])]) seen.add(s);
  return [...seen];
}
if (process.argv[1]?.endsWith('i18n-strings.mjs')) (await strings(process.argv[2] || 'gettysburg')).forEach((s, i) => console.log(`${i}\t${s}`));
