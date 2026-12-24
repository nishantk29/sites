// The patterns of the three baskets, stitch by stitch. A basket is coiled from the middle out, so each pattern is a table
// of rings: how far out, how far round, and which dyed grass is used there.
export const GRASS = { straw: 0, white: 1, red: 2, green: 3, gold: 4, violet: 5, black: 6, brown: 7, pink: 8, teal: 9 };
const { straw, white, red, green, gold, violet, black, pink, teal } = GRASS;

/** A fighter with a round shield and a spear, as a basket maker would count it out. */
const FIGHTER = ['...HH....S', '..HHHH...S', '..HHHH...S', '...HH....S', '.CCWWWHHHS', 'CCCCWWWW.S', 'CGGCWWW..S', 'CGGCWWW..S', 'CCCCWWW..S', '.CCWWWWW.S', '..HH.HH..S', '..HH.HH..S', '.HHH.HHH.S'].reverse();
const LEGEND = { H: black, C: white, S: black };

const beat = (turn, repeats, cells) => Math.floor(((turn * repeats) % 1) * cells);
/** Teeth that climb over `rows` rings; true inside a tooth. */
const teeth = (row, rows, turn, repeats) => Math.abs(((turn * repeats) % 1) - 0.5) * 2 < 1 - (row + 0.5) / rows;

export const BASKETS = [
  { coat: green, boss: red, field: gold, hills: [red, violet], rim: [red, black] },
  { coat: violet, boss: red, field: straw, hills: [red, teal], rim: [green, black] },
  { coat: red, boss: violet, field: straw, hills: [pink, violet], rim: [violet, gold] },
];
export const RINGS = 40;

/** The grass at a ring and a turn (0 to 1) of one basket. */
export function grass(which, ring, turn) {
  const { coat, boss, field, hills, rim } = BASKETS[which];
  if (ring < 1) return red;
  // The column in the middle: pale, in ranks, and alone.
  if (ring < 6) return teeth(ring - 1, 5, turn, 8) ? white : black;
  if (ring < 7) return red;
  if (ring < 10) return (beat(turn, 16, 2) + (ring - 7)) % 2 ? white : violet;
  if (ring < 11) return black; if (ring < 12) return coat;
  // Those who close round it.
  if (ring < 26) { if (ring === 25) return field; const mark = FIGHTER[ring - 12][beat(turn, 10, 10)]; return mark === '.' ? field : mark === 'W' ? coat : mark === 'G' ? boss : LEGEND[mark]; }
  if (ring < 27) return coat; if (ring < 28) return black;
  // The mountains, one range behind another.
  if (ring < 35) return teeth(ring - 28, 7, turn, 26) ? (teeth(ring - 28, 4, turn, 26) ? gold : hills[0]) : teeth(ring - 28, 9, turn + 1 / 52, 26) ? hills[1] : straw;
  if (ring < 36) return black; if (ring < 38) return rim[(beat(turn, 40, 2) + ring) % 2];
  return rim[0];
}
