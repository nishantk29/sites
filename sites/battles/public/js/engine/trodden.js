// What the ground remembers: a small map that holds the first moment each patch was trodden, and how heavily, so that mud or dust
// spreads with the battle's clock (and draws back when the slider does). The painting programs read it.
const GRAIN = 1.5;

/**
 * `box` is the ground covered: { x (to either side), north, south }. `each(t, tread)` calls tread(x, z, reach) for everyone who is
 * moving at time t, `reach` being how far round him the ground is broken. `edge(z)` can make a part of the field lighter.
 */
export function troddenMap({ box, duration, each, edge = () => 1 }) {
  const WIDE = box.x * 2 * GRAIN, TALL = (box.south - box.north) * GRAIN, first = new Float32Array(WIDE * TALL).fill(Infinity), weight = new Float32Array(WIDE * TALL); let t = 0;
  const tread = (x, z, reach) => {
    const cx = Math.round((x + box.x) * GRAIN), cz = Math.round((z - box.north) * GRAIN);
    for (let a = -reach; a <= reach; a++) for (let b = -reach; b <= reach; b++) {
      const px = cx + a, pz = cz + b, k = pz * WIDE + px;
      if (px < 0 || pz < 0 || px >= WIDE || pz >= TALL) continue;
      if (t < first[k]) first[k] = t;
      weight[k] += reach;
    }
  };
  for (; t <= duration; t += 0.5) each(t, tread);
  // Soften both maps: trodden ground has no straight edges, though the men who trod it stood in ranks.
  // For the first moment, only near neighbours in time count, or a later crossing would hold back an early one.
  const soft = (src, early) => {
    const out = new Float32Array(src.length), R = [-3, -1, 0, 1, 3], near = [];
    for (let z = 0; z < TALL; z++) for (let x = 0; x < WIDE; x++) {
      near.length = 0; let least = Infinity, sum = 0, n = 0;
      for (const b of R) for (const a of R) { const px = x + a, pz = z + b; if (px < 0 || pz < 0 || px >= WIDE || pz >= TALL) continue; const v = src[pz * WIDE + px]; near.push(v); if (v < least) least = v; }
      for (const v of near) if (!early || v < least + 6) { sum += v; n++; }
      out[z * WIDE + x] = least === Infinity ? Infinity : sum / n;
    }
    return out;
  };
  const when = soft(first, true), heavy = soft(weight);
  // Ground nobody reached borrows its neighbour's moment, so that the edge of the mud is drawn by its weight alone.
  for (let pass = 0; pass < 5; pass++) { const now = when.slice(); for (let k = WIDE; k < when.length - WIDE; k++) if (now[k] === Infinity) when[k] = Math.min(now[k - 1], now[k + 1], now[k - WIDE], now[k + WIDE]); }
  const map = new Uint8Array(WIDE * TALL * 2);
  for (let k = 0; k < WIDE * TALL; k++) { map[k * 2] = when[k] === Infinity ? 255 : Math.round((when[k] / duration) * 254); map[k * 2 + 1] = Math.round(255 * (1 - Math.exp(-(heavy[k] / 12) * edge(Math.floor(k / WIDE) / GRAIN + box.north)))); }
  return { map, wide: WIDE, tall: TALL };
}
