// Agincourt, 25 October 1415. North is -z (away from the English), east is +x. The English stand to the south and face north.
// The field is a schematic: the chroniclers give the order of the lines and of events, not measured positions.
// One figure stands for about 40 soldiers. Sources are listed on the page.

export const MEN_PER_FIGURE = 40;
export const DURATION = 120;

// Three modern readings of the sizes, smallest French army first. A unit's `counts` says how many of its figures each
// reading puts on the field; how the totals split between units is our own estimate.
export const ESTIMATES = [
  { id: 'curry', french: 12000, english: 9000 },
  { id: 'mortimer', french: 15000, english: 8000 },
  { id: 'rogers', french: 24000, english: 6000 },
];

export const CHAPTERS = [
  { t: 0, title: 'Two armies wait', focus: ['king', 'archersWest', 'vanCentre', 'main'], text: 'It has rained all night on newly sown fields. Henry V wants to reach Calais, and a larger French army stands across his road. For hours neither side moves.' },
  { t: 12, title: 'Henry moves first', focus: ['king', 'york', 'archersWest', 'vanCentre'], text: 'The English walk forward to within bowshot, where woods close in on both sides. The archers hammer sharpened stakes into the ground in front of them and begin to shoot.' },
  { t: 28, title: 'The charge at the archers', focus: ['horseWest', 'archersWest', 'vanCentre'], text: 'French horsemen on both wings ride at the archers. Fewer come than were ordered. Arrows and stakes stop them, and wounded horses bolt back through their own men.' },
  { t: 42, title: 'The walk through the mud', focus: ['king', 'york', 'vanCentre', 'main'], text: 'The French vanguard, the greatest lords among them, crosses the churned mud on foot in heavy armour, heads bent against the arrows. It splits into three columns, aims for the English banners and pushes the line back about the length of a lance.' },
  { t: 63, title: 'The crush', focus: ['king', 'york', 'archersWest', 'vanCentre', 'main'], text: 'The ranks behind keep pressing forward, and the men in front have no room to lift their arms. The archers drop their bows and come in from the sides with swords, axes and mallets. Many who fall in the press are never able to get up.' },
  { t: 86, title: 'The prisoners', focus: ['prisoners', 'raiders', 'rear', 'king'], text: 'The English are sorting the living from the dead when a cry goes up that the French are gathering again. Prisoners who had already surrendered are killed. The most valuable lords are spared. No one recorded how many died this way.' },
  { t: 105, title: 'The end of the day', focus: ['king', 'prisoners'], text: 'The last French horsemen leave. Thousands of French dead lie on the field, among them three dukes and the Constable of France. English dead may number a few hundred, among them the Duke of York. Henry marches on to Calais.' },
];

// The deciding moment, drawn a second time close up (engine/moment.js, notes/moments.md): when, what one figure stands
// for in that picture, and the sentence shown beside it.
export const MOMENT = {
  from: 71, to: 86, scale: '40',
  says: 'You see this from the side, with the English on the left and the French on the right. The brown wool is mud. It climbs each Frenchman, and it covers those who fall.',
};

// The page slows down as the two lines meet.
export const PACE = [{ t0: 57, t1: 66, rate: 0.7 }];

// The wings are written once, for the east side, and mirrored for the west.
const mirrored = (id, unit) => [['West', -1], ['East', 1]].map(([name, s]) => {
  const { sides, ...rest } = unit;
  return { ...rest, ...sides?.[name], id: id + name, tag: unit.tag && [unit.tag[0] * s, unit.tag[1]],
    keys: unit.keys.map((k) => ({ ...k, ...('x' in k && { x: k.x * s }), ...('a' in k && s < 0 && { a: rest.side === 'france' ? 360 - k.a : -k.a }) })) };
});

// side: england | france. kind picks the painting. counts: figures on the field in each reading, front rank first.
// `from` is the moment a unit first appears; it waits far off the field until then.
// `flags` are banners as [arms, across, front to back].
export const UNITS = [
  { id: 'king', side: 'england', kind: 'englishArms', figures: 12, counts: [12, 12, 8], label: 'King Henry V', who: 'centre', tag: [0, 6], flags: [['england', 0.36, 0.6], ['george', 0.68, 0.7]], keys: [
    { t: 0, x: 0, z: 48, w: 10, d: 3.4 }, { t: 12 }, { t: 25, z: 22 }, { t: 57 }, { t: 61, z: 24.5, wild: 0.3 }, { t: 68, z: 22 },
    { t: 84, z: 17, wild: 0.5, alive: 0.94 }, { t: 98, z: 22, wild: 0.1 }, { t: 120 } ] },
  { id: 'camoys', side: 'england', kind: 'englishArms', figures: 12, counts: [12, 12, 8], flags: [['camoys', 0.5, 0.6]], keys: [
    { t: 0, x: -18, z: 48, w: 10, d: 3.4 }, { t: 12 }, { t: 25, z: 22 }, { t: 57 }, { t: 61, z: 24, wild: 0.3 }, { t: 68, z: 22 },
    { t: 84, z: 17, wild: 0.5 }, { t: 98, z: 22, wild: 0.1 }, { t: 120 } ] },
  { id: 'york', side: 'england', kind: 'englishArms', figures: 12, counts: [12, 12, 8], label: 'Duke of York', who: 'right', tag: [3, 7], flags: [['york', 0.5, 0.6]], keys: [
    { t: 0, x: 18, z: 48, w: 10, d: 3.4 }, { t: 12 }, { t: 25, z: 22 }, { t: 57 }, { t: 61, z: 24.5, wild: 0.4 }, { t: 68, z: 22 },
    { t: 84, z: 17, wild: 0.5, alive: 0.85 }, { t: 98, z: 22, wild: 0.1 }, { t: 120 } ] },
  ...mirrored('wedge', { side: 'england', kind: 'archer', figures: 22, counts: [22, 20, 15], keys: [
    { t: 0, x: 9, z: 47, w: 7, d: 7 }, { t: 12 }, { t: 25, z: 20 }, { t: 60 }, { t: 72, z: 16, wild: 0.5 },
    { t: 84, z: 13, wild: 0.8 }, { t: 98, z: 20, wild: 0.2 }, { t: 120 } ] }),
  ...mirrored('archers', { side: 'england', kind: 'archer', figures: 72, counts: [72, 62, 48], label: 'Archers', tag: [4, 9], sides: { East: { label: undefined } }, keys: [
    { t: 0, x: 31, z: 46, w: 16, d: 11 }, { t: 12 }, { t: 25, x: 32, z: 19, a: -8 }, { t: 60 }, { t: 71, x: 27, z: 12, a: -50, wild: 0.6 },
    { t: 84, x: 21, z: 8, a: -62, w: 18, d: 9, wild: 1, alive: 0.985 }, { t: 99, x: 28, z: 20, a: -6, w: 16, d: 11, wild: 0.3 }, { t: 120 } ] }),

  ...mirrored('horse', { side: 'france', kind: 'knight', figures: 15, counts: [12, 15, 15], label: 'French horsemen', tag: [4, -5], sides: { East: { label: undefined } }, keys: [
    { t: 0, x: 45, z: -25, w: 9, d: 9, a: 180 }, { t: 28 }, { t: 35, x: 37, z: 1, wild: 0.6, alive: 0.8 }, { t: 38, x: 35, z: 7, wild: 1, alive: 0.62 },
    { t: 41, x: 32, z: 2, a: 270 }, { t: 46, x: 24, z: -20, a: 340, w: 13, d: 13, alive: 0.5 }, { t: 58, x: 34, z: -61, a: 360 }, { t: 120 } ] }),
  { id: 'vanWest', side: 'france', kind: 'frenchArms', figures: 40, counts: [32, 40, 40], keys: [
    { t: 0, x: -18, z: -25, w: 18, d: 11, a: 180 }, { t: 38 }, { t: 44, z: -15, wild: 0.6 }, { t: 57, x: -18, z: 9, w: 11, d: 16, wild: 0.2, alive: 0.94 },
    { t: 63, z: 12 }, { t: 74, z: 11, d: 13, alive: 0.55, wild: 0.5 }, { t: 85, z: 8, alive: 0.17, wild: 1 }, { t: 98, x: -24, z: -40, a: 340 }, { t: 105, z: -60 }, { t: 120 } ] },
  { id: 'vanCentre', side: 'france', kind: 'frenchArms', figures: 40, counts: [36, 40, 40], label: 'French vanguard', who: 'Albret and Boucicaut', tag: [0, -8], flags: [['albret', 0.3, 0.25], ['boucicaut', 0.72, 0.3]], keys: [
    { t: 0, x: 0, z: -25, w: 18, d: 11, a: 180 }, { t: 38 }, { t: 44, z: -15, wild: 0.3 }, { t: 57, x: 0, z: 9, w: 11, d: 16, wild: 0.2, alive: 0.94 },
    { t: 63, z: 13 }, { t: 74, z: 11, d: 13, alive: 0.5, wild: 0.5 }, { t: 85, z: 8, alive: 0.14, wild: 1 }, { t: 98, x: 2, z: -40, a: 360 }, { t: 105, z: -60 }, { t: 120 } ] },
  { id: 'vanEast', side: 'france', kind: 'frenchArms', figures: 40, counts: [32, 40, 40], flags: [['orleans', 0.5, 0.3]], keys: [
    { t: 0, x: 18, z: -25, w: 18, d: 11, a: 180 }, { t: 38 }, { t: 44, z: -15, wild: 0.6 }, { t: 57, x: 18, z: 9, w: 11, d: 16, wild: 0.2, alive: 0.94 },
    { t: 63, z: 12 }, { t: 74, z: 11, d: 13, alive: 0.55, wild: 0.5 }, { t: 85, z: 8, alive: 0.17, wild: 1 }, { t: 98, x: 24, z: -40, a: 380 }, { t: 105, z: -60 }, { t: 120 } ] },
  { id: 'bows', side: 'france', kind: 'crossbow', figures: 125, counts: [100, 125, 100], keys: [
    { t: 0, x: 0, z: -34.5, w: 74, d: 5, a: 180 }, { t: 50 }, { t: 64, z: -36, wild: 0.3 }, { t: 82 }, { t: 98, z: -52, wild: 1 }, { t: 105, z: -60 }, { t: 120 } ] },
  { id: 'main', side: 'france', kind: 'frenchArms', figures: 75, counts: [60, 75, 75], label: 'French main battle', who: 'Alençon and Bar', tag: [12, -4], flags: [['alencon', 0.35, 0.3]], keys: [
    { t: 0, x: 0, z: -42, w: 60, d: 6, a: 180 }, { t: 50 }, { t: 66, z: -9, w: 48, d: 8 }, { t: 74, z: -4, w: 44, alive: 0.92, wild: 0.4 },
    { t: 86, z: -3, alive: 0.62, wild: 0.9 }, { t: 98, z: -44, w: 54 }, { t: 105, z: -60 }, { t: 120 } ] },
  { id: 'rear', side: 'france', kind: 'rider', figures: 25, counts: [16, 25, 25], label: 'French rearguard', who: 'on horseback', tag: [24, -3], keys: [
    { t: 0, x: 0, z: -49, w: 66, d: 4, a: 180 }, { t: 84 }, { t: 94, z: -34, w: 40, d: 7, wild: 0.4 }, { t: 100 }, { t: 110, z: -60, w: 60 }, { t: 120 } ] },
  // Only the largest reading counts the men-at-arms' armed servants as fighting men.
  { id: 'servants', side: 'france', kind: 'servant', figures: 250, counts: [0, 0, 250], keys: [
    { t: 0, x: 0, z: -53, w: 76, d: 7, a: 180 }, { t: 84 }, { t: 96, wild: 0.6 }, { t: 108, z: -62 }, { t: 120 } ] },
  { id: 'raiders', side: 'france', kind: 'servant', figures: 15, counts: [15, 15, 15], from: 70, label: 'Raid on the baggage', tag: [0, 3], keys: [
    { t: 0, x: -400, z: 40, w: 9, d: 5, a: 120 }, { t: 69.9 }, { t: 70, x: -54 }, { t: 82, x: -14, z: 57, a: 95, wild: 0.6 }, { t: 97 }, { t: 106, x: -58, z: 46, a: -60 }, { t: 120 } ] },
  { id: 'prisoners', side: 'france', kind: 'prisoner', figures: 24, counts: [24, 24, 24], from: 80, label: 'Prisoners', tag: [0, 5], keys: [
    { t: 0, x: -400, z: 14, w: 24, d: 5, a: 180 }, { t: 79.9 }, { t: 80, x: 0 }, { t: 90, z: 34, w: 28, d: 6 }, { t: 94 }, { t: 101, alive: 0.3 }, { t: 120 } ] },
];

// The strategy this battle teaches: one short line a side for each chapter, written for someone new to military history.
export const STRATEGY = "Use the ground";
export const LESSONS = [
  { henry: "Fight where the French cannot use their numbers.", france: "Wait for the English to come on.", why: "A narrow field between woods suited the smaller army, and it had rained all night." },
  { henry: "Walk up to bowshot and make them fight.", france: "Stay put.", why: "The archers hammered in sharp stakes, then shot into the French from where they stood." },
  { henry: "Keep the horsemen off the archers.", france: "Ride the archers down.", why: "Arrows and stakes broke the charge, and fewer horsemen came than were ordered." },
  { henry: "Let them tire themselves.", france: "Cross the field on foot, in armour.", why: "Heavy armour and churned mud wore the French out before they reached the English." },
  { henry: "Hit them while they cannot lift their arms.", france: "Push on.", why: "The narrow field squeezed the French together, and the men in front had no room to fight." },
  { henry: "Hold the field.", france: "Try again with what is left.", why: "The fight was not quite over, and the English were not yet safe." },
  { henry: "Go on to Calais.", france: "Count the dead.", why: "Thousands of French lay dead, among them three dukes and the Constable of France." },
];
export const IDEA = "Pick ground where the enemy’s numbers count for nothing, and let him wear himself out reaching you.";
