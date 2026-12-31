// The ten battles, in order of date. `ready` opens the battle on the home page; flip only your own line.
// `art` is the style the owner chose or that is proposed.
export const BATTLES = [
  { slug: 'cannae', name: 'Cannae', year: '216 BC', place: 'Italy', art: 'Roman floor mosaic', ready: true },
  { slug: 'red-cliffs', name: 'Red Cliffs', year: '208', place: 'China', art: 'Night fire in lacquer colours', ready: true },
  { slug: 'agincourt', name: 'Agincourt', year: '1415', place: 'France', art: 'Illuminated manuscript', ready: true },
  { slug: 'panipat', name: 'First Panipat', year: '1526', place: 'India', art: 'Mughal miniature', ready: true },
  { slug: 'malta', name: 'Siege of Malta', year: '1565', place: 'Malta', art: 'Painted siege frescoes', ready: true },
  { slug: 'austerlitz', name: 'Austerlitz', year: '1805', place: 'Moravia', art: 'Surveyor’s watercolour', ready: true },
  { slug: 'ayacucho', name: 'Ayacucho', year: '1824', place: 'Peru', art: 'Carved Huamanga stone', ready: true },
  { slug: 'gettysburg', name: 'Gettysburg', year: '1863', place: 'United States', art: 'Hand-coloured lithograph', ready: true },
  { slug: 'adwa', name: 'Adwa', year: '1896', place: 'Ethiopia', art: 'Ethiopian painting', ready: true },
  { slug: 'midway', name: 'Midway', year: '1942', place: 'Pacific Ocean', art: 'Japanese colour woodblock', ready: true },
];

// Battles told as a story, one line at a time (engine/story.js; NOTES.md, "A battle told as a story"). The others still have the older
// page, with a step's words beside the picture, and move here one by one.
export const TOLD = ['cannae'];

// Where and when, for the home page's map and its filters. Kept apart from the list above so that a battle's thread
// and the home page never edit the same line. label: which side of its dot a battle's name sits on the map.
// The move that decided each battle, so that the home page can be searched by strategy as well as by name. Each line
// is written for someone new to military history.
export const PLANS = [['surround', 'Surround them'], ['fire', 'Attack with fire'], ['ground', 'Use the ground'], ['hold', 'Hold out'], ['trap', 'Set a trap'], ['divide', 'Catch them divided']];
export const PLAN = {
  cannae: ['surround', 'Hannibal let his middle fall back, then closed both wings around the Romans.'],
  'red-cliffs': ['fire', 'Burning ships, sent on the wind into a fleet packed close.'],
  agincourt: ['ground', 'A narrow, muddy field where a bigger army could not use its numbers.'],
  panipat: ['surround', 'Carts and guns held the front while horsemen rode round both ends.'],
  malta: ['hold', 'A small garrison behind walls held on until help arrived.'],
  austerlitz: ['trap', 'Napoleon looked weak on one side, then struck the middle his enemy had left thin.'],
  ayacucho: ['ground', 'An army coming down a slope was struck before it could form up.'],
  gettysburg: ['ground', 'One side held the hills and made the other attack across open fields.'],
  adwa: ['divide', 'Columns that lost touch were each met by far more men.'],
  midway: ['trap', 'Broken codes told the Americans where to lie in wait.'],
};

// What each battle's picture on the home page is made of: a craft of its own place, or of the people who fought there.
export const CRAFT = {
  cannae: 'floor stones', 'red-cliffs': 'lacquer and gold', agincourt: 'wool on linen', panipat: 'enamel and gold', malta: 'inlaid marble',
  austerlitz: 'cut glass', ayacucho: 'woven cloth', gettysburg: 'pieced cotton', adwa: 'coiled grass', midway: 'a plotting table',
};

export const ERAS = [['ancient', 'Ancient world'], ['early', '1400 to 1600'], ['c19', 'The 1800s'], ['c20', 'The 1900s']];
export const REGIONS = [
  // box: west, north, east, south (degrees; east of 180 keeps counting up, so the Pacific is one piece)
  ['europe', 'Europe', [-12, 60, 42, 32]],
  ['asia', 'Asia', [62, 50, 134, 8]],
  ['africa', 'Africa', [-20, 38, 56, -36]],
  ['americas', 'The Americas', [-128, 56, -32, -40]],
  ['pacific', 'The Pacific', [128, 56, 232, -12]],
];
export const WHERE = {
  cannae: { era: 'ancient', region: 'europe', lon: 16.15, lat: 41.3 },
  'red-cliffs': { era: 'ancient', region: 'asia', lon: 113.9, lat: 29.7, label: 'above' },
  agincourt: { era: 'early', region: 'europe', lon: 2.14, lat: 50.46, label: 'above' },
  panipat: { era: 'early', region: 'asia', lon: 76.97, lat: 29.39 },
  malta: { era: 'early', region: 'europe', lon: 14.5, lat: 35.9 },
  austerlitz: { era: 'c19', region: 'europe', lon: 16.87, lat: 49.15 },
  ayacucho: { era: 'c19', region: 'americas', lon: -74.2, lat: -13.2 },
  gettysburg: { era: 'c19', region: 'americas', lon: -77.23, lat: 39.83 },
  adwa: { era: 'c19', region: 'africa', lon: 38.9, lat: 14.17, label: 'left' },
  midway: { era: 'c20', region: 'pacific', lon: -177.37, lat: 28.2 },
};

// The moment each battle's still picture is taken at for the home page, as a share of its length (test/e2e/stills.mjs).
// A battle without a line here is taken at 0.6.
export const STILL_AT = { cannae: 0.62, 'red-cliffs': 0.66, ayacucho: 0.4, midway: 0.52 };

// Short pieces on how things worked. `ready` opens one on the home page, as for a battle.
export const PIECES = [
  { slug: 'legion', name: 'How a Roman legion fought' },
  { slug: 'trebuchet', name: 'How a trebuchet threw a stone' },
];
