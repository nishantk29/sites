// The guide in other languages. Pages are rendered in English and then translated as they are served, from
// i18n/<code>.json (keyed by the exact English, so a changed line shows in English until it is translated again).
// Source titles and publishers stay as their authors wrote them.
import { translatePage } from '../../../../scripts/i18n/lib.mjs';
import languages from '../../../../scripts/i18n/languages.json';
import notes from '../../../../scripts/i18n/notes.json';
import es from '../../i18n/es.json';
import de from '../../i18n/de.json';
import zh from '../../i18n/zh-Hans.json';
import ar from '../../i18n/ar.json';
import hi from '../../i18n/hi.json';

export const DICTIONARIES = { es, de, 'zh-Hans': zh, ar, hi };
export const LANGUAGES = languages.filter((l) => l.code === 'en' || DICTIONARIES[l.code]);
const ORIGIN = 'https://receipts.hatethespurs.com';
const GUIDE_PAGE = /^\/(?:(?:about|credits|settings)\/|(?:government|policies)\/[a-z0-9-]+\/)?$/;
const SOURCES = /<ol class="up-sources">[\s\S]*?<\/ol>/g;

const address = (path, code) => (code === 'en' ? path : `/${code}${path}`);

/** { code, path } for an address under a language, or null. */
export function splitLanguage(path) {
  const m = /^\/([A-Za-z-]+)(\/.*)?$/.exec(path);
  return m && Object.hasOwn(DICTIONARIES, m[1]) ? { code: m[1], path: m[2] || '/' } : null;
}

export function lookup(words) {
  return (key) => {
    if (Object.hasOwn(words, key)) return words[key];
    const source = /^Source (\d+)$/.exec(key);
    return source ? words['Source {0}']?.replace('{0}', source[1]) : undefined;
  };
}

/** The front page's plans travel as data for its script, so their words are swapped there too. */
function plans(json, look) {
  const say = (s) => look(s) ?? s;
  const out = JSON.parse(json);
  for (const p of Object.values(out)) {
    Object.assign(p, { title: say(p.title), line: say(p.line), asOf: say(p.asOf), href: `__${p.href}` });
    p.route = p.route.map((r) => ({ name: say(r.name), does: say(r.does), place: say(r.place) }));
  }
  return JSON.stringify(out).replace(/</g, '\\u003c');
}

export function localize(english, path, code) {
  const lang = LANGUAGES.find((l) => l.code === code);
  const look = lookup(DICTIONARIES[code] || {});
  let html = english;
  if (code !== 'en') {
    const sources = html.match(SOURCES) || [];
    let n = 0;
    html = translatePage(html.replace(SOURCES, '<ol class="up-sources"></ol>'), look)
      .replace(/<ol class="up-sources"><\/ol>/g, () => sources[n++].replaceAll('<li id=', '<li lang="en" dir="ltr" id='))
      .replace(/(id="plans-data">)([\s\S]*?)(<\/script>)/, (m, a, json, b) => a + plans(json, look).replaceAll('"__/', `"/${code}/`) + b)
      // Links between the guide's pages stay in the language.
      .replace(/<a\b[^>]*?\shref="(\/[^"#?]*)([#?][^"]*)?"/g, (m, to, rest = '') => (GUIDE_PAGE.test(to) ? m.replace(`href="${to}${rest}"`, `href="${address(to, code)}${rest}"`) : m))
      // Nobody who speaks the language has read it, and the page says so, with the way back to the English.
      .replace(/<main\b[^>]*>/, (m) => `${m}\n<p class="i18n-note">${notes[code].note} <a href="${path}?lang=en" hreflang="en">${notes[code].english}</a></p>`);
  }
  const head = [
    ...LANGUAGES.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${ORIGIN}${address(path, l.code)}">`),
    `<link rel="alternate" hreflang="x-default" href="${ORIGIN}${path}">`,
    '<link rel="stylesheet" href="/i18n/i18n.css">',
    ...(['ar', 'hi', 'zh-Hans'].includes(code) ? [`<link rel="stylesheet" href="/i18n/fonts/${code}.css">`] : []),
    ...(code === 'en' ? [] : [`<script type="module" src="/i18n/words.${code}.js"></script>`]),
    '<script type="module" src="/i18n/lang.js"></script>',
  ].join('\n');
  const switcher = `<details class="langs"><summary>${lang.name}</summary><ul>${LANGUAGES.map((l) => `<li><a href="${address(path, l.code)}" hreflang="${l.code}" lang="${l.code}" dir="${l.dir}" data-lang="${l.code}"${l.code === code ? ' aria-current="page"' : ''}>${l.name}</a></li>`).join('')}</ul></details>`;
  return html
    .replace('<html lang="en">', `<html lang="${lang.code}" dir="${lang.dir}">`)
    .replace(`<link rel="canonical" href="${ORIGIN}${path}">`, `<link rel="canonical" href="${ORIGIN}${address(path, code)}">`)
    .replace(/(<span class="nk-top__name">[\s\S]*?<\/a>)/, `$1${switcher}`)
    .replace('</head>', () => `${head}\n</head>`);
}
