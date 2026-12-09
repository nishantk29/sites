// The one error screen: a short friendly line and two ways out. Shared by the app (errorScreen) and by the
// Worker's static error pages (src/error-page.js), so every broken state looks the same.
export const HUB_URL = 'https://gamenight.hatethespurs.com';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const errorButtons = () => `<div class="err-actions"><a class="btn big" href="${HUB_URL}">Go to Game Night home</a><a class="err-link" href="/">Back to Gilded Chamber home</a></div>`;

// Two panes like every page: the title leads on the accent hero, the line and the two ways out sit beside it.
// `icon` is optional pre-rendered markup (the app passes its own icon; the static page has none).
export const errorBody = ({ title, line, icon = '' }) => `<main class="wrap fatal ended err-page duo"><div class="pane lead"><section class="hero">${icon}<p class="home-meta">The Gilded Chamber</p><h1 class="err-title">${esc(title)}</h1></section></div>
  <div class="pane side"><p class="muted">${esc(line)}</p>${errorButtons()}</div></main>`;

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
