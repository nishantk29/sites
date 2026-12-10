// The one error screen: a short friendly line and two ways out. Shared by the app (errorScreen) and by the
// Worker's static error pages (src/error-page.js), so every broken state looks the same.
export const HUB_URL = 'https://gamenight.hatethespurs.com';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const errorButtons = () => `<div class="f-btn-row err-actions"><a class="f-btn f-btn--primary" href="${HUB_URL}">Go to Game Night home</a><a class="f-btn f-btn--secondary err-link" href="/">Back to Mafia Night home</a></div>`;

// `icon` is optional pre-rendered markup (the app passes its own icon; the static page has none).
// The page's top bar and footer are static (index.html, the Worker's error page), so this is the content only.
export const errorBody = ({ title, line, icon = '' }) => `<main id="main" class="f-error-page err-page"><section class="f-box f-card">${icon}<h1 class="f-h2 err-title">${esc(title)}</h1><p class="f-text">${esc(line)}</p>${errorButtons()}</section></main>`;

export const CRASH = { title: 'Something broke', line: 'The app hit a problem and stopped. Head back and try again.' };
// Last resort when the app itself can't draw: fixed words only, never the error's own message or stack.
export const crashHtml = () => errorBody(CRASH);
export const FATAL = {
  notHost: { title: 'Not your room', line: 'This device isn’t hosting that room. Open it on the device that created it.' },
  noRoom: (code) => ({ title: 'No room with that code', line: `There’s no room with the code ${code}. Check the letters and try again.` }),
  closed: { title: 'Can’t open that room', line: 'It may have expired, or this device isn’t its Host. Head back and start again.' },
};
export const ENDED = {
  expired: { title: 'This room has expired', line: 'Nobody played in it for a long while, so it was closed.' },
  host: { title: 'You ended the game', line: 'The room is closed and its code is free again.' },
  ended: { title: 'The host ended the game', line: 'The room is closed. Thanks for playing.' },
};
