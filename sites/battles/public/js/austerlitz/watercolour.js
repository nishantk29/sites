// Austerlitz as a French army surveyor's watercolour, brought to life: real ground under a painted surface, low winter sun,
// mist in the valleys. This file sets the scene each frame; shaders.js holds the paint and figures.js the soldiers.
import { poseAt, place, rng } from '../engine/timeline.js';
import { project } from '../engine/camera.js';
import { hourAt, at, FIRE, HOLES, PLACES, DURATION } from './battle.js';
import { STREAMS, DYKE } from './land.js';
import { paintSheet, cellOf, POSES, COLS, ROWS, TREES } from './figures.js';
import * as S from './shaders.js';

const HALF = 100, GRID = 401;
const PAPER = [0.945, 0.910, 0.830];
// Metres above the sea to units of height. Hills are drawn five times taller than they are, and the far ones held down.
export const lift = (m) => ((m < 330 ? m : 330 + (m - 330) * 0.4) - 225) * 0.05;

// The light through the day: hour, sunlit tint, shade tint, haze, upper sky, how much direct sun, and how brightly the air glows towards it.
const LIGHT = [
  [7, [0.98, 0.90, 0.88], [0.66, 0.67, 0.80], [0.93, 0.87, 0.85], [0.70, 0.76, 0.86], 0.45, 0.1],
  [7.7, [1.10, 0.96, 0.85], [0.61, 0.61, 0.76], [0.95, 0.85, 0.77], [0.66, 0.74, 0.84], 0.75, 0.9],
  [8.8, [1.13, 1.04, 0.96], [0.60, 0.61, 0.76], [0.95, 0.89, 0.80], [0.64, 0.75, 0.86], 1, 1.1],
  [11, [1.11, 1.07, 1.02], [0.64, 0.66, 0.78], [0.90, 0.90, 0.88], [0.60, 0.74, 0.86], 1, 0.5],
  [14, [1.12, 1.04, 0.95], [0.62, 0.63, 0.75], [0.91, 0.88, 0.83], [0.62, 0.73, 0.83], 1, 0.55],
  [15.2, [1.10, 0.92, 0.74], [0.56, 0.55, 0.69], [0.93, 0.80, 0.70], [0.62, 0.66, 0.76], 0.9, 0.95],
  [16, [1.02, 0.80, 0.68], [0.55, 0.54, 0.69], [0.88, 0.72, 0.68], [0.50, 0.53, 0.66], 0.6, 0.9],
  [16.6, [0.84, 0.76, 0.82], [0.60, 0.61, 0.76], [0.90, 0.72, 0.68], [0.50, 0.55, 0.70], 0.15, 0.35],
];
// The top of the mist in metres, and its thickness. It fills the valleys at dawn and is gone by eleven.
const MIST = [[7, 246, 0.8], [8.6, 244, 0.5], [9.05, 238, 0.8], [9.5, 226, 0.6], [10.2, 212, 0.4], [11, 198, 0], [15.6, 192, 0], [16.6, 200, 0.4]];
const mixAt = (table, h) => {
  let i = 0;
  while (i < table.length - 2 && table[i + 1][0] <= h) i++;
  const a = table[i], b = table[i + 1], k = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0])));
  const m = (x, y) => (Array.isArray(x) ? x.map((v, j) => v + (y[j] - v) * k) : x + (y - x) * k);
  return a.slice(1).map((v, j) => m(v, b[j + 1]));
};
// Towards the sun. It rose about 7:30 in the south-east and set soon after four in the south-west. It is held a little
// higher than it stood, because the hills are drawn taller.
function sunAt(h) {
  const k = Math.min(1, Math.max(0, (h - 7.5) / 8.6)), az = ((127 + 106 * k) * Math.PI) / 180;
  const y = 0.17 + 0.42 * Math.sin(Math.PI * k), r = Math.hypot(1, y);
  return [Math.sin(az) / r, y / r, -Math.cos(az) / r];
}

const lowSun = ([x, y, z]) => { const h = Math.max(0.03, y * 0.165), k = Math.sqrt(1 - h * h) / Math.hypot(x, z); return [x * k, h, z * k]; };
const GLOW = [1, 0.78, 0.46];

export function create(canvas, army) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return null;
  let stage = null;
  const scene = { draw: (frame) => stage && stage(frame), onchange: null, ready: false };
  const img = new Image();
  img.onload = () => {
    try { stage = build(gl, canvas, army, img, () => scene.onchange && scene.onchange()); scene.ready = true; } catch (e) { console.error(e); canvas.parentNode.classList.add('is-flat'); }
    if (scene.onchange) scene.onchange();
  };
  img.onerror = () => canvas.parentNode.classList.add('is-flat');
  img.src = '/austerlitz/ground.webp';
  return scene;
}

function build(gl, canvas, army, img, redraw) {
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, type === gl.VERTEX_SHADER ? src.replace('#version 300 es', '#version 300 es\nprecision highp float;') : src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const at = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(p, i); at[u.name.replace('[0]', '')] = [gl.getUniformLocation(p, u.name), u.type, u.size]; }
    // Set uniforms by name; ones a program does not use are skipped.
    const set = (values) => {
      gl.useProgram(p);
      let unit = 0;
      for (const k in at) {
        const [loc, type] = at[k], v = values[k];
        if (v === undefined) { if (type === gl.SAMPLER_2D) unit++; continue; }
        if (type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(loc, unit++); }
        else if (type === gl.FLOAT) gl.uniform1f(loc, v);
        else if (type === gl.FLOAT_VEC2) gl.uniform2fv(loc, v);
        else if (type === gl.FLOAT_VEC3) gl.uniform3fv(loc, v);
        else if (type === gl.FLOAT_VEC4) gl.uniform4fv(loc, v);
        else gl.uniformMatrix4fv(loc, false, v);
      }
    };
    return { set };
  };
  const texture = (w, h, data, { mip = false, wrap = gl.CLAMP_TO_EDGE } = {}) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (data && data.getContext) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    if (mip && data) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  };
  const target = (tex) => {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return f;
  };
  const noArrays = gl.createVertexArray();
  const cover = () => { gl.bindVertexArray(noArrays); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  // The ground: heights, slopes and ponds from the image made by tools/austerlitz-ground.py.
  const cv = document.createElement('canvas');
  cv.width = cv.height = GRID;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(img, 0, 0);
  const raw = cx.getImageData(0, 0, GRID, GRID).data;
  const heights = new Float32Array(GRID * GRID), wet = new Float32Array(GRID * GRID);
  for (let i = 0; i < heights.length; i++) { heights[i] = lift((raw[i * 4] * 256 + raw[i * 4 + 1]) / 8 + 170); wet[i] = raw[i * 4 + 2] > 40 ? 1 : 0; }
  const cell = (x, z) => Math.min(GRID - 1, Math.max(0, Math.round((z + HALF) * 2))) * GRID + Math.min(GRID - 1, Math.max(0, Math.round((x + HALF) * 2)));
  const heightAt = (x, z) => {
    const u = Math.min(GRID - 1.001, Math.max(0, (x + HALF) * 2)), v = Math.min(GRID - 1.001, Math.max(0, (z + HALF) * 2));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * GRID + i;
    return (heights[k] * (1 - a) + heights[k + 1] * a) * (1 - b) + (heights[k + GRID] * (1 - a) + heights[k + GRID + 1] * a) * b;
  };
  const isWet = (x, z) => wet[cell(x, z)] > 0;

  const landPx = new Uint8Array(GRID * GRID * 4), highPx = new Uint8Array(GRID * GRID * 4);
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    const k = j * GRID + i, e = Math.min(GRID - 1, i + 1) + j * GRID, w = Math.max(0, i - 1) + j * GRID, n = Math.max(0, j - 1) * GRID + i, s = Math.min(GRID - 1, j + 1) * GRID + i;
    landPx[k * 4] = Math.max(0, Math.min(255, (heights[e] - heights[w]) * 127.5 + 127.5));
    landPx[k * 4 + 1] = Math.max(0, Math.min(255, (heights[s] - heights[n]) * 127.5 + 127.5));
    landPx[k * 4 + 2] = Math.max(0, Math.min(255, ((heights[k] + 3) / 16) * 255));
    landPx[k * 4 + 3] = (wet[k] * 2 + wet[e] + wet[w] + wet[n] + wet[s]) * 42.5;
    const h = Math.round(((heights[k] + 3) / 22) * 65535); highPx[k * 4] = h >> 8; highPx[k * 4 + 1] = h & 255;
  }
  const land = texture(GRID, GRID, landPx), high = texture(GRID, GRID, highPx);

  const MESH = 250, verts = new Float32Array((MESH + 1) ** 2 * 3), tris = new Uint16Array(MESH * MESH * 6);
  for (let j = 0, k = 0; j <= MESH; j++) for (let i = 0; i <= MESH; i++) { const x = (i / MESH) * 200 - 100, z = (j / MESH) * 200 - 100; verts[k++] = x; verts[k++] = heightAt(x, z); verts[k++] = z; }
  for (let j = 0, k = 0; j < MESH; j++) for (let i = 0; i < MESH; i++) { const a = j * (MESH + 1) + i, b = a + MESH + 1; tris.set([a, b, a + 1, a + 1, b, b + 1], k); k += 6; }
  const buffer = (data, kind = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, use); return b; };
  const landArrays = gl.createVertexArray();
  gl.bindVertexArray(landArrays);
  buffer(verts); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  buffer(tris, gl.ELEMENT_ARRAY_BUFFER);
  gl.bindVertexArray(null);

  const dots = new Uint8Array(256 * 256 * 4), toss = rng(212);
  for (let i = 0; i < dots.length; i += 4) dots[i] = toss() * 256;
  const chance = texture(256, 256, dots, { wrap: gl.REPEAT });

  // Pen and brush work: roads, streams, woods and the trodden ground of villages. Then the washes go over it, once.
  const small = Math.min(screen.width || 1200, screen.height || 900) < 600;
  const SIZE = Math.min(small ? 2048 : 3072, gl.getParameter(gl.MAX_TEXTURE_SIZE));
  const rand = rng(1805);
  const trees = [], houses = [];
  const ground = texture(SIZE, SIZE, null, { mip: true });
  {
    const pen = document.createElement('canvas'); pen.width = pen.height = 2048;
    const c = pen.getContext('2d'); c.scale(2048 / 200, 2048 / 200); c.translate(100, 100); c.lineCap = c.lineJoin = 'round';
    const line = (pts, colour, w) => { c.beginPath(); pts.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z))); c.strokeStyle = colour; c.lineWidth = w; c.stroke(); };
    const curve = (pts) => { let p = pts; for (let n = 0; n < 3; n++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]]; q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } q.push(p[p.length - 1]); p = q; } return p; };
    // The Olmütz road (straight, tree-lined) and village roads. Lines between villages are guesses.
    const highRoad = curve([[-98, -36], [-62, -44], [-27, -46.5], [-7, -46.5], [16, -46], [30, -50], [43, -60], [60, -80], [70, -97]]);
    const roads = [[[-36, -31], [-26, -22], [-24, -14], [-31, -2], [-33, 10], [-38, 22], [-39, 29], [-42, 42], [-44.5, 50], [-44.5, 57]], [[-33.6, 58.6], [-30, 59], [-20, 68], [-14, 86]], [[-42, 42], [-28, 40], [-13, 39], [4, 36], [22, 24], [38, 4]],
      [[-24, -14], [-14, -6], [-7, 0], [6, 4], [22, 2], [38, 1], [56, -5], [73, -14]], [[-13, -32], [-2, -31], [8, -29], [18, -35], [28, -41], [30, -50]], [[-7, 0], [-9, 13], [-12, 28], [-13, 39]], [[8, -29], [6, -11], [-7, 0]], [[-14, -46], [-13, -32], [-24, -14]], [[-39, 29], [-56, 26], [-74, 24], [-97, 28]], [[-42, 42], [-58, 41], [-76, 40], [-97, 46]], [[73, -14], [58, -30], [44, -48], [40, -58]]].map(curve);
    for (const r of roads) { line(r, 'rgba(96,74,54,.5)', 0.42); line(r, 'rgba(226,206,164,.95)', 0.26); }
    line(highRoad, 'rgba(90,70,52,.65)', 0.75); line(highRoad, 'rgba(234,216,176,1)', 0.5);
    line([[DYKE[0], DYKE[1]], [DYKE[2], DYKE[3]]], 'rgba(80,66,48,.9)', 0.95); line([[DYKE[0], DYKE[1]], [DYKE[2], DYKE[3]]], 'rgba(196,172,126,1)', 0.45);
    for (const k in STREAMS) { const s = curve(STREAMS[k]); line(s, 'rgba(110,118,92,.35)', 1.5); line(s, 'rgba(74,92,100,.85)', 0.46); line(s, 'rgba(150,176,186,.95)', 0.24);
      for (let i = 0; i < s.length; i += 5) if (rand() < 0.55) trees.push([s[i][0] + (rand() - 0.5) * 2.4, s[i][1] + (rand() - 0.5) * 2.4, 1.5 + rand() * 1.1, rand() * 4 | 0]); }
    for (let i = 0; i < highRoad.length; i++) for (const side of [-0.9, 0.9]) if (rand() < 0.9) trees.push([highRoad[i][0], highRoad[i][1] + side, 1.7 + rand() * 0.6, (rand() * 2 | 0) * 2]);
    const blot = (x, z, r, colour) => { c.beginPath(); for (let a = 0; a < 6.28; a += 0.4) c.lineTo(x + Math.cos(a) * r * (0.8 + rand() * 0.4), z + Math.sin(a) * r * (0.8 + rand() * 0.4)); c.closePath(); c.fillStyle = colour; c.fill(); };

    // Villages: houses along a street, a church in the bigger ones, gardens and fruit trees behind.
    for (const [name, x, z, n, kind] of PLACES) {
      if (kind === 'hill') continue;
      const turn = name === 'Austerlitz' ? 0.3 : /nitz/.test(name) && x < -20 ? 1.45 : rand() * 3;
      const dx = Math.cos(turn), dz = Math.sin(turn);
      for (let k = -1; k < 2; k++) blot(x + dx * k * n * 0.09, z + dz * k * n * 0.09, 1.6 + n * 0.045, 'rgba(176,152,112,.38)');
      for (let i = 0; i < n; i++) {
        const along = (Math.floor(i / 2) - n / 4) * 0.72 + (rand() - 0.5) * 0.3, off = (i % 2 ? 1 : -1) * (0.62 + rand() * 0.25 + (rand() < 0.22 ? 0.9 : 0));
        const hx = x + dx * along - dz * off, hz = z + dz * along + dx * off;
        if (isWet(hx, hz)) continue;
        const long = 0.55 + rand() * 0.45, tile = rand();
        houses.push([hx, heightAt(hx, hz) - 0.05, hz, -turn + (rand() < 0.3 ? 1.57 : 0) + (rand() - 0.5) * 0.2, 0.36 + rand() * 0.1, 0.3 + rand() * 0.1, long, 1, ...(tile < 0.45 ? [0.62, 0.36, 0.26] : tile < 0.75 ? [0.50, 0.42, 0.33] : [0.66, 0.58, 0.44])]);
        if (rand() < 0.8) trees.push([hx - dz * off * 1.1 + rand() - 0.5, hz + dx * off * 1.1 + rand() - 0.5, 0.9 + rand() * 0.7, rand() * 4 | 0]);
      }
      if (name && n > 15) { const hx = x + dz * 0.3, hz = z - dx * 0.3, y = heightAt(hx, hz); houses.push([hx, y, hz, -turn, 0.55, 0.62, 1.1, 1, 0.58, 0.34, 0.26], [hx - dx * 0.7, y, hz - dz * 0.7, -turn, 0.36, 1.25, 0.36, 0.02, 0.36, 0.38, 0.40]); }
      if (name === 'Austerlitz') houses.push([x + 2, heightAt(x, z), z - 3.4, 0.3, 1.2, 1.1, 4.2, 1, 0.55, 0.36, 0.28], [x - 0.4, heightAt(x, z), z - 5, 0.3 + 1.57, 1.1, 1, 2.6, 1, 0.55, 0.36, 0.28]);
      if (name === 'Sokolnitz') houses.push([-36.6, heightAt(-36.6, 24.4), 24.4, 0.1, 0.8, 0.8, 2.2, 1, 0.58, 0.34, 0.26], [-38.2, heightAt(-38.2, 23), 23, 1.6, 0.7, 0.85, 2.4, 1, 0.46, 0.36, 0.30]);
    }
    // Chapels on the Santon and above Augezd, the woods the accounts name, and scattered trees.
    for (const [x, z] of [[-9, -54.2], [-9.5, 34.6]]) houses.push([x, heightAt(x, z) - 0.05, z, 0.4, 0.4, 0.42, 0.6, 1, 0.58, 0.34, 0.26], [x + 0.35, heightAt(x, z), z - 0.2, 0.4, 0.22, 0.8, 0.22, 0.02, 0.38, 0.38, 0.4]);
    for (const [x, z, r, n] of [[-36.5, 17.5, 3.4, 70], [-55, -4, 6, 110], [58, -48, 5, 60], [38, 40, 6, 60], [66, 48, 7, 60]]) { for (let i = 0; i < 4; i++) blot(x + (rand() - 0.5) * r, z + (rand() - 0.5) * r, r * 0.8, 'rgba(104,98,74,.34)'); for (let i = 0; i < n; i++) { const a = rand() * 6.3, d = Math.sqrt(rand()) * r; trees.push([x + Math.cos(a) * d, z + Math.sin(a) * d, 1.5 + rand() * 1.1, rand() * 4 | 0]); } }
    for (let i = 0; i < 1500; i++) { const x = rand() * 176 - 88, z = -88 + rand() * 42, h = heightAt(x, z); if (h > 5.1 + rand() * 2) trees.push([x, z, 1.6 + rand() * 1.2, rand() < 0.45 ? 4 + (rand() * 2 | 0) : rand() * 4 | 0]); }
    for (let i = 0; i < 260; i++) trees.push([rand() * 160 - 80, rand() * 150 - 72, 0.9 + rand() * 0.8, rand() * 4 | 0]);

    const drawn = texture(0, 0, pen, { mip: true });
    const paint = program(S.QUAD_VS, S.GROUND_FS), f = target(ground);
    gl.viewport(0, 0, SIZE, SIZE); gl.disable(gl.DEPTH_TEST); paint.set({ land, drawn, chance }); cover();
    gl.bindTexture(gl.TEXTURE_2D, ground); gl.generateMipmap(gl.TEXTURE_2D);
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.deleteFramebuffer(f); gl.deleteTexture(drawn);
  }

  // Instanced cut-outs: one square, many places. Eight numbers each.
  const square = buffer(new Float32Array([-0.5, 0, 0.5, 0, -0.5, 1, 0.5, 1]));
  const many = (capacity, fill) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, square); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const data = new Float32Array(capacity * 8), buf = buffer(data, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    for (const i of [1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null);
    const it = { data, n: 0, add(...v) { if (it.n < capacity) data.set(v, it.n++ * 8); }, send() { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, it.n * 8); }, draw() { gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, it.n); } };
    if (fill) { fill(it); it.send(); }
    return it;
  };
  const wood = many(trees.length, (it) => { for (const [x, z, s, k] of trees) if (!isWet(x, z) && Math.abs(x) < 88 && Math.abs(z) < 88) it.add(x, heightAt(x, z), z, s * 1.15, TREES + k, k % 2 ? 1 : -1, 1, 1); });
  const people = many(army.reduce((n, u) => n + u.figures.length, 0) + 10);
  const SMOKE_MAX = 420, smoke = many(SMOKE_MAX), words = many(PLACES.length);

  // Houses: a box and a ridge. The third set of numbers marks each triangle's inked edges.
  const homes = (() => {
    const v = [], h = 0.5, quad = (a, b, c, d) => { const u = b.map((x, i) => x - a[i]), w = c.map((x, i) => x - a[i]); const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; v.push(...a, ...n, 1, 1, 0, ...b, ...n, 0, 1, 1, ...c, ...n, 1, 0, 1, ...a, ...n, 1, 1, 0, ...c, ...n, 0, 1, 1, ...d, ...n, 1, 0, 1); };
    // The diagonal of each wall is not an edge, so its number never reaches zero there.
    const A = [-h, 0, -h], B = [h, 0, -h], C = [h, 0, h], D = [-h, 0, h], a = [-h, 1, -h], b = [h, 1, -h], c = [h, 1, h], d = [-h, 1, h], R = [0, 1.7, -h], Q = [0, 1.7, h];
    quad(D, C, c, d); quad(B, A, a, b); quad(A, D, d, a); quad(C, B, b, c); quad(d, Q, R, a); quad(Q, c, b, R);
    for (const [x, y, z, n] of [[d, c, Q, 1], [b, a, R, -1]]) v.push(...x, 0, 0, n, 1, 0, 0, ...y, 0, 0, n, 0, 1, 0, ...z, 0, 0, n, 0, 0, 1);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buffer(new Float32Array(v));
    for (const i of [0, 1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); }
    buffer(new Float32Array(houses.flat()));
    for (const [i, n, off] of [[3, 4, 0], [4, 4, 16], [5, 3, 32]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, off); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null);
    return { draw() { gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, v.length / 9, houses.length); } };
  })();

  // Place names in the page's headline face, written on one small sheet.
  const labels = PLACES.filter(([name]) => name).map(([name, x, z, , kind]) => ({ name, x, z, kind, y: heightAt(x, z) + (kind === 'hill' ? 0.6 : 1.6) }));
  let nameSheet = null, nameRatio = 1;
  function writeNames() {
    const c0 = document.createElement('canvas'); c0.width = 1024; c0.height = 1024; const c = c0.getContext('2d');
    c.textBaseline = 'middle'; c.lineJoin = 'round';
    labels.forEach((l, i) => {
      c.font = `${l.kind === 'hill' ? 'italic ' : ''}400 ${l.kind === 'town' ? 36 : 32}px ${l.kind === 'hill' ? 'Literata' : 'Prata'}, serif`;
      const x = (i % 3) * 340 + 8, y = Math.floor(i / 3) * 56 + 28; l.w = c.measureText(l.name).width + 16;
      c.strokeStyle = 'rgba(243,235,214,.92)'; c.lineWidth = 8; c.strokeText(l.name, x, y); c.fillStyle = '#33271f'; c.fillText(l.name, x, y);
      l.part = [(x - 8) / 1024, (y - 28) / 1024, l.w / 1024, 56 / 1024];
    });
    if (nameSheet) gl.deleteTexture(nameSheet);
    nameSheet = texture(0, 0, c0, { mip: true });
  }
  writeNames();

  const art = texture(0, 0, paintSheet(), { mip: true });
  const shadeTex = texture(256, 256, null), shadeTo = target(shadeTex);
  const P = { sky: program(S.QUAD_VS, S.SKY_FS), land: program(S.LAND_VS, S.LAND_FS), shade: program(S.QUAD_VS, S.SHADE_FS), figure: program(S.FIGURE_VS, S.FIGURE_FS), house: program(S.HOUSE_VS, S.HOUSE_FS), smoke: program(S.SMOKE_VS, S.SMOKE_FS), paper: program(S.QUAD_VS, S.PAPER_FS), name: program(S.NAME_VS, S.NAME_FS) };

  // The picture is drawn on a hidden sheet with smoothed edges, then washed onto the paper.
  // Where frames come slowly the hidden sheet is made smaller; the paper itself always stays sharp.
  let W = 0, H = 0, FW = 0, FH = 0, scale = 1, sheet = null, sheetTo = null, rough = null, colourBuf = null, depthBuf = null;
  function resize() {
    const w = Math.round(canvas.width * scale), h = Math.round(canvas.height * scale);
    if (W === w && H === h && FW === canvas.width) return;
    W = w; H = h; FW = canvas.width; FH = canvas.height; nameRatio = Math.max(1, FW / canvas.clientWidth || 1);
    for (const t of [sheet]) if (t) gl.deleteTexture(t);
    for (const f of [sheetTo, rough]) if (f) gl.deleteFramebuffer(f);
    for (const r of [colourBuf, depthBuf]) if (r) gl.deleteRenderbuffer(r);
    sheet = texture(W, H, null); sheetTo = target(sheet);
    const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    rough = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, rough);
    colourBuf = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, colourBuf); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, colourBuf);
    depthBuf = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, depthBuf); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthBuf);
  }

  // Where each man fell or was taken, worked out once. `out` is what became of him.
  const TALL = { foot: 1.75, light: 1.75, guardFoot: 1.85, horse: 2.25, heavy: 2.3, guardHorse: 2.3, gun: 1.95, staff: 2.7 };
  const spot = (u, f, pose, out) => {
    const loose = 0.4 + pose.wild * 2.1;
    place(pose, f.u, f.v, out); out[0] += f.jx * loose; out[1] += f.jz * loose;
    return out;
  };
  for (const u of army) {
    const takenAt = u.taken ? at(u.taken) : Infinity;
    for (const f of u.figures) {
      if (f.falls === Infinity) continue;
      const [x, z] = spot(u, f, poseAt(u.keys, f.falls), [0, 0]);
      f.end = { x, z, y: heightAt(x, z), out: isWet(x, z) ? 'gone' : f.falls >= takenAt && f.luck > 0.2 ? 'taken' : 'fallen' };
    }
  }
  const FIRES = FIRE.map((f) => ({ ...f, t0: at(f.from), t1: at(f.to) }));
  const puffs = [];
  FIRES.forEach((f, k) => { const r = rng(k * 77 + 5); for (let j = 0; j < f.n * 1.7; j++) puffs.push({ born: f.t0 + ((j + r()) / (f.n * 1.7)) * (f.t1 - f.t0), x: f.x + (r() - 0.5) * 2 * f.r, z: f.z + (r() - 0.5) * 2 * f.r, seed: r() * 10, big: f.guns ? 1.5 : 1, life: 5 + r() * 5 }); });

  const xy = [0, 0];
  function muster(t, clock, right) {
    people.n = 0;
    const open = HOLES.filter(([h]) => t > at(h)).map(([h, x, z, r]) => [x, z, r * Math.min(1, (t - at(h)) / 2) + 0.9]);
    for (const u of army) {
      const pose = poseAt(u.keys, t), soon = poseAt(u.keys, Math.min(DURATION, t + 0.6));
      const goes = Math.hypot(soon.x - pose.x, soon.z - pose.z) > 0.05;
      const a = (pose.a * Math.PI) / 180, side = Math.sin(a) * right[0] - Math.cos(a) * right[2] >= 0 ? 1 : -1;
      const firing = FIRES.some((f) => t >= f.t0 && t <= f.t1 && Math.hypot(f.x - pose.x, f.z - pose.z) < f.r + 4 + Math.min(pose.w, 10) / 2);
      const first = cellOf(u.side, u.kind), tall = TALL[u.kind];
      for (const f of u.figures) {
        if (f.falls <= t) {
          if (f.end.out === 'gone') continue;
          const gun = u.kind === 'gun', gone = f.end.out === 'taken';
          people.add(f.end.x, f.end.y, f.end.z, gone || gun ? tall * 0.95 : tall * 0.86, first + (gone ? POSES.captive : POSES.fallen), side * (f.jx > 0 ? 1 : -1), gone ? 0.86 : 0.8, 1);
          continue;
        }
        spot(u, f, pose, xy);
        // Nobody stands on open water: the living keep to the edge of a hole.
        if (isWet(xy[0], xy[1])) for (const [hx, hz, r] of open) {
          const dx = xy[0] - hx, dz = xy[1] - hz, d = Math.hypot(dx, dz) || 1;
          if (d < r) { xy[0] = hx + (dx / d) * r; xy[1] = hz + (dz / d) * r; }
        }
        const beat = Math.floor(clock * 2.6 + f.phase) % 2;
        const shoots = firing && f.v < 0.55 && Math.sin(clock * 0.9 + f.phase * 3) > -0.3;
        const y = heightAt(xy[0], xy[1]) + (goes ? Math.abs(Math.sin(clock * 5 + f.phase)) * 0.05 : 0);
        people.add(xy[0], y, xy[1], tall, first + (shoots ? POSES.fire : goes ? beat : POSES.walk), side, 1, 1);
      }
    }
    people.send();
  }
  function fill(t, forward) {
    const list = [];
    for (const p of puffs) {
      const age = t - p.born;
      if (age < 0 || age > p.life) continue;
      const k = age / p.life, x = p.x + age * 0.42, z = p.z - age * 0.16;
      list.push([x, heightAt(p.x, p.z) + 0.3 + k * 1.6, z, (0.7 + Math.sqrt(k) * 2.5) * p.big, p.seed, Math.min(1, age * 3) * (1 - k) ** 1.3 * 0.8, k, age < 0.22 ? 1 - age / 0.22 : 0]);
    }
    list.sort((a, b) => (b[0] - a[0]) * forward[0] + (b[2] - a[2]) * forward[2]);
    smoke.n = 0; for (const s of list) smoke.add(...s); smoke.send();
  }
  // Where the player's name tags stand, so place names can keep clear of them, of the hour and of the words laid over the picture.
  const hourPlate = document.getElementById('hour');
  function tagBoxes() {
    // A tag that has not been placed yet has no transform, so it is skipped for this frame.
    const boxes = [...canvas.parentNode.querySelectorAll('.tag:not([hidden])')].map((el) => {
      const at = el.style.transform.match(/[\d.]+/g); if (!at) return null;
      const [x, y] = at.map(Number);
      return [x - 4, y - 10, el.offsetWidth + 8, (el.offsetHeight + 16) / 0.7];
    }).filter(Boolean);
    boxes.push([hourPlate.offsetLeft, hourPlate.offsetTop, hourPlate.offsetWidth, hourPlate.offsetHeight / 0.7]);
    const at0 = canvas.getBoundingClientRect();
    for (const el of canvas.closest('.theatre').querySelectorAll('.title, .chapter')) { const r = el.getBoundingClientRect(); boxes.push([r.left - at0.left, r.top - at0.top, r.width, r.height / 0.7]); }
    return boxes.map((b) => b.map((v) => v * nameRatio));
  }
  function letter(m, eye, away) {
    // Names keep one size on the screen. Where two would touch, the later one in the list waits. The armies' tags come first.
    words.n = 0; const kept = tagBoxes(), size = (canvas.clientWidth < 600 ? 0.46 : 0.54) * nameRatio;
    for (const l of labels) {
      if (Math.hypot(l.x - eye[0], l.z - eye[2]) > away * 2.1) continue; // far places go unnamed
      const p = project(m, l.x, l.y, l.z); if (!p) continue;
      const w = l.w * size, h = 56 * size, x = p[0] * FW - w / 2, y = p[1] * FH - h;
      if (x < 12 * nameRatio || x + w > FW - 12 * nameRatio || y < 12 * nameRatio || y + h > FH - 12 * nameRatio) continue;
      if (kept.some((k) => x < k[0] + k[2] && x + w > k[0] && y < k[1] + k[3] * 0.7 && y + h * 0.7 > k[1])) continue;
      kept.push([x, y, w, h]); words.add((x / FW) * 2 - 1, 1 - ((y + h) / FH) * 2, (w / FW) * 2, (h / FH) * 2, ...l.part);
    }
    words.send();
  }

  if (document.fonts) Promise.all([document.fonts.load('32px Prata'), document.fonts.load('italic 32px Literata')]).then(() => { writeNames(); redraw(); }, () => {});
  const night = matchMedia('(prefers-color-scheme: dark)');
  let shadeHour = -1, tagsWere = '', lastClock = -1, lastNow = 0, slow = 0, frames = 0;
  function pace(clock) {
    const now = performance.now(), ms = now - lastNow; lastNow = now;
    if (clock === lastClock) return;
    lastClock = clock; slow += Math.min(ms, 500); frames++;
    if (frames < 45 && (slow < 2500 || frames < 5)) return;
    if (slow / frames > 26 && scale > 0.5) scale = Math.max(0.5, scale - (slow / frames > 60 ? 0.25 : 0.15));
    slow = frames = 0;
  }

  function draw({ t, clock, viewProj, eye, cam }) {
    const away = eye[1] / Math.sin(cam.pitch);
    pace(clock); resize();
    const hour = hourAt(t), sun = sunAt(hour), [sunTint, shadeTint, haze, skyTop, day, glare] = mixAt(LIGHT, hour), [top, mistThick] = mixAt(MIST, hour);
    const f = [viewProj[3], viewProj[7], viewProj[11]], fl = Math.hypot(...f); for (let i = 0; i < 3; i++) f[i] /= fl;
    const rl = Math.hypot(f[0], f[2]) || 1, right = [-f[2] / rl, 0, f[0] / rl], up = [-right[2] * f[1], right[2] * f[0] - right[0] * f[2], right[0] * f[1]];
    const theme = document.documentElement.dataset.theme, dim = theme === 'dark' || (theme !== 'light' && night.matches) ? 0.84 : 1;
    const holes = new Float32Array(28); HOLES.forEach(([h, x, z, r], i) => holes.set([x, z, r * Math.min(1, Math.max(0, (hour - h) / 0.12)), 0], i * 4));
    const patchy = Math.max(0, 1 - Math.abs(hour - 9.02) / 0.22);
    const all = { chance, vp: viewProj, eye, sun, sunTint, shadeTint, haze, skyTop, day, paper: PAPER, land, ground, high, shade: shadeTex, art, right, up, sheet: [COLS, ROWS], holes, crack: Math.min(1, Math.max(0, (hour - 15.1) / 0.6)),
      mistTop: lift(top), mistThick, patchy, drift: clock * 0.012 + t * 0.006, mistLight: haze.map((v, i) => Math.min(1.02, v * 0.72 + sunTint[i] * 0.28)), mistShade: shadeTint.map((v, i) => v * 0.55 + haze[i] * 0.42), aspect: W / H, ahead: f,
      // The drawn sun is lower than the one that casts the shadows: about where it stood.
      toSun: lowSun(sun), glow: GLOW.map((v) => v * glare), reach: Math.min(150, Math.max(58, away * 1.05)), cloudy: 0.85,
      slide: (viewProj[0] * f[0] + viewProj[4] * f[1] + viewProj[8] * f[2]) / fl, casts: 0,
      sunSide: [sun[0] * right[0] + sun[2] * right[2], 0.75], scene: sheet, size: [FW, FH], ratio: nameRatio, dim, words: nameSheet };

    if (Math.abs(hour - shadeHour) > 0.01) { shadeHour = hour; gl.bindFramebuffer(gl.FRAMEBUFFER, shadeTo); gl.viewport(0, 0, 256, 256); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); P.shade.set(all); cover(); }
    muster(t, clock, right); fill(t, f); letter(viewProj, eye, away);

    gl.bindFramebuffer(gl.FRAMEBUFFER, rough); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    P.sky.set(all); cover();
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    P.land.set(all); gl.bindVertexArray(landArrays); gl.drawElements(gl.TRIANGLES, tris.length, gl.UNSIGNED_SHORT, 0);
    P.house.set(all); homes.draw();
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    P.figure.set({ ...all, casts: 1 }); wood.draw(); people.draw();
    gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    P.figure.set(all); wood.draw(); people.draw();
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.BLEND); gl.depthMask(false);
    P.smoke.set(all); smoke.draw();
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rough); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sheetTo); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, FW, FH);
    P.paper.set(all); cover();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); P.name.set(all); words.draw(); gl.disable(gl.BLEND);
    // When the tags have moved since, one more drawing lets the place names step aside (this matters when nothing else moves).
    requestAnimationFrame(() => { const now = tagBoxes().join(); if (now !== tagsWere) { tagsWere = now; redraw(); } });
  }
  return draw;
}
