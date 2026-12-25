// The people of the picture, as jointed puppets. Each is a list of painted parts (a limb, a skirt, a helmet) hung on the
// joints of a body, and `rig.js` lays them down the way an illuminator does: a flat ground colour, a darker shadow side,
// fine light strokes, an ink outline. Body axes: x to the figure's left hand, y up, z the way it faces. A man is about 100 tall.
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
const HELM = { bascinet: 1, kettle: 2, hood: 3, bare: 4, crown: 5 };
const BADGE = { none: 0, cross: 1, lilies: 2, small: 3, quarters: 4 };
const SKIRT = { short: 15, long: 27, robe: 41 };

const plate = { legs: C.steel, sleeve: C.steel, glove: C.steelDark, helm: 'bascinet', belt: C.gold };
const jack = (coat, legs, more) => ({ coat, legs, shoe: C.brown, arms: 'small', badge: C.red, bag: true, ...more });
const french = (coat, more) => ({ ...plate, coat, ...more });
const lily = { arms: 'lilies', badge: C.gold };
const mount = (horse, cloth, more) => ({ ...french(C.steel), horse, cloth, ...more });
export const LOOKS = {
  englishArms: [{ ...plate, coat: C.white, arms: 'cross', badge: C.red }, { ...plate, coat: C.steel, arms: 'cross', badge: C.red }, { ...plate, coat: C.red, ...lily }],
  king: [{ ...plate, coat: C.red, helm: 'crown', arms: 'quarters', badge: C.gold, long: 'long' }],
  archer: [jack(C.white, C.deepRed, { helm: 'kettle' }), jack(C.cream, C.grey, { helm: 'hood', hood: C.green, leg2: C.skin }), jack(C.tan, C.white, { helm: 'hood', hood: C.red }), jack(C.white, C.green, { hair: C.straw, leg2: C.skin }), jack('#b9c08a', C.brown, { helm: 'kettle' })],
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

// --- the parts ------------------------------------------------------------------------------------------------------
// Joints as rig.js knows them. A part runs from a point near one joint to a point near another, with a radius at each end.
const J = { root: 0, chest: 1, head: 2, knee: [3, 4], foot: [5, 6], elbow: [7, 8], hand: [9, 10], tool: 11, bow: 12, nock: 13, hem: 14, hip: 15,
  body: 20, neck: 21, poll: 22, hock: [23, 24, 25, 26], hoof: [27, 28, 29, 30], tail: 31 };
export const SHAPE = { roll: 0, skirt: 1, thread: 2, chest: 3, trapper: 4 };
export const WHEN = { always: 0, bascinet: 1, kettle: 2, hood: 3, bare: 4, crown: 5, bag: 6, trapper: 7, rider: 8, face: 9, stuck: 21 };
// What a figure has in its hands. The bow goes with an archer whether he shoots, hammers or carries his stake.
export const TOOL = { none: 0, spear: 10, bow: 11, drawn: 12, mallet: 13, stake: 14, sword: 15, crossbow: 16, axe: 17, cross: 18, staff: 19, sack: 20 };

const O = [0, 0, 0];
function humanParts(mounted) {
  const out = [], who = mounted ? WHEN.rider : 0;
  const add = (ja, a, ra, jb, b, rb, slot, { shape = 'roll', nudge = 0, when = who } = {}) => out.push({ ja, a, ra, jb, b, rb, slot: SLOTS.indexOf(slot), shape: SHAPE[shape], nudge, when });
  for (const s of [0, 1]) {
    const side = s ? -1 : 1;
    add(J.hip, [side * 7, 0, 0], 7.5, J.knee[s], O, 6, 'legs'); add(J.knee[s], O, 5.8, J.foot[s], O, 4.2, s ? 'leg2' : 'legs');
    add(J.foot[s], [0, -1, 0], 4.2, J.foot[s], [side, -2.5, 11], 2.2, 'shoe');
    add(J.chest, [side * 14, 30, 0], 6.8, J.elbow[s], O, 5.2, 'sleeve'); add(J.elbow[s], O, 5.2, J.hand[s], O, 3.8, 'sleeve'); add(J.hand[s], O, 4, J.hand[s], [0, 0.1, 0], 4, 'glove', { nudge: 1 });
  }
  add(J.chest, [0, 4, 0], 11.5, J.hem, O, 16.5, 'coat', { shape: 'skirt', nudge: mounted ? -4 : 3 });
  add(J.chest, [0, 3, 0], 11.5, J.chest, [0, 26, 1], 14.5, 'coat', { shape: 'chest', nudge: 2 });
  add(J.chest, [-10, 3, 6], 1.4, J.chest, [10, 3, 6], 1.4, 'belt', { shape: 'thread', nudge: 6 });
  if (!mounted) add(J.chest, [-12, 9, -9], 4.2, J.chest, [-15, -12, -14], 3.4, 'white', { when: WHEN.bag });
  // Heads: a pointed bascinet with its visor shut, a kettle hat, a hood, bare hair, or a crown on a helmet.
  for (const w of [WHEN.bascinet, WHEN.crown]) {
    add(J.head, [0, -3, 0], 11.5, J.head, [0, 5, 1], 8, 'steelDark', { when: w }); add(J.head, [0, 11, 0], 9.8, J.head, [0, 22, -3], 2.6, 'steel', { when: w, nudge: 3 });
    if (w === WHEN.bascinet) { add(J.head, [0, 9.5, 2.5], 8.6, J.head, [0, 6, 12], 1.8, 'steel', { when: w, nudge: 8 }); add(J.head, [-5.5, 12.5, 7.5], 0.5, J.head, [5.5, 12.5, 7.5], 0.5, 'black', { when: w, shape: 'thread', nudge: 10 }); }
  }
  if (!mounted) {
    add(J.head, [0, 9, 2], 6.8, J.head, [0, 12, 2], 6.8, 'skin', { when: WHEN.crown, nudge: 6 });
    for (const x of [-7, -3.5, 0, 3.5, 7]) add(J.head, [x, 16, 6], 1.8, J.head, [x * 1.2, 26, 7], 0.9, 'gold', { when: WHEN.crown, nudge: 9 });
    add(J.head, [-8, 16, 5], 2, J.head, [8, 16, 5], 2, 'gold', { when: WHEN.crown, nudge: 9 });
    for (const w of [WHEN.kettle, WHEN.hood, WHEN.bare]) { add(J.head, [0, -4, 0], 6, J.head, [0, 3, 0], 5.5, w === WHEN.hood ? 'hood' : 'skin', { when: w }); add(J.head, [0, 8, 1.5], 7.2, J.head, [0, 14, 0.5], 7.6, 'skin', { when: w, nudge: 2 }); }
    add(J.head, [0, 17, 0], 8.6, J.head, [0, 23, 0], 5, 'steel', { when: WHEN.kettle, nudge: 5 }); add(J.head, [-13, 16, 5], 1.7, J.head, [13, 16, 5], 1.7, 'steel', { when: WHEN.kettle, nudge: 7 });
    add(J.head, [0, 15, -3], 9, J.head, [0, 0, -4], 10.5, 'hood', { when: WHEN.hood, nudge: -3 }); add(J.head, [0, 20, -5], 5, J.head, [3, 14, -17], 2, 'hood', { when: WHEN.hood, nudge: -4 });
    add(J.head, [0, 16, -3], 7.8, J.head, [0, 10, -5], 7, 'hair', { when: WHEN.bare, nudge: -1 });
    add(J.head, [0, 11.5, 6.5], 1.7, J.head, [0, 9.4, 8.6], 1.5, 'skin', { when: WHEN.face, shape: 'thread', nudge: 7 });
    for (const x of [-3.2, 3.2]) add(J.head, [x, 13, 6.6], 0.8, J.head, [x, 13.2, 6.6], 0.8, 'black', { when: WHEN.face, shape: 'thread', nudge: 9 });
    add(J.head, [-1.8, 5.8, 7.2], 0.35, J.head, [1.8, 5.8, 7.2], 0.35, 'black', { when: WHEN.face, shape: 'thread', nudge: 8 });
  }
  // Arrows that found a man and stayed in his coat.
  if (!mounted) for (const [x, y, z] of [[7, 20, 12], [-6, 9, 12]]) add(J.chest, [x, y, z], 0.7, J.chest, [x * 1.5, y + 13, z + 13], 0.7, 'white', { shape: 'thread', when: WHEN.stuck, nudge: 8 });
  // Weapons and tools.
  const tool = (w, list) => list.forEach(([a, ra, b, rb, slot, joint = J.tool, nudge = 4]) => add(joint, a, ra, joint, b, rb, slot, { when: w, nudge, shape: ra < 2.6 && rb < 2.6 ? 'thread' : 'roll' }));
  tool(TOOL.spear, [[[0, -46, 0], 1.2, [0, 76, 0], 1.2, 'wood'], [[0, 76, 0], 2.7, [0, 90, 0], 0.5, 'white']]);
  if (mounted) return out;
  tool(TOOL.sword, [[[0, 2, 0], 1.9, [0, 44, 0], 0.7, 'white'], [[-6, 3, 0], 1.2, [6, 3, 0], 1.2, 'gold']]);
  tool(TOOL.axe, [[[0, -34, 0], 1.3, [0, 56, 0], 1.3, 'wood'], [[0, 44, 5], 2.7, [0, 54, 5], 2.7, 'steel'], [[0, 49, -1], 2.4, [0, 48, -10], 0.4, 'steel'], [[0, 56, 0], 1.6, [0, 68, 0], 0.4, 'white']]);
  tool(TOOL.mallet, [[[0, -6, 0], 1.5, [0, 24, 0], 1.5, 'wood'], [[0, 26, -8], 5.6, [0, 26, 8], 5.6, 'wood', J.tool, 6]]);
  tool(TOOL.stake, [[[0, -34, 0], 2.4, [0, 62, 0], 2.4, 'wood'], [[0, 62, 0], 2.4, [0, 76, 0], 0.4, 'white']]);
  tool(TOOL.crossbow, [[[0, 16, 12], 2, [0, 20, 38], 2, 'wood', J.chest, 6], [[-18, 18, 28], 1.2, [0, 20, 37], 1.6, 'steelDark', J.chest, 7], [[18, 18, 28], 1.2, [0, 20, 37], 1.6, 'steelDark', J.chest, 7]]);
  tool(TOOL.cross, [[[0, -52, 0], 1.4, [0, 62, 0], 1.4, 'wood'], [[0, 60, 0], 2.4, [0, 88, 0], 2.4, 'gold'], [[-11, 77, 0], 2.4, [11, 77, 0], 2.4, 'gold']]);
  tool(TOOL.staff, [[[0, -30, 0], 1.3, [0, 22, 0], 1.3, 'white']]);
  tool(TOOL.sack, [[[-4, 10, -15], 9, [4, 26, -14], 7, 'wood', J.chest, 0]]);
  const curve = [-1, -0.62, 0, 0.62, 1].map((k) => [0, k * 50, (1 - k * k) * 11 - 6]);
  for (let i = 0; i < 4; i++) add(J.bow, curve[i], 1.8, J.bow, curve[i + 1], 1.8, 'yew', { shape: 'thread', when: TOOL.bow, nudge: 3 });
  for (const k of [0, 4]) add(J.bow, curve[k], 0.35, J.nock, O, 0.35, 'white', { shape: 'thread', when: TOOL.bow, nudge: 2 });
  add(J.nock, O, 0.7, J.hand[0], [0, 3, 10], 0.7, 'white', { shape: 'thread', when: TOOL.drawn, nudge: 5 });
  return out;
}
function horseParts() {
  const out = [], add = (ja, a, ra, jb, b, rb, slot, { shape = 'roll', nudge = 0, when = 0 } = {}) => out.push({ ja, a, ra, jb, b, rb, slot: SLOTS.indexOf(slot), shape: SHAPE[shape], nudge, when });
  for (let i = 0; i < 4; i++) {
    const x = i % 2 ? -9 : 9, z = i < 2 ? 28 : -27;
    add(J.body, [x, 52, z], i < 2 ? 7.5 : 9, J.hock[i], O, 4.8, 'horse'); add(J.hock[i], O, 4.5, J.hoof[i], [0, 4, 0], 3.3, 'horse'); add(J.hoof[i], [0, 3, 0], 4, J.hoof[i], [0, 0, 3], 4.5, 'black');
  }
  add(J.body, [0, 60, -26], 17.5, J.body, [0, 59, 27], 16, 'horse');
  add(J.body, [0, 66, -4], 17, J.body, [0, 27, -4], 19, 'cloth', { shape: 'trapper', when: WHEN.trapper, nudge: 2 });
  add(J.neck, O, 12.5, J.poll, O, 7.8, 'horse', { nudge: 2 }); add(J.poll, O, 7.6, J.poll, [0, -14, 20], 4.4, 'horse', { nudge: 5 });
  for (const s of [-1, 1]) { add(J.poll, [s * 4, 6, -2], 2.4, J.poll, [s * 5, 15, -3], 0.8, 'horse', { nudge: 4 }); add(J.poll, [s * 6.2, -2, 7], 0.9, J.poll, [s * 6.2, -1.9, 7], 0.9, 'black', { shape: 'thread', nudge: 8 }); }
  add(J.neck, [0, 8, -8], 3.2, J.poll, [0, 7, -5], 2.6, 'mane', { nudge: 1 });
  add(J.body, [0, 66, -42], 2.6, J.tail, O, 3.6, 'mane', { nudge: -2 }); add(J.tail, O, 3.6, J.tail, [0, -20, -3], 1.2, 'mane', { nudge: -2 });
  for (const s of [-1, 1]) add(J.poll, [s * 5.5, -11, 14], 0.6, J.body, [s * 7, 86, 10], 0.6, 'cloth', { shape: 'thread', when: WHEN.rider, nudge: 5 });
  return out;
}
export const PARTS = { man: () => humanParts(false), horse: () => [...horseParts(), ...humanParts(true)] };
