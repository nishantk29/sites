// The one error screen: a short friendly line and two ways out, in the kit's error-page template (f-error-page with an
// f-box card inside the standard shell). Shared by the app (errorScreen) and by the Worker's static error pages
// (src/error-page.js), so every broken state looks the same.
export const HUB_URL = 'https://gamenight.hatethespurs.com';
// Help is the in-app How to play page (the app is one page with hash routes, so it works offline too).
export const HELP_URL = '/#/rules';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The standard top bar (docs/design-standard.md): All games, the title, optional play-screen actions, Help.
// `title` and `actions` are markup the caller has already escaped.
export const stdHeader = ({ title = 'Quest Night', actions = '' } = {}) => `<header class="f-header f-header--std">
  <a class="f-header-home" href="${HUB_URL}/">All games</a>
  <span class="f-header-title">${title}</span>${actions ? `<div class="f-header-actions">${actions}</div>` : ''}
  <a class="f-header-help" href="${HELP_URL}">Help</a>
</header>`;

export const errorButtons = () => `<div class="f-btn-row err-actions"><a class="f-btn f-btn--primary" href="${HUB_URL}">Go to Game Night home</a><a class="f-btn f-btn--secondary" href="/">Back to Quest Night home</a></div>`;

// `icon` is optional pre-rendered markup (the app passes its own icon; the static page has none).
export const errorBody = ({ title, line, icon = '' }) => `<main id="main" class="f-error-page"><section class="f-box f-card">${icon}<h1 class="f-h2">${esc(title)}</h1><p class="f-text">${esc(line)}</p>${errorButtons()}</section></main>`;

export const CRASH = { title: 'Something went wrong', line: 'The game hit an error. Go back and try again.' };
// Last resort when the app itself can't draw: fixed words only, never the error's own message or stack.
export const crashHtml = () => stdHeader() + errorBody(CRASH);
export const FATAL = {
  noRoom: (code) => ({ title: 'No table with that code', line: `There’s no table with the code ${code}. Check the letters and try again.` }),
  closed: { title: 'Can’t open that table', line: 'It may have expired, or this phone isn’t its Host. Go back and start again.' },
  gone: { title: 'This table has expired', line: 'Nobody used it for 12 hours, so it was closed.' },
};
export const ENDED = {
  host: { title: 'The host ended the game', line: 'This table is closed and its code no longer works. Thanks for playing.' },
};
