// Writes a level down as plain data. Heights are in tiles above zero, lengths in tiles; everything the rules read is in
// units (32 to a tile) with y growing downwards, so a height h becomes y = -h * 32.
export const T = 32;
const y = (h) => -h * T;

// land: a list of stretches from left to right.
//   [len, h]        flat ground at height h
//   [len, h, h2]    a slope from h to h2
//   [len]           a gap
//   [len, h, h2, look]   'deck' is the boards of the iron bridge, 'ice' is slippery, 'belt' and 'back' carry her right and left
export function level(meta, land, place) {
  const L = {
    ...meta, land: [], blocks: [], shelves: [], movers: [], wheels: [], sheets: [], brambles: [], wires: [],
    bulbs: [], glass: [], cells: [], boots: [], posts: [], mobs: [], props: [], signs: [], arena: null, end: null,
    ropes: [], winds: [], kites: [], spans: [], water: null,
    drifts: [], stoves: [], icicles: [], cold: 0, fog: 0,
    tanks: [], rotors: [], sparks: [],
  };
  let x = 0;
  for (const [len, h, h2 = h, look] of land) {
    if (h !== undefined) L.land.push({ x0: x * T, x1: (x + len) * T, y0: y(h), y1: y(h2), ...(look ? { look } : {}) });
    x += len;
  }
  L.w = x * T;
  const top = (tx) => { const s = L.land.find((g) => tx * T >= g.x0 && tx * T < g.x1); return s ? -(s.y0 + (s.y1 - s.y0) * (tx * T - s.x0) / (s.x1 - s.x0)) / T : 0; };
  const bulb = (bx, bh) => L.bulbs.push({ x: bx * T, y: y(bh) });
  const p = {
    top,
    // a solid thing: a cottage, a crate, a wall. h is its top, tall its height
    block: (bx, h, len, tall, look = 'crate') => L.blocks.push({ x0: bx * T, x1: (bx + len) * T, y0: y(h), y1: y(h - tall), look }),
    // a shelf you can jump up through
    shelf: (bx, h, len, look = 'plank') => L.shelves.push({ x0: bx * T, x1: (bx + len) * T, y: y(h), look }),
    // a shelf that travels dx, dh and back in `period` steps
    mover: (bx, h, len, dx, dh, period, at = 0, look = 'cradle') => L.movers.push({ x: bx * T, y: y(h), len: len * T, dx: dx * T, dy: y(dh), period, at, look }),
    // a cable car: like a mover, but it sinks up to `sink` tiles while she stands on it and climbs back when she leaves
    car: (bx, h, len, sink, dx = 0, dh = 0, period = 240, at = 0) => L.movers.push({ x: bx * T, y: y(h), len: len * T, dx: dx * T, dy: y(dh), period, at, sink: sink * T, look: 'car' }),
    // a line hanging from (bx, h) that the pole can catch by its end. With dx or dh its top travels, like a ferry's hook
    rope: (bx, h, len, dx = 0, dh = 0, period = 240, at = 0) => L.ropes.push({ x: bx * T, y: y(h), len: len * T, dx: dx * T, dy: y(dh), period, at }),
    // a ferry's hook: the pole catches it at height h and it goes from x0 to x1 and back
    ferry: (x0, x1, h, period, at = 0) => L.ropes.push({ x: x0 * T, y: y(h + 1.4), len: 1.4 * T, dx: (x1 - x0) * T, dy: 0, period, at }),
    // moving air between two heights: `push` sideways, `lift` upwards. With a period it blows for `on` steps of each
    wind: (x0, len, h0, h1, push, lift = 0, period = 0, on = 0, at = 0) => L.winds.push({ x0: x0 * T, x1: (x0 + len) * T, y0: y(h1), y1: y(h0), push, lift, period, on, at }),
    kite: (bx, h) => L.kites.push({ x: bx * T, y: y(h) }),
    // the iron bridge overhead: only a picture, the ropes hang from it
    span: (x0, x1, h) => L.spans.push({ x0: x0 * T, x1: x1 * T, y: y(h) }),
    // deep snow, laid in tiles so the pole can clear it one stretch at a time
    drift: (bx, len, h = top(bx + 0.5)) => { for (let i = 0; i < len; i++) L.drifts.push({ x0: (bx + i) * T, x1: (bx + i + 1) * T, y: y(h) }); },
    // a stove in a hut keeps her warm; `cold` is how many seconds she lasts away from one
    stove: (bx, h = top(bx)) => L.stoves.push({ x: bx * T, y: y(h) }),
    cold: (seconds) => { L.cold = seconds; },
    icicle: (bx, h) => L.icicles.push({ x: bx * T, y: y(h) }),
    // how many tiles she can see in blowing snow
    fog: (tiles) => { L.fog = tiles; },
    // a chamber that starts to fill, `rate` tiles a second, once she is inside. Its valve empties it, and opens its gate if it has one
    tank: (x0, len, h0, h1, rate, vx, vh = top(vx)) => L.tanks.push({ x0: x0 * T, x1: (x0 + len) * T, y0: y(h0), y1: y(h1), rate: rate * T / 60, x: vx * T, y: y(vh) }),
    gate: (bx, h, tall) => L.blocks.push({ x0: bx * T, x1: (bx + 0.7) * T, y0: y(h + tall), y1: y(h), look: 'gate', gate: L.tanks.length - 1 }),
    // blades that turn round (bx, h); they hurt, the hub does not
    rotor: (bx, h, r, n, period) => L.rotors.push({ x: bx * T, y: y(h), r: r * T, n, period }),
    // a gap that sparks from h up to h + tall for `on` steps out of every `period`
    spark: (bx, h, tall, period, on, at = 0) => L.sparks.push({ x: bx * T, y0: y(h + tall), y1: y(h), period, on, at }),
    // puts current through the last wire for `on` steps out of every `period`
    live: (period, on, at = 0) => { L.wires.at(-1).live = { period, on, at }; },
    water: (h) => { L.water = y(h); },
    wheel: (bx, h, r, n, period) => L.wheels.push({ x: bx * T, y: y(h), r: r * T, n, period, len: 2.1 * T }),
    sheet: (bx, h, len, look = 0) => L.sheets.push({ x0: bx * T, x1: (bx + len) * T, y: y(h), look }),
    bramble: (bx, len, h = top(bx + len / 2)) => L.brambles.push({ x0: bx * T, x1: (bx + len) * T, y: y(h) }),
    // a wire from pole top to pole top; `n` bulbs hang along it
    wire: (x0, h0, x1, h1, sag = 1, n = 0) => {
      const w = { x0: x0 * T, y0: y(h0), x1: x1 * T, y1: y(h1), sag: sag * T };
      L.wires.push(w);
      for (let i = 1; i <= n; i++) { const wx = w.x0 + (w.x1 - w.x0) * i / (n + 1); L.bulbs.push({ x: wx, y: wireY(w, wx) + 30, hung: true }); }
    },
    row: (bx, h, n, gap = 1) => { for (let i = 0; i < n; i++) bulb(bx + i * gap, h); },
    // bulbs along the path of a jump
    arc: (x0, x1, h, rise, n = 5) => { for (let i = 0; i < n; i++) { const t = i / (n - 1); bulb(x0 + (x1 - x0) * t, h + rise * 4 * t * (1 - t)); } },
    glass: (bx, h, colour) => L.glass.push({ x: bx * T, y: y(h), colour }),
    cell: (bx, h) => L.cells.push({ x: bx * T, y: y(h) }),
    boots: (bx, h) => L.boots.push({ x: bx * T, y: y(h) }),
    // a junction pole: where you come back to
    post: (bx, h = top(bx)) => L.posts.push({ x: bx * T, y: y(h) }),
    snarl: (bx, a, b, h = top(bx)) => L.mobs.push({ kind: 'snarl', x: bx * T, y: y(h), a: a * T, b: b * T }),
    magpie: (bx, h, reach = 8) => L.mobs.push({ kind: 'magpie', x: bx * T, y: y(h), reach: reach * T }),
    sulk: (bx, h, period = 170, at = 0, span = 0) => L.mobs.push({ kind: 'sulk', x: bx * T, y: y(h), period, at, span: span * T }),
    // a swift flies the same figure of eight all night: `span` tiles to each side, `rise` up and down
    swift: (bx, h, span = 4, rise = 1.2, period = 200, at = 0) => L.mobs.push({ kind: 'swift', x: bx * T, y: y(h), span: span * T, rise: rise * T, period, at }),
    // a stoat waits under the snow and leaps when she comes near
    stoat: (bx, h = top(bx)) => L.mobs.push({ kind: 'stoat', x: bx * T, y: y(h) }),
    prop: (kind, bx, h = top(bx), o = {}) => L.props.push({ kind, x: bx * T, y: y(h), ...o }),
    sign: (bx, touch, keys) => L.signs.push({ x: bx * T, touch, keys }),
    arena: (x0, x1, h, posts) => { L.arena = { x0: x0 * T, x1: x1 * T, y: y(h), posts: posts.map((q) => q * T) }; },
    // the heron's bridge deck; its two ropes are ordinary ones, placed with rope()
    toll: (x0, x1, h) => { L.arena = { kind: 'heron', x0: x0 * T, x1: x1 * T, y: y(h), posts: [] }; },
    // the owl's floor, with three lamps to light
    audit: (x0, x1, h, lamps) => { L.arena = { kind: 'owl', x0: x0 * T, x1: x1 * T, y: y(h), posts: lamps.map((q) => q * T) }; },
    // the Collector's floor: two coils, each with a breaker a little way in from it
    hoard: (x0, x1, h, coils) => { L.arena = { kind: 'collector', x0: x0 * T, x1: x1 * T, y: y(h), posts: coils.map((q) => q * T), boxes: coils.map((q) => (q + (q < (x0 + x1) / 2 ? 2.4 : -2.4)) * T) }; },
    end: (bx, h = top(bx)) => { L.end = { x: bx * T, y: y(h) }; },
  };
  place(p);
  L.posts.sort((a, b) => a.x - b.x);
  L.start = L.posts[0];
  return L;
}

export function wireY(w, x) {
  const t = Math.min(1, Math.max(0, (x - w.x0) / (w.x1 - w.x0)));
  return w.y0 + (w.y1 - w.y0) * t + w.sag * 4 * t * (1 - t);
}
export function wireSlope(w, x) {
  const t = Math.min(1, Math.max(0, (x - w.x0) / (w.x1 - w.x0)));
  return (w.y1 - w.y0 + w.sag * 4 * (1 - 2 * t)) / (w.x1 - w.x0);
}
