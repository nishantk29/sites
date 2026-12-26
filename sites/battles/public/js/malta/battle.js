// The Siege of Malta, 18 May to 13 September 1565. North is -z, east is +x, one unit is 28 m on the real shoreline.
// Places come from the terrain; where each body of men stood is an estimate from the written accounts, and four months
// are squeezed into under three minutes (DAYS below says which day each moment stands for). Dates are in the old Julian
// calendar the sources use. Sources are listed on the page.

import { fillKeys, poseAt } from '../engine/timeline.js';

export const MEN_PER_FIGURE = 50;
export const SHIPS_PER_GALLEY = 5;
export const DURATION = 166;

// Picture time to day of the siege. Day 1 is 18 May. Assaults get more time than the weeks of digging between them.
export const DAYS = [
  [0, 1], [8, 2], [16, 6], [17, 7], [35, 17], [51, 30], [56, 32], [64, 37], [69, 38], [80, 49], [87, 59], [102, 59.9],
  [103, 60], [109, 80], [111, 82], [118, 82.9], [119, 84], [122, 93], [128, 96], [134, 107], [139, 112], [141, 113],
  [149, 114], [156, 117], [166, 119],
];
export function dayAt(t) {
  let i = 0;
  while (i < DAYS.length - 2 && DAYS[i + 1][0] <= t) i++;
  const [a, p] = DAYS[i], [b, q] = DAYS[i + 1];
  return Math.floor(p + (q - p) * Math.min(1, Math.max(0, (t - a) / (b - a))) + 1e-6);
}
export function dateAt(t) {
  const months = [['May', 31], ['June', 30], ['July', 31], ['August', 31], ['September', 30]];
  let d = dayAt(t) + 17, m = 0;
  while (d > months[m][1]) d -= months[m++][1];
  return `${d} ${months[m][0]}`;
}

// focus: the units whose names show during the chapter.
export const CHAPTERS = [
  { t: 0, focus: ['fleet', 'janissaries', 'elmo', 'birgu', 'senglea'], title: 'The fleet arrives', text: 'About 190 Ottoman ships are sighted on 18 May. The army lands in the south-east, out of this picture, and camps on the Marsa, the flat ground at the head of the harbour. Grand Master Jean de Valette has perhaps 500 knights and 6,000 to 8,000 soldiers and Maltese militia. Farm families crowd inside the walls.' },
  { t: 17, focus: ['janissaries', 'sipahis', 'elmo', 'birgu'], title: 'St Elmo first', text: 'The fleet needs a sheltered harbour, and the small star fort of St Elmo guards the way into it. Mustafa Pasha’s men drag heavy guns over bare rock and open fire in the last week of May. They expect the fort to fall within days.' },
  { t: 35, focus: ['dragut', 'janissaries', 'elmo', 'birgu'], title: 'Boats in the dark', text: 'The corsair Dragut, governor of Tripoli, arrives and sets guns on both headlands, so St Elmo is hit from three sides. On 3 June the janissaries take its outwork. Each night boats from Birgu bring fresh men across and carry the wounded back.' },
  { t: 51, focus: ['janissaries', 'sipahis', 'dragut', 'elmo'], title: 'St Elmo falls', text: 'A great assault fails on 16 June. Two days later Dragut is fatally hurt beside his guns. The boats can no longer get through, and at dawn on 23 June the fort is stormed. Nearly all of about 1,500 men who fought there are dead, and several thousand Ottoman soldiers.' },
  { t: 69, focus: ['fleet', 'boats', 'littleRelief', 'birgu', 'senglea'], title: 'The ring closes', text: 'The Ottoman fleet moves into Marsamxett. Guns now face Birgu and Senglea from every height. In early July about 700 men from Sicily slip through the lines at night into Birgu. To avoid the guns of St Angelo, the besiegers haul about 100 boats overland into the Grand Harbour.' },
  { t: 87, focus: ['hasan', 'boats', 'tenBoats', 'shore', 'birgu'], title: 'Senglea, by land and water', text: 'On 15 July Hasan of Algiers attacks Fort St Michael while boats strike the far shore, where stakes in the water hold them off. Ten more boats, packed with soldiers, round the point and meet a hidden battery at the waterline. By the defenders’ accounts nine are sunk and about 800 men drown.' },
  { t: 103, focus: ['janissaries', 'sick', 'mdina', 'birgu', 'senglea'], title: 'The seventh of August', text: 'After weeks of shelling, both towns are attacked at once and the walls are breached. Then the attackers fall back. About 100 riders from Mdina, the old capital, have burned the camp on the Marsa and killed the sick and wounded there. The besiegers think a relief army has come.' },
  { t: 119, focus: ['janissaries', 'volunteers', 'birgu', 'senglea'], title: 'The breach at Castile', text: 'Around 18 August part of Birgu’s wall comes down, by a mine in most accounts. De Valette, about 70, goes to the breach himself and is wounded in the leg. A siege tower is brought up and shot to pieces. Both sides are worn out by heat, hunger and disease.' },
  { t: 134, focus: ['fleet', 'janissaries', 'sipahis', 'birgu'], title: 'Relief', text: 'On 7 September about 8,000 soldiers from Sicily land in the north of the island. The Ottoman army burns its camps, pulls its guns off the hills and falls back to the ships in Marsamxett.' },
  { t: 149, focus: ['fleet', 'janissaries', 'sortie', 'birgu', 'senglea'], title: 'The fleet leaves', text: 'Hearing how small the relief army is, Mustafa turns to fight it inland and is driven back to the shore at St Paul’s Bay. The fleet sails around 12 September. A third of the knights are dead, thousands of Maltese, and at least 10,000 of the besiegers. In March 1566 de Valette founds a new city, Valletta, on the hill where the guns had stood.' },
];

// The deciding moment, drawn a second time close up (engine/moment.js, notes/moments.md): when, what one figure stands
// for in that picture, and the sentence shown beside it.
export const MOMENT = {
  from: 26, to: 35.4, scale: '50',
  says: 'The star is Fort St Elmo. By day the guns crack it. The brass that fills the cracks stands for the men the boats bring at night.',
};

// A day passes in about five seconds here, so the clock runs a little slower while the fort holds out.
// Long marches and the assaults run slower too, so that men walk, climb and row instead of flying.
export const PACE = [
  { t0: 5.4, t1: 16.8, rate: 0.6 }, { t0: 17, t1: 24, rate: 0.7 }, { t0: 26, t1: 67, rate: 0.75 }, { t0: 73, t1: 83, rate: 0.5 }, { t0: 87, t1: 92.4, rate: 0.45 }, { t0: 92.4, t1: 100, rate: 0.6 },
  { t0: 109, t1: 118.5, rate: 0.6 }, { t0: 121, t1: 133, rate: 0.75 }, { t0: 133, t1: 149, rate: 0.52 }, { t0: 149, t1: 156, rate: 0.6 },
];

// side: ottoman | order. kind picks how a figure is drawn. show: when the unit is on the picture (default: always).
// afloat: keep to the water. ferry: may cross water in small boats. Otherwise men keep to dry land.
const MUSTER = [
  { id: 'fleet', side: 'ottoman', kind: 'galley', figures: 34, label: 'The Ottoman fleet', who: 'Piyale Pasha', tag: [0, 0], afloat: true, show: [[0, 14], [66, 170]], keys: [
    { t: 0, x: 44, z: -62, w: 18, d: 46, a: 112 }, { t: 14, x: 106, z: -36 },
    { t: 15, x: 48, z: -60, w: 14, d: 46, a: -70 }, { t: 67 }, { t: 71, x: 14, z: -55, w: 6, d: 50, a: -95 },
    { t: 76, x: -13, z: -43, w: 9, d: 46, a: -122 }, { t: 151 }, { t: 157, x: 16, z: -54, w: 7, d: 50, a: -98 },
    { t: 164, x: 55, z: -60, w: 18, d: 46, a: -100 }, { t: 170, x: 78, z: -64 } ] },
  { id: 'janissaries', side: 'ottoman', kind: 'janissary', figures: 110, label: 'Janissaries', who: 'Mustafa Pasha', tag: [0, 0], show: [[3, 157]], keys: [
    { t: 0, x: 24, z: 70, w: 8, d: 14, a: -80 }, { t: 3 }, { t: 9, x: -8, z: 58, w: 7, d: 17 }, { t: 12.8, x: -26, z: 56, w: 10, d: 10 }, { t: 15.6, x: -36, z: 50, w: 18, d: 7, a: 0 },
    { t: 18 }, { t: 22, x: -38, z: 8, w: 7, d: 17, a: 35 }, { t: 27, x: 2, z: -27, w: 15, d: 8, a: 55 },
    { t: 35 }, { t: 39.4, x: 14, z: -36, w: 12, d: 7, wild: 0.6 }, { t: 42, x: 5, z: -30, w: 15, d: 8, alive: 0.9, wild: 0 },
    { t: 50 }, { t: 54, x: 17, z: -38.5, w: 11, d: 7, wild: 1, alive: 0.84 }, { t: 58, x: 6, z: -30, w: 15, d: 8, alive: 0.76, wild: 0 },
    { t: 60 }, { t: 64.4, x: 19.5, z: -39.5, w: 10, d: 7, wild: 1, alive: 0.68 }, { t: 67, x: 22, z: -41, alive: 0.62 }, { t: 68.6 },
    { t: 72, x: 0, z: -24, w: 8, d: 13, a: -130, wild: 0 }, { t: 77, x: -42, z: 32, a: 170 }, { t: 82, x: -4, z: 56, a: 100 },
    { t: 86, x: 27, z: 39, w: 15, d: 6, a: 0 }, { t: 108 }, { t: 111, x: 25, z: 28.5, w: 11, d: 4, wild: 1, alive: 0.54 },
    { t: 114, x: 24, z: 25.5, w: 10, alive: 0.5 }, { t: 117, x: 27, z: 38, w: 15, d: 6, alive: 0.47, wild: 0 },
    { t: 119.4 }, { t: 124.4, x: 43, z: 23, w: 11, d: 5, a: 0, wild: 0.8, alive: 0.44 }, { t: 129, x: 44, z: 19.5, wild: 1, alive: 0.4 },
    { t: 133, x: 42, z: 34, w: 13, wild: 0 }, { t: 146, x: -6, z: 55, w: 7, d: 12, a: -80 },
    { t: 149.6, x: -38, z: 52, d: 7, a: -60 }, { t: 151.4, x: -50, z: 41, w: 5, a: 0 }, { t: 153, x: -42, z: 20, a: 10 },
    { t: 155, x: -28, z: -10, w: 14, d: 7, a: 60 }, { t: 157, x: -21, z: -22 } ] },
  { id: 'sipahis', side: 'ottoman', kind: 'foot', figures: 130, label: 'Foot soldiers and sipahis', tag: [0, 0], show: [[3, 156]], keys: [
    { t: 0, x: 34, z: 70, w: 8, d: 16, a: -80 }, { t: 3 }, { t: 8.6, x: 0, z: 61, w: 8, d: 18 }, { t: 17, x: -50, z: 50, w: 15, d: 9, a: 0 },
    { t: 20 }, { t: 25, x: -30, z: -4, w: 8, d: 17, a: 50 }, { t: 30, x: -6, z: -20, w: 20, d: 7, a: 55 },
    { t: 50, alive: 0.93 }, { t: 54.4, x: 10, z: -33, w: 14, wild: 0.8, alive: 0.86 }, { t: 58.4, x: -4, z: -21, w: 20, wild: 0, alive: 0.82 },
    { t: 60.4 }, { t: 65, x: 13, z: -34, w: 14, wild: 0.9, alive: 0.76 }, { t: 69 }, { t: 74, x: -38, z: 10, w: 8, d: 14, a: -140, wild: 0 },
    { t: 77, x: -37, z: 33, a: 170 }, { t: 80, x: -14, z: 52, a: 120 }, { t: 85, x: 8, z: 47, w: 14, d: 7, a: 15 }, { t: 87 }, { t: 90, x: 21, z: 41, w: 11, d: 5 }, { t: 92.4, x: 23, z: 31, w: 9, wild: 0.8, alive: 0.7 },
    { t: 98, x: 23, z: 29.8, alive: 0.65 }, { t: 100, x: 21, z: 41, w: 11, wild: 0 }, { t: 102.6, x: 10, z: 46, w: 14, d: 7 }, { t: 106.4 }, { t: 109.6, x: 21, z: 41, w: 11, d: 5 }, { t: 112, x: 23, z: 30.8, w: 9, wild: 1, alive: 0.58 },
    { t: 114.6, x: 23, z: 31.4, wild: 0.8 }, { t: 117, x: 21, z: 41, w: 11, wild: 0, alive: 0.55 }, { t: 120, x: 9, z: 47, w: 14, d: 7 }, { t: 133.4, alive: 0.49 }, { t: 138.6, x: -24, z: 53, w: 7, d: 12, a: -80 },
    { t: 140.9, x: -38, z: 52, d: 8, a: -60 }, { t: 143.1, x: -50, z: 41, w: 5, a: 0 }, { t: 145.1, x: -45, z: 28, w: 6, d: 10, a: 10 }, { t: 148.8, x: -40, z: 4, w: 7, a: 20 }, { t: 153, x: -22, z: -16, w: 14, d: 6, a: 60 }, { t: 156, x: -17, z: -25 } ] },
  { id: 'volunteers', side: 'ottoman', kind: 'volunteer', figures: 116, label: 'Volunteers', tag: [0, 0], show: [[5, 158]], keys: [
    { t: 0, x: 44, z: 70, w: 8, d: 15, a: -80 }, { t: 5 }, { t: 10.4, x: 6, z: 60, w: 8, d: 17 }, { t: 18.6, x: -28, z: 58, w: 18, d: 7, a: 0 },
    { t: 69, alive: 0.95 }, { t: 75, x: 14, z: 58, w: 8, d: 16, a: 85 }, { t: 81, x: 62, z: 26, w: 14, d: 8, a: -40 },
    { t: 108 }, { t: 111, x: 51, z: 18, w: 10, d: 7, wild: 1, a: -45, alive: 0.86 }, { t: 114, x: 48.5, z: 15.5, alive: 0.8 },
    { t: 117, x: 61, z: 26, w: 14, d: 8, wild: 0, alive: 0.76 }, { t: 121 }, { t: 124, x: 53, z: 18, w: 10, d: 7, wild: 0.8 },
    { t: 129, x: 50, z: 14.5, wild: 1, alive: 0.66 }, { t: 134, x: 60, z: 27, w: 13, d: 7, wild: 0, alive: 0.6 },
    { t: 143, x: 10, z: 60, w: 7, d: 14, a: -85 }, { t: 149, x: -38, z: 53, d: 8, a: -60 }, { t: 151, x: -50, z: 41, w: 5, a: 0 }, { t: 152.6, x: -43, z: 26 },
    { t: 155, x: -34, z: -2, w: 7, d: 12, a: 40 },
    { t: 158, x: -24, z: -20, w: 12, d: 5, a: 60 } ] },
  { id: 'sick', side: 'ottoman', kind: 'volunteer', figures: 20, label: 'The camp and its hospital', tag: [0, 0], show: [[76, 141]], keys: [
    { t: 0, x: -50, z: 50, w: 16, d: 9 }, { t: 113.5 }, { t: 116, alive: 0.25, wild: 1 }, { t: 141, alive: 0.2 } ] },
  { id: 'dragut', side: 'ottoman', kind: 'corsair', figures: 30, label: 'Dragut’s corsairs', tag: [0, 0], show: [[35, 74]], keys: [
    { t: 0, x: -14, z: -67, w: 9, d: 5, a: 100 }, { t: 35, x: -4, z: -67 }, { t: 37.5, x: 5, z: -65, w: 8, d: 4, a: 160 }, { t: 74, alive: 0.85 } ] },
  { id: 'hasan', side: 'ottoman', kind: 'corsair', figures: 48, label: 'Algerians', who: 'Hasan Pasha', tag: [0, 0], show: [[74, 156]], keys: [
    { t: 0, x: -72, z: 40, w: 7, d: 9, a: 90 }, { t: 74 }, { t: 79, x: -30, z: 52, a: 95 }, { t: 85, x: 30, z: 47, w: 12, d: 5, a: 0 },
    { t: 88 }, { t: 91, x: 26, z: 30, w: 10, d: 4, wild: 0.9, alive: 0.9 }, { t: 97, x: 25, z: 27, wild: 1, alive: 0.62 },
    { t: 101, x: 34, z: 46, w: 11, d: 4, wild: 0 }, { t: 134 }, { t: 144.6, x: -10, z: 60, w: 6, d: 8, a: -80 },
    { t: 147.6, x: -38, z: 52, a: -60 }, { t: 149.6, x: -50, z: 41, w: 5, a: 0 }, { t: 151.6, x: -43, z: 24 }, { t: 156, x: -32, z: -10, a: 60 } ] },
  { id: 'boats', side: 'ottoman', kind: 'boat', figures: 24, label: 'Boats from the Marsa', who: 'about 100 small craft', tag: [0, 0], ferry: true, show: [[71, 101]], keys: [
    { t: 0, x: -43, z: -24, w: 5, d: 6, a: 200 }, { t: 72, w: 6, d: 9 }, { t: 82, x: -36.5, z: 9, w: 9, d: 15, a: 172 }, { t: 86.6, x: -33.6, z: 17.4, w: 9, d: 15, a: 158 },
    { t: 88.2, x: -27, z: 24, w: 7, d: 9, a: 104 }, { t: 92.6, x: 5, z: 12, w: 18, d: 4, a: 68, wild: 0.4 }, { t: 97, x: 10.5, z: 13, w: 17, d: 3, a: 65, wild: 0.8, alive: 0.55 },
    { t: 101, x: -8, z: 14, w: 9, d: 7, a: -110, alive: 0.45, wild: 0 } ] },
  { id: 'tenBoats', side: 'ottoman', kind: 'boat', figures: 10, label: 'Ten boats of janissaries', tag: [0, 0], ferry: true, show: [[86, 101]], keys: [
    { t: 0, x: -12, z: 15, w: 5, d: 6, a: 75 }, { t: 90.5 }, { t: 94, x: 8, z: -0.5, w: 4, d: 7, a: 75 }, { t: 96, x: 18, z: 0.4, a: 100 },
    { t: 98, x: 21, z: 1.2, alive: 0.1, wild: 1 }, { t: 101, x: 12, z: -3, a: -90 } ] },

  { id: 'elmo', side: 'order', kind: 'garrison', figures: 16, label: 'Garrison of St Elmo', tag: [0, 0], keys: [
    { t: 0, x: 23.6, z: -42.6, w: 5, d: 5, a: -45 }, { t: 24 }, { t: 40, alive: 0.75 }, { t: 56, alive: 0.5 }, { t: 63, alive: 0.35 }, { t: 67.5, alive: 0, wild: 1 } ] },
  { id: 'crossing', side: 'order', kind: 'garrison', figures: 14, ferry: true, show: [[41, 68]], keys: [
    { t: 0, x: 28, z: 1.5, w: 2.5, d: 3, a: -10 }, { t: 41.2 }, { t: 48.8, x: 28.5, z: -34, w: 3, d: 8 }, { t: 50.6, x: 24, z: -41.5, w: 5, d: 4, a: -45 },
    { t: 53 }, { t: 57, alive: 0.8 }, { t: 63, alive: 0.55 }, { t: 67.5, alive: 0, wild: 1 } ] },
  { id: 'birgu', side: 'order', kind: 'garrison', figures: 56, label: 'Birgu', who: 'Jean de Valette', tag: [0, -3], keys: [
    { t: 0, x: 40, z: 14.4, w: 17, d: 3.4, a: -14, b: -2 }, { t: 108, alive: 0.9 }, { t: 115, alive: 0.78, wild: 0.6 }, { t: 122, alive: 0.75, wild: 0 },
    { t: 130, alive: 0.62, wild: 0.7 }, { t: 134, wild: 0 }, { t: 141, alive: 0.58 } ] },
  { id: 'senglea', side: 'order', kind: 'garrison', figures: 40, label: 'Senglea', tag: [0, 0], keys: [
    { t: 0, x: 22.6, z: 21.2, w: 10, d: 3, a: 2 }, { t: 89 }, { t: 98, alive: 0.84, wild: 0.6 }, { t: 103, wild: 0 }, { t: 110 }, { t: 116, alive: 0.62, wild: 0.6 },
    { t: 120, wild: 0 }, { t: 141, alive: 0.55 } ] },
  { id: 'shore', side: 'order', kind: 'militia', figures: 18, label: 'Maltese at the stakes', tag: [0, 0], show: [[84, 120]], keys: [
    { t: 0, x: 13.6, z: 11.5, w: 15, d: 1.6, a: 66 }, { t: 92 }, { t: 99, alive: 0.8, wild: 0.6 }, { t: 120 } ] },
  { id: 'littleRelief', side: 'order', kind: 'garrison', figures: 14, label: 'The small relief force', tag: [0, 0], ferry: true, show: [[73, 90]], keys: [
    { t: 0, x: 74, z: -2, w: 2.5, d: 8, a: -80 }, { t: 73 }, { t: 77.5, x: 54, z: -3 }, { t: 80, x: 43, z: 3.5 }, { t: 82.5, x: 37, z: 9, w: 5, d: 3 }, { t: 90 } ] },
  { id: 'mdina', side: 'order', kind: 'rider', figures: 8, label: 'Riders from Mdina', tag: [0, 0], show: [[109, 121]], keys: [
    { t: 0, x: -74, z: 38, w: 4, d: 6, a: 100 }, { t: 109 }, { t: 113.5, x: -56, z: 47, wild: 0.6 }, { t: 116, x: -46, z: 51, w: 8, wild: 1 }, { t: 121, x: -73, z: 34, w: 4, a: -80, wild: 0 } ] },
  { id: 'sortie', side: 'order', kind: 'garrison', figures: 8, label: 'Men return to St Elmo', tag: [0, 0], ferry: true, show: [[153, 170]], keys: [
    { t: 0, x: 28.5, z: -4, w: 2, d: 5, a: 0 }, { t: 154 }, { t: 159, x: 28.6, z: -33 }, { t: 162, x: 23.5, z: -42, w: 5, d: 3 } ] },
];

// A unit that is only sometimes on the picture is parked far away the rest of the time, so its name tag goes too.
const AWAY = 1e4;
export const UNITS = MUSTER.map((unit) => {
  if (!unit.show) return { ...unit, through: true };
  const track = fillKeys(unit.keys), keys = [{ ...track[0], t: -1, z: AWAY }];
  for (const [a, b] of unit.show) {
    keys.push({ ...poseAt(track, a), z: AWAY, t: a - 0.002 }, { ...poseAt(track, a), t: a });
    keys.push(...track.filter((k) => k.t > a && k.t < b), { ...poseAt(track, b), t: b }, { ...poseAt(track, b), z: AWAY, t: b + 0.002 });
  }
  return { ...unit, keys, through: true };
});

// Gun batteries: where they stand (x, z), what they fire at (to), how many guns, and when. fire: spans of firing.
export const BATTERIES = [
  { id: 'sciberras', side: 'ottoman', x: 11, z: -35, to: [21.5, -41.5], guns: 5, from: 21, until: 72, fire: [[25, 52.5], [56, 62.5]] },
  { id: 'dragutPoint', side: 'ottoman', x: 10.5, z: -62.5, to: [23, -43.5], guns: 3, from: 35.6, until: 74, fire: [[40, 52.5], [56, 62.5]] },
  { id: 'gallows', side: 'ottoman', x: 48, z: -26.5, to: [25.5, -40], guns: 3, from: 39, until: 72, fire: [[41, 52.5], [56, 62.5]] },
  { id: 'sciberrasSouth', side: 'ottoman', x: 8, z: -24, to: [28, 1], guns: 4, from: 71, until: 140, fire: [[73, 91], [103, 110], [118, 124], [130, 136]] },
  { id: 'corradino', side: 'ottoman', x: 7, z: 25, to: [19, 19], guns: 4, from: 73, until: 139, fire: [[76, 91], [103, 110], [118, 135]] },
  { id: 'margherita', side: 'ottoman', x: 26, z: 36, to: [24, 24.5], guns: 5, from: 75, until: 139, fire: [[78, 89], [103, 109.5], [118, 135]] },
  { id: 'salvatore', side: 'ottoman', x: 58, z: 11, to: [48, 12], guns: 5, from: 78, until: 139, fire: [[81, 91], [103, 110], [118, 123], [131, 136]] },
  { id: 'elmoGuns', side: 'order', up: 0.9, x: 20.8, z: -40.6, to: [9, -34], guns: 2, from: -1, until: 57, bare: true, fire: [[24, 50]] },
  { id: 'angelo', side: 'order', up: 1, x: 26.6, z: -0.2, to: [12, -31], guns: 3, from: -1, until: 999, bare: true, fire: [[24, 62], [74, 90], [104, 134]] },
  { id: 'guiral', side: 'order', x: 28.4, z: 4.8, to: [21, 1.2], guns: 5, from: 85, until: 999, bare: true, fire: [[95.6, 98.2]], quick: true },
  { id: 'castile', side: 'order', up: 0.6, x: 46, z: 13, to: [57, 14], guns: 2, from: -1, until: 999, bare: true, fire: [[80, 114], [120, 134]] },
  { id: 'michael', side: 'order', up: 1.7, x: 24, z: 24, to: [25, 35], guns: 2, from: -1, until: 999, bare: true, fire: [[78, 114], [120, 134]] },
];

// Tented camps: middle, spread, number of tents, when they stand. burn: when some of them burn.
export const CAMPS = [
  { x: -46, z: 52, rx: 24, rz: 9, tents: 44, from: 8, until: 141, burn: [113.8, 122], share: 0.6, grand: true },
  { x: -14, z: -13, rx: 13, rz: 6, tents: 12, from: 22, until: 140 },
  { x: 32, z: 49, rx: 17, rz: 5, tents: 18, from: 74, until: 141, burn: [140, 148], share: 1 },
  { x: 66, z: 22, rx: 7, rz: 7, tents: 10, from: 78, until: 140, burn: [139, 147], share: 1 },
];
export const LAST_BURN = [140, 149]; // the army burns what it cannot carry

// How far each work is broken down, 0 to 1.
export const RUIN = {
  elmo: [[24, 0], [35, 0.35], [51, 0.62], [63, 0.85]],
  ravelin: [[24, 0], [37, 0.6], [41, 0.85]],
  angelo: [[73, 0], [135, 0.22]],
  michael: [[76, 0], [89, 0.3], [109, 0.62], [116, 0.75], [135, 0.85]],
  birguWall: [[78, 0], [103, 0.2], [111, 0.5], [135, 0.62]],
  castile: [[78, 0], [103, 0.3], [111, 0.6], [122, 0.65], [123, 0.95]],
  town: [[74, 0], [103, 0.3], [135, 0.62]],
};
export const ruinAt = (id, t) => {
  const keys = RUIN[id];
  if (t <= keys[0][0]) return 0;
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) {
    const [a, p] = keys[i - 1], [b, q] = keys[i];
    return p + ((q - p) * (t - a)) / (b - a);
  }
  return keys.at(-1)[1];
};

// Moments with their own small drawings.
export const MINE = { t: 122, x: 47, z: 15 };
export const TOWER = { from: 125, hit: 131.5, start: [52, 28], end: [44.5, 19.8] };
export const STAKES = 83; // the palisade off Senglea goes in
export const FLAGS = { elmoTaken: 67.5, elmoBack: 162 };
export const TRENCHES = [
  { from: 20, to: 34, until: 999, path: [[-6, -24], [-1, -30], [3, -26], [7, -34], [11, -30], [14, -38], [17, -34], [18.5, -39.5]] },
  { from: 74, to: 86, until: 999, path: [[16, 42], [20, 37], [24, 41], [27, 33], [31, 38], [33, 30], [37, 34]] },
  { from: 104, to: 121, until: 999, path: [[58, 22], [54, 24], [54, 19], [50, 21], [49, 17]] },
];

// Night falls for the boats, before the last assault, and for the small relief force: [dusk begins, dark, first light, day].
export const NIGHTS = [[40.5, 42.5, 49, 51], [60, 61.2, 62.4, 64.5], [73, 74.5, 81, 83]];
export const nightAt = (t) => {
  for (const [a, b, c, d] of NIGHTS) if (t > a && t < d) return t < b ? (t - a) / (b - a) : t < c ? 1 : 1 - (t - c) / (d - c);
  return 0;
};

// The strategy this battle teaches: one short line a side for each chapter, written for someone new to military history.
export const STRATEGY = "Hold out";
export const LESSONS = [
  { knights: "Draw everyone inside the walls.", ottomans: "Land, and take the harbour.", why: "De Valette had perhaps 500 knights and 6,000 to 8,000 soldiers and Maltese militia. He drew them and the farm families inside the forts." },
  { knights: "Hold St Elmo as long as it takes.", ottomans: "Take St Elmo, to win a safe harbour for the fleet.", why: "The fleet needed the harbour and St Elmo guarded it. The Ottomans expected the small fort to fall in days." },
  { knights: "Keep the fort supplied by night.", ottomans: "Hit it from three sides.", why: "Dragut put guns on both headlands. Each night boats from Birgu still brought fresh men across and carried the wounded back." },
  { knights: "Buy time.", ottomans: "Storm the fort.", why: "St Elmo fell on 23 June. Nearly all of about 1,500 defenders died, and several thousand Ottoman soldiers. The fort meant to fall in days had held for about four weeks." },
  { knights: "Hold Birgu and Senglea, and wait for help.", ottomans: "Surround both towns, by land and water.", why: "About 700 men from Sicily slipped in at night. To avoid the guns of St Angelo, the besiegers hauled about 100 boats overland." },
  { knights: "Stop them at the water’s edge.", ottomans: "Strike Senglea from land and water.", why: "Stakes held the boats off one shore. A hidden battery at the waterline sank nine of ten more. By the defenders’ accounts about 800 men drowned." },
  { knights: "Hold the breaches.", ottomans: "Attack both towns at once.", why: "The walls were breached, and then the attackers fell back. Riders from Mdina had burned their camp, and they thought a relief army had come." },
  { knights: "Hold the breach at Castile.", ottomans: "Bring up a siege tower.", why: "De Valette, about 70, went to the breach himself. The tower was shot to pieces. Both sides were worn out by heat, hunger and disease." },
  { knights: "Last until help lands.", ottomans: "Fall back to the ships.", why: "On 7 September about 8,000 soldiers from Sicily landed in the north. The garrison had lasted long enough." },
  { knights: "Rebuild.", ottomans: "Fight the relief army, then go home.", why: "Mustafa turned to fight and was driven back to the shore. A third of the knights, thousands of Maltese and at least 10,000 of the besiegers were dead." },
];
export const IDEA = "Hold your strongest points as long as you can, until help arrives.";
