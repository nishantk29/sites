// The Siege of Malta's art: a wall painting in the manner of the siege frescoes in the Grand Master's palace, Valletta.
// create() returns a scene that depends only on the moment (t) and the idle clock, so the slider can jump anywhere.
import { place, poseAt, rng } from '../engine/timeline.js';
import { EDGE, GROUND, SIZE, ground, heightAt, isLand, keepTo } from './harbour.js';
import { BATTERIES, CAMPS, FLAGS, LAST_BURN, MINE, NIGHTS, STAKES, TOWER, TRENCHES, nightAt, ruinAt } from './battle.js';
import { KIT, MILLS, RUINS, STRIDE, buildCreek, buildWorks, millSails } from './shapes.js';
import { PAINTED, paintGround, paintNames } from './paint.js';
import * as S from './shaders.js';

const PER = 16; // numbers for each figure: place and turn, size tilt phase stride, two colours each with a spare
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const set = (...list) => list.map(rgb);
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const ease = (n) => { const u = clamp(n); return u * u * (3 - 2 * u); };
const chance = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// Coats: the besiegers in blue, saffron, white and plum, the Order's soldiers in red or black with a white cross.
const COATS = {
  janissaries: set('#648090', '#648090', '#53707f', '#8199a0'), sipahis: set('#cf9b41', '#c08535', '#7c8c55', '#d8ae5c'),
  volunteers: set('#e2d3b0', '#d3bf95', '#a9b08a', '#e9dcbd'), sick: set('#e2d3b0', '#c9b48b'), dragut: set('#7d4b56', '#8b5a5c', '#64677c'),
  hasan: set('#7d4b56', '#94655a', '#64677c'), boats: set('#7d4b56', '#64677c', '#cf9b41'), tenBoats: set('#648090', '#53707f'),
  order: set('#ad3d2b', '#ad3d2b', '#98352a', '#443a38'), shore: set('#e4d6b5', '#cdb88e', '#a98d63'), mdina: set('#ad3d2b', '#98352a'),
};
const SECOND = { foot: set('#a6452f', '#c9a24e', '#5b7c55'), garrison: set('#9aa1a3', '#7f868a'), militia: set('#a6452f', '#8a5a3c'), rider: set('#7a5238', '#5b3c2c', '#a07d55'), galley: set('#a6452f', '#c9a24e') };
const TRIM = set('#a6452f', '#5b7c93', '#6f8455', '#cf9b41');
const EARTH = rgb('#a5835a');
const MESH = { foot: 'foot', corsair: 'foot' };
const TALL = 1.55, GALLEY = 4.3, BOAT = 1.9;

export function create(canvas, army) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;

  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const at = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); at[n] = gl.getUniformLocation(p, n); }
    return { p, at };
  };
  const land = program(S.LAND_V, S.LAND_F), solid = program(S.SOLID_V, S.SOLID_F), puff = program(S.PUFF_V, S.PUFF_F), wall = program(S.WALL_V, S.WALL_F), plaster = program(S.WALL_V, S.PLASTER_F);
  if (!land || !solid || !puff || !wall || !plaster) return null;

  // ---- Surfaces ----
  const texture = (filter, wrap = gl.CLAMP_TO_EDGE) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? filter : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return t;
  };
  const groundTex = texture(gl.LINEAR);
  // Height, and how the ground slopes east and south, worked out once here instead of at every dot of the picture.
  const lie = new Float32Array(SIZE.w * SIZE.h * 4);
  for (let j = 0, k = 0; j < SIZE.h; j++) for (let i = 0; i < SIZE.w; i++, k += 4) {
    const at = j * SIZE.w + i, w = i ? 1 : 0, e = i < SIZE.w - 1 ? 1 : 0, n = j ? SIZE.w : 0, s = j < SIZE.h - 1 ? SIZE.w : 0;
    lie[k] = GROUND[at]; lie[k + 1] = (GROUND[at + e] - GROUND[at - w]) * 1.4; lie[k + 2] = (GROUND[at + s] - GROUND[at - n]) * 1.4;
  }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, SIZE.w, SIZE.h, 0, gl.RGBA, gl.FLOAT, lie);
  const small = Math.min(screen.width, screen.height) < 600, detail = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), small ? 1536 : 2048);
  const paintTex = texture(gl.LINEAR_MIPMAP_LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paintGround(detail));
  gl.generateMipmap(gl.TEXTURE_2D);
  const nameTex = texture(gl.LINEAR_MIPMAP_LINEAR);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, paintNames(detail, '"Della Respira", serif'));
  gl.generateMipmap(gl.TEXTURE_2D);

  // ---- Meshes ----
  const landVao = gl.createVertexArray();
  gl.bindVertexArray(landVao);
  const W = EDGE.x * 2 + 1, H = EDGE.z * 2 + 1, grid = new Float32Array(W * H * 2), index = new Uint32Array((W - 1) * (H - 1) * 6);
  for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++) { grid[k++] = i - EDGE.x; grid[k++] = j - EDGE.z; }
  for (let j = 0, k = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i; for (const n of [a, a + W, a + 1, a + 1, a + W, a + W + 1]) index[k++] = n; }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, grid, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);

  // A batch is one mesh drawn many times. weight: how strong its outline is.
  const batch = (mesh, weight = 0.8, shade = true) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.v), gl.STATIC_DRAW);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, STRIDE * 4, i * 12); }
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, PER * 4, i * 16); gl.vertexAttribDivisor(4 + i, 1); }
    return { vao, buffer, count: mesh.count, data: new Float32Array(PER * 64), n: 0, weight, shade };
  };
  const NONE = [0.5, 0.5, 0.5];
  const add = (b, x, y, z, turn, size, { tilt = 0, phase = 0, stride = 0, a = NONE, b: c = NONE, tall = 1, extra = 0 } = {}) => {
    if (size <= 0.01) return;
    if ((b.n + 1) * PER > b.data.length) { const d = new Float32Array(b.data.length * 2); d.set(b.data); b.data = d; }
    b.data.set([x, y, z, turn, size, tilt, phase, stride, a[0], a[1], a[2], tall, c[0], c[1], c[2], extra], b.n++ * PER);
  };
  const fixed = (mesh, weight, shade) => { const b = batch(mesh, weight, shade); add(b, 0, 0, 0, 0, 1); return b; };
  const statics = [fixed(buildWorks(), 0.85), fixed(buildCreek(), 0.7, false)];
  const kit = Object.fromEntries(Object.entries(KIT).map(([k, m]) => [k, batch(m, { tree: 0.45, mound: 0.35, tent: 0.75, galley: 0.8, ball: 0.3 }[k] ?? 0.62, k !== 'ball' && k !== 'stake')]));
  const sails = batch(millSails(), 0.6, false);
  for (const [x, z] of MILLS) add(sails, x - 0.28, heightAt(x, z) + 1.22, z - 0.34, 0.7, 1.05, { phase: x });
  statics.push(sails);

  // ---- What stands still ----
  const rand = rng(1565);
  const trees = batch(KIT.tree, 0.45);
  for (let n = 0; n < 900 && trees.n < 150; n++) {
    const x = (rand() - 0.5) * 150, z = (rand() - 0.5) * 142;
    if (ground(x, z) < 4 || (x > -42 && x < 30 && z > -50 && z < 24) || (x > 8 && x < 52 && z > -4 && z < 38) || (x < -20 && z > 38 && z < 64)) continue;
    add(trees, x, heightAt(x, z) - 0.05, z, rand() * 6, 0.9 + rand() * 0.8);
  }
  statics.push(trees);
  const tents = CAMPS.flatMap((camp, c) => {
    const list = [];
    for (let n = 0; n < 4000 && list.length < camp.tents; n++) {
      const a = rand() * 6.283, r = Math.sqrt(rand()), x = camp.x + Math.cos(a) * r * camp.rx, z = camp.z + Math.sin(a) * r * camp.rz;
      const grand = camp.grand && list.length === 0, size = grand ? 4.2 : 1.7 + rand() * 1;
      if (ground(x, z) < 2 || list.some((t) => Math.hypot(t.x - x, t.z - z) < (t.size + size) * 0.56)) continue;
      list.push({ camp, x, z, size, y: heightAt(x, z) - 0.05, turn: rand() * 6.283, trim: TRIM[grand ? 0 : (rand() * 4) | 0], late: rand(), burns: rand(), id: c * 100 + list.length });
    }
    return list;
  });
  const mounds = TRENCHES.flatMap(({ from, to, until, path }) => path.slice(1).flatMap((q, i) => {
    const p = path[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(l / 0.62);
    return Array.from({ length: n }, (_, k) => {
      const u = k / n, x = p[0] + (q[0] - p[0]) * u, z = p[1] + (q[1] - p[1]) * u;
      return { x, z, y: heightAt(x, z), turn: Math.atan2(q[1] - p[1], q[0] - p[0]), at: from + ((to - from) * (i + u)) / (path.length - 1), until };
    });
  }));
  const stakes = [[7.4, 3], [8.4, 7], [10.4, 11], [12.6, 15], [14.6, 19.5]].flatMap((p, i, all) => {
    const q = all[i + 1];
    return q ? Array.from({ length: 9 }, (_, k) => keepTo(-1, p[0] + ((q[0] - p[0]) * k) / 9, p[1] + ((q[1] - p[1]) * k) / 9, 1.15).slice()) : [];
  });
  const guns = BATTERIES.flatMap((b) => {
    const dx = b.to[0] - b.x, dz = b.to[1] - b.z, l = Math.hypot(dx, dz), fx = dx / l, fz = dz / l;
    return Array.from({ length: b.guns }, (_, i) => {
      const o = (i - (b.guns - 1) / 2) * (b.bare ? 0.75 : 1.35), x = b.x - fz * o, z = b.z + fx * o;
      return { b, i, x, z, fx, fz, y: Math.max(0.35, heightAt(x, z)) + (b.up || 0), turn: Math.atan2(fx, -fz), size: b.bare ? 0.85 : 1.25, far: l };
    });
  });

  // ---- Smoke and fire ----
  const puffVao = gl.createVertexArray(), puffBuffer = gl.createBuffer();
  gl.bindVertexArray(puffVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, puffBuffer);
  for (const [i, o] of [[1, 0], [2, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(i, 1); }
  let clouds = [], fires = [];
  const SMOKE = 0, DUST = 1, SPRAY = 2, FLAME = 3, DARK = 4;
  const cloud = (x, y, z, size, age, seed, kind) => { if (age >= 0 && age < 1) clouds.push(x, y, z, size, age, seed, kind, 0); };
  const glow = (x, z, strength, reach) => { if (strength > 0.02) fires.push([x, z, strength, reach]); };
  const blaze = (x, y, z, size, t, seed, strength = 1) => {
    if (strength <= 0) return;
    for (let k = 0; k < 3; k++) { const a = (t * 0.9 + k / 3 + seed) % 1; cloud(x + (chance(seed, k) - 0.5) * size * 0.5, y + a * size * 1.1, z, size * 0.5 * (1 - a * 0.5) * strength, a * 0.75, seed + k, FLAME); }
    for (let k = 0; k < 4; k++) { const a = (t * 0.22 + k / 4 + seed) % 1; cloud(x + a * a * size * 2.2, y + size * 0.8 + a * size * 3.6, z - a * size * 0.9, size * (0.4 + a * 0.9) * strength, 0.15 + a * 0.85, seed + k * 1.7, DARK); }
    glow(x, z, 0.9 * strength, size * 4);
  };

  function gunfire(t, y0) {
    for (const g of guns) {
      const { b } = g, period = b.quick ? 1.1 : 2.7 + chance(g.i, b.x) * 0.8;
      for (const [from, to] of b.fire) {
        if (t < from || t > to + 5) continue;
        const first = from + (b.quick ? g.i * 0.12 : chance(b.z, g.i) * period);
        for (let k = Math.max(0, Math.floor((t - first - 4.5) / period)); k <= (t - first) / period; k++) {
          const s = first + k * period, age = t - s;
          if (s > to || age < 0) continue;
          const seed = chance(k * 3.1 + g.i, b.x + from), mx = g.x + g.fx * 1.2, mz = g.z + g.fz * 1.2, my = g.y + 0.6;
          if (age < 0.16) { cloud(mx + g.fx * 0.4, my, mz + g.fz * 0.4, 0.75, 0.1, seed, FLAME); }
          glow(mx, mz, Math.max(0, 1 - age * 3.5), 6);
          for (let p = 0; p < 3; p++) {
            const a = age / (2.1 + p * 0.65), o = Math.sqrt(clamp(a)) * (1 + p * 0.8);
            cloud(mx + g.fx * o * 1.3 + a * 1.4, my + a * (1 + p * 0.5), mz + g.fz * o * 1.3 - a * 0.5, (0.5 + Math.sqrt(clamp(a)) * 1.15) * (1 - p * 0.12), a, seed * 7 + p, SMOKE);
          }
          const fly = 0.35 + g.far * 0.014, tx = b.to[0] + (chance(seed, 1) - 0.5) * 3.4, tz = b.to[1] + (chance(seed, 2) - 0.5) * 3.4, ty = Math.max(0, heightAt(tx, tz)) + 0.5;
          if (age < fly) {
            const u = age / fly;
            add(kit.ball, g.x + (tx - g.x) * u, my + (ty - my) * u + Math.sin(u * Math.PI) * g.far * 0.1, g.z + (tz - g.z) * u, 0, 0.36);
          } else {
            const wet = !isLand(tx, tz), a = (age - fly) / (wet ? 0.9 : 1.5);
            for (let p = 0; p < 2; p++) cloud(tx + (chance(seed, p + 4) - 0.5) * a * 1.8, ty + a * (wet ? 1.8 : 1.1) * (1 + p * 0.5), tz, 0.35 + Math.sqrt(clamp(a)) * 0.8, a, seed * 5 + p, wet ? SPRAY : DUST);
          }
        }
      }
    }
  }

  const spot = [0, 0], ahead = [0, 0], behind = [0, 0], kept = [0, 0];
  function people(t) {
    for (const u of army) {
      const span = u.show ? u.show.find(([a, b]) => t >= a && t <= b) : [-1, 1e3];
      if (!span) continue;
      const grow = Math.min(span[0] ? ease((t - span[0]) / 0.9) : 1, ease((span[1] - t) / 0.9));
      const back = Math.max(span[0], t - 0.2), on = Math.min(span[1], t + 0.2), gap = Math.max(0.05, on - back);
      const pose = poseAt(u.keys, t), was = poseAt(u.keys, back), next = poseAt(u.keys, on);
      const ship = u.kind === 'galley', craft = u.kind === 'boat', sea = ship, coats = COATS[u.id] || COATS.order, second = SECOND[u.kind] || SECOND.foot;
      const b = kit[MESH[u.kind] || u.kind], turned = (pose.a * Math.PI) / 180;
      u.figures.forEach((f, i) => {
        place(pose, f.u, f.v, spot); place(was, f.u, f.v, behind); place(next, f.u, f.v, ahead);
        const vx = (ahead[0] - behind[0]) / gap, vz = (ahead[1] - behind[1]) / gap, speed = Math.hypot(vx, vz);
        const loose = ship ? 1.1 : craft ? 0.9 : 0.55 + pose.wild * 0.9;
        let x = spot[0] + f.jx * loose, z = spot[1] + f.jz * loose;
        const dead = t - f.falls, alive = dead < 0;
        if (alive && pose.wild > 0 && !ship) { x += Math.sin(t * 3.1 + f.phase) * 0.22 * pose.wild; z += Math.cos(t * 2.7 + f.phase * 1.7) * 0.22 * pose.wild; }
        if (ship) { if (speed < 6 || x < 40) keepTo(-1, x, z, 1.7, kept); else { kept[0] = x; kept[1] = z; } [x, z] = kept; }
        else if (!u.ferry) { keepTo(1, x, z, 0.8, kept); [x, z] = kept; }
        const g = ground(x, z), wet = g <= 0;
        // Face the way you walk; standing still, face the front.
        const go = ease((speed - 0.5) / 1.5), way = Math.atan2(vx, -vz);
        let turn = turned + (f.jx + f.jz) * (ship ? 0.16 : 0.5) * (1 - go * 0.6);
        turn += Math.atan2(Math.sin(way - turn), Math.cos(way - turn)) * go;
        const coat = coats[Math.floor(f.luck * 97) % coats.length], extra = second[Math.floor(f.luck * 53) % second.length];
        const inside = 1 - ease((Math.max(Math.abs(x) - 72, Math.abs(z) - 68)) / 8); // nothing leaves the painted part
        if (inside <= 0) return;
        if (ship || craft) {
          const sink = alive ? 0 : clamp(dead / 2.4), size = (ship ? GALLEY : BOAT) * (0.92 + f.luck * 0.16) * grow * inside;
          if (sink >= 1) return;
          const bob = wet ? Math.sin(clock * 0.9 + f.phase) * 0.035 : 0;
          add(b, x, (wet ? bob : heightAt(x, z)) - sink * 1.1, z, turn, size, { tilt: sink * 0.7 + (wet ? Math.sin(clock * 0.8 + f.phase) * 0.02 : 0), phase: t * 7 + f.jx, stride: wet ? go : 0, a: ship ? GREEN[i % 3] : coat, b: extra, extra: ship ? sailSet(t, x, z) : 0 });
          if (!alive) for (let p = 0; p < 3; p++) cloud(x + (p - 1) * 0.7, 0.3 + dead * 0.7, z, 0.9, dead / 1.6, f.phase + p, SPRAY);
          return;
        }
        if (dead > 9) return;
        const down = alive ? 0 : ease(dead / 0.5), fade = alive ? 1 : 1 - ease((dead - 7) / 2);
        const afloat = wet && u.ferry, y = afloat ? 0.3 : Math.max(0, heightAt(x, z)) + (afloat ? 0 : onWork(u, x, z));
        const tone = alive ? coat : coat.map((c, k) => c + (EARTH[k] - c) * 0.45);
        add(b, x, y + down * 0.12, z, turn, TALL * (0.93 + f.luck * 0.14) * grow * inside * fade, { tilt: down * (f.jx > 0 ? 1.45 : -1.45) - (alive ? go * 0.1 : 0), phase: t * 9 + f.phase, stride: alive && !afloat ? Math.max(go, pose.wild * 0.5) : 0, a: tone, b: extra });
        if (afloat && i % 3 === 0) add(kit.skiff, x, 0, z, turn, 2 * grow, { phase: t * 5 + f.phase, stride: go });
        if (u.side === 'ottoman' && alive && (i === 2 || (i === (u.figures.length >> 1) && u.figures.length > 40))) add(i === 2 ? kit.redFlag : kit.sultanFlag, x + 0.3, y, z, 0.35, 3.1 * grow, { phase: f.phase });
        // Hand guns in the press of an assault.
        if (alive && pose.wild > 0.45 && f.luck < 0.34) {
          const beat = 2.1 + f.jx, shot = (t + f.phase) % beat;
          cloud(x + Math.sin(turn) * 0.9 + shot * 0.4, y + 1.1 + shot * 0.5, z - Math.cos(turn) * 0.9, 0.24 + shot * 0.38, shot / 1.2, f.phase + Math.floor((t + f.phase) / beat), SMOKE);
        }
      });
    }
  }
  const GREEN = set('#5d7257', '#6b7d5c', '#8a4a38');
  const sailSet = (t, x) => (x > 26 ? ease((x - 26) / 10) : 0);
  // Men posted on the walls stand higher than the ground behind them.
  const onWork = (u, x, z) => (u.id === 'elmo' || u.id === 'crossing' ? 0.55 : u.id === 'birgu' && z > 14.6 ? 0.55 : u.id === 'senglea' && z > 21.6 ? 0.5 : 0);

  let clock = 0;
  function things(t, night) {
    const taken = t > FLAGS.elmoTaken && t < 151, back = t > FLAGS.elmoBack;
    for (const [x, z, up, size] of [[28.4, 1.2, 2.2, 3.6], [23.8, 23.9, 1.7, 3], [38.4, 17, 1.3, 2.6], [45.8, 16, 1.2, 2.6]]) add(kit.orderFlag, x, heightAt(x, z) + up, z, 0.3, size, { phase: x });
    if (!taken && (t < FLAGS.elmoTaken || back)) add(kit.orderFlag, 24, heightAt(24, -42.2) + 0.9, -42.2, 0.3, 3.4, { phase: 2 });
    if (taken) add(kit.sultanFlag, 24, heightAt(24, -42.2) + 0.8, -42.2, 0.3, 3.6 * ease((t - FLAGS.elmoTaken) / 1), { phase: 2 });
    for (const [x, z, a] of [[24.4, 5.6, 2.7], [26.4, 11.6, 2.65], [28.7, 14.2, 2.75], [30.2, 17, 2.8]]) add(kit.galley, x, Math.sin(clock * 0.8 + x) * 0.03, z, a, 3.5, { phase: 0, a: rgb('#a63a2a'), b: rgb('#ece0c4') });

    for (const q of tents) {
      const { camp } = q, up = ease((t - camp.from - q.late * 4) / 1.2);
      if (!up) continue;
      const last = q.id < 200 && q.id >= 100 ? null : LAST_BURN;
      let burn = camp.burn && q.burns < camp.share ? camp.burn : null, gone = 1 - ease((t - camp.until - q.late * 3) / 1.2);
      if (burn === null && last && t > last[0]) burn = last;
      if (burn && t > burn[0] + q.late * 2) {
        const a = (t - burn[0] - q.late * 2) / (burn[1] - burn[0]);
        if (q.id % 2 === 0 || q.size > 4) blaze(q.x, q.y, q.z, q.size * 0.75, t, chance(q.id, 3), clamp(a * 6) * clamp((1 - a) * 3));
        gone = Math.min(gone, 1 - ease((a - 0.1) * 2.2) * 0.86);
        if (a > 1.4) gone = 0;
      }
      if (up * gone > 0.01) add(kit.tent, q.x, q.y, q.z, q.turn, q.size, { a: gone < 0.5 ? rgb('#5b4334') : q.trim, tall: up * gone });
      if (night > 0 && q.id % 9 === 0 && gone > 0.9) { cloud(q.x + 1, q.y + 0.4, q.z + 1, 0.35, (t * 0.8 + q.late) % 0.6, q.id, FLAME); glow(q.x + 1, q.z + 1, 0.55 * night, 4.5); }
    }
    for (const m of mounds) { const k = ease((t - m.at) / 0.8); if (k > 0) add(kit.mound, m.x, m.y, m.z, m.turn, 1, { tall: k }); }
    if (t > STAKES) stakes.forEach(([x, z], i) => add(kit.stake, x, 0, z, i, 1.15 * ease((t - STAKES - i * 0.05) / 0.6)));
    for (const g of guns) {
      const k = Math.min(ease((t - g.b.from) / 1.2), 1 - ease((t - g.b.until) / 1.2));
      if (k <= 0) continue;
      const shot = g.b.fire.some(([a, z]) => t > a && t < z) ? Math.max(0, Math.sin(t * 2.3 + g.i * 2)) ** 8 * 0.18 : 0;
      add(kit.gun, g.x - g.fx * shot, g.y, g.z - g.fz * shot, g.turn, g.size * k);
      if (!g.b.bare) for (const o of g.i ? [0.68] : [-0.68, 0.68]) { const x = g.x + g.fx * 0.75 - g.fz * o, z = g.z + g.fz * 0.75 + g.fx * o; add(kit.gabion, x, heightAt(x, z) - 0.05, z, o, 1.25 * k); }
    }
    // Boats that feed St Elmo by night.
    const [d0, , , d3] = NIGHTS[0];
    if (t > d0 && t < d3) for (let i = 0; i < 7; i++) {
      const u = (t * 0.11 + i / 7) % 1, there = u < 0.5, v = there ? u * 2 : 2 - u * 2, x = 28.6 + Math.sin(v * 3) * 1.6 + (there ? 0 : 1.6), z = -4.5 - v * 30;
      add(kit.skiff, x, 0, z, there ? 0 : Math.PI, 2 * ease((t - d0) / 1.5) * (1 - ease((t - d3 + 1.5) / 1.5)), { phase: t * 5 + i, stride: 1 });
      add(kit.garrison, x, 0.25, z + 0.2, there ? 0 : 3.1, 1.3 * ease((t - d0) / 1.5) * (1 - ease((t - d3 + 1.5) / 1.5)), { a: COATS.order[i % 4], b: SECOND.garrison[0] });
    }
    // The tower and the mine at the post of Castile.
    if (t > TOWER.from && t < 143) {
      const u = ease((t - TOWER.from) / (TOWER.hit - TOWER.from - 1)), x = TOWER.start[0] + (TOWER.end[0] - TOWER.start[0]) * u, z = TOWER.start[1] + (TOWER.end[1] - TOWER.start[1]) * u, fall = ease((t - TOWER.hit) / 1.4);
      add(kit.tower, x, heightAt(x, z), z, 0.75 - 0.35 * u, 1.75 * ease((t - TOWER.from) / 1) * (1 - ease((t - 141) / 2)), { tilt: fall * 1.25, tall: 1 - fall * 0.35 });
      for (let p = 0; p < 6; p++) cloud(x + (chance(p, 2) - 0.5) * 3, heightAt(x, z) + 1 + (t - TOWER.hit) * 0.8 + p * 0.3, z, 1.5, (t - TOWER.hit) / 2.6, p * 2.3, p % 2 ? DUST : DARK);
    }
    for (let p = 0; p < 12; p++) { const a = (t - MINE.t) / (2.4 + chance(p, 8) * 1.6), r = Math.sqrt(clamp(a)); cloud(MINE.x + (chance(p, 1) - 0.5) * 7 * r, 1.4 + r * (2 + chance(p, 3) * 5.5) - a * 1.5, MINE.z + (chance(p, 2) - 0.5) * 6 * r, 0.9 + r * 1.8, a, p * 3.3, p % 3 ? DUST : DARK); }
    // St Elmo burns in its last days, and the Marsa hospital when the riders come.
    const last = Math.max(ease((t - 53) / 1) * (1 - ease((t - 56) / 2)), ease((t - 60.5) / 1) * (1 - ease((t - 68) / 3)), 0.8 * nightAt(t) * (t > 40 && t < 51 ? 1 : 0));
    for (const [x, z, s] of [[21.5, -41, 1], [25.6, -43.6, 1.25], [24, -39.6, 0.9]]) blaze(x, heightAt(x, z) + 0.7, z, 1.35 * s, t, x, last);
    // Night watch fires on the defenders' side.
    if (night > 0) for (const [x, z] of [[34, 12], [42, 13], [20, 17], [28.5, 2.6]]) { cloud(x, heightAt(x, z) + 1.1, z, 0.3, (t * 0.7 + x) % 0.6, x, FLAME); glow(x, z, 0.5 * night, 4.5); }
  }

  // ---- The canvas behind the wall ----
  const colour = texture(gl.LINEAR), form = texture(gl.LINEAR), depth = texture(gl.NEAREST), target = gl.createFramebuffer();
  const old = texture(gl.LINEAR), oldTarget = gl.createFramebuffer();
  let tw = 0, th = 0, unit = 1, pw = 0, ph = 0, oldFor = 0;
  // The scene is drawn at the screen's own size, and at less on a device that cannot keep up. The plaster stays sharp.
  let share = 1, slow = 0, before = 0, least = 0.5;
  function pace() {
    const at = performance.now(), gap = at - before;
    before = at;
    slow = gap > 40 && gap < 1500 ? slow + Math.min(gap, 200) : Math.max(0, slow - 80);
    if (slow > 1200) { share = Math.max(least, share - 0.25); slow = 0; }
  }
  function age() {
    const wide = canvas.clientWidth;
    if (canvas.width === pw && canvas.height === ph && wide === oldFor) return;
    pw = canvas.width; ph = canvas.height; oldFor = wide;
    gl.bindTexture(gl.TEXTURE_2D, old); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, pw, ph, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, oldTarget);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, old, 0);
    gl.viewport(0, 0, pw, ph); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(plaster.p); gl.uniform2f(plaster.at.uWall, wide, (wide * ph) / pw);
    gl.bindVertexArray(wallVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function size() {
    const point = canvas.width / Math.max(1, canvas.clientWidth), over = point < 1.5 ? 1.5 : 1, boost = over * share;
    least = Math.min(1, Math.max(0.5, 1 / (point * over))); // never less than one dot for each screen point
    const w = Math.round(canvas.width * boost), h = Math.round(canvas.height * boost);
    if (w === tw && h === th) return;
    tw = w; th = h; unit = point * boost;
    for (const t of [colour, form]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }
    gl.bindTexture(gl.TEXTURE_2D, depth); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH24_STENCIL8, w, h, 0, gl.DEPTH_STENCIL, gl.UNSIGNED_INT_24_8, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colour, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, form, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  }
  const wallVao = gl.createVertexArray();
  gl.bindVertexArray(wallVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  for (const b of statics) { gl.bindBuffer(gl.ARRAY_BUFFER, b.buffer); gl.bufferData(gl.ARRAY_BUFFER, b.data.subarray(0, b.n * PER), gl.STATIC_DRAW); }

  const bind = (n, t, at) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(at, n); };
  const all = [...statics, ...Object.values(kit)];
  const ruins = new Float32Array(RUINS.length), fireData = new Float32Array(40);

  function draw({ t, clock: now, viewProj, eye }) {
    if (gl.isContextLost()) return;
    clock = now;
    pace(); size(); age();
    const night = nightAt(t);
    clouds = []; fires = [];
    for (const k in kit) kit[k].n = 0;
    people(t); things(t, night); gunfire(t);
    fires.sort((a, b) => b[2] - a[2]);
    fireData.fill(0); for (let i = 0; i < 10; i++) fireData[i * 4 + 3] = 1;
    fires.slice(0, 10).forEach((f, i) => fireData.set(f, i * 4));
    RUINS.forEach((id, i) => { ruins[i] = ruinAt(id, t); });

    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, tw, th);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true); gl.stencilMask(255);
    const pale = 1 - night * 0.228; // the bare plaster, a little dimmer by night
    gl.clearBufferfv(gl.COLOR, 0, [0.885 * pale, 0.835 * pale, 0.725 * pale, 0]); gl.clearBufferfv(gl.COLOR, 1, [0.5, 0.5, 0, 0]); gl.clearBufferfi(gl.DEPTH_STENCIL, 0, 1, 0);

    const light = (at) => { gl.uniform1f(at.uNight, night); gl.uniform4fv(at.uFire, fireData); gl.uniform1i(at.uFires, Math.min(10, fires.length)); };
    gl.useProgram(land.p);
    gl.uniformMatrix4fv(land.at.uView, false, viewProj); gl.uniform2f(land.at.uEdge, EDGE.x, EDGE.z); gl.uniform2f(land.at.uPainted, PAINTED.x, PAINTED.z); gl.uniform1f(land.at.uClock, clock);
    light(land.at);
    bind(0, groundTex, land.at.uGround); bind(1, paintTex, land.at.uPaint); bind(2, nameTex, land.at.uNames);
    gl.bindVertexArray(landVao);
    gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0);

    gl.useProgram(solid.p);
    gl.uniformMatrix4fv(solid.at.uView, false, viewProj); gl.uniform3fv(solid.at.uEye, eye); gl.uniform1f(solid.at.uClock, clock); gl.uniform1fv(solid.at.uRuin, ruins);
    light(solid.at);
    for (const k in kit) { const b = kit[k]; gl.bindBuffer(gl.ARRAY_BUFFER, b.buffer); gl.bufferData(gl.ARRAY_BUFFER, b.data.subarray(0, b.n * PER), gl.DYNAMIC_DRAW); }
    // Shadows first: each spot of ground is darkened once, however many shadows cross it.
    gl.uniform1f(solid.at.uFlat, 1);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false);
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -40);
    for (const b of all) if (b.shade && b.n) { gl.bindVertexArray(b.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, b.count, b.n); }
    gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true);
    gl.uniform1f(solid.at.uFlat, 0);
    for (const b of all) if (b.n) { gl.uniform1f(solid.at.uWeight, b.weight); gl.bindVertexArray(b.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, b.count, b.n); }

    if (clouds.length) {
      gl.useProgram(puff.p);
      gl.uniformMatrix4fv(puff.at.uView, false, viewProj);
      const l = Math.hypot(viewProj[1], viewProj[5], viewProj[9]), up = [viewProj[1] / l, viewProj[5] / l, viewProj[9] / l];
      const f = [viewProj[3], viewProj[7], viewProj[11]], right = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]];
      gl.uniform3fv(puff.at.uUp, up); gl.uniform3fv(puff.at.uRight, right); light(puff.at);
      gl.bindVertexArray(puffVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, puffBuffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(clouds), gl.DYNAMIC_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, clouds.length / 8);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(wall.p);
    bind(0, colour, wall.at.uColour); bind(1, form, wall.at.uForm); bind(2, depth, wall.at.uDepth); bind(3, old, wall.at.uPlaster);
    gl.uniform2f(wall.at.uPx, 1 / tw, 1 / th); gl.uniform1f(wall.at.uUnit, unit); gl.uniform1f(wall.at.uNight, night);
    gl.bindVertexArray(wallVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return { draw };
}
