// First Panipat, 20 or 21 April 1526 (8 Rajab 932). North is -z (up the screen), east is +x.
// Almost everything here comes from one side: Babur's own memoir. He gives his order of battle and what happened
// in turn, but no distances, and little about how Sultan Ibrahim drew up his army. So the field is a schematic:
// Babur faces south towards Delhi (a guess), with the town on his right hand, to the west.
// Sources are listed on the page. One figure stands for about 100 soldiers.

export const MEN_PER_FIGURE = 100;
export const DURATION = 100;

export const CHAPTERS = [
  { t: 0, title: 'A wall of carts', text: 'Babur has waited here for a week. The town of Panipat guards his right. In front, about 700 carts are tied together with rawhide ropes, with wooden screens between them for the men with matchlock guns, and gaps wide enough for a hundred horsemen to ride out. A ditch and cut branches guard his left.', focus: ['matchlocks', 'centre', 'right', 'left', 'flankRight', 'flankLeft'] },
  { t: 12, title: 'The Sultan comes on', text: 'At first light Sultan Ibrahim’s army is seen advancing fast, elephants with it, leaning towards Babur’s right. Babur sends his reserve to strengthen that side.', focus: ['babur', 'elephants', 'lodiCentre', 'lodiLeft', 'lodiRight', 'lodiFoot', 'reserve'] },
  { t: 28, title: 'The halt', text: 'Close to the carts the front of the Sultan’s army pulls up. Babur writes that it seemed unsure whether to stand or go on. The ranks behind keep coming, and the army begins to crowd together.', focus: ['elephants', 'lodiCentre', 'matchlocks', 'aliQuli', 'mustafa'] },
  { t: 42, title: 'Round both ends', text: 'Babur’s two flanking parties ride round the ends of the Sultan’s army and shoot arrows into its rear. His wings move out and attack. On the left, a troop with an elephant is driven back by arrows.', focus: ['flankRight', 'flankLeft', 'right', 'left', 'elephants'] },
  { t: 58, title: 'Guns and arrows', text: 'Master Ali Quli fires from in front of the centre and Mustafa from the carts on its left. Arrows come from every side. The Sultan’s wings are pushed in on his centre until, Babur says, his men can neither go forward nor get away.', focus: ['aliQuli', 'mustafa', 'flankRight', 'flankLeft', 'lodiCentre'] },
  { t: 76, title: 'Noon', text: 'By midday the Sultan’s army is broken. Ibrahim does not run. He is killed in the thick of it, and Babur says five or six thousand men died in one place around him.', focus: ['lodiCentre', 'centre'] },
  { t: 90, title: 'Afterwards', text: 'That afternoon the Sultan’s body is found among the dead. Babur counted 15,000 to 16,000 dead, and later heard in Agra that it may have been 40,000 or more. His own losses are not recorded. Three days later he was in Delhi.', focus: ['centre', 'elephants'] },
];

// The deciding moment, drawn a second time close up (engine/moment.js, notes/moments.md): when, what one figure stands
// for in that picture, and the sentence shown beside it.
export const MOMENT = {
  from: 63, to: 76, scale: '100',
  says: 'You see this from above. Men with room to move are round drops of glass. In the crowd they press each other into small dark cells.',
};

// side: babur | lodi. kind picks how a figure is painted.
export const UNITS = [
  // --- Babur -------------------------------------------------------------------------------------------------
  { id: 'matchlocks', side: 'babur', kind: 'matchlock', figures: 14, label: 'Matchlock men', tag: [-22, 5], keys: [
    { t: 0, x: 0, z: -14.6, w: 62, d: 1.2 }, { t: 100, alive: 0.97 } ] },
  { id: 'aliQuli', side: 'babur', kind: 'gun', figures: 2, label: 'Ali Quli’s guns', tag: [0, -1], keys: [
    { t: 0, x: 0, z: -12.5, w: 5, d: 1 }, { t: 100 } ] },
  { id: 'mustafa', side: 'babur', kind: 'gun', figures: 2, label: 'Mustafa’s guns', tag: [1, -1], keys: [
    { t: 0, x: 17, z: -12.5, w: 5, d: 1 }, { t: 100 } ] },
  { id: 'vanguard', side: 'babur', kind: 'archer', figures: 8, keys: [
    { t: 0, x: 0, z: -19.5, w: 16, d: 3 }, { t: 58 }, { t: 66, z: -18.5 }, { t: 100, alive: 0.97 } ] },
  { id: 'centre', side: 'babur', kind: 'archer', figures: 30, label: 'Centre', who: 'Babur', tag: [0, -8], keys: [
    { t: 0, x: 0, z: -28, w: 30, d: 8 }, { t: 58 }, { t: 66, z: -25, w: 34 }, { t: 90, alive: 0.97 }, { t: 100, z: -24 } ] },
  { id: 'babur', side: 'babur', kind: 'babur', figures: 1, label: 'Babur', tag: [0, 0], keys: [
    { t: 0, x: 0, z: -34, w: 1, d: 1 }, { t: 58 }, { t: 66, z: -31 }, { t: 100, z: -30 } ] },
  { id: 'right', side: 'babur', kind: 'archer', figures: 24, label: 'Right wing', who: 'Humayun', tag: [-3, -7], keys: [
    { t: 0, x: -24, z: -25, w: 17, d: 7 }, { t: 42 }, { t: 50, x: -31, z: -17, w: 12, d: 9 }, { t: 58, x: -38, z: -4, w: 9, d: 14 },
    { t: 70, x: -33, z: 6, w: 8, d: 18, alive: 0.97 }, { t: 84, x: -27, z: 10, alive: 0.95 }, { t: 100, x: -26, z: 12 } ] },
  { id: 'left', side: 'babur', kind: 'archer', figures: 24, label: 'Left wing', who: 'Muhammad Sultan Mirza', tag: [4, -7], keys: [
    { t: 0, x: 24, z: -25, w: 17, d: 7 }, { t: 40 }, { t: 48, x: 32, z: -17, w: 12, d: 9 }, { t: 56, x: 39, z: -3, w: 9, d: 14 },
    { t: 70, x: 33, z: 6, w: 8, d: 18, alive: 0.96 }, { t: 84, x: 27, z: 10, alive: 0.94 }, { t: 100, x: 26, z: 12 } ] },
  { id: 'reserve', side: 'babur', kind: 'archer', figures: 8, label: 'Reserve', who: 'Abdul Aziz', tag: [0, -5], keys: [
    { t: 0, x: -5, z: -40, w: 10, d: 4 }, { t: 14 }, { t: 24, x: -27, z: -34 }, { t: 42 }, { t: 52, x: -31, z: -24 }, { t: 62, x: -37, z: -12, w: 8, d: 6 },
    { t: 74, x: -36, z: -4 }, { t: 100 } ] },
  { id: 'flankRight', side: 'babur', kind: 'archer', figures: 12, label: 'Flanking party', tag: [-5, -5], keys: [
    { t: 0, x: -38, z: -22, w: 5, d: 9 }, { t: 40 }, { t: 46, x: -46, z: -5, wild: 0.3 }, { t: 52, x: -53, z: 14 }, { t: 58, x: -46, z: 34 },
    { t: 65, x: -24, z: 45, w: 16, d: 4 }, { t: 76, x: -18, z: 44, alive: 0.96 }, { t: 88, x: -14, z: 48, w: 12, d: 5 }, { t: 100, z: 50 } ] },
  { id: 'flankLeft', side: 'babur', kind: 'archer', figures: 12, label: 'Flanking party', tag: [5, -5], keys: [
    { t: 0, x: 39, z: -22, w: 5, d: 9 }, { t: 40 }, { t: 46, x: 39, z: -4, wild: 0.3 }, { t: 52, x: 50, z: 14 }, { t: 58, x: 46, z: 34 },
    { t: 65, x: 24, z: 45, w: 16, d: 4 }, { t: 76, x: 18, z: 44, alive: 0.96 }, { t: 88, x: 14, z: 48, w: 12, d: 5 }, { t: 100, z: 50 } ] },

  // --- Sultan Ibrahim ----------------------------------------------------------------------------------------
  // Babur says elephants came with the army; that they led it is the usual reading, not his words.
  { id: 'elephants', side: 'lodi', kind: 'elephant', figures: 16, label: 'Elephants', tag: [-16, 3], keys: [
    { t: 0, x: 0, z: 40, w: 56, d: 6 }, { t: 12 }, { t: 28, x: -6, z: 0, w: 50 }, { t: 34, z: 2, wild: 0.3 }, { t: 46, z: 4, w: 44, wild: 0.6 },
    { t: 60, x: -3, z: 7, w: 34, d: 6, wild: 1, alive: 0.96 }, { t: 76, z: 10, w: 26, alive: 0.9 }, { t: 100, z: 11, w: 30, wild: 0.6 } ] },
  { id: 'lodiVan', side: 'lodi', kind: 'afghan', figures: 110, keys: [
    { t: 0, x: 0, z: 47, w: 58, d: 8 }, { t: 12 }, { t: 28, x: -6, z: 8, w: 52 }, { t: 42, z: 9, w: 48, d: 9, wild: 0.4 },
    { t: 58, x: -3, z: 12, w: 38, d: 10, wild: 0.8, alive: 0.9 }, { t: 76, z: 14, w: 28, d: 11, wild: 1, alive: 0.66 },
    { t: 88, x: -2, z: 17, w: 30, alive: 0.57 }, { t: 100, x: -44, z: 34, w: 16, d: 16, alive: 0.55 } ] },
  { id: 'lodiCentre', side: 'lodi', kind: 'afghan', figures: 130, label: 'Sultan Ibrahim', tag: [0, 9], keys: [
    { t: 0, x: 0, z: 58, w: 50, d: 10 }, { t: 12 }, { t: 28, x: -6, z: 20, w: 46 }, { t: 42, wild: 0.3 },
    { t: 58, x: -3, z: 23, w: 34, d: 12, wild: 0.8, alive: 0.92 }, { t: 76, z: 24, w: 24, wild: 1, alive: 0.62 },
    { t: 88, alive: 0.51 }, { t: 100, x: 42, z: 36, w: 18, d: 16, alive: 0.5 } ] },
  { id: 'sultan', side: 'lodi', kind: 'sultan', figures: 1, keys: [
    { t: 0, x: 0, z: 60, w: 1, d: 1 }, { t: 12 }, { t: 28, x: -6, z: 22 }, { t: 58, x: -3, z: 24 }, { t: 79 }, { t: 82, alive: 0 }, { t: 100 } ] },
  { id: 'lodiRight', side: 'lodi', kind: 'afghan', figures: 60, label: 'Right wing', tag: [8, 8], keys: [
    { t: 0, x: 38, z: 50, w: 16, d: 12 }, { t: 12 }, { t: 28, x: 30, z: 10 }, { t: 44, x: 30, z: 9, wild: 0.3 }, { t: 50, x: 32, z: 2, wild: 0.6 },
    { t: 58, x: 22, z: 12, wild: 0.8, alive: 0.9 }, { t: 76, x: 12, z: 17, w: 13, wild: 1, alive: 0.64 },
    { t: 88, x: 40, z: 36, w: 20, d: 14, alive: 0.57 }, { t: 100, x: 56, z: 54, w: 18, alive: 0.55 } ] },
  { id: 'lodiLeft', side: 'lodi', kind: 'afghan', figures: 60, label: 'Left wing', tag: [-8, 8], keys: [
    { t: 0, x: -38, z: 50, w: 16, d: 12 }, { t: 12 }, { t: 28, x: -39, z: 8 }, { t: 46, x: -39, z: 7, wild: 0.3 }, { t: 52, x: -40, z: 1, wild: 0.6 },
    { t: 60, x: -28, z: 12, wild: 0.8, alive: 0.9 }, { t: 76, x: -18, z: 17, w: 13, wild: 1, alive: 0.64 },
    { t: 88, x: -42, z: 36, w: 20, d: 14, alive: 0.57 }, { t: 100, x: -58, z: 56, w: 18, alive: 0.55 } ] },
  { id: 'lodiFoot', side: 'lodi', kind: 'foot', figures: 70, label: 'Foot soldiers', tag: [0, 6], keys: [
    { t: 0, x: 0, z: 66, w: 54, d: 6 }, { t: 12 }, { t: 28, x: -6, z: 32, w: 50 }, { t: 58, x: -3, z: 33, w: 44, wild: 0.5 },
    { t: 66, z: 33, w: 40, wild: 1, alive: 0.9 }, { t: 76, z: 33, w: 34, d: 7, alive: 0.7 },
    { t: 88, x: 0, z: 50, w: 44, d: 12, alive: 0.62 }, { t: 100, z: 64, w: 56, d: 9, alive: 0.6 } ] },
];

// Things that stand still, for the art to paint. The cart line: about 700 carts, drawn as far fewer.
export const CARTS = { z: -11.5, from: -35, to: 35, gaps: [-18, 0, 17] };
export const TOWN = { x: -57, z: -22 };
export const DITCH = { from: 44, to: 66, z: -11.5, back: -44 };
// When the guns fire (battle time). Babur says both made good shots; he does not say how many. They were slow to load.
export const SHOTS = {
  aliQuli: [59, 63.5, 68, 72.5],
  mustafa: [60.5, 65, 69.5, 74],
};

// The strategy this battle teaches: one short line a side for each chapter, written for someone new to military history.
export const STRATEGY = "Surround them";
export const LESSONS = [
  { babur: "Make the enemy come to a wall.", ibrahim: "Charge the small army in front of him.", why: "Babur had fewer men. Carts tied together held his middle, with gaps for his own horsemen." },
  { babur: "Wait, and watch which way they lean.", ibrahim: "Hit Babur’s right, fast, with the elephants.", why: "Babur saw where the blow was coming and sent his reserve to that side." },
  { babur: "Let them bunch up at the carts.", ibrahim: "Decide whether to stand or go on.", why: "The front stopped and the back kept coming, so the army crowded itself together." },
  { babur: "Ride round both ends and shoot into the rear.", ibrahim: "Hold the line.", why: "A crowded army cannot turn quickly. Now there were arrows from behind." },
  { babur: "Shoot from the front and from every side.", ibrahim: "Get away.", why: "The wings were pushed in on the middle until, Babur says, his men could neither go forward nor get away." },
  { babur: "Finish it.", ibrahim: "Stand and fight.", why: "By midday the Sultan’s army was broken, and Ibrahim died among his men." },
  { babur: "Take Delhi.", ibrahim: "Nothing left to do.", why: "Three days later Babur was in Delhi." },
];
export const IDEA = "Hold the front with a wall, and send fast horsemen round both ends.";
