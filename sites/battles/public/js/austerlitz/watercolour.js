// Austerlitz as a French army surveyor's watercolour, brought to life: real ground under a painted surface, low winter sun,
// mist in the valleys. This file sets the scene each frame. shaders.js holds the paint, troops.js moves the soldiers, country.js
// lays out the land and air.js the smoke and mist.
import { rng } from '../engine/timeline.js';
import { project } from '../engine/camera.js';
import { hourAt, at, FIRE, HOLES, PLACES, DURATION } from './battle.js';
import { paintSheet, COLS, ROWS, SORT } from './trees.js';
import { drawCountry } from './country.js';
import { mountTroops } from './troops.js';
import { trodden } from './ranks.js';
import { weather, MOST } from './air.js';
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
// How white the fields are with frost. It goes as the sun gets up, and stays in the shade.
const FROST = [[7, 1], [9.2, 0.95], [10.5, 0.6], [12, 0.38], [15, 0.34], [16, 0.5], [16.6, 0.75]];
// The top of the mist in metres, and its thickness. It fills the valleys at dawn and is gone by eleven.
const MIST = [[7, 248, 0.8], [7.9, 248, 0.75], [8.15, 240, 0.34], [8.75, 238, 0.36], [9.05, 238, 0.7], [9.5, 226, 0.6], [10.2, 212, 0.4], [11, 198, 0], [15.6, 192, 0], [16.6, 200, 0.4]];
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
    try { ({ draw: stage, heightAt: scene.heightAt, nameHeight: scene.nameHeight } = build(gl, canvas, army, img, () => scene.onchange && scene.onchange())); scene.ready = true; } catch (e) { console.error(e); canvas.parentNode.classList.add('is-flat'); }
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
  const { pen, trees, houses, chimneys, extras } = drawCountry(heightAt, isWet);
  const ground = texture(SIZE, SIZE, null, { mip: true });
  {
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
    const it = { data, n: 0, add(a, b, c, d, e, f, g, h) { if (it.n >= capacity) return; const k = it.n++ * 8; data[k] = a; data[k + 1] = b; data[k + 2] = c; data[k + 3] = d; data[k + 4] = e; data[k + 5] = f; data[k + 6] = g; data[k + 7] = h; }, send() { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, it.n * 8); }, draw() { gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, it.n); } };
    if (fill) { fill(it); it.send(); }
    return it;
  };
  const wood = many(trees.length, (it) => { for (const [x, z, s, k] of trees) if (!isWet(x, z) && Math.abs(x) < 88 && Math.abs(z) < 88) it.add(x, heightAt(x, z) - 0.04, z, s * 1.2, k, k % 2 ? 1 : -1, 1, (x * 7.3 + z * 3.1) % 6); });
  const turf = many(900), birds = many(40), smoke = many(MOST), words = many(PLACES.length);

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
      c.font = `${l.kind === 'hill' ? 'italic ' : ''}400 ${l.kind === 'town' ? 36 : 32}px ${l.kind === 'hill' ? 'Alegreya' : 'Prata'}, serif`;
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
  const P = { sky: program(S.QUAD_VS, S.SKY_FS), land: program(S.LAND_VS, S.LAND_FS), shade: program(S.QUAD_VS, S.SHADE_FS), tree: program(S.TREE_VS, S.TREE_FS), house: program(S.HOUSE_VS, S.HOUSE_FS), smoke: program(S.SMOKE_VS, S.SMOKE_FS), paper: program(S.QUAD_VS, S.PAPER_FS), name: program(S.NAME_VS, S.NAME_FS) };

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
    depthBuf = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, depthBuf); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH24_STENCIL8, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, depthBuf);
  }

  const fires = FIRE.map((f) => ({ ...f, t0: at(f.from), t1: at(f.to) }));
  const troops = mountTroops(gl, { program, army, extras, heightAt, isWet, fires, taken: at, duration: DURATION });
  const air = weather({ fires, chimneys, heightAt });
  // Frost lies on the fields until boots break it: for each patch of ground, when that was and how thoroughly.
  const TREAD = 250, tread = gl.createTexture(), trod = trodden(army, DURATION, TREAD);
  gl.bindTexture(gl.TEXTURE_2D, tread); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, TREAD, TREAD, 0, gl.RG, gl.UNSIGNED_BYTE, trod); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  // What lies underfoot near the reader: each patch of ground always grows the same thing, and little of it where men have marched.
  const chanceAt = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
  let grown = [1e9, 0, 0, 0, 0];
  function grow([ex, , ez], [fx, , fz], t) {
    if (Math.hypot(ex - grown[0], ez - grown[1]) < 0.3 && Math.hypot(fx - grown[2], fz - grown[3]) < 0.05 && Math.abs(t - grown[4]) < 1) return;   // hardly moved
    grown = [ex, ez, fx, fz, t]; turf.n = 0; const R = 15, S = 0.5, now = (t / DURATION) * 255;
    for (let j = Math.ceil((ez - R) / S); j * S < ez + R; j++) for (let i = Math.ceil((ex - R) / S); i * S < ex + R; i++) {
      const luck = chanceAt(i, j, 1); if (luck > 0.42) continue;
      const x = (i + chanceAt(i, j, 2)) * S, z = (j + chanceAt(i, j, 3)) * S, d = Math.hypot(x - ex, z - ez); if (d > R || d < 1.3 || (x - ex) * fx + (z - ez) * fz < 0) continue;
      const cut = Math.sin(x * 0.31 + z * 0.17) + Math.sin(z * 0.43 - x * 0.09), k = (Math.round((z / 200 + 0.5) * TREAD) * TREAD + Math.round((x / 200 + 0.5) * TREAD)) * 2, worn = trod[k] < now ? trod[k + 1] / 255 : 0;
      if (isWet(x, z) || luck < worn * 0.34) continue;
      const kind = luck > 0.405 ? SORT.dock : luck < 0.05 + worn * 0.3 ? SORT.clod : cut > 0.1 ? SORT.stubble : SORT.grass;
      turf.add(x, heightAt(x, z) - 0.01, z, (kind === SORT.dock ? 0.55 : kind === SORT.clod ? 0.2 : 0.3) * (0.65 + chanceAt(i, j, 4) * 0.7) * (1 - worn * 0.4) * Math.min(1, (R - d) / 5), kind, i & 1 ? 1 : -1, 1, (x + z) % 6);
    }
    turf.send();
  }

  // Where the player's name tags stand, so place names can keep clear of them.
  const tagSizes = new WeakMap(); let tagWide = 0, tagEls = null;
  function tagBoxes() {
    // Sizes are read once for each width of the picture: asking for them every frame makes the browser lay the page out again.
    if (!tagEls || !tagEls.length || tagWide !== canvas.width) { tagEls = [...canvas.parentNode.querySelectorAll('.tag')]; tagWide = canvas.width; for (const el of tagEls) tagSizes.delete(el); }
    const boxes = [];
    for (const el of tagEls) {
      // A tag that has not been placed yet has no transform, so it is skipped for this frame.
      const at = !el.hidden && el.style.transform.match(/[\d.]+/g); if (!at) continue;
      let size = tagSizes.get(el); if (!size || !size[0]) tagSizes.set(el, size = [el.offsetWidth, el.offsetHeight]);
      boxes.push([(at[0] - 4) * nameRatio, (at[1] - 10) * nameRatio, (size[0] + 8) * nameRatio, ((size[1] + 16) / 0.7) * nameRatio]);
    }
    return boxes;
  }
  function letter(m, eye, away, low) {
    // Names keep one size on the screen. Where two would touch, the later one in the list waits. The armies' tags come first.
    words.n = 0; const kept = tagBoxes(), size = (FW / nameRatio < 600 ? 0.46 : 0.54) * nameRatio;
    for (const l of labels) {
      const far = Math.hypot(l.x - eye[0], l.z - eye[2]); if (far > away * (2.1 - 0.75 * low) || far < 9 * low) continue; // far places go unnamed
      // From among the men a name stands just over the horizon, clear of their heads.
      const level = low * Math.min(1, Math.max(0, (6 - (eye[1] - l.y)) / 3)), p = project(m, l.x, l.y + (eye[1] + far * 0.045 - l.y) * level, l.z); if (!p) continue;
      const w = l.w * size, h = 56 * size, x = p[0] * FW - w / 2, y = p[1] * FH - h;
      if (x < 12 * nameRatio || x + w > FW - 12 * nameRatio || y < 12 * nameRatio || y + h > FH - 12 * nameRatio) continue;
      if (kept.some((k) => x < k[0] + k[2] && x + w > k[0] && y < k[1] + k[3] * 0.7 && y + h * 0.7 > k[1])) continue;
      kept.push([x, y, w, h]); words.add((x / FW) * 2 - 1, 1 - ((y + h) / FH) * 2, (w / FW) * 2, (h / FH) * 2, ...l.part);
    }
    words.send();
  }

  if (document.fonts) Promise.all([document.fonts.load('32px Prata'), document.fonts.load('italic 32px Alegreya')]).then(() => { writeNames(); redraw(); }, () => {});
  const night = matchMedia('(prefers-color-scheme: dark)');
  let stood = [0, 90, 0], shadeHour = -1, tagsWere = '', lastClock = -1, lastNow = 0, slow = 0, frames = 0;
  function pace(clock) {
    const now = performance.now(), ms = now - lastNow; lastNow = now;
    if (clock === lastClock) return;
    lastClock = clock; slow += Math.min(ms, 500); frames++;
    if (frames < 45 && (slow < 2500 || frames < 5)) return;
    if (slow / frames > 26 && scale > 0.5) scale = Math.max(0.5, scale - (slow / frames > 60 ? 0.25 : 0.15));
    slow = frames = 0;
  }

  function draw({ t, clock, viewProj, eye, cam }) {
    const away = Math.max(30, cam.dist, eye[1] / Math.sin(Math.max(0.06, cam.pitch)));
    pace(clock); resize(); stood = eye;
    const hour = hourAt(t), sun = sunAt(hour), [sunTint, shadeTint, haze, skyTop, day, glare] = mixAt(LIGHT, hour), [top, mistThick] = mixAt(MIST, hour);
    const f = [viewProj[3], viewProj[7], viewProj[11]], fl = Math.hypot(...f); for (let i = 0; i < 3; i++) f[i] /= fl;
    const rl = Math.hypot(f[0], f[2]) || 1, right = [-f[2] / rl, 0, f[0] / rl], up = [-right[2] * f[1], right[2] * f[0] - right[0] * f[2], right[0] * f[1]];
    const theme = document.documentElement.dataset.theme, dim = theme === 'dark' || (theme !== 'light' && night.matches) ? 0.84 : 1;
    const holes = new Float32Array(28); HOLES.forEach(([h, x, z, r], i) => holes.set([x, z, r * Math.min(1, Math.max(0, (hour - h) / 0.12)), 0], i * 4));
    const patchy = Math.max(0, 1 - Math.abs(hour - 9.02) / 0.22);
    const low = Math.min(1, Math.max(0, (7 - (eye[1] - heightAt(eye[0], eye[2]))) / 3)); if (low > 0) grow(eye, f, t); else { turf.n = 0; grown[0] = 1e9; }
    const all = { chance, low, vp: viewProj, eye, sun, sunTint, shadeTint, haze, skyTop, day, paper: PAPER, land, ground, high, shade: shadeTex, art, right, up, sheet: [COLS, ROWS], holes, tread, now: t / DURATION, time: t, tick: clock, frost: mixAt(FROST, hour)[0], crack: Math.min(1, Math.max(0, (hour - 15.1) / 0.6)),
      mistTop: lift(top), mistThick, patchy, drift: clock * 0.012 + t * 0.006, mistLight: haze.map((v, i) => Math.min(1.02, v * 0.72 + sunTint[i] * 0.28)), mistShade: shadeTint.map((v, i) => v * 0.55 + haze[i] * 0.42), aspect: W / H, ahead: f,
      // The drawn sun is lower than the one that casts the shadows: about where it stood.
      toSun: lowSun(sun), glow: GLOW.map((v) => v * glare), reach: Math.min(150, Math.max(58, away * 1.05)), cloudy: 0.85,
      slide: (viewProj[0] * f[0] + viewProj[4] * f[1] + viewProj[8] * f[2]) / fl, casts: 0,
      sunSide: [sun[0] * right[0] + sun[2] * right[2], 0.75], scene: sheet, size: [FW, FH], ratio: nameRatio, dim, words: nameSheet };

    if (Math.abs(hour - shadeHour) > 0.01) { shadeHour = hour; gl.bindFramebuffer(gl.FRAMEBUFFER, shadeTo); gl.viewport(0, 0, 256, 256); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); P.shade.set(all); cover(); }
    const open = HOLES.filter(([h]) => hour > h).map(([h, x, z, r]) => [x, z, r * Math.min(1, (hour - h) / 0.12) + 0.6]);
    const shots = troops.muster(t, viewProj, H, open); if (troops.waiting) redraw(); air.fill(smoke, t, clock, f, eye, troops.shots, shots, [all.mistTop, mistThick], (hour - 16) / 0.6); air.crows(birds, clock, eye); letter(viewProj, eye, away, low);

    gl.bindFramebuffer(gl.FRAMEBUFFER, rough); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    P.sky.set(all); cover();
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    P.land.set(all); gl.bindVertexArray(landArrays); gl.drawElements(gl.TRIANGLES, tris.length, gl.UNSIGNED_SHORT, 0);
    P.house.set(all); homes.draw();
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    // All the shadows are one wash: the stencil lets each spot of ground be darkened once, however many men stand between it and the sun.
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    troops.draw(all, 1); P.tree.set({ ...all, casts: 1 }); wood.draw();
    gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    troops.draw(all, 0);
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); P.tree.set(all); wood.draw(); turf.draw(); birds.draw();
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
  // How high an army's name stands: over its heads, and for one some way off over the horizon too, so that it doesn't lie on
  // the men in front. From among the men, whoever is too far off to make out goes unnamed.
  function nameHeight(unit, x, z) {
    const over = heightAt(x, z) + (unit.horse ? 3 : 2.4), far = Math.hypot(x - stood[0], z - stood[2]), down = stood[1] - heightAt(stood[0], stood[2]);
    if (down > 6 || stood[1] - over > 5) return over;
    return far > 30 ? null : far > 9 ? Math.max(over, stood[1] + far * 0.06) : over;
  }
  return { draw, heightAt, nameHeight };
}
