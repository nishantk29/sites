// Everything on the floor that is in nobody's count: the two camps, trees, the town on its hill, Hannibal with his
// standards behind the centre, a dog in the border, birds, the stones men kick loose, and the javelins in the air.
import { rng, place, poseAt } from '../engine/timeline.js';
import { DO } from './limbs.js';
import { P } from './folk.js';
import { HILL_AT, riverX } from './ground.js';
import { VOLLEYS } from './host.js';
import { chance, clamp, ease } from './stones.js';

const NONE = [0.6, 0.6, 0.6], DUSTS = [[0.89, 0.82, 0.65], [0.81, 0.68, 0.45], [0.85, 0.75, 0.54], [0.6, 0.64, 0.37], [0.95, 0.9, 0.79]];

export function makeScenes(army, cast) {
  const rand = rng(216), by = Object.fromEntries(army.map((u) => [u.id, u])), at = [0, 0];
  // Trees: olives and umbrella pines along the east edge and the river bank, clear of every unit's way.
  const trees = [];
  for (let i = 0; i < 46; i++) {
    const east = i % 2, z = -64 + rand() * 128, x = east ? 61 + rand() * 7.5 : riverX(z) + 7.6 + rand() * 1.6;
    if ((east && (z < -40 || Math.hypot(x - HILL_AT.x, z - HILL_AT.z) < HILL_AT.r + 2)) || (!east && z > 22 && z < 58)) continue;
    trees.push([rand() < 0.38 ? 'pine' : 'olive', x, z, rand() * 6, 0]);
  }
  trees.forEach((tr) => { tr[4] = tr[0] === 'pine' ? 8 + rand() * 4 : 4.6 + rand() * 2.6; });
  // The camps: Rome's leather tents in rows to the north, Hannibal's to the south. Each has its standard and a few men and horses.
  const tents = [];
  for (let i = 0; i < 9; i++) tents.push(['tent', -22 + i * 6.2, -64.6, 0, P.red]);
  for (let i = 0; i < 4; i++) tents.push(['tent', -20 + i * 5.2, -49.5, 1.57, P.red], ['tent', 30 + i * 5.2, -49, 1.57, P.red]);
  for (let i = 0; i < 9; i++) tents.push(['pavilion', -30 + i * 6.6, 65, 0, i % 2 ? P.teal : P.purple]);
  for (let i = 0; i < 3; i++) tents.push(['pavilion', 30 + i * 5.6, 49, 1.57, i % 2 ? P.purple : P.teal]);
  const tufts = [];
  for (let i = 0; i < 420; i++) tufts.push([i % 9 === 0 ? 'poppy' : 'tuft', (rand() - 0.5) * 132, (rand() - 0.5) * 128, rand() * 6, 0.5 + rand() * 0.6]);
  const campers = [];
  for (let i = 0; i < 22; i++) { const north = i % 2, x = north ? -22 + rand() * 50 : -28 + rand() * 74, z = north ? -61 + rand() * 2.5 : 61.5 + rand() * 2; campers.push([i % 5 === 4 ? 'pony' : 'hand', x, z, rand() * 6, north ? P.red : i % 4 ? P.teal : P.purple, chance(i, 2)]); }

  return function scenes(t, clock, state) {
    for (const [kind, x, z, turn, size] of trees) cast.put(kind, x, 0, z, turn, size, DO.stand, 0, 0, NONE, 0, NONE, 0.5);
    for (const [kind, x, z, turn, size] of tufts) if (Math.abs(x - riverX(z)) > 7) cast.put(kind, x, 0, z, turn, size, DO.stand, 0, 0, NONE, 0, NONE, turn / 6);
    for (const [kind, x, z, turn, trim] of tents) cast.put(kind, x, 0, z, turn, 3.4, DO.stand, 0, 0, trim, 0, NONE, 0.5);
    for (const [kind, x, z, turn, cloth, own] of campers) cast.put(kind, x, 0, z, turn, kind === 'pony' ? 1.9 : 1.7, kind === 'pony' ? DO.beast : DO.stand, 0, 0, cloth, 0, kind === 'pony' ? P.bay : NONE, own);
    cast.put('banner', 4, 0, -61, 0, 6, DO.stand, 0, 0, P.red, 0, NONE, 0.2); cast.put('banner', 6, 0, 62, 0, 6, DO.stand, 0, 0, P.purple, 0, NONE, 0.7);
    cast.put('town', HILL_AT.x, 0, HILL_AT.z, 0.3, 13, DO.stand, 0, 0, NONE, 0, NONE, 0.5);
    // Hannibal rode with the centre (Polybius 3.114): a white horse, a purple cloak, two standards beside him.
    const c = poseAt(by.centre.keys, t), back = c.z + c.d / 2 + 2.6 - c.b * 0.85, moved = Math.hypot(c.z - poseAt(by.centre.keys, t - 0.5).z) * 2;
    cast.put('general', c.x + 1, 0, back, Math.PI + Math.sin(clock * 0.3) * 0.15, 2.05, DO.beast, t * 3, clamp(moved), P.purple, 0, P.white, 0.3);
    for (const s of [-1, 1]) { cast.put('banner', c.x + 1 + s * 2.3, 0, back + 0.5, 0, 4.4, DO.stand, 0, 0, s > 0 ? P.purple : P.teal, 0, NONE, 0.4 + s * 0.2); cast.put('gaul', c.x + 1 + s * 2.3, 0, back + 0.95, Math.PI, 1.75, DO.stand, 0, 0, P.purple, 0, P.ochre, 0.5 + s * 0.3); }
    // The dog of the house, set in the border as Roman floors have him, watching.
    cast.put('dog', 26, 0, 77.5, 2.5 + Math.sin(clock * 0.4) * 0.2, 2.6, DO.beast, 0, 0, NONE, 0, NONE, 0.3);
    // Birds turn over the field, and come lower when it is over.
    for (let i = 0; i < 7; i++) { const a = clock * (0.22 + i * 0.02) + i * 2.1, r = 16 + i * 5, low = ease((t - 84) / 10); cast.put('bird', 4 + Math.cos(a) * r, 13 + i * 1.5 - low * (5 + i), -8 + Math.sin(a) * r * 0.8, -a, 0.9, DO.stand, 0, 0, NONE, 0, NONE, chance(i, 4)); }

    // Stones kicked loose: wherever men tread or fight, chips of the floor jump and fall back.
    army.forEach((unit, ui) => {
      const s = state[ui], busy = clamp(s.speed / 1.5) + s.press * 0.8 + (s.wild > 0.3 ? 0.4 : 0), many = Math.min(90, Math.round(unit.figures.length * 0.7 * clamp(busy)));
      for (let i = 0; i < many; i++) {
        const life = (clock * (0.8 + chance(i, ui) * 0.6) + chance(i, ui + 20)) % 1, n = Math.floor(clock * (0.8 + chance(i, ui) * 0.6) + chance(i, ui + 20));
        place(s, chance(i + n * 7, ui), chance(i, n + ui), at);
        const size = (0.09 + chance(i, 3) * 0.09) * (1 - life * 0.4);
        cast.put('chip', at[0] - Math.sin(s.heading) * life * s.speed * 0.5 + (chance(i, n) - 0.5) * life * 1.5, 0.1 + Math.sin(life * Math.PI) * (0.5 + chance(n, i) * 1.3), at[1] - Math.cos(s.heading) * life * s.speed * 0.5, life * 9 + i, size, DO.thing, 0, 0, DUSTS[(i + n) % 5], life * 5, NONE, chance(i, n));
      }
    });
    // Javelins one way and sling stones the other while the skirmishers trade shots; then the legions' javelins.
    const fly = (from, to, x, u, stone) => {
      const z = from + (to - from) * u, y = 1.7 + Math.sin(u * Math.PI) * 3.6, slope = Math.atan2(Math.cos(u * Math.PI) * 3.6 * Math.PI, Math.abs(to - from));
      if (stone) cast.put('chip', x, y, z, u * 20, 0.22, DO.thing, 0, 0, P.grey, u * 9, NONE, 0.5);
      else cast.put('javelin', x, y, z, to > from ? 0 : Math.PI, 1.5, DO.thing, 0, 0, NONE, -(Math.PI / 2 - slope), NONE, 0.5);
    };
    const [s0, s1] = VOLLEYS.skirmish, [p0, p1] = VOLLEYS.pila;
    if (t > s0 && t < s1) { const v = poseAt(by.velites.keys, t), sl = poseAt(by.slingers.keys, t), k = ease((t - s0) / 1.5) * ease((s1 - t) / 1.5); for (let i = 0; i < 46 * k; i++) { const u = (clock * 0.55 + i * 0.137) % 1, x = -26 + ((i * 7.93) % 52); if (i % 2) fly(v.z + 1, sl.z - 7, x, u, false); else fly(sl.z - 5, v.z - 1, x, u, true); } }
    if (t > p0 && t < p1) { const l = poseAt(by.legions.keys, t), front = l.z + l.d / 2; for (let i = 0; i < 40; i++) { const u = (clock * 0.6 + i * 0.173) % 1, x = -24 + ((i * 6.37) % 48); fly(front + 0.5, front + 8, x, u, false); } }
  };
}
