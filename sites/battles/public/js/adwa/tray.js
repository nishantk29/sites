// Adwa as basketwork, looking west as the Italian brigades marched. The country is one big coiled tray and its mountains
// are coiled lids. Whoever walks over the ground binds it in their own dyed grass, so the march can be read from the
// ground: three pale strands leave side by side, the hills come between them, and bare straw is left in the gaps. Then
// the Ethiopian colours come through the gaps and go round each strand in turn.
// This file says where everyone is and when each patch is bound. coil.js weaves it.
import { UNITS } from './battle.js';
import { HILLS } from './land.js';
import { buildArmy, place, poseAt, rng } from '../engine/timeline.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u;
export const END = 84, TRAY = { x: 3, z: 0, r: 80 }, COIL = 1.55;
// In the picture x runs north to the right and z runs west, away from us.
export const spot = (x, z) => [-z, -x];
/** The lids: middle, reach either way, height. Hills that would sit on top of a bigger one are left out. */
export const LIDS = HILLS.filter((h) => h.h > 4.4 && Math.hypot(h.x, h.z) < 74).map((h) => ({ x: -h.z, z: -h.x, rx: h.rz * 1.22, rz: h.rx * 1.22, h: h.h * 0.95 }));
export function heightAt(x, z) { let y = 0; for (const l of LIDS) { const r = Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz); if (r < 1) y = Math.max(y, l.h * lidShape(r)); } return y; }
/** A lid from its middle to its foot: a rounded knob, then a straight slope. The shader does the same sum. */
export const lidShape = (r) => (1 - Math.sqrt(r * r + 0.012) + 0.006) * 0.95;
export const dawn = (t) => ease((t - 5) / 13);

// Dyes: two colours and a line for each lord's men, plain cream with one dark line for Baratieri's brigades.
export const DYES = { italian: 0, askari: 1, court: 2, makonnen: 3, shewa: 4, guard: 5, tekle: 6, atikem: 7, taytu: 8, wale: 9, mikael: 10, mengesha: 11, alula: 12, gebeyehu: 13, oromo: 14 };
const dyeOf = (u) => (u.side === 'italy' ? (u.kind === 'askari' || u.id === 'gunsA' ? DYES.askari : DYES.italian) : DYES[u.id] ?? 2);
const army = buildArmy(UNITS, 1896);

export const SIDE = 176, HALF = SIDE / 2;
/** For every square of ground: when Baratieri's men first bind it and in what, then the same for Menelik's. */
export function* bound() {
  const map = new Float32Array(SIDE * SIDE * 4).fill(999), rand = rng(12), late = Float32Array.from({ length: SIDE * SIDE }, () => rand()), p = [0, 0];
  for (const unit of army) {
    if (unit.kind === 'staff') continue; const slot = unit.side === 'italy' ? 0 : 2, dye = dyeOf(unit), pad = unit.side === 'italy' ? 1.5 : 2.6, start = unit.side === 'italy' ? 20 : 60;
    for (let t = 0; t <= END + 12; t += 0.25) {
      if (t % 4 === 0) yield;
      const pose = poseAt(unit.keys, t); if (pose.alive < 0.05 || (unit.side === 'italy' && pose.alive < 0.56)) break; const a = (-pose.a * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), hw = pose.w / 2 + pad, hd = pose.d / 2 + pad, reach = Math.hypot(hw, hd), [cx, cz] = spot(pose.x, pose.z);
      for (let j = Math.max(0, Math.floor(cz - reach + HALF)); j <= Math.min(SIDE - 1, cz + reach + HALF); j++) for (let i = Math.max(0, Math.floor(cx - reach + HALF)); i <= Math.min(SIDE - 1, cx + reach + HALF); i++) {
        const dx = -(j + 0.5 - HALF) - pose.x, dz = -(i + 0.5 - HALF) - pose.z, u = (dx * c - dz * s) / hw, v = (dx * s + dz * c) / hd, k = j * SIDE + i, edge = u * u * u * u + v * v * v * v + late[k] * 0.45; if (edge > 1.15) continue;
        const when = t === 0 ? -9 : t + late[k] * 0.9; if (when < map[k * 4 + slot]) { map[k * 4 + slot] = when; map[k * 4 + slot + 1] = dye; }
      }
    }
  }
  return map;
}

export const CELL = { italian: 0, askari: 2, white: 4, green: 6, gold: 8, red: 10, horse: 12, gun: 14, court: 15, staff: 16, shot: 17, dust: 18, loose: 19, loosePale: 20 };
const DRESS = { gebeyehu: 'gold', makonnen: 'white', atikem: 'red', tekle: 'gold', taytu: 'red', shewa: 'white', guard: 'green', wale: 'gold', mikael: 'green', mengesha: 'red', alula: 'white' }, p = [0, 0], was = [0, 0];
/** Fills `up` with people, far to near: [x, y, z, size, cell, flip, tint, alpha], and `flat` with what is left where they fell. */
export function people(t, up, flat) {
  up.length = flat.length = 0;
  for (const unit of army) {
    const pose = poseAt(unit.keys, t), old = poseAt(unit.keys, t - 0.4), go = Math.hypot(pose.x - old.x, pose.z - old.z) > 0.08, italy = unit.side === 'italy', few = unit.kind === 'foot' ? 5 : unit.kind === 'horse' ? 3 : 11;
    unit.figures.forEach((f, i) => {
      if ((i * 7) % 11 >= few) return; const gone = t - f.falls; place(gone > 0 ? poseAt(unit.keys, f.falls) : pose, f.u, f.v, p); const loose = italy ? 0.9 : unit.kind === 'horse' ? 2.6 : 1.5, [x, z] = spot(p[0] + f.jx * loose, p[1] + f.jz * loose), y = heightAt(x, z);
      if (gone > 0) flat.push([x, y, z, 2.7, italy ? CELL.loosePale : CELL.loose, f.phase, f.luck, clamp(gone * 2)]); if (gone > 0.8) return;
      const step = go ? Math.floor(t * 2.6 + f.phase) & 1 : 0, kind = unit.kind, cell = kind === 'italian' ? CELL.italian + step : kind === 'askari' ? CELL.askari + step : kind === 'horse' ? CELL.horse + step : kind === 'gun' ? CELL.gun : kind === 'staff' ? CELL.staff : kind === 'court' ? (i % 4 === 1 ? CELL.court : CELL.red) : CELL[DRESS[unit.id]] + step;
      const size = kind === 'horse' ? 6 : kind === 'gun' ? 4 : cell === CELL.court ? 9 : kind === 'staff' ? 5.8 : italy ? 5 : 5.1, hop = go ? Math.abs(Math.sin(t * 8.1 + f.phase)) * 0.14 : 0; up.push([x, y + hop, z, size * (0.94 + f.luck * 0.12), cell, f.phase > 3.1 ? 1 : -1, f.luck, 1 - clamp(gone / 0.8)]);
      if (pose.wild > 0.15 && kind !== 'horse' && kind !== 'court' && !(gone > 0)) { const period = 2.6 + f.luck * 2.6, age = (t + f.phase * 3) % period; if (age < 0.18) up.push([x, y + size * 0.42, z - 0.1, 2.2, CELL.shot, 1, f.luck, 1 - age / 0.18]); if (age < 1.5) up.push([x + age * 0.5, y + size * 0.35 + age * 0.9, z - 0.05, 1.3 + age * 1.6, CELL.dust, 1, f.luck, 0.5 * (1 - age / 1.5)]); }
    });
  }
  up.sort((a, b) => b[2] - a[2]);
}
export function viewFor(width, height) { const wide = width / height > 1.35; return { aspect: width / height, fov: wide ? 0.6 : 0.68, eye: [3, wide ? 78 : 84, wide ? -104 : -100], look: [wide ? 3 : 4, 0, wide ? 1 : 0] }; }
