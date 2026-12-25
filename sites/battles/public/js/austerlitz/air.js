// What hangs in the air: powder smoke, first at the muzzles and then in banks over the firing line, chimney smoke, torn mist
// low in the valleys, and the crows. Every piece is a function of the time, so going back in the battle takes the smoke back too.
import { rng } from '../engine/timeline.js';
import { SORT } from './trees.js';

const WIND = [0.42, -0.16]; // units a second, from the south-west
export const MOST = 620;

export function weather({ fires, chimneys, heightAt }) {
  const puffs = [], wisps = [], rand = rng(41);
  fires.forEach((f, k) => { const r = rng(k * 77 + 5), many = f.n * 1.8; for (let j = 0; j < many; j++) puffs.push({ born: f.t0 + ((j + r()) / many) * (f.t1 - f.t0), x: f.x + (r() - 0.5) * 2 * f.r, z: f.z + (r() - 0.5) * 2 * f.r, seed: r() * 10, big: f.guns ? 1.5 : 1.1, life: 6 + r() * 7 }); });
  // Mist lies where the ground is low, so that is where its loose shreds are.
  while (wisps.length < 74) { const x = rand() * 84 - 74, z = rand() * 128 - 62, y = heightAt(x, z); if (y < 1.5) wisps.push({ x, z, seed: rand() * 10, wide: 4 + rand() * 5, pace: 0.5 + rand() * 0.7, beat: rand() }); }
  // The fires the French lit along their line when it grew dark.
  const camp = [[-13.5, 24], [-22.5, 23.5], [-10, 18], [-17, 14], [-4.5, 26.5], [-11.5, 27.5], [-17, 27.5], [-26, 27], [-31, 26.5], [-21, 31], [-36, 33], [-8, 23.5], [-15, 18.5], [-24.5, 18], [-13, 33], [-17, 36]];
  const pool = [], list = [];
  const put = (x, y, z, size, seed, strong, age, flash) => { const p = pool[list.length] ?? (pool[list.length] = new Array(9)); p[0] = x; p[1] = y; p[2] = z; p[3] = size; p[4] = seed; p[5] = strong; p[6] = age; p[7] = flash; list.push(p); };

  /** Fills `out` far to near. `mist` is [height of its top, how thick]; `dusk` runs from 0 to 1 as it gets dark. */
  function fill(out, t, clock, forward, eye, shots, count, mist, dusk) {
    list.length = 0;
    for (const p of puffs) {
      const age = t - p.born; if (age < 0 || age > p.life) continue;
      const k = age / p.life; put(p.x + age * WIND[0], heightAt(p.x, p.z) + 0.7 + k * 1.5, p.z + age * WIND[1], (0.9 + Math.sqrt(k) * 3.1) * p.big, p.seed, Math.min(1, age * 2) * (1 - k) ** 1.2 * 0.5, k, 0);
    }
    for (let i = 0; i < count && list.length < 420; i++) {
      const s = shots[i], k = s.age / 2.6, out2 = (1 - Math.exp(-s.age * 5)) * 0.75 * s.size;
      put(s.x + s.dx * out2 + s.age * WIND[0], s.y + s.age * 0.16, s.z + s.dz * out2 + s.age * WIND[1], (0.16 + Math.sqrt(k) * 0.85) * s.size, s.seed * 3 + i, Math.min(1, s.age * 14) * (1 - k) ** 1.1 * 0.92, k, s.age < 0.13 ? 1 : 0);
    }
    chimneys.forEach(([x, y, z, seed], i) => {
      if (Math.hypot(x - eye[0], z - eye[2]) > 95) return;
      for (let j = 0; j < 4; j++) { const age = (clock * 0.16 + seed * 7 + j / 4) % 1; put(x + age * 2.6 * WIND[0] * 2 + Math.sin(age * 5 + i) * 0.12, y + 0.1 + age * 2.5 * (1 - age * 0.3), z + age * 2.6 * WIND[1] * 2, 0.16 + age * 0.75, seed * 10 + j, 0.42 * Math.min(1, age * 6) * (1 - age), 0.4, 0); }
    });
    if (dusk > 0) camp.forEach(([x, z], i) => {
      const up = Math.min(1, dusk * 3 - i * 0.12), y = heightAt(x, z), lick = 0.85 + 0.15 * Math.sin(clock * 9 + i * 2) * Math.sin(clock * 5.3 + i); if (up <= 0) return;
      put(x, y - 0.4, z, 4.4 * lick, i + 0.5, 0.06, 0.1, up * 0.5); put(x, y + 0.02, z, 0.78 * up * lick, i, 0.06, 0.1, up);
      for (let j = 0; j < 4; j++) { const age = (clock * 0.13 + i * 0.37 + j / 4) % 1; put(x + age * 2.4 * WIND[0] * 2, y + 0.7 + age * 2.6, z + age * 2.4 * WIND[1] * 2, 0.25 + age * 0.9, i * 3 + j, 0.4 * up * Math.min(1, age * 5) * (1 - age), 0.4, 0); }
    });
    if (mist[1] > 0.02) for (const w of wisps) {
      const run = (clock * 0.010 * w.pace + t * 0.004 + w.beat) % 1, x = w.x + (run - 0.5) * 13, z = w.z - (run - 0.5) * 5, y = Math.max(heightAt(x, z) + 0.2, mist[0] - 1.6 + Math.sin(w.seed) * 0.8), near = Math.hypot(x - eye[0], y - eye[1], z - eye[2]);
      if (y > mist[0] + 0.7 || near < 12 || near > 120) continue;
      put(x, y, z, w.wide, w.seed, Math.sin(run * Math.PI) * Math.min(1, mist[1] * 1.6) * 0.5 * Math.min(1, (near - 12) / 14), 0.3, -1);
    }
    for (const p of list) p[8] = p[0] * forward[0] + p[2] * forward[2];
    list.sort((a, b) => b[8] - a[8]);
    out.n = 0; for (const p of list) out.add(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7]); out.send();
  }
  // A few flocks of crows that turn over the fields and beat their wings now and then.
  function crows(out, clock, eye) {
    out.n = 0;
    for (const [x, z, r, n, high] of [[-20, 30, 11, 9, 5.5], [2, -12, 14, 8, 6.5], [-30, 50, 12, 9, 5], [-6, 8, 9, 6, 7]]) for (let i = 0; i < n; i++) {
      const a = clock * (0.16 + (i % 3) * 0.012) + i * 0.33 + x, far = r * (0.8 + 0.25 * Math.sin(i * 2.4)), px = x + Math.cos(a) * far, pz = z + Math.sin(a) * far * 0.7;
      if (Math.hypot(px - eye[0], pz - eye[2]) < 17) continue; // one that crosses close by would fill the picture
      out.add(px, heightAt(px, pz) + high + Math.sin(clock * 0.6 + i * 1.7) * 0.6, pz, 0.62, SORT.crow + (Math.sin(clock * 9 + i * 2.1) * Math.sin(clock * 0.7 + i) > 0 ? 1 : 0), 1, 0.85, 0);
    }
    out.send();
  }
  return { fill, crows };
}
