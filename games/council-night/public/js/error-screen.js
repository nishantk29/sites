// The one error screen: a short friendly line and two ways out, in the Game Night standard shell (docs/design-standard.md).
// Shared by the app (errorScreen) and by the Worker's static error pages (src/error-page.js), so every broken state
// looks the same. The standard top bar lives here too, so the app and the static pages draw the same header.
export const HUB_URL = 'https://gamenight.hatethespurs.com';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The standard top bar: "All games", the title, "Help". A play screen passes its status chips as `actions`.
// `title` is trusted markup (the callers escape what they put in it).
export const topBar = (title = 'The Gilded Chamber', actions = '') => `<header class="f-header f-header--std"><a class="f-header-home" href="${HUB_URL}/">All games</a><span class="f-header-title">${title}</span>${actions ? `<div class="f-header-actions">${actions}</div>` : ''}<a class="f-header-help" href="/help">Help</a></header>`;

export const errorButtons = () => `<div class="f-btn-row err-actions"><a class="f-btn f-btn--primary" href="${HUB_URL}">Go to Game Night home</a><a class="f-btn f-btn--secondary err-link" href="/">Back to Gilded Chamber home</a></div>`;

// The kit's 404 and error template: the top bar, then one centred card with the title, the line and the two ways out.
// `icon` is optional pre-rendered markup (the app passes its own icon; the static page has none).
export const errorBody = ({ title, line, icon = '' }) => `${topBar()}<main id="main" class="f-error-page err-page"><section class="f-box f-card">${icon}<h1 class="f-h2 err-title">${esc(title)}</h1>
  <p class="f-text">${esc(line)}</p>${errorButtons()}</section></main>`;

export const CRASH = { title: 'Something went wrong', line: 'The game stopped working on this page. Go back and try again.' };
// Last resort when the app itself can't draw: fixed words only, never the error's own message or stack.
export const crashHtml = () => errorBody(CRASH);
export const FATAL = {
  noRoom: (code) => ({ title: 'No room with that code', line: `There’s no room with the code ${code}. Check the letters and try again.` }),
  closed: { title: 'Can’t open that room', line: 'It may have expired, or this device isn’t its host. Head back and start again.' },
  gone: { title: 'This room has expired', line: 'Rooms close after 12 hours. Host a new game to play again.' },
};
export const ENDED = {
  host: { title: 'The host ended the game', line: 'This room is closed and its code no longer works. Thanks for playing.' },
};
