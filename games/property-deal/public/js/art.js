// Property Deal's own drawings: one kind of building for each colour set, and one picture for each other card. Flat shapes
// in a 48 by 40 box, drawn in the current colour, so a set reads by its shape as well as its colour.
const DOOR = 'var(--pd-hole)';
const hole = (d) => `<path d="${d}" fill="${DOOR}"/>`;

export const BUILDINGS = {
  // kiln with a chimney
  brick: `<path d="M5 38V24q9-13 22 0v14zM31 38V6h9v32z"/>${hole('M12 38v-8q4-5 8 0v8z')}`,
  // two towers
  sky: `<path d="M8 38V12h13V38zM25 38V3h15v35z"/>${hole('M12 16h5v4h-5zm0 8h5v4h-5zm17-15h7v4h-7zm0 8h7v4h-7zm0 8h7v4h-7z')}`,
  // tree and shed
  moss: '<circle cx="14" cy="16" r="11"/><path d="M12 24h4v14h-4zM25 38V25l9-8 9 8v13z"/>',
  // playhouse dome
  plum: `<path d="M5 38V22h38v16zM9 22a15 14 0 0 1 30 0zM22 2h4v8h-4z"/>${hole('M11 38V28h6v10zm10 0V28h6v10zm10 0V28h6v10z')}`,
  // bazaar tent
  sand: `<path d="M4 17 24 3l20 14v4H4zM7 23h5v15H7zm29 0h5v15h-5z"/><path d="M16 38V27h16v11z"/>`,
  // columns
  ink: '<path d="M4 13 24 2l20 11v4H4zM8 19h6v13H8zm13 0h6v13h-6zm13 0h6v13h-6zM4 34h40v5H4z"/>',
  // row of houses
  rose: `<path d="M2 38V20l8-9 7 9 7-9 7 9 7-9 8 9v18z"/>${hole('M7 38v-9h6v9zm14 0v-9h6v9zm14 0v-9h6v9z')}`,
  // boat at the quay
  teal: '<path d="M23 3v23H8zM26 9l13 17H26zM4 29h40l-7 9H11z"/>',
  // foundry with a sawtooth roof
  ember: `<path d="M4 38V18l13 8v-8l13 8v-8l5 3V4h9v34z"/>${hole('M9 30h7v4H9zm13 0h7v4h-7z')}`,
  // glasshouse
  frost: `<path d="M5 38V21L24 5l19 16v17z"/>${hole('M11 23h11v13H11zm15 0h11v13H26zM24 10l8 8H16z')}`,
};

const CARDS = {
  money: '<circle cx="24" cy="20" r="17"/>',
  pocket: '<path d="M8 8h18v26H8z" opacity=".55"/><path d="M20 4h20v28H20z"/>',
  switch: '<path d="M6 11h25V4l13 11-13 11v-7H6zm36 18H17v-7L4 33l13 7v-5h25z" transform="scale(.92) translate(2 0)"/>',
  takeover: '<path d="M10 3h5v35h-5zM17 5h25l-7 9 7 9H17z"/>',
  pickpocket: '<path d="M12 38V20l5-2v-9q3-4 6 0v8l2-13q3-4 6 0l-1 13 4-10q4-3 5 1l-5 20-6 10z"/>',
  party: '<path d="M6 38 18 12l16 16zM28 4h5v9h-5zm9 9 7-6 3 4-7 5zm-1 10h10v5H36z"/>',
  gift: '<path d="M6 17h36v7H6zM9 26h13v13H9zm17 0h13v13H26zM22 16C8 14 12 0 23 10l1 2 1-2C36 0 40 14 26 16z"/>',
  veto: `<path d="M24 2 42 9v12q-2 13-18 18Q8 34 6 21V9z"/>${hole('m17 13 7 7 7-7 4 4-7 7 7 7-4 4-7-7-7 7-4-4 7-7-7-7z')}`,
  twice: '<path d="m4 18 14-13 14 13h-8v18H12V18zm30 2 10 10h-6v9h-8v-9h-6z"/>',
  toll: '<path d="M7 12h8v27H7zM3 37h16v3H3zM15 14h30v7H15z"/>',
  shed: `<path d="M8 38V19L24 7l16 12v19z"/>${hole('M19 38V25h10v13z')}`,
  tower: `<path d="M16 38l3-22h10l3 22zM13 7h22v9H13zM22 1h4v6h-4z"/>${hole('M19 9h3v5h-3zm7 0h3v5h-3z')}`,
};

const svg = (body, cls) => `<svg class="${cls}" viewBox="0 0 48 40" aria-hidden="true" focusable="false" fill="currentColor">${body}</svg>`;
export const buildingArt = (colour, cls = 'pd-art') => svg(BUILDINGS[colour] ?? BUILDINGS.brick, cls);
export const cardArt = (key, cls = 'pd-art') => svg(CARDS[key] ?? CARDS.pocket, cls);
