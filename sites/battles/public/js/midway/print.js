// Midway's art: a colour woodblock print of the open sea, drawn live. The whole picture is one sheet in the manner of
// Japanese landscape prints of the 1920s to 1940s (shin-hanga): flat inks, wiped gradations, a dark key line, and the
// colour of the hour. The light follows the real clock of 4 June 1942, from before sunrise to night.
import { poseAt, rng } from '../engine/timeline.js';
import { DURATION, PLACES, hourAt } from './battle.js';
import { buildModels, FLOATS } from './models.js';
import { ISLE, SCALE, sailing } from './sail.js';
import { aloftOf } from './aloft.js';
import { CLOUD, effectsOf } from './effects.js';
import { SKY_VS, SKY_FS, SOLID_VS, SOLID_FS, WAKE_VS, WAKE_FS, PUFF_VS, PUFF_FS, STREAK_VS, STREAK_FS } from './shaders.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
// The inks for each hour. zen, mid and hor are the sky from the top down; deep, sea and far the water from near to far.
const NAMES = ['zen', 'mid', 'hor', 'deep', 'sea', 'far', 'foam', 'sunCol', 'shade', 'light'];
const INKS = [
  [4.5, '#2c3a63', '#8a7391', '#f2ac7c', '#1b3557', '#35597f', '#c08d8d', '#f4dcc6', '#ffd9a0', '#5d6488', '#d9b9a6'],
  [5.4, '#4a6c97', '#c7a9a0', '#fac98b', '#1c4268', '#3a6d92', '#dba98c', '#fbe9cf', '#ffe2a0', '#6f7898', '#f6d9b6'],
  [7, '#3c78ad', '#93bccb', '#f3e2b8', '#164a78', '#2f7ba0', '#a9cbc6', '#f8f0dc', '#fff0c0', '#7587a3', '#fdf1da'],
  [10, '#1f62a3', '#6fabcc', '#e9ead2', '#103f70', '#1f6fa0', '#8cc0ca', '#f8f3e4', '#fff6d8', '#7488a8', '#fff8ea'],
  [14, '#2566a2', '#86b1c4', '#efe6c4', '#12436f', '#27739c', '#9cc2be', '#f8f1de', '#fff0c4', '#76849f', '#fff3da'],
  [16.8, '#3b6896', '#c8b391', '#f6c678', '#17426a', '#3b7288', '#dcb37e', '#fbe8c4', '#ffd27a', '#70748f', '#ffe0ac'],
  [18.5, '#30305f', '#9c5170', '#f2713f', '#1a2a52', '#494f7c', '#d9745a', '#fbd2ac', '#ffb060', '#5a5a80', '#f0a784'],
  [19.4, '#181f45', '#4a3a68', '#b0505a', '#101d3f', '#26365f', '#74496a', '#d9b0ae', '#e87850', '#484f78', '#a98a9a'],
  [21.5, '#0b1230', '#18284f', '#33466f', '#0a1734', '#152d54', '#2b406a', '#93a9c8', '#8ea6cf', '#36446e', '#7d90b4'],
].map(([h, ...c]) => [h, ...c.map(rgb)]);
export function inksAt(h) {
  let i = 0;
  while (i < INKS.length - 2 && INKS[i + 1][0] <= h) i++;
  const a = INKS[i], b = INKS[i + 1], u = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0])));
  return Object.fromEntries(NAMES.map((n, k) => [n, a[k + 1].map((v, j) => v + (b[k + 1][j] - v) * u)]));
}
// Sunrise a little before 5:00 to the north-east, sunset about 18:45 to the north-west, high at noon to the south.
export function sunAt(h) {
  const u = (h - 4.95) / 13.8, high = Math.sin(Math.PI * Math.min(1.1, Math.max(-0.1, u)));
  const az = ((63 + 234 * Math.min(1.04, Math.max(-0.04, u))) * Math.PI) / 180, el = high * 1.3;
  return [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
}

function invert(m) {
  const o = new Float32Array(16), a = Array.from(m), b = [];
  for (let i = 0; i < 4; i++) b.push([a[i], a[i + 4], a[i + 8], a[i + 12], +(i === 0), +(i === 1), +(i === 2), +(i === 3)]);
  for (let i = 0; i < 4; i++) {
    let p = i;
    for (let r = i + 1; r < 4; r++) if (Math.abs(b[r][i]) > Math.abs(b[p][i])) p = r;
    [b[i], b[p]] = [b[p], b[i]];
    const d = b[i][i];
    b[i] = b[i].map((v) => v / d);
    for (let r = 0; r < 4; r++) if (r !== i) { const k = b[r][i]; b[r] = b[r].map((v, c) => v - k * b[i][c]); }
  }
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = b[r][c + 4];
  return o;
}

export function create(canvas, army) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const at = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); at[n] = gl.getUniformLocation(p, n); }
    return { p, at };
  };
  const sky = program(SKY_VS, SKY_FS), solid = program(SOLID_VS, SOLID_FS), wake = program(WAKE_VS, WAKE_FS), puff = program(PUFF_VS, PUFF_FS), streaks = program(STREAK_VS, STREAK_FS);
  const attrib = (i, n, stride, off, per = 0) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4); gl.vertexAttribDivisor(i, per); };
  const buffer = (data, usage) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage); return b; };

  const skyVao = gl.createVertexArray();
  gl.bindVertexArray(skyVao); buffer(new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  { const i = gl.getAttribLocation(sky.p, 'p'); attrib(i, 2, 2, 0); }

  const ships = army.filter((u) => u.kind === 'ship'); ships.forEach((s, i) => { s.phase = i * 1.7; s.sinks = s.figures[0].falls; });
  for (const u of army) if (u.kind === 'air') u.figures.forEach((f, i) => { f.rank = (i + 0.5) / u.figures.length; });
  const sea = sailing(ships, DURATION), air = aloftOf(army, sea, DURATION), effects = effectsOf({ ships, sea, air, duration: DURATION });

  // One batch for each kind of ship and plane: its shape once, then 8 numbers for every one in the picture. Aircraft have
  // three: the full cut near the eye, a plain one further off, and the plain one again as the shadow of those near the water.
  const ROOM = 280, batches = {};
  const addBatch = (name, mesh, more) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    buffer(mesh, gl.STATIC_DRAW);
    for (let i = 0; i < 4; i++) attrib(i, 3, FLOATS, i * 3);
    const data = new Float32Array(ROOM * 8), buf = buffer(data, gl.DYNAMIC_DRAW);
    attrib(4, 3, 8, 0, 1); attrib(5, 3, 8, 3, 1); attrib(6, 2, 8, 6, 1);
    batches[name] = { vao, buf, data, n: 0, size: mesh.length / FLOATS, air: false, solid: true, shade: true, ...more };
  };
  const kinds = new Set(air.planes.map((u) => u.type)), models = buildModels();
  for (const [name, mesh] of Object.entries(models)) if (!name.endsWith('Far')) addBatch(name, mesh, { air: kinds.has(name), shade: !kinds.has(name) });
  for (const k of kinds) { addBatch(k + 'Far', models[k + 'Far'], { air: true, shade: false }); addBatch(k + 'Low', models[k + 'Far'], { air: true, solid: false }); }
  const modelOf = (u) => (u.hull === 'cruiser' || u.hull === 'destroyer' ? u.hull + (u.side === 'japan' ? 'J' : 'A') : u.hull);
  const send = (b, pose) => { if (b.n < ROOM) b.data.set(pose, b.n++ * 8); };

  const RIBBON = 7, ribbonData = new Float32Array((ships.length * 24 + 40 * 10) * 6 * RIBBON);
  const wakeVao = gl.createVertexArray();
  gl.bindVertexArray(wakeVao); const wakeBuf = buffer(ribbonData, gl.DYNAMIC_DRAW); attrib(0, 4, RIBBON, 0); attrib(1, 3, RIBBON, 4);
  // A strip of foam on the water, point by point: place, the way across, half width, distance run, strength, age.
  let verts = 0, last = null;
  const ribbon = {
    start() { last = null; },
    add(x, z, nx, nz, w, run, strength, age) {
      const p = [x, z, nx, nz, w, run, strength, age], q = last; last = p; if (!q || (verts + 6) * RIBBON > ribbonData.length) return;
      for (const [c, e] of [[q, -1], [q, 1], [p, 1], [q, -1], [p, 1], [p, -1]]) { const o = verts++ * RIBBON; ribbonData[o] = c[0] + c[2] * c[4] * e; ribbonData[o + 1] = c[1] + c[3] * c[4] * e; ribbonData[o + 2] = e; ribbonData[o + 3] = c[5]; ribbonData[o + 4] = c[6]; ribbonData[o + 5] = c[7]; ribbonData[o + 6] = c[4]; }
    },
  };

  const MAX = 1200, cards = new Float32Array(MAX * 8), sorted = new Float32Array(MAX * 8), depth = new Float32Array(MAX), order = new Uint16Array(MAX);
  const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
  const puffVao = gl.createVertexArray();
  gl.bindVertexArray(puffVao); buffer(quad, gl.STATIC_DRAW); attrib(0, 2, 2, 0);
  const puffBuf = buffer(cards, gl.DYNAMIC_DRAW); attrib(1, 4, 8, 0, 1); attrib(2, 4, 8, 4, 1);
  const LINES = 400, lines = new Float32Array(LINES * 8), lineVao = gl.createVertexArray();
  gl.bindVertexArray(lineVao); buffer(quad, gl.STATIC_DRAW); attrib(0, 2, 2, 0);
  const lineBuf = buffer(lines, gl.DYNAMIC_DRAW); attrib(1, 3, 8, 0, 1); attrib(2, 3, 8, 3, 1); attrib(3, 2, 8, 6, 1);
  gl.bindVertexArray(null);

  // Scattered cumulus, kept to the edges of the action.
  const rand = rng(642);
  const clouds = Array.from({ length: 46 }, () => ({ x: (rand() - 0.5) * 420, z: (rand() - 0.5) * 420, y: 9 + rand() * 9, s: 6 + rand() * 11, seed: rand() }))
    .filter((c) => Math.abs(c.x) > 88 || Math.abs(c.z) > 84);

  let count = 0, dashes = 0, eyeAt = [0, 0, 0], M = null, tall = 1;
  const card = (x, y, z, size, kind, age, seed, heat) => {
    // A puff that would fill the glass is let shrink away instead: the eye flies through smoke, not into a wall.
    if (kind !== CLOUD) size *= Math.min(1, Math.max(0, (Math.hypot(x - eyeAt[0], y - eyeAt[1], z - eyeAt[2]) - 3) / (4 + size * 2.5)));
    if (count >= MAX || size < 0.02 || (kind !== CLOUD && !seen(x, y, z, size * 2.4))) return;
    const o = count++ * 8;
    cards[o] = x; cards[o + 1] = y; cards[o + 2] = z; cards[o + 3] = size; cards[o + 4] = kind; cards[o + 5] = age; cards[o + 6] = seed; cards[o + 7] = heat;
  };
  const streak = (ax, ay, az, bx, by, bz, wide, kind) => { if (dashes >= LINES || ay < 0 || by < 0) return; const o = dashes++ * 8; lines[o] = ax; lines[o + 1] = ay; lines[o + 2] = az; lines[o + 3] = bx; lines[o + 4] = by; lines[o + 5] = bz; lines[o + 6] = wide; lines[o + 7] = kind; };
  // How many points of the screen something `size` across fills, or 0 when it is out of the picture.
  const seen = (x, y, z, size) => {
    const w = M[3] * x + M[7] * y + M[11] * z + M[15]; if (w < -size) return 0;
    const px = (size * 1.74 * tall) / Math.max(w, 1), room = 1 + (size * 3.5) / Math.max(w, 1), cx = M[0] * x + M[4] * y + M[8] * z + M[12], cy = M[1] * x + M[5] * y + M[9] * z + M[13];
    return w > 1 && (Math.abs(cx) > w * room || Math.abs(cy) > w * room) ? 0 : px;
  };

  const pose = new Float32Array(8), fires = new Float32Array(20), wakeOf = new Float32Array(24 * 4);
  const NEAR = 30;                             // points across: anything smaller is drawn from the plain cut

  function gather(t, clock) {
    for (const b of Object.values(batches)) b.n = 0;
    count = 0; dashes = 0; verts = 0; fires.fill(0);
    for (const s of ships) {
      const p = sea.shipPose(s, t); if (p.sink >= 1) continue;
      const big = s.hull === 'destroyer' ? 0.45 : s.hull === 'cruiser' ? 0.65 : 1, near = seen(p.x, 1, p.z, 17 * big);
      const swell = clock * 0.8 + s.phase;
      pose.set([p.x, p.y + Math.sin(swell) * 0.05, p.z, p.yaw, p.sink * 0.5 + Math.sin(swell * 0.8 + 1) * 0.011 / big, p.list + p.heel + Math.sin(swell * 0.7) * 0.02, SCALE, 0.5 + (s.phase % 1) * 0.1]);
      if (near) send(batches[modelOf(s)], pose);
      // The wake is her own course, back through the last of it.
      if (p.speed > 0.05 && seen(p.x, 0, p.z, 34)) {
        const long = 30 * big, n = sea.trail(s, t, long, wakeOf), bow = 6.2 * big * SCALE / 1.3; ribbon.start();
        for (let i = -1; i < n; i++) {
          const o = Math.max(0, i) * 4, yaw = wakeOf[o + 2], run = i < 0 ? 0 : wakeOf[o + 3] + bow, x = wakeOf[o] + (i < 0 ? Math.sin(yaw) * bow : 0), z = wakeOf[o + 1] + (i < 0 ? Math.cos(yaw) * bow : 0);
          ribbon.add(x, z, Math.cos(yaw), -Math.sin(yaw), (0.15 + Math.min(run, 9 * big) * 0.17 + run * 0.055), run, Math.min(1, p.speed * 1.8), run / (long + bow));
        }
      }
    }
    if (seen(PLACES.midway.x, 0, PLACES.midway.z, 24)) { pose.set([PLACES.midway.x, 0, PLACES.midway.z, 0, 0, 0, ISLE, 0.5]); send(batches.atoll, pose); }
    const wanted = (x, y, z) => seen(x, y, z, 3) > 0;
    for (const u of air.planes) for (const f of u.figures) {
      const doing = air.planeAt(u, f, t, pose, wanted); if (!doing) continue;
      const near = seen(pose[0], pose[1], pose[2], 2 * pose[6] * (u.type === 'b17' ? 1.8 : 1)); if (!near) continue;
      // One that sweeps right past the eye is not let grow over the whole picture.
      pose[6] *= Math.min(1, Math.hypot(pose[0] - eyeAt[0], pose[1] - eyeAt[1], pose[2] - eyeAt[2]) / 8.5);
      send(batches[near > NEAR ? u.type : u.type + 'Far'], pose);
      if (doing !== 'deck' && pose[1] < 3.4) send(batches[u.type + 'Low'], pose);
    }
    effects.gather(t, clock, { card, streak, ribbon, fires, seen }); effects.guns(t, streak);
  }

  // Name tags follow their squadron, and wait out of sight until it is in the air.
  const tagged = [...air.planes, ...ships].filter((u) => u.label).map((u) => ({ u, home: [...u.tag] }));
  function tags(t) {
    for (const { u, home } of tagged) {
      const plane = u.kind === 'air', away = plane && (t < u.from[1] + 1.5 || (u.to && t > u.to[1]) || (u.dive && t > u.dive[1] + 0.6) || (u.id === 'best' && t < 87));
      if (away) { u.tag[0] = 1e5; continue; }
      const key = poseAt(u.keys, t), ship = plane ? null : sea.shipAt(u, t), [x, y, z] = plane ? air.middle(u, t) : [ship[0], 2.6, ship[1]];
      // The player hangs a tag 3 above the water. Seen from the eye, that must fall on the squadron, however high it flies:
      // so the point is slid along the line of sight, or as far as it can go when the planes are above the eye.
      const top = Math.min(y + 1.2, eyeAt[1] * 0.86), k = (eyeAt[1] - 3) / Math.max(0.3, eyeAt[1] - top);
      const px = eyeAt[1] > 3.4 ? eyeAt[0] + (x - eyeAt[0]) * k : x, pz = eyeAt[1] > 3.4 ? eyeAt[2] + (z - eyeAt[2]) * k : z;
      u.tag[0] = px - key.x; u.tag[1] = pz - key.z;
    }
  }

  const use = ({ p, at }, look, sun, h, clock) => {
    gl.useProgram(p);
    gl.uniform3fv(at.uShade, look.shade); gl.uniform3fv(at.uLight, look.light); gl.uniform3f(at.uInk, 0.09, 0.1, 0.17); gl.uniform3fv(at.uSun, sun);
    gl.uniform1f(at.uPx, Math.max(1, canvas.width / (canvas.clientWidth || canvas.width))); gl.uniform1f(at.uClock, clock);
  };

  return {
    air, sea,
    draw({ t, clock, viewProj, eye }) {
      const h = hourAt(t), look = inksAt(h), sun = sunAt(h), night = Math.min(1, Math.max(0, (h - 18.9) / 1.4)), glow = Math.min(1, Math.max(0, 1 - Math.abs(sun[1] - 0.02) * 2.2)) * (1 - night);
      eyeAt = eye; M = viewProj; tall = canvas.clientHeight || 400;
      gather(t, clock);
      tags(t);
      for (const c of clouds) {
        const x = ((c.x - clock * 0.12 + 630) % 420) - 210, far = Math.hypot(x - eye[0], c.y - eye[1], c.z - eye[2]);
        card(x, c.y, c.z, c.s, CLOUD, 0, c.seed, Math.min(1, Math.max(0, (far - 45) / 40)));
      }
      // Cards are painted from the back forwards.
      const m = viewProj; for (let i = 0; i < count; i++) { order[i] = i; depth[i] = m[3] * cards[i * 8] + m[7] * cards[i * 8 + 1] + m[11] * cards[i * 8 + 2]; }
      order.subarray(0, count).sort((a, b) => depth[b] - depth[a]);
      for (let k = 0; k < count; k++) { const from = order[k] * 8; for (let i = 0; i < 8; i++) sorted[k * 8 + i] = cards[from + i]; }

      const right = [m[0], m[4], m[8]], up = [m[1], m[5], m[9]], norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
      const R = norm(right), U = norm(up), side = [sun[0] * R[0] + sun[1] * R[1] + sun[2] * R[2], sun[0] * U[0] + sun[1] * U[1] + sun[2] * U[2] + 0.25], sl = Math.hypot(...side) || 1;
      const px = Math.max(1, canvas.width / (canvas.clientWidth || canvas.width));

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      use(sky, look, sun, h, clock);
      gl.uniformMatrix4fv(sky.at.uInv, false, invert(viewProj)); gl.uniform3fv(sky.at.uEye, eye);
      for (const [n, k] of [['uZen', 'zen'], ['uMid', 'mid'], ['uHor', 'hor'], ['uDeep', 'deep'], ['uSea', 'sea'], ['uFar', 'far'], ['uFoam', 'foam'], ['uSunCol', 'sunCol']]) gl.uniform3fv(sky.at[n], look[k]);
      gl.uniform1f(sky.at.uNight, night); gl.uniform1f(sky.at.uGlow, glow); gl.uniform3f(sky.at.uAtoll, PLACES.midway.x, PLACES.midway.z, ISLE); gl.uniform4fv(sky.at.uFires, fires);
      gl.bindVertexArray(skyVao); gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      use(wake, look, sun, h, clock);
      gl.uniformMatrix4fv(wake.at.uVP, false, viewProj); gl.uniform3fv(wake.at.uFoam, look.foam); gl.uniform3fv(wake.at.uDeep, look.deep);
      gl.bindVertexArray(wakeVao); gl.bindBuffer(gl.ARRAY_BUFFER, wakeBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, ribbonData, 0, verts * RIBBON); gl.drawArrays(gl.TRIANGLES, 0, verts);

      use(solid, look, sun, h, clock);
      gl.uniformMatrix4fv(solid.at.uVP, false, viewProj); gl.uniform2f(solid.at.uView, canvas.width, canvas.height); gl.uniform4fv(solid.at.uFires, fires); gl.uniform1f(solid.at.uWarm, 0.25 + night * 0.75);
      const each = (which, run) => { for (const b of Object.values(batches)) if (b.n && b[which]) { gl.bindVertexArray(b.vao); run(b); gl.drawArraysInstanced(gl.TRIANGLES, 0, b.size, b.n); } };
      for (const b of Object.values(batches)) if (b.n) { gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.data, 0, b.n * 8); }
      gl.uniform1f(solid.at.uLine, 0); gl.uniform1f(solid.at.uFlat, 1); each('shade', () => {});
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.uniform1f(solid.at.uFlat, 0);
      gl.cullFace(gl.FRONT); each('solid', (b) => gl.uniform1f(solid.at.uLine, (b.air ? 0.8 : 1) * px));
      gl.cullFace(gl.BACK); gl.uniform1f(solid.at.uLine, 0); each('solid', () => {});
      gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.depthMask(false);
      if (dashes) { use(streaks, look, sun, h, clock); gl.uniformMatrix4fv(streaks.at.uVP, false, viewProj); gl.uniform2f(streaks.at.uView, canvas.width, canvas.height); gl.bindVertexArray(lineVao); gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, lines, 0, dashes * 8); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, dashes); }
      use(puff, look, sun, h, clock);
      gl.uniformMatrix4fv(puff.at.uVP, false, viewProj); gl.uniform3fv(puff.at.uRight, R); gl.uniform3fv(puff.at.uUp, U); gl.uniform2f(puff.at.uSide, side[0] / sl, side[1] / sl);
      gl.uniform3fv(puff.at.uFoam, look.foam); gl.uniform3fv(puff.at.uHor, look.hor); gl.uniform3fv(puff.at.uDeep, look.deep); gl.uniform1f(puff.at.uNight, night);
      gl.bindVertexArray(puffVao); gl.bindBuffer(gl.ARRAY_BUFFER, puffBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sorted, 0, count * 8); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      gl.depthMask(true); gl.bindVertexArray(null);
    },
  };
}
