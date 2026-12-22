// Ayacucho's art: the battlefield as one carved block of Huamanga stone, the white alabaster of Ayacucho, with small
// carved soldiers that carry a little paint and gold, as the city's carvers made them in the 1820s. This file is the
// only one that knows the style. It has its own small WebGL2 renderer: a carved ground, turned and cut figures drawn
// many at a time, a shadow map, cloth flags and powder smoke. No library.
import { rng, place, poseAt, smooth } from '../engine/timeline.js';
import { SLAB, height, northZ, southZ, gullyX, gullyReach, mountain, onPlain } from './ground.js';
import { VOLLEYS } from './battle.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const HEAD = '"Ibarra Real Nova"';

// Paint on a figure: 0 bare stone, 1 coat, 2 trim, 3 black, 4 gold leaf, 5 wood, 6 roof tile, 7 leaf green.
const STONE = 0, COAT = 1, TRIM = 2, BLACK = 3, GOLD = 4, WOOD = 5, TILE = 6, LEAF = 7;
const COLOURS = {
  patriot: { coat: rgb('#1d3a8c'), colombia: rgb('#d9a531'), peru: rgb('#b5382c') },
  royalist: { coat: rgb('#a8231f'), trim: rgb('#d2a23a') },
};

// ---------------------------------------------------------------------------------------------------------------
// Carving: small meshes built from turned forms (a profile spun round an axis) and cut blocks.
// Each corner is 7 numbers: place, the way the surface faces, and its paint.
function carve() {
  const out = [];
  const put = (p, n, paint) => out.push(p[0], p[1], p[2], n[0], n[1], n[2], paint);
  const unit = (n) => { const l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
  const api = {
    // rings: [radius, height, paint] from the bottom up. sx and sz stretch the round into an oval.
    // move(point, facing?) leans or lays the form over and sets it in place.
    turn(rings, { seg = 8, sx = 1, sz = 1, move = (p) => p, cap = true } = {}) {
      const at = (i, k) => {
        const a = (k / seg) * Math.PI * 2, [r, y] = rings[i];
        const lo = rings[Math.max(0, i - 1)], hi = rings[Math.min(rings.length - 1, i + 1)];
        const dr = hi[0] - lo[0], dy = hi[1] - lo[1], l = Math.hypot(dr, dy) || 1;
        const n = unit([(Math.cos(a) * dy) / l / sx, -dr / l, (Math.sin(a) * dy) / l / sz]);
        return [move([Math.cos(a) * r * sx, y, Math.sin(a) * r * sz]), unit(move(n, true))];
      };
      for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) {
        const paint = rings[i][2] || 0, a = at(i, k), b = at(i + 1, k), c = at(i + 1, k + 1), d = at(i, k + 1);
        for (const q of [a, b, c, a, c, d]) put(q[0], q[1], paint);
      }
      if (cap) {
        const top = rings.length - 1, [, y, paint = 0] = rings[top], up = unit(move([0, 1, 0], true)), mid = move([0, y, 0]);
        for (let k = 0; k < seg; k++) { put(mid, up, paint); put(at(top, k)[0], up, paint); put(at(top, k + 1)[0], up, paint); }
      }
      return api;
    },
    // A cut block standing on y0: w wide (x), h high, d deep (z); the top is narrowed by tx and tz.
    block(cx, y0, cz, w, h, d, paint, { tx = 1, tz = 1, move = (p) => p } = {}) {
      const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      const B = c.map(([i, j]) => move([cx + (i * w) / 2, y0, cz + (j * d) / 2]));
      const T = c.map(([i, j]) => move([cx + (i * w * tx) / 2, y0 + h, cz + (j * d * tz) / 2]));
      const mid = move([cx, y0 + h / 2, cz]);
      const face = (a, b, c2, d2) => {
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c2[0] - a[0], c2[1] - a[1], c2[2] - a[2]];
        let n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
        if (n[0] * (a[0] - mid[0]) + n[1] * (a[1] - mid[1]) + n[2] * (a[2] - mid[2]) < 0) n = n.map((x) => -x);
        for (const q of [a, b, c2, a, c2, d2]) put(q, n, paint);
      };
      face(T[0], T[1], T[2], T[3]); face(B[0], B[1], B[2], B[3]);
      for (let i = 0; i < 4; i++) face(B[i], B[(i + 1) % 4], T[(i + 1) % 4], T[i]);
      return api;
    },
    done: () => new Float32Array(out),
  };
  return api;
}

// Moves for turned forms. Figures face -z, as formations do in the timeline.
const shift = (x, y, z) => (p, dir) => (dir ? p : [p[0] + x, p[1] + y, p[2] + z]);
// Lean a form about the x axis by `a` (negative leans its top forwards), then set it at x, y, z.
const lean = (a, x, y, z) => (p, dir) => {
  const c = Math.cos(a), s = Math.sin(a), q = [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
  return dir ? q : [q[0] + x, q[1] + y, q[2] + z];
};
// Lay a form along the figure's length: its axis runs forwards, at height y.
const along = (y, z = 0) => (p, dir) => (dir ? [p[0], p[2], -p[1]] : [p[0], p[2] + y, -p[1] + z]);
// Lay a form across the figure (an axle or a wheel), at x and height y.
const across = (x, y, z = 0) => (p, dir) => (dir ? [p[1], p[0], p[2]] : [p[1] + x, p[0] + y, p[2] + z]);

function footSoldier() {
  return carve()
    .turn([[0.5, 0], [0.5, 0.1], [0.44, 0.14]])
    .turn([[0.2, 0.14, BLACK], [0.19, 0.44, STONE], [0.23, 1.0, STONE]], { sx: 1.2, sz: 0.85, cap: false })
    .turn([[0.25, 1.0, COAT], [0.23, 1.2, COAT], [0.31, 1.62, COAT], [0.16, 1.8, COAT]], { sx: 1.25, sz: 0.8 })
    .block(-0.4, 1.06, 0, 0.14, 0.58, 0.17, COAT, { tx: 0.9 }).block(0.4, 1.06, 0, 0.14, 0.58, 0.17, COAT, { tx: 0.9 })
    .block(0, 1.22, 0.27, 0.36, 0.32, 0.15, WOOD)
    .turn([[0.08, 1.79], [0.16, 1.87], [0.17, 1.95], [0.14, 2.04]], { cap: false })
    .turn([[0.165, 2.02, GOLD], [0.17, 2.09, BLACK], [0.2, 2.4, BLACK]])
    .turn([[0.05, 2.4, TRIM], [0.075, 2.53, TRIM], [0.03, 2.68, TRIM]], { seg: 6, move: shift(0, 0, -0.12) })
    .block(0.36, 0.95, -0.06, 0.05, 1.5, 0.05, WOOD).block(0.36, 2.45, -0.06, 0.028, 0.36, 0.028, STONE)
    .done();
}

// hat: shako or bicorne. arm: lance or sabre.
function horseman(hat, arm) {
  const m = carve()
    .turn([[0.5, 0], [0.5, 0.09], [0.45, 0.12]], { sx: 0.8, sz: 2.5, seg: 10 })
    .turn([[0.02, -0.98], [0.3, -0.86], [0.37, -0.4], [0.33, 0.2], [0.37, 0.56], [0.2, 0.9]], { sx: 0.85, move: along(1.15) })
    .turn([[0.2, 0], [0.13, 0.78]], { sx: 0.8, move: lean(-0.85, 0, 1.3, -0.68), cap: false })
    .turn([[0.125, 0], [0.11, 0.2], [0.07, 0.46]], { sx: 0.85, move: lean(-2.0, 0, 1.84, -1.2) })
    .turn([[0.06, 0, BLACK], [0.09, 0.3, BLACK], [0.03, 0.72, BLACK]], { seg: 6, move: lean(2.6, 0, 1.3, 0.92) })
    .block(0, 0.98, 0.08, 0.68, 0.4, 0.74, TRIM);
  for (const [x, z] of [[-0.2, -0.62], [0.2, -0.62], [-0.2, 0.6], [0.2, 0.6]]) {
    m.block(x, 0.26, z, 0.13, 0.62, 0.15, STONE, { tx: 1.25, tz: 1.25 }).block(x, 0.12, z, 0.16, 0.14, 0.18, BLACK);
  }
  m.turn([[0.2, 1.42, COAT], [0.26, 1.9, COAT], [0.14, 2.06, COAT]], { sx: 1.2, sz: 0.8, move: shift(0, 0, 0.06) })
    .block(-0.33, 1.1, -0.05, 0.14, 0.42, 0.5, STONE).block(0.33, 1.1, -0.05, 0.14, 0.42, 0.5, STONE)
    .block(-0.35, 0.72, -0.2, 0.12, 0.42, 0.16, BLACK).block(0.35, 0.72, -0.2, 0.12, 0.42, 0.16, BLACK)
    .turn([[0.07, 2.05], [0.14, 2.12], [0.15, 2.2], [0.12, 2.28]], { cap: false, move: shift(0, 0, 0.06) });
  if (hat === 'bicorne') {
    m.turn([[0.15, 2.26, GOLD], [0.33, 2.33, BLACK], [0.06, 2.52, BLACK]], { sx: 0.55, sz: 1.5, move: shift(0, 0, 0.06) })
      .turn([[0.04, 2.5, TRIM], [0.07, 2.62, TRIM], [0.02, 2.76, TRIM]], { seg: 6, move: shift(0, 0, 0.06) })
      .block(-0.32, 1.9, 0.06, 0.16, 0.07, 0.2, GOLD).block(0.32, 1.9, 0.06, 0.16, 0.07, 0.2, GOLD);
  } else {
    m.turn([[0.145, 2.26, GOLD], [0.15, 2.32, BLACK], [0.18, 2.58, BLACK]], { move: shift(0, 0, 0.06) })
      .turn([[0.045, 2.58, TRIM], [0.065, 2.7, TRIM], [0.025, 2.84, TRIM]], { seg: 6, move: shift(0, 0, -0.05) });
  }
  if (arm === 'lance') m.block(0.4, 1.25, -0.1, 0.045, 2.4, 0.045, WOOD).block(0.4, 3.28, 0.14, 0.025, 0.3, 0.46, TRIM, { tz: 0.3 });
  else m.block(0.42, 1.7, -0.3, 0.03, 0.85, 0.06, STONE, { move: lean(-0.45, 0, 0, 0.5) });
  return m.done();
}

function fieldGun() {
  const wheel = [[0.02, -0.05, WOOD], [0.44, -0.05, WOOD], [0.44, 0.05, WOOD], [0.02, 0.05, WOOD]];
  return carve()
    .turn(wheel, { seg: 12, move: across(-0.44, 0.44), cap: false }).turn(wheel, { seg: 12, move: across(0.44, 0.44), cap: false })
    .block(0, 0.3, 0.02, 0.9, 0.1, 0.12, WOOD)
    .block(0, 0.12, 0.72, 0.2, 0.16, 1.5, WOOD, { move: lean(0.2, 0, 0.1, 0) })
    .turn([[0.1, -0.5, GOLD], [0.135, -0.42, GOLD], [0.1, 0.6, GOLD], [0.125, 0.7, GOLD]], { move: along(0.62, -0.1) })
    .done();
}

const house = (tower) => {
  const m = carve().block(0, 0, 0, 1.7, 0.95, 1.25, STONE).block(0, 0.95, 0, 1.9, 0.6, 1.45, TILE, { tz: 0.06 });
  if (tower) m.block(-1.1, 0, 0.1, 0.75, 1.9, 0.75, STONE).block(-1.1, 1.9, 0.1, 0.9, 0.55, 0.9, TILE, { tx: 0.08, tz: 0.08 });
  return m.done();
};
const tree = () => carve().block(0, 0, 0, 0.16, 0.9, 0.16, WOOD)
  .turn([[0.3, 0.7, LEAF], [0.62, 1.1, LEAF], [0.55, 1.6, LEAF], [0.2, 1.95, LEAF]], { seg: 7 }).done();

function flagCloth() {
  // A pole and a cloth of small squares, so the cloth can ripple. The cloth's corners carry (along, down) in place
  // of a facing, and paint 9 marks them as cloth.
  const m = carve().block(0, 0, 0, 0.07, 3.5, 0.07, WOOD);
  const out = [...m.done()], N = 8, M = 4;
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]];
    for (const [a, b] of c) out.push(0, 3.45 - (b / M) * 1.15, 0.04 + (a / N) * 1.7, a / N, b / M, 0, 9);
  }
  return new Float32Array(out);
}

// ---------------------------------------------------------------------------------------------------------------
// The slab: the ground as a grid of points, with cut sides and a wooden board beneath.
// Each corner is 12 numbers: place, facing, wash colour and strength, kind (0 top, 1 cut side, 2 board), hollow shade.
function layGround() {
  const S = 0.7, nx = Math.round((SLAB.x1 - SLAB.x0) / S), nz = Math.round((SLAB.z1 - SLAB.z0) / S);
  const verts = [], index = [];
  const GRASS = rgb('#5e7a2c'), WATER = rgb('#1c6d8c'), ROCK = rgb('#7a5a6e'), EARTH = rgb('#b5762f');
  const rand = rng(1824);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = SLAB.x0 + (i / nx) * (SLAB.x1 - SLAB.x0), z = SLAB.z0 + (j / nz) * (SLAB.z1 - SLAB.z0);
    const h = height(x, z), e = 0.35;
    const n = [height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)];
    const l = Math.hypot(...n);
    // A hollow is darker: compare this point with the ground around it.
    let around = 0;
    for (const [dx, dz] of [[2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4], [1.7, 1.7], [-1.7, 1.7], [1.7, -1.7], [-1.7, -1.7]]) around += height(x + dx, z + dz);
    const hollow = Math.min(0.55, Math.max(0, (around / 8 - h) * 0.2));
    // Thin washes of colour, as on painted Huamanga pieces: grass on the plain, water in the ravines, rock on the mountain.
    const m = mountain(x, z), grow = x < 72 ? 1 : 0;
    const dn = Math.abs(z - northZ(x)), ds = Math.abs(z - southZ(x));
    let wash = GRASS, amount = 0;
    if (grow && (dn < 1.9 || ds < 2.1)) { wash = WATER; amount = Math.min(0.95, 1.5 * (1 - Math.min(dn, ds) / 2.1) + 0.15); }
    else if (onPlain(x, z)) { amount = 0.78 + 0.12 * rand(); if (gullyReach(z) > 0.5 && Math.abs(x - gullyX(z)) < 2.2) { wash = EARTH; amount = 0.85; } }
    else if (m > 0.02) { wash = ROCK; amount = Math.min(0.6, 0.5 - m * 0.42 + 0.12) * (0.7 + 0.3 * rand()); }
    else { wash = EARTH; amount = 0.62; }
    verts.push(x, h, z, n[0] / l, n[1] / l, n[2] / l, wash[0], wash[1], wash[2], amount, 0, hollow);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    index.push(a, c, b, b, c, d);
  }
  // The cut sides of the block, and the board it stands on.
  const quad = (p, n, kind) => {
    const at = verts.length / 12;
    for (const q of p) verts.push(q[0], q[1], q[2], n[0], n[1], n[2], 0.25, 0.16, 0.1, kind === 2 ? 1 : 0, kind, 0);
    index.push(at, at + 1, at + 2, at + 1, at + 3, at + 2);
  };
  const edge = (from, to, n) => {
    const steps = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / S);
    for (let k = 0; k < steps; k++) {
      const a = [from[0] + ((to[0] - from[0]) * k) / steps, from[1] + ((to[1] - from[1]) * k) / steps];
      const b = [from[0] + ((to[0] - from[0]) * (k + 1)) / steps, from[1] + ((to[1] - from[1]) * (k + 1)) / steps];
      quad([[a[0], height(a[0], a[1]), a[1]], [b[0], height(b[0], b[1]), b[1]], [a[0], SLAB.floor, a[1]], [b[0], SLAB.floor, b[1]]], n, 1);
    }
  };
  edge([SLAB.x0, SLAB.z0], [SLAB.x0, SLAB.z1], [-1, 0, 0]); edge([SLAB.x1, SLAB.z0], [SLAB.x1, SLAB.z1], [1, 0, 0]);
  edge([SLAB.x0, SLAB.z0], [SLAB.x1, SLAB.z0], [0, 0, -1]); edge([SLAB.x0, SLAB.z1], [SLAB.x1, SLAB.z1], [0, 0, 1]);
  const o = 26, y = SLAB.floor;
  quad([[SLAB.x0 - o, y, SLAB.z0 - o], [SLAB.x1 + o, y, SLAB.z0 - o], [SLAB.x0 - o, y, SLAB.z1 + o], [SLAB.x1 + o, y, SLAB.z1 + o]], [0, 1, 0], 2);
  return { verts: new Float32Array(verts), index: new Uint32Array(index) };
}

// Place names cut into the stone and filled with gold. Drawn on a hidden 2D canvas in the headline face, then laid
// over the slab from above. Seen from behind Sucre's line (looking east), north is on the left, so the words read
// from north to south.
const PX = 10;
function writeNames(c2d) {
  const W = c2d.canvas.width, H = c2d.canvas.height;
  c2d.clearRect(0, 0, W, H);
  c2d.fillStyle = '#fff'; c2d.strokeStyle = '#fff'; c2d.textAlign = 'center'; c2d.textBaseline = 'middle';
  const X = (z) => (z - SLAB.z0) * PX, Y = (x) => (SLAB.x1 - x) * PX;
  const word = (text, x, z, size, italic, spacing = 0) => {
    c2d.font = `${italic ? 'italic 600' : '700'} ${size * PX}px ${HEAD}, Georgia, serif`;
    if ('letterSpacing' in c2d) c2d.letterSpacing = `${spacing * PX}px`;
    c2d.fillText(text, X(z) + (spacing * PX) / 2, Y(x));
  };
  word('Condorcunca', 70, 0, 5.6, false, 0.7);
  word('Ayacucho', -52, 0, 9, false, 1.2);
  word('9 de diciembre de 1824', -61.5, 0, 3.6, true, 0.15);
  word('Quinua', -74, -18, 3.4, true, 0.2);
  word('Jatunhuayco', -30, 47, 2.6, true, 0.3);
  word('Ventamayo', -30, -46.5, 2.6, true, 0.3);
  // An arrow down the slope towards the village, and a north point.
  c2d.lineWidth = 0.45 * PX; c2d.lineCap = 'round'; c2d.lineJoin = 'round';
  const line = (...p) => { c2d.beginPath(); p.forEach(([x, z], i) => c2d[i ? 'lineTo' : 'moveTo'](X(z), Y(x))); c2d.stroke(); };
  line([-71.5, -27], [-78.5, -27]); line([-76.3, -28.6], [-78.5, -27], [-76.3, -25.4]);
  line([-72, 48], [-72, 39]); line([-70.2, 41.4], [-72, 39], [-73.8, 41.4]);
  word('N', -72, 35.5, 3.4, false);
}

// ---------------------------------------------------------------------------------------------------------------
// Shaders. LIGHT is shared: sun, shadow and the look of the stone.
const LIGHT = `
uniform vec3 sun; uniform vec3 eye; uniform mat4 lightVp; uniform float night; uniform highp sampler2DShadow shade;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float shadowAt(vec3 w, float facing){
  vec4 p=lightVp*vec4(w,1.); vec3 q=p.xyz*.5+.5;
  if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.) return 1.;
  float bias=mix(.0042,.0014,clamp(facing,0.,1.)), s=0.;
  // Four soft taps (each already blends four texels) are enough and keep phones quick.
  for(int i=0;i<2;i++) for(int j=0;j<2;j++) s+=texture(shade, vec3(q.xy+(vec2(i,j)-.5)*(1.7/2048.), q.z-bias));
  return s/4.;
}
// stone: 1 for bare alabaster, 0 for paint or wood. gold: 1 for gold leaf.
vec3 lightStone(vec3 colour, vec3 N, vec3 w, float stone, float gold, float hollow){
  vec3 V=normalize(eye-w); float facing=dot(N,sun), sh=shadowAt(w,facing);
  // Light bleeds a little way round an alabaster form, and where it is blocked the stone glows warm from inside.
  float lit=mix(clamp(facing,0.,1.), clamp((facing+.32)/1.32,0.,1.), .75*stone)*sh;
  vec3 sky=mix(vec3(.50,.44,.40), vec3(.62,.65,.72), N.y*.5+.5)*(1.-hollow);
  // In the dark theme the carving is seen by lamplight: less light from the room, and a warmer lamp.
  vec3 c=colour*(sky*mix(.34,.17,night)+mix(vec3(1.,.93,.82),vec3(1.,.80,.56),night)*1.5*lit);
  c+=colour*vec3(.95,.5,.26)*stone*(1.-lit)*.2;
  float sp=pow(max(dot(N,normalize(sun+V)),0.), mix(64.,22.,gold))*sh;
  c+=mix(vec3(.9,.88,.84)*.16*stone, vec3(1.,.8,.4)*.85, gold)*sp;
  c+=colour*pow(1.-max(dot(N,V),0.),3.)*.09*stone;
  // Bright stone rolls off softly instead of burning out to flat white.
  return 1.-exp(-c*1.3);
}
vec3 veined(vec3 base, vec2 at){
  float v=noise(at*.07+noise(at*.19)*2.2), fine=noise(at*.9);
  float vein=smoothstep(.46,.5,v)*smoothstep(.54,.5,v);
  float cloud=noise(at*.025+3.);
  return base*(.93+.05*fine+.06*cloud)*mix(vec3(1.),vec3(.86,.80,.72),vein*.8);
}`;
const STONE_COLOUR = 'vec3(.94,.895,.815)';

const GROUND_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 wash; layout(location=3) in vec2 more;
uniform mat4 vp; out vec3 vW; out vec3 vN; out vec4 vWash; out vec2 vMore;
void main(){ vW=p; vN=n; vWash=wash; vMore=more; gl_Position=vp*vec4(p,1.); }`;
const GROUND_FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec4 vWash; in vec2 vMore;
uniform sampler2D names; uniform vec4 slab; uniform vec3 fog;
out vec4 o;
${LIGHT}
void main(){
  vec3 N=normalize(vN); float kind=vMore.x;
  vec3 c; float stone=1., gold=0.;
  if(kind>1.5){
    // The board: dark walnut, with the grain running east to west.
    float g=noise(vec2(vW.x*.12,vW.z*2.4)), far=length(vW.xz-vec2(9.,0.));
    c=mix(vec3(.17,.105,.07),vec3(.26,.165,.10),g)*(1.-smoothstep(95.,150.,far)*.75); stone=0.;
    c=lightStone(c,N,vW,0.,0.,0.);
    o=vec4(mix(c,fog,smoothstep(105.,150.,far)),1.); return;
  }
  if(kind>.5){
    // A cut side: saw marks across it.
    c=veined(${STONE_COLOUR}, vec2(vW.x+vW.z, vW.y*3.))*(.94+.05*sin(vW.y*9.+noise(vW.xz)*3.));
  } else {
    c=veined(${STONE_COLOUR}, vW.xz);
    // Chisel marks: short strokes that follow the fall of the ground.
    float steep=1.-N.y, tool=noise(vec2(vW.x*2.6+vW.y*3., vW.z*.9))-.5;
    N=normalize(N+vec3(tool,0.,noise(vW.xz*2.2)-.5)*(.14+steep*.9));
    // The paint is laid on by hand: uneven, and rubbed thin in places so the stone shows through.
    float wear=smoothstep(.25,.8,noise(vW.xz*.3)*.7+noise(vW.xz*1.6)*.5);
    c=mix(c, vWash.rgb*(.78+.34*noise(vW.xz*.6)+.12*noise(vW.xz*4.)), vWash.a*(.7+.3*wear));
    vec2 uv=vec2((vW.z-slab.x)/(slab.y-slab.x), (slab.w-vW.x)/(slab.w-slab.z));
    float a=texture(names,uv).r;
    float cut=a*(1.-a)*4.;
    c=mix(c*(1.-.45*cut), vec3(.80,.60,.22), smoothstep(.45,.75,a)*.93);
    gold=smoothstep(.45,.75,a); stone=1.-gold;
    // A painted border round the edge of the block: carmine between two lines of gold leaf.
    float edge=min(min(vW.x-slab.z, slab.w-vW.x), min(vW.z-slab.x, slab.y-vW.z));
    float band=1.-smoothstep(3.3,3.4,edge), line=(smoothstep(.5,.6,edge)-smoothstep(.95,1.05,edge))+(smoothstep(2.75,2.85,edge)-smoothstep(3.2,3.3,edge));
    c=mix(c, vec3(.50,.10,.09)*(.9+.2*noise(vW.xz*.8)), band*.94);
    c=mix(c, vec3(.80,.60,.22), line); gold=max(gold,line); stone=min(stone,1.-band);
  }
  o=vec4(lightStone(c,N,vW,stone,gold,vMore.y),1.);
}`;

// A figure: its mesh, then per figure where it stands, its turn, how far it has fallen and which way, size, two paints
// and how much paint is left.
const FIGURE_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float paint;
layout(location=3) in vec3 at; layout(location=4) in vec4 pose; layout(location=5) in vec3 coat; layout(location=6) in vec4 trim;
uniform mat4 vp; out vec3 vW; out vec3 vN; out float vPaint; out vec3 vCoat; out vec4 vTrim; out vec3 vL;
void main(){
  float c=cos(pose.x), s=sin(pose.x);
  mat3 turn=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  vec3 q=turn*(p*pose.w), m=turn*n;
  vec3 ax=vec3(cos(pose.z),0.,sin(pose.z)); float ct=cos(pose.y), st=sin(pose.y);
  q=q*ct+cross(ax,q)*st+ax*dot(ax,q)*(1.-ct); m=m*ct+cross(ax,m)*st+ax*dot(ax,m)*(1.-ct);
  vW=q+at; vN=m; vPaint=paint; vCoat=coat; vTrim=trim; vL=p;
  gl_Position=vp*vec4(vW,1.);
}`;
const FIGURE_FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in float vPaint; in vec3 vCoat; in vec4 vTrim; in vec3 vL;
out vec4 o;
${LIGHT}
void main(){
  int id=int(vPaint+.5);
  vec3 stoneC=veined(${STONE_COLOUR}, vL.xy*9.+vW.xz*.3);
  vec3 paint = id==1?vCoat : id==2?vTrim.rgb : id==3?vec3(.12,.105,.10) : id==4?vec3(.80,.60,.22) : id==5?vec3(.34,.21,.13) : id==6?vec3(.66,.29,.19) : vec3(.33,.42,.24);
  // Paint wears thin in places, and a fallen figure loses it.
  float left = id==0 ? 0. : vTrim.a*(.86+.14*noise(vL.xy*14.+vL.z*5.));
  float gold = id==4 ? left : 0.;
  vec3 N=normalize(gl_FrontFacing?vN:-vN);
  o=vec4(lightStone(mix(stoneC,paint,left), N, vW, 1.-left*.85, gold, 0.),1.);
}`;

const FLAG_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float paint;
layout(location=3) in vec3 at; layout(location=4) in vec4 pose;
uniform mat4 vp; uniform float time; out vec3 vW; out vec3 vN; out vec2 vUv; out float vCloth; out float vKind;
void main(){
  vec3 q=p, m=n; vCloth=step(8.5,paint); vUv=n.xy; vKind=pose.w;
  if(vCloth>.5){
    float wave=sin(n.x*6.5-time*3.4+pose.z)*.16*n.x+sin(n.x*11.-time*5.+n.y*3.)*.04*n.x;
    q.x+=wave; q.y-=n.x*n.x*.12; m=normalize(vec3(1.,0.,-cos(n.x*6.5-time*3.4+pose.z)*.9*n.x));
  }
  float c=cos(pose.x), s=sin(pose.x); mat3 turn=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  // A broken battalion's colour dips.
  float ct=cos(pose.y), st=sin(pose.y); q=vec3(q.x, q.y*ct-q.z*st, q.y*st+q.z*ct); m=vec3(m.x, m.y*ct-m.z*st, m.y*st+m.z*ct);
  vW=turn*q+at; vN=turn*m; gl_Position=vp*vec4(vW,1.);
}`;
const FLAG_FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec2 vUv; in float vCloth; in float vKind;
out vec4 o;
${LIGHT}
void main(){
  vec3 c=vec3(.34,.21,.13);
  if(vCloth>.5){
    vec2 u=vUv;
    if(vKind<.5){ c = u.y<.34?vec3(.86,.66,.18) : u.y<.67?vec3(.16,.26,.52) : vec3(.68,.18,.16); }          // Colombia
    else if(vKind<1.5){ c = (u.x<.33||u.x>.67)?vec3(.72,.19,.17):vec3(.93,.90,.84);                           // Peru, 1822
      if(length((u-vec2(.5,.5))*vec2(1.48,1.))<.13) c=vec3(.84,.62,.2); }
    else { float d=min(abs(u.x-u.y), abs(u.x+u.y-1.)); c=mix(vec3(.68,.16,.15), vec3(.93,.90,.84), smoothstep(.07,.1,d)); } // Cross of Burgundy
  }
  vec3 N=normalize(vN); if(dot(N,eye-vW)<0.) N=-N;
  vec3 lit=lightStone(c,N,vW,0.,0.,0.);
  o=vec4(mix(lit, c*.9, vCloth*.35),1.);
}`;

const SMOKE_VS = `#version 300 es
layout(location=0) in vec2 corner; layout(location=1) in vec4 at; layout(location=2) in float fade;
uniform mat4 vp; uniform vec3 right; uniform vec3 up; out vec2 vC; out float vFade;
void main(){ vC=corner; vFade=fade; gl_Position=vp*vec4(at.xyz+(right*corner.x+up*corner.y)*at.w,1.); }`;
const SMOKE_FS = `#version 300 es
precision highp float;
in vec2 vC; in float vFade; out vec4 o;
void main(){ float r=length(vC); float a=smoothstep(1.,.15,r)*vFade; o=vec4(mix(vec3(.80,.77,.73),vec3(.97,.95,.91),.5+.5*vC.y)*a, a); }`;

// Shadow pass: the same shapes, seen from the sun, depth only.
const DEPTH_FS = `#version 300 es
precision highp float; void main(){}`;
// The shadow pass runs the same vertex code; what it would hand to the painter becomes plain working values.
const depthOf = (vs) => vs.replace(/\bout (?=vec|float)/g, '');

// ---------------------------------------------------------------------------------------------------------------
const FIG = 14; // numbers per figure: place 3, pose 4, coat 3, trim 4

export function create(canvas, army) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;
  const program = (vs, fs, names) => {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + src);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    return { prog, loc: Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)])) };
  };
  const LIT = ['vp', 'sun', 'eye', 'lightVp', 'shade', 'night'];
  let P;
  try {
    P = {
      ground: program(GROUND_VS, GROUND_FS, [...LIT, 'names', 'slab', 'fog']),
      figure: program(FIGURE_VS, FIGURE_FS, LIT),
      flag: program(FLAG_VS, FLAG_FS, [...LIT, 'time']),
      smoke: program(SMOKE_VS, SMOKE_FS, ['vp', 'right', 'up']),
      groundDepth: program(depthOf(GROUND_VS), DEPTH_FS, ['vp']),
      figureDepth: program(depthOf(FIGURE_VS), DEPTH_FS, ['vp']),
      flagDepth: program(depthOf(FLAG_VS), DEPTH_FS, ['vp', 'time']),
    };
  } catch (e) { console.error(e); return null; }

  // The ground.
  const ground = layGround();
  const groundVao = gl.createVertexArray();
  gl.bindVertexArray(groundVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, ground.verts, gl.STATIC_DRAW);
  for (const [i, n, off] of [[0, 3, 0], [1, 3, 3], [2, 4, 6], [3, 2, 10]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, off * 4); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ground.index, gl.STATIC_DRAW);
  gl.bindVertexArray(null);

  // Names in gold.
  const names = gl.createTexture();
  const sheet = document.createElement('canvas');
  sheet.width = (SLAB.z1 - SLAB.z0) * PX; sheet.height = (SLAB.x1 - SLAB.x0) * PX;
  const c2d = sheet.getContext('2d');
  const scene = { onchange: null };
  const loadNames = () => {
    writeNames(c2d);
    gl.bindTexture(gl.TEXTURE_2D, names);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (scene.onchange) scene.onchange();
  };
  loadNames();
  if (document.fonts) Promise.all([document.fonts.load(`700 40px ${HEAD}`), document.fonts.load(`italic 600 40px ${HEAD}`)]).then(loadNames, () => {});

  // One batch per kind of figure: a mesh and a list of figures to draw with it.
  function batch(mesh, capacity, stride = FIG, layout = [[3, 3, 0], [4, 4, 3], [5, 3, 7], [6, 4, 10]]) {
    const vao = gl.createVertexArray(), buf = gl.createBuffer(), data = new Float32Array(capacity * stride);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
    for (const [i, n, off] of [[0, 3, 0], [1, 3, 3], [2, 1, 6]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, off * 4); }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    for (const [i, n, off] of layout) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null);
    return { vao, buf, data, count: 0, corners: mesh.length / 7, stride };
  }
  const send = (b) => { gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.data, 0, b.count * b.stride); };
  const count = (kind) => army.filter((u) => u.kind === kind).reduce((n, u) => n + u.figures.length, 0);
  const kinds = {
    foot: batch(footSoldier(), count('foot')),
    lancer: batch(horseman('shako', 'lance'), count('lancer')),
    horse: batch(horseman('shako', 'sabre'), count('horse')),
    general: batch(horseman('bicorne', 'sabre'), count('general')),
    gun: batch(fieldGun(), count('gun')),
  };
  const flagged = army.filter((u) => u.flag);
  const flags = batch(flagCloth(), flagged.length, 8, [[3, 3, 0], [4, 4, 3]]);

  // Things that never move: the house at the gully, Quinua's roofs at the western edge, a few molle trees.
  const fixed = (mesh, list) => {
    const b = batch(mesh, list.length);
    list.forEach(([x, z, turn, size], i) => b.data.set([x, height(x, z) - 0.05, z, turn, 0, 0, size, 0, 0, 0, 0, 0, 0, 1], i * FIG));
    b.count = list.length; send(b);
    return b;
  };
  const rand = rng(9);
  const trees = [];
  while (trees.length < 46) {
    const x = SLAB.x0 + 3 + rand() * 120, z = SLAB.z0 + 3 + rand() * (SLAB.z1 - SLAB.z0 - 6);
    const nearRavine = Math.min(Math.abs(z - northZ(x)), Math.abs(z - southZ(x)));
    if ((nearRavine > 6.5 && nearRavine < 11 && !onPlain(x, z)) || (x < -66 && onPlain(x, z) && Math.abs(z) > 6)) trees.push([x, z, rand() * 6, 1.1 + rand() * 0.9]);
  }
  const scenery = [
    fixed(house(false), [[19.2, -15.6, 0.3, 1.25], [-74, 12, 0.2, 1.5], [-77, 6, 1.4, 1.4], [-71, 19, -0.3, 1.4], [-77, 16.5, 0.9, 1.3], [-70.5, 6.5, 0.1, 1.3]]),
    fixed(house(true), [[-75.5, -4, 1.57, 1.6]]),
    fixed(tree(), trees),
  ];

  // Smoke: soft round puffs that always face the viewer.
  const puffs = [];
  { const r = rng(77); for (const v of VOLLEYS) { const n = v.gun ? 5 : Math.round(v.len * 2.4); for (let i = 0; i < n; i++) puffs.push({ v, a: r(), b: r(), c: r() }); } }
  const smokeVao = gl.createVertexArray(), smokeBuf = gl.createBuffer(), smokeData = new Float32Array(puffs.length * 5);
  gl.bindVertexArray(smokeVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, smokeBuf); gl.bufferData(gl.ARRAY_BUFFER, smokeData, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(1, 1);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(2, 1);
  gl.bindVertexArray(null);

  // The shadow map: the scene's depth as the sun sees it.
  const SHADOW = 2048;
  const shadeTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadeTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW, SHADOW, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  const shadeFbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadeFbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadeTex, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const lightVp = new Float32Array(16);
  function aimSun(sun) {
    const f = [-sun[0], -sun[1], -sun[2]];
    let s = [f[2], 0, -f[0]]; const sl = Math.hypot(...s); s = s.map((x) => x / sl);
    const u = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]];
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const x of [SLAB.x0, SLAB.x1]) for (const y of [SLAB.floor, 46]) for (const z of [SLAB.z0, SLAB.z1]) {
      [s, u, f].forEach((axis, i) => { const d = axis[0] * x + axis[1] * y + axis[2] * z; lo[i] = Math.min(lo[i], d); hi[i] = Math.max(hi[i], d); });
    }
    [s, u, f].forEach((axis, i) => {
      const half = (hi[i] - lo[i]) / 2, mid = (hi[i] + lo[i]) / 2;
      lightVp[i] = axis[0] / half; lightVp[4 + i] = axis[1] / half; lightVp[8 + i] = axis[2] / half; lightVp[12 + i] = -mid / half;
    });
    lightVp[3] = lightVp[7] = lightVp[11] = 0; lightVp[15] = 1;
  }

  // Where every figure stands at time t.
  const at = [0, 0];
  function setFigures(t, clock) {
    for (const k in kinds) kinds[k].count = 0;
    flags.count = 0;
    for (const unit of army) {
      const b = kinds[unit.kind] || kinds.foot, side = COLOURS[unit.side];
      const pose = poseAt(unit.keys, t), before = poseAt(unit.keys, Math.max(0, t - 0.5));
      const vx = pose.x - before.x, vz = pose.z - before.z, speed = Math.hypot(vx, vz);
      // A formation faces its front; one that is running faces the way it runs.
      const r = (pose.a * Math.PI) / 180;
      let fx = Math.sin(r), fz = -Math.cos(r);
      const run = smooth(Math.min(1, Math.max(0, (speed - 0.3) / 0.25)));
      if (run > 0) { fx += (vx / speed - fx) * run; fz += (vz / speed - fz) * run; }
      const turn = Math.atan2(-fx, -fz), marching = Math.min(1, speed * 2);
      const coat = side.coat, trim = unit.side === 'patriot' ? side[unit.flag === 'peru' || unit.division === 'lamar' ? 'peru' : 'colombia'] : side.trim;
      const size = unit.kind === 'foot' ? 0.96 : unit.kind === 'general' ? 1.3 : unit.kind === 'gun' ? 1.4 : 1.05;
      let standing = 0;
      for (const f of unit.figures) {
        const fallen = t >= f.falls, p = fallen ? poseAt(unit.keys, f.falls) : pose;
        place(p, f.u, f.v, at);
        const spread = unit.kind === 'gun' ? 0 : 0.16 + p.wild * 1.9;
        let x = at[0] + f.jx * spread, z = at[1] + f.jz * spread;
        let tilt = 0, paint = 1, y = 0, spin = turn + f.jx * p.wild * 1.5;
        if (fallen) {
          const down = smooth(Math.min(1, (t - f.falls) / 1.6));
          tilt = down * 1.5; paint = 1 - down; y = down * 0.16 * size;
          const pr = (p.a * Math.PI) / 180; spin = Math.atan2(-Math.sin(pr), Math.cos(pr)) + f.jx * 1.2;
        } else {
          standing++;
          x += Math.sin(clock * 2.3 + f.phase) * p.wild * 0.12; z += Math.cos(clock * 2 + f.phase * 2) * p.wild * 0.12;
          y = Math.abs(Math.sin(clock * (unit.kind === 'foot' ? 6 : 8) + f.phase)) * 0.07 * marching;
          tilt = marching * (unit.kind === 'foot' ? 0.05 : 0.03);
        }
        const o = b.count++ * FIG, d = b.data;
        d[o] = x; d[o + 1] = height(x, z) + y; d[o + 2] = z;
        d[o + 3] = spin; d[o + 4] = tilt; d[o + 5] = fallen ? f.phase : spin + Math.PI; d[o + 6] = size;
        d[o + 7] = coat[0]; d[o + 8] = coat[1]; d[o + 9] = coat[2];
        d[o + 10] = trim[0]; d[o + 11] = trim[1]; d[o + 12] = trim[2]; d[o + 13] = paint;
      }
      // The battalion's colour stands at the front of the middle file while a fifth of its men still do.
      if (unit.flag && standing / unit.figures.length > 0.2) {
        place(pose, 0.5, 0.08, at);
        const o = flags.count++ * 8, d = flags.data;
        d[o] = at[0]; d[o + 1] = height(at[0], at[1]); d[o + 2] = at[1];
        d[o + 3] = 0.6; d[o + 4] = smooth(Math.min(1, pose.wild)) * 0.45; d[o + 5] = unit.figures[0].phase;
        d[o + 6] = unit.flag === 'colombia' ? 0 : unit.flag === 'peru' ? 1 : 2; d[o + 7] = 0;
      }
    }
    for (const k in kinds) send(kinds[k]);
    send(flags);
  }

  function setSmoke(t, clock) {
    let n = 0;
    for (const { v, a, b, c } of puffs) {
      const period = v.gun ? 5.5 : 3.4, age = (((t - v.t0 + a * period) % period) + period) % period, born = t - age;
      if (born < v.t0 - 0.01 || born > v.t1) continue;
      const u = age / period;
      const x = v.x + (b - 0.5) * 1.6 + u * 2.2 + Math.sin(clock * 0.5 + a * 9) * 0.2, z = v.z + (c - 0.5) * v.len + Math.cos(clock * 0.4 + b * 9) * 0.2;
      smokeData.set([x, height(x, z) + 1.3 + u * (v.gun ? 6 : 4.2), z, (v.gun ? 1.9 : 1.05) + u * (v.gun ? 4.2 : 2.6), smooth(Math.min(1, u * 7)) * (1 - u) * (1 - u) * 0.62], n++ * 5);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, smokeBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, smokeData, 0, n * 5);
    return n;
  }

  const root = document.documentElement, darkMode = matchMedia('(prefers-color-scheme: dark)');
  const instanced = (b) => { gl.bindVertexArray(b.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, b.corners, b.count); };

  scene.draw = ({ t, clock, viewProj, eye, cam, duration }) => {
    setFigures(t, clock);
    const smokeCount = setSmoke(t, clock);
    // The light is a lamp over a carving more than a sun: it stands to the north-west so the mountain's face is lit,
    // and climbs a little as the morning goes on (the battle ran from about ten o'clock to one).
    const k = t / duration;
    let sun = [-0.22 + 0.1 * k, 0.62 + 0.2 * k, -0.62 + 0.14 * k]; const l = Math.hypot(...sun); sun = sun.map((x) => x / l);
    aimSun(sun);
    const all = [...Object.values(kinds), ...scenery];

    gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadeFbo);
    gl.viewport(0, 0, SHADOW, SHADOW); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    gl.useProgram(P.groundDepth.prog); gl.uniformMatrix4fv(P.groundDepth.loc.vp, false, lightVp);
    gl.bindVertexArray(groundVao); gl.drawElements(gl.TRIANGLES, ground.index.length, gl.UNSIGNED_INT, 0);
    gl.useProgram(P.figureDepth.prog); gl.uniformMatrix4fv(P.figureDepth.loc.vp, false, lightVp);
    all.forEach(instanced);
    gl.useProgram(P.flagDepth.prog); gl.uniformMatrix4fv(P.flagDepth.loc.vp, false, lightVp); gl.uniform1f(P.flagDepth.loc.time, clock);
    instanced(flags);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const dark = (root.getAttribute('data-theme') || (darkMode.matches ? 'dark' : 'light')) === 'dark';
    const fog = dark ? [0.065, 0.05, 0.045] : [0.2, 0.155, 0.13];
    gl.clearColor(fog[0], fog[1], fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shadeTex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, names);
    const lit = ({ prog, loc }) => {
      gl.useProgram(prog); gl.uniformMatrix4fv(loc.vp, false, viewProj); gl.uniformMatrix4fv(loc.lightVp, false, lightVp);
      gl.uniform3fv(loc.sun, sun); gl.uniform3fv(loc.eye, eye); gl.uniform1i(loc.shade, 0); gl.uniform1f(loc.night, dark ? 1 : 0);
    };
    lit(P.ground); gl.uniform1i(P.ground.loc.names, 1); gl.uniform3fv(P.ground.loc.fog, fog);
    gl.uniform4f(P.ground.loc.slab, SLAB.z0, SLAB.z1, SLAB.x0, SLAB.x1);
    gl.bindVertexArray(groundVao); gl.drawElements(gl.TRIANGLES, ground.index.length, gl.UNSIGNED_INT, 0);
    lit(P.figure); all.forEach(instanced);
    lit(P.flag); gl.uniform1f(P.flag.loc.time, clock); instanced(flags);

    if (smokeCount) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.useProgram(P.smoke.prog); gl.uniformMatrix4fv(P.smoke.loc.vp, false, viewProj);
      const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
      gl.uniform3f(P.smoke.loc.right, cy, 0, -sy); gl.uniform3f(P.smoke.loc.up, -sy * sp, cp, -cy * sp);
      gl.bindVertexArray(smokeVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, smokeCount);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
  };
  return scene;
}
