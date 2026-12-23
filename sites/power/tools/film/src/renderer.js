import { BufferGeometry, BufferAttribute } from 'three';
import { MeshBVH, SAH } from 'three-mesh-bvh';
import * as S from './shaders.js';
import { buildScene } from './scene.js';
import { Flow } from './flow.js';
import { camera, state, angle, FPS } from './shots.js';

const TW = 4096;
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => a.map((v, i) => v - b[i]);
const KEYDIR = norm([-0.42, 0.72, 0.62]), SUNDIR = norm([0.60, 0.17, -0.74]);
const oct = (x, y, z) => { const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let a = x / l, b = y / l; if (z < 0) { const c = (1 - Math.abs(b)) * (a >= 0 ? 1 : -1), d = (1 - Math.abs(a)) * (b >= 0 ? 1 : -1); a = c; b = d; } return Math.round((a * 0.5 + 0.5) * 511) * 512 + Math.round((b * 0.5 + 0.5) * 511); };

export class Renderer {
  constructor(canvas, w, h) {
    this.w = w; this.h = h; canvas.width = w; canvas.height = h;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    for (const e of ['EXT_color_buffer_float', 'EXT_float_blend', 'OES_texture_float_linear']) if (!gl.getExtension(e)) throw new Error('needs ' + e);
    this.scene = buildScene(); this.flow = new Flow();
    this.prog = {}; for (const [k, v, f] of [['gb', S.GB_VS, S.GB_FS], ['trace', S.FULL_VS, S.TRACE_FS], ['flow', S.FLOW_VS, S.FLOW_FS], ['down', S.FULL_VS, S.DOWN_FS], ['up', S.FULL_VS, S.UP_FS], ['dn', S.FULL_VS, S.DENOISE_FS], ['post', S.FULL_VS, S.POST_FS]]) this.prog[k] = this.program(v, f, k);
    this.bodies = ['fix', 'rot', 'cov'].map((k) => this.body(this.scene[k])); this.packTrees();
    this.empty = gl.createVertexArray();
    this.tPos = this.tex(w, h, gl.RGBA32F); this.tNor = this.tex(w, h, gl.RGBA16F); const dep = this.dep = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, dep); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT32F, w, h);
    this.gb = this.fbo([this.tPos, this.tNor], dep); this.tAcc = this.tex(w, h, gl.RGBA32F, true); this.tAccN = this.tex(w, h, gl.RGBA32F); this.acc = this.fbo([this.tAcc, this.tAccN], dep); this.accC = this.fbo([this.tAcc], dep);
    this.tA = this.tex(w, h, gl.RGBA16F, true); this.fA = this.fbo([this.tA]); this.tB = this.tex(w, h, gl.RGBA16F, true); this.fB = this.fbo([this.tB]);
    this.mips = []; for (let i = 1, a = w, b = h; i <= 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); const t = this.tex(a, b, gl.RGBA16F, true), u = this.tex(a, b, gl.RGBA16F, true); this.mips.push({ a, b, t, f: this.fbo([t]), u, g: this.fbo([u]) }); }
    this.flowVao = gl.createVertexArray(); this.flowBuf = gl.createBuffer(); gl.bindVertexArray(this.flowVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.flowBuf); [[0, 3, 0], [1, 3, 12], [2, 4, 24], [3, 2, 40]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); }); gl.bindVertexArray(null);
  }
  program(v, f, name) { const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(name + ': ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ': ' + gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; }
  tex(w, h, f, lin) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h); const m = lin ? gl.LINEAR : gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, m); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, m); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
  fbo(ts, dep) { const gl = this.gl, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); ts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); if (dep) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dep); gl.drawBuffers(ts.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fbo'); return f; }
  body(d) { const gl = this.gl, vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 1, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, o); }); gl.bindVertexArray(null); return { vao, n: d.length / 7, d }; }
  packTrees() { // three trees end to end in two textures; see walk() in shaders.js for the layout
    const nodes = [], tris = []; this.roots = []; let nBase = 0, tBase = 0;
    for (const { d, n } of this.bodies) {
      const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = d[i * 7]; pos[i * 3 + 1] = d[i * 7 + 1]; pos[i * 3 + 2] = d[i * 7 + 2]; }
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); const idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i; g.setIndex(new BufferAttribute(idx, 1));
      const bvh = new MeshBVH(g, { strategy: SAH, maxLeafTris: 4 }), root = bvh._roots[0], f = new Float32Array(root), u = new Uint32Array(root), s = new Uint16Array(root), N = root.byteLength / 32, o = new Float32Array(N * 8);
      for (let i = 0; i < N; i++) { const k = i * 8; for (let c = 0; c < 3; c++) { o[k + c] = f[k + c]; o[k + 4 + c] = f[k + 3 + c]; } if (s[k * 2 + 15] === 0xffff) { o[k + 3] = -s[k * 2 + 14]; o[k + 7] = u[k + 6] + tBase; } else { o[k + 3] = u[k + 7]; o[k + 7] = u[k + 6] / 8 + nBase; } }
      const T = new Float32Array(n / 3 * 16); for (let t = 0; t < n / 3; t++) { const q = t * 16, V = [0, 1, 2].map((c) => idx[t * 3 + c] * 7), a = V[0]; for (let c = 0; c < 3; c++) { T[q + c] = d[a + c]; T[q + 4 + c] = d[V[1] + c] - d[a + c]; T[q + 8 + c] = d[V[2] + c] - d[a + c]; } for (let c = 0; c < 3; c++) T[q + c * 4 + 3] = oct(d[V[c] + 3], d[V[c] + 4], d[V[c] + 5]); T[q + 12] = d[a + 6]; }
      this.roots.push(nBase); nodes.push(o); tris.push(T); nBase += N; tBase += n / 3;
    }
    this.tNode = this.dataTex(nodes); this.tTri = this.dataTex(tris);
  }
  dataTex(parts) { const gl = this.gl, n = parts.reduce((a, p) => a + p.length, 0) / 4, H = Math.ceil(n / TW), a = new Float32Array(TW * H * 4); let o = 0; for (const p of parts) { a.set(p, o); o += p.length; } const t = this.tex(TW, H, gl.RGBA32F); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TW, H, gl.RGBA, gl.FLOAT, a); return t; }

  view(t, view, jx, jy, lx, ly) {
    const c = camera(t, view), asp = this.w / this.h, f = norm(sub(c.tgt, c.eye)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), D = c.focus || Math.hypot(...sub(c.tgt, c.eye)), th = Math.tan(c.fov * Math.PI / 360);
    const e = c.eye.map((v, i) => v + (r[i] * lx + u[i] * ly) * c.lens), ox = -lx * c.lens / D, oy = -ly * c.lens / D; // the lens moves, the focal plane stays put
    const Z = f.map((v, i) => v + r[i] * ox + u[i] * oy), X = r.map((v) => v * th * asp), Y = u.map((v) => v * th);
    const n = 0.08, F = 700, px = 1 / (th * asp), py = 1 / th, dx = jx / this.w * 2, dy = jy / this.h * 2; // P * V, with the lens shear and pixel jitter folded in
    const V = [r, u, f.map((v) => -v)].map((a) => [...a, -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2])]);
    const P = [[px, 0, ox * px + dx, 0], [0, py, oy * py + dy, 0], [0, 0, (F + n) / (n - F), 2 * F * n / (n - F)], [0, 0, -1, 0]]; const m = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += P[i][k] * (k < 3 ? V[k][j] : (j === 3 ? 1 : 0)); m[j * 4 + i] = s; }
    return { m, e, X, Y, Z };
  }
  set(p, o) { const gl = this.gl; for (const [k, v] of Object.entries(o)) { const l = p.u[k]; if (l === undefined || l === null) continue; if (v && v.tex) { gl.activeTexture(gl.TEXTURE0 + v.unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(l, v.unit); } else if (v instanceof Float32Array && v.length === 16) gl.uniformMatrix4fv(l, false, v); else if (v && v.i !== undefined) Array.isArray(v.i) ? gl.uniform3iv(l, v.i) : gl.uniform1i(l, v.i); else if (v && v.u !== undefined) gl.uniform1ui(l, v.u); else if (Array.isArray(v)) gl['uniform' + v.length + 'fv'](l, v); else gl.uniform1f(l, v); } }
  tri(f, w, h) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  // one film frame at time t: spp samples spread over the open shutter
  async frame(t, view, spp, { shutter = 0.9 / FPS, seed = Math.round(t * FPS), denoise = 1, expo = 1.0 } = {}) {
    const gl = this.gl, { w, h } = this, st = state(t); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, this.acc); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    this.flow.update(t + 20, st.front, st.flowAmp); gl.bindBuffer(gl.ARRAY_BUFFER, this.flowBuf); gl.bufferData(gl.ARRAY_BUFFER, this.flow.buf.subarray(0, this.flow.n * 12), gl.DYNAMIC_DRAW);
    let last;
    for (let s = 0; s < spp; s++) {
      const fr = (a) => (0.5 + (s + 1) * a) % 1, ts = t + (((s * 0.618034 + 0.31) % 1) - 0.5) * shutter, lr = Math.sqrt(fr(0.8191725)), la = fr(0.6710436) * Math.PI * 2;
      const jx = fr(0.7548777) - 0.5, jy = fr(0.5698403) - 0.5, v = last = this.view(ts, view, jx, jy, lr * Math.cos(la), lr * Math.sin(la)), a = angle(ts), S2 = state(ts), k = S2.cover, off = [0.0, 13 * k * k + 1.5 * k, 6.5 * k];
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.gb); gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.prog.gb.p); this.bodies.forEach((b, i) => { if (i === 2 && k > 0.995) return; this.set(this.prog.gb, { vp: v.m, ang: a, off: i === 2 ? off : [0, 0, 0], body: { i } }); gl.bindVertexArray(b.vao); gl.drawArrays(gl.TRIANGLES, 0, b.n); });
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(this.prog.trace.p);
      this.set(this.prog.trace, { gPos: { tex: this.tPos, unit: 0 }, gNor: { tex: this.tNor, unit: 1 }, tNode: { tex: this.tNode, unit: 2 }, tTri: { tex: this.tTri, unit: 3 }, roots: { i: this.roots }, nCov: { i: k > 0.995 ? 0 : 1 }, camP: v.e, camX: v.X, camY: v.Y, camZ: v.Z, res: [w, h], jit: [-jx, -jy], ang: a, time: ts, uHeat: S2.heat, uFlame: S2.flame, uPower: S2.power, uOpen: S2.open, uAir: S2.front, uWind: 1, covOff: off, samp: { i: s }, frame: { u: seed }, keyDir: KEYDIR, sunDir: SUNDIR });
      this.tri(this.acc, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, this.accC);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.useProgram(this.prog.flow.p); this.set(this.prog.flow, { vp: v.m, camP: v.e }); gl.bindVertexArray(this.flowVao); gl.drawArrays(gl.TRIANGLES, 0, this.flow.n);
      if (s % 8 === 7) { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); while (gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise((r) => setTimeout(r, 0)); gl.deleteSync(f); }
    }
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
    let src = this.tAcc, sc = 1 / spp; const pass = (p, o, f, W, H) => { gl.useProgram(this.prog[p].p); this.set(this.prog[p], o); this.tri(f, W, H); };
    for (let i = 0; i < 2 * denoise; i++) { const f = i % 2 ? this.fB : this.fA; pass('dn', { t: { tex: src, unit: 0 }, gN: { tex: this.tAccN, unit: 1 }, ns: 1 / spp, step_: 1 + i, scale: sc }, f, w, h); src = i % 2 ? this.tB : this.tA; sc = 1; }
    if (!denoise) { pass('down', { t: { tex: src, unit: 0 }, px: [1 / w, 1 / h], thr: 0, scale: sc }, this.fB, w, h); src = this.tB; }
    let p = src; this.mips.forEach((m, i) => { pass('down', { t: { tex: p, unit: 0 }, px: [1 / m.a, 1 / m.b], thr: i ? 0 : 0.8, scale: 1 }, m.f, m.a, m.b); p = m.t; });
    for (let i = this.mips.length - 2; i >= 0; i--) { const m = this.mips[i]; pass('up', { t: { tex: i === this.mips.length - 2 ? this.mips[i + 1].t : this.mips[i + 1].u, unit: 0 }, hi: { tex: m.t, unit: 1 }, px: [1 / m.a, 1 / m.b] }, m.g, m.a, m.b); }
    pass('post', { t: { tex: src, unit: 0 }, bl: { tex: this.mips[0].u, unit: 1 }, res: [w, h], expo, time: t, uHeat: st.heat, vig: 0.55, vp: last.m }, null, w, h);
  }
  pixels() { const gl = this.gl, a = new Uint8Array(this.w * this.h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, this.w, this.h, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; }
  project(p, t, view) { const { m } = this.view(t, view, 0, 0, 0, 0), q = [0, 1, 3].map((i) => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]); return [q[0] / q[2] * 0.5 + 0.5, 0.5 - q[1] / q[2] * 0.5, q[2]]; }
}
