// Gettysburg as a pieced quilt in the cottons of the 1860s. The charge is a pattern quilters call flying geese: ranks of
// triangles crossing the open fields towards one clump of trees, close together at the start and very few by the wall.
import { lay } from './pieces.js';
import { smooth } from './wool-drawing.js';

export const COTTON = { madder: 0, indigo: 1, cream: 2, butternut: 3, green: 4, chrome: 5, wine: 6, grey: 7, brown: 8, blue: 9, wheat: 10 };
const { madder, indigo, cream, butternut, green, chrome, wine, grey, brown, blue, wheat } = COTTON;

const MATERIAL = `
float sprig(vec2 p,float size){vec2 g=p/size,id=floor(g);g=fract(g)-.5;g+=(vec2(hash(id),hash(id+7.))-.5)*.3;float a=atan(g.y,g.x)+hash(id+3.)*6.;return 1.-smoothstep(.13,.19,length(g)*(1.+.35*cos(a*5.)));}
vec4 stuff(){float k=what.x,seed=what.y,turn=what.z,sewn=what.w;float c=cos(turn),s=sin(turn);vec2 f=mat2(c,-s,s,c)*q+seed*37.;vec3 a,b;float print_=0.;
  if(k<.5){a=vec3(.62,.085,.055);b=vec3(.95,.72,.50);print_=sprig(f,2.6);}else if(k<1.5){a=vec3(.055,.105,.25);b=vec3(.80,.85,.90);print_=1.-smoothstep(.12,.2,length(fract(f*.62)-.5));}else if(k<2.5){a=vec3(.93,.87,.74);b=vec3(.66,.42,.30);print_=sprig(f,3.4)*.55;}
  else if(k<3.5){a=vec3(.66,.49,.29);b=vec3(.36,.22,.12);print_=smoothstep(.6,.72,sin(f.x*3.2))*.75;}else if(k<4.5){a=vec3(.17,.27,.14);b=vec3(.62,.66,.34);print_=sprig(f,2.2)*.8;}else if(k<5.5){a=vec3(.90,.60,.12);b=vec3(.62,.16,.06);print_=sprig(f+1.,2.);}
  else if(k<6.5){a=vec3(.235,.035,.075);b=vec3(.62,.24,.22);print_=sprig(f,3.)*.75;}else if(k<7.5){a=vec3(.55,.55,.53);b=vec3(.24,.25,.29);print_=max(smoothstep(.8,.9,sin(f.x*2.6)),smoothstep(.8,.9,sin(f.y*2.6)))*.7;}else if(k<8.5){a=vec3(.25,.14,.085);b=vec3(.72,.48,.26);print_=smoothstep(.75,.85,sin(f.y*2.1))*.6;}
  else if(k<9.5){a=vec3(.13,.28,.56);b=vec3(.90,.90,.84);print_=sprig(f,2.4)*.9;}else{a=vec3(.78,.62,.33);b=vec3(.50,.27,.10);print_=sprig(f,2.8)*.6;}
  vec3 col=mix(a,b,print_*.85);col*=.90+.2*fbm(q*.12+seed*5.);
  // Plain weave, thread over thread.
  vec2 w=f*6.5;vec2 cell=floor(w);float over=mod(cell.x+cell.y,2.);vec2 in_=fract(w)-.5;float thread=over>.5?1.-abs(in_.y)*1.1:1.-abs(in_.x)*1.1;col*=.80+.26*thread+.08*(hash(cell)-.5);
  // The filling puffs between the lines of quilting, so the cloth rolls away from each row of stitches.
  vec2 lit=normalize(lamp-at+.01);vec2 h=vec2(at.x+at.y,at.x-at.y)*.0905;vec2 z=fract(h)-.5;vec2 roll=vec2(z.x+z.y,z.x-z.y);vec2 deep_=smoothstep(.36,.5,abs(z));
  float puff=sewn>.5?0.:dot(roll,lit)*.55;float ditch=sewn>.5?0.:max(deep_.x,deep_.y);float e=smoothstep(.0,1.,edge);puff+=dot(n,lit)*.62*e*step(.001,edge);col*=1.+puff;col*=1.-.32*ditch*ditch;
  if(sewn<.5){vec2 along=vec2(h.y,h.x)*11.;vec2 st=smoothstep(.485,.492,abs(z))*step(fract(along),vec2(.58));col=mix(col,vec3(.95,.91,.82)*(.8+.3*fract(along.x*3.)),max(st.x,st.y)*.55);}
  col*=1.-.42*smoothstep(.72,1.,edge);
  if(sewn>.5){float m=(abs(n.x)>abs(n.y)?q.y:q.x)*.85;float st=smoothstep(.40,.45,edge)*(1.-smoothstep(.55,.60,edge))*step(fract(m),.55);col=mix(col,vec3(.97,.93,.84),st*.85);}
  vec2 d=(at-lamp)*vec2(.0068,.012);col*=.70+.52*exp(-dot(d,d));return vec4(col,1.);}`;

const circle = (x, y, r, n = 20, squash = 1) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r * squash]);
const chance = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
/** One block of the pattern called Ohio star, in a square of this size. */
function star(cut, x, y, s, [back, points, heart], extra = {}) {
  const u = s / 3, at = (i, j) => [x + i * u, y + j * u], put = (pts, kind) => cut(pts.map(([i, j]) => at(i, j)), kind, extra);
  for (const [i, j] of [[0, 0], [2, 0], [0, 2], [2, 2]]) put([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], back); put([[1, 1], [2, 1], [2, 2], [1, 2]], heart);
  for (const [i, j, across] of [[1, 0, 1], [1, 2, 1], [0, 1, 0], [2, 1, 0]]) { const c = [i + 0.5, j + 0.5], q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; q.forEach((p, k) => put([p, q[(k + 1) % 4], c], (k % 2 === 1) === !!across ? points : back)); }
}

/** Where the wall runs at a given height: a straight line with the one sharp corner in it. */
export const wall = (W, y) => (W > 200 ? W * 0.735 : W * 0.74) + (y < 58 ? 9 : 0) - (y - 60) * 0.10;

export function patches(W) {
  const out = [], wide = W > 200, top = wide ? 24 : 22; let k = 0;
  const cut = (points, kind, extra = {}) => { const { curved, rim = 0.8, ...rest } = extra; out.push({ seed: (++k * 0.618) % 1, grain: (k * 1.37) % 3.1, kind, rim, extra: 0, ...rest, outline: curved ? smooth(points, true, 5) : points }); };
  cut([[-3, -3], [W + 3, -3], [W + 3, 103], [-3, 103]], brown, { rim: 0 });
  // Border: a row of star blocks between two sawtooth strips.
  const s = 15, n = Math.ceil(W / s), off = (W - n * s) / 2; for (let i = 0; i < n; i++) star(cut, off + i * s, -1, s, i % 2 ? [indigo, cream, madder] : [wine, chrome, indigo], { rim: 0.4 });
  const teeth = Math.round(W / 5), t = W / teeth; for (let i = 0; i < teeth; i++) { cut([[i * t, 14], [(i + 1) * t, 14], [i * t, 19]], cream, { rim: 0.4 }); cut([[(i + 1) * t, 14], [(i + 1) * t, 19], [i * t, 19]], madder, { rim: 0.4 }); }
  // The fields: long strips that lean with the ground, wheat and grass and turned earth.
  const rows = [[19, 34], [34, 49], [49, 64], [64, 80], [80, 101]], lands = [wheat, green, brown, green, butternut, wheat, green, brown];
  const roll = (x, y) => y + (y < 20 || y > 100 ? 0 : 2.6 * Math.sin(x * 0.028 + y * 0.05)); let last = -1;
  rows.forEach(([a, b], r) => { for (let x = -30 + r * 7; x < W + 30; ) { const w = 19 + chance(r * 9 + x) * 21, lean = -5; let c = Math.floor(chance(r * 31 + x * 1.7) * 8); if (lands[c] === last) c = (c + 1) % 8; last = lands[c]; const e = x + w, m = (x + e) / 2; cut([[x, roll(x, a)], [m, roll(m, a)], [e, roll(e, a)], [e + lean, roll(e, b)], [m + lean, roll(m, b)], [x + lean, roll(x, b)]], r === 0 ? [indigo, blue, indigo, blue, indigo, blue, indigo, blue][c] : lands[c]); x = e; } });
  // The road and its rail fences, crossed half way.
  const road = wide ? W * 0.44 : W * 0.40; for (const d of [-2.6, 2.6]) for (let y = 37; y < 100; y += 7) { const x = road + d + (68 - y) * 0.22; cut([[x, y], [x + 1.3, y - 0.2], [x - 0.1, y + 6.2], [x - 1.4, y + 6.2]], cream, { rim: 0.24, extra: 1 }); }
  // The wall on the ridge, with a double row of blue behind it.
  const h = 5.4, first = 36; for (let y = first, i = 0; y < 100; y += h, i++) for (let j = 0; j < 3; j++) { const x = wall(W, y) + j * h, x2 = wall(W, y + 0.1) + j * h; const q = [[x, y], [x + h, y], [x2 + h, y + h], [x2, y + h]], c = [x + h / 2, y + h / 2]; if (j === 0) { cut(q, grey, { rim: 0.5 }); } else q.forEach((p, m) => cut([p, q[(m + 1) % 4], c], (m + i + j) % 2 ? blue : indigo, { rim: 0.36 })); }
  // The clump of trees they steered by.
  const tx = wall(W, 50) + (wide ? 33 : 17), tree = (x, y, z, c) => { cut([[x - 1 * z, y], [x - 0.7 * z, y - 12 * z], [x + 0.7 * z, y - 12 * z], [x + 1.2 * z, y]], brown, { extra: 1, rim: 0.4 }); for (const [u, v, a] of [[0, -27, 0], [-5, -23, -0.7], [5, -23, 0.7], [-7, -16.6, -1.2], [7, -16.6, 1.2], [-3.6, -14, -0.5], [3.6, -14, 0.5], [0, -18, 0]]) { const p = (d, e) => [x + (u + Math.cos(a) * d - Math.sin(a) * e) * z, y + (v + Math.sin(a) * d + Math.cos(a) * e) * z]; cut([p(0, -6), p(3.4, -1.4), p(2.6, 3), p(0, 5), p(-2.6, 3), p(-3.4, -1.4)], c, { curved: true, extra: 1, rim: 0.6 }); } };
  tree(tx - 9, 58, 0.95, green); tree(tx + 9, 59, 1, green); tree(tx, 66, 1.18, green);
  // Guns along the ridge. Their fire opens as the ranks reach the road.
  const guns = wide ? [[74, 4.6], [94, 5]] : [[90, 4.6]];
  for (const [y, when] of guns) { const x = wall(W, y) + (wide ? 25 : 18), g = (pts, c, e = {}) => cut(pts.map(([u, v]) => [x + u, y + v]), c, { extra: 1, rim: 0.5, ...e }); g([[2, -7], [20, 1], [19, 3], [0, -4]], brown); g([[-15, -12.6], [-14, -13.6], [6, -9.6], [8, -8], [7, -5.4], [5, -5], [-15, -9.6]], indigo); g(circle(0, -5, 7.4, 22), chrome); g(circle(0, -5, 5.6, 18), brown, { rim: 0.3 }); for (let i = 0; i < 8; i++) { const a = i * 0.7854, p = (r, d) => [Math.cos(a + d) * r, -5 + Math.sin(a + d) * r]; g([p(1, -0.6), p(5.6, -0.1), p(5.6, 0.1), p(1, 0.6)], cream, { rim: 0.2 }); } g(circle(0, -5, 1.8, 10), madder, { rim: 0.3 });
    for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6 - 0.5) * 1.9 + 0.1, r = i % 2 ? 8 : 13, p = (d, e) => [-17 + Math.cos(a + e) * d, -11.4 + Math.sin(a + e) * d]; g([p(1, -0.4), p(r * 0.6, -0.17), p(r, 0), p(r * 0.6, 0.17), p(1, 0.4)], i % 2 ? madder : chrome, { when: when + i * 0.02, long: 0.4, from: [8, 1.4] }); } }
  // The charge. Each goose flies as far as it got: whole ranks near the trees they left, a handful at the wall.
  const goal = wall(W, 62) - 3, ranks = 7, size = wide ? 8.2 : 7.4, columns = Math.floor((goal - 2) / (size * 0.86));
  for (let c = 0; c < columns; c++) for (let r = 0; r < ranks; r++) {
    const far = c / (columns - 1), mid = 66, spread = 1 - far * 0.45, y = mid + (r - (ranks - 1) / 2) * size * 0.93 * spread; if (chance(c * 17.3 + r * 5.1) < (far < 0.93 ? far * far * 0.80 + (Math.abs(r - (ranks - 1) / 2) / ranks) * far * 0.8 : Math.abs(r - (ranks - 1) / 2) > 1 ? 1 : 0)) continue;
    const x = 2 + c * size * 0.86, z = size * 0.46, flag = far > 0.12 && chance(c * 3.7 + r * 11.9) > 0.86; const jitter = far * (chance(c + r * 3) - 0.5) * 3;
    cut([[x + size * 0.84, y + jitter], [x, y - z + jitter], [x, y + z + jitter]], flag ? madder : [grey, cream, grey][Math.floor(chance(c * 7 + r) * 3)], { rim: 0.42, extra: 1, when: 0.4 + (1 - far) * 0.9 + r * 0.03, long: 1.4 + far * 6.2, from: [-x - size - 6, (r - (ranks - 1) / 2) * size * 0.93 * (1 - spread)] });
  }
  return out;
}

export const quilt = (canvas, size) => lay(canvas, size, patches, MATERIAL);
