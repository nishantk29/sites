// Cannae's art: a Roman floor mosaic that has come to life. The floor lies flat in a room of a villa, with its border,
// river and lettering, and out of it stand men and horses made of the same small stones. This file draws: the floor and
// room, then every figure the host and the scenes ask for, each with a long shadow away from the window.
import { MAN_V } from './limbs.js';
import { FOLK } from './folk.js';
import { PROPS } from './props.js';
import { EDGE, FLOOR_F, FLOOR_V, STONE_F, WALL_F, WALL_V, paintFloor } from './ground.js';
import { makeHost, worn } from './host.js';
import { makeScenes } from './scenes.js';
import { STRIDE, SUN } from './stones.js';

export { FIELD, HILL_AT, riverX } from './ground.js';
const PER = 16, ROOM = 215, HIGH = 120, UNSHADED = ['chip', 'javelin', 'bird', 'tuft', 'poppy'];

export function create(canvas, army) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, stencil: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const at = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); at[n] = gl.getUniformLocation(p, n); }
    return { p, at };
  };
  const floor = program(FLOOR_V, FLOOR_F), wall = program(WALL_V, WALL_F), stone = program(MAN_V, STONE_F);
  if (!floor || !wall || !stone) return null;

  // ---- The painted floor. The lettering needs the page's Roman capitals, so it is painted again when they arrive. ----
  const small = Math.min(screen.width, screen.height) < 600, detail = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), small ? 1536 : 2048), paint = gl.createTexture();
  const lay = (letters) => { gl.bindTexture(gl.TEXTURE_2D, paint); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paintFloor(detail, letters)); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
  const face = '700 40px Cinzel', fonts = document.fonts;
  lay(false);
  if (fonts) fonts.load(face).then(() => { if (fonts.check(face)) { lay(true); scene.onchange?.(); } }, () => {});

  const flat = (data, sizes) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); const all = sizes.reduce((a, b) => a + b, 0); let o = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, all * 4, o * 4); o += n; }); return { vao, count: data.length / all }; };
  const F = 900, floorVao = flat([-F, -F, F, -F, -F, F, -F, F, F, -F, F, F], [2]);
  const walls = []; for (const [a, b] of [[[-ROOM, -ROOM], [ROOM, -ROOM]], [[ROOM, -ROOM], [ROOM, ROOM]], [[ROOM, ROOM], [-ROOM, ROOM]], [[-ROOM, ROOM], [-ROOM, -ROOM]]]) { const q = [[a, 0, 0], [b, 0, 2 * ROOM], [b, HIGH, 2 * ROOM], [a, HIGH, 0]]; for (const j of [0, 1, 2, 0, 2, 3]) walls.push(q[j][0][0], q[j][1], q[j][0][1], q[j][2], q[j][1]); }
  const wallVao = flat(walls, [3, 2]);

  // A batch is one mesh drawn many times.
  const batch = (mesh, shade = true, shared = null) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.v), gl.STATIC_DRAW);
    for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, STRIDE * 4, i * 12); }
    const buffer = shared || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); // a shadow is drawn from the same list of men as the men are
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(5 + i); gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, PER * 4, i * 16); gl.vertexAttribDivisor(5 + i, 1); }
    return { vao, buffer, count: mesh.count, data: new Float32Array(PER * 64), n: 0, shade };
  };
  // Each figure has a fine drawing for near and a plain one, with the same limbs, for far off and for every shadow.
  const kit = {};
  for (const [k, m] of Object.entries(FOLK)) { const all = m.map((one) => batch(one)); if (all[1]) all[0].shadow = batch(m[1], true, all[0].buffer); kit[k] = all; }
  for (const [k, m] of Object.entries(PROPS)) kit[k] = [batch(m, !UNSHADED.includes(k))];
  const batches = Object.values(kit).flat();

  let view = null, wideness = 1, tallness = 340, sent = 0;
  // Whether a thing can reach the picture, and how near it is: things off to one side are never sent.
  const near = (x, y, z, room) => {
    const m = view, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < 1) return 0;
    const r = room * 3.8 + 0.4;
    return Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]) < w + r * wideness && Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13]) < w + r ? w : 0;
  };
  const cast = {
    put(name, x, y, z, turn, size, what, beat, gait, a, fall, c, own) {
      const w = near(x, y + size * 0.5, z, size * 1.6); if (!w) return;
      // The plain drawing serves far figures and the fallen, who lie grey and need no fine work.
      const [fine, plain] = kit[name], b = plain && (fall !== 0 || (size * tallness * 1.74) / w < Math.max(34, tallness * 0.085)) ? plain : fine;
      if ((b.n + 1) * PER > b.data.length) { const d = new Float32Array(b.data.length * 2); d.set(b.data); b.data = d; }
      const d = b.data; let o = b.n++ * PER;
      d[o++] = x; d[o++] = y; d[o++] = z; d[o++] = turn; d[o++] = size; d[o++] = what; d[o++] = beat % 6283.1853; d[o++] = gait; d[o++] = a[0]; d[o++] = a[1]; d[o++] = a[2]; d[o++] = fall; d[o++] = c[0]; d[o++] = c[1]; d[o++] = c[2]; d[o] = own;
    },
  };
  const host = makeHost(army, cast), scenes = makeScenes(army, cast), bare = new Float32Array(56);

  function draw({ t, clock, viewProj, eye }) {
    if (gl.isContextLost()) return;
    view = viewProj; wideness = canvas.height / canvas.width; tallness = canvas.clientHeight || 340;
    for (const b of batches) b.n = 0;
    scenes(t, clock, host.people(t, clock)); worn(army, t, bare);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true); gl.stencilMask(255);
    gl.clearColor(0.2, 0.13, 0.1, 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);

    gl.useProgram(wall.p); gl.uniformMatrix4fv(wall.at.uView, false, viewProj); gl.bindVertexArray(wallVao.vao); gl.drawArrays(gl.TRIANGLES, 0, wallVao.count);
    gl.useProgram(floor.p); gl.uniformMatrix4fv(floor.at.uView, false, viewProj); gl.uniform3fv(floor.at.uEye, eye); gl.uniform3fv(floor.at.uSun, SUN); gl.uniform1f(floor.at.uClock, clock); gl.uniform4fv(floor.at.uWorn, bare);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, paint); gl.uniform1i(floor.at.uPaint, 0);
    gl.bindVertexArray(floorVao.vao); gl.drawArrays(gl.TRIANGLES, 0, 6);

    gl.useProgram(stone.p); gl.uniformMatrix4fv(stone.at.uView, false, viewProj); gl.uniform3fv(stone.at.uEye, eye); gl.uniform3fv(stone.at.uSun, SUN); gl.uniform3fv(stone.at.uLight, SUN); gl.uniform1f(stone.at.uClock, clock);
    sent = 0;
    for (const b of batches) if (b.n) { gl.bindBuffer(gl.ARRAY_BUFFER, b.buffer); gl.bufferData(gl.ARRAY_BUFFER, b.data.subarray(0, b.n * PER), gl.DYNAMIC_DRAW); }
    const each = (flat_) => { gl.uniform1f(stone.at.uFlat, flat_); for (const b of batches) if (b.n && (!flat_ || b.shade)) { const m = (flat_ && b.shadow) || b; gl.bindVertexArray(m.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.count, b.n); sent += m.count * b.n; } };
    // Shadows first: each spot of the floor is darkened once, however many shadows cross it.
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false);
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -40);
    each(1);
    gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true);
    each(0);
    scene.corners = sent;
  }
  const scene = { draw, corners: 0 };
  return scene;
}
