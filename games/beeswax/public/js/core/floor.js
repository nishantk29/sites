// Turns a floor written as rows of characters into the plan the rules and the pictures share.
//   #  wall or showcase        .  floor to polish          1-4  where the cleaners start
//   A armour  B bust  M moths  S skeleton  C cat  W wax pot  G visitors (all start on floor)
//   s  dust sheet   l  lamp switch   k  lost property   v  vase on a stand (solid until you smash it)
//   a b  doors that take turns to open   m  mirror (solid to cleaners, open to exhibits)   5-9  lifts, in pairs
// Rows are the same length. A floor cell on the outer edge leads to the cell opposite it.
export const RIGHT = 0, DOWN = 1, LEFT = 2, UP = 3;
export const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
export const back = (d) => (d + 2) % 4;
export const WALL = 0, LANE = 1, DOOR_A = 2, DOOR_B = 3, VASE = 4, MIRROR = 5;
export const KINDS = { A: 'armour', B: 'bust', M: 'moths', S: 'skeleton', C: 'cat', W: 'wax', G: 'guest' };

export function plan(def) {
  const rows = def.map, h = rows.length, w = rows[0].length;
  const f = { ...def, w, h, cell: new Uint8Array(w * h), lift: new Int16Array(w * h).fill(-1), starts: [], exhibits: [], sheets: [], lamps: [], vases: [], doors: [], mirrors: [], lost: -1 };
  const pairs = {}, starts = {};
  rows.forEach((row, y) => {
    if (row.length !== w) throw new Error(`${def.id}: row ${y} is ${row.length} wide, not ${w}`);
    [...row].forEach((c, x) => {
      const i = y * w + x;
      if (c === '#') return;
      f.cell[i] = c === 'a' ? DOOR_A : c === 'b' ? DOOR_B : c === 'v' ? VASE : c === 'm' ? MIRROR : LANE;
      if (c === 'a' || c === 'b') f.doors.push(i);
      else if (c === 'v') f.vases.push(i);
      else if (c === 'm') f.mirrors.push(i);
      else if (c === 's') f.sheets.push(i);
      else if (c === 'l') f.lamps.push(i);
      else if (c === 'k') f.lost = i;
      else if (c >= '1' && c <= '4') starts[c] = i;
      else if (c >= '5' && c <= '9') (pairs[c] ||= []).push(i);
      else if (KINDS[c]) f.exhibits.push({ kind: KINDS[c], at: i });
      else if (c !== '.') throw new Error(`${def.id}: unknown mark ${c}`);
    });
  });
  for (const [c, p] of Object.entries(pairs)) {
    if (p.length !== 2) throw new Error(`${def.id}: lift ${c} needs two ends`);
    f.lift[p[0]] = p[1]; f.lift[p[1]] = p[0];
  }
  f.starts = Object.keys(starts).sort().map((k) => starts[k]);
  f.polish = [...f.cell.keys()].filter((i) => f.cell[i] === LANE || f.cell[i] === DOOR_A || f.cell[i] === DOOR_B);
  return f;
}

// The cell one step from i, going round the edge of the map if there is floor on the other side.
export function beside(f, i, d) {
  const x = (i % f.w + DX[d] + f.w) % f.w, y = (Math.floor(i / f.w) + DY[d] + f.h) % f.h;
  return y * f.w + x;
}
