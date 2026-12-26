// The armies: where each man of battle.js stands at a moment and what he is doing there. Everything comes from the unit's
// own keys: its speed (a unit that stands does not walk), how wild the fight is, how many are left, and who has fallen.
import { place, poseAt } from '../engine/timeline.js';
import { ground, heightAt, keepTo } from './harbour.js';
import { RUINS, TOPS, stands } from './works.js';
import { DO, stepTable, stepsAt } from './limbs.js';
import { BRAND } from './beasts.js';
import { nightAt, ruinAt } from './battle.js';
import { ROWS } from './vessels.js';
import { clamp, ease, set } from './tools.js';

export const TALL = 1.3, GALLEY = 5, BOAT = 2.1, LIES = 16; // the fallen are taken away after some days (seconds here)
// One in three of the Order's men carries a gun, on the wall, in a boat or lying dead.
const kindOf = (u, f) => (u.kind === 'garrison' && f.luck < 0.36 ? 'shooter' : KIND[u.kind] || 'volunteer');
const COATS = {
  janissaries: set('#3f6f96', '#487ba1', '#356085', '#5c8aa8'), sipahis: set('#5f8049', '#6d8d50', '#4f6f44', '#c9963c', '#7c9455'),
  volunteers: set('#e2d3b0', '#d3bf95', '#efe3c4', '#cdb88e'), sick: set('#e2d3b0', '#c9b48b'), dragut: set('#7d4b56', '#8b4f5e', '#6b4152'),
  hasan: set('#7d4b56', '#8f5263', '#6b4152'), boats: set('#7d4b56', '#6b4152', '#5f8049'), tenBoats: set('#3f6f96', '#356085'),
  order: set('#ad3d2b', '#b8432f', '#98352a', '#443a38'), shore: set('#e4d6b5', '#cdb88e', '#d9c08d'), mdina: set('#ad3d2b', '#98352a'),
};
const SECOND = { foot: set('#c9a24e', '#a6452f', '#cf9b41'), volunteer: set('#a6452f', '#8a5a3c', '#c9a24e'), garrison: set('#9aa1a3', '#7f868a'), militia: set('#a6452f', '#8a5a3c'), rider: set('#7a5238', '#5b3c2c', '#a07d55') };
const HULL = set('#5b7c93', '#3f6178', '#6b8a96', '#4c7a78'), PENNANT = set('#cf9b41', '#c9a24e', '#52738a'); // the fleet flies the page key's blue and gold
const KIND = { janissary: 'janissary', foot: 'sipahi', volunteer: 'volunteer', corsair: 'corsair', garrison: 'garrison', militia: 'militia' };

// The assaults: who storms which wall, when, and where their ladders stand (along that wall, by share of its length).
export const ASSAULTS = [
  { from: 90, to: 99, wall: 'michael', ladders: [0.36, 0.44, 0.84, 0.92], units: ['hasan', 'sipahis'] },
  { from: 110, to: 115.5, wall: 'michael', ladders: [0.34, 0.4, 0.46, 0.82, 0.9], units: ['janissaries', 'sipahis'] },
  { from: 110, to: 115.5, wall: 'castile', ladders: [0.42, 0.5], units: ['volunteers'] },
  { from: 123.4, to: 131, wall: 'castile', ladders: [0.2, 0.52, 0.62], units: ['janissaries', 'volunteers'] },
];
export const assaultOn = (t, id) => ASSAULTS.find((a) => t > a.from && t < a.to && (!id || a.units.includes(id) || a.wall === id));
export const rungs = (a) => a.ladders.map((u) => TOPS[a.wall][Math.min(TOPS[a.wall].length - 1, Math.floor(u * TOPS[a.wall].length))]);
/** How high the top of a wall stands here now. */
export const topNow = (p, t) => p.base + (p.top - p.base) * stands(p.group, p.x, p.z, ruinAt(RUINS[p.group], t));

// Which walls each garrison mans.
const POSTS = { elmo: ['elmo'], crossing: ['elmo'], birgu: ['birguLand', 'castile', 'birguLand', 'castile', 'bay'], senglea: ['michael', 'michael', 'spur'] };
const GUARDS = {};
for (const id in POSTS) { const lists = POSTS[id]; GUARDS[id] = (i) => { const list = TOPS[lists[i % lists.length]], n = Math.floor(i / lists.length); return list[(n * 5 + (i % lists.length) * 2) % list.length]; }; }

// A boat on the water with the people in it: a single small drawing far off, and near by an open boat with a man on each bench.
// load: who stands in it besides (kind and coats), or nothing.
const LINEN = set('#e4d6b5', '#cdb88e', '#efe3c4'), LOAD = { boats: ['volunteer', 'corsair', 'sipahi'], tenBoats: ['janissary'] };
export function afloat(cast, x, y, z, turn, size, how, load, seed) {
  if (!cast.close(x, z, 30)) { cast.prop(load ? 'boat' : 'skiff', x, y, z, turn, size, how); return; }
  cast.prop('hull', x, y, z, turn, size, how);
  const s = Math.sin(turn), c = Math.cos(turn), grow = size / BOAT, at = (kind, across, along, face, what, beat, gait, a, b, own, up) => cast.man(kind, x + (across * c - along * s) * size, y + up * size, z + (across * s + along * c) * size, turn + face, TALL * 0.96 * grow, what, beat, gait, { a, b, own, fall: 0 });
  // The men at the oars sit with their backs to the way they go, and lean as the blades do.
  ROWS.forEach((k, i) => at('hand', 0, k + 0.1, Math.PI, DO.sit, how.phase + 0.6, how.stride, LINEN[(seed + i) % 3 | 0], LINEN[i], (seed * 0.31 + i * 0.37) % 1, -0.02));
  if (load) for (const [i, [across, along]] of [[0.0, -0.4], [0.075, -0.24], [-0.08, -0.06], [0.08, 0.02], [-0.075, 0.24], [0.06, 0.29], [0, 0.5]].entries()) at(load.kinds[i % load.kinds.length], across, along, (i % 3 - 1) * 0.2, DO.stand, how.phase * 0.2 + i, 0, load.a[i % load.a.length], load.b[i % load.b.length], (seed * 0.17 + i * 0.29) % 1, 0.035);
}

export function makeCrowd(army, cast) {
  const steps = new Map(army.map((u) => [u.id, stepTable(poseAt, u.keys, -1, 170)]));
  const spot = [0, 0], ahead = [0, 0], behind = [0, 0], kept = [0, 0], pace = { beat: 0, speed: 0 };
  // The way a man faces who moves at vx, vz: the way he walks, or standing still, the front.
  const facing = (pose, f, vx, vz, go, sway) => { const turn = (pose.a * Math.PI) / 180 + (f.jx + f.jz) * sway * (1 - go * 0.6), way = Math.atan2(vx, -vz); return turn + Math.atan2(Math.sin(way - turn), Math.cos(way - turn)) * go; };
  const goes = (speed) => ease((speed - 0.25) / 0.9), looseIn = (pose) => 0.6 + pose.wild * 1.1;
  // Of the men who storm a wall one in five goes to the ladders: how far he is on his way there, 0 to 1.
  const toLadder = (storm, f, t) => (storm && f.luck < 0.2 ? ease((t - storm.from - 0.3 - f.jx * 0.6) / 1.7) * (1 - ease((t - storm.to + 1.7) / 1.6)) : 0);
  for (const u of army) for (const f of u.figures) { f.lies = null; f.faced = 0; f.sank = false; f.ladder = null; } // every man of one shape, which is quicker to read
  // Each goes to one of the two ladders nearest to him.
  for (const storm of ASSAULTS) for (const id of storm.units) { const u = army.find((one) => one.id === id); if (!u) continue; const pose = poseAt(u.keys, (storm.from + storm.to) / 2), marks = rungs(storm); u.figures.forEach((f, i) => { if (f.luck >= 0.2) return; place(pose, f.u, f.v, spot); const far = (p) => Math.hypot(p.x - spot[0], p.z - spot[1]); (f.ladder ??= {})[storm.from] = [...marks].sort((a, b) => far(a) - far(b))[i % 2]; }); }
  const swims = (f, t) => (f.luck < 0.45 ? ease((t - 90.4 - f.jz * 0.8) / 1.5) * (1 - ease((t - 98.6 - f.jz * 0.8) / 1.5)) : 0);
  // Where each man fell, and which way he faced, worked out once: he stays there when his unit moves on.
  for (const u of army) u.figures.forEach((f, i) => {
    if (f.falls > 1e6) return; const at = f.falls - 0.01, pose = poseAt(u.keys, at), storm = assaultOn(at, u.id), loose = u.kind === 'boat' || u.kind === 'galley' ? 1 : looseIn(pose);
    place(pose, f.u, f.v, spot); f.lies = [spot[0] + f.jx * loose, spot[1] + f.jz * loose];
    place(poseAt(u.keys, at - 0.2), f.u, f.v, behind); const vx = (spot[0] - behind[0]) / 0.2, vz = (spot[1] - behind[1]) / 0.2; f.faced = facing(pose, f, vx, vz, goes(Math.hypot(vx, vz)), 0.45);
    if (toLadder(storm, f, at) > 0.5) { const p = f.ladder[storm.from]; f.lies = [p.x + p.nx * (1.9 + f.jz * 0.6), p.z + p.nz * (1.9 + f.jz * 0.6)]; f.faced = Math.atan2(-p.nx, p.nz); }
    if (u.kind === 'militia') f.sank = swims(f, at) > 0.5;
  });

  function ship(u, f, i, x, z, turn, speed, dead, grow, t, clock) {
    const sink = dead < 0 ? 0 : clamp(dead / 2.4); if (sink >= 1) return;
    const under = t < 15 ? 1 : ease((speed - 0.4) / 1.6), open = t < 15 ? 1 : ease((x - 26) / 10), size = GALLEY * (0.94 + f.luck * 0.12) * grow, bob = Math.sin(clock * 0.9 + f.phase);
    cast.prop(cast.close(x, z, 60) ? 'galley' : 'galleyFar', x, bob * 0.05 - sink, z, turn, size, { tilt: bob * 0.018, phase: clock * 3 + (i % 5) * 0.18, stride: under, a: HULL[i % 4], b: PENNANT[i % 3], extra: open });
    if (under > 0.2) cast.prop('wake', x, 0.05, z, turn, size * (0.6 + under * 0.4), { phase: f.phase });
  }
  function craft(u, f, i, x, z, turn, speed, dead, grow, t, clock) {
    const wet = ground(x, z) < 0.4, sink = dead < 0 ? 0 : clamp(dead / 3), night = nightAt(t);
    if (sink < 1) {
      const y = wet ? Math.sin(clock * 1.1 + f.phase) * 0.05 : heightAt(x, z) + 0.14, coat = COATS[u.id][i % COATS[u.id].length], go = ease((speed - 0.3) / 1);
      const how = { tilt: sink * 0.75, phase: clock * 4 + f.phase * 0.2, stride: wet ? Math.max(0.35, go) : 0, a: coat, b: SECOND.foot[i % 3] };
      if (wet && !sink) afloat(cast, x, y, z, turn, BOAT * grow, how, u.id === 'boats' && t < 87 ? null : { kinds: LOAD[u.id], a: COATS[u.id], b: SECOND.foot }, i + 1); // the soldiers climb in once a boat has been launched
      else cast.prop('hull', x, y - sink * 1.3, z, turn + sink * 0.8, BOAT * (wet ? 1 : 1.3) * grow, how);
      if (wet && go > 0.2 && !sink) cast.prop('wake', x, 0.05, z, turn, BOAT * 0.9, { phase: f.phase });
      if (!wet && dead < 0) { // hauled overland on rollers by gangs of men, with torches at night
        const fx = Math.sin(turn), fz = -Math.cos(turn); stepsAt(steps.get(u.id), t, pace);
        for (const o of [-0.7, 0, 0.7]) cast.prop('roller', x + fx * o, heightAt(x + fx * o, z + fz * o) + 0.02, z + fz * o, turn, 1);
        for (let k = 0; k < 4; k++) { const d = 2.2 + (k >> 1) * 0.8, s = k % 2 ? 0.42 : -0.42, hx = x + fx * d - fz * s, hz = z + fz * d + fx * s; cast.man(k % 2 ? 'hand' : 'volunteer', hx, heightAt(hx, hz), hz, turn, TALL * 0.97, DO.haul, pace.beat + k * 1.3 + f.phase, go, { a: COATS.sick[k % 2], b: SECOND.volunteer[k % 3], own: (f.luck + k * 0.21) % 1 }); }
        cast.prop('rope', x + fx * 1.1, y + 0.45, z + fz * 1.1, turn, 2.4);
        if (i % 5 === 0) { const hx = x + fz * 1.2, hz = z - fx * 1.2, y1 = heightAt(hx, hz); cast.man('volunteer', hx, y1, hz, turn, TALL, DO.cheer, clock * 1.5 + i, go, { a: COATS.sick[0], b: SECOND.volunteer[0], own: 0.2 }); if (night > 0.05) cast.torch(hx + 0.3, y1 + TALL * 1.25, hz, 0.3, i, night * 0.62); }
      }
    }
    if (dead >= 0 && dead < 13) { // spray, planks, men in the water
      for (let p = 0; p < 7; p++) { const v = dead / (1.2 + (p % 4) * 0.25), a = p * 2.4; cast.puff(x + Math.cos(a) * v * (0.5 + (p % 3) * 0.5), 0.2 + (4.6 + (p % 4) * 1.1) * v * (1 - v), z + Math.sin(a) * v * (0.5 + (p % 3) * 0.5), 0.22 + v * 0.3, v * 0.9, f.phase + p, 'spray'); }
      const out = 1 - ease((dead - 11) / 2);
      for (let p = 0; p < 4; p++) { const a = p * 1.7 + f.phase, r = 0.5 + Math.min(dead, 4) * 0.24; cast.man('swimmer', x + Math.cos(a) * r, -0.72 * TALL - (1 - out) * 0.5 + Math.sin(clock * 2 + p) * 0.05, z + Math.sin(a) * r, a, TALL, p % 2 ? DO.cheer : DO.fight, clock * 5 + p * 2, 0, { a: COATS.tenBoats[p % 2], b: SECOND.foot[0], own: (p * 0.37 + f.luck) % 1 }); }
      cast.prop('slab', x + 0.6, 0.02, z - 0.5, f.phase, 0.7 * out, {}); cast.prop('roller', x - 0.8, -0.05, z + 0.3, f.phase * 2, 0.9 * out, {});
    }
  }

  return function people(t, clock) {
    const stormed = ASSAULTS.filter((a) => t > a.from - 0.6 && t < a.to + 0.8).map((a) => TOPS[a.wall][0].group);
    for (const [ui, u] of army.entries()) {
      const span = u.show ? u.show.find(([a, b]) => t >= a && t <= b) : [-1, 1e3], gone = !span;
      if (gone && !u.figures.some((f) => t - f.falls > 0 && t - f.falls < LIES)) continue;
      const [first, last] = span || [0, t], grow = Math.min(first ? ease((t - first) / 0.9) : 1, ease((last - t) / 0.9));
      const back = Math.max(first, t - 0.2), on = Math.min(last, t + 0.2), gap = Math.max(0.05, on - back);
      const pose = poseAt(u.keys, t), was = poseAt(u.keys, back), next = poseAt(u.keys, on);
      const boats = u.kind === 'boat', fleet = u.kind === 'galley', coats = COATS[u.id] || COATS.order, second = SECOND[u.kind] || SECOND.foot, storm = assaultOn(t, u.id), manned = GUARDS[u.id];
      const far = stepsAt(steps.get(u.id), t, pace).beat, unitSpeed = pace.speed;
      for (let i = 0; i < u.figures.length; i++) {
        const f = u.figures[i], dead = t - f.falls, coat = coats[Math.floor(f.luck * 97) % coats.length], extra = second[Math.floor(f.luck * 53) % second.length], look = { a: coat, b: extra, own: f.luck, fall: 0, id: (ui + 1) * 1000 + i };
        const size = TALL * (0.93 + f.luck * 0.14) * grow;
        if (dead >= 0 && !boats && !fleet) { // on a wall he lies along it, not out over its edge
          if (dead > LIES) continue;
          let [x, z] = f.lies, y = 0;
          if (manned) { const p = manned(i); x = p.x - p.nx * 0.2; z = p.z - p.nz * 0.2; y = topNow(p, t); f.faced = Math.atan2(p.nx, -p.nz) + (f.jz > 0 ? 1.4 : -1.4); } else if (f.sank) { x -= 2.1 + f.jx; z += 0.5; y = -0.3; } else { if (!u.ferry) keepTo(1, x, z, 0.8, kept); else kept[0] = x, kept[1] = z; [x, z] = kept; y = heightAt(x, z); }
          const down = ease(dead / 0.55); look.fall = (f.jx > 0 ? 1.5 : -1.5) * down;
          cast.man(kindOf(u, f), x, y - ease((dead - LIES + 2) / 2) * 0.5, z, f.faced, TALL * (0.93 + f.luck * 0.14), DO.dead, f.phase, 0, look);
          continue;
        }
        if (boats && dead >= 0) { craft(u, f, i, f.lies[0], f.lies[1], f.phase, 0, dead, 1, t, clock); continue; }
        if (gone || grow <= 0.02) continue;
        const joins = u.id === 'crossing' ? ease((t - 49.8) / 1.8) : 1, posted = manned && joins > 0; if (posted && !cast.close(manned(i).x, manned(i).z, 90)) continue;
        if (!posted || joins < 1) { place(pose, f.u, f.v, spot); place(was, f.u, f.v, behind); place(next, f.u, f.v, ahead); }
        const vx = (ahead[0] - behind[0]) / gap, vz = (ahead[1] - behind[1]) / gap, speed = Math.hypot(vx, vz);
        const loose = fleet ? 0.9 : boats ? 0.8 : looseIn(pose);
        let x = spot[0] + f.jx * loose, z = spot[1] + f.jz * loose;
        // Face the way you walk; standing still, face the front.
        const go = goes(speed); let turn = facing(pose, f, vx, vz, go, fleet ? 0.12 : 0.45);
        if (fleet) { if (speed < 6 || x < 40) { keepTo(-1, x, z, 1.7, kept); [x, z] = kept; } ship(u, f, i, x, z, turn, speed, dead, grow, t, clock); continue; }
        if (boats) { if (ground(x, z) > 0.4) { x = pose.x + (x - pose.x) * 1.4; z = pose.z + (z - pose.z) * 1.25; } craft(u, f, i, x, z, turn, speed, dead, grow, t, clock); continue; }
        const beat = far + f.phase * 0.35, swing = clock * (4.4 + f.luck * 2.2) + f.phase;

        if (posted) { // men on the walls
          const p = manned(i), hot = stormed.includes(p.group) || (u.id !== 'birgu' && u.id !== 'senglea' && t > 53 && t < 68);
          const stagger = (f.jx + 0.5) * 0.4, y = topNow(p, t), gun = f.luck < 0.36, k = ease((y - p.base) / 0.8);
          const stoodX = x, stoodZ = z; x = p.x + p.nx * (0.1 - (1 - k) * 0.5) - p.nz * stagger; z = p.z + p.nz * (0.1 - (1 - k) * 0.5) + p.nx * stagger; turn = Math.atan2(p.nx, -p.nz) + f.jz * 0.5;
          if (joins < 1) { // out of the boats and up to the wall
            keepTo(1, stoodX, stoodZ, 0.8, kept); const y0 = heightAt(kept[0], kept[1]); cast.man(kindOf(u, f), kept[0] + (x - kept[0]) * joins, y0 + (y - y0) * joins, kept[1] + (z - kept[1]) * joins, Math.atan2(x - kept[0], kept[1] - z), size, joins > 0.5 ? DO.climb : DO.march, clock * 6 + f.phase, 1, look); continue;
          }
          let what = DO.stand; const shot = (clock + f.phase * 3) % (3.4 + f.luck * 3);
          if (hot) what = gun ? (shot < 2.2 ? DO.load : DO.aim) : f.luck > 0.72 ? DO.throw : DO.thrust; else if (t > 116 && t < 118.6 || t > 142) what = f.luck > 0.45 ? DO.cheer : DO.stand; else if (gun) what = shot < 2.4 ? DO.load : DO.aim;
          cast.man(kindOf(u, f), x, y, z, turn, size, what, swing, 0, look);
          if (gun && shot > 2.4 && (hot || t > 74 && t < 135)) cast.shot(x, y + size * 0.86, z, turn, shot - 2.4, f.phase + Math.floor((clock + f.phase * 3) / (3.4 + f.luck * 3)), size);
          continue;
        }
        if (u.kind === 'militia') { // the Maltese at the stakes: some on the shore, some in the water with knives
          const swim = swims(f, t), sx = x - 2.1 - f.jx, sz = z + 0.5; keepTo(1, x, z, 0.3, kept); const y0 = heightAt(kept[0], kept[1]);
          x = kept[0] + (sx - kept[0]) * swim; z = kept[1] + (sz - kept[1]) * swim; const y = y0 + (-0.62 * TALL + Math.sin(clock * 2.2 + f.phase) * 0.06 - y0) * swim;
          cast.man('militia', x, y, z, t > 90 ? -1.6 + f.jx : turn, size, t > 91 && t < 100 ? (f.luck > 0.7 ? DO.throw : DO.fight) : DO.stand, swing, 0, look); continue;
        }
        if (!u.ferry) { keepTo(1, x, z, 0.8, kept); [x, z] = kept; }
        const wet = ground(x, z) <= 0, y0 = wet && u.ferry ? 0.26 : heightAt(x, z);
        if (wet && u.ferry) { // rowed across
          const seat = i % 5; if (seat) { place(pose, u.figures[i - seat].u, u.figures[i - seat].v, kept); x = kept[0]; z = kept[1]; } else { x = spot[0]; z = spot[1]; }
          if (!seat) { afloat(cast, x, Math.sin(clock + i) * 0.04, z, turn, BOAT * grow, { phase: clock * 4 + i * 0.3, stride: Math.max(go, 0.4), a: coat, b: SECOND.militia[0] }, null, i); cast.prop('wake', x, 0.05, z, turn, BOAT * 0.8, { phase: i }); cast.torch(x + Math.sin(turn) * 1.2, 1.3, z - Math.cos(turn) * 1.2, 0.2, i, nightAt(t) * 0.55); }
          const along = (seat - 2) * 0.42, off = seat % 2 ? 0.13 : -0.13; cast.man(kindOf(u, f), x - Math.sin(turn) * along - Math.cos(turn) * off, y0 - 0.12, z + Math.cos(turn) * along - Math.sin(turn) * off, turn, size * 0.92, seat % 2 ? DO.sit : DO.stand, 0, 0, look); continue;
        }
        if (u.kind === 'rider') { // every other one holds up a torch, and its flame goes where his hand goes
          const run = clock * 9 + f.phase, hx = x + Math.sin(clock * 0.9 + f.phase) * 1.2 * pose.wild, hy = y0 + Math.abs(Math.sin(run)) * 0.12, hz = z + Math.cos(clock * 0.8 + f.phase * 2) * pose.wild, way = turn + Math.sin(clock * 0.7 + f.phase) * 0.7 * pose.wild, size = 1.42 * grow, brand = i % 2 === 1;
          cast.man(brand ? 'bearer' : 'rider', hx, hy, hz, way, size, DO.march, run, Math.max(go, 0.75 * pose.wild), look);
          if (brand) { const [a, b, c] = BRAND, u = Math.cos(way), v = Math.sin(way); cast.torch(hx + (u * a - v * c) * size, hy + b * size, hz + (v * a + u * c) * size, 0.26 * grow, i, grow); }
          continue;
        }
        const climbs = toLadder(storm, f, t);
        if (climbs > 0) {
          // Up the ladder. Six in ten are struck at the top, fall, lie a moment and get up to try again; the others trade blows there and come back down.
          const p = f.ladder[storm.from], high = (topNow(p, t) - p.base) * 0.86, u1 = (clock * 0.16 + f.phase) % 1, struck = f.jx > -0.1, off = struck ? clamp((u1 - 0.64) / 0.11) : 0, rise = struck ? ease((u1 - 0.9) / 0.1) : 0;
          const up = struck ? Math.min(1, u1 / 0.6) : u1 < 0.5 ? u1 * 2 : Math.min(1, (1 - u1) / 0.28), out = rise > 0 ? 1.92 - rise * 0.55 : 0.62 + (1 - up) * 0.75 + off * 1.3;
          const lx = p.x + p.nx * out, lz = p.z + p.nz * out, foot = heightAt(p.x + p.nx * 1.4, p.z + p.nz * 1.4), y = foot + up * high * (1 - off * off);
          const does = climbs < 0.97 ? DO.charge : off > 0 ? (rise > 0.5 ? DO.charge : DO.dead) : up === 1 && !struck ? DO.fight : DO.climb;
          cast.man(KIND[u.kind], x + (lx - x) * climbs, y0 + (y - y0) * climbs, z + (lz - z) * climbs, climbs > 0.3 ? Math.atan2(-p.nx, p.nz) : turn, size, does, clock * 5 + f.phase, climbs < 0.97 ? 1 : 0, { ...look, fall: -off * 1.4 * (1 - rise) * climbs }); continue;
        }
        let what = DO.march, gait = go, now = beat;
        if (pose.wild > 0.3 && go < 0.6) {
          const shot = (clock + f.phase * 2) % (3.8 + f.luck * 2), gunner = u.kind === 'janissary' && f.luck < 0.62;
          what = gunner ? (shot < 2.4 ? DO.load : DO.aim) : DO.fight; gait = 0; now = swing;
          if (gunner && shot > 2.6) cast.shot(x, y0 + size * 0.86, z, turn, shot - 2.6, f.phase + i, size);
          if (!gunner) { x += Math.sin(clock * 1.3 + f.phase) * 0.18; z += Math.cos(clock * 1.1 + f.phase * 1.7) * 0.18; }
        } else if (pose.wild > 0.08) { what = DO.charge; gait = Math.max(go, 0.2); }
        else if (go < 0.05) { what = f.luck > 0.8 && unitSpeed < 0.1 ? DO.sit : DO.stand; }
        cast.man(kindOf(u, f), x, y0, z, turn, size, what, now, gait, look);
        if (u.side === 'ottoman' && (i === 2 || (i === (u.figures.length >> 1) && u.figures.length > 40)) && ease(((cast.depth?.(x, z) ?? 9) - 4.5) / 2.5) > 0) cast.prop(i === 2 ? 'redFlag' : 'sultanFlag', x + 0.3, y0, z, 0.35, 3 * grow * ease(((cast.depth?.(x, z) ?? 9) - 4.5) / 2.5), { phase: f.phase });
      }
    }
  };
}
