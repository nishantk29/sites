// The painter: a sky, flat-coloured shapes that lamps can light, and the glow round every lamp. Lamps are first drawn small
// into a map of light, and the shapes then read that map, so a hundred lamps cost the same as one.
import { Mesh } from './mesh.js';

const SKY_V = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const SKY_F = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform vec3 d0, d1, d2, n0, n1, n2; uniform float night, wide, flash, t; uniform vec2 sun, moon; uniform float base;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  float y = clamp((uv.y - base) / (1. - base), 0., 1.);
  vec3 a = mix(d0, n0, night), b = mix(d1, n1, night), c = mix(d2, n2, night);
  vec3 k = y < .42 ? mix(a, b, smoothstep(0., .42, y)) : mix(b, c, smoothstep(.42, 1., y));
  vec2 q = vec2(uv.x * wide, uv.y);
  float s = distance(q, vec2(sun.x * wide, sun.y));
  float day = 1. - smoothstep(.45, .8, night);
  k += vec3(.36, .17, .05) * exp(-s * 4.) * day;
  k = mix(k, vec3(1., .91, .72), smoothstep(.0735, .0715, s) * day);
  float m = distance(q, vec2(moon.x * wide, moon.y)), up = smoothstep(.45, .8, night);
  k += vec3(.10, .13, .2) * exp(-m * 5.) * up;
  float disc = smoothstep(.0415, .0400, m) * (1. - smoothstep(.0400, .0385, distance(q, vec2(moon.x * wide + .017, moon.y + .009))));
  k = mix(k, vec3(.95, .94, .87), disc * up);
  vec2 g = q * 46., f = fract(g) - .5; float r = h(floor(g));
  vec2 j = vec2(h(floor(g) + 3.1), h(floor(g) + 7.7)) * .6 - .3;
  float star = step(.86, r) * smoothstep(.075 * (r - .5) * 2., 0., length(f - j)) * (.6 + .4 * sin(t * (1. + r * 2.) + r * 40.));
  k += star * smoothstep(.5, 1., night) * smoothstep(.3, .8, y) * .8;
  k += flash * vec3(.20, .24, .34);
  o = vec4(k, 1.);
}`;
const SHAPE_V = `#version 300 es
in vec2 p; in vec4 day; in vec4 dark; in vec2 x;
uniform vec4 view; uniform vec2 par; uniform float night, t, reach; out vec4 c; out vec2 uv; out float lit; out float on;
void main(){
  vec2 q = p; q.x += (sin(t * 1.5 + p.x * .013 + p.y * .01) + .45 * sin(t * 3.7 + p.x * .05)) * x.x;
  vec2 s = (q - par) * view.xy + view.zw;
  c = vec4(mix(day.rgb, dark.rgb, night), day.a); lit = dark.a;
  on = x.y > 0. ? smoothstep(x.y, x.y + 90., reach) : 0.;
  uv = s * .5 + .5; gl_Position = vec4(s, 0., 1.);
}`;
const SHAPE_F = `#version 300 es
precision mediump float; in vec4 c; in vec2 uv; in float lit; in float on; out vec4 o; uniform sampler2D light; uniform float take, flash;
void main(){
  vec3 l = texture(light, uv).rgb * lit * take;
  vec3 k = mix(c.rgb, vec3(1., .80, .46), on);
  k = k * (1. + l * 2.1) + l * .085 + flash * lit * vec3(.13, .16, .24);
  o = vec4(k * c.a, c.a);
}`;
const GLOW_V = `#version 300 es
in vec2 p; in vec2 q; in vec4 k; uniform vec4 view; uniform vec2 par; out vec2 u; out vec4 c;
void main(){ u = q; c = k; gl_Position = vec4((p - par) * view.xy + view.zw, 0., 1.); }`;
const GLOW_F = `#version 300 es
precision mediump float; in vec2 u; in vec4 c; out vec4 o;
void main(){ float d = max(0., 1. - length(u)); o = vec4(c.rgb * c.a * d * d, 0.); }`;

function program(gl, vs, fs, names) {
  const p = gl.createProgram();
  for (const [kind, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  names.forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
  return { p, u };
}

// Glows are gathered as squares: x, y, corner u, corner v, r, g, b, strength.
export class Glows {
  constructor() { this.a = new Float32Array(8 * 6 * 256); this.n = 0; }
  clear() { this.n = 0; }
  add(x, y, r, [cr, cg, cb], k, ry = r) {
    if ((this.n + 6) * 8 > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; }
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) this.a.set([x + u * r, y + v * ry, u, v, cr, cg, cb, k], this.n++ * 8);
  }
}

export function painter(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sky = program(gl, SKY_V, SKY_F, ['p']), shape = program(gl, SHAPE_V, SHAPE_F, ['p', 'day', 'dark', 'x']), glow = program(gl, GLOW_V, GLOW_F, ['p', 'q', 'k']);
  const full = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, full); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loose = gl.createBuffer(), sparks = gl.createBuffer();
  const tex = gl.createTexture(), fbo = gl.createFramebuffer();
  let lw = 0, lh = 0, W = 1, H = 1;
  const attr = (list, stride) => { let i = 0; for (; i < list.length; i++) { const [n, type, norm, off] = list[i]; gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, stride, off); } for (; i < 4; i++) gl.disableVertexAttribArray(i); };
  const shapeAttrs = () => attr([[2, gl.FLOAT, false, 0], [4, gl.UNSIGNED_BYTE, true, 8], [4, gl.UNSIGNED_BYTE, true, 12], [2, gl.FLOAT, false, 16]], Mesh.STRIDE);
  let cam = { sx: 1, sy: -1, x: 0, y: 0, k: 1 }, world = { night: 0, t: 0, reach: 0, flash: 0 };
  // par 1 moves with the ground, 0 stays with the sky
  const place = (u, par) => { gl.uniform4f(u.view, cam.sx, cam.sy, cam.ox || 0, cam.oy || 0); gl.uniform2f(u.par, cam.x * par, cam.y * (par === 1 ? 1 : par * 0.6)); };
  const pour = (list, buf, par) => {
    if (!list.n) return;
    gl.useProgram(glow.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, list.a.subarray(0, list.n * 8), gl.DYNAMIC_DRAW);
    attr([[2, gl.FLOAT, false, 0], [2, gl.FLOAT, false, 8], [4, gl.FLOAT, false, 16]], 32);
    gl.blendFunc(gl.ONE, gl.ONE); place(glow.u, par); gl.drawArrays(gl.TRIANGLES, 0, list.n);
  };
  gl.enable(gl.BLEND);
  return {
    gl,
    size(w, h) {
      canvas.width = W = w; canvas.height = H = h; lw = Math.max(8, w >> 3); lh = Math.max(8, h >> 3);
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, lw, lh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    // A shape that never changes is sent to the graphics chip once.
    keep(mesh) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(mesh.buf, 0, mesh.count * Mesh.STRIDE), gl.STATIC_DRAW); return { b, count: mesh.count }; },
    drop(kept) { gl.deleteBuffer(kept.b); },
    // cam.x, cam.y is the middle of the picture in the world, k the size of one unit in canvas pixels
    look(c, w) { cam = { ...c, sx: 2 * c.k / W, sy: -2 * c.k / H }; world = w; },
    lights(list) { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, lw, lh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); pour(list, sparks, 1); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); },
    sky(s) {
      gl.useProgram(sky.p); gl.bindBuffer(gl.ARRAY_BUFFER, full); attr([[2, gl.FLOAT, false, 0]], 8); gl.blendFunc(gl.ONE, gl.ZERO);
      for (const k of ['d0', 'd1', 'd2', 'n0', 'n1', 'n2']) gl.uniform3fv(sky.u[k], s[k]);
      gl.uniform1f(sky.u.night, world.night); gl.uniform1f(sky.u.wide, W / H); gl.uniform1f(sky.u.flash, world.flash); gl.uniform1f(sky.u.t, world.t); gl.uniform1f(sky.u.base, s.base);
      gl.uniform2fv(sky.u.sun, s.sun); gl.uniform2fv(sky.u.moon, s.moon); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    shapes(what, par = 1, take = 1) {
      gl.useProgram(shape.p);
      if (what instanceof Mesh) { gl.bindBuffer(gl.ARRAY_BUFFER, loose); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(what.buf, 0, what.count * Mesh.STRIDE), gl.DYNAMIC_DRAW); } else gl.bindBuffer(gl.ARRAY_BUFFER, what.b);
      shapeAttrs(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); place(shape.u, par);
      gl.uniform1f(shape.u.night, world.night); gl.uniform1f(shape.u.t, world.t); gl.uniform1f(shape.u.reach, world.reach); gl.uniform1f(shape.u.take, take); gl.uniform1f(shape.u.flash, world.flash);
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.drawArrays(gl.TRIANGLES, 0, what.count);
    },
    glows(list) { pour(list, sparks, 1); },
  };
}
