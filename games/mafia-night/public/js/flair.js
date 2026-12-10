// Themed flourishes: the Mafia mark and the kill splatter. Markup only; the motion lives in redesign.css.

// The Mafia mark is the knife and the mafia shape from the Game Night hub's Mafia box (games/hub/public/games.js).
// It sits in one red box with the hub's 3px ink outline and hard shadow: the single accent shape in the header.
export const mafiaMarkSvg = (cls = 'mafia-mark') => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M24 3L29 27H19Z"/><rect x="14" y="27" width="20" height="4" rx="2"/><rect x="21" y="31" width="6" height="14" rx="3"/></svg>`;

// The home header: the mark box, then the name in Geist. No display face, no drips, no animation.
export const wordmark = () => `<span class="mark-box" aria-hidden="true">${mafiaMarkSvg()}</span><span class="wordmark-text">Mafia Night</span>`;

// A short splatter behind the "Killed" card: a burst, a few spots and two runs. ~1s, transform and opacity.
export function bloodSplat() {
  const spots = [[16, 22, 3.2], [84, 18, 2.6], [8, 62, 2.2], [92, 70, 3], [30, 92, 2], [70, 6, 2.2]]
    .map(([x, y, r]) => `<circle class="spot" cx="${x}" cy="${y}" r="${r}"/>`).join('');
  return `<div class="fx-blood" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
    <path class="splat" d="M50 30l7 8 12-6-4 11 13 2-10 8 9 9-13-1 2 13-10-8-8 10-3-12-12 4 5-11-12-5 12-6-6-11 12 3z"/>
    <path class="splat d2" d="M50 40l5 5 8-2-3 7 8 4-9 2 3 8-8-4-4 7-3-8-9 1 5-7-8-5 8-3-2-8 7 3z"/>${spots}
    <path class="run" d="M30 52h3.4v30a1.7 1.7 0 0 1-3.4 0z"/><path class="run r2" d="M66 56h3.4v22a1.7 1.7 0 0 1-3.4 0z"/></svg></div>`;
}

// The standard Game Night top bar (docs/design-standard.md): "All games", the title, the play screen's actions, "Help".
// Help is the in-game How to play page (#/faq).
export const topBar = (title, actions = '') => `<header class="f-header f-header--std">
    <a class="f-header-home" href="https://gamenight.hatethespurs.com/">All games</a>
    <span class="f-header-title">${title}</span>${actions ? `
    <div class="f-header-actions">${actions}</div>` : ''}
    <a class="f-header-help" href="#/faq">Help</a>
  </header>`;
