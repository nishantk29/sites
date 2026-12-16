// Waystone's card art: small original SVG icons, drawn in the ink colour on a flat tint. No images, works offline.
const svg = (body) => `<svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const ICONS = {
  clay: svg('<rect x="6" y="12" width="16" height="9"/><rect x="26" y="12" width="16" height="9"/><rect x="14" y="25" width="20" height="9"/><rect x="6" y="38" width="16" height="4"/><rect x="26" y="38" width="16" height="4"/>'),
  pine: svg('<path d="M24 5 12 21h7L9 33h30L29 21h7z"/><path d="M24 33v10"/>'),
  fleece: svg('<path d="M13 30a7 7 0 0 1 1-13 9 9 0 0 1 17-2 7 7 0 0 1 4 15z"/><path d="M17 30v8M31 30v8"/><circle cx="10" cy="24" r="3"/>'),
  barley: svg('<path d="M24 44V10"/><path d="M24 14c-5-2-7-6-7-9M24 14c5-2 7-6 7-9M24 22c-6-2-9-6-9-9M24 22c6-2 9-6 9-9M24 30c-6-2-9-6-9-9M24 30c6-2 9-6 9-9"/>'),
  iron: svg('<path d="M8 34 14 20h20l6 14z"/><path d="M14 20 18 12h12l4 8"/><path d="M8 34h32"/>'),
  trail: svg('<path d="M10 42c6-10 22-8 22-18S18 14 22 6"/><circle cx="36" cy="10" r="4"/><path d="M36 14v6"/>'),
  hamlet: svg('<path d="M8 24 24 10l16 14"/><path d="M12 21v19h24V21"/><path d="M21 40v-9h6v9"/>'),
  town: svg('<path d="M4 26 14 17l10 9"/><path d="M7 24v16h14V24"/><path d="M22 20 33 9l11 11"/><path d="M25 18v22h16V18"/><path d="M31 40v-7h4v7"/>'),
  capital: svg('<path d="M10 42V18l5 4 4-10 5 8 5-8 4 10 5-4v24z"/><path d="M20 42v-9a4 4 0 0 1 8 0v9"/><path d="M24 5v5"/>'),
  guard: svg('<path d="M24 5 9 11v11c0 10 7 17 15 21 8-4 15-11 15-21V11z"/><path d="M24 15v18M17 22h14"/>'),
  banner: svg('<path d="M12 44V6"/><path d="M12 8h24l-6 8 6 8H12"/>'),
};

export const RESOURCE_WORD = { clay: 'Clay', pine: 'Pine', fleece: 'Fleece', barley: 'Barley', iron: 'Iron' };
export const BUILD_WORD = { trail: 'Trail', hamlet: 'Hamlet', town: 'Town', capital: 'Capital', guard: 'Guard' };
export const BUILD_NOTE = {
  trail: 'Better bank trades',
  hamlet: '1 point, draw an event',
  town: '2 points, on a Hamlet',
  capital: '3 points, on a Town',
  guard: 'Keep 1 more card',
};
export const EVENT_TEXT = {
  harvest: ['Good harvest', 'Everyone draws a card.'],
  fair: ['Market fair', 'The builder draws two cards.'],
  grant: ['Royal grant', 'The player or players with the fewest points draw two cards.'],
  alms: ['Alms', 'The leader gives one card to the player with the fewest points.'],
  bandits: ['Bandits', 'Anyone holding more than their limit discards half, rounded down.'],
};
