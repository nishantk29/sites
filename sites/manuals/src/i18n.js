// The front page and the help page in the owner's languages (2026-12-25). Only these two: they are fixed words. Search
// results, manual pages and the machine explainers stay in English, and every other link goes to the English page.
// A dictionary in i18n/ is keyed by the exact English; a line that changes shows in English until it is translated.
import { translatePage } from '../../../scripts/i18n/lib.mjs';
import { withPicker } from '../../../scripts/i18n/picker.mjs';
import languages from '../../../scripts/i18n/languages.json' with { type: 'json' };
import notes from '../../../scripts/i18n/notes.json' with { type: 'json' };
import es_ from '../i18n/es.json' with { type: 'json' };
import de_ from '../i18n/de.json' with { type: 'json' };
import zh_Hans_ from '../i18n/zh-Hans.json' with { type: 'json' };
import ar_ from '../i18n/ar.json' with { type: 'json' };
import hi_ from '../i18n/hi.json' with { type: 'json' };
import fr_ from '../i18n/fr.json' with { type: 'json' };
import bn_ from '../i18n/bn.json' with { type: 'json' };
import pt_ from '../i18n/pt.json' with { type: 'json' };
import id_ from '../i18n/id.json' with { type: 'json' };
import ur_ from '../i18n/ur.json' with { type: 'json' };
import ru_ from '../i18n/ru.json' with { type: 'json' };
import ja_ from '../i18n/ja.json' with { type: 'json' };
import pcm_ from '../i18n/pcm.json' with { type: 'json' };
import mr_ from '../i18n/mr.json' with { type: 'json' };
import vi_ from '../i18n/vi.json' with { type: 'json' };
import te_ from '../i18n/te.json' with { type: 'json' };
import sw_ from '../i18n/sw.json' with { type: 'json' };
import ha_ from '../i18n/ha.json' with { type: 'json' };
import tr_ from '../i18n/tr.json' with { type: 'json' };
import ta_ from '../i18n/ta.json' with { type: 'json' };
import gu_ from '../i18n/gu.json' with { type: 'json' };
import kn_ from '../i18n/kn.json' with { type: 'json' };
import or_ from '../i18n/or.json' with { type: 'json' };
import pa_ from '../i18n/pa.json' with { type: 'json' };
import ml_ from '../i18n/ml.json' with { type: 'json' };
import fil_ from '../i18n/fil.json' with { type: 'json' };

export const WORDS = { 'es': es_, 'de': de_, 'zh-Hans': zh_Hans_, 'ar': ar_, 'hi': hi_, 'fr': fr_, 'bn': bn_, 'pt': pt_, 'id': id_, 'ur': ur_, 'ru': ru_, 'ja': ja_, 'pcm': pcm_, 'mr': mr_, 'vi': vi_, 'te': te_, 'sw': sw_, 'ha': ha_, 'tr': tr_, 'ta': ta_, 'gu': gu_, 'kn': kn_, 'or': or_, 'pa': pa_, 'ml': ml_, 'fil': fil_ };
export const PAGES = ['/', '/help'];
const LANGUAGES = languages.filter((l) => l.code === 'en' || WORDS[l.code]);
const ORIGIN = 'https://manuals.hatethespurs.com';
const address = (page, code) => (code === 'en' ? page : `/${code}${page}`);

// Lines with a figure or a letter in them are kept once, with a hole for it.
const PATTERNS = [
  [/^([\d,]+) manuals from (\d+) brands\.$/, '{0} manuals from {1} brands.'],
  [/^([\d,]+) models from (\d+) brands\.$/, '{0} models from {1} brands.'],
  [/^([\d,]+) manuals$/, '{0} manuals'],
  [/^Brands starting with (.)$/, 'Brands starting with {0}'],
];
export function look(words, key) {
  const text = key.replace(/&#39;/g, "'");
  if (Object.hasOwn(words, text)) return words[text];
  for (const [shape, name] of PATTERNS) {
    const found = shape.exec(text);
    if (found && words[name]) return words[name].replace(/\{(\d)\}/g, (m, n) => found[Number(n) + 1]);
  }
  return null;
}

/** The English document for `page` ('/' or '/help'), in the language `code`. */
export function inLanguage(html, page, code) {
  const lang = LANGUAGES.find((l) => l.code === code);
  if (code !== 'en') {
    html = translatePage(html, (key) => look(WORDS[code], key))
      .replace(/ placeholder="([^"]+)"/g, (m, v) => ` placeholder="${look(WORDS[code], v) ?? v}"`)
      .replace(/href="(\/(?:help)?)"/g, (m, to) => `href="${address(to, code)}"`)
      .replace(/<main\b[^>]*>/, (m) => `${m}\n<p class="i18n-note">${notes[code].note} <a href="${page}?lang=en" hreflang="en">${notes[code].english}</a></p>`);
  }
  const head = [
    `<link rel="canonical" href="${ORIGIN}${address(page, code)}">`,
    ...LANGUAGES.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${ORIGIN}${address(page, l.code)}">`),
    '<link rel="stylesheet" href="/i18n/i18n.css">',
    '<script type="module" src="/i18n/lang.js"></script>',
  ].join('\n');
  return withPicker(html, { languages: LANGUAGES, code, address: (to) => address(page, to) })
    .replace('<html lang="en"', (m) => (code === 'en' ? m : `<html lang="${code}" dir="${lang.dir}"`))
    .replace('</head>', () => `${head}\n</head>`);
}
