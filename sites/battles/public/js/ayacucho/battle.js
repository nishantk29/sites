// Ayacucho, 9 December 1824, on the Pampa de Ayacucho beside the village of Quinua, Peru.
// North is -z, east is +x; one unit is about 12 m. Units that face east are turned 90 degrees, units that face west -90.
// This is a schematic. The sources give the order of the divisions, the ground and the order of events, not measured
// positions or a clock, and they disagree on the royalist numbers (see the page). One figure is about 20 soldiers.

export const MEN_PER_FIGURE = 20;
export const DURATION = 100;

export const CHAPTERS = [
  { focus: ['sucre', 'viceroy', 'voltigeros', 'peru1', 'vargas', 'centro', 'monet3', 'villalobos2'], t: 0, title: 'Morning on the pampa', text: 'About 5,800 patriots under Antonio José de Sucre stand on a small plain above the village of Quinua. Facing them on the slopes of Condorcunca is the last royal army in South America, led by the viceroy José de la Serna. Before the fighting starts, brothers and friends who serve on opposite sides walk out between the lines to embrace.' },
  { focus: ['centro', 'peru1', 'monet3'], t: 10, title: 'Valdés comes down first', text: 'At about ten o’clock the royalist right, under Jerónimo Valdés, comes down the north side of the field. It drives a Peruvian outpost from a small house, crosses the gully and pushes José de La Mar’s division back. In the centre, Juan Antonio Monet brings his division down to the edge of the gully and waits.' },
  { focus: ['celis', 'voltigeros'], t: 30, title: 'One battalion goes too soon', text: 'On the royalist left, Colonel Joaquín Rubín de Celis takes his battalion onto the plain before the rest of the line is ready. It meets José María Córdova’s Colombians alone and is broken. Rubín de Celis is killed.' },
  { focus: ['voltigeros', 'colombianHorse', 'villalobos2'], t: 44, title: 'Córdova advances', text: 'Sucre sends Córdova forward with the Colombian cavalry. Córdova’s order is remembered as “Division, arms at will. Forward, at the pace of victors.” His columns break the battalions of Alejandro González Villalobos. The royalist horsemen charge, and the Colombian lancers stand and throw them back.' },
  { focus: ['monet3', 'viceroy', 'voltigeros', 'colombianHorse'], t: 57, title: 'Monet in the gully', text: 'Monet starts across the gully to help. His battalions are caught inside it, out of order, and give way. José de Canterac brings down the reserve, made up mostly of new recruits, and it falls apart. Córdova’s men take the guns, most of them still not set up. The viceroy rides in to rally his soldiers, is wounded and is taken prisoner.' },
  { focus: ['centro', 'peru1', 'vargas', 'sucre'], t: 68, title: 'Valdés is thrown back', text: 'On the north side Valdés is still winning. He has pushed La Mar back, and two of his battalions are working into the gap beside Córdova. Sucre sends Jacinto Lara’s reserve: the Vencedores and Vargas battalions, with the Peruvian Húsares de Junín on the flank. Valdés’s division breaks and scatters towards the ravine.' },
  { focus: ['sucre', 'viceroy'], t: 84, title: 'The capitulation', text: 'By about one o’clock it is over. Canterac comes down to ask for terms, and he and Sucre sign them that evening. The royalist officers may go home to Spain or stay. Sucre reports about 1,800 royalist dead and 700 wounded, and 370 dead and 609 wounded of his own. A few garrisons hold out, the one at Callao until January 1826, but no royal army is left in the field.' },
];

// The deciding moment, drawn a second time close up (engine/moment.js, notes/moments.md): when, what one figure stands
// for in that picture, and the sentence shown beside it.
export const MOMENT = {
  from: 56.6, to: 68, scale: '65 to 145',
  says: 'The picture is woven cloth now. Soldiers in good order make a whole mat. Where the order goes, the mat comes apart.',
};

// Two moments the page slows down for, as its camera closes in: the royal horse meeting the Colombian lancers, and the
// royal centre meeting Córdova's columns. Battle time runs at `rate` of normal between t0 and t1, easing in and out.
export const PACE = [
  { t0: 52.5, t1: 56, rate: 0.5 },
  { t0: 58, t1: 62, rate: 0.45 },
];

// Musket and cannon smoke: when, where (the middle of a line that runs north to south) and how long the line is.
export const VOLLEYS = [
  { t0: 10, t1: 52, x: 33, z: -12, len: 5, gun: true },
  { t0: 10, t1: 44, x: 0.5, z: 3.5, len: 1, gun: true },
  { t0: 16, t1: 25, x: 24, z: -15, len: 9 },
  { t0: 28, t1: 68, x: -2, z: -13, len: 16 },
  { t0: 37, t1: 45, x: 1, z: 19, len: 9 },
  { t0: 48, t1: 58, x: 25, z: 15, len: 15 },
  { t0: 59, t1: 72, x: 23, z: -1, len: 16 },
  { t0: 63, t1: 70, x: 46, z: 8, len: 9 },
  { t0: 66, t1: 79, x: 9, z: -15, len: 14 },
];

const RAD = Math.PI / 180;
// A division is drawn as its battalions side by side with gaps between them. The division's keys describe the whole
// line; each battalion takes its share of the width. Parts are listed along the line from its left end to its right
// as the keys' turn `a` lays it out (for a line facing east that is north to south, facing west south to north).
function division({ id, side, kind = 'foot', flag, label, who, tag, keys }, parts) {
  const total = parts.reduce((n, p) => n + p.figures, 0);
  let before = 0;
  return parts.map((part, i) => {
    const share = part.figures / total, mid = before + share / 2 - 0.5;
    before += share;
    let last = { a: 0 };
    const own = keys.map((k) => {
      last = { ...last, ...k };
      const a = last.a * RAD;
      return { ...k, x: last.x + mid * last.w * Math.cos(a), z: last.z + mid * last.w * Math.sin(a), w: last.w * share * 0.8 };
    });
    const named = i === Math.floor(parts.length / 2) ? { label, who, tag } : {};
    return { id: part.id, division: id, side, kind, flag, figures: part.figures, ...(label ? named : {}), keys: own };
  });
}

// side: patriot | royalist. kind: foot, lancer, horse, general or gun. flag: the colour a battalion carries.
export const UNITS = [
  // The United Liberating Army: about 5,780 men (Sucre's figure).
  ...division({ id: 'cordova', side: 'patriot', flag: 'colombia', label: 'Córdova', who: 'Colombian infantry', tag: [-7, 2], keys: [
    { t: 0, x: -4, z: 14, w: 22, d: 5, a: 90 }, { t: 37 }, { t: 41, alive: 0.97, wild: 0.15 }, { t: 44, x: -2, wild: 0 },
    { t: 50, x: 10, z: 15 }, { t: 56, x: 24, z: 16, alive: 0.93, wild: 0.15 }, { t: 66, x: 37, z: 14, w: 24, alive: 0.88, wild: 0.2 },
    { t: 78, x: 45, z: 10, alive: 0.85 }, { t: 100, x: 47, z: 9, wild: 0 } ] },
    [{ id: 'caracas', figures: 28 }, { id: 'pichincha', figures: 29 }, { id: 'voltigeros', figures: 29 }, { id: 'bogota', figures: 29 }]),
  ...division({ id: 'lamar', side: 'patriot', flag: 'peru', label: 'La Mar', who: 'Peruvian infantry', tag: [-6, -3], keys: [
    { t: 0, x: 0, z: -14, w: 18, d: 4, a: 60 }, { t: 22 }, { t: 28, wild: 0.2 }, { t: 40, x: -6, z: -13, a: 70, alive: 0.93, wild: 0.35 },
    { t: 58, x: -9, z: -12, alive: 0.88, wild: 0.5 }, { t: 66, x: -7, wild: 0.3 }, { t: 76, x: 6, z: -15, a: 75, alive: 0.86, wild: 0.1 },
    { t: 88, x: 19, z: -15.5 }, { t: 100, x: 25, z: -15.5, wild: 0 } ] },
    [{ id: 'peru3', figures: 16 }, { id: 'peru2', figures: 16 }, { id: 'peru1', figures: 16 }, { id: 'legion', figures: 17 }]),
  { id: 'outpost', division: 'lamar', side: 'patriot', kind: 'foot', figures: 3, keys: [
    { t: 0, x: 18.5, z: -14, w: 2.4, d: 1, a: 90 }, { t: 17 }, { t: 21, wild: 0.6 }, { t: 28, x: 4, z: -11, alive: 0.6 }, { t: 40, x: -5, z: -7, wild: 0.2 },
    { t: 66, x: -6, z: -7 }, { t: 80, x: 6, z: -10 }, { t: 100, x: 18, z: -12 } ] },
  { id: 'vencedores', division: 'lara', side: 'patriot', kind: 'foot', flag: 'colombia', figures: 28, keys: [
    { t: 0, x: -24, z: -9, w: 6, d: 4.5, a: 90 }, { t: 36 }, { t: 48, x: -14, z: -17, a: 65 }, { t: 62, x: -10, z: -19, alive: 0.9, wild: 0.3 },
    { t: 76, x: 3, z: -21, a: 80, alive: 0.76 }, { t: 88, x: 17, z: -22, alive: 0.72, wild: 0.1 }, { t: 100, x: 24, z: -22, wild: 0 } ] },
  { id: 'vargas', division: 'lara', side: 'patriot', kind: 'foot', flag: 'colombia', figures: 28, label: 'Lara', who: 'the reserve', tag: [-6, 0], keys: [
    { t: 0, x: -24, z: -1, w: 6, d: 4.5, a: 90 }, { t: 46 }, { t: 56, x: -12, z: -4, a: 70 }, { t: 64, x: -3, z: -6, alive: 0.92, wild: 0.3 },
    { t: 74, x: 8, z: -9, alive: 0.8 }, { t: 88, x: 20, z: -10, alive: 0.74, wild: 0.1 }, { t: 100, x: 25, z: -10, wild: 0 } ] },
  { id: 'rifles', division: 'lara', side: 'patriot', kind: 'foot', flag: 'colombia', figures: 29, keys: [
    { t: 0, x: -24, z: 7, w: 6, d: 4.5, a: 90 }, { t: 58 }, { t: 72, x: -2, z: 4 }, { t: 90, x: 18, z: 4, alive: 0.94 }, { t: 100, x: 20, z: 4 } ] },
  { id: 'colombianHorse', division: 'miller', side: 'patriot', kind: 'lancer', figures: 14, label: 'Miller', who: 'cavalry', tag: [-6, 0], keys: [
    { t: 0, x: -9.5, z: -1, w: 7, d: 3, a: 90 }, { t: 45 }, { t: 52, x: 17, z: 5, wild: 0.4 }, { t: 56, x: 18, alive: 0.92, wild: 0.6 },
    { t: 64, x: 26, z: 3, w: 9 }, { t: 70, x: 28, z: 2, alive: 0.86 }, { t: 80, x: 41, z: 0, wild: 0.2 }, { t: 100, x: 45, z: 0, wild: 0 } ] },
  { id: 'granaderos', division: 'miller', side: 'patriot', kind: 'lancer', figures: 4, keys: [
    { t: 0, x: -9.5, z: 4.6, w: 2.6, d: 2.2, a: 90 }, { t: 45 }, { t: 52, x: 16, z: 10.5, wild: 0.4 }, { t: 64, x: 27, z: 8.5 },
    { t: 80, x: 41, z: 5, wild: 0.2 }, { t: 100, x: 45, z: 5, wild: 0 } ] },
  { id: 'junin', division: 'lamar', side: 'patriot', kind: 'lancer', flag: 'peru', figures: 8, keys: [
    { t: 0, x: -13, z: -6, w: 5, d: 3, a: 90 }, { t: 58 }, { t: 66, x: 2, z: -5, a: 30, wild: 0.4 }, { t: 74, x: 11, z: -12, alive: 0.88, wild: 0.6 },
    { t: 86, x: 26, z: -19, a: 80, wild: 0.2 }, { t: 100, x: 31, z: -20, wild: 0 } ] },
  { id: 'patriotGun', side: 'patriot', kind: 'gun', figures: 1, keys: [{ t: 0, x: -0.5, z: 3.5, w: 1, d: 1, a: 90 }] },
  { id: 'sucre', side: 'patriot', kind: 'general', figures: 1, label: 'Sucre', tag: [-4, 0], keys: [
    { t: 0, x: -13, z: 2, w: 1, d: 1, a: 90 }, { t: 3, x: -9, z: 13, a: 180 }, { t: 7, x: -9, z: -6, a: 0 }, { t: 10, x: -14, z: 2, a: 90 },
    { t: 44 }, { t: 56, x: -12, z: -7 }, { t: 76, x: 1, z: -8 }, { t: 90, x: 22, z: 2 }, { t: 100, x: 34, z: 3 } ] },

  // The Royal Army of Peru: 6,906 men by its own return; Sucre counted 9,310. The picture follows the return.
  ...division({ id: 'valdes', side: 'royalist', flag: 'burgundy', label: 'Valdés', who: 'the vanguard', tag: [6, -2], keys: [
    { t: 0, x: 50, z: -19, w: 14, d: 5, a: -90 }, { t: 10 }, { t: 20, x: 30, z: -19 }, { t: 30, x: 15, z: -17, wild: 0.3 },
    { t: 40, x: 6, z: -15, w: 17, alive: 0.95, wild: 0.2 }, { t: 58, x: 0, z: -13, alive: 0.88, wild: 0.3 }, { t: 66, x: 1, alive: 0.82, wild: 0.6 },
    { t: 76, x: 15, z: -17, alive: 0.72, wild: 1 }, { t: 86, x: 32, z: -19, alive: 0.67 }, { t: 100, x: 49, z: -19, w: 15, alive: 0.66, wild: 0.8 } ] },
    [{ id: 'imperial1', figures: 24 }, { id: 'castro', figures: 24 }, { id: 'centro', figures: 23 }, { id: 'cantabria', figures: 24 }]),
  { id: 'valdesHorse', division: 'valdes', side: 'royalist', kind: 'horse', figures: 8, keys: [
    { t: 0, x: 57, z: -25, w: 4, d: 3, a: -90 }, { t: 10 }, { t: 22, x: 33, z: -24 }, { t: 34, x: 17, z: -23 }, { t: 44, x: 9, z: -22.5 },
    { t: 66, wild: 0.6 }, { t: 78, x: 24, z: -24, alive: 0.8, wild: 1 }, { t: 100, x: 52, z: -25 } ] },
  { id: 'valdesGuns', division: 'valdes', side: 'royalist', kind: 'gun', figures: 3, keys: [
    { t: 0, x: 52, z: -11, w: 6, d: 1.5, a: -90 }, { t: 3 }, { t: 10, x: 35, z: -12 } ] },
  ...division({ id: 'monet', side: 'royalist', flag: 'burgundy', label: 'Monet', who: 'the centre', tag: [7, 0], keys: [
    { t: 0, x: 56, z: 0, w: 18, d: 5, a: -90 }, { t: 12 }, { t: 28, x: 30, z: 0 }, { t: 57 }, { t: 61, x: 24, d: 6, wild: 0.5 },
    { t: 66, x: 22, alive: 0.86, wild: 0.9 }, { t: 74, x: 28, alive: 0.72, wild: 1 }, { t: 84, x: 46, z: -2, alive: 0.67 },
    { t: 100, x: 60, z: -2, wild: 0.7 } ] },
    [{ id: 'monet1', figures: 20 }, { id: 'monet2', figures: 20 }, { id: 'monet3', figures: 20 }, { id: 'monet4', figures: 20 }, { id: 'monet5', figures: 20 }]),
  { id: 'celis', division: 'villalobos', side: 'royalist', kind: 'foot', flag: 'burgundy', figures: 22, label: 'Rubín de Celis', tag: [5, 3], keys: [
    { t: 0, x: 47, z: 21, w: 7, d: 3.5, a: -90 }, { t: 24 }, { t: 30, x: 37, z: 20.5 }, { t: 38, x: 6, z: 19, wild: 0.2 }, { t: 40, x: 4.5, alive: 0.6, wild: 0.7 },
    { t: 44, x: 6, alive: 0.3, wild: 1 }, { t: 54, x: 24, z: 22, alive: 0.25 }, { t: 100, x: 42, z: 22 } ] },
  ...division({ id: 'villalobos', side: 'royalist', flag: 'burgundy', label: 'Villalobos', who: 'the left', tag: [7, 2], keys: [
    { t: 0, x: 51, z: 13, w: 12, d: 4.5, a: -90 }, { t: 32 }, { t: 42, x: 33, z: 15 }, { t: 47, x: 29, z: 16 }, { t: 54, x: 31, alive: 0.76, wild: 0.8 },
    { t: 62, x: 45, z: 14, alive: 0.64, wild: 1 }, { t: 100, x: 61, z: 14, alive: 0.6 } ] },
    [{ id: 'villalobos1', figures: 19 }, { id: 'villalobos2', figures: 19 }]),
  { id: 'dragoons', division: 'cavalry', side: 'royalist', kind: 'horse', figures: 18, keys: [
    { t: 0, x: 58, z: 7, w: 8, d: 4, a: -90 }, { t: 38 }, { t: 47, x: 31, z: 8 }, { t: 52, x: 21.5, z: 6, wild: 0.5 }, { t: 56, alive: 0.72, wild: 1 },
    { t: 64, x: 43, z: 8, alive: 0.66 }, { t: 100, x: 61, z: 8 } ] },
  { id: 'guard', division: 'cavalry', side: 'royalist', kind: 'horse', figures: 18, keys: [
    { t: 0, x: 63, z: -6, w: 8, d: 4, a: -90 }, { t: 52 }, { t: 59, x: 41, z: 3 }, { t: 63, x: 32, z: 3, wild: 0.6 }, { t: 68, alive: 0.72, wild: 1 },
    { t: 78, x: 53, z: 2 }, { t: 100, x: 65, z: 0 } ] },
  ...division({ id: 'reserve', side: 'royalist', flag: 'burgundy', keys: [
    { t: 0, x: 66, z: 7, w: 14, d: 4, a: -90 }, { t: 56 }, { t: 63, x: 49, z: 8, wild: 0.4 }, { t: 68, alive: 0.9, wild: 1 },
    { t: 76, x: 60, alive: 0.85 }, { t: 100, x: 69, z: 8 } ] },
    [{ id: 'gerona1', figures: 14 }, { id: 'gerona2', figures: 13 }, { id: 'fernando', figures: 13 }]),
  { id: 'park', side: 'royalist', kind: 'gun', figures: 4, keys: [
    { t: 0, x: 57, z: 19, w: 7, d: 2, a: -90 }, { t: 30 }, { t: 42, x: 42, z: 6 } ] },
  { id: 'viceroy', side: 'royalist', kind: 'general', figures: 1, label: 'The viceroy', tag: [5, 0], keys: [
    { t: 0, x: 61, z: 1, w: 1, d: 1, a: -90 }, { t: 58 }, { t: 65, x: 45, z: 3 }, { t: 68, wild: 0.4 }, { t: 100 } ] },
].map((unit) => ({ ...unit, through: true })); // units march through the points of their way

// The strategy this battle teaches: one short line a side for each chapter, written for someone new to military history.
export const STRATEGY = "Use the ground";
export const LESSONS = [
  { patriots: "Hold the plain, and let them come down to him.", royalists: "Attack the smaller army before it can slip away.", why: "Sucre stood on a small plain with a slope and a gully in front of the royal army. They had to come to him." },
  { patriots: "Hold the line, and keep a reserve ready.", royalists: "Push the patriot left back across the gully.", why: "Valdés won his part of the field. But the royal army came down one piece at a time, not all together." },
  { patriots: "Hit each piece while it is alone.", royalists: "Bring the whole left forward together.", why: "Rubín de Celis went onto the plain before the rest of the line was ready. Córdova’s Colombians met his battalion alone." },
  { patriots: "Break the middle with Córdova’s columns and horse.", royalists: "Throw the horsemen at them.", why: "The royal horse charged and the Colombian lancers stood and threw them back." },
  { patriots: "Keep going.", royalists: "Cross the gully and help the centre.", why: "Monet’s battalions were caught inside the gully, out of order. The ground did the damage." },
  { patriots: "Send the reserve to the one place the line is giving way.", royalists: "Keep Valdés winning on the north side.", why: "Sucre had kept Lara’s reserve back for this moment. It broke Valdés’s division." },
  { patriots: "Offer terms.", royalists: "Save what is left.", why: "No royal army was left in the field. Under the terms signed that evening it gave up Peru." },
];
export const IDEA = "Stand on good ground, and let the enemy come at you in pieces.";
