// The language picker every translated site uses: a row in the site menu and a button in the footer, both opening one
// sheet that lists each language in its own script. The browser's popover does the opening, Escape and click-away, so it
// works without a script; client/lang.js adds the search and puts the visitor's own language first.
// A plain string builder with no imports beyond the word lists, so a Worker can bundle it.
import notes from './notes.json' with { type: 'json' };

const svg = (d) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const GLOBE = svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/>');
const CLOSE = svg('<path d="M6 6l12 12M18 6L6 18"/>');
const ENGLISH = { language: 'Language', search: 'Search languages', close: 'Close' };

/** html with the picker added. languages: the entries this page exists in; code: the page's own; address(code): its URL. */
export function withPicker(html, { languages, code, address }) {
  const here = languages.find((l) => l.code === code);
  const words = { ...ENGLISH, ...notes[code] };
  const button = (cls) => `<button type="button" class="${cls}" popovertarget="lang-sheet" aria-label="${words.language}: ${here.name}">${GLOBE}<span lang="${code}">${here.name}</span></button>`;
  const rows = languages.map((l) => `<li><a href="${address(l.code)}" hreflang="${l.code}" data-lang="${l.code}"${l.code === code ? ' aria-current="page"' : ''}>`
    + `<span lang="${l.code}" dir="${l.dir}">${l.name}</span>${l.english === l.name ? '' : `<span class="lang-en" lang="en" dir="ltr">${l.english}</span>`}</a></li>`).join('');
  const sheet = `<div class="lang-sheet" id="lang-sheet" popover aria-labelledby="lang-title">`
    + `<div class="lang-head"><h2 id="lang-title">${words.language}</h2><button type="button" class="lang-close" popovertarget="lang-sheet" popovertargetaction="hide" aria-label="${words.close}">${CLOSE}</button></div>`
    + `<input type="search" class="lang-find" aria-label="${words.search}" placeholder="${words.search}" autocomplete="off" hidden>`
    + `<ul>${rows}</ul></div>`;
  return html
    .replace(/(<nav class="(?:nk|f)-nav" id="(?:nk|f)-nav"[^>]*>[\s\S]*?)(<\/nav>)/, (m, open, close) => `${open}${button('lang-row')}${close}`)
    .replace(/<a class="(?:nk-foot__made|f-footer-made)"/, (m) => `${button('lang-foot')}${m}`)
    .replace('</body>', () => `${sheet}\n</body>`);
}
