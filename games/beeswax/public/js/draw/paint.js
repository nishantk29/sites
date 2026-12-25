// The painter for the museum: solid shapes, a stone floor that turns to a mirror tile by tile, and the glass on top.
// The room is drawn twice. First upside down and small, as the floor would see it, then for real, and the polished
// tiles read the first picture back. Light that never moves is worked out once per floor and kept as a small picture.
import { FLOATS } from './form.js';

const LIGHTS = `
uniform sampler2D light; uniform vec4 span; uniform vec4 lampAt[6]; uniform vec4 lampIs[6]; uniform vec4 lampTo[6]; uniform float gloom;
vec3 lit(vec3 w){
  vec3 l = texture(light, w.xz * span.xy + span.zw).rgb * 2. * gloom;
  for (int i = 0; i < 6; i++) {
    float r = lampAt[i].w; if (r <= 0.) continue;
    vec3 d = lampAt[i].xyz - w; float q = dot(d, d) / (r * r); if (q > 1.) continue;
    float a = (1. - q) * (1. - q);
    if (lampTo[i].w > 0.) { vec2 u = normalize(w.xz - lampAt[i].xz + 1e-4); a *= mix(1., smoothstep(.55, .95, dot(u, lampTo[i].xz)) * 1.25 + exp(-dot(d, d) * 1.6) * .8, lampTo[i].w); }
    l += lampIs[i].rgb * a;
  }
  return l;
}
vec3 tone(vec3 c){ c = max(c, 0.); c = c * (1. + c * .12) / (1. + c * .72); return pow(c, vec3(.4545)); }`;
const SOLID_V = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 c;
uniform mat4 eye, m; uniform float flip; uniform vec4 tint; out vec3 w, q; out vec4 k;
void main(){ vec4 a = m * vec4(p, 1.); w = a.xyz; q = mat3(m) * n; k = vec4(mix(c.rgb, tint.rgb, tint.a), c.a); a.y *= flip; gl_Position = eye * a; }`;
const SOLID_F = `#version 300 es
precision highp float; in vec3 w, q; in vec4 k; out vec4 o; uniform vec3 at; uniform float flip, glow; ${LIGHTS}
void main(){
  vec3 n = normalize(q), v = normalize(at * vec3(1., flip, 1.) - w), l = lit(w);
  vec3 key = normalize(vec3(-.45, .9, .55));
  float d = max(0., dot(n, key)), up = n.y * .5 + .5;
  vec3 base = k.rgb; if (n.y > .99 && k.a > .15 && k.a < .2) { vec2 g = w.xz * 26.; base *= .86 + .05 * sin(g.x) * sin(g.y) + .09 * sin((w.x + w.z) * 3.1) * sin((w.x - w.z) * 1.7); }
  vec3 c = base * l * (.30 + .38 * up + .62 * d);
  vec3 h = normalize(key + v); float s = pow(max(0., dot(n, h)), mix(10., 90., k.a));
  float f = pow(1. - max(0., dot(n, v)), 4.);
  if (k.a > .9) { vec3 r = reflect(-v, n); float e = smoothstep(-.1, .1, r.y) * .30 + smoothstep(.55, .62, r.y) * .55 + smoothstep(.2, .25, r.x) * smoothstep(.5, .45, r.x) * .35; c = k.rgb * l * (.22 + e * 1.5 + .35 * d); s *= 1.6; }
  c += l * (s * k.a * .75 + f * (.05 + k.a * .20)) * mix(vec3(1.), k.rgb, step(.9, k.a));
  c += k.rgb * glow;
  o = vec4(tone(c), 1.);
  if (flip < 0.) o.rgb *= exp(-w.y * .35);
}`;
const FLOOR_V = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 eye; out vec3 w; void main(){ w = p; gl_Position = eye * vec4(p, 1.); }`;
const FLOOR_F = `#version 300 es
precision highp float; in vec3 w; out vec4 o;
uniform sampler2D stone, shine, under; uniform vec3 at; uniform vec2 screen, grid; uniform float swap, wet; uniform vec4 dark[24]; uniform vec4 zone; uniform float zoneOn; uniform vec4 ring; ${LIGHTS}
void main(){
  vec4 st = texture(stone, w.xz / grid);
  vec2 cell = floor(w.xz), in1 = fract(w.xz);
  vec4 s4 = texelFetch(shine, ivec2(swap > .5 ? cell.yx : cell), 0);
  // the wipe: s4.r is how far across, s4.g which way it went, s4.b what was there before
  float way = floor(s4.g * 255. + .5); vec2 d = way < .5 ? vec2(1, 0) : way < 1.5 ? vec2(0, 1) : way < 2.5 ? vec2(-1, 0) : vec2(0, -1); if (swap > .5) d = d.yx;
  float across = dot(in1 - .5, d) + .5, side = abs(dot(in1 - .5, d.yx));
  float edge = smoothstep(.10, -.10, across - (s4.r * 1.3 - .15) + (st.a - .5) * .22 + side * side * .5 * (1. - s4.r));
  float sh = mix(s4.b, s4.a, edge);
  vec3 l = lit(w), v = normalize(at - w);
  float shade = 1.; for (int i = 0; i < 24; i++) { if (dark[i].z <= 0.) continue; vec2 q = (w.xz - dark[i].xy) / dark[i].z; shade *= 1. - dark[i].w * exp(-dot(q, q) * 2.2); }
  vec3 dusty = mix(vec3(dot(st.rgb, vec3(.3, .6, .1))), st.rgb, .22) * .24 + vec3(.075, .070, .062);
  dusty *= .86 + .28 * st.a;
  vec3 rich = st.rgb * st.rgb * .75 + st.rgb * .30;
  vec3 r = reflect(-v, vec3(0., 1., 0.));
  vec2 wob = (vec2(st.a, fract(st.a * 7.3)) - .5) * mix(.010, .0016, sh);
  vec2 uv = gl_FragCoord.xy / screen; uv.x += wob.x; uv.y += wob.y;
  vec4 u = texture(under, uv);
  if (sh < .9) { vec2 b = vec2(.006, .010) * (1.2 - sh); u = (u + texture(under, uv + b) + texture(under, uv - b) + texture(under, uv + b.yx * vec2(1., -1.)) + texture(under, uv - b.yx * vec2(1., -1.))) * .2; }
  // the skylight, straight up through the ceiling
  vec2 sky = w.xz + r.xz / max(.2, r.y) * 5.; vec2 g = abs(fract(sky / vec2(4.2, 3.1)) - .5);
  float pane = smoothstep(.40, .36, g.x) * smoothstep(.38, .33, g.y) * (1. - smoothstep(.02, .0, min(abs(g.x - .18), abs(g.y - .16))) * .7);
  vec3 above = (vec3(.24, .33, .48) * pane + vec3(.020, .024, .032)) * wet;
  float f = (.40 + .55 * pow(1. - max(0., v.y), 2.2)) * (1. - .45 * smoothstep(.2, .8, dot(rich, vec3(.4))));
  vec3 seen = mix(above, u.rgb * u.rgb * 1.5, u.a);
  vec3 dull3 = dusty * l * shade, shiny = rich * l * mix(1., shade, .8) * .92 + seen * f * sh;
  float line = smoothstep(.0, .035, min(min(in1.x, 1. - in1.x), min(in1.y, 1. - in1.y)));
  vec3 c = mix(dull3, shiny, smoothstep(0., .5, sh));
  c *= mix(.80, 1., line);
  c += edge * (1. - edge) * 4. * step(.01, s4.r) * step(s4.r, .99) * vec3(.10, .11, .12) * l;
  if (zoneOn > 0.) { vec2 q = max(zone.xy - w.xz, w.xz - zone.zw); float in2 = smoothstep(.25, -.25, max(q.x, q.y)); c *= 1. - in2 * zoneOn * .62; }
  if (ring.w > 0.) { float q = abs(length(w.xz - ring.xy) - ring.z); c += smoothstep(.16, .0, q) * ring.w * vec3(.9, .8, .5) * .4; }
  o = vec4(tone(c), 1.);
}`;
const GLASS_V = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 c; uniform mat4 eye, m; uniform float flip; out vec3 w, q; out vec4 k; void main(){ vec4 a = m * vec4(p, 1.); w = a.xyz; q = mat3(m) * n; k = c; a.y *= flip; gl_Position = eye * a; }`;
const GLASS_F = `#version 300 es
precision highp float; in vec3 w, q; in vec4 k; out vec4 o; uniform vec3 at; uniform float amount; void main(){ vec3 n = normalize(q), v = normalize(at - w); float f = pow(1. - abs(dot(n, v)), 2.); float s = smoothstep(.06, .0, abs(fract((w.x + w.y * 1.4 + w.z) * .9) - .5) - .07) * .16; float a = (.10 + .5 * f + s) * amount; o = vec4(k.rgb * a, a * .55); }`;
const SPARK_V = `#version 300 es
layout(location=0) in vec4 p; layout(location=1) in vec4 c; uniform mat4 eye; uniform float px; out vec4 k; void main(){ k = c; gl_Position = eye * vec4(p.xyz, 1.); gl_PointSize = p.w * px / gl_Position.w; }`;
const SPARK_F = `#version 300 es
precision mediump float; in vec4 k; out vec4 o; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float d = length(q); float star = max(0., 1. - d) ; star = star * star + .5 * max(0., .12 - abs(q.x)) / .12 * max(0., 1. - abs(q.y)) + .5 * max(0., .12 - abs(q.y)) / .12 * max(0., 1. - abs(q.x)); o = vec4(k.rgb * star * k.a, 0.); }`;
// The stone itself, painted once per floor. The last channel is a fine grain that ruffles the reflection.
const STONE_F = `#version 300 es
precision highp float; in vec3 w; out vec4 o; uniform vec3 a, b, c; uniform float kind, seed;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21) + seed); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p){ float s = 0., k = .5; for (int i = 0; i < 6; i++) { s += n(p) * k; p = mat2(1.6, 1.2, -1.2, 1.6) * p; k *= .5; } return s; }
float vein(vec2 p, float w1){ float q = fb(p * 1.3 + fb(p * 2.1) * 1.7); return smoothstep(w1, 0., abs(q - .5)); }
vec3 marble(vec2 p, vec3 base, vec3 v, float id){ p += id * 17.; vec3 m = base * (.86 + .28 * fb(p * 2.)); m = mix(m, v, vein(p * .9, .035) * .62 + vein(p * 2.3 + 4., .02) * .25); return m; }
void main(){
  vec2 p = w.xz; vec3 m; float grain = fb(p * 22.);
  if (kind < .5) { vec2 q = p * 2.; vec2 i = floor(q); float k = mod(i.x + i.y, 2.); m = marble(p, k > .5 ? a : b, k > .5 ? c : c * 1.5, h(i)); vec2 f = fract(q); m *= .75 + .25 * smoothstep(0., .03, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y))); }
  else if (kind < 1.5) { // boards laid in a zigzag
    float s = 5.; vec2 q = p * s; float len = 5.; vec2 i = floor(q); float r = mod(i.x - i.y, 2. * len); vec2 id, f; 
    if (r < len) { id = vec2(i.x - r, i.y); f = vec2((q.x - id.x) / len, fract(q.y)); } else { float r2 = mod(i.y - i.x - 1. + 20. * len, 2. * len); id = vec2(i.x + .5, i.y - r2); f = vec2((q.y - id.y) / len, fract(q.x)); }
    float t = h(id); vec2 g = vec2(f.x * 1.2 + t * 9., f.y * .35 + t * 5.); float ring1 = fb(vec2(g.x * 1.2, g.y * 9.)); m = mix(a, b, t * .75 + ring1 * .35); m = mix(m, c, smoothstep(.55, .75, fb(vec2(g.x * 3., g.y * 26.))) * .35);
    m *= .62 + .38 * smoothstep(0., .06, min(f.y, 1. - f.y)) * smoothstep(0., .014, min(f.x, 1. - f.x)); }
  else if (kind < 2.5) { vec2 i = floor(p); m = marble(p * .8, a, c, h(i) * .6); vec2 f = fract(p); vec2 g = min(f, 1. - f); float dia = g.x + g.y; m = mix(m, b * (.8 + .5 * grain), smoothstep(.155, .145, dia)); m *= .82 + .18 * smoothstep(0., .02, min(min(g.x, g.y) + step(dia, .15), abs(dia - .15) + step(.3, dia))); }
  else if (kind < 3.5) { // chips of stone set in cement
    m = a * (.9 + .2 * grain); for (int k = 0; k < 3; k++) { float s = 7. + 6. * float(k); vec2 q = p * s, i = floor(q); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 j = i + vec2(x, y); vec2 o2 = vec2(h(j + 3.), h(j + 9.)); float r = .18 + .26 * h(j + 5.), t = h(j + 7.); vec2 d2 = q - j - o2; float an = h(j) * 6.; d2 = mat2(cos(an), sin(an), -sin(an), cos(an)) * d2; float e = max(abs(d2.x) * 1.1, abs(d2.y) * .9 + abs(d2.x) * .5); m = mix(m, t < .45 ? b : t < .75 ? c : a * 1.7 + .05, smoothstep(r, r - .08, e)); } } }
  else if (kind < 4.5) { vec2 i = floor(p); float t = h(i); m = mix(a, b, .5 * t + .5 * fb(p * vec2(1.2, 5.) + t * 8.)); m *= .85 + .3 * fb(p * 9.); vec2 f = fract(p); float g = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)); m = mix(m, c, smoothstep(.012, .0, abs(g - .13)) * .55); m *= .7 + .3 * smoothstep(.0, .03, g); }
  else { m = a * (.65 + .7 * fb(p * 1.6)); m = mix(m, b, smoothstep(.5, .7, fb(p * 3. + 9.)) * .5); vec2 f = fract(p); m = mix(m, c, step(.93, max(f.x, f.y)) * .10); }
  o = vec4(pow(max(m, 0.), vec3(.4545)), grain);
}`;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [kind, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
  return { p, u };
}

export function painter(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const solid = program(gl, SOLID_V, SOLID_F), floor = program(gl, FLOOR_V, FLOOR_F), glass = program(gl, GLASS_V, GLASS_F), spark = program(gl, SPARK_V, SPARK_F), stoneP = program(gl, FLOOR_V, STONE_F);
  const one = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  let W = 1, H = 1, rw = 1, rh = 1;
  const make = (min, mag, wrap = gl.CLAMP_TO_EDGE) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const stone = make(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR), shine = make(gl.NEAREST, gl.NEAREST), light = make(gl.LINEAR, gl.LINEAR), under = make(gl.LINEAR, gl.LINEAR);
  const fbo = gl.createFramebuffer(), depth = gl.createRenderbuffer(), tmp = gl.createFramebuffer();
  const plane = gl.createVertexArray(), planeB = gl.createBuffer(), sparkA = gl.createVertexArray(), sparkB = gl.createBuffer();
  gl.bindVertexArray(sparkA); gl.bindBuffer(gl.ARRAY_BUFFER, sparkB); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); }
  let scene = null, size = [1, 1];
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');

  function shared(u) {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, light); gl.uniform1i(u.light, 0); gl.uniform4fv(u.span, scene.span); gl.uniform1f(u.gloom, scene.gloom);
    gl.uniform4fv(u.lampAt, scene.lampAt); gl.uniform4fv(u.lampIs, scene.lampIs); gl.uniform4fv(u.lampTo, scene.lampTo); gl.uniform3fv(u.at, scene.at);
  }
  // a list of things to draw: { f (kept form), m (where), tint, glow }
  function solids(list, eye, flip) {
    gl.useProgram(solid.p); shared(solid.u); gl.uniformMatrix4fv(solid.u.eye, false, eye); gl.uniform1f(solid.u.flip, flip);
    for (const q of list) {
      if (flip < 0 && q.quiet) continue;
      gl.uniformMatrix4fv(solid.u.m, false, q.m || one); const t = q.tint; gl.uniform4f(solid.u.tint, t ? t[0] : 0, t ? t[1] : 0, t ? t[2] : 0, t ? t[3] ?? 1 : 0); gl.uniform1f(solid.u.glow, q.glow || 0);
      gl.bindVertexArray(q.f.a); gl.drawElements(gl.TRIANGLES, q.f.n, gl.UNSIGNED_INT, 0);
    }
  }
  function glasses(list, eye, flip) {
    if (!list.length) return;
    gl.useProgram(glass.p); gl.uniformMatrix4fv(glass.u.eye, false, eye); gl.uniform1f(glass.u.flip, flip); gl.uniform3fv(glass.u.at, scene.at);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    for (const q of list) { gl.uniformMatrix4fv(glass.u.m, false, q.m || one); gl.uniform1f(glass.u.amount, q.amount ?? 1); gl.bindVertexArray(q.f.a); gl.drawElements(gl.TRIANGLES, q.f.n, gl.UNSIGNED_INT, 0); }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
  return {
    gl,
    size(w, h) {
      canvas.width = W = w; canvas.height = H = h; rw = Math.max(16, Math.round(w * 0.6)); rh = Math.max(16, Math.round(h * 0.6));
      gl.bindTexture(gl.TEXTURE_2D, under); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, rw, rh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, under, 0);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, rw, rh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    keep(form) {
      const a = gl.createVertexArray(), v = gl.createBuffer(), i = gl.createBuffer(); gl.bindVertexArray(a);
      gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(form.v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(form.i), gl.STATIC_DRAW);
      for (const [k, n, off] of [[0, 3, 0], [1, 3, 12], [2, 4, 24]]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, FLOATS * 4, off); }
      gl.bindVertexArray(null); return { a, n: form.i.length, drop() { gl.deleteVertexArray(a); gl.deleteBuffer(v); gl.deleteBuffer(i); } };
    },
    // a new floor: how big it is, its stone, and the light that stays put (rgb bytes, wide x tall)
    floor(w, h, s, lit) {
      size = [w, h];
      gl.bindVertexArray(plane); gl.bindBuffer(gl.ARRAY_BUFFER, planeB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 0, w, 0, 0, w, 0, h, 0, 0, 0, w, 0, h, 0, 0, h]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
      const px = Math.min(96, Math.floor(Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)) / Math.max(w, h)));
      gl.bindTexture(gl.TEXTURE_2D, stone); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w * px, h * px, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, tmp); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, stone, 0); gl.viewport(0, 0, w * px, h * px); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(stoneP.p); gl.uniformMatrix4fv(stoneP.u.eye, false, new Float32Array([2 / w, 0, 0, 0, 0, 0, 0, 0, 0, 2 / h, 0, 0, -1, -1, 0, 1]));
      for (const k of ['a', 'b', 'c']) gl.uniform3fv(stoneP.u[k], s[k]); gl.uniform1f(stoneP.u.kind, s.kind); gl.uniform1f(stoneP.u.seed, s.seed || 0.3);
      gl.drawArrays(gl.TRIANGLES, 0, 6); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, stone); gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      gl.bindTexture(gl.TEXTURE_2D, light); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, lit.w, lit.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, lit.px);
    },
    shine(w, h, px) { gl.bindTexture(gl.TEXTURE_2D, shine); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); },
    // q: { eye, at, back, list, glass, sparks, dark, span, gloom, lampAt, lampIs, lampTo, zone, zoneOn, swap, wet }
    draw(q) {
      scene = q; gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, rw, rh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); solids(q.list, q.eye, -1); glasses(q.glass, q.eye, -1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(q.back[0], q.back[1], q.back[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      solids(q.list, q.eye, 1);
      const u = floor.u; gl.useProgram(floor.p); shared(u); gl.uniformMatrix4fv(u.eye, false, q.eye);
      [[1, stone, u.stone], [2, shine, u.shine], [3, under, u.under]].forEach(([n, t, l]) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(l, n); });
      gl.uniform2f(u.screen, W, H); gl.uniform2f(u.grid, size[0], size[1]); gl.uniform1f(u.swap, q.swap ? 1 : 0); gl.uniform1f(u.wet, q.wet); gl.uniform4fv(u.dark, q.dark); gl.uniform4fv(u.zone, q.zone); gl.uniform1f(u.zoneOn, q.zoneOn); gl.uniform4fv(u.ring, q.ring);
      gl.bindVertexArray(plane); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.activeTexture(gl.TEXTURE0);
      glasses(q.glass, q.eye, 1);
      if (q.sparks.length) { gl.useProgram(spark.p); gl.uniformMatrix4fv(spark.u.eye, false, q.eye); gl.uniform1f(spark.u.px, H * q.zoom); gl.bindVertexArray(sparkA); gl.bindBuffer(gl.ARRAY_BUFFER, sparkB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q.sparks), gl.DYNAMIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, q.sparks.length / 8); gl.depthMask(true); gl.disable(gl.BLEND); }
      gl.bindVertexArray(null);
    },
  };
}
