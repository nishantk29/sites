// Gettysburg, 1 to 3 July 1863. Places are real: `at(lat, lon)` turns a map position into field units (land.js), 56 m to the unit.
// Strengths and losses per division follow the Stone Sentinels tables, rounded to figures of 100 men. Lines are schematic:
// each division is one block, and the hours between moves are filled in smoothly. Sources are listed on the page.
import { at } from './land.js';

export const MEN_PER_FIGURE = 100;
export const DURATION = 170;

export const CHAPTERS = [
  { t: 0, title: 'A war over slavery', text: 'Eleven slaveholding states have left the Union to protect slavery, and Lincoln has declared their slaves free. In June 1863 Lee takes his army north into Pennsylvania. His men seize free Black people there and send them south into slavery. On 1 July the armies meet near Gettysburg, by chance.' },
  { t: 14, focus: ['buford', 'first', 'heth'], title: '1 July, morning: the first ridges', text: 'Buford’s Union cavalry get down from their horses and hold the ridges west of town while help comes. Heth’s Confederates press in along the Chambersburg road. Reynolds brings up the Union First Corps, stops them, and is shot dead in Herbst’s woods.' },
  { t: 33, focus: ['first', 'eleventh', 'heth', 'rodes', 'early'], title: '1 July, afternoon: the line breaks', text: 'More Confederates arrive from the north. Rodes attacks from Oak Hill, and Early strikes the end of the Union line at Barlow’s Knoll. Outnumbered on two sides, the Union troops fall back through the streets. Thousands are captured. The rest rally on Cemetery Hill.' },
  { t: 54, focus: ['twelfth', 'hays', 'birney', 'pender', 'johnson'], title: 'Overnight: the high ground', text: 'Troops of both armies march through the night to get here. Meade’s Union line takes the shape of a fishhook: Culp’s Hill is the barb, Cemetery Hill the bend, Cemetery Ridge the shank. Lee’s army lies around the outside, on Seminary Ridge, so his line is longer and his messages are slower.' },
  { t: 70, focus: ['birney', 'caldwell', 'hood', 'mclaws'], title: '2 July, afternoon: the Peach Orchard', text: 'Without orders, Sickles moves the Union Third Corps forward to higher ground at the Peach Orchard, leaving a gap behind him. Longstreet’s Confederates hit it at about 4 o’clock. The Wheatfield changes hands again and again.' },
  { t: 87, focus: ['vincent', 'fifth', 'birney', 'hood', 'mclaws'], title: '2 July, evening: Little Round Top', text: 'The hill at the end of the Union line is almost empty. Vincent’s brigade gets there just before Hood’s Texans and Alabamians climb it, and holds. Sickles’s line gives way, but fresh Union troops plug one gap after another along Cemetery Ridge.' },
  { t: 104, focus: ['greene', 'eleventh', 'johnson', 'early'], title: '2 July, dusk: Culp’s Hill', text: 'Most defenders of Culp’s Hill have been sent to help the other end of the line. Greene’s New Yorkers, about 1,400 men behind log walls, hold off Johnson’s whole division in the dark. Early’s men reach the guns on Cemetery Hill and are thrown back.' },
  { t: 117, focus: ['twelfth', 'hays', 'johnson', 'longLine'], title: '3 July: Culp’s Hill, then the guns', text: 'The Union Twelfth Corps comes back and retakes its trenches in about seven hours of fighting. Then the field goes quiet. At about 1 o’clock some 150 Confederate guns open fire on Cemetery Ridge. Most of the shells fly over the men lying there.' },
  { t: 134, focus: ['hays', 'stannard', 'heth', 'pickett'], title: '3 July, 3 pm: Pickett’s Charge', text: 'About 12,500 Confederates walk out of the trees and cross nearly a mile of open fields, under cannon fire and then rifle fire. A few hundred get over the stone wall at the bend called the Angle. They are killed, captured or driven back. It is over in about an hour.' },
  { t: 150, focus: ['hays', 'twelfth', 'sixth', 'hood', 'pender', 'pickett'], title: 'What was left', text: 'Of about 160,000 soldiers, some 46,000 to 51,000 were killed, wounded, captured or missing. Lee retreated on the night of 4 July and never led another invasion of the North. The war went on for almost two more years, and ended slavery in the United States.' },
];

// The deciding moment, drawn a second time close up (engine/moment.js, notes/moments.md): when, what one figure stands
// for in that picture, and the sentence shown beside it.
export const MOMENT = {
  from: 133, to: 157, scale: '25 to 100',
  says: 'You stand behind the Union wall and look west. The quilt unfolds as the Confederates walk, so you can see how far they have to come. The white outlines are the fallen.',
};

// Day and hour (0 to 24) through the battle, for the caption and for the light.
export const CLOCK = [
  [0, 1, 5.5], [14, 1, 8], [21, 1, 10.25], [27, 1, 11.5], [33, 1, 14], [41, 1, 15.5], [46, 1, 16], [50, 1, 16.75], [54, 1, 18.5],
  [58, 1, 21.5], [62, 2, 2], [66, 2, 6], [68, 2, 13], [78, 2, 16], [88, 2, 17.25], [97, 2, 18.75], [104, 2, 19.5], [112, 2, 20.25], [116.2, 2, 20.95],
  [117, 3, 4.5], [128, 3, 11], [131, 3, 13], [136, 3, 15], [146, 3, 15.6], [153, 3, 17.5], [158, 3, 21], [164, 4, 9], [170, 4, 18],
];
export function hourAt(t) {
  let i = 0;
  while (i < CLOCK.length - 2 && CLOCK[i + 1][0] <= t) i++;
  const [a, da, ha] = CLOCK[i], [b, db, hb] = CLOCK[i + 1];
  const all = da * 24 + ha + (db * 24 + hb - da * 24 - ha) * Math.min(1, Math.max(0, (t - a) / (b - a)));
  return { day: Math.floor(all / 24), hour: all % 24 };
}

// Troops not yet on the field wait far off the map, then step on at its edge.
const away = (shape) => ({ t: 0, x: 0, z: 900, ...shape });
const enter = (t, key) => [{ t: t - 0.01 }, { t, ...key }];
// Road ends at the edge of the map, with the turn that strings a unit out along the road.
const EMMITSBURG = { x: -38, z: 68, a: 300 }, TANEYTOWN = { x: 8, z: 68, a: 270 }, BALTIMORE = { x: 66, z: 55, a: 220 };
const PIKE = { x: -68, z: -58, a: 28 }, HARRISBURG = { x: 33, z: -68, a: 120 }, CARLISLE = { x: -4, z: -68, a: 90 };

// `a` is the way a unit faces: 0 north, 90 east, 180 south, 270 west. side: union | confederate. Horsemen fight on foot until `mounts`.
export const UNITS = [
  // --- Union -----------------------------------------------------------------------------------------------------
  { id: 'buford', side: 'union', kind: 'horse', mounts: 27.5, figures: 28, label: 'Buford’s cavalry', tag: [6, -6], keys: [
    { t: 0, x: -25.3, z: -41, w: 25, d: 1.6, a: 280 }, { t: 19 }, { t: 21.5, x: -22, z: -39, alive: 0.96 }, { t: 27, x: -13, z: -22, w: 14, a: 270 },
    { t: 46, x: -9, z: -16 }, { t: 54, x: -2, z: 14 }, { t: 70, x: -3, z: 34 }, { t: 76, x: 6, z: 52, a: 270 }, { t: 82, x: 8, z: 68 }, { t: 82.01, x: 0, z: 900 } ] },
  { id: 'first', side: 'union', kind: 'foot', figures: 71, label: 'First Corps', who: 'Reynolds, then Doubleday', tag: [6, 1], keys: [
    away({ w: 18, d: 1.8, a: 300 }), ...enter(2, EMMITSBURG), { t: 7.5, x: -20, z: 35 }, { t: 11.5, x: -9, z: 2, a: 285 },
    { t: 18.8, x: -20, z: -37.5, w: 20 }, { t: 28, x: -21, alive: 0.88, wild: 0.3 }, { t: 36 }, { t: 42, x: -16, z: -34, alive: 0.62, wild: 0.6 },
    { t: 46, x: -11.5, z: -28, w: 16, alive: 0.52 }, { t: 50, x: 4, z: -20, w: 9, d: 7, alive: 0.48, wild: 1 },
    { t: 54, x: 13, z: -5, w: 10, d: 3, a: 340, wild: 0.3 }, { t: 60, x: 21, z: -7, w: 9, d: 2, a: 360, wild: 0 }, { t: 104 }, { t: 113, alive: 0.45 } ] },
  { id: 'robinson', side: 'union', kind: 'foot', figures: 30, keys: [
    away({ w: 10, d: 1.6, a: 300 }), ...enter(12, EMMITSBURG), { t: 19, x: -10, z: 10, a: 285 }, { t: 27, x: -9, z: -44, w: 13, a: 305 },
    { t: 36 }, { t: 42, alive: 0.66, wild: 0.6 }, { t: 46, x: -7, z: -36, alive: 0.55 }, { t: 50, x: 9, z: -20, w: 6, d: 5, alive: 0.46, wild: 1 },
    { t: 55, x: 9, z: -3, w: 6, d: 2, a: 300, wild: 0 }, { t: 150, alive: 0.44 } ] },
  { id: 'eleventh', side: 'union', kind: 'foot', figures: 61, label: 'Eleventh Corps', who: 'Howard', tag: [4, -3], keys: [
    away({ w: 16, d: 1.8, a: 270 }), ...enter(20, TANEYTOWN), { t: 28, x: 9, z: 12 }, { t: 33, x: 9, z: -34, a: 330 }, { t: 37, x: 9, z: -46, w: 27, d: 1.4, a: 368 },
    { t: 41, alive: 0.86, wild: 0.4 }, { t: 46, x: 11, z: -36, w: 18, d: 4, alive: 0.62, wild: 1 }, { t: 50, x: 11, z: -18, w: 9, d: 8, alive: 0.54 },
    { t: 54, x: 14, z: -8, w: 9, d: 2.4, a: 370, wild: 0 }, { t: 105 }, { t: 111, wild: 1, alive: 0.49 }, { t: 115, wild: 0 } ] },
  { id: 'steinwehr', side: 'union', kind: 'foot', figures: 29, keys: [
    away({ w: 9, d: 1.6, a: 270 }), ...enter(24, TANEYTOWN), { t: 34, x: 11.5, z: -5, w: 8, a: 320 }, { t: 41 }, { t: 48, alive: 0.8 }, { t: 105 }, { t: 113, alive: 0.67 } ] },
  { id: 'twelfth', side: 'union', kind: 'foot', figures: 82, label: 'Twelfth Corps', who: 'Slocum', tag: [5, 3], keys: [
    away({ w: 18, d: 2, a: 220 }), ...enter(50, BALTIMORE), { t: 58, x: 33, z: 14 }, { t: 63, x: 28.5, z: 5, w: 13, d: 2.2, a: 75 }, { t: 97 },
    { t: 103, x: 6, z: 24, a: 40 }, { t: 108 }, { t: 116, x: 24.5, z: 8, w: 13, a: 65 }, { t: 121, wild: 0.4 }, { t: 128, x: 27.5, z: 4, alive: 0.91 }, { t: 131, wild: 0 } ] },
  { id: 'greene', side: 'union', kind: 'foot', figures: 14, label: 'Greene’s brigade', tag: [-2, -3], keys: [
    away({ w: 7, d: 1.4, a: 220 }), ...enter(51, BALTIMORE), { t: 59, x: 30, z: 6 }, { t: 63, x: 27.2, z: -4.9, a: 60 }, { t: 104 }, { t: 112, alive: 0.83 }, { t: 128, alive: 0.79 } ] },
  { id: 'hays', side: 'union', kind: 'foot', figures: 38, label: 'Second Corps', who: 'Hancock', tag: [6, -1], keys: [
    away({ w: 7, d: 2, a: 270 }), ...enter(55, TANEYTOWN), { t: 64, x: 3, z: 6 }, { t: 135, alive: 0.88 }, { t: 146, alive: 0.68, wild: 0.3 }, { t: 151, alive: 0.65, wild: 0 } ] },
  { id: 'gibbon', side: 'union', kind: 'foot', figures: 38, keys: [
    away({ w: 7, d: 2, a: 270 }), ...enter(57, TANEYTOWN), { t: 65, x: 2.4, z: 13 }, { t: 93 }, { t: 100, alive: 0.84 }, { t: 135, alive: 0.8 },
    { t: 144, alive: 0.7, wild: 0.6 }, { t: 149, alive: 0.55, wild: 1 }, { t: 153, wild: 0 } ] },
  { id: 'caldwell', side: 'union', kind: 'foot', figures: 32, label: 'Caldwell', tag: [6, 1], keys: [
    away({ w: 7, d: 2, a: 270 }), ...enter(59, TANEYTOWN), { t: 66, x: 2.4, z: 20.5 }, { t: 84 }, { t: 89, x: -7, z: 42, w: 8, a: 250, wild: 0.6 },
    { t: 95, x: -9, z: 44, alive: 0.62, wild: 1 }, { t: 101, x: 4, z: 28, a: 270, wild: 0 }, { t: 150, alive: 0.6 } ] },
  { id: 'stannard', side: 'union', kind: 'foot', figures: 19, label: 'Vermonters', who: 'Stannard', tag: [5, 5], keys: [
    away({ w: 5, d: 1.6, a: 270 }), ...enter(61, TANEYTOWN), { t: 68, x: 7, z: 12 }, { t: 98 }, { t: 103, x: 1.6, z: 19.5 }, { t: 141 },
    { t: 145, x: -3.4, z: 16.5, a: 355, wild: 0.2 }, { t: 150, alive: 0.82 }, { t: 156, x: 1.6, z: 19, a: 270 } ] },
  { id: 'birney', side: 'union', kind: 'foot', figures: 54, label: 'Third Corps', who: 'Sickles', tag: [4, 1], keys: [
    away({ w: 12, d: 1.8, a: 300 }), ...enter(53, EMMITSBURG), { t: 59, x: -20, z: 36 }, { t: 65, x: 0.5, z: 43, w: 10, a: 270 }, { t: 68 },
    { t: 74.5, x: -13, z: 43.5, w: 22, d: 1.4, a: 240 }, { t: 82 }, { t: 90, x: -11, z: 42.5, alive: 0.76, wild: 0.8 }, { t: 96, x: -3, z: 38, w: 14, d: 5, alive: 0.62, wild: 1 },
    { t: 102, x: 7, z: 33, w: 9, d: 2.4, a: 270, alive: 0.6, wild: 0 } ] },
  { id: 'humphreys', side: 'union', kind: 'foot', figures: 52, keys: [
    away({ w: 12, d: 1.8, a: 300 }), ...enter(50, EMMITSBURG), { t: 57, x: -17, z: 32 }, { t: 63, x: 0.5, z: 31, w: 10, a: 270 }, { t: 68 },
    { t: 74.5, x: -12.4, z: 24.6, w: 14, d: 1.4, a: 300 }, { t: 90 }, { t: 95, x: -8, z: 26, alive: 0.76, wild: 0.8 }, { t: 100, x: 1, z: 26, w: 10, d: 3, a: 270, alive: 0.6, wild: 0.8 },
    { t: 104, x: 6, z: 26, wild: 0, alive: 0.58 } ] },
  { id: 'vincent', side: 'union', kind: 'foot', figures: 28, label: 'Vincent and Weed', tag: [5, 1], keys: [
    away({ w: 8, d: 1.6, a: 220 }), ...enter(58, BALTIMORE), { t: 66, x: 24, z: 20, a: 300 }, { t: 79 }, { t: 84, x: 5, z: 44, a: 270 }, { t: 88, x: 0.4, z: 53, w: 9, d: 1.4, a: 245 },
    { t: 90, wild: 0.3 }, { t: 97, alive: 0.8 }, { t: 101, wild: 0 } ] },
  { id: 'fifth', side: 'union', kind: 'foot', figures: 81, label: 'Fifth Corps', who: 'Sykes', tag: [5, 0], keys: [
    away({ w: 14, d: 2.4, a: 220 }), ...enter(59, BALTIMORE), { t: 68, x: 22, z: 24, a: 300 }, { t: 81 }, { t: 88, x: 2, z: 42, a: 265 }, { t: 92, x: -4, z: 43.5, w: 12, d: 2, a: 250, wild: 0.6 },
    { t: 98, alive: 0.8, wild: 0.8 }, { t: 103, x: -1.5, z: 44.5, a: 265, wild: 0 }, { t: 150, alive: 0.79 } ] },
  { id: 'sixth', side: 'union', kind: 'foot', figures: 136, label: 'Sixth Corps', who: 'Sedgwick, in reserve', tag: [6, 1], keys: [
    away({ w: 16, d: 4, a: 220 }), ...enter(86, BALTIMORE), { t: 95, x: 24, z: 26, a: 300 }, { t: 101, x: 9, z: 40, w: 14, d: 5, a: 270 }, { t: 150, alive: 0.98 } ] },
  { id: 'farnsworth', side: 'union', kind: 'horse', figures: 19, label: 'Farnsworth’s cavalry', tag: [0, 4], keys: [
    away({ w: 6, d: 3, a: 270 }), ...enter(138, TANEYTOWN), { t: 146, x: -15, z: 65, a: 350 }, { t: 151 }, { t: 154, x: -13, z: 57, a: 380, wild: 0.8, alive: 0.97 }, { t: 158, x: -16, z: 65, alive: 0.94, a: 350, wild: 0 } ] },
  // --- Confederate -----------------------------------------------------------------------------------------------
  { id: 'heth', side: 'confederate', kind: 'foot', figures: 83, label: 'Heth, then Pettigrew', tag: [-6, -5], keys: [
    { t: 0, x: -58, z: -53, w: 18, d: 1.9, a: 28 }, { t: 9, x: -48, z: -48 }, { t: 13, x: -44, z: -46, w: 22, a: 105 }, { t: 20, x: -30, z: -41.5, wild: 0.3 },
    { t: 25, x: -28, alive: 0.91, wild: 0.6 }, { t: 29, x: -38, z: -44, wild: 0.2 }, { t: 35 }, { t: 41, x: -24, z: -38, alive: 0.76, wild: 0.6 }, { t: 45, x: -21, alive: 0.72, wild: 0 },
    { t: 55, x: -31, z: -30, a: 100 }, { t: 70, x: -28, z: -12 }, { t: 112 }, { t: 122, x: -21, z: -3.5, w: 15, a: 97 }, { t: 135 }, { t: 141, x: -9.5, z: 1.5, alive: 0.7 },
    { t: 146, x: -1.6, z: 5, w: 11, d: 3, alive: 0.62, wild: 0.8 }, { t: 148, alive: 0.6 }, { t: 156, x: -21, z: -2, w: 14, wild: 0.2 } ] },
  { id: 'pender', side: 'confederate', kind: 'foot', figures: 34, label: 'Hill’s Corps', tag: [-5, -1], keys: [
    away({ w: 11, d: 1.6, a: 28 }), ...enter(18, PIKE), { t: 30, x: -44, z: -45, a: 100 }, { t: 40, x: -31, z: -41 }, { t: 45, x: -18, z: -33, alive: 0.9, wild: 0.4 }, { t: 48, x: -12, z: -31, alive: 0.8 },
    { t: 56, x: -9, z: -17, a: 125, wild: 0 }, { t: 135, alive: 0.75 } ] },
  { id: 'trimble', side: 'confederate', kind: 'foot', figures: 33, keys: [
    away({ w: 11, d: 1.6, a: 28 }), ...enter(20, PIKE), { t: 32, x: -44, z: -36, a: 100 }, { t: 40, x: -31, z: -32 }, { t: 45, x: -18, z: -25, alive: 0.9, wild: 0.4 }, { t: 48, x: -13, z: -23, alive: 0.82 },
    { t: 56, x: -15, z: -12, a: 105, wild: 0 }, { t: 122, x: -24, z: -2, w: 10, a: 97 }, { t: 136 }, { t: 142, x: -11.5, z: 1.5, alive: 0.76 }, { t: 147, x: -4.5, z: 5, w: 9, alive: 0.66, wild: 0.6 },
    { t: 156, x: -23.5, z: -1, alive: 0.63, wild: 0.2 } ] },
  { id: 'rodes', side: 'confederate', kind: 'foot', figures: 80, label: 'Rodes', tag: [-2, -3], keys: [
    away({ w: 20, d: 1.8, a: 90 }), ...enter(24, CARLISLE), { t: 31, x: -9, z: -61, w: 24, a: 165 }, { t: 36, z: -57 }, { t: 42, x: -6, z: -51, alive: 0.8, wild: 0.7 },
    { t: 46, x: -3, z: -40, alive: 0.7, wild: 0.4 }, { t: 54, x: 0, z: -20, w: 20, a: 150, wild: 0 }, { t: 119 }, { t: 128, alive: 0.62 }, { t: 157 }, { t: 164, x: -10, z: -38, w: 18, a: 95, alive: 0.61 } ] },
  { id: 'early', side: 'confederate', kind: 'foot', figures: 55, label: 'Early', tag: [3, -3], keys: [
    away({ w: 16, d: 1.6, a: 120 }), ...enter(31, HARRISBURG), { t: 37, x: 25, z: -60, a: 205 }, { t: 42, x: 17.5, z: -53, wild: 0.6 }, { t: 47, x: 14, z: -38, alive: 0.88, wild: 0.4 },
    { t: 54, x: 20, z: -21, w: 13, a: 200, wild: 0 }, { t: 105 }, { t: 110, x: 16.5, z: -10.5, w: 9, wild: 1, alive: 0.8 }, { t: 115, x: 19, z: -20, w: 12, alive: 0.75, wild: 0 },
    { t: 157 }, { t: 164, x: -12, z: -25, a: 100, alive: 0.73 } ] },
  { id: 'johnson', side: 'confederate', kind: 'foot', figures: 64, label: 'Johnson', tag: [4, -3], keys: [
    away({ w: 16, d: 1.8, a: 28 }), ...enter(50, PIKE), { t: 58, x: -18, z: -36 }, { t: 63, x: 14, z: -29, a: 90 }, { t: 68, x: 37, z: -13, w: 16, a: 235 }, { t: 103 },
    { t: 108, x: 32.5, z: -3, w: 13, a: 250, wild: 0.6, alive: 0.94 }, { t: 113, x: 31.2, z: 0, a: 258, alive: 0.88 }, { t: 119, wild: 0.6 }, { t: 128, x: 31.5, alive: 0.71 }, { t: 132, x: 37, z: -8, w: 14, alive: 0.7, wild: 0 },
    { t: 156 }, { t: 160, x: 15, z: -31, a: 180 }, { t: 167, x: -16, z: -32, a: 100 } ] },
  { id: 'anderson', side: 'confederate', kind: 'foot', figures: 71, label: 'Anderson', tag: [-5, 0], keys: [
    away({ w: 20, d: 1.8, a: 28 }), ...enter(44, PIKE), { t: 54, x: -42, z: -34, a: 60 }, { t: 66, x: -23, z: 13, w: 20, a: 95 }, { t: 92 }, { t: 97, x: -10, z: 19, wild: 0.6, alive: 0.88 },
    { t: 100, x: -4, z: 18.5, w: 14, alive: 0.77, wild: 0.8 }, { t: 105, x: -23, z: 15, w: 20, alive: 0.75, wild: 0 }, { t: 146 }, { t: 152, alive: 0.7 } ] },
  { id: 'hood', side: 'confederate', kind: 'foot', figures: 74, label: 'Hood', tag: [-5, 2], keys: [
    away({ w: 20, d: 1.8, a: 60 }), ...enter(57, { x: -70, z: -14 }), { t: 67, x: -52, z: 10, a: 65 }, { t: 74, x: -36, z: 42 }, { t: 78, x: -28.5, z: 50, w: 22, a: 72 }, { t: 80 },
    { t: 87, x: -13, z: 51.5, w: 19, alive: 0.88, wild: 0.6 }, { t: 92, x: -6.5, z: 53, w: 17, alive: 0.76, wild: 0.9 }, { t: 98, alive: 0.69 }, { t: 104, x: -10, z: 52, w: 16, wild: 0.2 },
    { t: 152 }, { t: 162, x: -28, z: 46, w: 18, alive: 0.68, wild: 0 } ] },
  { id: 'mclaws', side: 'confederate', kind: 'foot', figures: 69, label: 'McLaws', who: 'Longstreet’s Corps', tag: [-6, 0], keys: [
    away({ w: 20, d: 1.8, a: 60 }), ...enter(61, { x: -70, z: -18 }), { t: 71, x: -52, z: 6, a: 65 }, { t: 78, x: -29, z: 33, w: 18, a: 85 }, { t: 85 },
    { t: 91, x: -17, z: 37, alive: 0.88, wild: 0.5 }, { t: 97, x: -8.5, z: 38, alive: 0.74, wild: 0.9 }, { t: 105, x: -18, z: 37, w: 16, alive: 0.69, wild: 0 }, { t: 152 }, { t: 162, x: -28, z: 30, alive: 0.68 } ] },
  { id: 'pickett', side: 'confederate', kind: 'foot', figures: 55, label: 'Pickett', tag: [-8, 3], keys: [
    away({ w: 14, d: 1.8, a: 28 }), ...enter(100, PIKE), { t: 112, x: -40, z: -30, a: 60 }, { t: 122, x: -20.5, z: 12.5, w: 13, a: 88 }, { t: 135 }, { t: 141, x: -8.5, z: 15, alive: 0.84 },
    { t: 146, x: -0.6, z: 12.2, w: 8, d: 3.4, alive: 0.62, wild: 1 }, { t: 149, x: 0.2, alive: 0.5 }, { t: 157, x: -21, z: 12, w: 11, alive: 0.47, wild: 0.3 } ] },
  // --- Cannon: one stands for about six guns ----------------------------------------------------------------------
  { id: 'hillGuns', side: 'union', kind: 'gun', figures: 8, keys: [ away({ w: 7, d: 1.6, a: 320 }), ...enter(38, { x: 13, z: -6.8 }) ] },
  { id: 'ridgeGuns', side: 'union', kind: 'gun', figures: 5, keys: [ away({ w: 13, d: 0.4, a: 270 }), ...enter(66, { x: 0.8, z: 10 }) ] },
  { id: 'southGuns', side: 'union', kind: 'gun', figures: 7, keys: [ away({ w: 13, d: 0.4, a: 270 }), ...enter(100, { x: 0, z: 28 }) ] },
  { id: 'topGuns', side: 'union', kind: 'gun', figures: 1, keys: [ away({ w: 1, d: 1, a: 270 }), ...enter(90, { x: 1.4, z: 51.6 }) ] },
  { id: 'herrGuns', side: 'confederate', kind: 'gun', figures: 4, keys: [ { t: 0, x: 0, z: 900, w: 9, d: 0.4, a: 105 }, ...enter(12, { x: -47, z: -47 }), { t: 50 }, { t: 50.01, z: 900 } ] },
  { id: 'oakGuns', side: 'confederate', kind: 'gun', figures: 3, keys: [ away({ w: 6, d: 0.4, a: 165 }), ...enter(31, { x: -10, z: -60 }), { t: 58 }, { t: 58.01, z: 900 } ] },
  { id: 'bennerGuns', side: 'confederate', kind: 'gun', figures: 3, keys: [ away({ w: 5, d: 0.4, a: 235 }), ...enter(74, { x: 37, z: -18.5 }), { t: 104 }, { t: 104.01, z: 900 } ] },
  { id: 'longLine', side: 'confederate', kind: 'gun', figures: 25, label: 'About 150 guns', tag: [-7, 2], keys: [ away({ w: 40, d: 0.4, a: 97 }), ...enter(119, { x: -17.4, z: 15.5 }), { t: 156 }, { t: 156.01, z: 900 } ] },
].map((unit) => ({ ...unit, through: true })); // they march through the points of their way (engine/timeline.js)

// Where shots are being fired, for the smoke: a line `w` long centred on x, z facing `a`; n puffs in the air at once; big for cannon; bank thins what is left lying (1 is the usual).
export const FIRES = [
  { from: 14, to: 27, x: -24, z: -39, w: 22, a: 285, n: 16 }, { from: 15, to: 28, x: -31, z: -42, w: 20, a: 105, n: 14 }, { from: 12, to: 47, x: -46, z: -47, w: 9, a: 105, n: 5, big: 1 },
  { from: 35, to: 46, x: -21, z: -37, w: 20, a: 285, n: 18 }, { from: 36, to: 46, x: -25, z: -38, w: 22, a: 105, n: 14 }, { from: 34, to: 45, x: -8, z: -48, w: 16, a: 330, n: 14 },
  { from: 32, to: 46, x: -10, z: -60, w: 6, a: 165, n: 5, big: 1 }, { from: 37, to: 46, x: 12, z: -49, w: 24, a: 10, n: 18 }, { from: 40, to: 47, x: 18, z: -53, w: 14, a: 205, n: 9 },
  { from: 46, to: 52, x: 9, z: -26, w: 12, a: 0, n: 10 }, { from: 44, to: 49, x: -11.5, z: -28, w: 14, a: 285, n: 11 },
  { from: 78, to: 86, x: -24, z: 38, w: 28, a: 72, n: 9, big: 1 }, { from: 81, to: 95, x: -13.5, z: 43.5, w: 22, a: 240, n: 22 }, { from: 88, to: 97, x: -10, z: 44, w: 10, a: 250, n: 14 },
  { from: 88, to: 100, x: -0.6, z: 53.2, w: 9, a: 245, n: 14 }, { from: 88, to: 100, x: -5, z: 53.5, w: 10, a: 72, n: 10 }, { from: 90, to: 97, x: -11.5, z: 25, w: 14, a: 300, n: 13 },
  { from: 96, to: 103, x: 0, z: 22, w: 20, a: 270, n: 14 }, { from: 76, to: 86, x: 37, z: -18.5, w: 5, a: 235, n: 4, big: 1 },
  { from: 105, to: 115, x: 27.6, z: -3.5, w: 9, a: 60, n: 6, bank: 0.2 }, { from: 106, to: 115, x: 31.5, z: -1, w: 12, a: 245, n: 3, bank: 0.2 }, { from: 107, to: 113, x: 15.8, z: -9, w: 8, a: 20, n: 11 },
  { from: 118, to: 129, x: 28, z: 3, w: 14, a: 65, n: 18 }, { from: 118, to: 129, x: 31.5, z: 0, w: 13, a: 245, n: 14 },
  { from: 130, to: 136, x: -17, z: 15.5, w: 40, a: 97, n: 34, big: 1 }, { from: 130.5, to: 139, x: 0.6, z: 16, w: 32, a: 270, n: 16, big: 1 }, { from: 139, to: 148, x: 0.6, z: 23, w: 16, a: 270, n: 5, big: 1 }, { from: 130.5, to: 148, x: 12, z: -7, w: 7, a: 300, n: 5, big: 1 },
  { from: 142, to: 150, x: 1.4, z: 9.5, w: 16, a: 270, n: 13 }, { from: 145, to: 150, x: -3.2, z: 15.5, w: 5, a: 355, n: 6 }, { from: 145, to: 150, x: -1.6, z: 8, w: 13, a: 90, n: 5 },
  { from: 152, to: 156, x: -12, z: 55, w: 8, a: 180, n: 6 },
];

// The strategy this battle teaches: one short line a side for each chapter, written for someone new to military history.
export const STRATEGY = "Use the ground";
export const LESSONS = [
  { union: "Meet Lee’s army before it goes deeper into the North.", confederacy: "Take the war north, and win on Northern ground.", why: "Lee had marched into Pennsylvania. Neither side had picked this town for a battle." },
  { union: "Hold the ridges until help comes.", confederacy: "Push in along the Chambersburg road.", why: "Buford’s cavalry got down from their horses and held the ground long enough for infantry to arrive." },
  { union: "Hold on.", confederacy: "Hit both ends of the line.", why: "Outnumbered on two sides, the Union troops fell back through the town to the hills behind it." },
  { union: "Take the hills, and form a fishhook.", confederacy: "Attack both ends of it.", why: "Culp’s Hill, Cemetery Hill and Cemetery Ridge made a line of high ground, with every part of it close to the rest." },
  { union: "Hold the line.", confederacy: "Hit the Union left.", why: "Sickles moved forward without orders, off the high ground, and left a gap behind him." },
  { union: "Hold the hill at the end of the line.", confederacy: "Climb it and turn the flank.", why: "Whoever held the end of the line could not be turned. Vincent’s brigade got there first." },
  { union: "Hold the barb behind log walls.", confederacy: "Take it in the dark.", why: "About 1,400 men behind log walls held off a whole division." },
  { union: "Retake the trenches, then wait.", confederacy: "Break the Union line with guns first.", why: "The guns were meant to break the line before the infantry crossed the open ground." },
  { union: "Wait behind the wall.", confederacy: "Cross the open fields and break the middle.", why: "About 12,500 men walked nearly a mile under fire. A few hundred got over the wall." },
  { union: "Hold the field.", confederacy: "Retreat.", why: "Lee left on the night of 4 July and never led another invasion of the North." },
];
export const IDEA = "Take the high ground, and make the enemy cross open fields to reach you.";
