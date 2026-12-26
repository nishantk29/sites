// Austerlitz, 2 December 1805. North is -z, east is +x, and one unit is 100 m on the real ground: 0,0 is 49.140 N,
// 16.775 E. Moves are written by the clock of the day (local time) and turned into battle time by `at`.
// Hours follow the modern reconstructions listed on the page; they are good to about half an hour, less in the afternoon.
// Places between two reported moments are estimates. One figure stands for about 50 soldiers.

export const MEN_PER_FIGURE = 50;
export const DURATION = 160;

// Hour of the day against seconds of the film. Quiet stretches run faster.
const CLOCK = [[7, 0], [8, 20], [8.8, 42], [9.5, 62], [11, 84], [13, 98], [14, 112], [15, 130], [16, 146], [16.6, 160]];
const between = (table, from, to, v) => {
  let i = 0;
  while (i < table.length - 2 && table[i + 1][from] <= v) i++;
  const a = table[i], b = table[i + 1];
  return a[to] + ((b[to] - a[to]) * (Math.min(b[from], Math.max(a[from], v)) - a[from])) / (b[from] - a[from]);
};
export const at = (hour) => between(CLOCK, 0, 1, hour);
export const hourAt = (t) => between(CLOCK, 1, 0, t);

export const CHAPTERS = [
  { t: 0, title: 'Seven in the morning: down from the heights', text: 'Mist fills the valleys. The Russians and Austrians, sure that Napoleon is weak, march down from the Pratzen heights to turn his right and cut the road to Vienna. Napoleon has left the heights to them, and waits. Two of his divisions are hidden in the mist below.', focus: ['kienFoot', 'dokhturov', 'langeron', 'milo', 'napoleon', 'vandamme'] },
  { t: at(8), title: 'Eight o’clock: the fight for the villages', text: 'Telnitz falls, and Langeron’s guns open on Sokolnitz. A few thousand French hold up three whole columns. Friant’s men, who marched about 110 km from Vienna in some 48 hours, come in from the west and win Telnitz back for a few minutes in thick fog.', focus: ['friant', 'kienFoot', 'dokhturov', 'langeron', 'przy'] },
  { t: at(8.8), title: 'Nine o’clock: out of the mist', text: 'With the Allied left gone from the plateau, Napoleon sends Soult. The divisions of Saint-Hilaire and Vandamme climb out of the mist and meet the last Allied column, which was only now setting off.', focus: ['hilaire', 'vandamme', 'milo', 'kolowrat', 'kamensky'] },
  { t: at(9.5), title: 'Eleven o’clock: the heights are lost', text: 'Kutuzov turns his men round to save the plateau. Kamensky’s brigade comes back up the slope, and the Austrians attack beside it. The two sides fight for about two hours with muskets and bayonets. By eleven the French hold both summits.', focus: ['hilaire', 'vandamme', 'milo', 'kolowrat', 'kamensky'] },
  { t: at(11), title: 'One in the afternoon: guard against guard', text: 'In the north Lannes and Murat push Bagration back along the Olmütz road. On the plateau the Russian Imperial Guard counterattacks, breaks a French battalion and takes its eagle. Napoleon sends in his own Guard cavalry, and the Russians fall back to Krzenowitz.', focus: ['tsarGuard', 'vandamme', 'rivaud', 'guardFoot', 'liechtenstein'] },
  { t: at(13.6), title: 'Half past two: the turn south', text: 'Napoleon leaves Bernadotte on the plateau and turns Soult south, behind the three Allied columns still in the valley. Przybyszewski’s column is surrounded near Sokolnitz and surrenders. Vandamme takes Augezd and cuts the way out to the east.', focus: ['hilaire', 'vandamme', 'przy', 'langeron', 'dokhturov', 'friant', 'legrand'] },
  { t: at(14.9), title: 'Half past three: the dyke and the ice', text: 'Dokhturov’s men file away along a narrow dyke between two frozen ponds, under fire from French guns. Some try the ice, and it breaks. Napoleon’s bulletin said 20,000 drowned. When the pond was drained days later, two or three bodies were found, with about 150 horses and some 30 guns.', focus: ['dokhturov', 'langeron', 'vandamme', 'friant', 'napoleon'] },
  { t: at(16), title: 'Half past four: dark', text: 'The firing stops as night comes. About 9,000 French soldiers are dead, wounded or taken. For the Allies the count is about 27,000, more than a third of them prisoners. Two days later Austria asked for peace.', focus: ['napoleon', 'hilaire', 'vandamme', 'friant', 'rivaud', 'dokhturov'] },
];

// The deciding moment, drawn a second time close up (engine/moment.js, notes/moments.md): when, what one figure stands
// for in that picture, and the sentence shown beside it.
export const MOMENT = {
  from: 41, to: 62, scale: '50 to 85',
  says: 'You look east from the French side. The frosted glass is the mist. It clears from the top down, and two French divisions are already on the slope.',
};

// The page slows down while the mist clears.
export const PACE = [{ t0: 43, t1: 54, rate: 0.7 }];

const k = (hour, rest) => ({ t: Math.round(at(hour) * 100) / 100, ...rest });

// kind picks how a figure is drawn: foot, light, guardFoot, horse, heavy, guardHorse, gun, staff. `a` is the way it faces: 0
// north, 90 east, 180 south, -90 west. `taken`: from this hour, most who drop out of the ranks are prisoners, not fallen.
export const UNITS = [
  // The French, from their right (south) to their left (north).
  { id: 'telnitz', side: 'france', kind: 'light', figures: 40, keys: [
    k(7, { x: -39.5, z: 41.8, w: 6.6, d: 2.9, a: 95 }), k(7.8, { alive: 0.86, wild: 0.2 }), k(8, { x: -46.6, z: 41.6 }), k(8.5, { alive: 0.82 }),
    k(8.72, { x: -41.5, z: 41.2, w: 6, wild: 0.4 }), k(9, { x: -42, z: 41, alive: 0.8, wild: 0.3 }), k(9.3, { x: -49, z: 40, alive: 0.76 }), k(12.5, {}), k(13.5, { x: -51, z: 38, wild: 0 }),
    k(14.5, { x: -48, z: 39 }), k(15.6, { x: -43, z: 43, a: 130 }), k(16.6, { alive: 0.74 }) ] },
  { id: 'sokolnitz', side: 'france', kind: 'light', figures: 44, keys: [
    k(7, { x: -37, z: 26, w: 11, d: 2.2, a: 95 }), k(9.2, {}), k(9.9, { x: -45, z: 26, alive: 0.84, wild: 0.4 }), k(13, { x: -46, z: 25 }),
    k(14.2, { x: -44, z: 25 }), k(14.8, { x: -40, z: 24, a: 90 }), k(16.6, { x: -37, z: 26, alive: 0.8, wild: 0 }) ] },
  { id: 'legrand', side: 'france', kind: 'foot', figures: 72, label: 'Legrand', tag: [0, 0], keys: [
    k(7, { x: -31, z: 9, w: 13, d: 3.4, a: 105 }), k(9.6, {}), k(10.6, { x: -25, z: 12, alive: 0.94 }), k(13.6, { x: -26, z: 12 }),
    k(14.6, { x: -31, z: 15, a: 190 }), k(16.6, { x: -32, z: 18, alive: 0.88 }) ] },
  { id: 'margaron', side: 'france', kind: 'horse', figures: 22, keys: [
    k(7, { x: -47, z: 34, w: 8, d: 2.4, a: 100 }), k(8.8, {}), k(9.8, { x: -53, z: 32 }), k(14, {}), k(15, { x: -45, z: 33, alive: 0.9 }), k(16.6, {}) ] },
  { id: 'friant', side: 'france', kind: 'foot', figures: 70, label: 'Friant', who: 'Davout’s corps', tag: [0, 0], keys: [
    k(7, { x: -66, z: 40, w: 3, d: 15, a: 90 }), k(8.3, { x: -63, z: 41.5 }), k(8.5, { x: -55, z: 41.4, w: 3.6, d: 12 }), k(8.74, { x: -45.5, z: 41.4, wild: 0.5 }), k(9, { x: -45, z: 41, w: 9, d: 5 }), k(9.4, { x: -51, z: 34, alive: 0.92 }),
    k(10, { x: -46, z: 30, w: 12, d: 4, wild: 0.4 }), k(10.8, { x: -42, z: 30, alive: 0.8 }), k(12, { x: -45, z: 30, alive: 0.74 }), k(13.2, { x: -48, z: 30, wild: 0 }),
    k(14.2, { x: -45, z: 30 }), k(15, { x: -39, z: 32, a: 120, alive: 0.7 }), k(16.6, { x: -38, z: 37 }) ] },
  { id: 'bourcier', side: 'france', kind: 'horse', figures: 17, keys: [
    k(7, { x: -70, z: 45, w: 3, d: 8, a: 90 }), k(8.7, { x: -56, z: 43, w: 6, d: 2.4 }), k(14.5, {}), k(15.6, { x: -50, z: 45, alive: 0.92 }), k(16.6, {}) ] },
  { id: 'hilaire', side: 'france', kind: 'foot', figures: 138, label: 'Saint-Hilaire', who: 'Soult’s corps', tag: [0, 0], keys: [
    k(7, { x: -22, z: -9, w: 9, d: 9, a: 125 }), k(8.55, {}), k(9, { x: -14, z: 4 }), k(9.3, { x: -10, z: 9, w: 12, d: 6.5, a: 125, wild: 0.2 }),
    k(10, { x: -10, z: 10, alive: 0.9, wild: 0.6, a: 120 }), k(10.6, { x: -8.5, z: 11, alive: 0.82 }), k(11, { x: -6, z: 13, a: 120, wild: 0.2, alive: 0.79 }), k(13.6, {}),
    k(14.3, { x: -13, z: 20, w: 15, d: 5, a: 215 }), k(14.9, { x: -24, z: 24, a: 235, alive: 0.77 }), k(15.6, { x: -29, z: 30, a: 225 }), k(16.6, { x: -30, z: 32 }) ] },
  { id: 'vandamme', side: 'france', kind: 'foot', figures: 160, label: 'Vandamme', who: 'Soult’s corps', tag: [0, 0], keys: [
    k(7, { x: -13, z: -22, w: 10, d: 10, a: 130 }), k(8.65, {}), k(9.2, { x: -7, z: -13 }), k(9.7, { x: -3, z: -9, w: 14, d: 6.5, a: 105, alive: 0.97, wild: 0.2 }),
    k(10.5, { x: 1, z: -10, alive: 0.92, wild: 0.5 }), k(11, { x: 5, z: -10, a: 95, alive: 0.89, wild: 0.1 }), k(12.5, { a: 80 }), k(13.1, { x: 5, z: -10, alive: 0.84, wild: 0.6 }),
    k(13.6, { x: 3, z: -6, wild: 0.1, a: 170 }), k(14.2, { x: -1, z: 20, w: 12, d: 7, a: 185 }), k(14.6, { x: -8, z: 32, a: 200 }), k(15, { x: -14, z: 37, w: 14, d: 5, a: 215, alive: 0.8, wild: 0.3 }),
    k(15.8, { x: -16.6, z: 39.2 }), k(16.6, { wild: 0, alive: 0.79 }) ] },
  { id: 'rivaud', side: 'france', kind: 'foot', figures: 108, label: 'Bernadotte', tag: [0, 0], keys: [
    k(7, { x: -19, z: -36, w: 8, d: 7, a: 110 }), k(9, {}), k(10.5, { x: -4, z: -25, w: 12, d: 4.6, a: 100 }), k(11.5, { x: 3, z: -21, alive: 0.97 }),
    k(13, { x: 7, z: -19, alive: 0.94 }), k(14.2, { x: 16, z: -14, a: 105 }), k(16.6, { x: 21, z: -10 }) ] },
  { id: 'drouet', side: 'france', kind: 'foot', figures: 108, keys: [
    k(7, { x: -25, z: -40, w: 8, d: 7, a: 110 }), k(9.6, {}), k(11.2, { x: -8, z: -21 }), k(12.8, { x: 1, z: -14 }), k(13.6, { x: 9, z: -9, w: 13, d: 4.6, a: 95, alive: 0.98 }),
    k(14.6, { x: 14, z: -4 }), k(16.6, { x: 17, z: -2, alive: 0.97 }) ] },
  { id: 'caffarelli', side: 'france', kind: 'foot', figures: 128, label: 'Lannes', tag: [0, 0], keys: [
    k(7, { x: -5, z: -42, w: 8, d: 6, a: 95 }), k(9.2, {}), k(10.4, { x: 5, z: -37, w: 12, d: 4.6, alive: 0.97 }), k(11, { x: 9, z: -32, wild: 0.3, alive: 0.94 }),
    k(12.4, { x: 13, z: -36, wild: 0 }), k(13.2, { x: 20, z: -39, alive: 0.91, wild: 0.4 }), k(14, { x: 27, z: -42, alive: 0.89 }), k(15.5, { x: 33, z: -44, wild: 0 }), k(16.6, {}) ] },
  { id: 'suchet', side: 'france', kind: 'foot', figures: 128, keys: [
    k(7, { x: -5, z: -51, w: 8, d: 6, a: 90 }), k(9.2, {}), k(10.6, { x: 5, z: -49, w: 11, d: 4.8 }), k(12.4, { x: 8, z: -50, alive: 0.98 }),
    k(13.4, { x: 17, z: -52, wild: 0.4, alive: 0.93 }), k(14.4, { x: 26, z: -53, alive: 0.9 }), k(15.6, { x: 34, z: -55, wild: 0 }), k(16.6, {}) ] },
  { id: 'lightHorse', side: 'france', kind: 'horse', figures: 60, label: 'Murat', who: 'cavalry reserve', tag: [0, 0], keys: [
    k(7, { x: -12, z: -46, w: 8, d: 5, a: 95 }), k(9, {}), k(9.5, { x: 3, z: -43, wild: 0.6 }), k(9.9, { x: -1, z: -45, alive: 0.94, wild: 1 }), k(10.6, { x: 5, z: -43, wild: 0.4 }),
    k(12.5, { x: 13, z: -45 }), k(14, { x: 25, z: -47, alive: 0.9 }), k(15.5, { x: 36, z: -50, wild: 0.2 }), k(16.6, {}) ] },
  { id: 'heavyHorse', side: 'france', kind: 'heavy', figures: 60, keys: [
    k(7, { x: -19, z: -46, w: 7, d: 6, a: 95 }), k(9.6, {}), k(10.4, { x: 0, z: -40 }), k(10.9, { x: 13, z: -42, w: 10, d: 4, wild: 0.7, alive: 0.96 }), k(11.6, { x: 7, z: -43, wild: 0.1 }),
    k(13, { x: 15, z: -47 }), k(14.4, { x: 27, z: -48, wild: 0.4, alive: 0.93 }), k(16.6, { x: 32, z: -49, wild: 0 }) ] },
  { id: 'dragoons', side: 'france', kind: 'horse', figures: 54, keys: [
    k(7, { x: -15, z: -39, w: 7, d: 5, a: 100 }), k(9.6, {}), k(10.6, { x: 0, z: -33 }), k(11, { x: 5, z: -28, wild: 0.4 }), k(13, { x: 15, z: -32, alive: 0.96 }),
    k(14.4, { x: 27, z: -34 }), k(16.6, { x: 30, z: -32, wild: 0 }) ] },
  { id: 'oudinot', side: 'france', kind: 'foot', figures: 92, keys: [
    k(7, { x: -34, z: -45, w: 8, d: 6, a: 120 }), k(10.8, {}), k(12.2, { x: -14, z: -14 }), k(13.6, { x: -10, z: 2, a: 160 }), k(14.6, { x: -15, z: 13, a: 210 }), k(16.6, { x: -19, z: 20, alive: 0.98 }) ] },
  { id: 'guardFoot', side: 'france', kind: 'guardFoot', figures: 78, label: 'Imperial Guard', who: 'Bessières', tag: [0, 0], keys: [
    k(7, { x: -29, z: -46, w: 7, d: 6, a: 120 }), k(11, {}), k(12.2, { x: -8, z: -13, a: 110 }), k(12.9, { x: -3, z: -8 }), k(13.2, {}), k(13.6, { x: -2, z: 0, a: 180 }), k(14.6, { x: -8, z: 24, a: 190 }), k(16.6, { x: -9, z: 29 }) ] },
  { id: 'guardHorse', side: 'france', kind: 'guardHorse', figures: 24, keys: [
    k(7, { x: -31, z: -40, w: 8, d: 4.2, a: 120 }), k(11, {}), k(12.3, { x: -4, z: -16, a: 90 }), k(13.15, { x: 0, z: -13 }), k(13.4, { x: 12, z: -11, wild: 0.8, a: 95 }), k(13.8, { x: 18, z: -9, alive: 0.88 }),
    k(14.6, { x: 7, z: 8, a: 200, wild: 0.2 }), k(15.4, { x: -5, z: 31 }), k(16.6, {}) ] },
  { id: 'santonGuns', side: 'france', kind: 'gun', figures: 6, keys: [ k(7, { x: -8.5, z: -54.5, w: 4, d: 1, a: 80 }), k(16.6, {}) ] },
  { id: 'guardGuns', side: 'france', kind: 'gun', figures: 8, keys: [
    k(7, { x: -27, z: -42, w: 5, d: 2, a: 120 }), k(11, {}), k(12.8, { x: -3, z: -11, a: 100 }), k(13.7, { a: 180 }), k(14.5, { x: -8, z: 27 }), k(15, { x: -19, z: 38.5, w: 9, d: 1, a: 215 }), k(16.6, {}) ] },
  { id: 'napoleon', side: 'france', kind: 'staff', figures: 5, label: 'Napoleon', tag: [0.9, 1.5], keys: [
    k(7, { x: -27, z: -53, w: 2.6, d: 1.6, a: 110 }), k(11, {}), k(12, { x: -7, z: -14 }), k(12.8, { x: 3, z: -13 }), k(13.6, { a: 180 }), k(14.3, { x: -10, z: 33, a: 200 }), k(16.6, {}) ] },

  // The Allies, from their left (south) to their right (north).
  { id: 'kienFoot', side: 'austria', kind: 'foot', figures: 49, label: 'Kienmayer', who: 'Austrian advance guard', tag: [0, 0], keys: [
    k(7, { x: -30, z: 42, w: 5.4, d: 3.8, a: -90 }), k(7.8, { x: -36, z: 42, alive: 0.86, wild: 0.4 }), k(8.1, { x: -39.5, z: 42 }), k(8.5, { x: -39.2, wild: 0.6 }), k(8.72, { x: -32.5, z: 41.8, alive: 0.8 }), k(9, { x: -33, z: 45, alive: 0.8 }), k(9.4, { x: -41, z: 46, wild: 0 }),
    k(13.6, {}), k(14.6, { x: -43, z: 50, a: 180 }), k(15.2, { x: -39, z: 57.9, w: 1, d: 11, a: 98 }), k(15.8, { x: -26, z: 62.6, w: 5, d: 5, a: 110 }), k(16.6, { x: -20, z: 69, alive: 0.76 }) ] },
  { id: 'kienHorse', side: 'austria', kind: 'horse', figures: 45, keys: [
    k(7, { x: -28, z: 46, w: 8, d: 3.4, a: -90 }), k(9.2, {}), k(9.6, { x: -46, z: 47, alive: 0.94 }), k(13.6, {}), k(14.7, { x: -44, z: 49, a: 180 }), k(15, { x: -44, z: 53, a: 160 }),
    k(15.9, { x: -42, z: 55, w: 5, a: 0, alive: 0.8 }), k(16.3, { x: -39, z: 57.9, w: 1.2, d: 11, a: 98 }), k(16.6, { x: -35, z: 58.4, alive: 0.77 }) ] },
  { id: 'dokhturov', side: 'russia', kind: 'foot', figures: 155, label: 'Dokhturov', who: 'first column', taken: 14.4, tag: [0, 0], keys: [
    k(7, { x: 1, z: 30, w: 4, d: 17, a: -125 }), k(7.6, { x: -13, z: 37, a: -105 }), k(8, { x: -29, z: 41, a: -90, w: 8, d: 10 }), k(8.4, { x: -34, z: 42, w: 11, d: 7, alive: 0.96 }),
    k(9, { x: -32, z: 42, alive: 0.92, wild: 0.6 }), k(9.4, { x: -38, z: 42, wild: 0.1, alive: 0.9 }), k(13.5, { alive: 0.88 }), k(14.4, { x: -34, z: 42, a: 90, w: 9, d: 9 }),
    k(15, { x: -39, z: 46, w: 9, d: 7, a: 180, alive: 0.76, wild: 0.6 }), k(15.4, { x: -42, z: 51, w: 4, d: 10, a: 170, alive: 0.7 }), k(15.8, { x: -39, z: 57.9, w: 1.4, d: 12, a: 98, alive: 0.64, wild: 0.1 }),
    k(16.3, { x: -27, z: 63, w: 5, d: 9, a: 120, alive: 0.61 }), k(16.6, { x: -21, z: 65, w: 9, d: 5, alive: 0.6 }) ] },
  { id: 'langeron', side: 'russia', kind: 'foot', figures: 128, label: 'Langeron', who: 'second column', taken: 14, tag: [0, 0], keys: [
    k(7, { x: -3, z: 20, w: 4, d: 14, a: -120 }), k(8, { x: -17, z: 28 }), k(8.8, { x: -29, z: 32, w: 12, d: 5, a: -85 }), k(9.6, { x: -33, z: 32, alive: 0.94 }), k(10, { x: -39, z: 31, wild: 0.6, alive: 0.88 }),
    k(11, { x: -37, z: 31, alive: 0.78 }), k(12.5, { x: -39, z: 31, wild: 0.3 }), k(14, { x: -37, z: 32, alive: 0.72 }), k(14.6, { x: -31, z: 38, w: 7, d: 7, a: 140, wild: 0.7, alive: 0.6 }),
    k(15.2, { x: -33, z: 44, alive: 0.46, a: 180 }), k(15.7, { x: -42, z: 52, w: 3, d: 6, alive: 0.42 }), k(16.1, { x: -39, z: 57.9, w: 1.4, d: 11, a: 98, wild: 0.1 }), k(16.6, { x: -27, z: 61, w: 5, d: 5, a: 120, alive: 0.4 }) ] },
  { id: 'przy', side: 'russia', kind: 'foot', figures: 109, label: 'Przybyszewski', who: 'third column', taken: 14.2, tag: [0, 0], keys: [
    k(7, { x: 2, z: 11, w: 4, d: 14, a: -115 }), k(8.2, { x: -14, z: 21 }), k(9, { x: -26, z: 23, w: 9, d: 6, a: -90 }), k(9.7, { x: -32, z: 23, alive: 0.94, wild: 0.2 }), k(10.1, { x: -38, z: 23, wild: 0.6, alive: 0.88 }),
    k(13.6, { x: -36, z: 23, alive: 0.76 }), k(14.4, { x: -34, z: 22, a: 0, w: 9, d: 7, alive: 0.66, wild: 0.8 }), k(14.9, { x: -33, z: 20, w: 8, d: 6, alive: 0.16 }), k(16.6, { alive: 0.1 }) ] },
  { id: 'kamensky', side: 'russia', kind: 'foot', figures: 70, label: 'Kamensky', tag: [0, 0], keys: [
    k(7, { x: 5, z: 24, w: 4, d: 9, a: -120 }), k(8.7, { x: -3, z: 25, a: -120 }), k(9.4, { x: -4, z: 19, w: 9, d: 4, a: -20 }), k(9.9, { x: -5.5, z: 15.5, a: -45, wild: 0.6, alive: 0.84 }), k(10.6, { x: -3, z: 17.5, alive: 0.62, wild: 0.9 }),
    k(11.2, { x: 1, z: 25, a: 140, alive: 0.5 }), k(12.2, { x: 7, z: 33, w: 4, d: 7, wild: 0.5, alive: 0.47 }), k(13.6, { x: 14, z: 32, a: 80, alive: 0.45 }), k(15, { x: 32, z: 24 }), k(16.6, { x: 46, z: 17 }) ] },
  { id: 'milo', side: 'russia', kind: 'foot', figures: 60, label: 'Kutuzov', who: 'fourth column', tag: [0, 0], keys: [
    k(7, { x: 2, z: -3, w: 5, d: 7, a: -125 }), k(8.6, {}), k(9, { x: -3, z: 0, w: 9, d: 4, a: -90 }), k(9.5, { x: -1.5, z: -1.5, wild: 0.6, alive: 0.8 }), k(10.2, { x: 3, z: -2, alive: 0.66 }),
    k(10.9, { x: 11, z: -1, a: 90, alive: 0.55, wild: 0.9 }), k(12, { x: 24, z: 2, alive: 0.5, wild: 0.6 }), k(13.6, { x: 36, z: 5 }), k(15.5, { x: 54, z: 2, wild: 0.1 }), k(16.6, { x: 58, z: 2 }) ] },
  { id: 'kolowrat', side: 'austria', kind: 'foot', figures: 182, label: 'Kolowrat', who: 'Austrians, fourth column', tag: [0, 0], keys: [
    k(7, { x: 10, z: -5, w: 10, d: 11, a: -115 }), k(8.8, {}), k(9.4, { x: 5, z: 0, w: 14, d: 7, a: -90 }), k(10, { x: 2, z: 4, w: 17, d: 5.5, a: -80, alive: 0.9, wild: 0.4 }), k(10.6, { x: 6, z: 2, alive: 0.8, wild: 0.7 }),
    k(11.1, { x: 14, z: 3, a: 90, w: 13, d: 7, alive: 0.72 }), k(12.2, { x: 27, z: 5, alive: 0.68, wild: 0.5 }), k(13.6, { x: 40, z: 6, w: 8, d: 10 }), k(15.5, { x: 58, z: 6, wild: 0.1 }), k(16.6, { x: 63, z: 7, alive: 0.66 }) ] },
  { id: 'liechtenstein', side: 'austria', kind: 'heavy', figures: 92, label: 'Liechtenstein', who: 'Allied cavalry', tag: [0, 0], keys: [
    k(7, { x: 9, z: 7, w: 6, d: 9, a: 20 }), k(7.6, { x: 13, z: 1, a: 0 }), k(8.8, { x: 14, z: -23, w: 10, d: 6, a: -60 }), k(9.5, { x: 9, z: -34, a: -70, wild: 0.6 }), k(9.9, { x: 6, z: -38, wild: 1, alive: 0.9 }),
    k(10.6, { x: 11, z: -31, alive: 0.86, wild: 0.6 }), k(11.3, { x: 18, z: -22, a: 100 }), k(13, { x: 30, z: -16, wild: 0.2 }), k(14.6, { x: 41, z: -11, alive: 0.83 }), k(16.6, { x: 56, z: -8 }) ] },
  { id: 'tsarGuard', side: 'russia', kind: 'guardFoot', figures: 110, label: 'Russian Guard', who: 'Grand Duke Constantine', tag: [0, 0], keys: [
    k(7, { x: 33, z: -7, w: 9, d: 7, a: -70 }), k(8.4, {}), k(9.6, { x: 19, z: -22, a: -70 }), k(11, { x: 19, z: -24, alive: 0.96 }), k(12, { x: 22, z: -15, a: -90 }), k(12.9, { x: 13, z: -12, w: 12, d: 5, wild: 0.4, alive: 0.92 }),
    k(13.2, { x: 15, z: -11, alive: 0.86 }), k(13.8, { x: 26, z: -6, a: 95, wild: 0.8, alive: 0.8 }), k(14.6, { x: 37, z: -2, wild: 0.3 }), k(16.6, { x: 54, z: -4, alive: 0.78, wild: 0 }) ] },
  { id: 'tsarHorse', side: 'russia', kind: 'guardHorse', figures: 52, keys: [
    k(7, { x: 38, z: -9, w: 11, d: 6.4, a: -70 }), k(8.6, {}), k(10, { x: 26, z: -18 }), k(12.5, { x: 22, z: -16, a: -85 }), k(13.05, { x: 9, z: -14, w: 12, d: 6, wild: 0.7, alive: 0.95 }), k(13.4, { x: 13, z: -11.4, wild: 0.8 }),
    k(13.9, { x: 25, z: -8, a: 95, alive: 0.8 }), k(14.6, { x: 36, z: -6, wild: 0.4 }), k(16.6, { x: 53, z: -8, wild: 0 }) ] },
  { id: 'bagration', side: 'russia', kind: 'foot', figures: 155, label: 'Bagration', tag: [0, 0], keys: [
    k(7, { x: 28, z: -51, w: 14, d: 6, a: -90 }), k(9.4, {}), k(10.6, { x: 19, z: -51 }), k(12.5, { x: 20, z: -50, alive: 0.95 }), k(13.4, { x: 25, z: -51, wild: 0.4, alive: 0.84 }), k(14.4, { x: 35, z: -53, alive: 0.76, wild: 0.5 }),
    k(15.5, { x: 46, z: -53, a: -90, wild: 0.1 }), k(16.6, { x: 55, z: -46, a: 150, alive: 0.74 }) ] },
  { id: 'bagHorse', side: 'russia', kind: 'horse', figures: 80, keys: [
    k(7, { x: 27, z: -40, w: 10, d: 6, a: -90 }), k(9.2, {}), k(9.8, { x: 14, z: -42, wild: 0.6 }), k(10.8, { x: 17, z: -41, alive: 0.94, wild: 0.6 }), k(12.5, { x: 22, z: -40, wild: 0.2 }), k(14, { x: 35, z: -42, alive: 0.86, wild: 0.6 }),
    k(15.5, { x: 46, z: -43, wild: 0.1 }), k(16.6, { x: 54, z: -39, a: 150 }) ] },
  { id: 'russianGuns', side: 'russia', kind: 'gun', figures: 8, keys: [
    k(7, { x: -6, z: 23, w: 2, d: 9, a: -120 }), k(8.6, { x: -28, z: 33, w: 9, d: 1.6, a: -90 }), k(13.8, { alive: 0.9 }), k(14.6, { x: -30, z: 38, w: 6, a: 160 }), k(15.2, { x: -28, z: 46, alive: 0.6 }), k(16.6, { alive: 0.01 }) ] },
  // The part of Langeron's and Dokhturov's men who tried the ice. Most got across.
  { id: 'fugitives', side: 'russia', kind: 'foot', figures: 26, taken: 14.8, tag: [0, 0], keys: [
    k(7, { x: 3, z: 33, w: 3, d: 5, a: -120 }), k(7.8, { x: -14, z: 39, a: -95 }), k(8.6, { x: -27, z: 40, a: -90, w: 5, d: 4 }), k(14, { a: 90 }), k(14.7, { x: -20, z: 42, alive: 0.9 }), k(15.1, { x: -22, z: 45, a: 190, wild: 1 }),
    k(15.8, { x: -26, z: 53, w: 11, d: 5, alive: 0.72 }), k(16.2, { x: -27, z: 60, a: 170, alive: 0.68 }), k(16.6, { x: -26, z: 67, w: 6, wild: 0.4 }) ] },
].map((unit) => ({ ...unit, through: true })); // they march through the points of their way (engine/timeline.js)

// Where muskets and cannon are firing: from, to (hours), place, spread in units, and how thick the smoke is (puffs).
export const FIRE = [
  { from: 7, to: 8.1, x: -37, z: 42, r: 4, n: 34 }, { from: 8.1, to: 9.5, x: -42, z: 42, r: 4, n: 44 }, { from: 8.7, to: 10, x: -30, z: 31, r: 5, n: 44 },
  { from: 9.6, to: 12.6, x: -40, z: 28, r: 6, n: 64 }, { from: 9, to: 9.6, x: -7, z: 3, r: 4, n: 26 }, { from: 9.5, to: 11, x: -6, z: 13, r: 5, n: 60 },
  { from: 9.4, to: 11, x: 1, z: -5, r: 6, n: 56 }, { from: 9.4, to: 11, x: 8, z: -40, r: 6, n: 46 }, { from: 10.2, to: 11.1, x: 9, z: -29, r: 3, n: 26 },
  { from: 12.4, to: 14.4, x: 21, z: -51, r: 6, n: 60 }, { from: 12.8, to: 14, x: 23, z: -41, r: 4, n: 36 }, { from: 12.7, to: 13.7, x: 10, z: -11, r: 5, n: 40 },
  { from: 14, to: 15.1, x: -34, z: 24, r: 5, n: 44 }, { from: 14.4, to: 15.2, x: -13, z: 40, r: 4, n: 34 }, { from: 14.9, to: 16.3, x: -19, z: 39, r: 4, n: 60, guns: true },
  { from: 15, to: 15.8, x: -42, z: 42, r: 4, n: 34 },
];

// Holes in the ice of the Satschan pond, with the hour each opens and its size.
export const HOLES = [
  [15.25, -29, 48.5, 1.5], [15.35, -25, 50, 1.2], [15.45, -31.5, 51, 1.7], [15.55, -27.5, 53.5, 1.3], [15.65, -34.5, 53, 1.3], [15.75, -22.5, 53, 1.1], [15.85, -36.5, 55.5, 1.2],
];

export const PLACES = [
  ['Telnitz', -42, 41.5, 26, 'village'], ['Sokolnitz', -39.5, 28, 30, 'village'], ['Kobelnitz', -34, 11, 16, 'village'], ['Puntowitz', -25, -14.5, 16, 'village'],
  ['Pratzen', -7, -1, 22, 'village'], ['Girzikowitz', -14, -31.5, 18, 'village'], ['Blasowitz', 9, -28, 22, 'village'], ['Krzenowitz', 38, 1, 24, 'village'],
  ['Augezd', -12.5, 39.5, 22, 'village'], ['Satschan', -30, 59.5, 20, 'village'], ['Schlapanitz', -36, -31, 26, 'village'], ['Bosenitz', -3, -59, 18, 'village'],
  ['Holubitz', 28, -41, 18, 'village'], ['Austerlitz', 73, -14, 46, 'town'], ['Menitz', -62, 61, 16, 'village'],
  ['', 14, 5, 12, 'village'], ['', 6, 36, 12, 'village'], ['', 20, -36, 9, 'village'], ['', 42, 25, 14, 'village'], ['', -52, -8, 14, 'village'], ['', -66, 22, 14, 'village'], ['', 47, -22, 16, 'village'], ['', 60, 30, 14, 'village'],
  ['Pratzeberg', -9, 13, 0, 'hill'], ['Staré Vinohrady', 6, -11, 0, 'hill'], ['Žuráň', -27, -52, 0, 'hill'], ['Santon', -9, -54, 0, 'hill'],
];

// The strategy this battle teaches: one short line a side for each chapter, written for someone new to military history.
export const STRATEGY = "Set a trap";
export const LESSONS = [
  { napoleon: "Look weak, and wait.", allies: "Go round his right and cut the road to Vienna.", why: "Napoleon left the heights to them on purpose. His right looked thin, and they went for it." },
  { napoleon: "Hold the villages as long as he can.", allies: "Push through the villages on the French right.", why: "A few thousand French held up three columns. Every Allied soldier stuck in a village was one fewer on the heights." },
  { napoleon: "Strike the middle, now that it is empty.", allies: "Finish the march south.", why: "With the Allied left gone from the plateau, Soult climbed out of the mist and met a column that was only now setting off." },
  { napoleon: "Keep the heights.", allies: "Take back the plateau.", why: "Kutuzov turned his men round, but too late. By eleven the French held both summits." },
  { napoleon: "Keep the plateau, and beat the north.", allies: "Win the plateau back with the Guard.", why: "The Russian Guard took a French eagle, but Napoleon’s own Guard cavalry drove it back." },
  { napoleon: "Turn south, behind the columns in the valley.", allies: "Get the columns out of the valley.", why: "From the heights Soult came down behind three Allied columns. Przybyszewski’s column was surrounded and surrendered." },
  { napoleon: "Shoot them as they leave.", allies: "Get away along the dyke.", why: "The only way out was a narrow dyke between two frozen ponds, under French guns." },
  { napoleon: "End the war.", allies: "Save what is left.", why: "The French lost about 9,000 men and the Allies about 27,000. Two days later Austria asked for peace." },
];
export const IDEA = "Look weak in one place, and strike where the enemy has left himself thin.";
