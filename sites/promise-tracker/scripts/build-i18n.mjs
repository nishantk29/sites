// Copies public/ to dist/, which is what gets served, and adds the translation files there: the shared ones and the few
// words the guide's own script says. The fonts other scripts need stay out of public/, which is kept small.
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = `${root}dist/i18n`;
const { default: guide } = await import('../src/generated/guide.js');
const { renderHome } = await import('../src/guide/render.js');

const plans = JSON.parse(/id="plans-data">([\s\S]*?)<\/script>/.exec(renderHome(guide))[1]);
// The sentences public/guide.js writes on the front page.
const FIXED = ['Every gate is open', 'Read what it would take', 'North London', 'About the New River',
  'The New River opened in 1613 to carry water to London. Its old course runs through Canonbury, next door to Highbury. Here it runs red.'];

/** Keyed by what the script will write: the page's data is already translated when it composes a line. */
export function spoken(words) {
  const say = (s) => words[s] ?? s;
  const got = Object.fromEntries(FIXED.filter((k) => words[k]).map((k) => [k, words[k]]));
  const add = (seen, english) => { if (words[english]) got[seen] = words[english]; };
  for (const p of Object.values(plans)) {
    add(`${say(p.title)}: ${p.route.length} gates`, `${p.title}: ${p.route.length} gates`);
    add(`This is what it would take. Where it stood on ${say(p.asOf)} is on its page.`, `This is what it would take. Where it stood on ${p.asOf} is on its page.`);
    for (const r of p.route) for (const state of ['shut', 'open']) add(`${say(r.place)}, ${state}`, `${r.place}, ${state}`);
  }
  return got;
}
export const script = () => FIXED.concat(Object.values(plans).flatMap((p) => [`${p.title}: ${p.route.length} gates`,
  `This is what it would take. Where it stood on ${p.asOf} is on its page.`, ...p.route.flatMap((r) => [`${r.place}, shut`, `${r.place}, open`])]));

rmSync(`${root}dist`, { recursive: true, force: true });
cpSync(`${root}public`, `${root}dist`, { recursive: true });
cpSync(`${root}../../scripts/i18n/client`, out, { recursive: true });
for (const code of ['es', 'de', 'zh-Hans', 'ar', 'hi']) {
  const words = JSON.parse(readFileSync(`${root}i18n/${code}.json`, 'utf8'));
  writeFileSync(`${out}/words.${code}.js`, `import { start } from './runtime.js';\nstart(${JSON.stringify(spoken(words))});\n`);
}
