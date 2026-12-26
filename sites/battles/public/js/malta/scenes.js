// Life around the siege that is not in either army's count: gun teams, camps, animals, farm families, people of the towns
// carrying stone and water, boats, gulls. None of it stands for a number in the accounts.
import { ground, heightAt, isLand, keepTo } from './harbour.js';
import { CAMPS, FLAGS, LAST_BURN, MINE, STAKES, TOWER, TRENCHES, nightAt, ruinAt } from './battle.js';
import { DO } from './limbs.js';
import { BOAT, TALL, afloat } from './crowd.js';
import { chance, clamp, ease, rgb, set } from './tools.js';
import { rng } from '../engine/timeline.js';

const LINEN = set('#e4d6b5', '#cdb88e', '#efe3c4', '#b7a27a'), CLOTH = set('#a6452f', '#52738a', '#6f8455', '#cf9b41', '#7d4b56'), TRIM = set('#a6452f', '#5b7c93', '#6f8455', '#cf9b41'), RED = set('#ad3d2b', '#98352a', '#443a38'), STEEL = rgb('#9aa1a3'), BLUE = set('#3f6f96', '#487ba1'), ABOARD = { kinds: ['volunteer', 'sipahi', 'janissary'], a: CLOTH, b: TRIM };

/** A way people walk, over and over: gives each a place, a facing and a stride that matches the ground covered. */
function road(points) {
  const legs = points.slice(1).map((q, i) => ({ p: points[i], q, l: Math.hypot(q[0] - points[i][0], q[1] - points[i][1]) })), long = legs.reduce((n, g) => n + g.l, 0);
  return { long, at(d, side = 0) { let k = 0; while (k < legs.length - 1 && d > legs[k].l) d -= legs[k++].l; const { p, q, l } = legs[k], u = d / l, fx = (q[0] - p[0]) / l, fz = (q[1] - p[1]) / l; return { x: p[0] + (q[0] - p[0]) * u - fz * side, z: p[1] + (q[1] - p[1]) * u + fx * side, turn: Math.atan2(fx, -fz) }; } };
}
const ROADS = {
  farms: road([[52, 41], [46, 32], [40.5, 25.5], [37.6, 21.2], [36.6, 18]]), farms2: road([[24, 38], [31, 29], [35.4, 23], [36.4, 18]]),
  birgu: road([[36, 13.6], [39.2, 15.6], [43, 14.8], [45.4, 14.6]]), birguBack: road([[45.2, 13.6], [42, 13.4], [37, 14.2]]), senglea: road([[20.6, 18], [21.6, 21.8], [25.4, 22.4]]), sengleaBack: road([[26, 21.6], [22.4, 20.4], [19.4, 17]]),
  haul: road([[-13, -16.5], [-5, -21.5], [3, -28], [9, -32.6], [12, -34.6]]), water: road([[-20, -9], [-9, -20], [0, -27.4], [7, -32]]), marsa: road([[-64, 47], [-50, 52.5], [-38, 49], [-29, 55]]), marsa2: road([[-34, 58], [-44, 55], [-55, 55.5]]),
  away: road([[27, 36.5], [22, 43], [10, 47], [-6, 53]]), away2: road([[44, 47], [32, 44], [18, 47], [4, 52]]), mine: road([[53, 31], [49.4, 25], [46.9, 20.4]]), siege: road([[40, 50], [34, 42], [29, 38.5]]),
};

export function makeScenes(cast) {
  const { man, prop, puff, glow, blaze, torch, close } = cast, rand = rng(1565);
  const line = (way, n, speed, shape, clock, up = 1) => { // n people strung along a road, thinning out at its ends
    for (let i = 0; i < n; i++) {
      const d = (clock * speed + (i / n) * way.long + chance(i, way.long) * 0.8) % way.long, at = way.at(d, (chance(i, 2) - 0.5) * 0.9), grow = up * ease(d / 1.2) * ease((way.long - d) / 1.2);
      if (grow > 0.02 && close(at.x, at.z, 60)) shape(i, at.x, heightAt(at.x, at.z), at.z, at.turn, grow, d * 5.2 + i, chance(i, 5));
    }
  };
  const folk = (kinds) => (i, x, y, z, turn, grow, beat, own) => {
    const k = kinds[i % kinds.length], a = LINEN[i % 4], b = CLOTH[i % 5];
    if (k === 'cart') { prop('cart', x, y, z, turn, 1.5 * grow, { a }); man('mule', x + Math.sin(turn) * 1.9, y, z - Math.cos(turn) * 1.9, turn, 1.35 * grow, DO.march, beat, 1, { a, b, own }); return; }
    if (k === 'child') { man('militia', x, y, z, turn, 0.86 * grow, DO.march, beat * 1.4, 1, { a, b, own }); return; }
    const animal = k === 'mule' || k === 'goat' || k === 'ox' || k === 'camel';
    man(k, x, y, z, turn, (animal ? 1.4 : TALL * 0.97) * grow, k === 'mason' || k === 'water' ? DO.carry : DO.march, beat, 1, { a, b, own });
  };

  // ---- Laid out once ----
  // The riders from Mdina, and the reader's eye, come into the Marsa camp this way: no tents on it.
  const inTheWay = (x, z) => x < -20 && (Math.abs(z - 47.5 - (x + 56) * 0.36) < 2.6 && x < -42 || Math.hypot(x + 46, z - 52) < 4.4);
  const tents = CAMPS.flatMap((camp, c) => {
    const list = [];
    for (let n = 0; n < 4000 && list.length < camp.tents; n++) {
      const a = rand() * 6.283, r = Math.sqrt(rand()), grand = camp.grand && !list.length, x = grand ? -39 : camp.x + Math.cos(a) * r * camp.rx, z = grand ? 45.5 : camp.z + Math.sin(a) * r * camp.rz, size = grand ? 6 : 2.3 + rand() * 1.1;
      if (ground(x, z) < 2 || (!grand && inTheWay(x, z)) || list.some((t) => Math.hypot(t.x - x, t.z - z) < (t.size + size) * 0.62)) continue;
      list.push({ camp, x, z, size, y: heightAt(x, z) - 0.04, turn: grand ? 2.8 : rand() * 6.283, trim: TRIM[grand ? 0 : (rand() * 4) | 0], late: rand(), burns: Math.abs(x + 47) < 6.5 && z > 53 ? 0.99 : rand() * 0.9, id: c * 100 + list.length, kind: grand ? 'pavilion' : rand() < 0.42 ? 'ridgeTent' : 'tent' });
    }
    return list;
  });
  // Around the camps: fires with men sitting at them, picketed horses, camels, stores, standards.
  const places = CAMPS.flatMap((camp, c) => Array.from({ length: [22, 8, 14, 8][c] }, (_, i) => {
    let x = camp.x, z = camp.z; for (let n = 0; n < 60; n++) { const a = rand() * 6.283, r = Math.sqrt(rand()) * 1.08; x = camp.x + Math.cos(a) * r * camp.rx; z = camp.z + Math.sin(a) * r * camp.rz; if (ground(x, z) > 2 && !tents.some((t) => Math.hypot(t.x - x, t.z - z) < t.size * 0.5 + 1)) break; }
    return { camp, x, z, y: heightAt(x, z), turn: rand() * 6.283, late: rand(), kind: ['fire', 'horses', 'fire', 'camels', 'stores', 'fire', 'talk'][i % 7], id: c * 40 + i };
  }));
  const mounds = TRENCHES.flatMap(({ from, to, path }) => path.slice(1).flatMap((q, i) => {
    const p = path[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(l / 0.62);
    return Array.from({ length: n }, (_, k) => { const u = k / n, x = p[0] + (q[0] - p[0]) * u, z = p[1] + (q[1] - p[1]) * u; return { x, z, y: heightAt(x, z), turn: Math.atan2(q[1] - p[1], q[0] - p[0]), at: from + ((to - from) * (i + u)) / (path.length - 1), k: k + i }; });
  }));
  const stakes = [[7, 2.6], [8, 6.6], [10, 10.6], [12.2, 14.6], [14.2, 19.1]].flatMap((p, i, all) => { const q = all[i + 1]; return q ? Array.from({ length: 11 }, (_, k) => keepTo(-1, p[0] + ((q[0] - p[0]) * k) / 11, p[1] + ((q[1] - p[1]) * k) / 11, 1.7).slice()) : []; });

  function camps(t, clock, night) {
    for (const q of tents) {
      const { camp } = q, up = ease((t - camp.from - q.late * 4) / 1.2); if (!up || !close(q.x, q.z, 200)) continue;
      const last = q.id < 200 && q.id >= 100 ? null : LAST_BURN; let burn = camp.burn && q.burns < camp.share ? camp.burn : null, gone = 1 - ease((t - camp.until - q.late * 3) / 1.2);
      if (burn === null && last && t > last[0]) burn = last;
      if (burn && t > burn[0] + q.late * 2) {
        const a = (t - burn[0] - q.late * 2) / (burn[1] - burn[0]), hot = clamp(a * 6) * clamp((1 - a) * 3);
        blaze(q.x, q.y + q.size * 0.1, q.z + q.size * 0.2, Math.min(2, q.size * 0.6), clock, chance(q.id, 3), hot); gone = 1 - ease((a - 0.1) * 2.2) * 0.86; if (a > 1.4) gone = 0;
        if (a > 0.3) prop('scar', q.x, q.y + 0.09, q.z, q.turn, q.size * 1.2 * ease((a - 0.3) * 3), {});
      }
      if (up * gone > 0.01) prop(q.kind, q.x, q.y, q.z, q.turn, q.size, { a: gone < 0.5 ? rgb('#5b4334') : q.trim, tall: up * gone });
      if (q.kind === 'pavilion' && gone > 0.9) for (let k = 0; k < 3; k++) prop('tug', q.x + (k - 1) * 1.3, q.y, q.z + 4.4, 0, 3.4 * up, { phase: k });
    }
    for (const p of places) {
      const from = p.camp.from + 2 + p.late * 3, end = Math.min(p.camp.until, p.camp.burn ? p.camp.burn[0] + 0.6 : 999), k = Math.min(ease((t - from) / 0.8), 1 - ease((t - end) / 0.8)); if (k < 0.02 || !close(p.x, p.z, 55)) continue;
      const c = Math.cos(p.turn), s = Math.sin(p.turn);
      if (p.kind === 'fire') {
        prop('hearth', p.x, p.y, p.z, p.turn, k); for (let n = 0; n < 3; n++) puff(p.x + (n - 1) * 0.08, p.y + 0.16 + ((clock * 0.9 + n / 3) % 1) * 0.5, p.z, 0.24 * k, ((clock * 0.9 + n / 3) % 1) * 0.6, p.id + n, 'flame');
        for (let n = 0; n < 4; n++) { const a = (clock * 0.13 + n / 4 + p.late) % 1; puff(p.x + a * 1.6, p.y + 0.6 + a * 3.4, p.z - a * 0.7, (0.16 + a * 0.6) * k, 0.2 + a * 0.7, p.id + n, 'smoke'); } glow(p.x, p.z, 0.75 * night * k, 4);
        for (let n = 0; n < 4; n++) { const a = p.turn + n * 1.35, x = p.x + Math.sin(a) * 1.15, z = p.z + Math.cos(a) * 1.15; man(['sipahi', 'volunteer', 'janissary'][(n + p.id) % 3], x, p.y, z, a, TALL * k, n === 3 ? DO.stand : DO.sit, clock * 0.8 + n, 0, { a: n % 3 ? LINEN[n] : CLOTH[2], b: CLOTH[(n + p.id) % 4], own: chance(p.id, n) }); }
      } else if (p.kind === 'stores') { prop('sacks', p.x, p.y, p.z, p.turn, 1.3 * k); prop('cart', p.x + 1.6 * c, p.y, p.z + 1.6 * s, p.turn, 1.4 * k, { a: LINEN[0] }); man('hand', p.x - 1.1, p.y, p.z + 0.5, p.turn, TALL * k, DO.dig, clock * 2 + p.id, 0, { a: LINEN[2], b: LINEN[2], own: p.late }); }
      else if (p.kind === 'talk') for (let n = 0; n < 3; n++) man(['corsair', 'sipahi', 'volunteer'][n], p.x + Math.sin(n * 2.1) * 0.7, p.y, p.z + Math.cos(n * 2.1) * 0.7, n * 2.1, TALL * k, n ? DO.stand : DO.cheer, clock * 1.6, 0, { a: n === 1 ? CLOTH[2] : n ? LINEN[1] : CLOTH[4], b: CLOTH[3], own: 0.3 });
      else for (let n = 0; n < 3; n++) { const o = (n - 1) * (p.kind === 'camels' ? 1.5 : 1.15), x = p.x + o * c, z = p.z + o * s; man(p.kind === 'camels' ? 'camel' : 'horse', x, heightAt(x, z), z, p.turn + (chance(p.id, n) - 0.5) * 0.4, 1.4 * k, DO.stand, clock + n * 2, 0, { a: CLOTH[n], b: set('#7a5238', '#5b3c2c', '#c9b79a')[n], own: chance(n, p.id) }); }
    }
    if (t > 7 && t < 113.4) line(ROADS.marsa, 9, 0.75, folk(['volunteer', 'mule', 'mason', 'camel', 'volunteer', 'water']), clock, ease((t - 9) / 2)); if (t > 9 && t < 113.4) line(ROADS.marsa2, 6, 0.7, folk(['mason', 'ox', 'volunteer']), clock, ease((t - 11) / 2));
  }

  // Heavy guns dragged by oxen and long ropes of men: over the bare rock to St Elmo at the start, off the hills at the end.
  function train(way, gone, count, gap, clock, up, night) {
    for (let g = 0; g < count; g++) {
      const d = gone - g * gap; if (d < 0.5 || d > way.long - 0.4) continue;
      const k = up * ease(d) * ease((way.long - d) / 1.5), at = way.at(d), y = heightAt(at.x, at.z), beat = d * 4.6; prop('gun', at.x, y, at.z, at.turn + Math.PI, 1.55 * k, {});
      prop('rope', at.x + Math.sin(at.turn) * 0.9, y + 0.55, at.z - Math.cos(at.turn) * 0.9, at.turn, Math.min(5, way.long - d) * k, {});
      for (let i = 0; i < 10; i++) { const e = d + 1.7 + (i >> 1) * 0.72; if (e > way.long) break; const p = way.at(e, i % 2 ? 0.34 : -0.34); man(i % 3 ? 'hand' : 'volunteer', p.x, heightAt(p.x, p.z), p.z, p.turn, TALL * k, DO.haul, beat + i * 0.9, 1, { a: LINEN[i % 4], b: CLOTH[i % 4], own: chance(g, i) }); }
      for (const s of [-1, 1]) { const p = way.at(Math.min(way.long, d + 6), s * 0.5); if (d + 6 < way.long) man('ox', p.x, heightAt(p.x, p.z), p.z, p.turn, 1.6 * k, DO.march, beat + s, 1, { a: rgb('#8c6a4b'), b: LINEN[0], own: 0.5 }); }
      const p = way.at(d + 0.4, 1.5); man('sipahi', p.x, heightAt(p.x, p.z), p.z, p.turn, TALL * 1.06 * k, DO.cheer, clock * 2 + g, 1, { a: CLOTH[2], b: CLOTH[3], own: 0.2 });
      for (let n = 0; n < 3; n++) { const a = (clock * 0.5 + n / 3) % 1; puff(at.x - Math.sin(at.turn) * a * 1.4, y + 0.15 + a * 0.5, at.z + Math.cos(at.turn) * a * 1.4, (0.25 + a * 0.6) * k, 0.25 + a * 0.7, g * 3 + n, 'dust'); }
    }
  }

  function harbour(t, clock, night) {
    for (const [x, z, a] of [[24.2, 5.8, 2.7], [26, 11.6, 2.65], [27.8, 15.4, 2.75]]) prop('galley', x, Math.sin(clock * 0.8 + x) * 0.04, z, a, 4.3, { a: RED[0], b: rgb('#ece0c4'), stride: 0, phase: x });
    if (t > STAKES) stakes.forEach(([x, z], i) => { prop('stake', x, 0, z, i, 1.35 * ease((t - STAKES - i * 0.04) / 0.6)); const n = stakes[i + 1]; if (n && i % 11 !== 10) prop('rope', x, 0.62, z, Math.atan2(n[0] - x, z - n[1]), Math.hypot(n[0] - x, n[1] - z) * ease((t - STAKES - 2) / 1), {}); });
    // Small craft about their business: into harbour ahead of the fleet, then between the two towns behind the chain.
    const row = (x, z, turn, k, i, soldiers) => { if (k <= 0.02) return; afloat(cast, x, Math.sin(clock * 1.2 + i) * 0.04, z, turn, BOAT * k, { phase: clock * 3.8 + i, stride: 1, a: soldiers ? CLOTH[1] : LINEN[0], b: CLOTH[i % 5] }, soldiers && ABOARD, i); prop('wake', x, 0.05, z, turn, BOAT * 0.85 * k, { phase: i }); if (night > 0.1) torch(x, 1.1, z, 0.16, i, night * 0.7); };
    if (t < 17) for (let i = 0; i < 6; i++) { const d = (clock * 0.85 + i * 5.3) % 32, u = d / 32; row(41 - u * 9 + (i % 2) * 2.4, -52 + u * 36, Math.PI + 0.25, ease(u * 8) * ease((1 - u) * 8), i); }
    for (let i = 0; i < 4; i++) { const u = (clock * 0.05 + i / 4) % 1, go = u < 0.5, v = go ? u * 2 : 2 - u * 2; row(23.6 + v * 4.4, 9.8 + i * 0.4 - v * 0.6, go ? Math.PI / 2 : -Math.PI / 2, 0.9, i); }
    if (t > 40 && t < 51) for (let i = 0; i < 7; i++) { const u = (clock * 0.05 + i / 7) % 1, go = u < 0.5, v = go ? u * 2 : 2 - u * 2; row(28.6 + Math.sin(v * 3) * 1.6 + (go ? 0 : 1.6), -4.5 - v * 30, go ? 0 : Math.PI, 1, i, false); }
    // At the end the army is ferried out to its galleys from the Marsamxett shore.
    if (t > 143 && t < 158) for (let i = 0; i < 9; i++) { const u = (clock * 0.07 + i / 9) % 1, go = u < 0.5, v = go ? u * 2 : 2 - u * 2, x0 = -25 + (i % 5) * 4.4, z0 = -24 - (i % 5) * 2.6, x = x0 + 4 * v, z = z0 - 11 * v; if (!isLand(x, z)) row(x, z, go ? 0.35 : 0.35 + Math.PI, ease((t - 143) / 2) * (1 - ease((t - 156) / 2)), i, go); }
    if (night < 0.5) for (let i = 0; i < 16; i++) { const [gx, gz] = [[31, -46], [14, 2], [-16, -38], [40, 0]][i % 4], a = clock * (0.16 + (i % 5) * 0.02) + i * 1.9, r = 4 + (i % 6) * 1.6; if (!cast.close(gx + Math.cos(a) * r, gz + Math.sin(a) * r * 0.7, 13)) prop('gull', gx + Math.cos(a) * r, 4.4 + Math.sin(clock * 0.4 + i) * 0.7 + (i % 3) * 0.8, gz + Math.sin(a) * r * 0.7, a + Math.PI, 0.95, { phase: i * 2 + clock * 0.4, stride: Math.sin(clock * 0.5 + i) > -0.2 ? 1 : 0.15, tilt: 0.1 }); }
  }

  function towns(t, clock, night) {
    // Farm families come in to the walls with what they can carry.
    if (t < 17) { const k = 1 - ease((t - 15.6) / 1.2); line(ROADS.farms, 24, 0.85, folk(['water', 'mule', 'mason', 'child', 'woman', 'cart', 'goat', 'hand', 'goat', 'woman', 'child']), clock, k); line(ROADS.farms2, 13, 0.9, folk(['ox', 'woman', 'child', 'mason', 'mule', 'water', 'goat']), clock + 3, k); }
    // Inside, men, women and children carry stone to the walls and water to the men on them.
    const busy = t < 17 ? 0.6 : 1, crew = folk(['mason', 'water', 'mason', 'child', 'mason']); line(ROADS.birgu, 11 * busy | 0, 0.8, crew, clock); line(ROADS.birguBack, 7, 1, folk(['woman', 'hand', 'child']), clock); line(ROADS.senglea, 7, 0.8, crew, clock); line(ROADS.sengleaBack, 5, 1, folk(['hand', 'woman', 'child']), clock);
    if (night > 0) for (const [x, z] of [[34.6, 18.2], [44, 16], [21.8, 25.2], [28, 0.4]]) torch(x, heightAt(x, z) + 2.4, z, 0.36, x, night);
    // At the breach of Castile: the old Grand Master, his standard, and those who follow him.
    if (t > 120.5 && t < 140) {
      const k = ease((t - 120.5) / 1.2) * (1 - ease((t - 138) / 1.5)), go = ease((t - 121.5) / 3), hit = t > 122 && t < 131.6;
      for (let i = 0; i < 9; i++) { const o = i ? ((i % 4) - 1.5) * 0.75 : 0, d = i ? 0.8 + (i >> 2) * 0.75 : 0, x = 44.6 + go * 1.3 + o * 0.9 - d * 0.35, z = 13 + go * 2.9 + o * 0.35 - d, y = heightAt(x, z) + (go > 0.9 ? 0.15 : 0); man(i ? (i % 3 === 0 ? 'shooter' : i % 3 === 1 ? 'garrison' : 'militia') : 'knight', x, y, z, 2.75 + o * 0.1, (i ? TALL : 1.5) * k, go < 0.95 ? DO.charge : hit ? (i ? DO.thrust : DO.fight) : i ? DO.cheer : DO.stand, clock * 5 + i, go < 0.95 ? 1 : 0, { a: i % 3 === 2 ? LINEN[i % 4] : RED[i % 2], b: STEEL, own: chance(i, 9), id: 90001 + i }); }
      prop('orderFlag', 45 + go, heightAt(45 + go, 12 + go * 2.6), 12 + go * 2.6, 0.3, 3.3 * k, { phase: 3 });
    }
    if (t > 163) for (let i = 0; i < 9; i++) { const x = 22.4 + (i % 5) * 0.95, z = -39.7 - (i >> 2) * 0.9 - (i % 2) * 0.4, k = ease((t - 163) / 1.4); man(i % 3 ? 'militia' : 'garrison', x, heightAt(x, z), z, 0.5 + i, TALL * k, i % 2 ? DO.cheer : DO.stand, clock * 3 + i, 0, { a: i % 3 ? LINEN[i % 4] : RED[0], b: STEEL, own: chance(i, 4) }); }
  }

  // When the riders strike, whoever can run runs.
  const FLIGHT = road([[-52, 51], [-46, 55], [-37, 53], [-29, 57]]), FLIGHT2 = road([[-50, 47], [-42, 50], [-31, 49]]);
  const running = (i, x, y, z, turn, grow, beat, own) => man(['volunteer', 'hand', 'swimmer'][i % 3], x, y, z, turn, TALL * grow, DO.charge, beat * 0.8, 1, { a: LINEN[i % 4], b: CLOTH[i % 4], own });
  function works(t, clock) {
    if (t > 113.2 && t < 121) { const k = ease((t - 113.2) / 0.8) * (1 - ease((t - 119) / 2)); line(FLIGHT, 12, 2.6, running, clock, k); line(FLIGHT2, 8, 2.6, running, clock, k); }
    for (const m of mounds) { const k = ease((t - m.at) / 0.8); if (k <= 0 || !close(m.x, m.z, 90)) continue; prop('mound', m.x, m.y, m.z, m.turn, 1, { tall: k }); if (m.k % 5 === 2 && t - m.at < 26 && t < 140) man('digger', m.x - Math.sin(m.turn) * 0.9, m.y, m.z + Math.cos(m.turn) * 0.9, m.turn, TALL * 0.95 * k, DO.dig, clock * (2.4 + (m.k % 3) * 0.4) + m.k, 0, { a: LINEN[m.k % 4], b: LINEN[0], own: chance(m.k, 1) }); }
    if (t > 15 && t < 27) { train(ROADS.haul, (t - 14) * 1.5 + 9, 3, 8.2, clock, ease((t - 15) / 1)); line(ROADS.water, 8, 0.9, folk(['mason', 'mule', 'volunteer', 'water']), clock, ease((t - 16) / 1)); }
    if (t > 76 && t < 110) line(ROADS.siege, 8, 0.8, folk(['mason', 'mule', 'volunteer', 'ox']), clock);
    if (t > 134.4 && t < 149) { train(ROADS.away, (t - 133.4) * 1.5 + 3, 3, 8.4, clock, 1); line(ROADS.away2, 14, 1.3, folk(['volunteer', 'mule', 'volunteer', 'camel', 'mason', 'sipahi']), clock); }
    if (t > 116.5 && t < 124) { // before the mine at Castile: earth and powder go forward, and marksmen keep heads down on the wall
      const k = ease((t - 116.5) / 1) * (1 - ease((t - 121.6) / 1.2)); line(ROADS.mine, 11, 0.8, folk(['mason', 'hand', 'mason', 'mule', 'volunteer']), clock, k);
      for (let i = 0; i < 9; i++) {
        const x = 40.6 + i * 1.18, z = 24.6 - Math.sin(i * 0.35) * 1.4, y = heightAt(x, z), shot = (clock + i * 1.7) % 4.6, turn = 0.25 + (chance(i, 2) - 0.5) * 0.5, blue = i % 3 > 0;
        prop('gabion', x, y - 0.05, z - 0.95, i, 1.45 * k); man(blue ? 'janissary' : 'corsair', x + 0.3, y, z, turn, TALL * k, blue ? (shot < 2.8 ? DO.load : DO.aim) : DO.sit, clock * 4.5 + i, 0, { a: blue ? BLUE[i % 2] : CLOTH[4], b: CLOTH[3], own: chance(i, 6), id: 90101 + i }); if (blue && shot > 3 && k > 0.8) cast.shot(x + 0.3, y + TALL * 0.86, z, turn, shot - 3, i, TALL);
      }
    }
    if (t > TOWER.from && t < 143) {
      const u = ease((t - TOWER.from) / (TOWER.hit - TOWER.from - 1)), x = TOWER.start[0] + (TOWER.end[0] - TOWER.start[0]) * u, z = TOWER.start[1] + (TOWER.end[1] - TOWER.start[1]) * u, fall = ease((t - TOWER.hit) / 1.4), y = heightAt(x, z), turn = -0.62 + 0.3 * u, k = ease((t - TOWER.from) / 1) * (1 - ease((t - 141) / 2)), fx = Math.sin(turn), fz = -Math.cos(turn);
      prop('tower', x, y, z, turn, 1.75 * k, { tilt: fall * 1.25 + Math.sin(clock * 2) * 0.008 * (1 - u), tall: 1 - fall * 0.35 });
      const since = Math.max(0, t - TOWER.hit), down = fall * 1.25, high = 1.93 * 1.75 * (1 - fall * 0.35);
      // Those who push it let go and run; the three on top go over with it and lie where they fall.
      if (since < 2.2) for (let i = 0; i < 8; i++) {
        const away = Math.max(0, since - 0.1 - (i % 5) * 0.07), s = (((i % 4) - 1.5) * 0.62) * (1 + away * 0.5), d = -1.5 - (i >> 2) * 0.8 - 2.6 * away ** 1.4, px = x + fx * d - fz * s, pz = z + fz * d + fx * s;
        man('hand', px, heightAt(px, pz), pz, turn + ease(away / 0.4) * (i % 2 ? 2.8 : -2.8), TALL * (1 - ease((since - 1.8) / 0.4)), away ? DO.charge : DO.haul, away ? away * 9 + i : u * 26 + i, away || u < 1 ? 1 : 0, { a: LINEN[i % 4], b: LINEN[0], own: chance(i, 3), id: 90301 + i });
      }
      for (let i = 0; i < 3; i++) {
        const s = (i - 1) * 0.55, d = 0.3 * Math.cos(down) - high * Math.sin(down) - fall * (0.9 + i * 0.25), px = x + fx * d - fz * s, pz = z + fz * d + fx * s, floor = heightAt(px, pz);
        man('janissary', px, floor + Math.max(0, y - floor + high * Math.cos(down)) * (1 - fall * fall), pz, turn, TALL * k, i === 1 ? DO.cheer : DO.aim, clock * 3 + i, 0, { a: CLOTH[1], b: CLOTH[3], own: i * 0.3, fall: Math.min(1.45, down * 1.2), id: 90311 + i });
      }
      if (since) for (let p = 0; p < 10; p++) { const a = (t - TOWER.hit - 0.5 - chance(p, 4) * 0.3) / 1.5, o = 0.8 + a * 1.4; puff(x - fx * 1.4 + (chance(p, 2) - 0.5) * 3.6 * o, y + 0.35 + a * (0.3 + chance(p, 6) * 0.5), z - fz * 1.4 + (chance(p, 8) - 0.5) * 3 * o, 0.75 + Math.max(0, a) * 0.5, a, p * 2.3, 'dust'); } // dust goes up where it lands, low, and leaves the men at the breach in view
      blaze(x - fx, y + 0.4, z - fz, 1.4, clock, 2, fall * (1 - ease((t - 138) / 3)));
    }
    // St Elmo burns in its last days.
    const last = Math.max(ease((t - 53) / 1) * (1 - ease((t - 56) / 2)), ease((t - 60.5) / 1) * (1 - ease((t - 71) / 4)), 0.8 * nightAt(t) * (t > 40 && t < 51 ? 1 : 0));
    for (const [x, z, s] of [[21.5, -41, 1], [25.6, -43.6, 1.25], [24, -39.6, 0.9]]) blaze(x, heightAt(x, z) + 0.7, z, 1.35 * s, clock, x, last);
    // Fires in the broken towns.
    for (const [x, z, a, b] of [[40.5, 13.6, 104, 112], [24, 21.4, 92, 101], [22, 19.6, 106, 118], [44.5, 12.4, 122, 135], [38, 14, 126, 133]]) blaze(x, heightAt(x, z) + 1.2, z, 1.15, clock, x, ease(t - a) * (1 - ease((t - b) / 2)));
  }

  // Dragut beside his guns on the point that now bears his name, until a splinter strikes him on 18 June.
  function dragut(t, clock) {
    if (t < 39 || t > 63) return;
    const [x, z] = [8.4, -61.2], y = heightAt(x, z), k = ease((t - 39) / 1) * (1 - ease((t - 61.5) / 1.5)), down = ease((t - 57) / 0.6), face = 2.55, RICH = rgb('#8e2f3a');
    man('sipahi', x, y, z, face, 1.42 * k, down > 0.1 ? DO.dead : (clock % 7) < 3 ? DO.cheer : DO.stand, clock * 1.6, 0, { a: RICH, b: TRIM[3], own: 0.62, fall: -1.5 * down, id: 90201 });
    if (t > 57 && t < 59.4) for (let p = 0; p < 6; p++) { const a = (t - 57) / (1.1 + chance(p, 3)); puff(x + (chance(p, 1) - 0.5) * 2 * a, y + 0.4 + a * (1 + chance(p, 2)), z + (chance(p, 4) - 0.5) * 2 * a, 0.35 + a * 0.6, a, p * 3.1, 'dust'); if (t < 57.7) prop('stone', x + (chance(p, 6) - 0.5) * 3 * a, y + 3 * a - 3.4 * a * a, z + (chance(p, 8) - 0.5) * 3 * a, p, 0.16, { tilt: a * 9 }); }
    for (let i = 0; i < 3; i++) { const a = [0.5, 2.7, 4.6][i], run = ease((t - 57.4 - i * 0.25) / 0.9), r = 2.7 - run * 1.75, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; man(i === 1 ? 'volunteer' : 'corsair', px, heightAt(px, pz), pz, run > 0 ? -a : face + (i - 1) * 0.3, TALL * k, run > 0.95 ? DO.dig : run > 0 ? DO.charge : DO.stand, run > 0.95 ? clock * 0.9 + i : clock * 6, run > 0 && run < 0.95 ? 1 : 0, { a: i === 1 ? LINEN[1] : CLOTH[4], b: TRIM[i], own: 0.2 + i * 0.27, id: 90202 + i }); }
  }

  function flags(t) {
    const taken = t > FLAGS.elmoTaken && t < 151, back = t > FLAGS.elmoBack;
    for (const [x, z, up, size] of [[28.6, 1.3, 3.5, 4], [23.6, 23.4, 3, 3.6], [38.3, 18.6, 2.4, 3], [47, 15.6, 2.3, 3]]) if (x !== 47 || t < 119 || t > 141) prop('orderFlag', x, heightAt(x, z) + up * (size === 3 ? 1 - ruinAt('castile', t) * (x > 46 ? 0.8 : 0) : 1), z, 0.3, size, { phase: x });
    if (!taken && (t < FLAGS.elmoTaken || back)) prop('orderFlag', 24, heightAt(24, -42.2) + (back ? 0.5 : 1.6), -42.2, 0.3, (back ? ease((t - FLAGS.elmoBack) / 1.2) : 1) * 4, { phase: 2 });
    if (taken) prop('sultanFlag', 24, heightAt(24, -42.2) + 0.5, -42.2, 0.3, 4 * ease((t - FLAGS.elmoTaken) / 1), { phase: 2 });
  }
  return (t, clock, night) => { flags(t); camps(t, clock, night); harbour(t, clock, night); towns(t, clock, night); works(t, clock); dragut(t, clock); };
}
