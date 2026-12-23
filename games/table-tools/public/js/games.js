// Score sheets for named board games. Each sheet only describes what an owner counts at the table, and this file does
// the sums. Labels are our own words: no publisher's art, card text or rulebook text. Sources are listed in RULES.md.
//
// A field: { k, label, each (points per one, default 1), per (count this many to score once), check (a yes/no worth
// `check` points), signed (may be below zero), tie (not scored, only breaks a tie) }.
// A sheet may add sum(f, values) for the points that are not one field times a number.

const n = (k, label, extra = {}) => ({ k, label, ...extra });
const yes = (k, label, check) => ({ k, label, check });
const tie = (k, label) => ({ k, label, tie: true });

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
    key: 'ark-nova', name: 'Ark Nova', players: [1, 4], note: 'Below zero is normal. Highest wins.',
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
    key: 'scythe', name: 'Scythe', players: [1, 7], note: 'Totals are in coins.',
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
].sort((a, b) => a.name.localeCompare(b.name, 'en'));

export const sheet = (key) => SHEETS.find((s) => s.key === key) ?? null;

export function sheetTotal(key, values) {
  const s = sheet(key);
  if (!s) return 0;
  const f = (k) => Number(values[k]) || 0;
  if (s.total) return s.total(f);
  let sum = s.sum ? s.sum(f) : 0;
  for (const x of s.fields) {
    if (x.tie) continue;
    if (x.check !== undefined) sum += f(x.k) ? x.check : 0;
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
