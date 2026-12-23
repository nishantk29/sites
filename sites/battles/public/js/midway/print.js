// Midway's art: a colour woodblock print of the open sea, drawn live. The whole picture is one sheet in the manner of
// Japanese landscape prints of the 1920s to 1940s (shin-hanga): flat inks, wiped gradations, a dark key line, and the
// colour of the hour. The light follows the real clock of 4 June 1942, from before sunrise to night.
import { rng } from '../engine/timeline.js';
import { PLACES, TORPEDOES, hourAt } from './battle.js';
import { buildModels, FLOATS } from './models.js';
import { fleetOf } from './flight.js';
import { SKY_VS, SKY_FS, SOLID_VS, SOLID_FS, WAKE_VS, WAKE_FS, PUFF_VS, PUFF_FS } from './shaders.js';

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
  const sky = program(SKY_VS, SKY_FS), solid = program(SOLID_VS, SOLID_FS), wake = program(WAKE_VS, WAKE_FS), puff = program(PUFF_VS, PUFF_FS);
  const attrib = (i, n, stride, off, per = 0) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4); gl.vertexAttribDivisor(i, per); };
  const buffer = (data, usage) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage); return b; };

  const skyVao = gl.createVertexArray();
  gl.bindVertexArray(skyVao); buffer(new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  { const i = gl.getAttribLocation(sky.p, 'p'); attrib(i, 2, 2, 0); }

  const fleet = fleetOf(army);
  // One batch for each kind of ship and plane: its shape once, then 7 numbers for every one in the picture.
  const batches = Object.fromEntries(Object.entries(buildModels()).map(([name, mesh]) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    buffer(mesh, gl.STATIC_DRAW);
    for (let i = 0; i < 4; i++) attrib(i, 3, FLOATS, i * 3);
    const data = new Float32Array(260 * 7), buf = buffer(data, gl.DYNAMIC_DRAW);
    attrib(4, 3, 7, 0, 1); attrib(5, 3, 7, 3, 1); attrib(6, 1, 7, 6, 1);
    return [name, { vao, buf, data, n: 0, size: mesh.length / FLOATS, air: false }];
  }));
  const modelOf = (u) => (u.kind === 'air' ? u.type : u.hull === 'cruiser' || u.hull === 'destroyer' ? u.hull + (u.side === 'japan' ? 'J' : 'A') : u.hull);
  for (const u of fleet.planes) batches[u.type].air = true;

  const STEPS = 15, ribbon = new Float32Array((fleet.ships.length * STEPS + 60) * 6 * 5);
  const wakeVao = gl.createVertexArray();
  gl.bindVertexArray(wakeVao); const wakeBuf = buffer(ribbon, gl.DYNAMIC_DRAW); attrib(0, 4, 5, 0); attrib(1, 1, 5, 4);

  const MAX = 700, cards = new Float32Array(MAX * 8), sorted = new Float32Array(MAX * 8);
  const puffVao = gl.createVertexArray();
  gl.bindVertexArray(puffVao); buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); attrib(0, 2, 2, 0);
  const puffBuf = buffer(cards, gl.DYNAMIC_DRAW); attrib(1, 4, 8, 0, 1); attrib(2, 4, 8, 4, 1);
  gl.bindVertexArray(null);

  // Scattered cumulus, kept to the edges of the action.
  const rand = rng(642);
  const clouds = Array.from({ length: 46 }, () => ({ x: (rand() - 0.5) * 420, z: (rand() - 0.5) * 420, y: 9 + rand() * 9, s: 6 + rand() * 11, seed: rand() }))
    .filter((c) => Math.abs(c.x) > 78 || Math.abs(c.z) > 74 || (Math.hypot(c.x + 58, c.z - 50) < 20) || Math.hypot(c.x - 12, c.z + 66) < 9);

  let count = 0;
  const card = (x, y, z, size, kind, age, seed, heat) => {
    if (count >= MAX) return;
    const o = count++ * 8;
    cards[o] = x; cards[o + 1] = y; cards[o + 2] = z; cards[o + 3] = size; cards[o + 4] = kind; cards[o + 5] = age; cards[o + 6] = seed; cards[o + 7] = heat;
  };
  const frac = (v) => v - Math.floor(v);
  // Smoke leans to the north-west: the wind was light and from the south-east.
  function burn(x, y, z, level, since, clock, t, wide, seed) {
    const n = Math.round(12 + 16 * level);
    for (let i = 0; i < n; i++) {
      const life = 9, run = clock * 0.55 + t * 0.35, age = frac(i / n + run / life);
      if (age * life > since) continue;
      const lap = Math.floor(i / n + run / life), h = frac(Math.sin((i + 1) * 12.99 + lap * 78.2 + seed) * 43758.5), g = frac(h * 57.3);
      const up = age ** 0.8 * (9 + 7 * level), lean = age ** 1.35 * (11 + 6 * level);
      card(x - lean * 0.75 + (h - 0.5) * (wide + age * 3), y + 0.2 + up, z - lean * 0.6 + (g - 0.5) * (wide + age * 3), (0.75 + age * 3.6) * (0.6 + 0.5 * level) * (0.8 + h * 0.4), 0, age, h, Math.max(0, 1 - age * 7) * level);
    }
  }

  const pose = new Float32Array(7), fires = new Float32Array(20);
  // Where each ship is burning from, along its length.
  const cache = { t: -1, clock: -1 };

  function gather(t, clock) {
    for (const b of Object.values(batches)) b.n = 0;
    count = 0; fires.fill(0);
    let verts = 0, fire = 0;
    const put = (x, z, u, v, k) => { const o = verts++ * 5; ribbon[o] = x; ribbon[o + 1] = z; ribbon[o + 2] = u; ribbon[o + 3] = v; ribbon[o + 4] = k; };
    const strip = (pts, strength) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az, aw, av, anx, anz] = pts[i], [bx, bz, bw, bv, bnx, bnz] = pts[i + 1];
        put(ax - anx * aw, az - anz * aw, -1, av, strength); put(ax + anx * aw, az + anz * aw, 1, av, strength); put(bx + bnx * bw, bz + bnz * bw, 1, bv, strength);
        put(ax - anx * aw, az - anz * aw, -1, av, strength); put(bx + bnx * bw, bz + bnz * bw, 1, bv, strength); put(bx - bnx * bw, bz - bnz * bw, -1, bv, strength);
      }
    };
    for (const s of fleet.ships) {
      const p = fleet.shipPose(s, t);
      if (p.sink >= 1) continue;
      const b = batches[modelOf(s)];
      b.data.set([p.x, p.y + Math.sin(clock * 0.9 + s.phase) * 0.03, p.z, p.yaw, p.sink * 0.5, p.list + Math.sin(clock * 0.6 + s.phase) * 0.012, 1], b.n++ * 7);
      const big = s.hull === 'destroyer' ? 0.45 : s.hull === 'cruiser' ? 0.65 : 1;
      // The wake follows the ship's own track back through the last few seconds.
      const pts = [], bow = 4.6 * big;
      let px = p.x + Math.sin(p.yaw) * bow, pz = p.z + Math.cos(p.yaw) * bow;
      let nx = Math.cos(p.yaw), nz = -Math.sin(p.yaw), run = 0;
      pts.push([px, pz, 0.15, 0, nx, nz]);
      for (let i = 1; i < STEPS && p.speed > 0.02; i++) {
        const back = Math.max(0.55, Math.min(1.2, p.speed)) * 1.05, q = i * back * 1.1 * big;
        // Near the ship the wake runs straight along the hull; further aft it bends with the track.
        const [tx, tz] = fleet.shipAt(s, t - Math.max(0, (q - bow) / Math.max(0.25, p.speed)));
        const aft = Math.min(q, bow), x = tx + Math.sin(p.yaw) * (bow - aft), z = tz + Math.cos(p.yaw) * (bow - aft);
        const dx = px - x, dz = pz - z, l = Math.hypot(dx, dz);
        if (l > 0.02) { nx = dz / l; nz = -dx / l; }
        run += l; px = x; pz = z;
        pts.push([x, z, (0.3 + run * 0.13) * (0.5 + big * 0.5), i / (STEPS - 1), nx, nz]);
      }
      if (pts.length > 2) strip(pts, Math.min(1, p.speed * 2.2) * (s.phase % 3 + 1));
      if (p.fire > 0.01) {
        const lit = s.fire.find(([, v], i) => v === 0 && s.fire[i + 1] && s.fire[i + 1][1] > 0)[0], relit = s.id === 'yorktown' && t > 126 ? 126 : lit;
        for (const o of p.fire > 0.5 ? [-0.6, 2.4] : [0]) burn(p.x + Math.sin(p.yaw) * o, 1.1 + p.y, p.z + Math.cos(p.yaw) * o, p.fire * (o > 1 ? 0.6 : 1), t - relit, clock, t, 1.2, s.phase + o);
        if (fire < 5) fires.set([p.x, p.z, p.fire * (0.85 + 0.15 * Math.sin(clock * 5 + s.phase)), 0], fire++ * 4);
      }
    }
    // The raid's fires on Midway.
    const raid = Math.min(1, Math.max(0, (t - 21) / 3)) * Math.max(0, 1 - Math.max(0, t - 34) / 60) * 0.42;
    if (raid > 0.02) for (const [dx, dz] of [[-2.8, 3.6], [2.6, 4.3]]) burn(PLACES.midway.x + dx, 0.2, PLACES.midway.z + dz, raid, t - 21, clock, t, 1, dx);

    for (const u of fleet.planes) {
      const b = batches[u.type];
      for (const f of u.figures) {
        const doing = fleet.planeAt(u, f, t, clock, pose);
        if (!doing) continue;
        if (b.n < 260) b.data.set(pose, b.n++ * 7);
        if (doing === 'falling') {
          for (let i = 1; i < 6; i++) { const back = i * 0.45; card(pose[0] - Math.sin(pose[3]) * back * 1.5, pose[1] + back * 0.75, pose[2] - Math.cos(pose[3]) * back * 1.5, 0.22 + i * 0.1, 0, 0.1 + i * 0.12, frac(f.phase + i * 0.37), i < 3 ? 0.9 : 0); }
        }
      }
    }
    for (const { u, f, end } of fleet.deaths) if (t > end && t < end + 1.6) {
      fleet.planeAt(u, f, end - 0.001, clock, pose);
      card(pose[0], 0.9, pose[2], 1.1, 2, (t - end) / 1.6, frac(f.phase), 0);
    }
    for (const b of fleet.bursts) if (t > b.t && t < b.t + 2) {
      const a = (t - b.t) / 2;
      card(b.x, b.hit ? 1.4 + a : b.size * 1.2, b.z, b.size * (0.6 + a * 0.9), b.hit ? 3 : 2, a, frac(b.seed), 1);
    }
    // Torpedoes run out ahead of the planes that dropped them.
    for (const [by, at, t0, t1, hits, n] of TORPEDOES) if (t > t0 && t < t1 + 3) {
      const from = army.find((x) => x.id === by), target = fleet.byId.get(at), [sx, sz] = fleet.shipAt(target, t1);
      for (let i = 0; i < n; i++) {
        const f = from.figures[Math.floor(((i + 0.5) / n) * from.figures.length)];
        fleet.planeAt({ ...from, to: undefined }, { ...f, falls: Infinity }, t0, 0, pose);
        const hit = i < hits, miss = (i - (n - 1) / 2) * 4.2, dx = sx - pose[0], dz = sz - pose[2], l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
        const ex = hit ? sx + (i ? 1.4 : -1.4) * uz : sx + uz * (miss || 3) + ux * 5, ez = hit ? sz - (i ? 1.4 : -1.4) * ux : sz - ux * (miss || 3) + uz * 5;
        const q = Math.min(1, (t - t0) / (t1 - t0)), pts = [];
        for (let k = 0; k <= 5; k++) { const w = q * (1 - k * 0.14); pts.push([pose[0] + (ex - pose[0]) * w, pose[2] + (ez - pose[2]) * w, 0.16 + k * 0.03, k / 6 + Math.max(0, (t - t1) / 4), uz, -ux]); }
        strip(pts, 1 + i);
        if (hit && t > t1) card(ex, 1.6, ez, 1.7 + (t - t1) * 0.4, 2, (t - t1) / 3, 0.3 + i * 0.3, 1);
      }
    }
    // Anti-aircraft shells over a ship under attack.
    for (const [id, t0, t1] of [['hiryu', 34, 38], ['akagi', 34, 38], ['hiryu', 44, 49], ['soryu', 66, 71], ['kaga', 72, 78], ['kaga', 83.5, 88], ['soryu', 87, 91], ['yorktown', 107, 112], ['yorktown', 124, 128], ['hiryu', 141, 146]]) {
      if (t < t0 || t > t1 + 1) continue;
      const [x, z] = fleet.shipAt(fleet.byId.get(id), t);
      for (let i = 0; i < 16; i++) {
        const s = t0 + (i / 16) * (t1 - t0), a = (t - s) / 1.3, h = frac(Math.sin(i * 91.7 + t0) * 4375.5), g = frac(h * 37.1);
        if (a > 0 && a < 1) card(x + (h - 0.5) * 15, 4 + frac(g * 19) * 5, z + (g - 0.5) * 15, 0.35 + a * 0.35, 4, a, h, 0);
      }
    }
    return verts;
  }

  // Name tags follow their squadron, and wait out of sight until it is in the air.
  const tagged = fleet.planes.filter((u) => u.label).map((u) => ({ u, home: [...u.tag] }));
  function tags(t) {
    for (const { u, home } of tagged) {
      const away = t < u.from[1] + 1.5 || (u.to && t > u.to[1]) || (u.dive && t > u.dive[1] + 0.6) || (u.id === 'best' && t < 87);
      u.tag[0] = away ? 1e5 : home[0]; u.tag[1] = home[1];
    }
  }

  const use = ({ p, at }, look, sun, h, clock) => {
    gl.useProgram(p);
    gl.uniform3fv(at.uShade, look.shade); gl.uniform3fv(at.uLight, look.light); gl.uniform3f(at.uInk, 0.09, 0.1, 0.17); gl.uniform3fv(at.uSun, sun);
    gl.uniform1f(at.uPx, Math.max(1, canvas.width / (canvas.clientWidth || canvas.width))); gl.uniform1f(at.uClock, clock);
  };

  return {
    fleet,
    draw({ t, clock, viewProj, eye }) {
      const h = hourAt(t), look = inksAt(h), sun = sunAt(h), night = Math.min(1, Math.max(0, (h - 18.9) / 1.4)), glow = Math.min(1, Math.max(0, 1 - Math.abs(sun[1] - 0.02) * 2.2)) * (1 - night);
      const verts = gather(t, clock);
      tags(t);
      for (const c of clouds) {
        const x = ((c.x - clock * 0.12 + 630) % 420) - 210, far = Math.hypot(x - eye[0], c.y - eye[1], c.z - eye[2]);
        card(x, c.y, c.z, c.s, 1, 0, c.seed, Math.min(1, Math.max(0, (far - 45) / 40)));
      }
      // Cards are painted from the back forwards.
      const m = viewProj, order = Array.from({ length: count }, (_, i) => i), depth = order.map((i) => m[3] * cards[i * 8] + m[7] * cards[i * 8 + 1] + m[11] * cards[i * 8 + 2]);
      order.sort((a, b) => depth[b] - depth[a]);
      order.forEach((i, k) => sorted.set(cards.subarray(i * 8, i * 8 + 8), k * 8));

      const right = [m[0], m[4], m[8]], up = [m[1], m[5], m[9]], norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
      const R = norm(right), U = norm(up), side = [sun[0] * R[0] + sun[1] * R[1] + sun[2] * R[2], sun[0] * U[0] + sun[1] * U[1] + sun[2] * U[2] + 0.25], sl = Math.hypot(...side) || 1;
      const px = Math.max(1, canvas.width / (canvas.clientWidth || canvas.width));

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      use(sky, look, sun, h, clock);
      gl.uniformMatrix4fv(sky.at.uInv, false, invert(viewProj)); gl.uniform3fv(sky.at.uEye, eye);
      for (const [n, k] of [['uZen', 'zen'], ['uMid', 'mid'], ['uHor', 'hor'], ['uDeep', 'deep'], ['uSea', 'sea'], ['uFar', 'far'], ['uFoam', 'foam'], ['uSunCol', 'sunCol']]) gl.uniform3fv(sky.at[n], look[k]);
      gl.uniform1f(sky.at.uNight, night); gl.uniform1f(sky.at.uGlow, glow); gl.uniform3f(sky.at.uAtoll, PLACES.midway.x, PLACES.midway.z, 0); gl.uniform4fv(sky.at.uFires, fires);
      gl.bindVertexArray(skyVao); gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      use(wake, look, sun, h, clock);
      gl.uniformMatrix4fv(wake.at.uVP, false, viewProj); gl.uniform3fv(wake.at.uFoam, look.foam);
      gl.bindVertexArray(wakeVao); gl.bindBuffer(gl.ARRAY_BUFFER, wakeBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, ribbon, 0, verts * 5); gl.drawArrays(gl.TRIANGLES, 0, verts);

      use(solid, look, sun, h, clock);
      gl.uniformMatrix4fv(solid.at.uVP, false, viewProj); gl.uniform2f(solid.at.uView, canvas.width, canvas.height); gl.uniform4fv(solid.at.uFires, fires); gl.uniform1f(solid.at.uWarm, 0.25 + night * 0.75);
      const each = (run) => { for (const b of Object.values(batches)) if (b.n) { gl.bindVertexArray(b.vao); run(b); gl.drawArraysInstanced(gl.TRIANGLES, 0, b.size, b.n); } };
      gl.uniform1f(solid.at.uLine, 0); gl.uniform1f(solid.at.uFlat, 1);
      each((b) => { gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.data, 0, b.n * 7); });
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.uniform1f(solid.at.uFlat, 0);
      gl.cullFace(gl.FRONT); each((b) => gl.uniform1f(solid.at.uLine, (b.air ? 1 : 1.25) * px));
      gl.cullFace(gl.BACK); gl.uniform1f(solid.at.uLine, 0); each(() => {});
      gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.depthMask(false);
      use(puff, look, sun, h, clock);
      gl.uniformMatrix4fv(puff.at.uVP, false, viewProj); gl.uniform3fv(puff.at.uRight, R); gl.uniform3fv(puff.at.uUp, U); gl.uniform2f(puff.at.uSide, side[0] / sl, side[1] / sl);
      gl.uniform3fv(puff.at.uFoam, look.foam); gl.uniform3fv(puff.at.uHor, look.hor); gl.uniform1f(puff.at.uNight, night);
      gl.bindVertexArray(puffVao); gl.bindBuffer(gl.ARRAY_BUFFER, puffBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sorted, 0, count * 8); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      gl.depthMask(true); gl.bindVertexArray(null);
    },
  };
}
