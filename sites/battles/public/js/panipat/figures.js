// What the people and beasts of the picture wear: the painter's colours, and one row of a dye table for every look. They are
// carved in near.js and bent at the joints by engine/bones.js. Babur's side wears red, orange and yellow, the Sultan's blue, green
// and white; the pages of the 1590s do not keep to that, and neither did the armies, but a reader has to tell them apart.
export const C = {
  vermilion: '#d63a1e', orange: '#ec7a1c', saffron: '#f2a92a', yellow: '#f4cf45', crimson: '#a71d33', rose: '#e58d84', peach: '#f3bd8c',
  lapis: '#1f3f9e', navy: '#1b2a63', sky: '#76aede', turquoise: '#1f9a99', green: '#2f8150', pistachio: '#a9cf86', white: '#f6efdf',
  cream: '#ecdcb6', gold: '#dfae3c', steel: '#a4b0bd', steelDark: '#6b7787', skin: '#c98f63', skinPale: '#deb089', skinDark: '#a56d45', black: '#2a2328',
  brown: '#7c4a2a', tan: '#bd8f5a', grey: '#8d8f98', wood: '#b27a45', rope: '#dcc596', henna: '#d9692c',
};
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// A look is one row of the dye table: a colour per slot, then which head, body and pattern go with it.
export const SLOTS = ['coat', 'trim', 'sleeve', 'legs', 'boot', 'sash', 'turban', 'cap', 'plume', 'skin', 'hair', 'steel', 'steelDark', 'gold', 'white', 'black', 'wood', 'horse', 'mane', 'sock', 'cloth', 'edge', 'bard', 'shield', 'tassel', 'leather', 'elephant', 'tusk'];
// What is drawn on a coat and on a horse's cloth. The numbers are read by gouache.js.
export const PATTERN = { plain: 0, sprigs: 1, stripes: 2, trellis: 3, clouds: 4, dots: 5 };

const man = (coat, trim, more) => ({ coat, trim, sleeve: coat, legs: C.white, boot: C.brown, sash: trim, turban: C.white, cap: coat, head: 'turban', body: 'coat', ...more });
const mail = (coat, trim, more) => man(coat, trim, { body: 'mail', head: 'helm', sleeve: C.steelDark, legs: coat, boot: C.black, plume: trim, ...more });
const up = (horse, cloth, edge, more) => ({ horse, mane: C.black, sock: horse, cloth, edge, tassel: C.white, ...more });
const GREY = '#d9dde2', BLUEROAN = '#9fb2c6', BAY = '#a4512a', CHESTNUT = '#c4713a', BLACK = '#3b3238', DUN = '#dbb277', PINK = '#efc9b4';
const hennaed = { sock: C.henna, mane: C.henna }; // the painters show pale horses with their legs and tails dyed
export const LOOKS = {
  // Babur's horse archers: some in mail and lamellar, some in quilted coats.
  archer: [
    { ...mail(C.vermilion, C.saffron), ...up(GREY, C.vermilion, C.yellow, hennaed), pattern: 'sprigs' },
    { ...man(C.orange, C.crimson, { head: 'cap', cap: C.white }), ...up(BAY, C.saffron, C.crimson), pattern: 'dots' },
    { ...mail(C.saffron, C.vermilion), ...up(CHESTNUT, null, C.saffron, { bard: C.crimson }), pattern: 'trellis' },
    { ...man(C.yellow, C.vermilion, { turban: C.rose }), ...up(BLUEROAN, C.crimson, C.yellow), pattern: 'sprigs' },
    { ...mail(C.crimson, C.yellow), ...up(BLACK, C.orange, C.yellow), pattern: 'clouds' },
    { ...man(C.rose, C.crimson, { head: 'helm', plume: C.vermilion, legs: C.saffron }), ...up(DUN, C.vermilion, C.saffron), pattern: 'stripes' },
    { ...mail(C.orange, C.white), ...up(PINK, null, C.vermilion, { bard: C.orange, ...hennaed }), pattern: 'sprigs' },
  ],
  babur: [{ ...man(C.vermilion, C.gold, { head: 'babur', turban: C.white, plume: C.black, legs: C.saffron, boot: C.crimson, skin: C.skinPale }), ...up(GREY, C.saffron, C.crimson, { ...hennaed, tassel: C.vermilion }), pattern: 'clouds' }],
  matchlock: [man(C.vermilion, C.yellow, { head: 'cap', cap: C.white, pattern: 'plain' }), man(C.saffron, C.crimson, { turban: C.white, pattern: 'stripes' }), man(C.crimson, C.orange, { turban: C.yellow, pattern: 'dots' }), man(C.orange, C.white, { head: 'cap', cap: C.crimson, pattern: 'sprigs' }), man(C.peach, C.vermilion, { turban: C.vermilion, pattern: 'plain', legs: C.crimson })],
  gunner: [man(C.crimson, C.yellow, { head: 'babur', turban: C.yellow, plume: C.white, pattern: 'sprigs' }), man(C.yellow, C.crimson, { head: 'cap', cap: C.vermilion, pattern: 'plain' }), man(C.orange, C.yellow, { turban: C.white, pattern: 'dots' })],
  drummer: [{ ...man(C.saffron, C.vermilion, { turban: C.vermilion }), ...up(DUN, C.crimson, C.yellow), pattern: 'stripes' }],
  drover: [man(C.rose, C.crimson, { turban: C.white, pattern: 'plain', body: 'foot', skin: C.skinDark }), man(C.saffron, C.brown, { turban: C.orange, pattern: 'plain', body: 'foot' })],
  // The Sultan's Afghan horsemen, his foot soldiers, and the men on the elephants.
  afghan: [
    { ...man(C.lapis, C.white, { head: 'afghan', turban: C.white, skin: C.skinPale }), ...up(BAY, C.turquoise, C.white), pattern: 'sprigs' },
    { ...mail(C.turquoise, C.gold), ...up(GREY, C.lapis, C.gold, { mane: C.grey }), pattern: 'trellis' },
    { ...man(C.white, C.lapis, { head: 'afghan', turban: C.sky, legs: C.sky }), ...up(BLACK, C.green, C.white), pattern: 'sprigs' },
    { ...man(C.green, C.gold, { head: 'afghan', turban: C.white }), ...up(CHESTNUT, C.sky, C.navy), pattern: 'dots' },
    { ...mail(C.navy, C.sky), ...up(BLUEROAN, null, C.white, { bard: C.lapis }), pattern: 'clouds' },
    { ...man(C.sky, C.navy, { head: 'afghan', turban: C.pistachio }), ...up(DUN, C.lapis, C.pistachio), pattern: 'stripes' },
    { ...man(C.pistachio, C.green, { head: 'afghan', turban: C.white, sash: C.navy }), ...up(BAY, C.white, C.lapis), pattern: 'plain' },
  ],
  foot: [man(C.sky, C.navy, { body: 'foot', turban: C.white, pattern: 'plain', skin: C.skinDark }), man(C.white, C.green, { body: 'foot', turban: C.green, pattern: 'stripes', skin: C.skinDark }), man(C.green, C.white, { body: 'foot', turban: C.sky, pattern: 'plain' }), man(C.navy, C.white, { body: 'foot', turban: C.white, pattern: 'dots', skin: C.skinDark }), man(C.turquoise, C.white, { body: 'foot', turban: C.pistachio, pattern: 'plain' })],
  elephant: [
    { ...man(C.white, C.green, { turban: C.white, skin: C.skinDark, body: 'foot', pattern: 'plain' }), cloth: C.lapis, edge: C.gold, elephant: '#7d8797' },
    { ...man(C.green, C.white, { turban: C.sky, skin: C.skinDark, body: 'foot', pattern: 'plain' }), cloth: C.green, edge: C.white, elephant: '#6d7685' },
    { ...man(C.sky, C.navy, { turban: C.white, skin: C.skinDark, body: 'foot', pattern: 'plain' }), cloth: C.turquoise, edge: C.gold, elephant: '#8c929d' },
  ],
  sultan: [{ ...man(C.lapis, C.gold, { head: 'sultan', turban: C.white, plume: C.white, legs: C.green, boot: C.green, skin: C.skinPale }), cloth: C.navy, edge: C.gold, elephant: '#6a7384', pattern: 'clouds' }],
  crew: [{ ...mail(C.lapis, C.white), pattern: 'dots' }, { ...man(C.turquoise, C.white, { head: 'afghan' }), pattern: 'sprigs' }, { ...man(C.white, C.lapis, { head: 'helm', plume: C.sky }), pattern: 'trellis' }],
};
export const HEADS = ['turban', 'cap', 'helm', 'babur', 'afghan', 'sultan', 'bare'];
export const ROW = {};
export function dyeTable() {
  const rows = [];
  for (const kind in LOOKS) { ROW[kind] = rows.length; rows.push(...LOOKS[kind]); }
  const wide = SLOTS.length + 1, data = new Uint8Array(rows.length * wide * 4);
  rows.forEach((l, r) => {
    const base = { skin: C.skin, hair: C.black, plume: C.white, steel: C.steel, steelDark: C.steelDark, gold: C.gold, white: C.white, black: C.black, wood: C.wood, horse: BAY, mane: C.black, sock: BAY, bard: C.steel, tassel: C.white, leather: C.brown, elephant: '#7d8797', tusk: C.cream, ...l };
    base.cloth = l.cloth || l.bard || base.coat; base.edge = l.edge || base.trim; base.shield = l.shield || base.trim;
    SLOTS.forEach((s, i) => { data.set([...channels(base[s]), 255], (r * wide + i) * 4); });
    data.set([PATTERN[l.pattern] || 0, 0, 0, 0], (r * wide + SLOTS.length) * 4);
  });
  return { data, wide, tall: rows.length };
}

// What a figure has in its hands.
export const TOOL = { none: 0, lance: 10, bow: 11, drawn: 12, spear: 13, matchlock: 14, sabre: 15, linstock: 16, goad: 17, parasol: 18, ramrod: 19, stick: 20 };
