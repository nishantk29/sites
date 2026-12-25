// Red Cliffs' art: the river at night, seen from close to the water. A low moon and its road of light, cloud, blue
// hills, the red cliff, mist; ships with decks, oars, sails, lanterns and crews; fire that climbs, throws embers and
// lights everything near it; and a grey wet morning on the road to Huarong. The colours are the black, vermilion and
// gold of Han lacquer. No library. shaders.js and soft.js hold the paint, shapes.js, figures.js and land.js the shapes,
// scene.js and fleet.js say what is where.
// `lesson.mode` plays one of the two "what if" versions: the wind turned, or the ships lying apart.
import { RIVER } from './battle.js';
import { LIGHTS, ENV_VS, ENV_FS, MESH_VS, MESH_FS } from './shaders.js';
import { SOFT_VS, SOFT_FS, SHADE_FS } from './soft.js';
import { TOWER, COVERED, SKIFF, FIRESHIP, TENT } from './shapes.js';
import { MAN, MAN_FAR, HORSE, HORSE_FAR } from './figures.js';
import { LAND, CROW, ROPE } from './land.js';
import { stage, WAKE } from './scene.js';
export { lesson } from './scene.js';

function inverse(m) {
  const [a, b, c, d, e, f, g, h, i, j, k, l, n, o, p, q] = m;
  const s0 = a * f - b * e, s1 = a * g - c * e, s2 = a * h - d * e, s3 = b * g - c * f, s4 = b * h - d * f, s5 = c * h - d * g;
  const c5 = k * q - l * p, c4 = j * q - l * o, c3 = j * p - k * o, c2 = i * q - l * n, c1 = i * p - k * n, c0 = i * o - j * n;
  const det = 1 / (s0 * c5 - s1 * c4 + s2 * c3 + s3 * c2 - s4 * c1 + s5 * c0);
  return new Float32Array([
    f * c5 - g * c4 + h * c3, -b * c5 + c * c4 - d * c3, o * s5 - p * s4 + q * s3, -j * s5 + k * s4 - l * s3,
    -e * c5 + g * c2 - h * c1, a * c5 - c * c2 + d * c1, -n * s5 + p * s2 - q * s1, i * s5 - k * s2 + l * s1,
    e * c4 - f * c2 + h * c0, -a * c4 + b * c2 - d * c0, n * s4 - o * s2 + q * s0, -i * s4 + j * s2 - l * s0,
    -e * c3 + f * c1 - g * c0, a * c3 - b * c1 + c * c0, -n * s3 + o * s1 - p * s0, i * s3 - j * s1 + k * s0,
  ].map((v) => v * det));
}

export function create(canvas, army) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const at = {};
    return { p, at: (n) => at[n] ?? (at[n] = gl.getUniformLocation(p, n)) };
  };
  const env = program(ENV_VS, ENV_FS), mesh = program(MESH_VS, MESH_FS), soft = program(SOFT_VS, SOFT_FS), shade = program(ENV_VS, SHADE_FS);
  const empty = gl.createVertexArray();

  // One shape and the list of places it is drawn at this frame, sixteen numbers each (scene.js names them). `wet` shapes
  // are also drawn upside down in the water.
  function solid(geometry, capacity, wet = true) {
    const vao = gl.createVertexArray(), shapeBuf = gl.createBuffer(), buf = gl.createBuffer(), data = new Float32Array(capacity * 16);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, shapeBuf); gl.bufferData(gl.ARRAY_BUFFER, geometry, gl.STATIC_DRAW);
    for (const [i, n, off] of [[0, 3, 0], [1, 3, 3], [2, 1, 6]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, off * 4); }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(3 + i, 1); }
    const set = { vao, buf, data, n: 0, wet, verts: geometry.length / 7, add(...v) { if (set.n < capacity) data.set(v, set.n++ * 16); } };
    return set;
  }
  const sets = { tower: solid(TOWER, 60), covered: solid(COVERED, 170), skiff: solid(SKIFF, 60), fireship: solid(FIRESHIP, 12), men: solid(MAN, 320, false), menFar: solid(MAN_FAR, 900, false),
    horses: solid(HORSE, 40, false), horsesFar: solid(HORSE_FAR, 40, false), tents: solid(TENT, 60, false), land: solid(LAND, 1), crows: solid(CROW, 12, false), ropes: solid(ROPE, 4, false) };
  const solids = Object.values(sets);

  const MAX = 4200, raw = new Float32Array(MAX * 8), sorted = new Float32Array(MAX * 8), depth = new Float32Array(MAX), order = new Uint16Array(MAX);
  const softVao = gl.createVertexArray(), softBuf = gl.createBuffer();
  gl.bindVertexArray(softVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, softBuf); gl.bufferData(gl.ARRAY_BUFFER, sorted.byteLength, gl.DYNAMIC_DRAW);
  for (const [i, off] of [[0, 0], [1, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, off); gl.vertexAttribDivisor(i, 1); }
  gl.bindVertexArray(null);
  const soften = { count: 0, puff(x, y, z, size, seed, power, kind, stretch = 1) { if (power > 0.004 && soften.count < MAX) raw.set([x, y, z, size, seed, power, kind, stretch], soften.count++ * 8); } };
  const lights = new Float32Array(LIGHTS * 4);
  const compose = stage(army, sets, soften, lights);
  let look = { blaze: 0, dawn: 0, wind: [0, -1], moon: [1, 0.09, 0] };

  function sort(eye, forward) {
    const count = soften.count;
    for (let i = 0; i < count; i++) {
      const o = i * 8;
      order[i] = i;
      // Wakes lie on the water, so they are laid first.
      depth[i] = (raw[o] - eye[0]) * forward[0] + (raw[o + 1] - eye[1]) * forward[1] + (raw[o + 2] - eye[2]) * forward[2] + (raw[o + 6] === WAKE ? 4000 : 0);
    }
    const view = order.subarray(0, count);
    view.sort((a, b) => depth[b] - depth[a]);
    for (let i = 0; i < count; i++) sorted.set(raw.subarray(view[i] * 8, view[i] * 8 + 8), i * 8);
  }

  function draw({ t, clock, viewProj, eye, cam }) {
    look = compose(t, clock, eye);
    const count = soften.count;
    const forward = [cam.x - eye[0], -eye[1], cam.z - eye[2]], l = Math.hypot(...forward);
    forward.forEach((v, i) => { forward[i] = v / l; });
    const rl = Math.hypot(forward[0], forward[2]) || 1, right = [-forward[2] / rl, 0, forward[0] / rl];
    const up = [right[1] * forward[2] - right[2] * forward[1], right[2] * forward[0] - right[0] * forward[2], right[0] * forward[1] - right[1] * forward[0]];
    sort(eye, forward);
    const use = (prog) => {
      gl.useProgram(prog.p);
      gl.uniform1f(prog.at('time'), clock % 1000);
      gl.uniform4fv(prog.at('lights'), lights);
      gl.uniform2fv(prog.at('wind'), look.wind);
      gl.uniform1f(prog.at('dawn'), look.dawn); gl.uniform3fv(prog.at('moon'), look.moon);
    };
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    use(env);
    gl.uniformMatrix4fv(env.at('inv'), false, inverse(viewProj));
    gl.uniform2f(env.at('res'), canvas.width, canvas.height);
    gl.uniform1f(env.at('blaze'), look.blaze); gl.uniform1f(env.at('half_'), RIVER.half);
    gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindBuffer(gl.ARRAY_BUFFER, softBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sorted, 0, count * 8);
    const hard = (mirror) => {
      use(mesh);
      gl.uniformMatrix4fv(mesh.at('vp'), false, viewProj); gl.uniform3fv(mesh.at('eye'), eye); gl.uniform1f(mesh.at('mirror'), mirror);
      for (const s of solids) {
        if (!s.n || (mirror < 0 && !s.wet)) continue;
        gl.bindVertexArray(s.vao);
        if (mirror < 0 || !s.wet) { gl.bindBuffer(gl.ARRAY_BUFFER, s.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.data, 0, s.n * 16); }
        gl.drawArraysInstanced(gl.TRIANGLES, 0, s.verts, s.n);
      }
    };
    const softly = (mirror) => {
      use(soft);
      gl.uniformMatrix4fv(soft.at('vp'), false, viewProj); gl.uniform3fv(soft.at('right'), right); gl.uniform3fv(soft.at('up'), up); gl.uniform1f(soft.at('mirror'), mirror);
      gl.bindVertexArray(softVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    };
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    // First everything upside down and broken in the water, then the things themselves.
    hard(-1); softly(-1);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    hard(1);
    gl.enable(gl.BLEND); gl.depthMask(false);
    softly(1);
    gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
    gl.useProgram(shade.p); gl.uniform2f(shade.at('res'), canvas.width, canvas.height);
    gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true); gl.bindVertexArray(null);
  }
  // Phones draw fewer points than they show, to keep the water and fire moving smoothly.
  return { draw, maxRatio: 1.5, counts: () => ({ soft: soften.count, ships: sets.tower.n + sets.covered.n + sets.fireship.n, men: sets.men.n + sets.menFar.n + sets.horses.n + sets.horsesFar.n }) };
}
