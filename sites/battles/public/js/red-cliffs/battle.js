// Red Cliffs, winter of 208 to 209. The view looks north-west across the Yangzi: -z (up the screen) is Cao Cao's bank
// at Wulin, +z is the allied bank under the Red Cliffs, +x is downstream. The south-east wind therefore blows up the
// screen. The field is a schematic: the histories give the order of events, not measured positions, and the site
// itself is disputed. Sources are on the page. One figure stands for roughly 1,000 men, except the ten fire ships. The small
// chart draws these figures as dots (chart.js), the close-up takes its fire from them (qiangjin.js), and the pictures from on
// deck (stages.js) follow the same order of events at true size.

export const MEN_PER_FIGURE = 1000;
export const DURATION = 100;

// The river: its middle line and half its width, shared by the art and the tests.
export const RIVER = { mid: (x) => 2.5 * Math.sin(x / 28), half: 13 };

export const CHAPTERS = [
  { t: 0, title: 'Two fleets on the Yangzi', focus: ['caoFleet', 'zhouFleet', 'liuBei'], text: 'Cao Cao has taken Jing province and its river fleet, and comes down the Yangzi from Jiangling. Zhou Yu and Cheng Pu bring about 30,000 of Sun Quan’s men upstream to join Liu Bei. Cao Cao’s northern soldiers are tired, and sickness is already spreading among them.' },
  { t: 14, title: 'The first clash', focus: ['caoFleet', 'zhouFleet'], text: 'The fleets meet at the Red Cliffs. The histories give this fight one line: Cao Cao’s side had the worse of it and pulled back to the north bank at Wulin. Zhou Yu moored on the south bank, facing him.' },
  { t: 30, title: 'Ships moored stem to stern', focus: ['caoFleet', 'caoArmy', 'zhouFleet', 'fireShips'], text: 'Cao Cao’s ships lie packed together along the shore, bow to stern, with his camps behind them. Huang Gai, one of Zhou Yu’s officers, sees that so crowded a fleet could be burned. He sends Cao Cao a letter offering to change sides.' },
  { t: 46, title: 'Huang Gai sets out', focus: ['fireShips', 'caoFleet'], text: 'Huang Gai fills ten warships with dry reeds and firewood, pours oil over them and hides the load under cloths and banners. A strong wind is blowing from the south-east. In the middle of the river the ships raise sail, and Cao Cao’s men come out to watch, pointing and saying that Huang Gai is surrendering.' },
  { t: 60, title: 'Fire on the water', focus: ['fireShips', 'caoFleet', 'caoArmy'], text: 'Close to the north bank the crews set the ships alight and get away in small boats tied behind. The wind drives the burning ships into the moored fleet. The fire spreads along it and on into the camps on shore.' },
  { t: 74, title: 'Zhou Yu crosses', focus: ['zhouFleet', 'caoArmy'], text: 'Zhou Yu follows with his light troops, drums beating, and Cao Cao’s army breaks. Men and horses burn or drown in great numbers. Cao Cao burns the ships he has left and orders a retreat.' },
  { t: 87, title: 'The road to Huarong', focus: ['caoArmy', 'liuBei', 'zhouFleet'], text: 'Cao Cao’s men walk west through marshland towards Jiangling. The weakest are made to carry bundles of grass to fill the mud so the horsemen can pass, and many are trampled. Liu Bei and Zhou Yu follow by land and water. Sun Quan’s biography says more than half of Cao Cao’s soldiers died of hunger and sickness.' },
];

// The deciding moment, drawn a second time close up (engine/moment.js, notes/moments.md): when, what one figure of the
// battle's record stands for there (its fire is taken from those figures), and the sentence shown beside it.
export const MOMENT = {
  from: 60, to: 74, scale: '16,000 to 22,000',
  says: 'This picture is carved lacquer, so every ship is a red line. The long row is Cao Cao’s fleet. Gold is what the fire has reached. It runs from ship to ship because they are moored bow to stern.',
};

// The battle clock runs slower while the fire ships strike and the first hulls catch.
export const PACE = [{ t0: 62, t1: 67, rate: 0.6 }];

// side: cao | allies. kind picks how the art draws a figure.
export const UNITS = [
  { id: 'caoFleet', side: 'cao', kind: 'warship', figures: 110, label: 'Cao Cao’s fleet', who: 'Ships taken with Jing province', tag: [-14, 2], keys: [
    { t: 0, x: -40, z: -3, w: 34, d: 13 }, { t: 14, x: -18, z: -3, w: 44, d: 13 }, { t: 20, x: -8, z: -2, wild: 0.5, alive: 0.98 },
    { t: 30, x: 0, z: -9.5, w: 104, d: 5, wild: 0, alive: 0.96 }, { t: 62 }, { t: 66, alive: 0.84, wild: 0.15 },
    { t: 74, alive: 0.42, wild: 0.3 }, { t: 82, alive: 0.14 }, { t: 100, alive: 0.08 } ] },
  { id: 'caoArmy', side: 'cao', kind: 'foot', figures: 90, label: 'Cao Cao’s army', who: 'Cao Cao', tag: [0, -9], keys: [
    { t: 0, x: -40, z: -27, w: 34, d: 10 }, { t: 20, x: -22, z: -26, w: 50, d: 11 }, { t: 30, x: -2, z: -26, w: 92, d: 12 },
    { t: 64 }, { t: 72, wild: 0.8, alive: 0.88 }, { t: 80, x: -20, z: -34, w: 64, d: 16, wild: 1, alive: 0.74 },
    { t: 90, x: -40, z: -46, w: 36, d: 9, a: 18, wild: 0.6, alive: 0.58 }, { t: 100, x: -49, z: -54.5, w: 36, d: 3, a: 37, b: 2.5, wild: 0.12, alive: 0.46 } ] },
  { id: 'caoHorse', side: 'cao', kind: 'horse', figures: 20, label: 'Northern horsemen', tag: [8, -6], keys: [
    { t: 0, x: -48, z: -42, w: 14, d: 8 }, { t: 20, x: -8, z: -42, w: 18, d: 8 }, { t: 30, x: 26, z: -42, w: 24, d: 7 },
    { t: 66 }, { t: 76, x: 4, z: -45, wild: 0.7, alive: 0.9 }, { t: 88, x: -40, z: -56, w: 20, d: 8, alive: 0.75 },
    { t: 100, x: -66, z: -67, w: 10, d: 3, a: 37, wild: 0.2, alive: 0.7 } ] },
  { id: 'zhouFleet', side: 'allies', kind: 'warship', figures: 30, label: 'Zhou Yu’s fleet', who: 'Zhou Yu and Cheng Pu', tag: [10, 5], keys: [
    { t: 0, x: 42, z: 3, w: 22, d: 11 }, { t: 14, x: 20, z: 3, w: 26, d: 11 }, { t: 20, x: 9, z: 2, wild: 0.4, alive: 0.98 },
    { t: 30, x: 16, z: 10.5, w: 46, d: 3.6, wild: 0, alive: 0.97 }, { t: 66 }, { t: 75, x: 8, z: -2, w: 48, d: 6, wild: 0.2 },
    { t: 83, x: 0, z: -8.5, w: 60, d: 4, alive: 0.94 }, { t: 100, x: -30, z: -9, w: 50, wild: 0 } ] },
  { id: 'fireShips', side: 'allies', kind: 'fireship', figures: 10, label: 'Fire ships', who: 'Huang Gai', tag: [-8, 5], keys: [
    { t: 0, x: 38, z: 9, w: 10, d: 3 }, { t: 14, x: 12, z: 9 }, { t: 30, x: -16, z: 10.8, w: 18, d: 2.4 }, { t: 46 },
    { t: 53, x: -12, z: 2, w: 22, d: 3 }, { t: 60, x: -8, z: -4, w: 26 }, { t: 64, x: -6, z: -7.6, w: 34, d: 2 },
    { t: 67, alive: 0.6 }, { t: 72, alive: 0 } ] },
  { id: 'liuBei', side: 'allies', kind: 'foot', figures: 20, label: 'Liu Bei’s troops', who: 'Liu Bei and Liu Qi', tag: [-1, -1], keys: [
    { t: 0, x: 50, z: 17.2, w: 14, d: 2.6 }, { t: 72 },
    { t: 80, x: 40, z: 3, w: 20, d: 7 }, { t: 86, x: 26, z: -18, w: 22, d: 7 }, { t: 93, x: -4, z: -30, w: 26, d: 8, alive: 0.97 },
    { t: 100, x: -23, z: -37.5, w: 20, d: 6, a: 30 } ] },
];

// The strategy, chapter by chapter, in short lines for someone new to military history: what each commander wanted,
// and why the move worked or failed. It explains the story above and adds nothing to it.
export const STRATEGY = 'Attack with fire';
export const LESSONS = [
  { cao: 'Cross the river and end the war.', allies: 'Stop him on the water, where his northern troops are weak.', why: 'His men are tired, sick and not used to boats.' },
  { cao: 'Sweep the allied fleet aside.', allies: 'Test him, and hold the river.', why: 'He comes off worse and pulls back to the far bank.' },
  { cao: 'Keep the fleet safe while the army rests.', allies: 'Find a way to get close.', why: 'Packed bow to stern, his ships cannot get out of each other’s way.' },
  { cao: 'Welcome an officer who says he is changing sides.', allies: 'Reach the fleet before anyone doubts him.', why: 'The trick wins the last stretch of water. The wind will do the rest.' },
  { cao: 'Save the fleet.', allies: 'One fire, carried from ship to ship.', why: 'Wind behind, ships crowded ahead: the fire has nowhere to stop.' },
  { cao: 'Save the army.', allies: 'Strike while there is panic.', why: 'The fire breaks the army. The attack makes sure it cannot re-form.' },
  { cao: 'Get his men home.', allies: 'Keep him running.', why: 'Mud, hunger and sickness finish what the fire began.' },
];

// Two things changed, one at a time, to show what the plan depended on. A teaching aid, not history.
export const WHAT_IF = {
  wind: { ask: 'What if the wind turned?', cao: 'His fleet is never touched.', allies: 'The fire ships burn short of their target.', why: 'The usual winter wind, from the north-west, blows the fire back. The plan needed the south-east wind.' },
  spread: { ask: 'What if the ships lay apart?', cao: 'Most of his ships slip away.', allies: 'The fire takes only what it touches.', why: 'With water between them, ships can move. The plan needed a crowded target.' },
};
