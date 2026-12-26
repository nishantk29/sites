// What the people of the picture wear: the painter's colours, and one row of a dye table for every look. The people
// themselves are carved in near.js and bent at the joints by engine/bones.js.
export const INK = '#2b1a14';
export const C = {
  steel: '#9aa9b8', steelDark: '#5f6f82', blue: '#2447a0', deepBlue: '#1a2f73', red: '#c4341f', deepRed: '#8f1f1a', green: '#3f7a4b',
  rose: '#c97f86', violet: '#7a4a78', gold: '#d9a531', white: '#f0e7d3', cream: '#e3d2ab', skin: '#e6b996', brown: '#7b4a2a', tan: '#b88a55',
  grey: '#8a8579', bay: '#8c4e2b', dun: '#c79a62', dapple: '#c9c4b8', black: '#3d332f', straw: '#d8b45c',
};
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a, b, k) => { const p = channels(a), q = channels(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join()})`; };

// --- what each kind wears -------------------------------------------------------------------------------------------
// A look is one row of the dye table: a colour per slot, then what kind of headgear, badge and skirt.
export const SLOTS = ['coat', 'sleeve', 'legs', 'shoe', 'glove', 'hood', 'hair', 'belt', 'badge', 'skin', 'steel', 'steelDark', 'wood', 'white', 'gold', 'leg2', 'horse', 'cloth', 'mane', 'black', 'yew'];
export const HELM = { bascinet: 1, kettle: 2, hood: 3, bare: 4, crown: 5, open: 6, coif: 7 };
const BADGE = { none: 0, cross: 1, lilies: 2, small: 3, quarters: 4 };
const SKIRT = { short: 15, long: 27, robe: 41 };

const plate = { legs: C.steel, sleeve: C.steel, glove: C.steelDark, helm: 'bascinet', belt: C.gold };
const jack = (coat, legs, more) => ({ coat, legs, shoe: C.brown, arms: 'small', badge: C.red, bag: true, ...more });
const french = (coat, more) => ({ ...plate, coat, ...more });
const lily = { arms: 'lilies', badge: C.gold };
const mount = (horse, cloth, more) => ({ ...french(C.steel), horse, cloth, ...more });
export const LOOKS = {
  englishArms: [{ ...plate, coat: C.white, arms: 'cross', badge: C.red }, { ...plate, coat: C.white, arms: 'cross', badge: C.red, helm: 'open' }, { ...plate, coat: C.steel, arms: 'cross', badge: C.red }],
  king: [{ ...plate, coat: C.red, helm: 'crown', arms: 'quarters', badge: C.gold, long: 'long' }],
  archer: [jack(C.white, C.deepRed, { helm: 'kettle' }), jack(C.cream, C.grey, { helm: 'hood', hood: C.green, leg2: C.skin }), jack(C.tan, C.white, { helm: 'hood', hood: C.red }), jack(C.white, C.green, { helm: 'coif', hair: C.straw, leg2: C.skin }), jack('#b9c08a', C.brown, { helm: 'kettle' })],
  frenchArms: [french(C.blue, lily), french(C.deepBlue, { long: 'long', ...lily }), french(C.rose), french(C.green, { long: 'long' }), french(C.steel), french(C.blue, { long: 'long' }), french(C.gold), french(C.red)],
  crossbow: [{ coat: C.blue, legs: C.red, helm: 'kettle', shoe: C.black }, { coat: C.violet, legs: C.cream, helm: 'hood', hood: C.blue, shoe: C.brown, bag: true }],
  knight: [mount(C.bay, C.blue, { coat: C.blue, ...lily }), mount(C.dapple, C.rose, { coat: C.rose }), mount(C.dun, C.red, {}), mount(C.black, C.gold, { coat: C.green })],
  rider: [mount(C.dun, null, { coat: C.green }), mount(C.bay, null, { coat: C.blue }), mount(C.dapple, null, { coat: C.rose })],
  servant: [{ coat: C.tan, sleeve: C.steelDark, legs: C.blue, helm: 'kettle', shoe: C.brown }, { coat: C.green, legs: C.brown, helm: 'hood', hood: C.violet, shoe: C.black }, { coat: C.blue, sleeve: C.steelDark, legs: C.cream, helm: 'kettle', shoe: C.brown }],
  prisoner: [{ ...plate, helm: 'bare', coat: C.blue, hair: C.brown }, { ...plate, helm: 'bare', coat: C.rose, hair: C.straw }, { ...plate, helm: 'bare', coat: C.steel, hair: C.grey }],
  // Not soldiers: the priests and servants with the baggage, their beasts, and the heralds of both kings at the end.
  priest: [{ coat: C.white, sleeve: C.white, legs: C.black, long: 'robe', hair: C.brown, belt: C.white }, { coat: C.black, sleeve: C.black, legs: C.black, long: 'robe', hair: C.grey, belt: C.white }],
  boy: [{ coat: C.red, legs: C.blue, hair: C.straw, shoe: C.brown }],
  herald: [{ coat: C.blue, sleeve: C.white, legs: C.red, long: 'long', ...lily, hair: C.brown, shoe: C.black }, { coat: C.red, sleeve: C.white, legs: C.white, long: 'long', arms: 'quarters', badge: C.gold, hair: C.straw, shoe: C.black }],
  beast: [mount(C.bay, null), mount(C.dun, null), mount(C.dapple, null)],
};
export const ROW = {};
export function dyeTable() {
  const rows = [];
  for (const kind in LOOKS) { ROW[kind] = rows.length; rows.push(...LOOKS[kind]); }
  const wide = SLOTS.length + 1, data = new Uint8Array(rows.length * wide * 4);
  rows.forEach((l, r) => {
    const base = { shoe: l.legs, glove: C.skin, hood: C.skin, hair: C.brown, belt: C.brown, skin: C.skin, steel: C.steel, steelDark: C.steelDark, wood: C.tan, white: C.white, gold: C.gold, black: C.black, yew: '#c8682a', horse: C.bay, sleeve: l.coat, badge: C.gold, ...l };
    base.leg2 = l.leg2 || l.legs; base.mane = '#2f201a'; base.cloth = l.cloth || base.horse;
    SLOTS.forEach((s, i) => { data.set([...channels(base[s]), base[s] === C.gold ? 255 : base[s] === C.steel ? 128 : 0], (r * wide + i) * 4); });
    data.set([HELM[l.helm] || 4, BADGE[l.arms] || 0, SKIRT[l.long] || 15, (l.bag ? 1 : 0) + (l.cloth ? 2 : 0)], (r * wide + SLOTS.length) * 4);
  });
  return { data, wide, tall: rows.length };
}

// What a figure has in its hands. The bow goes with an archer whether he shoots, hammers or carries his stake.
export const TOOL = { none: 0, spear: 10, bow: 11, drawn: 12, mallet: 13, stake: 14, sword: 15, crossbow: 16, axe: 17, cross: 18, staff: 19, sack: 20 };
