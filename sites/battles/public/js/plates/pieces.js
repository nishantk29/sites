// Pictures made of cut pieces: every shape is its own flat piece with its own edge, so stone, glass, enamel or cloth can
// be laid in one by one. The material is a shader handed in by each picture; this file only cuts, places and moves.
export const HEIGHT = 100;

/** Splits a simple outline into triangles by clipping its ears. */
export function triangles(points) {
  const area = points.reduce((s, [x, y], i) => { const [u, v] = points[(i + 1) % points.length]; return s + x * v - u * y; }, 0);
  const left = points.map((_, i) => i), out = []; if (area < 0) left.reverse();
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = points.length * points.length; left.length > 3 && guard-- > 0;) {
    let cut = false;
    for (let i = 0; i < left.length; i++) {
      const [ia, ib, ic] = [left[(i + left.length - 1) % left.length], left[i], left[(i + 1) % left.length]], [a, b, c] = [points[ia], points[ib], points[ic]], turn = cross(a, b, c);
      if (turn < -1e-9) continue;
      if (turn > 1e-9 && left.some((j) => j !== ia && j !== ib && j !== ic && cross(a, b, points[j]) > 1e-9 && cross(b, c, points[j]) > 1e-9 && cross(c, a, points[j]) > 1e-9)) continue;
      if (turn > 1e-9) out.push([a, b, c]); left.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (left.length === 3) out.push(left.map((i) => points[i])); return out;
}

/** A band just inside an outline, with the way each side faces, so its edge can catch the light. */
export function rim(points, width) {
  const n = points.length, area = points.reduce((s, [x, y], i) => { const [u, v] = points[(i + 1) % n]; return s + x * v - u * y; }, 0), way = area > 0 ? 1 : -1, out = [];
  const face = points.map(([x, y], i) => { const [u, v] = points[(i + 1) % n], l = Math.hypot(u - x, v - y) || 1; return [((v - y) / l) * way, (-(u - x) / l) * way]; });
  const inner = points.map(([x, y], i) => { const a = face[(i + n - 1) % n], b = face[i], m = [a[0] + b[0], a[1] + b[1]], k = Math.min(2.2, 2 / Math.max(0.3, m[0] * m[0] + m[1] * m[1])); return [x - m[0] * k * width, y - m[1] * k * width]; });
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; out.push({ outer: [points[i], points[j]], inner: [inner[i], inner[j]], face: face[i] }); }
  return out;
}

const VERT = `attribute vec2 a_p,a_n,a_from;attribute vec4 a_what,a_time;uniform vec2 view;uniform float t;varying vec2 q,at,n;varying vec4 what;varying float edge,laid,under;
void main(){float k=clamp((t-a_time.x)/abs(a_time.y),0.,1.);k=1.-pow(1.-k,3.);laid=a_time.y<0.?1.:clamp((t-a_time.x)*4.,0.,1.);float up=1.-k;under=a_time.w;q=a_p;vec2 p=a_p+a_from*up;p+=under*(vec2(.7,1.6)*(up>0.?min(1.,up*3.)*2.2+.0:0.));
at=p;n=a_n;edge=a_time.z;what=a_what;gl_Position=vec4(p/view*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);if(a_time.x>0.&&a_time.y>0.&&t<a_time.x)gl_Position=vec4(2.);}`;
const HEAD = `precision highp float;varying vec2 q,at,n;varying vec4 what;varying float edge,laid,under;uniform vec2 view,lamp;uniform float t;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.5+noise(p*2.03+7.)*.27+noise(p*4.1+3.)*.15+noise(p*8.3+1.)*.08;}
vec4 stuff();void main(){if(under>.5){gl_FragColor=vec4(0.,0.,0.,.2*laid);return;}vec4 c=stuff();float foot=smoothstep(0.,12.,100.-at.y);c.a*=laid;gl_FragColor=vec4(c.rgb,1.)*c.a*foot;}\n`;

/**
 * Cuts the pieces and lays them. A piece is { outline, kind, seed, grain, extra, when, long, from, rim }.
 * material is the GLSL body of vec4 stuff(), which reads q (place on the piece), at (place on the picture), n and edge
 * (its rim) and what (kind, seed, grain, extra). A piece whose `long` is negative is there from the start and only
 * then moves off to its place. Returns { frame(t), light(x, y), destroy } or null.
 */
export function lay(canvas, { width, height, dpr = 1 }, cut, material) {
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, HEAD + material]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(program, s); }
  gl.linkProgram(program); gl.useProgram(program);
  const W = (width / height) * HEIGHT, data = [];
  const vertex = (p, piece, face, edge, cast) => data.push(...p, ...face, ...(piece.from ?? [0, 0]), piece.kind, piece.seed ?? 0, piece.grain ?? 0, piece.extra ?? 0, piece.when ?? 0, piece.long ?? 0.9, edge, cast);
  const list = cut(W), cuts = list.map((piece) => triangles(piece.outline));
  for (const [i, piece] of list.entries()) {
    const tris = cuts[i];
    // A thing made of many pieces moves as one, so its whole shadow goes down before the first of them.
    if (piece.from && piece.cast !== false && list[i - 1]?.from !== piece.from) for (let j = i; list[j]?.from === piece.from; j++) for (const tri of cuts[j]) for (const p of tri) vertex(p, list[j], [0, 0], 0, 1);
    for (const tri of tris) for (const p of tri) vertex(p, piece, [0, 0], 0, 0);
    if (piece.rim !== 0) for (const { outer: [a, b], inner: [c, d], face } of rim(piece.outline, piece.rim ?? 0.3)) for (const [p, e] of [[a, 1], [b, 1], [c, 0], [c, 0], [b, 1], [d, 0]]) vertex(p, piece, face, e, 0);
  }
  const stride = 14, count = data.length / stride, U = (n) => gl.getUniformLocation(program, n), lamp = [W * 0.6, 10];
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  [['a_p', 2, 0], ['a_n', 2, 2], ['a_from', 2, 4], ['a_what', 4, 6], ['a_time', 4, 10]].forEach(([n, size, off]) => { const i = gl.getAttribLocation(program, n); if (i < 0) return; gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, off * 4); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform2f(U('view'), W, HEIGHT);
  return {
    count,
    frame(t) { gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(U('t'), t); gl.uniform2f(U('lamp'), lamp[0] + Math.sin(t * 0.17) * W * 0.12, lamp[1] + Math.cos(t * 0.13) * 6); gl.drawArrays(gl.TRIANGLES, 0, count); },
    light(x, y) { lamp[0] = x; lamp[1] = y; }, destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
