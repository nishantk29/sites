// Home emblems: a larger drawing of each game for the hero (homeHtml({ emblem })). Original line art drawn for the kit:
// paper cards and pieces with the ink outline, on the game's accent. One drawing language (cards, suits, pegs, houses)
// so every game's emblem belongs to the family. The outer group is .f-mascot__body, so a tap wiggles it (home.js).
// Source of truth: packages/game-kit/emblem.js. `npm run sync-kit` copies it to each template game's public/js/emblem.js.

// Cards are objects with their own look: dark ink on light paper on every accent and in both themes (an accent whose own
// text is white, such as Eights Wild's, would otherwise draw white lines on white cards).
const INK = 'var(--f-emblem-ink, #1B1A17)';
const PAPER = 'var(--f-emblem-paper, #FBF8F1)';
const SW = 2.5;

// Suit marks, centred on 0,0, about 20 units tall.
const SUITS = {
  hearts: 'M0 8C-6 3-10 0-10-4C-10-8-6-10-3-10C-1.5-10 0-9 0-7C0-9 1.5-10 3-10C6-10 10-8 10-4C10 0 6 3 0 8Z',
  spades: 'M0-10C-6-5-10-2-10 2C-10 6-6 7-3 6C-1.5 5.5-.5 4.5 0 3.5C.5 4.5 1.5 5.5 3 6C6 7 10 6 10 2C10-2 6-5 0-10ZM0 3L-3 10H3Z',
  diamonds: 'M0-10L7 0L0 10L-7 0Z',
  clubs: 'M0-10A4.5 4.5 0 0 0-3.6-2.8A4.5 4.5 0 1 0-1 4.5L-3 10H3L1 4.5A4.5 4.5 0 1 0 3.6-2.8A4.5 4.5 0 0 0 0-10Z',
};

export const suit = (name, x, y, s = 1, fill = INK) => `<path d="${SUITS[name]}" transform="translate(${x} ${y}) scale(${s})" fill="${fill}"/>`;

// One card: w x h at (x, y), turned `rot` degrees about its bottom centre plus `pivot` (a fan turns about a point below).
export function card({ x, y, w = 56, h = 80, rot = 0, px = null, py = null, rank = '', s = null, big = false, back = false }) {
  const cx = px ?? x + w / 2; const cy = py ?? y + h;
  const face = back
    ? `<rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="3" fill="none" stroke="${INK}" stroke-width="1.5" stroke-dasharray="3 3"/>`
    : `${rank ? `<text x="${x + 7}" y="${y + 19}" font-size="16" font-weight="800" fill="${INK}" font-family="inherit">${rank}</text>` : ''}`
      + (s ? suit(s, x + 13, y + 30, 0.55) + suit(s, x + w / 2, y + h / 2 + 6, big ? 1.5 : 1.05) : '');
  return `<g transform="rotate(${rot} ${cx} ${cy})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${PAPER}" stroke="${INK}" stroke-width="${SW}"/>${face}</g>`;
}

// A fan of cards turning about a point below the middle card.
export function fan(cards, { cx = 120, top = 26, spread = 13, w = 56, h = 80 } = {}) {
  const mid = (cards.length - 1) / 2;
  return cards.map((c, i) => card({ ...c, x: cx - w / 2, y: top, w, h, rot: (i - mid) * spread, px: cx, py: top + h + 110 })).join('');
}

const wrap = (body) => `<svg viewBox="0 0 240 140" xmlns="http://www.w3.org/2000/svg" role="presentation" focusable="false"><g class="f-mascot__body">${body}</g></svg>`;

const house = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${INK}" stroke-width="${SW / s}" stroke-linejoin="round"><path d="M-12 2L0-9L12 2"/><path d="M-9 0V12H9V0"/><path d="M-3 12V5H3V12"/></g>`;

const deed = (x, y, rot, band, withHouse) => `<g transform="rotate(${rot} ${x + 30} ${y + 84})">
  <rect x="${x}" y="${y}" width="60" height="84" rx="5" fill="${PAPER}" stroke="${INK}" stroke-width="${SW}"/>
  <rect x="${x}" y="${y}" width="60" height="20" rx="5" fill="${band === 'solid' ? INK : PAPER}" stroke="${INK}" stroke-width="${SW}"/>
  ${band === 'lines' ? [0, 1, 2, 3, 4, 5].map((k) => `<path d="M${x + 6 + k * 9} ${y + 18}l8-16" stroke="${INK}" stroke-width="2"/>`).join('') : ''}
  ${band === 'dots' ? [0, 1, 2, 3, 4].map((k) => `<circle cx="${x + 10 + k * 10}" cy="${y + 10}" r="2.2" fill="${INK}"/>`).join('') : ''}
  ${withHouse ? house(x + 30, y + 50, 1.1) : `<path d="M${x + 12} ${y + 40}h36M${x + 12} ${y + 52}h28M${x + 12} ${y + 64}h32" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`}
</g>`;

const coin = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="5" fill="${PAPER}" stroke="${INK}" stroke-width="${SW}"/>`;
const coins = (x, y, n) => Array.from({ length: n }, (_, i) => `<path d="M${x - 15} ${y - i * 7}v6a15 5 0 0 0 30 0v-6" fill="${PAPER}" stroke="${INK}" stroke-width="${SW}"/>${coin(x, y - i * 7)}`).join('');

function board() {
  const holes = [];
  for (let r = 0; r < 3; r += 1) for (let k = 0; k < 15; k += 1) holes.push(`<circle cx="${42 + k * 11 + (k > 4 ? 4 : 0) + (k > 9 ? 4 : 0)}" cy="${86 + r * 11}" r="1.8" fill="${INK}"/>`);
  return `<rect x="28" y="72" width="196" height="50" rx="10" fill="${PAPER}" stroke="${INK}" stroke-width="${SW}"/>${holes.join('')}
  <path d="M86 86v-24M108 97v-20" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><circle cx="86" cy="60" r="4.5" fill="${INK}"/><circle cx="108" cy="75" r="4.5" fill="${PAPER}" stroke="${INK}" stroke-width="${SW}"/>`;
}

const EMBLEMS = {
  'gin-rummy': () => wrap(fan([{ rank: 'K', s: 'clubs' }, { rank: '7', s: 'hearts' }, { rank: '8', s: 'hearts' }, { rank: '9', s: 'hearts' }, { rank: 'K', s: 'spades' }], { spread: 12 })),
  hearts: () => wrap(fan([{ rank: '2', s: 'clubs' }, { rank: '5', s: 'hearts' }, { rank: 'Q', s: 'spades' }, { rank: 'A', s: 'hearts', big: true }], { spread: 15 })),
  spades: () => wrap(fan([{ rank: '4', s: 'diamonds' }, { rank: 'K', s: 'hearts' }, { rank: '9', s: 'spades' }, { rank: '2', s: 'spades' }, { rank: 'A', s: 'spades', big: true }], { spread: 11 })),
  'eights-wild': () => wrap(fan([{ rank: '8', s: 'clubs' }, { rank: '8', s: 'diamonds' }, { rank: '8', s: 'hearts' }, { rank: '8', s: 'spades' }], { spread: 16 })),
  cribbage: () => wrap(card({ x: 52, y: 6, rank: '5', s: 'hearts', rot: -10 }) + card({ x: 92, y: 4, rank: 'J', s: 'clubs', rot: 6 }) + board()),
  'property-deal': () => wrap(deed(22, 34, -8, 'lines', false) + deed(86, 22, 0, 'solid', true) + deed(150, 34, 8, 'dots', false) + coins(206, 128, 3)),
};

// The emblem for a game folder name, or '' (the hero then shows the mascot or icon as before).
export const emblem = (game) => (EMBLEMS[game] ? EMBLEMS[game]() : '');
export const EMBLEM_GAMES = Object.keys(EMBLEMS);
