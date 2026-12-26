// Draws the marble: a polished map with carved people standing on it. Three passes: their reflection in the polish and their
// shadows, both from a plainer carving, and then themselves. The people, boats and guns are the picture's own (near.js, folk.js,
// props.js), cut here in stone instead of painted.
import { FOLK } from './folk.js';
import { carve } from './near.js';
import { PROPS } from './props.js';
import { AREA, FLAGPOLE, KINDS, SHARDS, boats, fire, gunsAt, harbourPicture, men, night, shard, sun } from './siege.js';
import { settled } from '../engine/parts.js';
const M = { lapis: 0, honey: 1, white: 2, porphyry: 3, verde: 4, black: 5, giallo: 6, bardiglio: 7, sienna: 8, brass: 9 };
const NOISE = `float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){return noise(p)*.55+noise(p*2.1+3.)*.29+noise(p*4.3+7.)*.16;}
vec2 vein(vec2 p,float wide){float w=fbm(p*.5);return vec2(smoothstep(wide,0.,abs(sin(p.x*.8+p.y*1.1+w*8.))),w);}
vec3 stone(float k,vec2 p){vec2 v;
 if(k<.5){v=vein(p*.35,.09);vec3 c=mix(vec3(.016,.05,.15),vec3(.04,.15,.34),v.y*1.3);c=mix(c,vec3(.6,.68,.75),v.x*.18);vec2 g=p*2.2,f=floor(g);return c+vec3(1.,.70,.25)*smoothstep(.22,.05,length(fract(g)-.5-.4*(vec2(hash(f+2.),hash(f+6.))-.5)))*step(.93,hash(f))*.4;}
 if(k<1.5){v=vein(p*vec2(.5,1.2),.35);return mix(mix(vec3(.76,.53,.26),vec3(.94,.76,.48),v.y),vec3(.56,.33,.15),v.x*.28);}
 if(k<2.5){v=vein(p*.8,.12);return mix(mix(vec3(.82,.81,.78),vec3(.97,.96,.93),v.y),vec3(.5,.52,.56),v.x*.4);}
 if(k<3.5){vec2 g=p*5.,f=floor(g);vec3 c=vec3(.44,.045,.055)*(.75+.5*noise(p));return mix(c,vec3(.88,.62,.55),step(.6,hash(f))*smoothstep(.26,.12,length(fract(g)-.5-.3*(vec2(hash(f+3.),hash(f))-.5)))*.55);}
 if(k<4.5){v=vein(p,.2);return mix(mix(vec3(.015,.13,.08),vec3(.06,.36,.21),v.y*1.2),vec3(.55,.76,.62),v.x*.35);}
 if(k<5.5){v=vein(p*.7,.05);return vec3(.02,.02,.026)+vec3(.7,.62,.48)*v.x*.3;}
 if(k<6.5){v=vein(p*.6,.14);return mix(mix(vec3(.88,.58,.14),vec3(1.,.80,.36),v.y),vec3(.5,.17,.06),v.x*.35);}
 if(k<7.5){v=vein(p*vec2(.4,1.4),.5);return mix(mix(vec3(.28,.34,.42),vec3(.55,.61,.67),v.y),vec3(.88,.91,.93),v.x*.2);}
 if(k<8.5){v=vein(p*vec2(.4,1.2),.3);return mix(mix(vec3(.50,.25,.12),vec3(.74,.45,.24),v.y),vec3(.33,.14,.07),v.x*.35);}
 return vec3(.90,.56,.19);}`;
const LIGHT = `uniform vec3 u_eye,u_sun;uniform float u_dark;uniform vec4 u_lamps[8];
vec3 lit(vec3 c,vec3 at,vec3 n,float k,float shine){vec3 e=normalize(u_eye-at),h=normalize(e+u_sun);float day=1.-u_dark,d=max(0.,dot(n,u_sun)),metal=step(8.5,k);
 vec3 warm=mix(vec3(1.,.96,.88),vec3(1.,.70,.42),smoothstep(.55,1.,abs(u_sun.x))),o=c*(mix(vec3(.42,.44,.48),vec3(.33,.42,.62),u_dark)*(.72+.28*n.y)+warm*d*.86*day);
 o+=warm*pow(max(0.,dot(n,h)),70.)*shine*.55*day+vec3(.55,.7,1.)*pow(max(0.,dot(n,normalize(e+vec3(-.3,.8,-.45)))),40.)*shine*.16*u_dark;float rim=pow(1.-max(0.,dot(n,e)),3.);o+=mix(vec3(.75,.8,.86),vec3(.10,.15,.3),u_dark)*rim*shine*.20;o+=metal*c*pow(max(0.,dot(reflect(-e,n),normalize(vec3(.2,.8,-.5)))),3.)*.6*(1.-u_dark*.55)+metal*vec3(1.,.62,.2)*.34*u_dark;
 for(int i=0;i<8;i++){vec4 l=u_lamps[i];if(l.w<=0.)continue;vec3 v=l.xyz-at;float q=dot(v,v);v=normalize(v);o+=(c*(.3+max(0.,dot(n,v)))+pow(max(0.,dot(n,normalize(v+e))),50.)*shine*.7)*vec3(1.,.62,.26)*l.w*.95/(1.+q*.12);}return o;}`;
const HEAD = 'precision highp float;';
const PIECE_V = `attribute vec3 a_at,a_n;attribute float a_k;attribute vec4 a_i,a_j;uniform mat4 u_cam;uniform float u_flip,u_shade;uniform vec3 u_sun;varying vec3 v_at,v_n,v_o;varying float v_k,v_seed;
void main(){float c=cos(a_i.w),s=sin(a_i.w),ct=cos(a_j.x),st=sin(a_j.x),oar=fract(a_k+.02)-.02;vec3 p=a_at*a_j.y,n=a_n;
 if(oar>.03&&a_j.w!=0.){p.z+=sin(a_j.w)*oar*1.5;p.y+=max(0.,cos(a_j.w))*oar*.9;}p.yz=vec2(p.y*ct-p.z*st,p.y*st+p.z*ct);n.yz=vec2(n.y*ct-n.z*st,n.y*st+n.z*ct);p.xz=vec2(p.x*c+p.z*s,-p.x*s+p.z*c);n.xz=vec2(n.x*c+n.z*s,-n.x*s+n.z*c);v_o=a_at;p+=a_i.xyz;v_n=n;v_k=a_k;v_seed=a_j.z;v_at=p;if(u_shade>.5){p.xz-=u_sun.xz/max(u_sun.y,.25)*max(p.y,0.);p.y=.02;}p.y*=u_flip;gl_Position=u_cam*vec4(p,1.);}`;
const SHARD_V = `attribute vec3 a_at,a_n;attribute float a_k;attribute vec4 a_who;uniform sampler2D u_state;uniform float u_count,u_flip,u_shade;uniform mat4 u_cam;uniform vec3 u_sun;varying vec3 v_at,v_n,v_o;varying float v_k,v_seed;
void main(){float y=(a_who.x+.5)/u_count;vec4 a=texture2D(u_state,vec2(.25,y)),b=texture2D(u_state,vec2(.75,y));vec3 p=a_at,m=vec3(a_who.y,0.,a_who.z),n=a_n;v_o=a_at;float mortar=a_who.w;
 // Open cracks let each piece shrink a hair from its neighbours. The bed under it shows through: dark, or brass once it is mended.
 float used=max(b.x,b.y),shrink=mortar>.5?1.:1.-.12*used;p.xz=m.xz+(p.xz-m.xz)*shrink;if(mortar>.5)p.y-=mix(.10,.05,b.x)+.25*b.y;vec3 q=p-m;float c=cos(a.w),s=sin(a.w),cx=cos(b.z),sx=sin(b.z);float u=q.x*cx+q.z*sx,w=-q.x*sx+q.z*cx;float h=q.y;q.y=h*c-u*s;u=h*s+u*c;q.xz=vec2(u*cx-w*sx,u*sx+w*cx);float nu=n.x*cx+n.z*sx,nw=-n.x*sx+n.z*cx,ny=n.y;n.y=ny*c-nu*s;nu=ny*s+nu*c;n.xz=vec2(nu*cx-nw*sx,nu*sx+nw*cx);
 p=m+q+a.xyz;p.y=max(p.y,0.);v_n=n;v_k=mortar>.5?(b.x>.5&&b.y<.5?9.:5.):a_k;v_seed=b.w;v_at=p;if(u_shade>.5){p.xz-=u_sun.xz/max(u_sun.y,.25)*max(p.y,0.);p.y=.02;}p.y*=u_flip;gl_Position=u_cam*vec4(p,1.);}`;
const PIECE_F = `${HEAD}varying vec3 v_at,v_n,v_o;varying float v_k,v_seed;uniform float u_shade,u_flip;${NOISE}${LIGHT}
void main(){if(u_shade>.5){gl_FragColor=vec4(.01,.012,.03,u_shade-1.);return;}float k=floor(v_k+.5);vec3 n=normalize(v_n);vec2 p=(abs(n.y)>.6?v_o.xz:vec2(v_o.x+v_o.z,v_o.y))*1.6+v_seed*31.;vec3 c=stone(k,p);if(k>.5&&k<1.5&&abs(n.y)<.5)c*=1.-.42*smoothstep(.035,.012,abs(fract(v_o.y/.55+.02)-.02)*.55);gl_FragColor=vec4(pow(lit(c,v_at,n,k,1.),vec3(.9)),1.);}`;
const GROUND_V = 'attribute vec2 p;uniform mat4 u_cam;varying vec2 v;void main(){v=p;gl_Position=u_cam*vec4(p.x,0.,p.y,1.);}';
const GROUND_F = `${HEAD}varying vec2 v;uniform sampler2D u_map;uniform vec4 u_area;${NOISE}${LIGHT}
vec2 land(vec2 p){vec4 m=texture2D(u_map,(p-u_area.xy)/u_area.zw);return m.rg;}
void main(){vec2 p=v;vec2 m=land(p);float g=(m.r-.5),shore=g>0.?g/.06:g/.12,fw=.045;vec3 c;float joint=0.,k=0.;
 if(shore<0.){// The harbour, laid in rows of scales like the front page's.
  float r=1.9;vec3 best=vec3(0.);float row=floor(p.y/(r*.62));bool done=false;vec2 id;float d=0.;for(int i=2;i>=-1;i--){float y=row+float(i),x=p.x/(r*2.)+.5*mod(y,2.);vec2 mid=vec2((floor(x)+.5-.5*mod(y,2.))*r*2.,(y-.0)*r*.62);float q=length((p-mid)*vec2(1.,.92));if(!done&&q<r*1.04&&p.y<mid.y+.0){id=vec2(floor(x),y);d=q/r;done=true;}}
  float odd=mod(id.y,2.);c=stone(0.,p*.9+hash(id)*20.)*(.86+.24*hash(id+3.));if(done){if(d>.66)c=mix(c,stone(odd<.5?4.:0.,p*.8+hash(id)*9.)*.85,.42);joint=max(smoothstep(.05,.0,abs(d-1.02)),smoothstep(.04,.0,abs(d-.66))*.7);}k=0.;c=mix(c,c*.8,joint);c=mix(c,vec3(.70,.74,.74),joint*.15);
  float foam=smoothstep(.42,.36,-shore);c=mix(c,stone(2.,p),foam);joint=smoothstep(fw,0.,abs(-shore-.39))*.8;c*=1.-joint*.6;
 }else{// Land in broad slabs of stone, one shade to each step of height.
  float h=m.g*40.,w=noise(p*.22)*3.,step_=h+w*.0,band=step_<3.5?8.:step_<11.?1.:step_<20.?6.:8.;vec2 q=mat2(.86,-.5,.5,.86)*p/vec2(5.4,3.6);q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),f=fract(q);c=stone(band,p*.8+hash(id)*30.)*(.80+.26*hash(id+1.));if(band==6.)c=mix(c,stone(1.,p+7.),.55);
  vec2 e=min(f,1.-f)*vec2(5.4,3.6);joint=smoothstep(fw,0.,min(e.x,e.y));float edge=min(min(abs(h-3.5),abs(h-11.)),abs(h-20.))/max(.35,length(vec2(land(p+vec2(.4,0.)).g-m.g,land(p+vec2(0.,.4)).g-m.g))*100.);joint=max(joint,smoothstep(.11,.03,edge));joint=max(joint,smoothstep(.09,.03,abs(shore-.05)));c*=1.-joint*.62;c*=.86;}
 vec3 at=vec3(p.x,0.,p.y),n=normalize(vec3((noise(p*.4)-.5)*.02,1.,(noise(p*.4+9.)-.5)*.02));vec3 o=lit(c,at,n,k,.8);vec2 d=(p-vec2(26.,-41.))*vec2(.026,.03);o*=1.12-.62*smoothstep(.2,1.2,length(d));
 // The polish: a tall window lies across the slab by day and moves with the sun.
 float win=smoothstep(.10,.03,abs(d.x+d.y*.45-u_sun.x*.55-.10))+smoothstep(.10,.03,abs(d.x+d.y*.45-u_sun.x*.55+.14));o+=vec3(1.,.96,.9)*win*.045*(1.-u_dark);
 gl_FragColor=vec4(pow(o,vec3(.9)),mix(.80,.88,step(0.,shore)));}`;

// Meshes: turned shapes, given as [radius, height, stone] from the foot up, and the picture's own things cut in stone.
const N = 14;
function mesh() { const out = []; const put = (p, n, k) => out.push(...p, ...n, k); return { out,
  turned(rings, { x = 0, y = 0, z = 0, sx = 1, sz = 1, lean = 0, sides = N } = {}) { for (let i = 0; i + 1 < rings.length; i++) { const [r0, y0] = rings[i], [r1, y1, k] = rings[i + 1], dy = y1 - y0, dr = r1 - r0, l = Math.hypot(dy, dr) || 1; for (let j = 0; j < sides; j++) { const at = (w, r, h) => [x + Math.cos(w) * r * sx, y + h, z + Math.sin(w) * r * sz + h * h * lean], no = (w) => [Math.cos(w) * dy / l, -dr / l, Math.sin(w) * dy / l], a = (j / sides) * 6.28318, b = ((j + 1) / sides) * 6.28318; if (l < 1e-4) continue; put(at(a, r0, y0), no(a), k); put(at(b, r1, y1), no(b), k); put(at(b, r0, y0), no(b), k); put(at(a, r0, y0), no(a), k); put(at(a, r1, y1), no(a), k); put(at(b, r1, y1), no(b), k); } } return this; },
  box(x, y, z, w, h, d, k) { const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - d / 2, z + d / 2]; for (const [n, q] of [[[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]], [[0, 1, 0], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]]], [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]]]) for (const i of [0, 1, 2, 0, 2, 3]) put([X[q[i][0]], Y[q[i][1]], Z[q[i][2]]], n, k); return this; } }; }
// Each paint of the picture and the stone that stands for it.
const PAINTS = [[5, 0.22, 0.17, 0.14], [8, 0.54, 0.38, 0.25], [1, 0.78, 0.62, 0.45], [2, 0.93, 0.89, 0.81], [3, 0.65, 0.23, 0.17], [9, 0.80, 0.64, 0.30], [9, 0.56, 0.48, 0.27], [7, 0.58, 0.61, 0.63]];
const near = (r, g, b) => PAINTS.reduce((best, [k, x, y, z]) => { const d = (r - x) ** 2 + (g - y) ** 2 + (b - z) ** 2; return d < best[1] ? [k, d] : best; }, [5, 9])[0];
/** A mesh of the picture (twelve numbers a corner, facing -z) cut in stone, facing +z. `own` is the stone of a man's first and second colour. */
function cutIn(m, size, own = [M.porphyry, M.bardiglio], { y = 0, oars = false } = {}) {
  const out = []; for (let i = 0; i < m.v.length; i += 12) { const [x, h, z, a, b, c, r, g, l, mat, move, aux] = m.v.slice(i, i + 12), k = mat === 1 || mat === 7 || mat === 9 ? own[0] : mat === 2 || mat === 8 || mat === 10 ? own[1] : near(r, g, l); out.push(-x * size, h * size + y, -z * size, -a, b, -c, k + (oars && move === 1 ? aux * 0.45 : 0)); }
  return { out };
}
// A man on a round foot of black stone with a brass edge. The plainer one is for his shadow and his reflection.
const HIGH = 1.72, FOOT = [[0, 0, 5], [0.42, 0, 5], [0.42, 0.05, 5], [0.4, 0.07, 9], [0.35, 0.1, 9], [0.33, 0.11, 5], [0, 0.11, 5]];
// Each is a pair of jobs, the fine one and the plain one, so that they can be cut one after the other.
const statue = (kind, own, foot = true) => [() => carve(kind), () => FOLK[kind][0]].map((shape, i) => () => { const body = cutIn(shape(), HIGH, own, { y: foot ? 0.1 : 0 }); return foot ? { out: [...body.out, ...mesh().turned(FOOT, { sides: i ? 8 : 20 }).out] } : body; });
const MAN = [];
MAN[KINDS.janissaries] = statue('janissary', [M.lapis, M.bardiglio]); MAN[KINDS.sipahis] = statue('sipahi', [M.verde, M.brass]); MAN[KINDS.gunner] = statue('corsair', [M.verde, M.giallo]);
MAN[KINDS.elmo] = statue('garrison', [M.porphyry, M.bardiglio]); MAN[KINDS.rower] = statue('hand', [M.sienna, M.white], false);
const GUN = cutIn(PROPS.gun, 1.9), BASKET = cutIn(PROPS.gabion, 1.5);
const BALL = mesh().turned(Array.from({ length: 8 }, (_, i) => [Math.sin((i / 7) * Math.PI), 1 - Math.cos((i / 7) * Math.PI), 5]), { y: -1 }), CHIP = mesh().turned([[0, -0.6, 1], [0.7, -0.1, 1], [0.5, 0.5, 1], [0, 0.7, 1]], { sides: 4 });
const BOAT = cutIn(PROPS.hull, 2.7, [M.porphyry, M.giallo], { oars: true });
const FLAG = (() => { const m = mesh().box(0, 0, 0, 0.1, 5.9, 0.1, M.brass), n = 20, w = 0.17, at = (i) => Math.sin(i * 0.36) * 0.2; m.turned([[0, 5.8, 9], [0.13, 5.95, 9], [0.09, 6.1, 9], [0, 6.2, 9]]);
  for (let i = 0; i < n; i++) { const cross = i > 7 && i < 12, l = Math.hypot(w, at(i + 1) - at(i)), no = [-(at(i + 1) - at(i)) / l, 0, w / l]; for (const [y, h, k] of [[3.9, 0.68, cross ? 2 : 3], [4.58, 0.44, 2], [5.02, 0.68, cross ? 2 : 3]]) for (const side of [1, -1]) { const p = (u, v) => [0.06 + (i + u) * w, y + v * h, at(i + u) + side * 0.045]; for (const q of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) m.out.push(...p(...q), ...no.map((v) => v * side), k); } }
  return m; })();

function* shards() {
  const out = [], put = (p, n, k, s, i, mortar) => out.push(...p, ...n, k, i, s.x, s.z, mortar);
  for (let i = 0; i < SHARDS.length; i++) { if (i % 12 === 0) yield; const s = SHARDS[i], n = s.poly.length, k = s.yard ? (s.seed < 0.5 ? M.white : M.bardiglio) : M.honey, small = s.poly.map(([x, z]) => { const d = Math.hypot(x - s.x, z - s.z) || 1, q = Math.max(0.6, 1 - 0.07 / d); return [s.x + (x - s.x) * q, s.z + (z - s.z) * q]; }), H = s.tall;
    for (let j = 0; j < n; j++) { const a = s.poly[j], b = s.poly[(j + 1) % n], c = small[(j + 1) % n], d = small[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; const tri = (p, no, mo = 0) => p.forEach((q) => put(q, no, k, s, i, mo));
      tri([[s.x, H, s.z], [c[0], H, c[1]], [d[0], H, d[1]]], [0, 1, 0]); const bev = [nx * 0.7, 0.7, nz * 0.7]; tri([[d[0], H, d[1]], [c[0], H, c[1]], [b[0], H - 0.06, b[1]]], bev); tri([[d[0], H, d[1]], [b[0], H - 0.06, b[1]], [a[0], H - 0.06, a[1]]], bev); tri([[a[0], H - 0.06, a[1]], [b[0], H - 0.06, b[1]], [b[0], 0, b[1]]], [nx, 0, nz]); tri([[a[0], H - 0.06, a[1]], [b[0], 0, b[1]], [a[0], 0, a[1]]], [nx, 0, nz]);
      tri([[s.x, H, s.z], [b[0], H, b[1]], [a[0], H, a[1]]], [0, 1, 0], 1); } }
  return new Float32Array(out);
}
function camera(view) {
  const { at, far, pitch, fov, aspect } = view, eye = [at[0], at[1] + Math.sin(pitch) * far, at[2] + Math.cos(pitch) * far], f = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]].map((v) => v / far), r = [1, 0, 0], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], s = 1 / Math.tan(fov / 2), a = 5, b = 160, dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const V = [r, u, f], T = V.map((v) => -dot(v, eye)), kx = s / aspect, zz = (b + a) / (b - a), zw = (-2 * a * b) / (b - a), m = new Float32Array(16); for (let i = 0; i < 3; i++) { m[i * 4] = r[i] * kx; m[i * 4 + 1] = u[i] * s; m[i * 4 + 2] = f[i] * zz; m[i * 4 + 3] = f[i]; } m[12] = T[0] * kx; m[13] = T[1] * s; m[14] = T[2] * zz + zw; m[15] = T[2]; return { m, eye };
}
/** Lays the slab in a canvas. Returns { frame(clock, now) } or null when it can't be drawn. */
export function* slab(canvas, view, { width, height, dpr = 1 }) {
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  const gl = canvas.getContext('webgl', { antialias: true, stencil: true }), many = gl?.getExtension('ANGLE_instanced_arrays'); if (!many || !gl.getExtension('OES_texture_float') || !gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)) return null;
  const make = (vs, fs, names) => { const p = gl.createProgram(); names.forEach((n, i) => gl.bindAttribLocation(p, i, n)); for (const [k, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(k); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p); const u = {}; return { p, u: (n) => (u[n] ??= gl.getUniformLocation(p, n)) }; };
  const piece = make(PIECE_V, PIECE_F, ['a_at', 'a_n', 'a_k', 'a_i', 'a_j']), star = make(SHARD_V, PIECE_F, ['a_at', 'a_n', 'a_k', 'a_who']), floor = make(GROUND_V, GROUND_F, ['p']), buffer = (d, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, use); return b; };
  const load = (m) => { const d = new Float32Array(m.out); return { at: buffer(d), n: d.length / 7 }; }, kinds = [];
  for (const jobs of [...MAN, ...[GUN, BASKET, BALL, CHIP, BOAT, FLAG].map((m) => [() => m, () => m])]) { const pair = []; for (const job of jobs) { yield; pair.push(load(job())); } kinds.push(pair); }
  const lists = kinds.map(() => []), places = kinds.map(() => buffer(200 * 32, gl.DYNAMIC_DRAW)), shardData = yield* shards(), shardAt = buffer(shardData), quad = buffer(new Float32Array([AREA.x, AREA.z, AREA.x + AREA.w, AREA.z, AREA.x, AREA.z + AREA.h, AREA.x + AREA.w, AREA.z + AREA.h]));
  const texture = (unit, w, h, type, data, filter) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, type, data); };
  const harbour = yield* harbourPicture(256); if (!(yield* settled(gl, [piece.p, star.p, floor.p]))) return null;
  texture(0, 256, 256, gl.UNSIGNED_BYTE, harbour, gl.LINEAR); const state = new Float32Array(SHARDS.length * 8), one = []; texture(1, 2, SHARDS.length, gl.FLOAT, null, gl.NEAREST);
  const cam = camera(view), lamps = new Float32Array(32), glow = [], lights = []; gl.viewport(0, 0, canvas.width, canvas.height); gl.enable(gl.DEPTH_TEST);
  const attr = (i, size, stride, off, each = 0) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, off * 4); many.vertexAttribDivisorANGLE(i, each); };
  const common = (P, S, dark, flip, shade) => { gl.useProgram(P.p); gl.uniformMatrix4fv(P.u('u_cam'), false, cam.m); gl.uniform3fv(P.u('u_eye'), cam.eye); gl.uniform3fv(P.u('u_sun'), S); gl.uniform1f(P.u('u_dark'), dark); gl.uniform4fv(P.u('u_lamps'), lamps); gl.uniform1f(P.u('u_flip'), flip); gl.uniform1f(P.u('u_shade'), shade); };
  const scene = (S, dark, flip, shade) => {
    common(star, S, dark, flip, shade); gl.uniform1i(star.u('u_state'), 1); gl.uniform1f(star.u('u_count'), SHARDS.length); gl.bindBuffer(gl.ARRAY_BUFFER, shardAt); attr(0, 3, 11, 0); attr(1, 3, 11, 3); attr(2, 1, 11, 6); attr(3, 4, 11, 7); gl.disableVertexAttribArray(4); gl.drawArrays(gl.TRIANGLES, 0, shardData.length / 11);
    common(piece, S, dark, flip, shade); kinds.forEach((k, i) => { if (!lists[i].length) return; const cut = k[flip < 0 || shade ? 1 : 0]; gl.bindBuffer(gl.ARRAY_BUFFER, cut.at); attr(0, 3, 7, 0); attr(1, 3, 7, 3); attr(2, 1, 7, 6); gl.bindBuffer(gl.ARRAY_BUFFER, places[i]); attr(3, 4, 8, 0, 1); attr(4, 4, 8, 4, 1); many.drawArraysInstancedANGLE(gl.TRIANGLES, 0, cut.n, Math.min(200, lists[i].length)); });
  };
  return { triangles: shardData.length / 33, frame(clock) {
    const dark = night(clock), a = sun(clock) * 1.15, S = [Math.sin(a) * 0.9, 0.55 + 0.35 * Math.cos(a), 0.42], l = Math.hypot(...S), [guns, basket, balls, chips, boat, banner] = lists.slice(5); S.forEach((v, i) => { S[i] = v / l; });
    men(clock, lists.slice(0, 5)); guns.length = basket.length = banner.length = lights.length = 0; guns.push(...gunsAt(clock)); for (const g of guns) for (const side of [-1, 1]) if (side > 0 || g[6] === 0) basket.push([g[0] + Math.cos(g[3]) * 0.8 * side + Math.sin(g[3]) * 1.3, g[1], g[2] - Math.sin(g[3]) * 0.8 * side + Math.cos(g[3]) * 1.3, g[6] * 9, 0, 1, g[6]]);
    fire(clock, balls, chips, lights); boats(clock, boat, glow, lists); boat.forEach((b, i) => { if (glow[i] > 0.02) lights.push([b[0] + Math.sin(b[3]) * 1.4, 1.5, b[2] + Math.cos(b[3]) * 1.4, glow[i] * dark * 0.55]); }); banner.push([...FLAGPOLE, 0.25, 0, 1, 0.3]);
    lamps.fill(0); lights.sort((p, q) => q[3] - p[3]).slice(0, 8).forEach((v, i) => lamps.set(v, i * 4)); lists.forEach((list, i) => { if (!list.length) return; gl.bindBuffer(gl.ARRAY_BUFFER, places[i]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(list.slice(0, 200).flatMap((v) => (v.length > 7 ? v : [...v, 0])))); });
    SHARDS.forEach((s, i) => state.set(shard(s, clock, one), i * 8)); gl.activeTexture(gl.TEXTURE1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 2, SHARDS.length, gl.RGBA, gl.FLOAT, state);
    gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.clearColor(0.03, 0.03, 0.045, 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); scene(S, dark, -1, 0);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); common(floor, S, dark, 1, 0); gl.uniform1i(floor.u('u_map'), 0); gl.uniform4f(floor.u('u_area'), AREA.x, AREA.z, AREA.w, AREA.h); gl.bindBuffer(gl.ARRAY_BUFFER, quad); attr(0, 2, 2, 0); for (const i of [1, 2, 3, 4]) gl.disableVertexAttribArray(i); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false); scene(S, dark, 1, 1.42 - dark * 0.22); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.disable(gl.BLEND); scene(S, dark, 1, 0);
  } };
}
