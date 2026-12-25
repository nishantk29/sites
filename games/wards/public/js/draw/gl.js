// The painter. One lamp above casts real shadows: the lock is drawn once from the lamp's side into a map of depths, and
// then for real, asking that map what the lamp can see. Enamel, brushed brass, engine turning and water are worked out
// for each point from where it lies on its surface, so they stay sharp at any size and nothing has to be downloaded.
import { STRIDE } from './shape.js';

const COMMON = `
uniform vec3 at, sun, sunCol, sky, low, deep, lampCol[8]; uniform vec4 lampAt[8], hall; uniform vec3 inlay; uniform vec2 rim; uniform float time;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
// the workshop a lock is lying in: a tall window, a long lamp and a dark bench
vec3 shop(vec3 d){ vec3 c = mix(low, sky, smoothstep(-.4, .9, d.y)); float up = step(0., d.y);
  float win = smoothstep(.34, .22, abs(d.x + .42)) * smoothstep(.46, .30, abs(d.z + .38)) * (.75 + .25 * step(.035, abs(d.x + .42))); float tube = smoothstep(.16, .06, abs(d.z - .30 + d.x * .25)) * smoothstep(.95, .4, abs(d.x));
  return c + (sunCol * .85 * win + sky * 1.1 * tube) * up; }
vec3 tone(vec3 c){ c = max(c, 0.); c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(.4545)); }`;
const V = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec4 n; layout(location=2) in vec4 c; layout(location=3) in vec2 u;
uniform mat4 eye, m, shade; uniform vec4 tint; out vec3 w, q; out vec4 k, sh; out vec2 uv; flat out float gloss;
void main(){ vec4 a = m * vec4(p, 1.); w = a.xyz; q = mat3(m) * n.xyz; vec3 l = pow(c.rgb, vec3(2.2)); k = vec4(mix(l, tint.rgb, tint.a), c.a * 255.); uv = u; gloss = n.w * 127. / 100.; sh = shade * vec4(w + normalize(q) * .03, 1.); gl_Position = eye * a; }`;
const F = `#version 300 es
precision highp float; precision highp sampler2DShadow; in vec3 w, q; in vec4 k, sh; in vec2 uv; flat in float gloss; out vec4 o; uniform sampler2DShadow map; uniform sampler2D sheet; uniform float glow, alpha, texel, soft; ${COMMON}
float lines(float x, float a){ float f = fwidth(x), d = abs(fract(x - .5) - .5); return (1. - smoothstep(a, a + f * 1.2, d)) * clamp(a * 2.5 / max(f, 1e-4), 0., 1.); }
void main(){
  if (k.a > 15.5) { float a = 1. - dot(uv, uv); o = vec4(0., 0., 0., a * a * alpha); return; }
  if (k.a > 8.5 && k.a < 9.5) { float a = (1. - abs(uv.x)); a = (a * a * .75 + .25 * smoothstep(.75, .95, a)) * alpha * (.9 + .1 * sin(uv.y * 9. - time * 7.)); o = vec4(k.rgb * a, a * .15); return; }
  vec3 n = normalize(q), v = normalize(at - w), base = k.rgb, extra = vec3(0.); if (dot(n, v) < 0.) n = -n; float g = gloss, met = 0.; int made = int(k.a + .5); float flat_ = smoothstep(.9, 1., n.y);
  if (made == 1) { // enamel over an engraved plate, with a thin wire let in round every square
    vec2 c = uv - hall.xy; bool room = abs(c.x) < hall.z && abs(c.y) < hall.w; float r = length(c), a = atan(c.y, c.x); vec2 t = fract(uv - .5) - .5;
    float cut = room ? sin(r * 17. + sin(a * 24.) * 1.9) : sin((uv.x + sin(uv.y * 6.2832) * .07) * 44.) * sin((uv.y + sin(uv.x * 6.2832) * .07) * 44.); float fine = clamp(1.3 - fwidth(room ? r * 17. : uv.x * 44.) * .55, 0., 1.);
    base *= .92 + .16 * vn(uv * .7) + cut * .10 * fine; n = normalize(n + vec3(cut * .05 * fine, 0., cut * .035 * fine));
    float wire = room ? max(lines(r / 1.5, .012), smoothstep(.03, .01, abs(max(abs(c.x) - hall.z, abs(c.y) - hall.w) + .22))) : max(lines(uv.x - .5, .013), lines(uv.y - .5, .013)) * .55; wire = max(wire, room ? 0. : smoothstep(.055, .035, length(t)) * .7);
    base = mix(base, inlay, wire * .8); met = wire * .75; g = .85; }
  else if (made == 2) { float s = vn(vec2(uv.x * 3., uv.y * 90.)) - .5; n = normalize(n + vec3(0., 0., s * .22) * flat_); base *= .92 + s * .22; met = 1.; g = .7; }
  else if (made == 3) { // engine turning: rows of small overlapping circles, the way a watch plate is finished
    vec2 p = uv * 3.4; p.x += mod(floor(p.y), 2.) * .5; vec2 i = floor(p), d = fract(p) - .5; float f = clamp(1.5 - fwidth(p.x) * 5., 0., 1.), r = length(d), a = atan(d.y, d.x), wedge = pow(abs(cos(a - .9 + i.x * .13 + i.y * .21)), 3.); base *= .58 + (.62 * wedge * smoothstep(.62, .1, r) + .07 * sin(r * 70.)) * f + .22 * (1. - f); base *= 1. - .30 * f * smoothstep(.44, .52, r); n = normalize(n + vec3(d.x, 0., d.y) * .05 * f); vec2 t = abs(fract(uv - .5) - .5); base *= 1. - .45 * smoothstep(.022, .0, min(t.x, t.y)); met = 1.; g = .7; }
  else if (made == 4) { met = 1.; g = max(g, .55); }
  else if (made == 5) extra += base * glow;
  else if (made == 6) { // still water: a thin bright net of light that drifts and never closes up
    vec2 q = uv * .9 + .35 * vec2(vn(uv * .8 + time * .12), vn(uv * .8 + 9. - time * .1)); float a = vn(q * 1.6 + time * .10), b = vn(q * 1.6 + 5. - time * .08), net = pow(1. - abs(a - b), 14.);
    n = normalize(vec3((a - .5) * .03, 1., (b - .5) * .03)); base *= .62 + .2 * a; extra += base * net * .55; g = 1.; }
  else if (made == 7) { float s = vn(vec2(uv.x * 2.2, uv.y * 26.)); base *= .72 + .5 * s; g = .5; }
  else if (made == 8) base *= .93 + .14 * vn(uv * 40.);
  else if (made == 10) { // a floor that carries you: arrows run along it, uv.y the way it goes
    vec2 p = vec2(abs(uv.x), fract(uv.y - time * glow)); float d = abs(p.y - .62 + p.x * .75), f = fwidth(uv.y) * 1.2; float arrow = (1. - smoothstep(.10, .10 + f, d)) * step(p.x, .32); base = mix(base * .45, vec3(.95, .62, .16), arrow); extra += vec3(.95, .55, .12) * arrow * .25; met = .5 * (1. - arrow); }
  else if (made == 11) { float s = texture(sheet, uv).r; if (alpha < 2. && s < .5) discard; g = .3; extra += base * glow; }
  else if (made == 12) { g = 1.1; base *= .94 + .12 * vn(w.xz * 2. + w.y); }
  float d = dot(n, sun), light = 0.;
  if (d > 0.) { vec3 s = sh.xyz / sh.w; if (s.x > 0. && s.x < 1. && s.y > 0. && s.y < 1. && s.z < 1.) { if (soft > .5) { for (int i = 0; i < 5; i++) { vec2 j = i == 0 ? vec2(0) : i == 1 ? vec2(1.6, .7) : i == 2 ? vec2(-.7, 1.6) : i == 3 ? vec2(-1.6, -.7) : vec2(.7, -1.6); light += texture(map, vec3(s.xy + j * texel, s.z - .0012)); } light /= 5.; } else light = texture(map, vec3(s.xy, s.z - .0012)); } else light = 1.; }
  vec3 amb = mix(low, sky, n.y * .5 + .5), c = base * (amb + sunCol * max(0., d) * light), shine = vec3(0.); float pw = mix(14., 180., clamp(g, 0., 1.));
  for (int i = 0; i < 8; i++) { float r = lampAt[i].w; if (r <= 0.) continue; vec3 e = lampAt[i].xyz - w; float z = dot(e, e) / (r * r); if (z > 1.) continue; float a = (1. - z) * (1. - z); vec3 l = normalize(e); c += base * lampCol[i] * a * (.12 + max(0., dot(n, l))); shine += lampCol[i] * a * pow(max(0., dot(n, normalize(l + v))), pw * .5); }
  vec3 hv = normalize(sun + v); float sp = pow(max(0., dot(n, hv)), pw) * light, fr = pow(1. - max(0., dot(n, v)), 4.); vec3 rf = reflect(-v, n), env = shop(rf);
  if (met > 0.) c = mix(c, base * (env * 1.15 + amb * .45 + sunCol * max(0., d) * light * .55) + base * shine * .8, met);
  c += sunCol * sp * g * mix(vec3(.45), base * 1.8, met) + env * (fr * .5 + .035) * g * (1. - met) + shine * g * .5 * (1. - met);
  if (made == 6) c = mix(c, env, .25 + .5 * fr);
  c += extra + base * (made == 5 || made == 10 || made == 11 ? 0. : glow);
  c = mix(c, deep, clamp(-(w.y + .25) * .30, 0., .93));
  vec2 e = gl_FragCoord.xy * rim * 2. - 1.; c *= 1. - .42 * smoothstep(.5, 1.7, dot(e, e));
  o = vec4(tone(c), 1.); if (made == 6) o = vec4(o.rgb * alpha, alpha);
}`;
const DV = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 shade, m; void main(){ vec4 a = shade * m * vec4(p, 1.); gl_Position = vec4(a.xyz * 2. - a.w, a.w); }`;
const DF = `#version 300 es
precision lowp float; void main(){}`;
const PV = `#version 300 es
layout(location=0) in vec4 p; layout(location=1) in vec4 c; uniform mat4 eye; uniform float px; out vec4 k; void main(){ k = c; gl_Position = eye * vec4(p.xyz, 1.); gl_PointSize = clamp(p.w * px / gl_Position.w, 1., 400.); }`;
const PF = `#version 300 es
precision mediump float; in vec4 k; out vec4 o; uniform float solid; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float d = max(0., 1. - dot(q, q)); if (solid > .5) { float a = smoothstep(0., .8, d) * k.a; o = vec4(k.rgb * a, a); } else o = vec4(k.rgb * d * d * k.a, 0.); }`;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [kind, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
  return { p, u };
}
const ONE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), NOTINT = [0, 0, 0, 0];

// letters: a canvas with the sheet of letters and marks on it
export function painter(canvas, letters) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const solid = program(gl, V, F), depth = program(gl, DV, DF), point = program(gl, PV, PF);
  let W = 1, H = 1, side = 0, soft = 1;
  const map = gl.createTexture(), sheet = gl.createTexture(), fbo = gl.createFramebuffer(), dots = gl.createVertexArray(), dotsB = gl.createBuffer(), loose = array(null, gl.DYNAMIC_DRAW);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sheet); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, letters); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.bindVertexArray(dots); gl.bindBuffer(gl.ARRAY_BUFFER, dotsB); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); }
  gl.bindVertexArray(null);
  function array(shape, use) {
    const a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (shape) gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(shape.buf, 0, shape.n * STRIDE), use);
    for (const [i, n, type, norm, off] of [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [2, 4, gl.UNSIGNED_BYTE, true, 16], [3, 2, gl.FLOAT, false, 20]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, STRIDE, off); }
    gl.bindVertexArray(null); return { a, b, n: shape ? shape.n : 0 };
  }
  // the shadow map: sharper on machines that can take it
  function shadows(n, fine = true) {
    soft = fine ? 1 : 0; if (n === side) return; side = n; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, map); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, n, n, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function paint(u, q) { gl.uniformMatrix4fv(u.m, false, q.m || ONE); gl.uniform4fv(u.tint, q.tint || NOTINT); gl.uniform1f(u.glow, q.glow ?? 0); gl.uniform1f(u.alpha, q.alpha ?? 1); gl.bindVertexArray(q.f.a); gl.drawArrays(gl.TRIANGLES, 0, q.f.n); }
  shadows(1024);
  return {
    gl, shadows,
    size(w, h) { canvas.width = W = w; canvas.height = H = h; },
    keep: (shape) => array(shape, gl.STATIC_DRAW),
    // a shape made afresh for every picture
    pour(shape) { gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, loose.b); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(shape.buf, 0, shape.n * STRIDE), gl.DYNAMIC_DRAW); loose.n = shape.n; return loose; },
    drop(f) { gl.deleteVertexArray(f.a); gl.deleteBuffer(f.b); },
    // q: { eye, shade, list, clear (see-through things), dots, puffs, zoom, and everything COMMON asks for }
    draw(q) {
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, side, side); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.u.shade, false, q.shade); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.8, 4);
      for (const x of q.list) if (!x.flat) { gl.uniformMatrix4fv(depth.u.m, false, x.m || ONE); gl.bindVertexArray(x.f.a); gl.drawArrays(gl.TRIANGLES, 0, x.f.n); }
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(...q.back, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const u = solid.u; gl.useProgram(solid.p); for (const k of ['at', 'sun', 'sunCol', 'sky', 'low', 'deep', 'lampCol', 'inlay']) gl.uniform3fv(u[k], q[k]); gl.uniform4fv(u.lampAt, q.lampAt); gl.uniform4fv(u.hall, q.hall); gl.uniform1f(u.time, q.time); gl.uniform2f(u.rim, 1 / W, 1 / H);
      gl.uniformMatrix4fv(u.eye, false, q.eye); gl.uniformMatrix4fv(u.shade, false, q.shade); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, map); gl.uniform1i(u.map, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sheet); gl.uniform1i(u.sheet, 1); gl.uniform1f(u.texel, 1 / side); gl.uniform1f(u.soft, soft);
      for (const x of q.list) paint(u, x);
      gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (const x of q.clear) paint(u, x);
      gl.useProgram(point.p); gl.uniformMatrix4fv(point.u.eye, false, q.eye); gl.uniform1f(point.u.px, H * q.zoom); gl.bindVertexArray(dots); gl.bindBuffer(gl.ARRAY_BUFFER, dotsB);
      for (const [list, thick] of [[q.puffs, 1], [q.dots, 0]]) if (list.length) { gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW); gl.uniform1f(point.u.solid, thick); if (thick) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, list.length / 8); }
      gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    },
  };
}
