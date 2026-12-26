// What stands on Adwa's ground besides the two armies: the town, the churches and camps, trees, the painted peaks,
// the villages, the camp's people and cattle, and the trodden ground the armies leave behind. Only places and
// sizes here, no drawing, and nothing in it is counted as a soldier.
import { poseAt, rng } from '../engine/timeline.js';
import { FIELD, HILLS, heightAt, streamDistance } from './land.js';
import { PLACES } from './battle.js';

// Where nothing grows, because a tree would stand between the reader's eye (views.js) and the people it is there to see:
// x, z, how far round. Arimondi's brigade, Dabormida's, the court, the first yards of the night march, and four spots the reader
// walks right up to, where a tree would have to fade away before him.
const OPEN = [[14, -5, 12], [-2, -38, 11], [-34, 31, 9], [32, 29, 6], [28, 39.8, 2], [6, 27.8, 2], [-29.5, 17.7, 1], [-10, 38, 1]];

// Things that stand still: [cell, x, z, height, sways in the wind?]
export function scenery() {
  const rand = rng(1888), out = [];
  const [ax, az] = PLACES.adwa;
  for (let i = 0; i < 16; i++) { const a = rand() * 6.28, r = 2 + rand() * 7; out.push(['hut', ax + Math.cos(a) * r * 0.8, az + Math.sin(a) * r, 3.6 + rand() * 0.8]); }
  for (const [dx, dz] of [[0, -1], [-4, 6], [3, -8]]) out.push(['church', ax + dx, az + dz, 6]);
  // Churches the accounts name: Enda Abba Garima, Enda Kidane Meret and Mariam Shavitu.
  out.push(['church', -47, 36, 5.4], ['church', PLACES.endaKidaneMeret[0] - 5, PLACES.endaKidaneMeret[1] - 9, 5.4], ['church', PLACES.mariamShavitu[0] - 3, PLACES.mariamShavitu[1] + 1, 5.6]);
  // Hamlets of round thatched houses on the valley floors the armies cross.
  for (const [cx, cz, n] of [[-24, -36, 5], [44, 12, 5], [34, -22, 4], [-2, -50, 4], [23, 23, 4], [56, -30, 4], [-34, 20, 3], [8, 14, 3]]) {
    for (let i = 0; i < n; i++) { const x = cx + (rand() - 0.5) * 9, z = cz + (rand() - 0.5) * 7; if (heightAt(x, z) < 2.5) out.push(['hut', x, z, 3.3 + rand() * 0.8]); }
  }
  // The camps round the town; the emperor's tent was red.
  out.push(['redTent', -68, 12, 5.6]);
  for (const [cx, cz, n] of [[-66, 20, 9], [-70, -8, 8], [-58, 0, 7], [-57, 28, 5], [-68, 34, 5], [-57, -12, 5], [-63, -18, 4], [-69, -26, 5], [-52, -30, 5], [-41, -50, 3], [-66, 3, 4]]) {
    for (let i = 0; i < n; i++) out.push(['tent', cx + (rand() - 0.5) * 9, cz + (rand() - 0.5) * 13, 3.2 + rand() * 0.6]);
    out.push(['fire', cx + 1, cz + 2, 2.2], ['woman', cx - 2 + rand() * 4, cz + 4, 4.5], ['zebu', cx + 4, cz - 3 + rand() * 6, 3.2]);
  }
  // Flat-topped acacias and candelabra trees on the low ground and the lower slopes; junipers higher up.
  for (let i = 0; i < 150 && out.length < 250; i++) {
    const x = (rand() - 0.5) * 2 * (FIELD.x - 3), z = (rand() - 0.5) * 2 * (FIELD.z - 3), h = heightAt(x, z), r = rand();
    if (streamDistance(x, z) < 3 || h > 6) continue;
    if (OPEN.some(([ox, oz, r]) => Math.hypot(x - ox, z - oz) < r)) continue;
    if (h > 0.8 || r < 0.45) out.push([h > 3 ? 'tree2' : r < 0.25 ? 'euphorbia' : 'tree', x, z, 4.6 + rand() * 2.4, 1]);
  }
  return out;
}

// The painted peaks: one or more on every mountain high enough that no unit is asked to stand there.
export function peaks() {
  const out = [];
  HILLS.forEach((m, i) => {
    if (m.h < 7) return;
    const n = m.rx > 16 ? 3 : m.rx > 11 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const x = m.x + (n === 1 ? 0 : (k / (n - 1) - 0.5) * m.rx * 1.3), z = m.z + (k % 2 ? -1.5 : 0.5), tall = (m.h + 3) * (k % 2 ? 1 : 1.3);
      out.push([`peak${(i + k) % 3}`, x, z, tall, tall * 0.74]);
    }
  });
  return out;
}

// Ground a unit has gone over: a mark every couple of field units along its road, with the moment it was made.
export function trails(army, duration) {
  const out = [];
  for (const u of army) {
    if (u.kind === 'court' || u.kind === 'staff') continue;
    let last = poseAt(u.keys, 0);
    for (let t = 0.5; t <= duration; t += 0.5) {
      const p = poseAt(u.keys, t), dx = p.x - last.x, dz = p.z - last.z;
      if (Math.hypot(dx, dz) < 3.2) continue;
      out.push({ t, x: (p.x + last.x) / 2, z: (p.z + last.z) / 2, angle: Math.atan2(-dx, dz), wide: Math.min(9, Math.max(3, (p.w + p.d) / 2)) });
      last = p;
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

// The mule roads between the town and the passes, as lines of worn ground: [x, z, angle].
export function paths() {
  const P = PLACES, out = [];
  const roads = [[P.adwa, [-44, 10], P.endaKidaneMeret, [-6, 27], P.kidaneMeretPass, [34, 16], P.gundapta, [74, 10]],
    [P.adwa, [-48, -22], P.mariamShavitu, [0, -30], P.rebbiArienni, P.gundapta], [[-48, -22], [-41, -44], [-30, -70]]];
  for (const road of roads) for (let i = 0; i < road.length - 1; i++) {
    const [ax, az] = road[i], [bx, bz] = road[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2.6);
    for (let k = 0; k < n; k++) { const u = (k + 0.5) / n; out.push([ax + (bx - ax) * u + Math.sin(k * 1.7 + i) * 0.5, az + (bz - az) * u + Math.cos(k * 1.3) * 0.5, Math.atan2(-(bx - ax), bz - az)]); }
  }
  return out;
}
