// Powder, dust, spray and fire. Guns keep their own time by the page's clock, inside the spans battle.js gives them, so a
// battery goes on firing while the reader is still reading; how far the walls are down follows the battle's time.
import { BATTERIES, MINE, ruinAt } from './battle.js';
import { heightAt, isLand } from './harbour.js';
import { HITS, RUINS, TOPS, stands } from './works.js';
import { ASSAULTS, TALL, rungs, topNow } from './crowd.js';
import { DO } from './limbs.js';
import { chance, clamp, ease, set } from './tools.js';

export const GUNS = BATTERIES.flatMap((b) => {
  const dx = b.to[0] - b.x, dz = b.to[1] - b.z, l = Math.hypot(dx, dz), fx = dx / l, fz = dz / l;
  return Array.from({ length: b.guns }, (_, i) => {
    const o = (i - (b.guns - 1) / 2) * (b.bare ? 1 : 1.9), x = b.x - fz * o, z = b.z + fx * o, [work, up] = { elmoGuns: ['elmo', 1.7], angelo: ['angelo', 2.75], castile: ['castile', 1.5], michael: ['michael', 2.92] }[b.id] || [null, 0];
    return { b, i, x, z, fx, fz, y0: Math.max(0.35, heightAt(x, z)), up, work, y: 0, turn: Math.atan2(fx, -fz), size: b.bare ? 1 : 1.4, far: l, every: b.quick ? 1.1 : 3.1 + chance(i, b.x) * 1.1, lag: chance(b.z, i) * 4 };
  });
});
const firing = (b, t) => b.fire.some(([a, z]) => t >= a && t <= z);
/** Seconds since this gun last fired, or a large number. */
export function sinceShot(g, t, clock) { const age = (((clock + g.lag) % g.every) + g.every) % g.every; return firing(g.b, t - age) ? age : 99; }
export const kick = (age) => (age < 0.1 ? age * 7 : 0.7 * (1 - ease((age - 0.5) / 1.7)));

// Stones that come off each work, and the moment each one falls: when that work's ruin passes the stone's own number.
const STONES = [];
export function layStones() {
  RUINS.forEach((id, g) => {
    if (id === 'town') return;
    const [hx, hz, wide] = HITS[g], tops = Object.values(TOPS).flat().filter((p) => p.group === g).map((p) => ({ p, d: Math.hypot(p.x - hx, p.z - hz) })).filter((q) => q.d < wide * 1.7);
    for (let n = 0; n < 34 && tops.length; n++) {
      const { p, d } = tops[Math.floor(chance(n, g) * tops.length)], need = 0.08 + chance(n, g + 7) * 0.75 + d * 0.02; let at = Infinity;
      for (let t = 24; t < 166; t += 0.25) if (ruinAt(id, t) > need) { at = t + chance(n, 3); break; }
      if (at === Infinity) continue;
      const out = 0.5 + chance(n, g + 13) * 1.7, along = (chance(n, g + 19) - 0.5) * 1.2, x = p.x + p.nx * out - p.nz * along, z = p.z + p.nz * out + p.nx * along;
      STONES.push({ p, x, z, at, y: heightAt(x, z), size: 0.35 + chance(n, g + 23) * 0.55, kind: n % 3 ? 'stone' : 'slab', turn: n });
    }
  });
}

export function makeSmoke(cast) {
  const { puff, glow, prop } = cast;
  function cannonade(t, clock) {
    for (const g of GUNS) {
      const { b } = g; if (t < b.fire[0][0] - 1 || t > b.fire.at(-1)[1] + 7) continue;
      const age0 = (((clock + g.lag) % g.every) + g.every) % g.every;
      for (let n = 0, age = age0; age < 6.5; n++, age += g.every) {
        if (!firing(b, t - age)) continue;
        const k = Math.round((clock + g.lag - age) / g.every), seed = chance(k * 3.1 + g.i, b.x), mx = g.x + g.fx * 1.3 * g.size, mz = g.z + g.fz * 1.3 * g.size, my = g.y + 0.56 * g.size;
        if (age < 0.18) { puff(mx + g.fx * 0.5, my, mz + g.fz * 0.5, 0.95, 0.1, seed, 'flame'); puff(mx + g.fx * 1.3, my, mz + g.fz * 1.3, 0.55, 0.2, seed + 3, 'flame'); }
        glow(mx, mz, Math.max(0, 1 - age * 3.2), 8);
        // The smoke jumps out, slows, then rolls away downwind, low over the water.
        for (let p = 0; p < 4; p++) {
          const a = age / (2.5 + p * 0.7), o = (1 - Math.exp(-age * 2.2)) * (1 + p * 0.85), sway = chance(seed, p) - 0.5;
          puff(mx + g.fx * o + age * 0.42 + sway * o * 0.5, my + a * (0.5 + p * 0.35) + sway * 0.3, mz + g.fz * o - age * 0.22 - sway * o * 0.4, (0.38 + Math.sqrt(clamp(a)) * 1.15) * (1 - p * 0.08), a, seed * 7 + p, 'smoke');
        }
        const fly = 0.35 + g.far * 0.016, tx = b.to[0] + (chance(seed, 1) - 0.5) * 3, tz = b.to[1] + (chance(seed, 2) - 0.5) * 3, wet = !isLand(tx, tz), ty = wet ? 0 : heightAt(tx, tz) + (b.side === 'ottoman' ? 0.7 : 0.1);
        if (age < fly) { const u = age / fly; if (!cast.close(g.x + (tx - g.x) * u, g.z + (tz - g.z) * u, 7)) prop('ball', g.x + (tx - g.x) * u, my + (ty - my) * u + Math.sin(u * Math.PI) * g.far * 0.1, g.z + (tz - g.z) * u, 0, 0.34); } else {
          const a = (age - fly) / (wet ? 1.1 : 1.9);
          if (a < 1) for (let p = 0; p < (wet ? 7 : 4); p++) puff(tx + (chance(seed, p + 4) - 0.5) * (wet ? 0.3 + a * 1.2 : 0.6 + a * 2.2), ty + (wet ? 4.4 * a * (1.1 - a) * (0.5 + p * 0.2) : 1.5 * Math.sin(Math.min(1, a * 1.2) * 2.2) * (0.5 + p * 0.3)), tz + (chance(seed, p + 9) - 0.5) * a * 1.4, wet ? 0.3 + a * 0.35 : 0.4 + Math.sqrt(a) * 0.95, a, seed * 5 + p, wet ? 'spray' : 'dust');
          if (!wet && a < 0.5) for (let p = 0; p < 4; p++) { const v = a * 2; prop('stone', tx + (chance(seed, p + 20) - 0.5) * 4.5 * v, ty + 2.6 * v - 3.4 * v * v, tz + (chance(seed, p + 30) - 0.5) * 4.5 * v, p + v * 5, 0.2, { tilt: v * 6 }); }
        }
      }
    }
  }
  function stones(t) {
    for (const s of STONES) {
      const age = t - s.at; if (age < 0 || !cast.close(s.x, s.z, 1e3)) continue;
      const u = clamp(age / 0.65), fall = u * u;
      prop(s.kind, s.p.x + (s.x - s.p.x) * u, s.p.top + (s.y - s.p.top) * fall + 0.05, s.p.z + (s.z - s.p.z) * u, s.turn + u * 2, s.size, { tilt: (1 - u) * 5 });
      if (age > 0.5 && age < 2.2) puff(s.x, s.y + 0.3 + (age - 0.5) * 0.4, s.z, 0.6 + age * 0.35, (age - 0.5) / 1.7, s.turn * 1.7, 'dust');
    }
    for (let g = 0; g < 6; g++) { const r = ruinAt(RUINS[g], t); if (r > 0.02) for (let n = 0; n < 9; n++) { const a = n * 2.4 + g, d = 1.4 + chance(n, g) * HITS[g][2] * 1.6, x = HITS[g][0] + Math.cos(a) * d, z = HITS[g][1] + Math.sin(a) * d; if (isLand(x, z)) prop('scar', x, heightAt(x, z) + 0.05, z, a, 1.8 * clamp(r * 3 - n * 0.2), {}); } }
  }
  /** Ladders, fire hoops, wildfire pots and boiling pitch: what goes up and down a wall while it is stormed. */
  function storm(t, clock) {
    for (const s of ASSAULTS) {
      if (t < s.from - 0.8 || t > s.to + 6) continue;
      const marks = rungs(s), up = ease((t - s.from + 0.8) / 0.8), down = ease((t - s.to) / 0.9), hot = t > s.from && t < s.to;
      marks.forEach((p, i) => {
        const fx = p.x + p.nx * 1.45, fz = p.z + p.nz * 1.45, y = heightAt(fx, fz), high = topNow(p, t) - y + 0.25, lean = Math.atan2(0.95, high);
        prop('ladder', fx, y, fz, Math.atan2(-p.nx, p.nz), Math.hypot(high, 0.95), { tilt: (1.5 - (1.5 + lean) * up) + down * (1.45 + lean) });
        if (!hot) return;
        const seed = i * 1.37 + s.from, u = ((clock * 0.3 + seed) % 1);
        const q = TOPS[s.wall][(TOPS[s.wall].indexOf(p) + 2 + i) % TOPS[s.wall].length], out = 0.4 + Math.max(0, u - 0.12) * 7.5, x = q.x + q.nx * out, z = q.z + q.nz * out, top = topNow(q, t) + 0.45, low = heightAt(x, z) + 0.45, v = clamp((u - 0.12) / 0.3), hy = u < 0.42 ? top + (low - top) * v * v : low + Math.abs(Math.sin((u - 0.42) * 14)) * 0.35 * (1 - u);
        const live = ease(u * 9) * ease((1 - u) * 6); // a burning hoop
        prop('hoop', x, hy, z, Math.atan2(q.nx, -q.nz), 1.05 * live, { tilt: -u * 22 });
        for (let k = 0; k < 9; k++) { const a = k * 0.698 + u * 22; puff(x + q.nx * Math.cos(a) * 0.47, hy + 0.08 + Math.sin(a) * 0.49, z + q.nz * Math.cos(a) * 0.47, 0.2 * live, 0.15 + ((clock * 2 + k * 0.3) % 0.5), seed + k, 'flame'); }
        puff(x, hy + 0.9, z, 0.5 * live, 0.3 + (clock * 0.6 + seed) % 0.5, seed, 'dark'); glow(x, z, 0.5 * live, 3.4);
        const w = ((clock * 0.42 + seed * 2.3) % 1), fly = clamp(w / 0.42), px = p.x + p.nx * (0.4 + fly * 2.6) + p.nz * 0.8, pz = p.z + p.nz * (0.4 + fly * 2.6) - p.nx * 0.8, ground = heightAt(px, pz); // wildfire
        if (w < 0.42) { const py = topNow(p, t) + 1.1 + (ground - topNow(p, t) - 1.1) * fly * fly + fly * 0.5 * (1 - fly) * 4; prop('pot', px, py, pz, w * 9, 0.3, { tilt: w * 14 }); puff(px, py + 0.15, pz, 0.2, 0.2, seed, 'flame'); }
        else { const a = (w - 0.42) / 0.58; for (let k = 0; k < 4; k++) puff(px + (k - 1.5) * 0.42 * (0.4 + a), ground + 0.25 + a * 0.5 + (k % 2) * 0.2, pz + (chance(k, i) - 0.5) * 0.7, 0.55 * (1 - a * 0.6), a * 0.85, seed + k * 2, 'flame'); glow(px, pz, 0.8 * (1 - a), 4); }
        if (i % 2 === 0) { const c = topNow(p, t); prop('cauldron', p.x + p.nz * 0.7, c, p.z - p.nx * 0.7, 0, 1.1, { tilt: 0 }); for (let k = 0; k < 5; k++) { const a = (clock * 1.3 + k / 5 + seed) % 1; puff(p.x + p.nz * 0.7 + p.nx * (0.45 + a * 0.35), c + 0.4 - a * a * (c - y), p.z - p.nx * 0.7 + p.nz * (0.45 + a * 0.35), 0.17 + a * 0.2, 0.2 + a * 0.3, k + seed, 'dark'); } }
      });
    }
    // Part of the wall at Castile goes up.
    for (let p = 0; p < 18; p++) { const a = (t - MINE.t) / (2.6 + chance(p, 8) * 1.8), r = Math.sqrt(clamp(a)); puff(MINE.x + (chance(p, 1) - 0.5) * 8 * r, 1.6 + r * (2 + chance(p, 3) * 5) - a * 1.5, MINE.z + 1.6 + (chance(p, 2) - 0.5) * 6 * r, 0.9 + r * 1.9, a, p * 3.3, a < 0.1 ? 'flame' : p % 3 ? 'dust' : 'dark'); }
    if (t > MINE.t && t < MINE.t + 1.6) for (let p = 0; p < 16; p++) { const v = (t - MINE.t) / 1.6, a = p * 2.4; prop(p % 3 ? 'stone' : 'slab', MINE.x + Math.cos(a) * v * (2 + (p % 5)), 2 + v * (9 - (p % 4)) - v * v * 11, MINE.z + 1.6 + Math.sin(a) * v * (2 + (p % 4)), a, 0.4 + (p % 3) * 0.15, { tilt: v * 9 }); glow(MINE.x, MINE.z + 1.6, Math.max(0, 1 - (t - MINE.t) * 1.2), 10); }
  }
  // Every battery has its crew: one rams, one hauls on the trail, one stands by with the match.
  const CREW = set('#7d4b56', '#5f8049', '#e2d3b0', '#ad3d2b', '#98352a');
  function guns(t, clock) {
    for (const [n, g] of GUNS.entries()) {
      const k = Math.min(ease((t - g.b.from) / 1.2), 1 - ease((t - g.b.until) / 1.2)); if (k <= 0) continue;
      const age = sinceShot(g, t, clock), back = kick(age) * g.size, x = g.x - g.fx * back, z = g.z - g.fz * back, floor = g.b.bare ? g.y : heightAt(x, z);
      prop('gun', x, floor, z, g.turn, g.size * k, { tilt: age < 0.2 ? 0.05 : 0 });
      const ours = g.b.side === 'order', kind = ours ? 'garrison' : g.i % 2 ? 'volunteer' : 'corsair', a = ours ? CREW[3 + (g.i % 2)] : CREW[g.i % 3];
      if (!g.b.bare || g.b.quick) for (const [c, [o, d]] of [[0.95, 0.75], [-0.8, -1.25], [0.85, -0.85]].entries()) { const mx = g.x + g.fx * d * g.size - g.fz * o, mz = g.z + g.fz * d * g.size + g.fx * o; cast.man(c === 1 ? 'hand' : kind, mx, g.b.quick ? g.y : heightAt(mx, mz), mz, g.turn + (c === 0 ? -1.3 : 0), TALL * 0.95 * k, c === 0 ? (age < 1.8 ? DO.dig : DO.load) : c === 1 ? (age < 2 ? DO.haul : DO.stand) : DO.aim, clock * 4 + c + g.i, 0, { a: c === 1 ? CREW[2] : a, b: CREW[2], own: chance(g.i, c + g.x), id: 91001 + n * 4 + c }); }
      if (!g.b.bare) for (const o of g.i ? [0.95] : [-0.95, 0.95]) { const bx = g.x + g.fx * 1.05 - g.fz * o, bz = g.z + g.fz * 1.05 + g.fx * o; prop('gabion', bx, heightAt(bx, bz) - 0.05, bz, o, 1.5 * k); }
      else if (g.b.quick) prop('gabion', g.x + g.fz * 0.5 + g.fx, g.y - 0.3, g.z - g.fx * 0.5 + g.fz, g.i, 1.1 * k);
    }
  }
  // A gun on a wall comes down with it.
  const settle = (t) => { for (const g of GUNS) g.y = g.y0 + (g.work ? g.up * stands(RUINS.indexOf(g.work), g.x, g.z, ruinAt(g.work, t)) : 0); };
  return (t, clock) => { settle(t); stones(t); guns(t, clock); storm(t, clock); cannonade(t, clock); };
}
