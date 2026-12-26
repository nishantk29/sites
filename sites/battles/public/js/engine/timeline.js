// The scene engine's memory: where every figure stands at any moment. A battle is data (units with keyframes);
// stateAt(t) is a pure function, so scrubbing backwards is as cheap as playing. No DOM here, so tests can run it.

// Small seeded random number generator: the same battle always looks the same.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export const smooth = (u) => u * u * (3 - 2 * u);
const FIELDS = ['x', 'z', 'w', 'd', 'a', 'b', 'alive', 'wild'];
const DEFAULTS = { a: 0, b: 0, alive: 1, wild: 0 };

// Each key states only what changes; fill the rest from the key before.
export function fillKeys(keys) {
  let last = { ...DEFAULTS };
  return keys.map((k) => (last = { ...last, ...k }));
}

// A unit marked `through` keeps walking at the points along its way instead of stopping at each one. Every key gets the
// speed it is passed at: none where the unit turns back or halts, otherwise between the speeds before and after, and never
// so fast that it would overshoot a key. A leap of more than FAR is a unit being brought on or taken off, not a march.
const STEPS = ['x', 'z', 'w', 'd', 'a', 'b'], FAR = 200;
function passThrough(keys) {
  const legs = keys.slice(1).map((b, i) => {
    const a = keys[i], took = b.t - a.t, leap = took <= 0 || Math.hypot(b.x - a.x, b.z - a.z) > FAR;
    return { took, speed: leap ? null : Object.fromEntries(STEPS.map((f) => [f, (b[f] - a[f]) / took])) };
  });
  return keys.map((key, i) => {
    const p = legs[i - 1], q = legs[i], go = {};
    for (const f of STEPS) {
      const v = p?.speed?.[f] ?? null, w = q?.speed?.[f] ?? null;
      if (v === null || w === null) go[f] = i > 0 && p && !p.speed && w !== null ? w : 0; // brought on already marching
      else go[f] = v * w <= 0 ? 0 : (3 * (p.took + q.took)) / ((2 * q.took + p.took) / v + (q.took + 2 * p.took) / w);
    }
    return { ...key, go };
  });
}

export function poseAt(keys, t) {
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], took = b.t - a.t;
  const along = took > 0 ? Math.min(1, Math.max(0, (t - a.t) / took)) : 0, u = smooth(along);
  const out = {};
  for (const f of FIELDS) out[f] = a[f] + (b[f] - a[f]) * u;
  if (a.go) {
    const left = 1 - along, start = took * along * left * left, end = -took * along * along * left;
    for (const f of STEPS) out[f] += a.go[f] * start + b.go[f] * end;
  }
  return out;
}

// Where slot (u across, v front-to-back, both 0..1) of a formation stands. `a` turns it (degrees),
// `b` bows the middle towards the unit's front, which is -z before turning.
export function place(pose, u, v, out = [0, 0]) {
  const lx = (u - 0.5) * pose.w;
  const lz = (v - 0.5) * pose.d - pose.b * (1 - (2 * u - 1) ** 2);
  const r = (pose.a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  out[0] = pose.x + lx * c - lz * s;
  out[1] = pose.z + lx * s + lz * c;
  return out;
}

// The first moment the unit's surviving share drops to `left` or below, or Infinity.
export function fallTime(keys, left) {
  if (keys[keys.length - 1].alive > left) return Infinity;
  let lo = keys[0].t, hi = keys[keys.length - 1].t;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (poseAt(keys, mid).alive > left) lo = mid; else hi = mid;
  }
  return hi;
}

export function buildArmy(units, seed = 216) {
  const rand = rng(seed);
  return units.map((unit) => {
    const keys = unit.through ? passThrough(fillKeys(unit.keys)) : fillKeys(unit.keys);
    const first = keys[0];
    const cols = Math.max(1, Math.round(Math.sqrt((unit.figures * first.w) / Math.max(1, first.d))));
    const rows = Math.ceil(unit.figures / cols);
    const figures = [];
    for (let i = 0; i < unit.figures; i++) {
      const row = Math.floor(i / cols), inRow = row === rows - 1 ? unit.figures - row * cols : cols;
      const u = inRow === 1 ? 0.5 : (i - row * cols + 0.5) / inRow;
      const v = rows === 1 ? 0.5 : (row + 0.5) / rows;
      figures.push({ u, v, jx: rand() - 0.5, jz: rand() - 0.5, phase: rand() * Math.PI * 2, luck: rand() });
    }
    // Who falls first: mostly the outside of the formation, with chance mixed in.
    const order = figures.map((f) => ({ f, score: Math.min(f.u, 1 - f.u, f.v, 1 - f.v) * 2 + f.luck }))
      .sort((p, q) => p.score - q.score);
    order.forEach(({ f }, rank) => { f.falls = fallTime(keys, 1 - (rank + 0.5) / figures.length); });
    return { ...unit, keys, figures };
  });
}

export const chapterAt = (chapters, t) => {
  let i = 0;
  while (i < chapters.length - 1 && chapters[i + 1].t <= t) i++;
  return i;
};
