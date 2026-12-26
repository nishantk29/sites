// Gettysburg's art: a hand-coloured lithograph, the kind of print sold in the United States in 1863. The land is a surveyed relief
// with crayon shading under a summer sky; the soldiers are small jointed models (men.js) washed and outlined like the rest; trees
// and smoke are ink drawings from the sheet (paint.js). This file sets it up and draws a frame; strokes.js holds the shaders.
import { smooth } from '../engine/timeline.js';
import { HALF, BUILDINGS, TREES, heightAt } from './land.js';
import { hourAt } from './battle.js';
import { CELLS, ROWS, GROW, paintGround, letterGround, paintDrawings, paintTrees } from './paint.js';
import { FLOATS, REC, KINDS, buildFigures } from './figures.js';
import { VERT, buildModels } from './men.js';
import { buildProps, buildGrowth, BARNS, SCENERY, trodden } from './country.js';
import * as S from './strokes.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const BIG = 1.5, TALL = 1.35; // houses and trees are drawn larger than surveyed, to stand beside men who are

function houseMesh() {
  const v = [], quad = (pts, n, roof, windows) => { const f = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) v.push(...pts[i], ...n, ...f[i], roof, windows); };
  const h = 0.5, e = 0.6;
  quad([[-h, 0, h], [h, 0, h], [h, e, h], [-h, e, h]], [0, 0, 1], 0, 1); quad([[h, 0, -h], [-h, 0, -h], [-h, e, -h], [h, e, -h]], [0, 0, -1], 0, 1);
  quad([[h, 0, h], [h, 0, -h], [h, e, -h], [h, e, h]], [1, 0, 0], 0, 1); quad([[-h, 0, -h], [-h, 0, h], [-h, e, h], [-h, e, -h]], [-1, 0, 0], 0, 1);
  quad([[-h, e, h], [h, e, h], [h, 1, 0], [-h, 1, 0]], [0, 0.78, 0.62], 1, 0); quad([[h, e, -h], [-h, e, -h], [-h, 1, 0], [h, 1, 0]], [0, 0.78, -0.62], 1, 0);
  quad([[h, e, h], [h, e, -h], [h, 1, 0], [h, 1, 0]], [1, 0, 0], 0, 0); quad([[-h, e, -h], [-h, e, h], [-h, 1, 0], [-h, 1, 0]], [-1, 0, 0], 0, 0);
  return new Float32Array(v);
}

function landMesh() {
  const nx = 193, nz = 189, v = [], ix = [], e = 0.5, FAR = 900;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = -HALF.x + (i / (nx - 1)) * HALF.x * 2, z = -HALF.z + (j / (nz - 1)) * HALF.z * 2;
    const gx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), gz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz);
    v.push(x, heightAt(x, z), z, -gx / l, 1 / l, -gz / l);
    if (i < nx - 1 && j < nz - 1) { const k = j * nx + i; ix.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
  }
  // Four strips round the map carry the country on to the horizon.
  for (const [x0, z0, x1, z1] of [[-FAR, -FAR, FAR, -HALF.z], [-FAR, HALF.z, FAR, FAR], [-FAR, -HALF.z, -HALF.x, HALF.z], [HALF.x, -HALF.z, FAR, HALF.z]]) {
    const k = v.length / 6;
    for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]]) v.push(x, 0, z, 0, 1, 0);
    ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  return { v: new Float32Array(v), ix: new Uint32Array(ix) };
}

// Sun, colour of the light, the sky and the far haze at an hour of a day. It is summer: the short nights are a blue dusk, never dark,
// the evenings of the first two days are long and gold, and on the third the heat lies white on the fields.
export function lightAt(hour, day3 = 0, rain = 0) {
  const turn = ((hour - 12) * 13 * Math.PI) / 180, day = smooth(Math.min(1, Math.max(0, hour < 12 ? (hour - 3.8) / 2 : (21 - hour) / 1.8)));
  const height = 0.3 + 0.52 * Math.max(0, Math.cos(((hour - 12) / 15) * Math.PI));
  const low = Math.sqrt(1 - height * height), x = -Math.sin(turn) * low, z = Math.cos(turn) * low;
  const moon = [-0.5, 0.62, 0.6], sun = [x, height, z].map((s, i) => moon[i] + (s - moon[i]) * day), l = Math.hypot(...sun);
  const warm = smooth(Math.min(1, Math.max(0, hour > 12 ? (hour - 16.2) / 3 : (7.5 - hour) / 3)));
  const lit = mix3([1.04, 1.03, 1], [1.1, 0.96, 0.78], warm), wash = mix3([0.84, 0.86, 1.04], lit, day);
  const heat = day3 * day * (1 - warm), wet = (c) => mix3(c, [0.68, 0.7, 0.73], rain * 0.75);
  // Mist lies in the hollows until the sun is well up.
  const mist = hour < 12 ? smooth(Math.min(1, Math.max(0, (8.6 - hour) / 2.6))) * smooth(Math.min(1, Math.max(0, (hour - 3.5) / 1.5))) : 0;
  return { mist: Math.max(mist, rain * 0.6), rain,
    sun: sun.map((s) => s / l), wash: mix3(wash, [0.86, 0.9, 0.96], rain * 0.8), night: 1 - day,
    low: wet(mix3([0.93, 0.76, 0.68], mix3(mix3([0.95, 0.92, 0.82], [0.93, 0.92, 0.86], heat), [1, 0.84, 0.6], warm), day)),
    high: mix3([0.42, 0.5, 0.74], mix3(mix3([0.6, 0.76, 0.88], [0.75, 0.83, 0.88], heat), [0.66, 0.74, 0.86], warm), day),
    haze: wet(mix3([0.66, 0.68, 0.82], mix3(mix3([0.78, 0.85, 0.87], [0.9, 0.9, 0.86], heat), [0.95, 0.83, 0.68], warm), day)), heat,
  };
}

function invert(m, o) {
  const [a, b, c, d, e, f, g, h, i, j, k, l, mm, n, oo, p] = m;
  const A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g, G = i * n - j * mm, H = i * oo - k * mm, I = i * p - l * mm, J = j * oo - k * n, K = j * p - l * n, L = k * p - l * oo;
  const det = 1 / (A * L - B * K + C * J + D * I - E * H + F * G);
  o[0] = (f * L - g * K + h * J) * det; o[1] = (c * K - b * L - d * J) * det; o[2] = (n * F - oo * E + p * D) * det; o[3] = (k * E - j * F - l * D) * det;
  o[4] = (g * I - e * L - h * H) * det; o[5] = (a * L - c * I + d * H) * det; o[6] = (oo * C - mm * F - p * B) * det; o[7] = (i * F - k * C + l * B) * det;
  o[8] = (e * K - f * I + h * G) * det; o[9] = (b * I - a * K - d * G) * det; o[10] = (mm * E - n * C + p * A) * det; o[11] = (j * C - i * E - l * A) * det;
  o[12] = (f * H - e * J - g * G) * det; o[13] = (a * J - b * H + c * G) * det; o[14] = (n * B - mm * D - oo * A) * det; o[15] = (i * D - j * B + k * A) * det;
  return o;
}

export function create(canvas, army) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, stencil: true });
  if (!gl) return null;
  const NAMES = ['vp', 'inv', 'sun', 'wash', 'night', 'map', 'trod', 'now', 'right', 'up', 'eye', 'pull', 'cut', 'haze', 'fogd', 'tick', 'low', 'high', 'casts', 'role', 'mist', 'rain', 'words', 'names', 'grid', 'aim'];
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const at = {}; for (const n of NAMES) at[n] = gl.getUniformLocation(p, n);
    return { p, at };
  };
  const sky = program(S.SKY_VS, S.SKY_FS), land = program(S.LAND_VS, S.LAND_FS), house = program(S.HOUSE_VS, S.HOUSE_FS), prop = program(S.PROP_VS, S.PROP_FS), man = program(S.MAN_VS, S.MAN_FS), drawing = program(S.DRAWING_VS, S.DRAWING_FS), wet = program(S.SKY_VS, S.RAIN_FS);
  const buffer = (data, target = gl.ARRAY_BUFFER, usage = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, usage); return b; };
  const attrs = (stride, list, each = 0) => { let off = 0; for (const [i, n] of list) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4); gl.vertexAttribDivisor(i, each); off += n; } };
  const texture = (image) => {
    const t = gl.createTexture(), sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return t;
  };

  const skyVao = gl.createVertexArray(); gl.bindVertexArray(skyVao); buffer(new Float32Array([-1, -1, 3, -1, -1, 3])); attrs(2, [[0, 2]]);
  const mesh = landMesh(), landVao = gl.createVertexArray();
  gl.bindVertexArray(landVao); buffer(mesh.v); attrs(6, [[0, 3], [1, 3]]); buffer(mesh.ix, gl.ELEMENT_ARRAY_BUFFER);

  const walls = houseMesh(), houseVao = gl.createVertexArray(), homes = [];
  for (const [x, z, w, d, h, turn, wall, roof, cupola] of [...BUILDINGS, ...BARNS]) {
    const y = heightAt(x, z) - 0.08, a = (turn * Math.PI) / 180;
    homes.push(x, y, z, w * BIG, h * BIG, d * BIG, a, ...rgb(wall), ...rgb(roof));
    if (cupola) homes.push(x, y + h * BIG * 0.85, z, 0.5 * BIG, 1.1 * BIG, 0.5 * BIG, a, ...rgb('#efe6d2'), ...rgb(roof));
  }
  gl.bindVertexArray(houseVao); buffer(walls); attrs(10, [[0, 3], [1, 3], [2, 4]]); buffer(new Float32Array(homes)); attrs(13, [[3, 3], [4, 3], [5, 1], [6, 3], [7, 3]], 1);

  const props = buildProps(), propVao = gl.createVertexArray();
  gl.bindVertexArray(propVao); buffer(props); attrs(9, [[0, 3], [1, 3], [2, 3]]);

  const models = buildModels(), manVao = gl.createVertexArray(), figures = buildFigures(army, SCENERY);
  gl.bindVertexArray(manVao); buffer(models.data); attrs(VERT, [[0, 3], [1, 3], [2, 3], [3, 1]]);
  const ranks = buffer(new Float32Array((figures.count + 40) * REC), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); attrs(REC, [[4, 4], [5, 4], [6, 4], [7, 4]], 1);
  // Which model a list is drawn with, what its arms are told to do, and the cheap one that casts its shadow.
  const KIND = KINDS.map((k) => ({ part: models.parts[k.replace('crew', 'rank')], role: /officer/.test(k) ? 1 : /drum/.test(k) ? 2 : /flag/.test(k) ? 3 : /crew/.test(k) ? 5 : /hurt/.test(k) ? 6 : 0, shade: /-(rank|officer|drum|flag|crew|far|hurt)/.test(k) ? models.parts[`${k.split('-')[0]}-far`] : models.parts[k] }));

  const quad = buffer(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
  const drawings = (data, usage) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); attrs(2, [[0, 2]]);
    const buf = buffer(data, gl.ARRAY_BUFFER, usage); attrs(FLOATS, [[1, 4], [2, 4], [3, 4]], 1);
    return { vao, buf };
  };
  // Woods are tall trees and oaks with a cedar or a thicket here and there; orchards stand in rows; a few trees are shot through.
  const growth = buildGrowth(), wood = new Float32Array(TREES.length * FLOATS + growth.length);
  TREES.forEach(([x, z, s, kind], i) => {
    const pick = (i * 37 + 11) % 20, tone = 0.9 + ((i * 7) % 11) / 45;
    const cell = kind === 3 ? GROW.orchard : pick < 8 ? GROW.tall + (i & 1) : pick < 15 ? GROW.oak + (i & 1) : pick < 17 ? GROW.cedar : pick < 19 ? GROW.scrub : GROW.broken;
    const size = s * TALL * (kind === 3 ? 1.15 : cell === GROW.scrub ? 0.8 : cell === GROW.cedar ? 1.1 : cell >= GROW.tall && cell < GROW.cedar ? 1.5 : 1.25);
    wood.set([x, heightAt(x, z), z, size, cell, i % 2 ? 1 : -1, 1, 0.03, tone, tone, tone * 0.97, 1], i * FLOATS);
  });
  wood.set(growth, TREES.length * FLOATS);
  const GROWN = wood.length / FLOATS, trees = drawings(wood, gl.STATIC_DRAW), smoke = drawings(figures.smoke, gl.DYNAMIC_DRAW);

  const small = Math.min(screen.width, screen.height) < 700 || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096;
  const ground = paintGround(small ? 2048 : 4096);
  const map = texture(ground);
  const sheet = texture(paintDrawings(small ? 128 : 192)), grove = texture(paintTrees(small ? 192 : 320));
  ground.width = ground.height = 1;
  let words = texture(letterGround(16));
  const letter = () => { gl.deleteTexture(words); words = texture(letterGround(small ? 1024 : 2048)); scene.onchange?.(); };
  Promise.all([document.fonts.load('700 40px Besley'), document.fonts.load('italic 600 40px Besley')]).then(letter, letter);
  const worn = trodden(army), trod = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, trod); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, worn.W, worn.H, 0, gl.RED, gl.UNSIGNED_BYTE, worn.first);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  const inv = new Float32Array(16), fog = [0, 0];
  const air = (prog, now, eye, viewProj) => {
    gl.useProgram(prog.p); if (viewProj) gl.uniformMatrix4fv(prog.at.vp, false, viewProj);
    gl.uniform3fv(prog.at.sun, now.sun); gl.uniform3fv(prog.at.wash, now.wash); gl.uniform1f(prog.at.night, now.night); gl.uniform3fv(prog.at.eye, eye); gl.uniform3fv(prog.at.haze, now.haze); gl.uniform2fv(prog.at.fogd, fog); gl.uniform1f(prog.at.mist, now.mist);
  };

  const scene = {
    draw({ t, clock, viewProj, eye, cam }) {
      const { day, hour } = hourAt(t), now = lightAt(hour, day === 3 ? 1 : 0, day === 4 ? smooth(Math.min(1, Math.max(0, (hour - 8) / 4))) : 0);
      // Dusk on Culp's Hill is fought by its own light: a warm strip of sky is left behind the trees, and each volley from the
      // log wall lights trunks, faces and smoke for a moment, for an eye down among them. It follows battle time, so a still stays still.
      if (now.night > 0.05) {
        const firing = eye[0] > 18 && t > 105 && t < 129 && !(t > 115 && t < 118), beat = Math.max(0, Math.sin(t * 9.1) * Math.sin(t * 3.7 + 1)), near = 0.5 * (1 - smooth(Math.min(1, Math.max(0, (eye[1] - 5) / 3)))), flare = firing ? beat * beat * now.night * near : 0, k = now.night;
        now.low = mix3(now.low, [1, 0.6, 0.34], 0.7 * k); now.wash = now.wash.map((c, i) => c + [0.62, 0.4, 0.16][i] * flare); now.night = k * (0.6 - 0.25 * flare);
      }
      // What the camera is looking at: where its line of sight meets the ground. Trees between here and there are left out.
      const fx = cam.x - eye[0], fz = cam.z - eye[2], reach = Math.hypot(fx, fz) || 1; let hit = reach;
      for (let k = 1; k <= 24; k++) { const u = k / 24; if (eye[1] * (1 - u) <= heightAt(eye[0] + fx * u, eye[2] + fz * u) + 0.4) { hit = reach * u; break; } }
      const low = 1 - smooth(Math.min(1, Math.max(0, (eye[1] - 14) / 16)));
      fog[0] = (34 + eye[1] * 2.2) * (1 - 0.3 * now.heat); fog[1] = 170 + eye[1] * 5;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(...now.haze, 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE0);

      air(sky, now, eye); gl.uniformMatrix4fv(sky.at.inv, false, invert(viewProj, inv)); gl.uniform1f(sky.at.tick, clock); gl.uniform3fv(sky.at.low, now.low); gl.uniform3fv(sky.at.high, now.high); gl.uniform1f(sky.at.rain, now.rain);
      gl.depthMask(false); gl.bindVertexArray(skyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);

      air(land, now, eye, viewProj); gl.uniform1f(land.at.now, t); gl.uniform1i(land.at.map, 0); gl.uniform1i(land.at.trod, 1); gl.uniform1i(land.at.words, 2); gl.uniform1f(land.at.names, 1 - low);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, words); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, trod); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, map);
      gl.bindVertexArray(landVao); gl.drawElements(gl.TRIANGLES, mesh.ix.length, gl.UNSIGNED_INT, 0);
      air(house, now, eye, viewProj); gl.bindVertexArray(houseVao); gl.drawArraysInstanced(gl.TRIANGLES, 0, walls.length / 10, homes.length / 13);
      air(prop, now, eye, viewProj); gl.bindVertexArray(propVao); gl.drawArrays(gl.TRIANGLES, 0, props.length / 9);

      // The men: each list is sent once and drawn twice, first as shadows pressed on the ground, then standing.
      const puffs = figures.fire(t, clock, eye), fill = figures.men(t, clock, eye, null, viewProj);
      air(man, now, eye, viewProj); gl.uniform1f(man.at.tick, clock); gl.bindVertexArray(manVao); gl.bindBuffer(gl.ARRAY_BUFFER, ranks);
      gl.stencilFunc(gl.NOTEQUAL, 1, 1); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.blendFunc(gl.DST_COLOR, gl.ZERO);
      KIND.forEach((k, i) => {
        const n = fill[i]; if (!n) return;
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, figures.lists[i], 0, n * REC); gl.uniform1f(man.at.role, k.role);
        gl.uniform1f(man.at.casts, 1); gl.enable(gl.STENCIL_TEST); gl.enable(gl.BLEND); gl.depthMask(false);
        gl.drawArraysInstanced(gl.TRIANGLES, k.shade[0], k.shade[1], n);
        gl.uniform1f(man.at.casts, 0); gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
        gl.drawArraysInstanced(gl.TRIANGLES, k.part[0], k.part[1], n);
      });

      // Drawings lean back towards the camera as it climbs, so they never shrink to a line.
      const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), tip = Math.min(1.2, cam.pitch * 0.85);
      air(drawing, now, eye, viewProj);
      gl.uniform3f(drawing.at.right, cy, 0, -sy); gl.uniform3f(drawing.at.up, -sy * Math.sin(tip), Math.cos(tip), -cy * Math.sin(tip));
      gl.uniform1i(drawing.at.map, 0); gl.uniform1i(drawing.at.trod, 1); gl.uniform1f(drawing.at.now, t); gl.uniform1f(drawing.at.tick, clock);
      gl.uniform4f(drawing.at.aim, fx / reach, fz / reach, hit, low === 1 && t >= 109 && t < 122 && eye[0] > 20 ? 2 : low);
      gl.bindTexture(gl.TEXTURE_2D, grove); gl.uniform2f(drawing.at.grid, GROW.cols, GROW.rows);
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.uniform1f(drawing.at.cut, 1);
      gl.uniform1f(drawing.at.pull, 0.6); gl.bindVertexArray(trees.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, GROWN);
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.bindTexture(gl.TEXTURE_2D, sheet); gl.uniform2f(drawing.at.grid, CELLS, ROWS);
      gl.uniform1f(drawing.at.cut, 0); gl.uniform1f(drawing.at.pull, 0.3);
      gl.bindBuffer(gl.ARRAY_BUFFER, smoke.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, figures.smoke, 0, puffs * FLOATS); gl.bindVertexArray(smoke.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, puffs);
      if (now.rain > 0.01) { gl.disable(gl.DEPTH_TEST); gl.useProgram(wet.p); gl.uniform1f(wet.at.tick, clock); gl.uniform1f(wet.at.rain, now.rain); gl.uniform3fv(wet.at.haze, now.haze); gl.bindVertexArray(skyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); }
      gl.depthMask(true); gl.disable(gl.BLEND);
    },
  };
  return scene;
}
