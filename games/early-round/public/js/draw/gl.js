// The painter. The sun (or the moon) casts real shadows: the street is drawn once from the light's side into a map of
// depths, and then for real, asking that map what the light can see. Brick, slate, windows and water are drawn by the
// shader from each surface's own measurements, so they stay sharp at any size and nothing has to be downloaded.
import { STRIDE } from './shape.js';

const COMMON = `
uniform vec3 at, sun, sunCol, sky, low, fog, glowCol; uniform vec4 haze; uniform float night, time, lit, hour; uniform vec4 lampAt[6]; uniform vec3 lampCol;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
vec3 heaven(vec3 d){ float y = max(0., d.y); vec3 c = mix(fog, sky, smoothstep(0., .55, y)); float s = max(0., dot(d, sun)); return c + sunCol * (pow(s, 6.) * .10 + pow(s, 60.) * .35); }
vec3 tone(vec3 c){ c = max(c, 0.); c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(.4545)); }`;
const V = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec4 n; layout(location=2) in vec4 c; layout(location=3) in vec2 u;
uniform mat4 eye, m, shade; uniform vec4 tint; out vec3 w, q; out vec4 k, sh; out vec2 uv; flat out float gloss;
void main(){ vec4 a = m * vec4(p, 1.); w = a.xyz; q = mat3(m) * n.xyz; vec3 l = pow(c.rgb, vec3(2.2)); k = vec4(mix(l, tint.rgb, tint.a), c.a * 255.); uv = u; gloss = n.w * 127. / 100.; sh = shade * vec4(w + normalize(q) * .06, 1.); gl_Position = eye * a; }`;
const F = `#version 300 es
precision highp float; precision highp sampler2DShadow; in vec3 w, q; in vec4 k, sh; in vec2 uv; flat in float gloss; out vec4 o; uniform sampler2DShadow map; uniform float glow, alpha, texel, soft; ${COMMON}
// a line of width a at every whole step of x, faded out when it is thinner than a pixel
float lines(float x, float a){ float f = fwidth(x), d = abs(fract(x - .5) - .5); return (1. - smoothstep(a, a + f * 1.2, d)) * clamp(a * 2.5 / max(f, 1e-4), 0., 1.); }
float block(vec2 p, vec4 r, vec2 f){ vec2 a = smoothstep(r.xy - f, r.xy + f, p) * (1. - smoothstep(r.zw - f, r.zw + f, p)); return a.x * a.y; }
void main(){
  if (k.a > 15.5 && k.a < 16.5) { float a = 1. - dot(uv, uv); o = vec4(0., 0., 0., a * a * alpha); return; }
  vec3 n = normalize(q); if (!gl_FrontFacing) n = -n; vec3 v = normalize(at - w), base = k.rgb, extra = vec3(0.); float g = gloss, met = 0., far = length(at - w); int made = int(k.a + .5); vec2 fw = fwidth(uv);
  float grime = vn(w.xy * .35 + w.z) * .5 + vn(w.xz * 1.7 + w.y) * .5;
  if (made == 1) { vec2 p = uv / vec2(.62, .40); float row = floor(p.y); p.x += mod(row, 2.) * .5; vec2 id = vec2(floor(p.x), row); base *= .78 + .40 * mix(h1(id), .5, clamp(fwidth(p.x) * 2., 0., 1.)); base *= 1. - .50 * lines(p.y, .055) - .25 * lines(p.x, .03); g += .15; }
  else if (made == 2 || made == 15) {
    base *= .90 + .18 * grime; vec2 b = uv / vec2(.5, .17); b.x += mod(floor(b.y), 2.) * .5; base *= 1. - .16 * lines(b.y, .07) - .10 * lines(b.x, .04) ;
    vec2 cell = vec2(2.5, 3.3), p = uv / cell, id = floor(p), f = fract(p) * cell, pw = fw * .7 + .004; float r = h1(id + floor(k.rg * 90.));
    bool shop = made == 15 && id.y > -.5 && id.y < .5;
    vec4 pane = shop ? vec4(.18, .55, 2.32, 2.75) : vec4(.68, .85, 1.82, 2.75);
    float frame = block(f, pane + vec4(-.13, -.13, .13, .13), pw), glass = block(f, pane, pw), sill = block(f, vec4(pane.x - .2, pane.y - .28, pane.z + .2, pane.y - .13), pw);
    float bars = max(lines((f.x - pane.x) / (pane.z - pane.x) * 2., .035), lines((f.y - pane.y) / (pane.w - pane.y) * (shop ? 1.4 : 2.), .025));
    base = mix(base, base * .35 + vec3(.30, .28, .24), max(frame, sill) * .85); base *= 1. - .35 * block(f, vec4(pane.x - .2, pane.y - .42, pane.z + .2, pane.y - .28), pw);
    float on = step(r, lit * (shop ? 1.6 : 1.)) , sheer = .55 + .45 * smoothstep(pane.y, pane.w, f.y);
    vec3 inside = mix(vec3(.035, .045, .06), vec3(.02), 0.); vec3 rr = reflect(-v, normalize(n + vec3((h1(id + 3.) - .5) * .06, (h1(id + 5.) - .5) * .06, 0.))); inside += heaven(vec3(rr.x, abs(rr.y) + .08, rr.z)) * .38;
    base = mix(base, inside * .5, glass * (1. - bars)); extra += glass * (1. - bars * .8) * on * glowCol * sheer * (.55 + .75 * h1(id + 9.)) * (.35 + .65 * night); extra += inside * .35 * glass * (1. - bars) * (1. - on); g = mix(g, .2, glass);
    base *= 1. - .30 * lines(uv.y / 3.3 + .03, .012);
  }
  else if (made == 13) { vec2 p = uv / vec2(.5, .19); p.x += mod(floor(p.y), 2.) * .5; base *= .82 + .32 * mix(h1(floor(p)), .5, clamp(fwidth(p.x) * 2., 0., 1.)); base *= 1. - .28 * lines(p.y, .06) - .2 * lines(p.x, .035); base *= .85 + .3 * grime; }
  else if (made == 3 || made == 6) { vec2 p = uv / vec2(1.25, .9); p.x += floor(p.y) * .37; base *= .80 + .32 * mix(h1(floor(p)), .5, clamp(fwidth(p.x), 0., 1.)); base *= 1. - .34 * lines(p.x, .018) - .34 * lines(p.y, .025); base *= .9 + .2 * grime; if (made == 6) { g = 1.1; base *= .62; vec2 rip = vec2(vn(vec2(uv.x * 2.2 - time * 5., uv.y * 5.)), vn(vec2(uv.x * 2.8 - time * 6. + 9., uv.y * 4.))) - .5; n = normalize(n + vec3(rip.x, 0., rip.y) * .35); extra += vec3(.5, .6, .7) * sky * smoothstep(.66, .8, vn(vec2(uv.x * .9 - time * 4., uv.y * 7.))) * .5; } }
  else if (made == 7) { base *= .75 + .4 * h1(vec2(floor(uv.y / .32), floor(uv.x / 3.))); base *= 1. - .45 * lines(uv.y / .32, .04); base *= .88 + .24 * vn(uv * vec2(1.2, 14.)); }
  else if (made == 4) { met = 1.; g = max(g, .55); }
  else if (made == 5) { extra += base * (.30 + .90 * night); }
  else if (made == 9) { base *= .74 + .36 * smoothstep(.0, .35, abs(fract(uv.x / .55) - .5)); base *= .85 + .3 * grime; met = .35; g = .5; }
  else if (made == 10) { base *= .72 + .5 * smoothstep(-.1, .1, sin((uv.x - time * glow) * 5.2 + abs(uv.y) * 1.6)); }
  else if (made == 11) { vec2 p = uv * vec2(.5, 1.6); float a = vn(p - vec2(time * 3.2, 0.)) + .5 * vn(p * 2.3 - vec2(time * 5., 1.)); n = normalize(n + vec3((a - .7) * .5, 0., (vn(p * 1.7 + 5. - vec2(time * 4., 0.)) - .5) * .5)); base = mix(base, vec3(.75, .84, .9), smoothstep(.98, 1.25, a)); g = 1.2; }
  else if (made == 12) { // the face of a clock, with its hands at the hour
    float r = length(uv), a = atan(uv.x, uv.y), px = fwidth(r) * 1.2; base = mix(vec3(.80, .76, .64), vec3(.62, .55, .40), r * r); vec3 ink = vec3(.035, .035, .05);
    float t = a / 6.28319 * 12., tick = smoothstep(.10, .10 - px * 3. - .01, abs(fract(t + .5) - .5) * r) * step(.72, r) * step(r, .88); base = mix(base, ink, tick);
    float ha = hour / 12. * 6.28319, ma = glow; vec2 hd = vec2(sin(ha), cos(ha)), md = vec2(sin(ma), cos(ma)); float hh = dot(uv, hd), mm = dot(uv, md);
    float hand = max(step(-.14, hh) * step(hh, .50) * smoothstep(.065 + px, .065, abs(dot(uv, vec2(hd.y, -hd.x)))), step(-.18, mm) * step(mm, .78) * smoothstep(.042 + px, .042, abs(dot(uv, vec2(md.y, -md.x))))); base = mix(base, ink, max(hand, 1. - smoothstep(.09, .09 + px, r))); extra += base * alpha * 1.5 * glowCol; }
  else if (made == 17) { float n1 = vn(uv * 9.) * .5 + vn(uv * 23.) * .5, worn = smoothstep(1.1, .2, abs(abs(uv.y) - 1.5)); base *= .80 + .26 * n1 + .10 * worn + .22 * (vn(uv * vec2(.10, .35)) - .5); float dash = step(.5, fract(uv.x / 6.)) * (1. - smoothstep(.06, .06 + fw.y, abs(uv.y))); base = mix(base, vec3(.52, .49, .42), dash * .7 * smoothstep(.2, .55, vn(uv * 3.))); g *= .7 + .6 * vn(uv * vec2(.2, .5) + 7.); }
  else if (made == 18) { float a = vn(uv * .7), cr = abs(vn(uv * 1.1 + 3.) - .5) + .4 * abs(vn(uv * 2.7) - .5); base = mix(base, vec3(.80, .92, .97), smoothstep(.35, .8, a) * .55); base += vec3(.25) * (1. - smoothstep(.0, .025, cr)); n = normalize(n + vec3(vn(uv * 2.) - .5, 0., vn(uv * 2. + 5.) - .5) * .10); g = 1.25; }
  else if (made == 19) { vec2 p = uv / vec2(.30, .24); p.x += sin(uv.y * 1.6) * .8; p.x += mod(floor(p.y), 2.) * .5; vec2 id = floor(p), f = fract(p) - .5; float far1 = clamp(max(fwidth(p.x), fwidth(p.y)) * 1.4, 0., 1.), edge = smoothstep(.5, .34, max(abs(f.x), abs(f.y))); base *= mix(.74 + .42 * h1(id), .92, far1) * mix(.55 + .45 * edge, .88, far1); base *= .86 + .28 * vn(uv * .3); n = normalize(n + vec3(f.x, 0., f.y) * .55 * (1. - far1)); g *= .6 + .8 * h1(id + 3.); }
  else if (made == 20) { float bar = max(lines(uv.x / 1.6, .045), lines(uv.y / 1.5, .05)); vec2 id = floor(uv / vec2(1.6, 1.5) + .5); vec3 under = glowCol * (.05 + .20 * smoothstep(.3, .8, vn(uv * .22))) * (.4 + .6 * night); extra += under * (1. - bar); base = mix(base * .10, vec3(.12, .13, .14), bar); g = mix(.95, .3, bar); }
  else if (made == 21) { base *= .78 + .30 * vn(w.xz * .5) + .16 * vn(w.xz * 2.7); }
  else if (made == 22) { base = mix(base, vec3(.80, .74, .62), smoothstep(-.06, .06, sin(uv.x * 9.42))); }
  else if (made == 14) { float leaf = vn(w.xy * 5.5 + w.z * 3.) * .6 + vn(w.zy * 11. + w.x * 7.) * .4; base *= .45 + 1.05 * leaf; n = normalize(n + (vec3(vn(w.xy * 9.), vn(w.yz * 9.), vn(w.zx * 9.)) - .5) * 1.5); g = .05; }
  float d = dot(n, sun), light = 0.;
  if (d > 0. || made == 14) { vec3 s = sh.xyz / sh.w; if (s.x > 0. && s.x < 1. && s.y > 0. && s.y < 1. && s.z < 1.) { if (soft > .5) { for (int i = 0; i < 5; i++) { vec2 j = i == 0 ? vec2(0) : i == 1 ? vec2(1.2, .5) : i == 2 ? vec2(-.5, 1.2) : i == 3 ? vec2(-1.2, -.5) : vec2(.5, -1.2); light += texture(map, vec3(s.xy + j * texel, s.z - .0008)); } light /= 5.; } else light = texture(map, vec3(s.xy, s.z - .0008)); } else light = 1.; }
  vec3 amb = mix(low, sky, n.y * .5 + .5) * (.62 + .38 * clamp(n.y + n.z * .5, 0., 1.)), c = base * (amb + sunCol * max(0., d) * light);
  for (int i = 0; i < 6; i++) { float r = lampAt[i].w; if (r <= 0.) continue; vec3 e = lampAt[i].xyz - w; float z = dot(e, e) / (r * r); if (z > 1.) continue; float a = (1. - z) * (1. - z); c += base * lampCol * a * (.25 + max(0., dot(n, normalize(e)))) ; }
  vec3 hv = normalize(sun + v); float sp = pow(max(0., dot(n, hv)), mix(14., 160., clamp(g, 0., 1.))) * light, fr = pow(1. - max(0., dot(n, v)), 4.); vec3 rf = reflect(-v, n), env = heaven(vec3(rf.x, abs(rf.y), rf.z));
  if (met > 0.) c = mix(c, base * (env * 1.25 + amb * .35 + sunCol * max(0., d) * light * .45), met);
  c += sunCol * sp * g * mix(vec3(.5), base * 2.2, met) + env * fr * g * .32; if (g > 1.) c = mix(c, env, .16 + .55 * fr);
  c += extra + base * (made == 5 || made == 12 ? 0. : glow);
  float fogged = 1. - exp(-max(0., far - haze.x) * haze.y); fogged = max(fogged, haze.z * smoothstep(0., -40., w.y - haze.w)); vec3 air = mix(fog, heaven(normalize(w - at)), .5);
  c = mix(c, air, clamp(fogged, 0., 1.));
  o = vec4(tone(c), 1.);
  if (made == 8) { float a = (.16 + .55 * fr + sp) * alpha; o = vec4(tone(env * .9 + base * .25) * a + sp * .4, a); }
}`;
const DV = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 shade, m; void main(){ vec4 a = shade * m * vec4(p, 1.); gl_Position = vec4(a.xyz * 2. - a.w, a.w); }`;
const DF = `#version 300 es
precision lowp float; void main(){}`;
const SV = `#version 300 es
layout(location=0) in vec2 p; out vec2 u; void main(){ u = p; gl_Position = vec4(p, .9999, 1.); }`;
const SF = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform mat4 back; uniform float clouds, calm; ${COMMON}
void main(){
  vec4 a = back * vec4(u, 1., 1.); vec3 d = normalize(a.xyz / a.w - at); vec3 c = heaven(d);
  float s = dot(d, sun);
  if (night > .5) { vec2 g = vec2(atan(d.x, -d.z), d.y) * 60., i = floor(g), f = fract(g) - .5; float r = h1(i); vec2 j = vec2(h1(i + 3.1), h1(i + 7.7)) * .7 - .35; c += step(.80, r) * smoothstep(.09 * r, 0., length(f - j)) * (.6 + .4 * sin(time * (1. + r * 2.) * calm + r * 40.)) * smoothstep(.02, .25, d.y) * (night - .5) * 2.4; c += vec3(1., .97, .88) * smoothstep(.99925, .99938, s) * 1.6; }
  else c += sunCol * smoothstep(.9988, .9992, s) * 5.;
  if (d.y > .005) { vec2 p = d.xz / (d.y + .16) * vec2(.8, 1.7) + vec2(time * .006 * calm, 0.); float n = vn(p * 1.3) * .5 + vn(p * 2.7 + 4.) * .28 + vn(p * 6.1 + 9.) * .15 + vn(p * 12.) * .07; float k = smoothstep(1. - clouds, 1.25 - clouds, n) * smoothstep(.0, .12, d.y); vec3 cl = mix(sky * .9 + fog * .35, fog + sunCol * .30, clamp(.35 + n * .5 + pow(max(0., s), 3.) * .6, 0., 1.)); c = mix(c, cl, k * .75); }
  o = vec4(tone(c), 1.);
}`;
const PV = `#version 300 es
layout(location=0) in vec4 p; layout(location=1) in vec4 c; uniform mat4 eye; uniform float px; out vec4 k; void main(){ k = c; gl_Position = eye * vec4(p.xyz, 1.); gl_PointSize = clamp(p.w * px / gl_Position.w, 1., 256.); }`;
const PF = `#version 300 es
precision mediump float; in vec4 k; out vec4 o; uniform float solid; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float d = max(0., 1. - dot(q, q)); if (solid > .5) { float a = smoothstep(0., .8, d) * k.a; o = vec4(k.rgb * a, a); } else o = vec4(k.rgb * d * d * k.a, 0.); }`;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [kind, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
  return { p, u };
}
const ONE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

export function painter(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const solid = program(gl, V, F), depth = program(gl, DV, DF), sky = program(gl, SV, SF), point = program(gl, PV, PF);
  let W = 1, H = 1, side = 0, soft = 1;
  const map = gl.createTexture(), fbo = gl.createFramebuffer(), full = gl.createVertexArray(), fullB = gl.createBuffer(), dots = gl.createVertexArray(), dotsB = gl.createBuffer(), loose = array(null, gl.DYNAMIC_DRAW);
  gl.bindVertexArray(full); gl.bindBuffer(gl.ARRAY_BUFFER, fullB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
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
  function shared(u, q) {
    for (const k of ['at', 'sun', 'sunCol', 'sky', 'low', 'fog', 'glowCol', 'lampCol']) if (u[k]) gl.uniform3fv(u[k], q[k]);
    if (u.haze) gl.uniform4fv(u.haze, q.haze); for (const k of ['night', 'time', 'lit', 'hour']) if (u[k]) gl.uniform1f(u[k], q[k]); if (u.lampAt) gl.uniform4fv(u.lampAt, q.lampAt);
  }
  const NOTINT = [0, 0, 0, 0];
  function paint(u, q) { gl.uniformMatrix4fv(u.m, false, q.m || ONE); gl.uniform4fv(u.tint, q.tint || NOTINT); gl.uniform1f(u.glow, q.glow ?? 0); gl.uniform1f(u.alpha, q.alpha ?? 1); gl.bindVertexArray(q.f.a); gl.drawArrays(gl.TRIANGLES, 0, q.f.n); }
  shadows(1024);
  return {
    gl, shadows,
    size(w, h) { canvas.width = W = w; canvas.height = H = h; },
    keep: (shape) => array(shape, gl.STATIC_DRAW),
    // a shape made afresh for every picture
    pour(shape) { gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, loose.b); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(shape.buf, 0, shape.n * STRIDE), gl.DYNAMIC_DRAW); loose.n = shape.n; return loose; },
    drop(f) { gl.deleteVertexArray(f.a); gl.deleteBuffer(f.b); },
    // q: { eye, back, shade, list, clear (see-through things), dots, puffs, and everything COMMON asks for }
    draw(q) {
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, side, side); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.u.shade, false, q.shade); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3);
      for (const x of q.list) if (!x.flat && x.near !== false) { gl.uniformMatrix4fv(depth.u.m, false, x.m || ONE); gl.bindVertexArray(x.f.a); gl.drawArrays(gl.TRIANGLES, 0, x.f.n); }
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const u = solid.u; gl.useProgram(solid.p); shared(u, q); gl.uniformMatrix4fv(u.eye, false, q.eye); gl.uniformMatrix4fv(u.shade, false, q.shade); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, map); gl.uniform1i(u.map, 0); gl.uniform1f(u.texel, 1 / side); gl.uniform1f(u.soft, soft);
      for (const x of q.list) if (!x.hide) paint(u, x);
      gl.useProgram(sky.p); shared(sky.u, q); gl.uniformMatrix4fv(sky.u.back, false, q.back); gl.uniform1f(sky.u.clouds, q.clouds); gl.uniform1f(sky.u.calm, q.calm ? 0 : 1); gl.bindVertexArray(full); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.depthMask(false);
      if (q.clear.length) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(solid.p); for (const x of q.clear) paint(u, x); }
      gl.useProgram(point.p); gl.uniformMatrix4fv(point.u.eye, false, q.eye); gl.uniform1f(point.u.px, H * q.zoom); gl.bindVertexArray(dots); gl.bindBuffer(gl.ARRAY_BUFFER, dotsB);
      for (const [list, thick] of [[q.puffs, 1], [q.dots, 0]]) if (list.length) { gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW); gl.uniform1f(point.u.solid, thick); if (thick) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, list.length / 8); }
      gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    },
  };
}
