// Score sheets for named board games. Each sheet only describes what an owner counts at the table, and this file does
// the sums. Labels are our own words: no publisher's art, card text or rulebook text. Sources are listed in RULES.md.
//
// A field: { k, label, each (points per one, default 1), per (count this many to score once), check (a yes/no worth
// `check` points), table (points looked up by how many, the last one for that many or more), signed (may be below zero),
// max, tie (not scored, only breaks a tie) }.
// A sheet may add sum(f, seats) for points that are not one field times a number (seats holds everyone's entries, for
// bonuses that compare players), total(f, seats) to work the whole score out itself, team (one score for the table),
// noRank (nobody leads), and line(f) for a second line under a name.

const n = (k, label, extra = {}) => ({ k, label, ...extra });
const yes = (k, label, check) => ({ k, label, check });
const tie = (k, label) => ({ k, label, tie: true });
const look = (k, label, table) => ({ k, label, table });

// Cascadia's habitat bonus compares each largest group with everyone else's.
export function habitatBonus(mine, all) {
  if (all.length === 1) return mine >= 7 ? 2 : 0;
  if (mine <= 0) return 0;
  const top = Math.max(...all);
  const leaders = all.filter((x) => x === top).length;
  if (all.length === 2) return mine === top ? (leaders === 1 ? 2 : 1) : 0;
  if (mine === top) return leaders === 1 ? 3 : leaders === 2 ? 2 : 1;
  const second = Math.max(...all.filter((x) => x < top));
  return leaders === 1 && mine === second && all.filter((x) => x === second).length === 1 ? 1 : 0;
}

const LAND = ['mountain', 'forest', 'prairie', 'wetland', 'river'];
const WILD = ['bear', 'elk', 'salmon', 'hawk', 'fox'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// Coins per star, per territory and per two resources, by how far up the popularity track a player stands (0 to 18).
export const popularityTier = (pop) => (pop >= 13 ? [5, 4, 3] : pop >= 7 ? [4, 3, 2] : [3, 2, 1]);

// The appeal you need before you score: two less for each of the first ten conservation points, then three less for each.
export const appealTarget = (cp) => (cp > 10 ? 124 - 3 * cp : 114 - 2 * cp);

// Science sets: each symbol scores its count squared, each set of all three scores 7 more. A wild symbol goes wherever
// it is worth most, which is found by trying every split.
export function science(a, b, c, wild = 0) {
  let best = 0;
  for (let i = 0; i <= wild; i++) {
    for (let j = 0; j <= wild - i; j++) {
      const s = [a + i, b + j, c + wild - i - j];
      best = Math.max(best, s[0] ** 2 + s[1] ** 2 + s[2] ** 2 + 7 * Math.min(...s));
    }
  }
  return best;
}

export const SHEETS = [
  {
    key: 'agricola', name: 'Agricola', players: [1, 5], note: 'Enter what is on your farm. The points are looked up for you. Five players is the first edition.',
    fields: [
      look('fields', 'Field tiles', [-1, -1, 1, 2, 3, 4]),
      look('pastures', 'Pastures', [-1, 1, 2, 3, 4]),
      look('grain', 'Grain', [-1, 1, 1, 1, 2, 2, 3, 3, 4]),
      look('veg', 'Vegetables', [-1, 1, 2, 3, 4]),
      look('sheep', 'Sheep', [-1, 1, 1, 1, 2, 2, 3, 3, 4]),
      look('boar', 'Wild boar', [-1, 1, 1, 2, 2, 3, 3, 4]),
      look('cattle', 'Cattle', [-1, 1, 2, 2, 3, 3, 4]),
      n('unused', 'Unused farmyard spaces', { each: -1 }),
      n('stables', 'Fenced stables', { max: 4 }),
      n('clay', 'Clay rooms'),
      n('stone', 'Stone rooms', { each: 2 }),
      n('family', 'Family members', { each: 3, max: 5 }),
      n('begging', 'Begging cards', { each: -3 }),
      n('cards', 'Card points and card bonuses', { signed: true }),
      tie('building', 'Building resources left'),
    ],
  },
  {
    key: 'cascadia', name: 'Cascadia', players: [1, 4], note: 'Enter everyone before reading totals: the habitat bonuses compare players.',
    fields: [
      ...WILD.map((w) => n(w, `${cap(w)} points`)),
      ...LAND.map((l) => n(l, `Largest ${l} area, in tiles`)),
      n('nature', 'Unused Nature Tokens'),
    ],
    sum: (f, seats) => LAND.reduce((s, l) => s + habitatBonus(f(l), seats.map((v) => Number(v[l]) || 0)), 0),
    tieFields: ['nature'],
  },
  {
    key: 'catan', name: 'Catan', players: [3, 4], note: 'The first to reach 10 on their own turn wins.', target: 10,
    fields: [
      n('settlements', 'Settlements', { max: 5 }),
      n('cities', 'Cities', { each: 2, max: 4 }),
      yes('road', 'Holds Longest Road', 2),
      yes('army', 'Holds Largest Army', 2),
      n('cards', 'Victory point cards', { max: 5 }),
    ],
  },
  {
    key: 'concordia', name: 'Concordia', players: [2, 5], note: 'Count your cards of each god, then what each one scores.',
    fields: [
      n('wealth', 'Sestertii plus the value of your goods', { each: 0, max: 9999 }),
      yes('vesta', 'Has the Vesta card', 0),
      n('jupiter', 'Jupiter cards', { each: 0 }),
      n('houses', 'Houses in cities that are not brick', { each: 0, max: 15 }),
      n('saturn', 'Saturnus cards', { each: 0 }),
      n('provinces', 'Provinces with your house', { each: 0, max: 12 }),
      n('mercury', 'Mercurius cards', { each: 0 }),
      n('goods', 'Kinds of goods your houses make', { each: 0, max: 5 }),
      n('mars', 'Mars cards', { each: 0 }),
      n('colonists', 'Colonists on the board', { each: 0, max: 6 }),
      n('minerva', 'Points from Minerva cards'),
      yes('bonus', 'Holds the Concordia card', 7),
      tie('magnus', 'Magnus order (higher wins a tie)'),
    ],
    sum: (f) => (f('vesta') ? Math.floor(f('wealth') / 10) : 0) + f('jupiter') * f('houses') + f('saturn') * f('provinces') + f('mercury') * 2 * f('goods') + f('mars') * 2 * f('colonists'),
  },
  {
    key: 'dominion', name: 'Dominion', players: [2, 6], note: 'Empty your deck, hand and discards, then count.',
    fields: [
      n('estates', 'Estates'),
      n('duchies', 'Duchies', { each: 3 }),
      n('provinces', 'Provinces', { each: 6 }),
      n('curses', 'Curses', { each: -1 }),
      n('gardens', 'Gardens', { each: 0 }),
      n('deck', 'Cards in your whole deck', { each: 0 }),
      n('other', 'Other victory points', { signed: true }),
      tie('turns', 'Turns taken (fewer wins)'),
    ],
    sum: (f) => f('gardens') * Math.floor(f('deck') / 10),
    lowTie: ['turns'],
  },
  {
    key: 'dune-imperium', name: 'Dune: Imperium', players: [1, 4], note: 'Reaching 10 points starts the endgame.', target: 10,
    fields: [n('vp', 'Victory points'), tie('spice', 'Spice'), tie('solari', 'Solari'), tie('water', 'Water'), tie('troops', 'Troops in garrison')],
  },
  {
    key: 'gloomhaven', name: 'Gloomhaven', players: [1, 4], note: 'A tracker for each character. The big number is health.', noRank: true,
    fields: [n('health', 'Health'), n('xp', 'Experience', { each: 0 }), n('coins', 'Money tokens', { each: 0 })],
    line: (f) => `${f('xp')} experience, ${f('coins')} money`,
  },
  {
    key: 'great-western-trail', name: 'Great Western Trail', players: [2, 4], note: 'Categories of the first edition.',
    fields: [
      n('dollars', 'Dollars', { per: 5, max: 9999 }),
      n('buildings', 'Your building points'),
      n('stations', 'Station points'),
      n('masters', 'Station master points'),
      n('cattle', 'Cattle card points'),
      n('hazards', 'Hazard tile points'),
      n('objectives', 'Objective card points', { signed: true }),
      n('city', 'City crest points', { signed: true }),
      n('lateWorkers', 'Workers on a 5th or 6th space', { each: 4 }),
      yes('space', 'Cleared the disc space', 3),
      yes('market', 'Holds the job market token', 2),
    ],
  },
  {
    key: 'lost-ruins-of-arnak', name: 'Lost Ruins of Arnak', players: [1, 4],
    fields: [
      n('research', 'Research track points'),
      n('temple', 'Temple tile points'),
      n('idols', 'Idols', { each: 3 }),
      n('slots', 'Points on empty idol slots'),
      n('guardians', 'Guardians overcome', { each: 5 }),
      n('cards', 'Item and artifact points'),
      n('fearCards', 'Fear cards', { each: -1 }),
      n('fearTiles', 'Fear tiles', { each: -2 }),
      tie('temple_order', 'Temple arrival (first gets the highest)'),
      tie('research_score', 'Research score'),
    ],
  },
  {
    key: 'root', name: 'Root', players: [2, 4], note: 'First to 30 wins. A player who turns to a dominance card leaves the points track.', target: 30,
    fields: [n('vp', 'Victory points')],
  },
  {
    key: 'spirit-island', name: 'Spirit Island', players: [1, 4], note: 'One score for the whole table.', team: 'The table', noRank: true,
    fields: [
      yes('won', 'We won', 0),
      n('difficulty', 'Difficulty', { each: 0 }),
      n('left', 'Invader cards left in the deck (if won)', { each: 0 }),
      n('used', 'Invader cards out of the deck (if lost)', { each: 0 }),
      n('dahan', 'Dahan alive', { each: 0 }),
      n('blight', 'Blight on the island', { each: 0 }),
    ],
    total: (f, seats, players) => (f('won') ? 5 * f('difficulty') + 10 + 2 * f('left') : 2 * f('difficulty') + f('used'))
      + Math.floor(f('dahan') / players) - Math.floor(f('blight') / players),
  },
  {
    key: 'castles-of-burgundy', name: 'The Castles of Burgundy', players: [2, 4],
    fields: [
      n('track', 'Points already on the track'),
      n('goods', 'Unsold goods tiles'),
      n('silver', 'Silverlings'),
      n('workers', 'Worker tiles', { per: 2 }),
      n('yellow', 'Yellow tile points'),
      tie('empty', 'Empty estate spaces (fewer wins)'),
    ],
    lowTie: ['empty'],
  },
  {
    key: 'seven-wonders', name: '7 Wonders', players: [2, 7],
    fields: [
      n('military', 'Military tokens, added up', { signed: true }),
      n('coins', 'Coins held', { per: 3 }),
      n('wonder', 'Wonder stage points'),
      n('civic', 'Blue card points'),
      n('tablets', 'Tablet symbols', { each: 0 }),
      n('compasses', 'Compass symbols', { each: 0 }),
      n('gears', 'Gear symbols', { each: 0 }),
      n('wild', 'Wild science symbols', { each: 0 }),
      n('trade', 'Yellow card points'),
      n('guilds', 'Guild points'),
    ],
    sum: (f) => science(f('tablets'), f('compasses'), f('gears'), f('wild')),
    // A tie is broken by coins, which are already on the sheet.
    tieFields: ['coins'],
  },
  {
    key: 'ark-nova', name: 'Ark Nova', players: [1, 4], note: 'Below zero is normal. Newer boards read 100 higher, with the same winner.',
    fields: [
      n('appeal', 'Appeal, after end cards'),
      n('conservation', 'Conservation points'),
      tie('projects', 'Conservation projects supported'),
    ],
    total: (f) => f('appeal') - appealTarget(f('conservation')),
  },
  {
    key: 'carcassonne', name: 'Carcassonne', players: [2, 6], note: 'Add features as you finish them, or all at the end.',
    fields: [
      n('road', 'Road tiles, finished or not'),
      n('cityDone', 'Tiles in finished cities', { each: 2 }),
      n('shieldDone', 'Shields in finished cities', { each: 2 }),
      n('cityOpen', 'Tiles in unfinished cities'),
      n('shieldOpen', 'Shields in unfinished cities'),
      n('abbeyDone', 'Finished monasteries', { each: 9 }),
      n('abbeyOpen', 'Tiles in and round unfinished monasteries'),
      n('farm', 'Finished cities beside your farms', { each: 3 }),
    ],
  },
  {
    key: 'everdell', name: 'Everdell', players: [1, 4],
    fields: [
      n('cards', 'Points printed on your city cards'),
      n('tokens', 'Point tokens'),
      n('bonus', 'Purple card bonuses'),
      n('journey', 'Journey points'),
      n('events', 'Event points'),
      tie('eventCount', 'Events achieved'),
      tie('spare', 'Resources left over'),
    ],
  },
  {
    key: 'scythe', name: 'Scythe', players: [1, 5], note: 'Totals are in coins.',
    fields: [
      n('coins', 'Coins in hand, with end-game coins'),
      n('popularity', 'Popularity (0 to 18)', { each: 0, max: 18 }),
      n('stars', 'Stars placed', { each: 0 }),
      n('land', 'Territories held, not home base', { each: 0 }),
      yes('factory', 'Holds the Factory', 0),
      n('resources', 'Resources held', { each: 0 }),
      n('building', 'Coins from the building bonus'),
      tie('units', 'Workers, mechs and buildings'),
      tie('power', 'Power'),
    ],
    sum: (f) => {
      const [star, land, pair] = popularityTier(f('popularity'));
      // The Factory is already one of the territories counted, and it is worth three.
      return star * f('stars') + land * (f('land') + 2 * f('factory')) + pair * Math.floor(f('resources') / 2);
    },
    tieFields: ['units', 'power', 'popularity', 'resources', 'land', 'stars'],
  },
  {
    key: 'splendor', name: 'Splendor', players: [2, 4], note: 'The round is played out once someone reaches 15.', target: 15, lowTie: ['bought'],
    fields: [
      n('cards', 'Points on your development cards'),
      n('nobles', 'Nobles', { each: 3 }),
      tie('bought', 'Development cards bought'),
    ],
  },
  {
    key: 'terraforming-mars', name: 'Terraforming Mars', players: [1, 5],
    fields: [
      n('rating', 'Terraform rating'),
      n('first', 'Awards won', { each: 5 }),
      n('second', 'Awards come second (not with 2 players)', { each: 2 }),
      n('milestones', 'Milestones claimed', { each: 5 }),
      n('greenery', 'Greenery tiles'),
      n('cities', 'Greeneries next to your cities'),
      n('cards', 'Card points', { signed: true }),
      tie('money', 'MegaCredits left'),
    ],
  },
  {
    key: 'ticket-to-ride', name: 'Ticket to Ride', players: [2, 5], note: 'These values are for the original United States map.',
    fields: [
      n('r1', 'Routes of 1 train'),
      n('r2', 'Routes of 2 trains', { each: 2 }),
      n('r3', 'Routes of 3 trains', { each: 4 }),
      n('r4', 'Routes of 4 trains', { each: 7 }),
      n('r5', 'Routes of 5 trains', { each: 10 }),
      n('r6', 'Routes of 6 trains', { each: 15 }),
      n('made', 'Points from tickets completed'),
      n('missed', 'Points from tickets missed', { each: -1 }),
      yes('longest', 'Longest path (ties all get it)', 10),
      tie('tickets', 'Tickets completed'),
    ],
    tieFields: ['tickets', 'longest'],
  },
  {
    key: 'wingspan', name: 'Wingspan', players: [1, 5],
    fields: [
      n('birds', 'Points on your bird cards'),
      n('bonus', 'Bonus card points'),
      n('goals', 'End of round goal points'),
      n('eggs', 'Eggs on birds'),
      n('cached', 'Food cached on birds'),
      n('tucked', 'Cards tucked under birds'),
      tie('food', 'Unused food tokens'),
    ],
  },
].sort((a, b) => a.name.replace(/^The /, '').localeCompare(b.name.replace(/^The /, ''), 'en', { numeric: true }));

export const sheet = (key) => SHEETS.find((s) => s.key === key) ?? null;

// seats: everyone's entries, this player's included. players: how many are at the table.
export function sheetTotal(key, values, seats = [values], players = seats.length) {
  const s = sheet(key);
  if (!s) return 0;
  const f = (k) => Number(values[k]) || 0;
  if (s.total) return s.total(f, seats, players);
  let sum = s.sum ? s.sum(f, seats, players) : 0;
  for (const x of s.fields) {
    if (x.tie) continue;
    if (x.check !== undefined) sum += f(x.k) ? x.check : 0;
    else if (x.table) sum += x.table[Math.min(Math.max(0, f(x.k)), x.table.length - 1)];
    else sum += Math.floor(f(x.k) / (x.per ?? 1)) * (x.each ?? 1);
  }
  return sum;
}

// Tie-break numbers for standings(): higher is better, so a "fewer wins" field is turned over.
export function sheetTies(key, values) {
  const s = sheet(key);
  if (!s) return [];
  const keys = s.tieFields ?? s.fields.filter((x) => x.tie).map((x) => x.k);
  return keys.map((k) => (s.lowTie?.includes(k) ? -1 : 1) * (Number(values[k]) || 0));
}
