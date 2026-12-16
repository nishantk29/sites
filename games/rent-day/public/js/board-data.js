// The board as plain data: 28 spaces on an 8x8 ring, the six colour sets, and the two card decks. No DOM, no rules.
// The 2D view (view2d.js) and any other view (a 3D one) read this file for names, prices, colours and where each space is.
//
// Ring layout (clockwise on screen, start at the bottom-right corner):
//   0 Rent Day (bottom-right)  1..6 along the bottom going left  7 Lockup (bottom-left)
//   8..13 up the left side  14 Common (top-left)  15..20 along the top going right  21 Sent Down (top-right)
//   22..27 down the right side.
export const N = 28;
export const LAP = 28;

// One place for every colour the game uses, so the 2D and 3D views match exactly. Bar colours are transit-line bullets:
// vivid, flat, and each with a letter and a shape so they never rely on colour alone. `ink` is the label colour that
// passes AA (4.5:1) on the bar. The paper ground and ink come from the family kit, not from here.
export const COLOURS = {
  accent: '#0B7A8C', onAccent: '#FFFFFF',
  other: {
    start: { hex: '#0B7A8C', ink: '#FFFFFF' }, tram: { hex: '#FCCC0A', ink: '#111113' }, gas: { hex: '#00933C', ink: '#FFFFFF' },
    fortune: { hex: '#7B3FA0', ink: '#FFFFFF' }, town: { hex: '#00858A', ink: '#FFFFFF' }, tax: { hex: '#6D6E71', ink: '#FFFFFF' },
    lockup: { hex: '#111113', ink: '#FFFFFF' }, common: { hex: '#9BD67A', ink: '#111113' }, sent: { hex: '#D6232A', ink: '#FFFFFF' },
  },
};

// Colour sets. `hex` is the bar colour, `ink` the label on it, `shape` the mark drawn beside the letter. A house costs `house`.
export const SETS = {
  A: { name: 'Clay', hex: '#8B4A2B', ink: '#FFFFFF', shape: 'square', house: 50 },
  B: { name: 'Harbour', hex: '#00A9E0', ink: '#111113', shape: 'circle', house: 50 },
  C: { name: 'Orchard', hex: '#C2186B', ink: '#FFFFFF', shape: 'diamond', house: 100 },
  D: { name: 'Market', hex: '#F7941D', ink: '#111113', shape: 'triangle', house: 100 },
  E: { name: 'Guild', hex: '#D6232A', ink: '#FFFFFF', shape: 'hex', house: 150 },
  F: { name: 'Crown', hex: '#0039A6', ink: '#FFFFFF', shape: 'star', house: 200 },
};

// Rent by price: [bare, 1 house, 2, 3, 4, hotel]. A full set with no houses pays double the bare rent.
const RENT = {
  60: [2, 10, 30, 90, 160, 250], 100: [6, 30, 90, 270, 400, 550], 120: [8, 40, 100, 300, 450, 600],
  140: [10, 50, 150, 450, 625, 750], 160: [12, 60, 180, 500, 700, 900], 180: [14, 70, 200, 550, 750, 950],
  200: [16, 80, 220, 600, 800, 1000], 220: [18, 90, 250, 700, 875, 1050], 240: [20, 100, 300, 750, 925, 1100],
  300: [26, 130, 390, 900, 1100, 1275], 350: [35, 175, 500, 1100, 1300, 1500],
};
const street = (name, set, price) => ({ kind: 'street', name, set, price, rent: RENT[price] });
const tram = (name) => ({ kind: 'tram', name, price: 200, rent: [0, 40, 100] });
const other = (kind, name) => ({ kind, name });

const LIST = [
  other('start', 'Rent Day'),
  street('Kiln Lane', 'A', 60), other('town', 'Town Hall'), street('Tannery Row', 'A', 60), other('tax', 'Rates Bill'),
  tram('North Tram'), street("Cobbler's Court", 'B', 100),
  other('lockup', 'Lockup'),
  street('Wherry Walk', 'B', 100), other('fortune', 'Fortune'), street('Quay Road', 'B', 120), street('Orchard Gate', 'C', 140),
  { kind: 'gas', name: 'Gas Works', price: 150 }, street('Plum Street', 'C', 140),
  other('common', 'Common'),
  street('Cider Row', 'C', 160), street('Bell Yard', 'D', 180), other('town', 'Town Hall'), street('Chapel Street', 'D', 180),
  street('Abbey Walk', 'D', 200), tram('East Tram'),
  other('sent', 'Sent Down'),
  street('Mercer Street', 'E', 220), other('fortune', 'Fortune'), street('Guild Row', 'E', 240), street('Silk Market', 'E', 240),
  street('Regent Crescent', 'F', 300), street('Kingsgate', 'F', 350),
];

// Where space i sits on the 8x8 grid: row 0 is the top row, col 0 the left column.
export function gridPos(i) {
  if (i <= 7) return { row: 7, col: 7 - i };
  if (i <= 14) return { row: 7 - (i - 7), col: 0 };
  if (i <= 21) return { row: 0, col: i - 14 };
  return { row: i - 21, col: 7 };
}
// Which way the space faces the middle: its colour bar goes on that edge.
export function inward(i) {
  const { row, col } = gridPos(i);
  if (row === 7) return 'up';
  if (row === 0) return 'down';
  return col === 0 ? 'right' : 'left';
}

export const SPACES = LIST.map((s, i) => {
  const { row, col } = gridPos(i);
  // x, y: centre of the space in grid units (0 to 8), y down. A 3D view maps these to the floor plane.
  const colour = s.set ? SETS[s.set] : COLOURS.other[s.kind];
  return { i, ...s, hex: colour.hex, ink: colour.ink, row, col, x: col + 0.5, y: row + 0.5, corner: i % 7 === 0, facing: inward(i) };
});
export const SET_MEMBERS = Object.fromEntries(Object.keys(SETS).map((k) => [k, SPACES.filter((s) => s.set === k).map((s) => s.i)]));
export const TRAMS = SPACES.filter((s) => s.kind === 'tram').map((s) => s.i);
export const GAS = SPACES.find((s) => s.kind === 'gas').i;
export const LOCKUP = 7;
export const SENT_DOWN = 21;
export const priceOf = (i) => SPACES[i].price || 0;
export const isProperty = (i) => ['street', 'tram', 'gas'].includes(SPACES[i].kind);

// Player pieces: a number, a shape and a bold colour (ink is the number's colour on it).
export const PIECES = [
  { name: 'Green', shape: 'circle', hex: '#00A651', ink: '#111113' }, { name: 'Purple', shape: 'square', hex: '#8E24AA', ink: '#FFFFFF' },
  { name: 'Yellow', shape: 'triangle', hex: '#FFD500', ink: '#111113' }, { name: 'Pink', shape: 'diamond', hex: '#FF5FA2', ink: '#111113' },
  { name: 'Aqua', shape: 'hex', hex: '#00C2D1', ink: '#111113' }, { name: 'Grey', shape: 'star', hex: '#8A8D91', ink: '#111113' },
];

// Cards. `fx` is read by engine.js. Fortune and Town Hall have twelve each; the text is ours.
export const CARDS = {
  fortune: [
    { text: 'An aunt you forgot leaves you 100.', fx: 'gain', n: 100 },
    { text: 'You win the village raffle. Collect 50.', fx: 'gain', n: 50 },
    { text: 'Walk to Rent Day and collect 200.', fx: 'goto', n: 0 },
    { text: 'Hop on the nearest tram. Pay double rent if it is owned.', fx: 'tram' },
    { text: 'Step back three spaces.', fx: 'back', n: 3 },
    { text: 'Sent down. Go straight to the Lockup.', fx: 'lockup' },
    { text: 'The roof leaks. Pay 50.', fx: 'pay', n: 50 },
    { text: 'Out of Lockup free. Keep this card until you use it.', fx: 'free' },
    { text: 'Take the air at Regent Crescent.', fx: 'goto', n: 26 },
    { text: 'Birthday! Every other player gives you 20.', fx: 'eachPay', n: 20 },
    { text: 'Repairs: pay 25 per house and 100 per hotel.', fx: 'repairs', house: 25, hotel: 100 },
    { text: 'Your round at the pub. Pay each other player 25.', fx: 'payEach', n: 25 },
  ],
  town: [
    { text: 'The council refunds an overcharge. Collect 150.', fx: 'gain', n: 150 },
    { text: 'A grant for good gardens. Collect 100.', fx: 'gain', n: 100 },
    { text: 'Fined for a noisy street party. Pay 100.', fx: 'pay', n: 100 },
    { text: 'School fees come due. Pay 60.', fx: 'pay', n: 60 },
    { text: 'Go to Rent Day and collect 200.', fx: 'goto', n: 0 },
    { text: 'Out of Lockup free. Keep this card until you use it.', fx: 'free' },
    { text: 'Caught short at the market. Go to the Lockup.', fx: 'lockup' },
    { text: 'Stroll to Kiln Lane.', fx: 'goto', n: 1 },
    { text: 'The street is swept. Pay 40 per house and 115 per hotel.', fx: 'repairs', house: 40, hotel: 115 },
    { text: 'Your choir wins a prize. Collect 80.', fx: 'gain', n: 80 },
    { text: 'Pay the plumber 45.', fx: 'pay', n: 45 },
    { text: 'Street fete! Every other player gives you 30.', fx: 'eachPay', n: 30 },
  ],
};
