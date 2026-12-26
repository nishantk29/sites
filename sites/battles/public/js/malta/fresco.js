// The Siege of Malta's art: a wall painting in the manner of the siege frescoes in the Grand Master's palace, Valletta.
// create() returns a scene that depends only on the moment (t) and the idle clock, so the slider can jump anywhere.
import { rng } from '../engine/timeline.js';
import { EDGE, GROUND, SIZE, ground, heightAt } from './harbour.js';
import { nightAt, ruinAt } from './battle.js';
import { STRIDE } from './shapes.js';
import { HITS, MILLS, RUINS, buildCreek, buildWorks, millSails } from './works.js';
import { PROPS } from './props.js';
import { FOLK } from './folk.js';
import { CARVED, carve } from './near.js';
import { MAN_V } from './limbs.js';
import { makeCrowd } from './crowd.js';
import { makeSteady } from './steady.js';
import { layStones, makeSmoke } from './smoke.js';
import { makeScenes } from './scenes.js';
import { VIEWS } from './views.js';
import { PAINTED, paintGround, paintNames } from './paint.js';
import { chance, clamp, ease } from './tools.js';
import * as S from './shaders.js';
import { room } from '../engine/room.js';

const PER = 16; // numbers for each thing drawn: place and turn, size tilt phase stride, two colours each with a spare
const MAN = 20; // and for a man, what he did a moment ago and how much of it is still in him
const NONE = [0.5, 0.5, 0.5], PLAIN = {};
const ROUND = 74, CLOSE = 165, TOO_NEAR = 2.35, MAKES = new Set(CARVED); // how tall on the screen a man is before he is drawn round, and before he is drawn at his finest; who would be cut open by the edge of the lens
const PUFFS = { smoke: 0, dust: 1, spray: 2, flame: 3, dark: 4 };
const OUTLINE = { tree: 0.25, treeFar: 0.45, shrub: 0.3, mound: 0.35, tent: 0.75, ridgeTent: 0.75, ball: 0.3, wake: 0, gull: 0.5, scar: 0, rope: 0.3, stone: 0.5 };
const UNSHADED = ['tree', 'ball', 'wake', 'gull', 'rope', 'stake', 'ladder', 'scar', 'pot', 'hoop', 'cauldron', 'hearth', 'roller', 'sacks', 'mound', 'tug'];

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
  const land = program(S.LAND_V, S.LAND_F), solid = program(S.SOLID_V, S.SOLID_F), men = program(MAN_V, S.MAN_F), sky = program(S.SKY_V, S.SKY_F), puff = program(S.PUFF_V, S.PUFF_F), wall = program(S.WALL_V, S.WALL_F), plaster = program(S.WALL_V, S.PLASTER_F);
  if (!land || !solid || !men || !sky || !puff || !wall || !plaster) return null;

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
  // Past the map the sea and the bare wall run on, so that a low view never comes to an edge.
  const farVao = gl.createVertexArray(), X = EDGE.x, Z = EDGE.z, F = 900;
  gl.bindVertexArray(farVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([[-F, -F, F, -Z], [-F, Z, F, F], [-F, -Z, -X, Z], [X, -Z, F, Z]].flatMap(([a, b, c, d]) => [a, b, c, b, a, d, a, d, c, b, c, d])), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // A batch is one mesh drawn many times. weight: how strong its outline is.
  const batch = (mesh, weight = 0.8, shade = true, shared = null, per = PER) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.v), gl.STATIC_DRAW);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, STRIDE * 4, i * 12); }
    const buffer = shared || gl.createBuffer(); // a shadow is drawn from the same list of men as the men are
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (let i = 0; i < per / 4; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, per * 4, i * 16); gl.vertexAttribDivisor(4 + i, 1); }
    return { vao, buffer, count: mesh.count, data: new Float32Array(per * 64), n: 0, per, weight, shade };
  };
  const put = (b, x, y, z, turn, h0, h1, h2, h3, a, a4, c, c4) => {
    if ((b.n + 1) * b.per > b.data.length) { const d = new Float32Array(b.data.length * 2); d.set(b.data); b.data = d; }
    const d = b.data; let o = b.n++ * b.per;
    d[o++] = x; d[o++] = y; d[o++] = z; d[o++] = turn; d[o++] = h0; d[o++] = h1; d[o++] = h2; d[o++] = h3; d[o++] = a[0]; d[o++] = a[1]; d[o++] = a[2]; d[o++] = a4; d[o++] = c[0]; d[o++] = c[1]; d[o++] = c[2]; d[o++] = c4; return o;
  };
  const fixed = (mesh, weight, shade) => { const b = batch(mesh, weight, shade); put(b, 0, 0, 0, 0, 1, 0, 0, 0, NONE, 1, NONE, 0); return b; };
  const statics = [fixed(buildWorks(), 0.85), fixed(buildCreek(), 0.7, false)];
  const kit = Object.fromEntries(Object.entries(PROPS).map(([k, m]) => [k, batch(m, OUTLINE[k] ?? 0.62, !UNSHADED.includes(k))]));
  // Each figure has a fine drawing for near and a plain one, with the same limbs, for far off and for every shadow.
  const folk = Object.fromEntries(Object.entries(FOLK).map(([k, m]) => { const all = m.map((one) => batch(one, 0.62, true, null, MAN)); if (all[1]) { const s = batch(m[1], 0, true, all[0].buffer, MAN); all[0].shadow = s; } return [k, all]; }));
  // The round drawing of each kind is carved when it is first wanted, one a frame, and the rest in idle moments.
  const quiet = globalThis.requestIdleCallback ?? ((f) => setTimeout(f, 40));
  let carved = false, waiting = false;
  // Twice over: 2 is the finest, 3 the one for a crowd. While one of them is still to be made the other stands in.
  const round = (kind, which) => { const b = batch(carve(kind, which === 2 ? 1 : 0.6), 0.5, true, null, MAN); b.shadow = batch(FOLK[kind][1] ?? FOLK[kind][0], 0, true, b.buffer, MAN); bodies.push(folk[kind][which] = b); moving.push(b); };
  const ahead = () => { if (gl.isContextLost()) return; for (const which of [3, 2]) { const k = CARVED.find((n) => !folk[n][which]); if (k) { round(k, which); quiet(ahead); return; } } };
  const sails = batch(millSails(), 0.6, false);
  for (const [x, z] of MILLS) put(sails, x - 0.4, heightAt(x, z) + 2, z - 0.5, 0.7, 1.7, 0, x, 0, NONE, 1, NONE, 0);
  // No tree where the reader's view passes: in front of any place the eye stands, or close about it.
  const crowded = (x, z) => VIEWS.some((v) => { const dx = x - v.x, dz = z - v.z, on = dx * Math.sin(v.look) + dz * Math.cos(v.look), off = Math.abs(dx * Math.cos(v.look) - dz * Math.sin(v.look)); return Math.hypot(dx, dz) < 5 || (on > 0 && on < 34 && off < 3 + on * 0.45); });
  const rand = rng(1565), trees = [], shrubs = batch(PROPS.shrub, 0.3, false);
  for (let n = 0; n < 5200 && (trees.length < 130 || shrubs.n < 620); n++) {
    const x = (rand() - 0.5) * 164, z = (rand() - 0.5) * 156, bare = ground(x, z) < 3 || (x > 8 && x < 50 && z > -4 && z < 27.5);
    if (bare) continue;
    if (shrubs.n < 620 && n % 5) { put(shrubs, x, heightAt(x, z) - 0.03, z, rand() * 6, 0.7 + rand() * 0.7, 0, 0, 0, NONE, 1, NONE, 0); continue; }
    if (trees.length >= 130 || crowded(x, z) || (x > -42 && x < 30 && z > -50 && z < 24) || (x < -20 && z > 38 && z < 64)) continue;
    trees.push([x, heightAt(x, z) - 0.05, z, rand() * 6, 1.5 + rand() * 1.3]);
  }
  statics.push(sails, shrubs);

  // ---- What the scenes ask to have drawn ----
  let view = null, wideness = 1, tallness = 1, clouds = new Float32Array(8 * 512), cn = 0, fires = [];
  // Whether a thing can reach the picture, and how near it is: things off to one side are never sent.
  const near = (x, y, z, room) => {
    const m = view, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < 1) return 0;
    const r = room * 3.8 + 0.4; // the lens: one unit at distance w covers about 3.5 / w of half the picture's height
    return Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]) < w + r * wideness && Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13]) < w + r ? w : 0;
  };
  const steady = makeSteady();
  const cast = {
    depth: (x, z) => near(x, 1, z, 5) || 9, // how far in front of the reader
    close: (x, z, d) => { const w = near(x, 1, z, 5); return w > 0 && w < d; },
    prop(name, x, y, z, turn, size, { tilt = 0, phase = 0, stride = 0, a = NONE, b = NONE, tall = 1, extra = 0 } = PLAIN) {
      if (size > 0.01 && near(x, y, z, size * 1.3)) put(kit[name], x, y, z, turn, size, tilt, phase, stride, a, tall, b, extra);
    },
    man(kind, x, y, z, turn, size, what, beat, gait, { a = NONE, b = NONE, own = 0.5, fall = 0, id = 0 } = PLAIN) {
      if (size <= 0.02) return;
      const w = near(x, y + size * 0.5, z, size * 1.2); if (!w) return;
      const [fine, plain] = folk[kind], tall = (size * tallness * 1.74) / w; // in screen points
      if (w < TOO_NEAR) return;
      const which = tall > CLOSE ? 2 : 3;
      if (tall > ROUND && !folk[kind][which] && MAKES.has(kind)) { if (carved) waiting = true; else { carved = true; round(kind, which); } }
      const best = tall > ROUND ? folk[kind][which] ?? folk[kind][5 - which] : null;
      const now = id && tall > 24 ? steady.man(id, x, y, z, turn, what, beat, gait) : null, to = best ?? (plain && tall < 27 ? plain : fine);
      let o = now ? put(to, now.x, now.y, now.z, now.turn, size, what, now.beat % 6283.1853, now.gait, a, fall, b, own) : put(to, x, y, z, turn, size, what, beat % 6283.1853, gait, a, fall, b, own);
      const d = to.data; d[o++] = now ? now.old : 0; d[o++] = now ? now.oldBeat % 6283.1853 : 0; d[o] = now ? now.mix : 0;
    },
    puff(x, y, z, size, age, seed, kind) {
      const w = age >= 0 && age < 1 && size > 0.03 && near(x, y, z, size); if (!w) return;
      size *= clamp((w - 1.5) / (size * 2.4)); const most = w * (kind === 'flame' ? 0.26 : 0.15) + 0.12; size = most * (1 - Math.exp(-size / most)); // a cloud thins as it comes up to the reader's face, or one puff would hide everything
      if ((cn + 1) * 8 > clouds.length) { const d = new Float32Array(clouds.length * 2); d.set(clouds); clouds = d; }
      clouds.set([x, y, z, size, age, seed, PUFFS[kind], 0], cn++ * 8);
    },
    glow(x, z, strength, reach) { if (strength > 0.02 && near(x, 1, z, reach)) fires.push([x, z, strength, reach]); },
    // A fire that leans and licks, with dark smoke trailing off it.
    blaze(x, y, z, size, at, seed, strength = 1) {
      if (strength <= 0.01) return;
      for (let k = 0; k < 9; k++) { const a = (at * (0.7 + (k % 3) * 0.16) + k / 9 + seed) % 1; cast.puff(x + (chance(seed, k) - 0.5) * size * 1.5 + a * a * size * 0.4, y + size * 0.25 + a * size * 0.95, z + (chance(seed, k + 5) - 0.3) * size * 0.9, size * (0.78 - a * 0.5) * strength, a * 0.62, seed + k, 'flame'); }
      const s = size * strength;                                       // a dying fire's column gets lower as well as thinner, so it stays one column
      for (let k = 0; k < 9; k++) { const a = (at * 0.13 + k / 9 + seed) % 1; cast.puff(x + a * a * s * 2.2 + a * s, y + size * 0.5 + s * 0.6 + a * s * 3.6, z - a * s * 1.2, s * (0.55 + a * 0.95) * Math.min(1, (1 - a) * 5), 0.1 + a * 0.62, seed + k * 1.7, 'dark'); }
      cast.glow(x, z, 0.9 * strength, size * 4);
    },
    torch(x, y, z, size, seed, strength) { if (strength < 0.03) return; for (let k = 0; k < 2; k++) cast.puff(x, y + ((clock * 1.4 + k / 2 + seed) % 1) * size, z, size * 0.8, ((clock * 1.4 + k / 2 + seed) % 1) * 0.6, seed + k, 'flame'); cast.glow(x, z, 0.6 * strength, 4.6); },
    // A hand gun: the flash, then a ball of smoke that drifts off.
    shot(x, y, z, turn, age, seed, size) {
      const fx = Math.sin(turn), fz = -Math.cos(turn), out = size * 0.85; if (age < 0) return;
      if (age < 0.12) { cast.puff(x + fx * (out + 0.15), y, z + fz * (out + 0.15), 0.26, 0.1, seed, 'flame'); cast.glow(x + fx, z + fz, 0.35, 2.4); }
      cast.puff(x + fx * (out + age * 0.7) + age * 0.35, y + age * 0.32, z + fz * (out + age * 0.7) - age * 0.15, 0.2 + age * 0.34, age / 2.2, seed, 'smoke');
    },
  };
  layStones();
  let clock = 0, first = true;
  const people = makeCrowd(army, cast), smoke = makeSmoke(cast), scenes = makeScenes(cast);

  // ---- Smoke and fire ----
  const puffVao = gl.createVertexArray(), puffBuffer = gl.createBuffer();
  gl.bindVertexArray(puffVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, puffBuffer);
  for (const [i, o] of [[1, 0], [2, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(i, 1); }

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
    const { wide } = room(canvas);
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
    const point = canvas.width / Math.max(1, room(canvas).wide), over = point < 1.5 ? 1.5 : 1, boost = over * share;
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
  for (const b of statics) { gl.bindBuffer(gl.ARRAY_BUFFER, b.buffer); gl.bufferData(gl.ARRAY_BUFFER, b.data.subarray(0, b.n * b.per), gl.STATIC_DRAW); }

  const bind = (n, t, at) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(at, n); };
  const things = [...statics, ...Object.values(kit).filter((b) => b !== kit.scar)], bodies = Object.values(folk).flat(), moving = [...Object.values(kit), ...bodies];
  const ruins = new Float32Array(RUINS.length), hits = new Float32Array(HITS.flat()), fireData = new Float32Array(40);

  // Which way the reader's lines of sight run, for the sky: straight ahead, and to the right and top edges of the picture.
  const ray = (at, i, k, name) => { const v = [k[i], k[i + 4], k[i + 8]], q = i === 3 ? 1 : v[0] ** 2 + v[1] ** 2 + v[2] ** 2; gl.uniform3f(at[name], v[0] / q, v[1] / q, v[2] / q); };
  // The sky reddens at each nightfall and each dawn, and as the fleet sails.
  const warmAt = (t) => { const n = nightAt(t); return Math.max(4 * n * (1 - n), ease((t - 158) / 8) * 0.55); };
  // How high a name stands: over the men's heads, and for a unit some way off over the horizon too, so that it doesn't lie on the
  // men in front. From among the men, whoever is too far off to make out goes unnamed.
  let stood = [0, 90, 0];
  function nameHeight(unit, x, z) {
    const over = heightAt(x, z) + (unit.kind === 'galley' ? 4.6 : unit.side === 'order' && !unit.ferry ? 4 : 2.3), far = Math.hypot(x - stood[0], z - stood[2]), sea = unit.kind === 'galley' || unit.kind === 'boat';
    if (stood[1] - over > 2.6) return over;
    return far > (sea ? 55 : 34) ? null : far > 9 ? Math.max(over, stood[1] + far * 0.05) : over;
  }
  const scene = { draw, nameHeight };
  function draw({ t, clock: now, viewProj, eye, cam }) {
    if (gl.isContextLost()) return;
    clock = now; view = viewProj; wideness = canvas.height / canvas.width; tallness = room(canvas).tall || 340;
    pace(); size(); age();
    const night = nightAt(t), warm = warmAt(t), low = clamp(1 - (eye[1] - 9) / 22);
    carved = waiting = false; cn = 0; fires = [];
    for (const b of moving) b.n = 0;
    steady.begin(t, clock); people(t, clock); scenes(t, clock, night); smoke(t, clock); stood = eye;
    for (const [x, y, z, turn, size] of trees) cast.prop(cast.close(x, z, 34) ? 'tree' : 'treeFar', x, y, z, turn, size);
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
    gl.useProgram(sky.p); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    ray(sky.at, 0, viewProj, 'uRayX'); ray(sky.at, 1, viewProj, 'uRayY'); ray(sky.at, 3, viewProj, 'uRayZ');
    gl.uniform1f(sky.at.uNight, night); gl.uniform1f(sky.at.uWarm, warm); gl.uniform1f(sky.at.uClock, clock);
    if (low > 0) { gl.bindVertexArray(wallVao); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    gl.useProgram(land.p); gl.uniform1f(land.at.uLow, low); gl.uniform1f(land.at.uWarm, warm); gl.uniform3fv(land.at.uEye, eye);
    gl.uniformMatrix4fv(land.at.uView, false, viewProj); gl.uniform2f(land.at.uEdge, EDGE.x, EDGE.z); gl.uniform2f(land.at.uPainted, PAINTED.x, PAINTED.z); gl.uniform1f(land.at.uClock, clock);
    gl.uniform1f(land.at.uLetters, ease((cam.dist - 62) / 45)); // the painted names are for the map, not for a man's eye view
    light(land.at);
    bind(0, groundTex, land.at.uGround); bind(1, paintTex, land.at.uPaint); bind(2, nameTex, land.at.uNames);
    gl.bindVertexArray(farVao); gl.drawArrays(gl.TRIANGLES, 0, 24);
    gl.bindVertexArray(landVao);
    gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0);

    for (const { at, p } of [solid, men]) {
      gl.useProgram(p);
      gl.uniformMatrix4fv(at.uView, false, viewProj); gl.uniform3fv(at.uEye, eye); gl.uniform1f(at.uClock, clock);
      if (at.uRuin) { gl.uniform1fv(at.uRuin, ruins); gl.uniform3fv(at.uHit, hits); }
      light(at);
    }
    for (const b of moving) if (b.n) { gl.bindBuffer(gl.ARRAY_BUFFER, b.buffer); gl.bufferData(gl.ARRAY_BUFFER, b.data.subarray(0, b.n * b.per), gl.DYNAMIC_DRAW); }
    const each = (program, list, flat) => { gl.useProgram(program.p); gl.uniform1f(program.at.uFlat, flat); for (const b of list) if (b.n && (!flat || flat > 1 || b.shade)) { if (!flat) gl.uniform1f(program.at.uWeight, b.weight); const m = (flat && b.shadow) || b; gl.bindVertexArray(m.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.count, b.n); } };
    // Shadows and scorched ground first: each spot is darkened once, however many shadows cross it.
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false);
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -40);
    each(solid, things, 1); each(men, bodies, 1); each(solid, [kit.scar], 2);
    gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true);
    each(solid, things, 0); each(men, bodies, 0);

    if (cn) {
      gl.useProgram(puff.p);
      gl.uniformMatrix4fv(puff.at.uView, false, viewProj);
      const l = Math.hypot(viewProj[1], viewProj[5], viewProj[9]), up = [viewProj[1] / l, viewProj[5] / l, viewProj[9] / l];
      const f = [viewProj[3], viewProj[7], viewProj[11]], right = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]];
      gl.uniform3fv(puff.at.uUp, up); gl.uniform3fv(puff.at.uRight, right); light(puff.at);
      gl.bindVertexArray(puffVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, puffBuffer); gl.bufferData(gl.ARRAY_BUFFER, clouds.subarray(0, cn * 8), gl.DYNAMIC_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, cn);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(wall.p);
    bind(0, colour, wall.at.uColour); bind(1, form, wall.at.uForm); bind(2, depth, wall.at.uDepth); bind(3, old, wall.at.uPlaster);
    gl.uniform2f(wall.at.uPx, 1 / tw, 1 / th); gl.uniform1f(wall.at.uUnit, unit); gl.uniform1f(wall.at.uNight, night);
    gl.uniform1f(wall.at.uHeat, (1 - night) * clamp((t - 84) / 20) * clamp((150 - t) / 10) * 0.9); gl.uniform1f(wall.at.uClock, clock);
    gl.bindVertexArray(wallVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (first) { first = false; quiet(ahead); }
    if (waiting) scene.onchange?.();
  }
  return scene;
}
