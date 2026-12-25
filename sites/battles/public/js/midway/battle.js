// Midway, 4 June 1942. North is -z, east is +x. Five nautical miles are three units, so the field is about 250 miles
// wide. Tracks follow the bearings and distances in the US Naval War College analysis (Bates, 1948); between those
// fixes they are estimates. Ships and aircraft are drawn far larger than the map, and the ships of a fleet are spread
// out so they can be told apart. One aircraft drawn is one aircraft that flew. Sources are listed on the page.

export const MEN_PER_FIGURE = 1;
export const DURATION = 172;

// Battle seconds against the clock at Midway. The minutes around 10:20 are stretched; the long flights are squeezed.
export const HOURS = [
  { t: 0, h: 4.5 }, { t: 17, h: 6.35 }, { t: 29, h: 6.75 }, { t: 34, h: 7.1 }, { t: 50, h: 8.3 }, { t: 64, h: 9.3 },
  { t: 82, h: 10.33 }, { t: 97, h: 10.5 }, { t: 100, h: 10.8 }, { t: 111, h: 12.1 }, { t: 116, h: 13.4 },
  { t: 127, h: 14.7 }, { t: 133, h: 15.5 }, { t: 145, h: 17.02 }, { t: 151, h: 18.5 }, { t: 172, h: 21.5 },
];
export function hourAt(t) {
  let i = 0;
  while (i < HOURS.length - 2 && HOURS[i + 1].t <= t) i++;
  const a = HOURS[i], b = HOURS[i + 1];
  return a.h + (b.h - a.h) * Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
}

export const CHAPTERS = [
  { t: 0, title: 'Launch before sunrise', focus: ['akagi', 'kaga', 'soryu', 'hiryu', 'kateSoryu'], text: 'At 4:30 in the morning, 240 nautical miles north-west of Midway, Vice Admiral Nagumo’s four carriers launch 108 aircraft to bomb the American base. He believes no American carrier is near. In fact three are waiting to the east, because US codebreakers had worked out much of the plan.' },
  { t: 17, title: 'Bombs on Midway', focus: ['kateSoryu', 'marines'], text: 'Radar warns the island and every plane that can fly takes off. About 25 Marine fighters meet the raid, and 15 of them are shot down. The bombs wreck buildings but leave the runways usable. The strike’s leader, Lieutenant Tomonaga, radios that a second attack is needed.' },
  { t: 32, title: 'Midway hits back', focus: ['hiryu', 'akagi', 'avengers', 'henderson', 'fortresses'], text: 'Bombers from the island find the Japanese fleet and attack in separate groups. None scores a hit, and many are shot down. At 7:15 Nagumo orders his reserve planes rearmed with bombs for a second raid. To the east, Enterprise and Hornet have already begun launching.' },
  { t: 50, title: 'A carrier is sighted', focus: ['akagi', 'hiryu', 'kateSoryu', 'toneScout', 'enterprise', 'hornet', 'yorktown'], text: 'A search plane from the cruiser Tone reports what looks like an American carrier. Nagumo wants torpedoes put back on his planes, but first he must land the Midway strike before it runs out of fuel. He then turns north-east, towards the Americans. The rearming goes on below, in closed hangars.' },
  { t: 64, title: 'The torpedo squadrons', focus: ['soryu', 'kaga', 'hiryu', 'vt8', 'vt6', 'vt3'], text: 'Three American torpedo squadrons arrive one after another, low and slow. Of 41 planes, 35 are lost in the attacks, and no torpedo hits. The attacks keep the Japanese carriers turning and their decks busy with fighters, so no counterstrike can be brought up.' },
  { t: 81, title: 'Three carriers in minutes', focus: ['akagi', 'kaga', 'soryu', 'hiryu', 'mcclusky', 'leslie', 'best'], text: 'Just after 10:20, dive bombers from Enterprise and Yorktown arrive high overhead from two directions, at the same moment by luck. Kaga, Sōryū and Akagi are hit. Their attack planes are not on deck. They are in the hangars, fuelled and partly armed, and the fires there cannot be stopped.' },
  { t: 98, title: 'Hiryū strikes back', focus: ['hiryu', 'yorktown', 'hiryuVals', 'yorktownPatrol'], text: 'Only Hiryū is untouched. Rear Admiral Yamaguchi sends 18 dive bombers and 6 fighters after the Americans. Wildcats shoot down most of the bombers, but seven get through to Yorktown and three bombs hit. She stops, burning.' },
  { t: 114, title: 'Yorktown is hit again', focus: ['yorktown', 'hiryu', 'tomonaga'], text: 'Yorktown’s crew put out the fires and get her moving. Tomonaga leads ten torpedo planes from Hiryū in an aircraft with a damaged fuel tank, knowing he cannot return. They take her for a different, undamaged carrier. Two torpedoes hit. Listing badly, she is abandoned.' },
  { t: 130, title: 'The fourth carrier', focus: ['hiryu', 'gallaher', 'yorktown', 'enterprise'], text: 'One of Yorktown’s scouts has found Hiryū. Enterprise sends 24 dive bombers, more than half of them from the crippled Yorktown. They come out of the afternoon sun at about 5 pm. Four bombs hit Hiryū’s forward deck.' },
  { t: 149, title: 'Nightfall', focus: ['akagi', 'kaga', 'soryu', 'hiryu', 'yorktown'], text: 'Sōryū and Kaga sink at about sunset. Akagi and Hiryū burn through the night and are sunk by their own destroyers’ torpedoes. Yorktown stays afloat until 7 June. In the whole battle about 3,057 Japanese and 307 Americans died. Most of the Japanese dead were ships’ crew, many of them trapped below decks.' },
];

// The deciding moment, drawn a second time close up (engine/moment.js, notes/moments.md): when, what one figure stands
// for in that picture, and the sentence shown beside it.
export const MOMENT = {
  from: 83.4, to: 98, scale: '1',
  says: 'You start above the plotting chart and fall with the dive bombers. Close to a deck you see through it, to the planes in the hangar below.',
};

// Three carriers are hit within minutes of each other, so the page slows down for them.
export const PACE = [{ t0: 82, t1: 93, rate: 0.4 }];

// --- ships --------------------------------------------------------------------------------------------------------
// A ship is a unit of one. `fire` is how fiercely it burns, `list` how far it leans, both keyed by battle second.
const shift = (track, dx, dz, more = []) => [...track.map((k) => ({ w: 1, d: 1, ...k, x: k.x + dx, z: k.z + dz })), ...more].sort((a, b) => a.t - b.t);
const ship = (id, side, hull, keys, more = {}) => ({ id, side, kind: 'ship', hull, figures: 1, keys, tag: [0, -2], ...more });

// Nagumo's force: south-east towards Midway until 9:17, then north-east.
const KIDO = [
  { t: 0, x: -55, z: -30 }, { t: 17, x: -39, z: -14 }, { t: 34, x: -29, z: -5 }, { t: 50, x: -20, z: 3, wild: 0.6 },
  { t: 63, x: -14, z: 7, wild: 0.2 }, { t: 70, x: -9, z: 3, wild: 1 }, { t: 82, x: -3, z: -4, wild: 1 },
];
const HURT = [{ t: 92, x: -1, z: -6, wild: 0 }, { t: DURATION, x: 0, z: -8 }];
// What was left with Hiryū went on north.
const NORTH = [...KIDO, { t: 97, x: -3, z: -12, wild: 0.2 }, { t: 111, x: -9, z: -27 }, { t: 127, x: -18, z: -42 },
  { t: 140, x: -20, z: -50, wild: 0.6 }, { t: 147, x: -22, z: -52, wild: 0.8 }, { t: 153, x: -25, z: -54, wild: 0 }, { t: DURATION, x: -31, z: -56 }];
const TF16 = [{ t: 0, x: 63, z: -45 }, { t: 34, x: 60, z: -42 }, { t: 64, x: 56, z: -34 }, { t: 97, x: 55, z: -30 },
  { t: 133, x: 54, z: -32 }, { t: 150, x: 57, z: -32 }, { t: DURATION, x: 63, z: -29 }];
const TF17 = [{ t: 0, x: 60, z: -61 }, { t: 34, x: 56, z: -60 }, { t: 56, x: 49, z: -57 }, { t: 82, x: 42, z: -52 },
  { t: 110, x: 37, z: -48, wild: 0.6 }, { t: 113, x: 36, z: -47.5, wild: 0 }];
const SCREEN17 = [...TF17, { t: 130, x: 36, z: -47.5 }, { t: 148, x: 45, z: -45 }, { t: DURATION, x: 57, z: -44 }];

const ring = (n, r, turn = 0) => Array.from({ length: n }, (_, i) => {
  const a = turn + (i / n) * Math.PI * 2;
  return [Math.sin(a) * r, Math.cos(a) * r];
});

const kidoEscorts = [
  ship('haruna', 'japan', 'battleship', shift(NORTH, -13, 1)), ship('kirishima', 'japan', 'battleship', shift(NORTH, 14, 3)),
  ship('tone', 'japan', 'cruiser', shift(NORTH, 9, 13)), ship('chikuma', 'japan', 'cruiser', shift(NORTH, 12, -9)),
  ship('nagara', 'japan', 'cruiser', shift(NORTH, 1, -14)),
  ...ring(10, 17.5, 0.3).map(([dx, dz], i) => ship(`dd${i}`, 'japan', 'destroyer',
    // Six destroyers stay with the three burning carriers; four go on with Hiryū.
    i < 6 ? shift([...KIDO, ...HURT], dx, dz, [{ t: 104, x: -1 + dx * 0.7, z: -6 + dz * 0.75 }]) : shift(NORTH, dx * 0.9, dz * 0.9))),
];
const usEscorts = [
  ...ring(6, 7.5, 0.2).map(([dx, dz], i) => ship(`ca16-${i}`, 'america', 'cruiser', shift(TF16, dx, dz))),
  ...ring(9, 10.5, 0.5).map(([dx, dz], i) => ship(`dd16-${i}`, 'america', 'destroyer', shift(TF16, dx, dz))),
  ...ring(2, 5, 1.2).map(([dx, dz], i) => ship(`ca17-${i}`, 'america', 'cruiser', shift(SCREEN17, dx, dz))),
  ...ring(5, 8.2, 0.4).map(([dx, dz], i) => ship(`dd17-${i}`, 'america', 'destroyer', shift(SCREEN17, dx, dz))),
];

export const SHIPS = [
  ship('akagi', 'japan', 'akagi', shift([...KIDO, ...HURT], 6, 7), { label: 'Akagi 赤城', who: 'Nagumo', fire: [[90.4, 0], [93, 0.75], [120, 0.9], [DURATION, 0.8]] }),
  ship('kaga', 'japan', 'kaga', shift([...KIDO, ...HURT], -6, 6, [{ t: 161, alive: 1 }, { t: 161.1, alive: 0 }].map((k) => ({ ...k, x: -6, z: -1.2 }))),
    { label: 'Kaga 加賀', tag: [-3.5, 5], fire: [[84.6, 0], [87, 1], [150, 1], [161, 0.7], [164, 0]] }),
  ship('soryu', 'japan', 'soryu', shift([...KIDO, ...HURT], -6, -7, [{ t: 157, alive: 1 }, { t: 157.1, alive: 0 }].map((k) => ({ ...k, x: -6, z: -14.4 }))),
    { label: 'Sōryū 蒼龍', fire: [[88.6, 0], [91, 1], [148, 0.9], [157, 0.7], [160, 0]] }),
  ship('hiryu', 'japan', 'hiryu', shift(NORTH, 6, -6), { label: 'Hiryū 飛龍', who: 'Yamaguchi', fire: [[142.6, 0], [145, 1], [DURATION, 0.85]] }),
  ...kidoEscorts,
  // Arashi stays behind to hold down the submarine Nautilus, then hurries after the fleet and is seen from the air.
  ship('arashi', 'japan', 'destroyer', [{ t: 0, x: -58, z: -14, w: 1, d: 1 }, { t: 34, x: -32, z: 14 }, { t: 50, x: -21, z: 19, wild: 0.4 }, { t: 66, x: -20, z: 18 }, { t: 82, x: -9, z: 13, wild: 0 }, { t: 100, x: -4, z: 6 }, { t: DURATION, x: -3, z: 5 }]),
  ship('enterprise', 'america', 'yorktown', shift(TF16, -3, -2.5), { label: 'Enterprise', who: 'Spruance' }),
  ship('hornet', 'america', 'yorktown', shift(TF16, 3, 3), { label: 'Hornet' }),
  ship('yorktown', 'america', 'yorktown', shift(TF17, 0, 0, [{ t: 118, x: 36, z: -47.5 }, { t: 126, x: 34, z: -46.5, wild: 0.3 }, { t: 129, x: 34, z: -46.3, wild: 0 }, { t: DURATION, x: 35, z: -45.6 }]),
    { label: 'Yorktown', who: 'Fletcher', fire: [[110, 0], [112, 0.75], [116, 0.35], [120, 0], [126, 0], [128, 0.35], [140, 0.12], [150, 0]], list: [[126.5, 0], [130, 0.42], [DURATION, 0.4]] }),
];

// --- aircraft -----------------------------------------------------------------------------------------------------
// `h` is height. `from` and `to` are [ship or place, first second, last second] for taking off and landing.
// `dive` sends the planes down one by one on a ship between two seconds. `lost` is checked against the last `alive`.
const MIDWAY = { x: 36, z: 58 };
const air = (id, side, type, figures, more) => {
  const lost = more.lost || 0;
  const keys = more.keys.map((k) => ('gone' in k ? { ...k, alive: 1 - k.gone / figures } : k));
  return { id, side, kind: 'air', type, figures, tag: [0, -3], ...more, lost, keys };
};
const STRIKE_LOSS = { kateHiryu: 4, kateSoryu: 3, valKaga: 1, valAkagi: 0, zeroHiryu: 1, zeroSoryu: 0, zeroAkagi: 1, zeroKaga: 1 };
// The 108: level bombers from Hiryū and Sōryū, dive bombers from Akagi and Kaga, nine fighters from each.
const raid = (id, type, n, carrier, dx, dz, h, more = {}) => {
  const k = STRIKE_LOSS[id];
  const w = type === 'zero' ? 8 : 9, d = type === 'zero' ? 1.6 : 4;
  return air(id, 'japan', type, n, { from: [carrier, 1, 8], to: [carrier, 52.5, 61], lost: k, spotted: true, ...more, keys: [
    { t: 0, x: -46 + dx, z: -20 + dz, w, d, h }, { t: 9, x: -40 + dx, z: -14 + dz }, { t: 19, x: MIDWAY.x - 11 + dx, z: MIDWAY.z - 13 + dz, gone: 0 },
    { t: 23, x: MIDWAY.x + dx * 0.6, z: MIDWAY.z + dz * 0.6, gone: k * 0.6 }, { t: 27, x: MIDWAY.x + 4 + dx, z: MIDWAY.z - 9 + dz, gone: k },
    { t: 36, x: 12 + dx, z: 36 + dz }, { t: 46, x: -18 + dx, z: 22 + dz }, { t: 53, x: -16 + dx * 0.8, z: 13 + dz * 0.7 }, { t: 63, x: -13 + dx * 0.6, z: 8 + dz * 0.5 } ] });
};

export const PLANES = [
  raid('kateHiryu', 'kate', 18, 'hiryu', 5, -4, 8), raid('kateSoryu', 'kate', 18, 'soryu', -5, -4, 8, { label: 'Midway strike', who: 'Tomonaga, 108 planes' }),
  raid('valAkagi', 'val', 18, 'akagi', 6, 3, 8.6), raid('valKaga', 'val', 18, 'kaga', -6, 3, 8.6),
  raid('zeroHiryu', 'zero', 9, 'hiryu', 9, -8, 10), raid('zeroSoryu', 'zero', 9, 'soryu', -2, -8.5, 10),
  raid('zeroAkagi', 'zero', 9, 'akagi', 8, 7.5, 10), raid('zeroKaga', 'zero', 9, 'kaga', -8, 7.5, 10),
  // Fighters guarding the fleet. The number in the air rose and fell all morning; 30 is typical of the attacks.
  air('patrol', 'japan', 'zero', 30, { from: ['akagi', 30, 38], orbit: true, lost: 30, keys: [
    { t: 0, x: -29, z: -5, w: 26, d: 26, h: 5 }, { t: 34, gone: 0 }, { t: 50, x: -20, z: 3, gone: 3 }, { t: 63, x: -14, z: 7, gone: 4 }, { t: 70, x: -8, z: -4, h: 3 },
    { t: 78, x: -4, z: 0, gone: 6, h: 2.6 }, { t: 88, x: 1, z: -10, gone: 10 }, { t: 97, x: -3, z: -12, h: 5 }, { t: 111, x: -5, z: -30, w: 18, d: 18, gone: 14 }, { t: 127, x: -13, z: -47 },
    { t: 140, x: -14, z: -56, gone: 17 }, { t: 147, x: -16, z: -56, gone: 20, h: 6 }, { t: 153, gone: 30, h: 3 } ] }),
  air('toneScout', 'japan', 'jake', 1, { from: ['tone', 5, 6], label: 'Tone’s scout', keys: [
    { t: 0, x: -30, z: -10, w: 1, d: 1, h: 7 }, { t: 6, x: -28, z: -8 }, { t: 34, x: 36, z: -34 }, { t: 40, x: 42, z: -44 }, { t: 50, x: 46, z: -46 }, { t: 60, x: 34, z: -40 }, { t: 78, x: 2, z: -12 } ], to: ['tone', 78, 79] }),
  air('hiryuVals', 'japan', 'val', 18, { from: ['hiryu', 98, 101], to: ['hiryu', 117, 119], dive: ['yorktown', 108.6, 111.4], hits: 3, lost: 13, label: 'Hiryū’s dive bombers', keys: [
    { t: 97, x: 2, z: -20, w: 8, d: 4, h: 8, alive: 1 }, { t: 101, x: 4, z: -26 }, { t: 105, x: 22, z: -40, gone: 0 }, { t: 108.4, x: 31, z: -46, gone: 11 }, { t: 111, x: 38, z: -51, gone: 13 }, { t: 113, x: 30, z: -52 }, { t: 118, x: -4, z: -36 } ] }),
  air('hiryuEscort', 'japan', 'zero', 6, { from: ['hiryu', 98.5, 101], to: ['hiryu', 117, 119], lost: 3, keys: [
    { t: 97, x: 5, z: -17, w: 6, d: 2, h: 9.5, alive: 1 }, { t: 101, x: 6, z: -24 }, { t: 104, x: 16, z: -34, gone: 1 }, { t: 108.4, x: 29, z: -41, gone: 2 }, { t: 111, x: 38, z: -42, gone: 3 }, { t: 113, x: 30, z: -48 }, { t: 118, x: -4, z: -34 } ] }),
  air('tomonaga', 'japan', 'kate', 10, { from: ['hiryu', 116, 118], to: ['hiryu', 133, 135], lost: 5, label: 'Hiryū’s torpedo planes', who: 'Tomonaga', keys: [
    { t: 115, x: -2, z: -40, w: 7, d: 3, h: 6, alive: 1 }, { t: 118, x: 0, z: -42 }, { t: 123, x: 21, z: -48, h: 4, gone: 0 }, { t: 125.4, x: 30, z: -48, h: 1.1, w: 5, d: 11, gone: 3 }, { t: 127.4, x: 41, z: -48, h: 1.6, gone: 5 }, { t: 129, x: 36, z: -57, h: 4 }, { t: 134, x: -6, z: -52, w: 7, d: 3 } ] }),
  air('tomonagaEscort', 'japan', 'zero', 6, { from: ['hiryu', 116.5, 118], to: ['hiryu', 133, 135], lost: 2, keys: [
    { t: 115, x: 1, z: -37, w: 6, d: 2, h: 7.5, alive: 1 }, { t: 118, x: 2, z: -40 }, { t: 123, x: 21, z: -43, gone: 0 }, { t: 126, x: 31, z: -42, h: 5, gone: 2 }, { t: 129, x: 34, z: -53 }, { t: 134, x: -6, z: -49 } ] }),

  // From Midway itself.
  air('patrolBoat', 'america', 'pby', 1, { from: ['midway', 0, 1], label: 'Flying boat', keys: [
    { t: 0, x: 26, z: 48, w: 1, d: 1, h: 6 }, { t: 9, x: -22, z: 0 }, { t: 14, x: -26, z: 2 }, { t: 22, x: -14, z: 14 }, { t: 30, x: 24, z: 46 } ], to: ['midway', 30, 31] }),
  air('marines', 'america', 'wildcat', 25, { from: ['midway', 13, 16], to: ['midway', 28, 31], lost: 15, label: 'Marine fighters', keys: [
    { t: 12, x: 30, z: 52, w: 10, d: 5, h: 9.5, alive: 1 }, { t: 18, x: 25, z: 46, gone: 0 }, { t: 21, x: 28, z: 49, w: 18, d: 14, h: 8, gone: 9 }, { t: 25, x: 31, z: 52, gone: 15 }, { t: 30, x: 34, z: 55, w: 8, d: 5, h: 4 } ] }),
  air('avengers', 'america', 'avenger', 6, { from: ['midway', 15, 16.5], to: ['midway', 44, 46], lost: 5, label: 'Avengers and Marauders', keys: [
    { t: 14, x: 30, z: 48, w: 5, d: 2, h: 5, alive: 1 }, { t: 18, x: 20, z: 40 }, { t: 32, x: -14, z: 6, h: 3, gone: 0 }, { t: 35.5, x: -24, z: -8, h: 1.2, gone: 3 }, { t: 37.5, x: -30, z: -16, gone: 5 }, { t: 40, x: -20, z: 2, h: 2 }, { t: 45, x: 24, z: 44 } ] }),
  air('marauders', 'america', 'b26', 4, { from: ['midway', 15.5, 17], to: ['midway', 44, 46], lost: 2, keys: [
    { t: 14, x: 34, z: 46, w: 6, d: 2, h: 5, alive: 1 }, { t: 18, x: 25, z: 38 }, { t: 32, x: -8, z: 10, h: 3, gone: 0 }, { t: 35.6, x: -22, z: 3, h: 1.4, gone: 1 }, { t: 37.5, x: -31, z: -2, gone: 2 }, { t: 40, x: -18, z: 7, h: 2 }, { t: 45, x: 28, z: 44 } ] }),
  air('henderson', 'america', 'dauntless', 16, { from: ['midway', 16, 18], to: ['midway', 57, 60], lost: 8, dive: ['hiryu', 44, 47], hits: 0, label: 'Marine dive bombers', keys: [
    { t: 15, x: 36, z: 47, w: 8, d: 4, h: 7, alive: 1 }, { t: 19, x: 32, z: 40 }, { t: 40, x: -2, z: 8, gone: 0 }, { t: 44, x: -12, z: -2, h: 6, gone: 3 }, { t: 48, x: -18, z: -8, h: 4, gone: 7 }, { t: 51, x: -4, z: 12, gone: 8 }, { t: 58, x: 28, z: 48 } ] }),
  air('vindicators', 'america', 'dauntless', 11, { from: ['midway', 17, 18.5], to: ['midway', 59, 62], lost: 4, dive: ['haruna', 47.5, 49.5], hits: 0, keys: [
    { t: 15, x: 40, z: 45, w: 7, d: 3, h: 6, alive: 1 }, { t: 19, x: 36, z: 38 }, { t: 43, x: -8, z: 16, gone: 0 }, { t: 47, x: -26, z: 10, h: 5, gone: 1 }, { t: 51, x: -30, z: 14, h: 3.5, gone: 3 }, { t: 60, x: 26, z: 50, gone: 4 } ] }),
  air('fortresses', 'america', 'b17', 15, { from: ['midway', 3, 5], to: ['midway', 60, 63], label: 'B-17s', keys: [
    { t: 2, x: 24, z: 54, w: 14, d: 7, h: 12, alive: 1 }, { t: 6, x: 14, z: 52 }, { t: 24, x: -36, z: 42 }, { t: 42, x: -28, z: 14 }, { t: 48, x: -17, z: -4 }, { t: 53, x: 4, z: 10 }, { t: 61, x: 28, z: 50 } ] }),

  // Enterprise and Hornet, launched from 7:05.
  air('mcclusky', 'america', 'dauntless', 30, { from: ['enterprise', 34, 39], to: ['enterprise', 104, 107], lost: 14, dive: ['kaga', 83.4, 87], hits: 4, label: 'Enterprise dive bombers', who: 'McClusky', keys: [
    { t: 33, x: 52, z: -45, w: 11, d: 5, h: 11, alive: 1 }, { t: 44, x: 50, z: -42 }, { t: 63, x: 2, z: 12 }, { t: 70, x: -24, z: 24 }, { t: 75, x: -30, z: 18 }, { t: 83, x: -15, z: 7, gone: 0 },
    { t: 88, x: -8, z: 12, h: 5, gone: 4 }, { t: 92, x: 14, z: 6, h: 4, gone: 7 }, { t: 105, x: 46, z: -28, gone: 14 } ] }),
  air('best', 'america', 'dauntless', 3, { from: ['enterprise', 38, 39.5], to: ['enterprise', 105, 107], dive: ['akagi', 89, 90], hits: 1, label: 'Best’s three', keys: [
    { t: 33, x: 56, z: -40, w: 3, d: 1, h: 11, alive: 1 }, { t: 44, x: 54, z: -37 }, { t: 63, x: 6, z: 17 }, { t: 70, x: -20, z: 29 }, { t: 75, x: -26, z: 23 }, { t: 83, x: -12, z: 12 },
    { t: 88.5, x: -4, z: 8, h: 7 }, { t: 92, x: 16, z: 2, h: 4 }, { t: 106, x: 46, z: -30 } ] }),
  // Hornet's fighters and dive bombers flew past to the north and never saw the enemy. Their exact course is disputed.
  air('hornetBombers', 'america', 'dauntless', 34, { from: ['hornet', 34, 39], to: ['hornet', 98, 103], lost: 2, label: 'Hornet’s bombers', who: 'miss the fleet', keys: [
    { t: 33, x: 58, z: -50, w: 11, d: 6, h: 11, alive: 1 }, { t: 45, x: 52, z: -51 }, { t: 68, x: -34, z: -46 }, { t: 74, x: -42, z: -40, gone: 0 }, { t: 98, x: 46, z: -36, gone: 2 }, { t: 104, x: 50, z: -30 } ] }),
  air('hornetFighters', 'america', 'wildcat', 10, { from: ['hornet', 34, 37], lost: 10, keys: [
    { t: 33, x: 60, z: -56, w: 6, d: 3, h: 12, alive: 1 }, { t: 45, x: 52, z: -57 }, { t: 60, x: -8, z: -52 }, { t: 66, x: -14, z: -58, gone: 0 }, { t: 82, x: 26, z: -58, gone: 10 } ] }),
  air('vt8', 'america', 'devastator', 15, { from: ['hornet', 40, 43], lost: 15, label: 'Torpedo Squadron 8', who: 'Waldron', keys: [
    { t: 39, x: 50, z: -36, w: 8, d: 3, h: 3, alive: 1 }, { t: 45, x: 46, z: -34 }, { t: 62, x: 2, z: -24, gone: 0 }, { t: 65, x: -6, z: -16, h: 1.2, gone: 4 }, { t: 69, x: -14, z: -4, gone: 14 }, { t: 70.5, x: -18, z: 1, gone: 15 } ] }),
  air('vt6', 'america', 'devastator', 14, { from: ['enterprise', 41, 45], to: ['enterprise', 100, 103], lost: 10, label: 'Torpedo Squadron 6', who: 'Lindsey', keys: [
    { t: 40, x: 50, z: -31, w: 8, d: 3, h: 3, alive: 1 }, { t: 47, x: 44, z: -28 }, { t: 67, x: 4, z: 20, gone: 0 }, { t: 71, x: -5, z: 15, h: 1.2, gone: 3 }, { t: 76, x: -14, z: 2, gone: 9 }, { t: 79, x: -20, z: -8, gone: 10 }, { t: 84, x: -8, z: -24, h: 3 }, { t: 101, x: 44, z: -34 } ] }),
  // Yorktown, launched from 8:38.
  air('leslie', 'america', 'dauntless', 17, { from: ['yorktown', 53, 57], to: ['enterprise', 102, 105], lost: 2, dive: ['soryu', 87.2, 89.8], hits: 3, label: 'Yorktown dive bombers', who: 'Leslie', keys: [
    { t: 52, x: 40, z: -50, w: 8, d: 4, h: 11, alive: 1 }, { t: 59, x: 36, z: -46 }, { t: 82, x: 2, z: -16 }, { t: 87, x: -4, z: -14, gone: 0 }, { t: 91, x: 0, z: -24, h: 4 }, { t: 103, x: 44, z: -36, gone: 2 } ] }),
  air('vt3', 'america', 'devastator', 12, { from: ['yorktown', 54, 58], lost: 12, label: 'Torpedo Squadron 3', who: 'Massey', keys: [
    { t: 53, x: 40, z: -46, w: 7, d: 3, h: 3, alive: 1 }, { t: 60, x: 34, z: -42 }, { t: 78, x: 13, z: -17, gone: 0 }, { t: 82, x: 9, z: -15, h: 1.2, gone: 4 }, { t: 87, x: 1, z: -9, gone: 9 }, { t: 90, x: 0, z: -19, gone: 10 }, { t: 101, x: 32, z: -42, gone: 12 } ] }),
  air('thach', 'america', 'wildcat', 6, { from: ['yorktown', 56, 58], to: ['enterprise', 102, 104], lost: 1, keys: [
    { t: 53, x: 42, z: -43, w: 4, d: 2, h: 4.5, alive: 1 }, { t: 60, x: 36, z: -40 }, { t: 78, x: 15, z: -20, gone: 0 }, { t: 82, x: 13, z: -20, gone: 1, wild: 1 }, { t: 90, x: 10, z: -22 }, { t: 103, x: 44, z: -36 } ] }),
  air('yorktownPatrol', 'america', 'wildcat', 20, { from: ['yorktown', 99, 103], to: ['enterprise', 131, 134], orbit: true, lost: 4, label: 'Wildcats', keys: [
    { t: 98, x: 34, z: -46, w: 14, d: 14, h: 7, alive: 1 }, { t: 103, x: 27, z: -43 }, { t: 109, x: 31, z: -46, gone: 0 }, { t: 113, x: 34, z: -46, gone: 1 }, { t: 122, x: 28, z: -47, h: 5 }, { t: 127, x: 32, z: -48, gone: 4 }, { t: 132, x: 46, z: -38 } ] }),
  // The afternoon strike: Yorktown's and Enterprise's bombers together, from Enterprise.
  air('gallaher', 'america', 'dauntless', 24, { from: ['enterprise', 131, 134], to: ['enterprise', 152, 156], lost: 3, dive: ['hiryu', 141.6, 145], hits: 4, label: 'Dive bombers', who: 'Gallaher', keys: [
    { t: 130, x: 44, z: -40, w: 10, d: 5, h: 11, alive: 1 }, { t: 135, x: 38, z: -44 }, { t: 141, x: -26, z: -48, gone: 0 }, { t: 146, x: -8, z: -48, h: 5, gone: 3 }, { t: 153, x: 44, z: -36 } ] }),
];

export const UNITS = [...SHIPS, ...PLANES];

// Torpedo tracks: [fired by, at ship, first second, last second, hits].
export const TORPEDOES = [
  ['avengers', 'hiryu', 35, 38, 0, 2], ['marauders', 'akagi', 35, 38, 0, 3], ['vt8', 'soryu', 69, 72, 0, 1], ['vt6', 'kaga', 74, 77.5, 0, 5],
  ['vt3', 'hiryu', 85, 88.5, 0, 5], ['tomonaga', 'yorktown', 125, 127, 2, 4],
];
export const PLACES = { midway: MIDWAY };

// The strategy this battle teaches: one short line a side for each chapter, written for someone new to military history.
export const STRATEGY = "Set a trap";
export const LESSONS = [
  { america: "Wait east of Midway, out of sight.", japan: "Bomb the island, then meet whatever fleet comes.", why: "American codebreakers had read much of the Japanese plan. Three carriers were already waiting." },
  { america: "Get every plane into the air.", japan: "Wreck the island’s airfield.", why: "Radar gave warning. The bombs wrecked buildings but the runways stayed usable, so a second attack was needed." },
  { america: "Hit the fleet with every plane from the island.", japan: "Rearm the reserve for a second raid on the island.", why: "None of the island’s bombers scored a hit, but they kept Nagumo busy. He ordered his reserve rearmed with bombs." },
  { america: "Find the carriers and strike them.", japan: "Land the Midway strike, then rearm for ships.", why: "Nagumo wanted torpedoes put back on his planes, but first he had to land. The rearming went on in closed hangars." },
  { america: "Hit the carriers with torpedoes.", japan: "Keep the fleet turning and the decks clear.", why: "35 of 41 planes were lost and no torpedo hit. But the attacks kept the Japanese busy, and no counterstrike could leave the decks." },
  { america: "Dive on the decks from above.", japan: "Launch the strike at last.", why: "Two groups of dive bombers arrived at the same moment, by luck. The Japanese planes were fuelled and partly armed in the hangars, and the fires could not be stopped." },
  { america: "Keep Yorktown fighting.", japan: "Hit back with the one carrier left.", why: "Wildcats shot down most of Hiryū’s bombers, but seven got through. Yorktown stopped, burning." },
  { america: "Get Yorktown moving again.", japan: "Finish the carrier.", why: "The torpedo planes took her for a different, undamaged carrier. Two torpedoes hit and she was abandoned." },
  { america: "Find Hiryū, and strike out of the sun.", japan: "Save the last carrier.", why: "A scout from the crippled Yorktown found her. Dive bombers came out of the afternoon sun, and four bombs hit her forward deck." },
  { america: "Hold what is left.", japan: "Save what can be saved.", why: "All four Japanese carriers were lost for one American, Yorktown. The trap worked because the Americans had read the plan." },
];
export const IDEA = "Learn the enemy’s plan, and wait for him where he will not look.";
