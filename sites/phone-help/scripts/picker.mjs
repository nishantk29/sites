// node scripts/picker.mjs: takes the language picker every site shares (scripts/i18n at the root of the repo) and writes the parts
// this page adds to its menu and footer: public/js/picker-html.js and public/picker.css. Run it after adding a language.
import { readFileSync, writeFileSync } from 'node:fs';
import { withPicker } from '../../../scripts/i18n/picker.mjs';

const at = (p) => new URL(p, import.meta.url), rd = (p) => readFileSync(at(p), 'utf8');
const languages = JSON.parse(rd('../public/lang/languages.json'));

export function parts() {
  const html = withPicker('<nav class="nk-nav" id="nk-nav"></nav>|<a class="nk-foot__made"></a>|</body>', { languages, code: 'en', address: (c) => `/?lang=${c}` });
  const cut = (from, to) => html.slice(html.indexOf(from), html.indexOf(to, html.indexOf(from)) + to.length);
  const css = rd('../../../scripts/i18n/client/i18n.css').split('/* Scripts without capitals')[0].trimEnd();
  return {
    js: `// Written by scripts/picker.mjs from the picker every site shares. Don't edit it here.\nexport const ROW = ${JSON.stringify(cut('<button type="button" class="lang-row"', '</button>'))};\nexport const FOOT = ${JSON.stringify(cut('<button type="button" class="lang-foot"', '</button>'))};\nexport const SHEET = ${JSON.stringify(cut('<div class="lang-sheet"', '</ul></div>'))};\n`,
    css: `/* Written by scripts/picker.mjs from the picker every site shares. Don't edit it here. */\n${css}\n`,
  };
}
if (process.argv[1]?.endsWith('scripts/picker.mjs')) { const { js, css } = parts(); writeFileSync(at('../public/js/picker-html.js'), js); writeFileSync(at('../public/picker.css'), css); console.log(`${languages.length} languages in the picker`); }
