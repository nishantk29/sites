// Translated pages for a site with committed pages in public/. Run from the site's folder:
//   node ../../scripts/i18n/site.mjs <out folder>
// It copies public/ to <out> and adds /<code>/<page> for each language with a dictionary. i18n/site.json names the
// site's address and the pages that are translated; i18n/<code>.json is keyed by the exact English. The committed
// English pages are not touched, so nothing changes until a deploy runs this (wrangler.jsonc build.command).
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { translatePage } from './lib.mjs';
import { withPicker } from './picker.mjs';

const shared = fileURLToPath(new URL('./', import.meta.url));
const read = (f) => readFileSync(f, 'utf8');
const json = (f) => JSON.parse(read(f));
export const languages = json(join(shared, 'languages.json'));
const notes = json(join(shared, 'notes.json'));

const NAME = /(<h2 class="site__name"[^>]*>)([^<]*)<\/h2>/g;

export function site(root) {
  const { origin, pages, script = [], englishOnly = false } = json(join(root, 'i18n/site.json'));
  const done = languages.filter((l) => l.code === 'en' || existsSync(join(root, `i18n/${l.code}.json`)));
  const dictionary = (code) => json(join(root, `i18n/${code}.json`));
  const english = (page) => read(join(root, 'public', page, 'index.html'));
  const address = (page, code) => (code === 'en' ? page : `/${code}${page}`);

  // Every English line the listed pages can show: the words in them, then the ones their scripts write (site.json).
  const strings = () => {
    const seen = new Set();
    for (const page of pages) translatePage(english(page), (k) => void seen.add(k));
    for (const s of script) seen.add(s);
    return [...seen];
  };

  function build(page, lang) {
    const words = lang.code === 'en' ? {} : dictionary(lang.code);
    let html = lang.code === 'en' ? english(page) : translatePage(english(page), (k) => words[k]);
    const head = [
      `<link rel="canonical" href="${origin}${address(page, lang.code)}">`,
      ...done.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${origin}${address(page, l.code)}">`),
      `<link rel="alternate" hreflang="x-default" href="${origin}${page}">`,
      '<link rel="stylesheet" href="/i18n/i18n.css">',
      ...(existsSync(join(shared, `client/fonts/${lang.code}.css`)) ? [`<link rel="stylesheet" href="/i18n/fonts/${lang.code}.css">`] : []),
    ].join('\n');
    if (lang.code !== 'en') {
      // The homepage's big names are each set in a font cut down to the English letters. A translated name takes the
      // page's own heading face instead, so one word is never drawn in two fonts.
      const names = new Set([...english(page).matchAll(NAME)].map((m) => m[2]));
      html = html.replace(NAME, (m, open, text) => (names.has(text) ? m : m.replace('class="site__name"', 'class="site__name i18n-name"')));
      // Links between translated pages stay in the language. Anything else goes to the English page.
      html = html.replace(/<a\b[^>]*?\shref="(\/[^"#?]*)([#?][^"]*)?"/g, (m, to, rest = '') => (pages.includes(to) ? m.replace(`href="${to}${rest}"`, `href="${address(to, lang.code)}${rest}"`) : m));
      // Nobody who speaks the language has read it, and the page says so, with the way back to the English.
      const note = notes[lang.code];
      if (note) html = html.replace(/<main\b[^>]*>/, (m) => `${m}\n<p class="i18n-note">${note.note} <a href="${page}?lang=en" hreflang="en">${note.english}</a></p>`);
    }
    const scripts = `${lang.code === 'en' ? '' : `<script type="module" src="/i18n/words.${lang.code}.js"></script>\n`}<script type="module" src="/i18n/lang.js"></script>\n`;
    return withPicker(html, { languages: done, code: lang.code, address: (code) => address(page, code) })
      .replace('<html lang="en">', `<html lang="${lang.code}" dir="${lang.dir}">`)
      // The words go in before the page's own scripts, so nothing they write is missed.
      .replace('</head>', () => `${head}\n${scripts}</head>`);
  }

  function write(out) {
    rmSync(out, { recursive: true, force: true });
    cpSync(join(root, 'public'), out, { recursive: true });
    // An English-only site keeps its dictionaries, unused (owner, 2026-12-25: US-focused sites are).
    if (englishOnly) return;
    cpSync(join(shared, 'client'), join(out, 'i18n'), { recursive: true });
    const keys = strings();
    for (const lang of done) {
      for (const page of pages) {
        mkdirSync(join(out, address(page, lang.code)), { recursive: true });
        writeFileSync(join(out, address(page, lang.code), 'index.html'), build(page, lang));
      }
      if (lang.code === 'en') continue;
      const words = dictionary(lang.code);
      const missing = keys.filter((k) => !(k in words));
      if (missing.length) console.warn(`${lang.code}: ${missing.length} strings not translated; they show in English`);
      writeFileSync(join(out, `i18n/words.${lang.code}.js`), `import { start } from './runtime.js';\nstart(${JSON.stringify(words)});\n`);
    }
  }
  return { origin, pages, done, dictionary, english, strings, build, write };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) site(process.cwd()).write(resolve(process.argv[2]));
