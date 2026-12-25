// The sewing: every shape is filled with laid wool, every outline worked over in stem stitch, in the order a needle
// would do it. The arrows go in last, each one a single thread pulled across the cloth.
import { DYES, HEIGHT, cloth, volley } from './wool-drawing.js';

const VERT = `attribute vec2 a_at,a_corner;attribute vec4 a_run;attribute vec4 a_dye;uniform vec2 u_view;uniform float u_t;varying vec2 v_uv;varying vec4 v_dye;varying vec2 v_along;varying float v_long;varying vec2 v_pos;
void main(){float on=clamp((u_t-a_run.w)/.34,0.,1.);on=on*on*(3.-2.*on);vec2 d=vec2(cos(a_run.x),sin(a_run.x)),n=vec2(-d.y,d.x);float half_=a_run.y*.5;
  // A stitch grows from the end where the needle came up, and stands loose before it is pulled down.
  float s=-half_+(a_corner.x*.5+.5)*a_run.y*on;float loose=sin(on*3.14159)*a_run.z*1.2;vec2 p=a_at+d*(s+a_corner.x*a_run.z*.25)+n*(a_corner.y*a_run.z*.62+loose*(1.-a_corner.x*a_corner.x));
  gl_Position=vec4(p/u_view*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);if(on<=0.)gl_Position=vec4(2.);v_uv=a_corner;v_dye=a_dye;v_along=d;v_long=a_run.y*on/a_run.z;v_pos=p;}`;
const FRAG = `precision mediump float;varying vec2 v_uv;varying vec4 v_dye;varying vec2 v_along;varying float v_long;varying vec2 v_pos;uniform vec2 u_lamp;uniform float u_shade;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){float y=v_uv.y*1.24,x=v_uv.x*(v_long*.5+.25),end=max(0.,abs(x)-v_long*.5+.35)/.6;float r=length(vec2(end,y));if(r>1.)discard;
  if(u_shade>.5){gl_FragColor=vec4(0.,0.,0.,.42*smoothstep(1.,.3,r));return;}
  // Two plies twisted together, with loose hairs.
  float ply=sin((x*2.1+y*2.3)*3.14159)*.5+.5,hair=hash(floor(vec2(x*9.+y*7.,y*8.))+v_dye.a*40.);
  vec2 across=vec2(-v_along.y,v_along.x);vec3 nrm=normalize(vec3(across*y*.95+v_along*(ply-.5)*.55+v_along*sign(x)*end*.7,1.05-.5*r));
  vec2 l=u_lamp-v_pos*.01;vec3 light=normalize(vec3(l,.85));float lit=max(0.,dot(nrm,light));
  vec3 c=v_dye.rgb*(.34+.92*lit)*(.80+.24*ply)*(.90+.18*hair);c+=vec3(1.,.93,.8)*pow(lit,9.)*.10;c*=mix(1.,.62,smoothstep(.55,1.,abs(y)));
  gl_FragColor=vec4(c,1.);}`;
const GROUND = `precision highp float;varying vec2 v;uniform vec2 u_view,u_lamp;uniform vec3 u_base;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=vec2(v.x,1.-v.y)*u_view;vec2 w=q*1.55+vec2(noise(q*.5),noise(q*.5+9.))*.35;vec2 c=fract(w)-.5;float over=mod(floor(w.x)+floor(w.y),2.);float th=over>.5?1.-abs(c.y)*1.9:1.-abs(c.x)*1.9,al=over>.5?c.x:c.y;
  float h=th*(.62+.38*cos(al*3.));float slub=noise(vec2(w.x*.12,floor(w.y)*3.1))*.5+noise(vec2(floor(w.x)*2.7,w.y*.12))*.5;
  float fold=noise(q*vec2(.018,.03)+3.)*.6+noise(q*.05)*.4;vec2 l=u_lamp-q*.01;float lamp=exp(-dot(l,l)*.55);
  vec3 col=u_base*(.62+.5*h)*(.8+.4*slub)*(.72+.5*fold)*(.72+.75*lamp);gl_FragColor=vec4(col,1.);}`;

function seeded(seed) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Fills a shape with rows of stitches running at its angle: laid work, one row beside the next. */
function layShape(shape, add, rand) {
  const { outline, angle } = shape, c = Math.cos(angle), s = Math.sin(angle), dye = DYES[shape.dye];
  const turned = outline.map(([x, y]) => [x * c + y * s, -x * s + y * c]), ys = turned.map((p) => p[1]), xs = turned.map((p) => p[0]);
  const x0 = Math.min(...xs), span = Math.max(...xs) - x0 || 1, gap = 0.66, y0 = Math.min(...ys), rows = Math.ceil((Math.max(...ys) - y0) / gap);
  for (let r = 0; r <= rows; r++) {
    const y = y0 + r * gap + 0.2, cuts = [];
    for (let i = 0; i < turned.length; i++) { const a = turned[i], b = turned[(i + 1) % turned.length]; if ((a[1] <= y) !== (b[1] <= y)) cuts.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const from = cuts[i], to = cuts[i + 1]; if (to - from < 0.35) continue;
      const n = Math.max(1, Math.round((to - from) / 4.6)), shift = (r % 3) / 3;
      let a = from;
      for (let k = 0; k < n + (n > 1 ? 1 : 0); k++) {
        const b = n > 1 ? Math.min(to, from + ((k + shift + 0.12) / n) * (to - from)) : to, end = k === n || n === 1 ? to : b; if (end - a < 0.3) continue;
        const m = (a + end) / 2, tone = 0.88 + rand() * 0.24;
        add(m * c - y * s, m * s + y * c, angle + (rand() - 0.5) * 0.05, end - a + 0.12, gap * 1.12, shape.when + 0.55 * (r / rows) + 0.25 * ((m - x0) / span) + rand() * 0.05, dye.map((v) => v * tone)); a = end;
      }
    }
  }
}

/** Works a line in stem stitch: short stitches that lean and overlap, like a rope. */
function workLine(line, add, rand) {
  const dye = DYES[line.dye], step = Math.max(1.05, line.weight * 1.5); let left = 0, total = 0;
  for (let i = 1; i < line.points.length; i++) total += Math.hypot(line.points[i][0] - line.points[i - 1][0], line.points[i][1] - line.points[i - 1][1]);
  let run = 0;
  for (let i = 1; i < line.points.length; i++) {
    const [ax, ay] = line.points[i - 1], [bx, by] = line.points[i], len = Math.hypot(bx - ax, by - ay); if (!len) continue;
    let at = left;
    for (; at < len; at += step) { const u = at / len, tone = 0.88 + rand() * 0.24; add(ax + (bx - ax) * u, ay + (by - ay) * u, Math.atan2(by - ay, bx - ax) - 0.16, step * 1.75, line.weight, line.when + 0.5 * ((run + at) / total), dye.map((v) => v * tone)); }
    left = at - len; run += len;
  }
}

/** All the stitches, in the order they lie on the cloth. Shapes and the lines over them keep their drawn order. */
export function stitches(W) {
  const sew = cloth(W), rand = seeded(1415), out = [];
  const add = (x, y, angle, long, thick, when, dye) => out.push([x, y, angle, long, thick, when, ...dye]);
  let l = 0;
  sew.shapes.forEach((shape, i) => { while (l < sew.lines.length && sew.lines[l].over <= i) workLine(sew.lines[l++], add, rand); layShape(shape, add, rand); });
  while (l < sew.lines.length) workLine(sew.lines[l++], add, rand);
  for (const a of volley(W, rand)) {
    // The arrow lies on its arc near where it falls, and its flight is a fine thread behind it.
    const at = (u) => [a.x0 + (a.x1 - a.x0) * u, (1 - u) * (1 - u) * a.y0 + 2 * u * (1 - u) * (a.top * 2 - (a.y0 + a.y1) / 2) + u * u * a.y1], n = Math.ceil((a.x1 - a.x0) / 5.2);
    for (let i = 0; i < n; i++) { const [x, y] = at((i + 0.5) / n), [px, py] = at(i / n), [qx, qy] = at((i + 1) / n); if (i % 2 === 0 && i < n - 2) add(x, y, Math.atan2(qy - py, qx - px), 2.6, 0.26, a.when + (i / n) * 0.75, DYES.sky.map((v) => v * 0.8)); }
    const [x, y] = at(1), [px, py] = at(0.97), d = Math.atan2(y - py, x - px), c = Math.cos(d), s = Math.sin(d), t = a.when + 0.72;
    add(x, y, d, 9.5, 0.62, t, DYES.cream); add(x + c * 5.4, y + s * 5.4, d, 2, 1.25, t + 0.1, DYES.steel);
    for (const k of [-1, 1]) for (const b of [0, 1]) add(x - c * (4.6 - b * 1.1) - s * k * 0.62, y - s * (4.6 - b * 1.1) + c * k * 0.62, d + k * -0.62, 1.7, 0.48, t + 0.15, DYES.madder);
  }
  return out;
}

/** Sews the picture into a canvas. Returns { frame(t), light(x, y), destroy } or null. */
export function wool(canvas, { width, height, dpr = 1, ground = [0.165, 0.15, 0.105] }) {
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const make = (vs, fs) => { const p = gl.createProgram(); for (const [k, t] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(k); gl.shaderSource(s, t); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); return p; };
  const back = make('attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}', GROUND), thread = make(VERT, FRAG);
  const W = (width / height) * HEIGHT, all = stitches(W), data = new Float32Array(all.length * 6 * 12), quad = [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]];
  let o = 0; for (const [i, [x, y, a, long, thick, when, r, g, b]] of all.entries()) for (const [cx, cy] of quad) { data.set([x, y, cx, cy, a, long, thick, when, r, g, b, (i * 0.618) % 1], o); o += 12; }
  const tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const lamp = [W * 0.0045, -0.15], U = (p, n) => gl.getUniformLocation(p, n), A = (p, n, size, off, stride) => { const at = gl.getAttribLocation(p, n); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride, off); };
  return {
    count: all.length,
    frame(t) {
      const sway = [lamp[0] + Math.sin(t * 0.21) * 0.3, lamp[1]];
      gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND);
      gl.useProgram(back); gl.bindBuffer(gl.ARRAY_BUFFER, tri); A(back, 'p', 2, 0, 0); gl.uniform2f(U(back, 'u_view'), W, HEIGHT); gl.uniform2fv(U(back, 'u_lamp'), sway); gl.uniform3fv(U(back, 'u_base'), ground); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(thread); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      [['a_at', 2, 0], ['a_corner', 2, 8], ['a_run', 4, 16], ['a_dye', 4, 32]].forEach(([n, size, off]) => A(thread, n, size, off, 48));
      gl.uniform2f(U(thread, 'u_view'), W, HEIGHT); gl.uniform1f(U(thread, 'u_t'), t); gl.uniform2fv(U(thread, 'u_lamp'), sway); gl.uniform1f(U(thread, 'u_shade'), 0); gl.drawArrays(gl.TRIANGLES, 0, all.length * 6);
    },
    light(x, y) { lamp[0] = x; lamp[1] = y; }, destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
