// The card list for Property Deal. Every name, colour set and card wording here is written for this game.
// The deck is 100 cards: 20 money, 30 plots (in 10 colour sets), 8 wilds, 10 toll cards, 32 action and building cards.

export const COLOURS = {
  brick: { name: 'Kiln', size: 2 },
  sky: { name: 'Skyline', size: 3 },
  moss: { name: 'Orchard', size: 3 },
  plum: { name: 'Theatre', size: 3 },
  sand: { name: 'Bazaar', size: 4 },
  ink: { name: 'Exchange', size: 2 },
  rose: { name: 'Terrace', size: 3 },
  teal: { name: 'Harbour', size: 3 },
  ember: { name: 'Foundry', size: 3 },
  frost: { name: 'Atrium', size: 4 },
};
export const ALL_COLOURS = Object.keys(COLOURS);

// Rent for a colour, by how many plots you hold in it (capped at 4). A full set also gets its buildings' bonus.
export const RENT = [0, 1, 2, 3, 5];
export const SHED_BONUS = 3;
export const TOWER_BONUS = 4;
export const PLOT_VALUE = 2;
export const BLOCK_PARTY_AMOUNT = 2;
export const GIFT_AMOUNT = 3;

export const HAND_LIMIT = 7;
export const START_HAND = 5;
export const DRAW_PER_TURN = 2;
export const DRAW_EMPTY_HAND = 5;
export const PLAYS_PER_TURN = 3;
export const SETS_TO_WIN = 3;
export const MAX_TURNS = 300;

export const ACTION_NAMES = {
  pocket: 'Pocket Two',
  switch: 'Swap',
  takeover: 'Takeover',
  pickpocket: 'Swipe',
  party: 'Block Party',
  gift: 'Gift Round',
  veto: 'Veto',
  twice: 'Twice Over',
  shed: 'Garden Shed',
  tower: 'Lookout',
};

// Action text shown on the card and in help. Short, our own wording.
export const ACTION_TEXT = {
  pocket: 'Draw two more cards.',
  switch: 'Swap one of your plots with one of theirs. Neither set may be full.',
  takeover: 'Take a full colour set from another player. They may Veto.',
  pickpocket: 'Take one plot from a player, if its set is not full. They may Veto.',
  party: 'Every other player pays you 2. Each may Veto.',
  gift: 'One player of your choice pays you 3. They may Veto.',
  veto: 'Answer a card aimed at you. Cancels that card for you. Only when it is aimed at you.',
  twice: 'Your next Toll Booth this turn collects double.',
  shed: 'Add to a full set you own: +3 rent. One per set.',
  tower: 'Add to a full set you own: +4 rent. One per set.',
};

const WILD_PAIRS = [['sky', 'teal'], ['moss', 'ember'], ['plum', 'rose'], ['sand', 'frost'], ['brick', 'ink'], ['teal', 'moss'], ['rose', 'sand']];
const TOLL_PAIRS = [['brick', 'sky'], ['moss', 'plum'], ['sand', 'ink'], ['rose', 'teal'], ['ember', 'frost']];
const MONEY = [[1, 6], [2, 5], [3, 3], [4, 2], [5, 2], [10, 2]];
const ACTIONS = [['pocket', 8], ['switch', 3], ['takeover', 2], ['pickpocket', 3], ['party', 3], ['gift', 3], ['veto', 3], ['twice', 2]];
const BUILDINGS = [['shed', 3], ['tower', 2]];

// Builds the deck in a fixed order. The engine shuffles it with the game's seed.
export function buildDeck() {
  const cards = [];
  let n = 0;
  for (const [value, count] of MONEY) {
    for (let i = 0; i < count; i += 1) cards.push({ id: `m${String(++n).padStart(3, '0')}`, kind: 'money', value, name: `${value} million` });
  }
  for (const c of ALL_COLOURS) {
    for (let i = 0; i < COLOURS[c].size; i += 1) {
      cards.push({ id: `p-${c}-${i + 1}`, kind: 'plot', colours: [c], value: PLOT_VALUE, name: `${COLOURS[c].name} plot` });
    }
  }
  WILD_PAIRS.forEach(([a, b], i) => {
    cards.push({ id: `w${i + 1}`, kind: 'wild', colours: [a, b], value: PLOT_VALUE, name: `${COLOURS[a].name} or ${COLOURS[b].name} wild` });
  });
  cards.push({ id: 'w-any', kind: 'wild', colours: ALL_COLOURS.slice(), value: PLOT_VALUE, name: 'Any-colour wild' });
  for (const [a, b] of TOLL_PAIRS) {
    for (let i = 0; i < 2; i += 1) {
      cards.push({ id: `t-${a}-${b}-${i + 1}`, kind: 'toll', colours: [a, b], name: `Toll: ${COLOURS[a].name} or ${COLOURS[b].name}` });
    }
  }
  for (const [action, count] of ACTIONS) {
    for (let i = 0; i < count; i += 1) cards.push({ id: `a-${action}-${i + 1}`, kind: 'action', action, name: ACTION_NAMES[action] });
  }
  for (const [action, count] of BUILDINGS) {
    for (let i = 0; i < count; i += 1) cards.push({ id: `b-${action}-${i + 1}`, kind: 'building', action, name: ACTION_NAMES[action] });
  }
  return cards;
}
