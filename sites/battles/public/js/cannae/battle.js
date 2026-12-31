// Cannae, 216 BC (2 August by the Roman calendar of the day, which ran ahead of the seasons). North is -z (up the screen), east is +x. One unit is about 10 m, but the
// field is a schematic: Polybius gives the order of the lines, not measured positions, and the site is disputed.
// Sources are listed on the page. One figure stands for about 200 soldiers.

export const MEN_PER_FIGURE = 200;
export const DURATION = 100;

export const CHAPTERS = [
  { t: 0, title: 'Two armies', text: 'Rome, facing south, packs its infantry into an unusually deep block, with horsemen on both wings. Hannibal, facing north, pushes the middle of his line forward in a curve and holds back his African infantry at both ends.' },
  { t: 14, focus: ['romanHorse', 'heavyHorse', 'alliedHorse', 'numidians'], title: 'The horsemen by the river', text: 'Men with slings and javelins open the fight, then fall back. By the river, the Aufidus, Hannibal’s officer Hasdrubal charges the Roman horsemen with riders from Spain and Gaul. The Romans have no room to move, and they break. On the far side, light riders from Numidia in North Africa keep Rome’s allied horsemen busy.' },
  { t: 31, focus: ['legions', 'centre'], title: 'The centre gives way', text: 'The legions drive into the Spaniards and Gauls. The forward curve flattens, then bends back, and the Romans crowd inwards after it.' },
  { t: 48, focus: ['legions', 'africaWest', 'africaEast'], title: 'The two ends turn in', text: 'The Africans, carrying Roman arms taken in earlier victories, turn inwards from both sides onto the flanks of the crowded Roman mass.' },
  { t: 63, focus: ['legions', 'heavyHorse', 'alliedHorse', 'numidians'], title: 'Encircled', text: 'Hasdrubal rides round behind the Roman army. The allied horsemen flee, and he brings his own down on the rear of the legions. There is no way out.' },
  { t: 82, focus: ['legions', 'heavyHorse', 'centre', 'africaWest', 'africaEast'], title: 'The end', text: 'Polybius says about 70,000 Roman and allied soldiers died; Livy counts about 48,000. The consul Paullus was among them. The other consul, Varro, got away with a few dozen horsemen.' },
];

// The deciding moment, drawn a second time from above (engine/moment.js, notes/moments.md): when, and what one figure stands for in
// that picture.
export const MOMENT = {
  from: 56, to: 72, scale: '200',
};

// A chapter's `focus` lists the units whose names show during it (all of them when it is left out).
// side: rome | carthage. kind picks how a figure is drawn. n: soldiers, as the ancient figures suggest (approximate).
export const UNITS = [
  { id: 'velites', side: 'rome', kind: 'light', figures: 44, keys: [
    { t: 0, x: 0, z: -3, w: 58, d: 3 }, { t: 14, z: 0 }, { t: 20, z: 1 }, { t: 30, z: -10, w: 62, d: 2, alive: 0.8 },
    { t: 40, z: -22, alive: 0.55 }, { t: 100, alive: 0.15 } ] },
  { id: 'legions', side: 'rome', kind: 'legion', figures: 320, label: 'Roman legions', who: 'Servilius and Atilius', tag: [0, -1], keys: [
    { t: 0, x: 0, z: -15, w: 56, d: 19 }, { t: 18 }, { t: 31, z: -7 }, { t: 40, z: -2, w: 50, d: 20, b: -3 },
    { t: 48, z: 3, w: 40, d: 24, b: -8, alive: 0.92 }, { t: 63, z: 2, w: 30, d: 23, b: -5, alive: 0.75, wild: 0.6 },
    { t: 74, z: 1, w: 27, d: 20, b: -2, alive: 0.55, wild: 1 }, { t: 88, w: 20, d: 14, b: 0, alive: 0.2 },
    { t: 100, w: 17, d: 11, alive: 0.12 } ] },
  { id: 'romanHorse', side: 'rome', kind: 'horse', figures: 14, label: 'Roman horse', who: 'Paullus', tag: [-4, -8], keys: [
    { t: 0, x: -40, z: -14, w: 10, d: 12 }, { t: 17 }, { t: 23, x: -41, z: -8, wild: 1 }, { t: 30, x: -40, z: -18, alive: 0.45 },
    { t: 37, x: -36, z: -34, alive: 0.25 }, { t: 46, x: -30, z: -52, alive: 0.2 } ] },
  { id: 'alliedHorse', side: 'rome', kind: 'horse', figures: 20, label: 'Allied horse', who: 'Varro', tag: [5, -8], keys: [
    { t: 0, x: 40, z: -14, w: 13, d: 12 }, { t: 18 }, { t: 30, x: 43, z: -5, wild: 0.5 }, { t: 44, x: 41, z: -10, wild: 0.8 },
    { t: 62, x: 43, z: -9, alive: 0.85 }, { t: 72, x: 50, z: -30, w: 18, d: 18, wild: 1, alive: 0.6 },
    { t: 84, x: 56, z: -56, alive: 0.35 }, { t: 100, x: 58, z: -61 } ] },
  { id: 'slingers', side: 'carthage', kind: 'light', figures: 36, keys: [
    { t: 0, x: 0, z: -1, w: 52, d: 2.5, b: 11 }, { t: 0.1, z: 4 }, { t: 14, z: 3 }, { t: 22, z: 8 },
    { t: 30, x: 0, z: 30, w: 66, b: 0, alive: 0.9 }, { t: 100, alive: 0.85 } ] },
  { id: 'centre', side: 'carthage', kind: 'gaul', figures: 112, label: 'Spaniards and Gauls', who: 'Hannibal and Mago', tag: [0, 13], keys: [
    { t: 0, x: 0, z: 12, w: 54, d: 5.5, b: 10 }, { t: 31, z: 12 }, { t: 40, z: 13, b: 3, alive: 0.94 },
    { t: 48, z: 12, w: 50, b: -7, alive: 0.87 }, { t: 63, z: 6, w: 44, b: -9, alive: 0.82 },
    { t: 82, z: 4, w: 34, b: -10, alive: 0.77 }, { t: 100, z: 3, w: 30, alive: 0.76 } ] },
  { id: 'africaWest', side: 'carthage', kind: 'african', figures: 30, label: 'Africans', tag: [-10, 4], keys: [
    { t: 0, x: -31, z: 17, w: 7, d: 15, a: 0 }, { t: 40 }, { t: 48, z: 12, a: 0 }, { t: 58, x: -25, z: 4, w: 21, d: 5.5, a: 90 },
    { t: 70, x: -17, z: 2, alive: 0.95 }, { t: 100, x: -13, alive: 0.9 } ] },
  { id: 'africaEast', side: 'carthage', kind: 'african', figures: 30, label: 'Africans', tag: [10, 4], keys: [
    { t: 0, x: 31, z: 17, w: 7, d: 15, a: 0 }, { t: 40 }, { t: 48, z: 12, a: 0 }, { t: 58, x: 25, z: 4, w: 21, d: 5.5, a: -90 },
    { t: 70, x: 17, z: 2, alive: 0.95 }, { t: 100, x: 13, alive: 0.9 } ] },
  { id: 'heavyHorse', side: 'carthage', kind: 'horse', figures: 32, label: 'Spanish and Gallic horse', who: 'Hasdrubal', tag: [-6, -7], keys: [
    { t: 0, x: -41, z: 13, w: 13, d: 14 }, { t: 16 }, { t: 23, z: -3, wild: 0.6 }, { t: 31, x: -41, z: -15, alive: 0.92, wild: 0.8 },
    { t: 38, x: -38, z: -30, wild: 0.2 }, { t: 50, x: -18, z: -36, w: 18, d: 9, a: 70 }, { t: 58, x: 18, z: -34, a: 100 },
    { t: 64, x: 36, z: -24, a: 140 }, { t: 72, x: 8, z: -17, w: 30, d: 7, a: 180, wild: 0.6 },
    { t: 84, x: 0, z: -13, w: 28, alive: 0.88 }, { t: 100, z: -11 } ] },
  { id: 'numidians', side: 'carthage', kind: 'numidian', figures: 20, label: 'Numidian horse', who: 'Hanno', tag: [8, 7], keys: [
    { t: 0, x: 40, z: 13, w: 14, d: 12, wild: 0.3 }, { t: 18 }, { t: 30, x: 42, z: -1, wild: 1 }, { t: 44, x: 45, z: 1 },
    { t: 62, x: 41, z: -3 }, { t: 74, x: 49, z: -30, alive: 0.95 }, { t: 88, x: 56, z: -52 }, { t: 100, x: 57, z: -60 } ] },
];
