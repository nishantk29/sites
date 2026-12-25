// Builds a copy of public/ with translated pages at /<code>/<battle>/. The English source and the committed pages
// are not touched, so nothing changes on the live site until a deploy runs this.
//   node scripts/i18n-build.mjs <out folder>
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { translatePage } from '../../../scripts/i18n/lib.mjs';
import { pageHtml, strings } from './i18n-strings.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const shared = fileURLToPath(new URL('../../../scripts/i18n/', import.meta.url));
const json = (f) => JSON.parse(readFileSync(join(root, f), 'utf8'));
export const languages = JSON.parse(readFileSync(join(shared, 'languages.json'), 'utf8'));
export const pages = () => readdirSync(join(root, 'i18n'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
export const done = (slug) => languages.filter((l) => l.code === 'en' || existsSync(join(root, `i18n/${slug}/${l.code}.json`)));
export const dictionary = (slug, code) => json(`i18n/${slug}/${code}.json`);

const ORIGIN = 'https://battles.hatethespurs.com';
const address = (slug, code) => (code === 'en' ? `/${slug}/` : `/${code}/${slug}/`);

export function build(slug, lang, english = pageHtml(slug)) {
  const all = done(slug);
  const words = lang.code === 'en' ? {} : dictionary(slug, lang.code);
  let html = lang.code === 'en' ? english : translatePage(english, (k) => words[k]);
  const head = [
    `<link rel="canonical" href="${ORIGIN}${address(slug, lang.code)}">`,
    ...all.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${ORIGIN}${address(slug, l.code)}">`),
    `<link rel="alternate" hreflang="x-default" href="${ORIGIN}${address(slug, 'en')}">`,
    '<link rel="stylesheet" href="/i18n/i18n.css">',
    ...(existsSync(join(shared, `client/fonts/${lang.code}.css`)) ? [`<link rel="stylesheet" href="/i18n/fonts/${lang.code}.css">`] : []),
  ].join('\n');
  // A figure with no words beside it (a table cell) still has to read right: 3,155 is three point one in German.
  const figures = new Intl.NumberFormat(`${lang.code}-u-nu-latn`);
  if (lang.code !== 'en') html = html.replace(/>(\d{1,3}(?:,\d{3})+)</g, (m, n) => `>${figures.format(Number(n.replaceAll(',', '')))}<`);
  // Nobody who speaks the language has read it, and the page says so, with the way back to the English.
  const note = lang.code === 'en' ? null : JSON.parse(readFileSync(join(shared, 'notes.json'), 'utf8'))[lang.code];
  if (note) html = html.replace('<aside class="prose__side">', `<aside class="prose__side">\n<p class="i18n-note">${note.note} <a href="${address(slug, 'en')}?lang=en" hreflang="en">${note.english}</a></p>`);
  // A link to another battle goes to it in the same language, where there is one.
  if (lang.code !== 'en') for (const other of pages()) if (done(other).some((l) => l.code === lang.code)) html = html.replaceAll(`<a href="/${other}/">`, `<a href="${address(other, lang.code)}">`);
  const switcher = `<details class="langs"><summary>${lang.name}</summary><ul>${all.map((l) => `<li><a href="${address(slug, l.code)}" hreflang="${l.code}" lang="${l.code}" dir="${l.dir}" data-lang="${l.code}"${l.code === lang.code ? ' aria-current="page"' : ''}>${l.name}</a></li>`).join('')}</ul></details>`;
  // The words go in before the battle's own script, so nothing it writes is missed.
  const scripts = `${lang.code === 'en' ? '' : `<script type="module" src="/i18n/${slug}.${lang.code}.js"></script>\n`}<script type="module" src="/i18n/lang.js"></script>\n`;
  html = html
    .replace('<html lang="en">', `<html lang="${lang.code}" dir="${lang.dir}">`)
    .replace('</head>', `${head}\n</head>`)
    .replace(/(<span class="nk-top__name">[\s\S]*?<\/a>)/, `$1${switcher}`)
    .replace('<script type="module" src="/js/', `${scripts}<script type="module" src="/js/`);
  return html;
}

export async function write(out) {
  rmSync(out, { recursive: true, force: true });
  cpSync(join(root, 'public'), out, { recursive: true });
  cpSync(join(shared, 'client'), join(out, 'i18n'), { recursive: true });
  for (const slug of pages()) {
    const keys = await strings(slug);
    for (const lang of done(slug)) {
      mkdirSync(join(out, address(slug, lang.code)), { recursive: true });
      writeFileSync(join(out, address(slug, lang.code), 'index.html'), build(slug, lang));
      if (lang.code === 'en') continue;
      const words = dictionary(slug, lang.code);
      const missing = keys.filter((k) => !(k in words));
      if (missing.length) console.warn(`${slug} ${lang.code}: ${missing.length} strings not translated; they show in English`);
      writeFileSync(join(out, `i18n/${slug}.${lang.code}.js`), `import { start } from './runtime.js';\nstart(${JSON.stringify(words)});\n`);
    }
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await write(process.argv[2]);
