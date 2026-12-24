// The siege of Malta in cut marble, after the inlaid floors the knights later laid: honey stone for the forts, lapis and
// green for the harbour, red and white for the galleys. The galleys are slid in against the walls; the walls stay put.
import { lay } from './pieces.js';
import { smooth } from './wool-drawing.js';

export const STONE = { lapis: 0, sky: 1, honey: 2, white: 3, porphyry: 4, verde: 5, black: 6, giallo: 7, bardiglio: 8, sienna: 9, brass: 10 };
const { lapis, sky, honey, white, porphyry, verde, black, giallo, bardiglio, sienna, brass } = STONE;

const MATERIAL = `
vec3 veins(vec2 p,float wide,float seed){float w=fbm(p*.16+seed*7.);float v=abs(sin((p.x*.23+p.y*.31+w*9.+seed*3.)));return vec3(smoothstep(wide,0.,v),w,fbm(p*.7+seed*5.));}
vec4 stuff(){
  float k=what.x,seed=what.y,g=what.z;vec2 p=mat2(cos(g),-sin(g),sin(g),cos(g))*(q+seed*37.);vec3 c;
  if(k<.5){float m=fbm(p*.13);vec3 v=veins(p,.10,seed);c=mix(vec3(.014,.055,.20),vec3(.035,.17,.44),m*1.25);c=mix(c,vec3(.55,.62,.68),v.x*.34*smoothstep(.45,.75,v.y));vec2 f=floor(p*1.5);c+=vec3(1.,.68,.22)*smoothstep(.2,.06,length(fract(p*1.5)-.5-.5*(vec2(hash(f+2.),hash(f+6.))-.5)))*step(.88,hash(f))*step(.42,noise(p*.3))*.6;}
  else if(k<1.5){vec3 v=veins(p*vec2(.35,1.2),.35,seed);c=mix(vec3(.045,.27,.36),vec3(.11,.43,.50),v.y);c=mix(c,vec3(.60,.80,.80),v.x*.20);}
  else if(k<2.5){vec3 v=veins(p*vec2(.4,1.5),.4,seed);c=mix(vec3(.78,.56,.29),vec3(.93,.76,.49),v.y+.1*v.z);c=mix(c,vec3(.58,.36,.17),v.x*.30);}
  else if(k<3.5){vec3 v=veins(p*.8,.12,seed);c=mix(vec3(.80,.79,.76),vec3(.96,.95,.92),v.z);c=mix(c,vec3(.45,.47,.50),v.x*.55*smoothstep(.35,.7,v.y));}
  else if(k<4.5){c=vec3(.40,.045,.05)*(.75+.5*fbm(p*.3));float f=hash(floor(p*2.1)),d=length(fract(p*2.1)-.5-.3*(vec2(hash(floor(p*2.1)+3.),f)-.5));c=mix(c,vec3(.86,.62,.55),step(.55,f)*smoothstep(.26,.12,d)*.6);}
  else if(k<5.5){vec3 v=veins(p*1.2,.22,seed);c=mix(vec3(.015,.12,.075),vec3(.06,.33,.19),v.z*1.1);c=mix(c,vec3(.55,.75,.60),v.x*.42*v.y);c=mix(c,vec3(.01,.05,.035),smoothstep(.6,.75,fbm(p*.45+9.))*.7);}
  else if(k<6.5){vec3 v=veins(p*.7,.05,seed);c=vec3(.022,.022,.028)+vec3(.75,.68,.52)*v.x*.45*smoothstep(.5,.7,v.y);}
  else if(k<7.5){vec3 v=veins(p*.7,.14,seed);c=mix(vec3(.90,.60,.13),vec3(1.,.80,.33),v.y);c=mix(c,vec3(.50,.16,.06),v.x*.42);}
  else if(k<8.5){vec3 v=veins(p*vec2(.3,1.5),.5,seed);c=mix(vec3(.30,.36,.43),vec3(.56,.62,.67),v.y);c=mix(c,vec3(.86,.89,.91),v.x*.22);}
  else if(k<9.5){vec3 v=veins(p*vec2(.4,1.4),.3,seed);c=mix(vec3(.52,.27,.13),vec3(.72,.43,.22),v.y);c=mix(c,vec3(.33,.14,.07),v.x*.42);}
  else c=vec3(.95,.70,.29);
  // One polished slab: the light lies across every piece alike, broken only where a piece is still being laid.
  vec2 d=(at-lamp)*vec2(.010,.021);float wob=noise(at*.045)*.35;float pool=exp(-dot(d,d)*1.4),win=smoothstep(.13,.02,abs(d.x+d.y*.55+wob-.18))+smoothstep(.13,.02,abs(d.x+d.y*.55+wob+.16));
  c*=.62+.62*pool;c+=vec3(.95,.95,1.)*win*pool*.085+vec3(1.,.9,.7)*pow(pool,5.)*.05;
  if(k>9.5)c*=.55+.85*noise(at*.35+lamp*.05);
  // A hair of dark cement round each piece, and a worn edge that glints on the side that faces the lamp.
  float e=edge;float face=dot(n,normalize(lamp-at+.01));c=mix(c,c*(1.+.55*face)+vec3(.16,.14,.10)*max(face,0.),smoothstep(.0,.55,e)*.55);c=mix(c,vec3(.035,.025,.02),smoothstep(.52,.86,e)*.86);
  return vec4(pow(c,vec3(.94)),1.);}`;

/** Collects pieces drawn in their own small space and set down at (x, y). */
function kit(out, x, y, s = 1, flip = 1, base = {}) {
  let k = 0; const put = ([u, v]) => [x + u * s * flip, y + v * s];
  return (points, kind, extra = {}) => { const { curved, ...rest } = extra; out.push({ seed: ((x * 0.13 + ++k * 0.618) % 1), kind, rim: 0.3, ...base, ...rest, outline: (curved ? smooth(points, true, 5) : points).map(put) }); };
}

/** A galley with a striped lateen sail, bow towards the fort. */
function galley(out, x, y, s, flip, move, stripe = porphyry) {
  const cut = kit(out, x, y, s, flip, move);
  for (let i = 0; i < 9; i++) cut([[-10.5 + i * 2.4, 0.6], [-9.7 + i * 2.4, 0.6], [-12.7 + i * 2.4, 5.4], [-13.7 + i * 2.4, 5.4]], sienna, { rim: 0.16 });
  cut([[-16, -4.4], [-12, -1.6], [11, -1.4], [20, -3.2], [21, -2.6], [12, 2.4], [-9, 2.6], [-14, 0.6]], porphyry);
  cut([[-13, -1.5], [11, -1], [13.4, -0.3], [11, 0.5], [-11.6, 0.4]], giallo, { rim: 0.2 });
  cut([[-16.4, -4.6], [-9, -2.2], [-9.6, -7], [-13, -9.4], [-17, -8.4]], stripe === porphyry ? giallo : stripe); cut([[-13.6, -9.4], [-12.8, -9.4], [-12.8, -15], [-13.6, -15]], brass, { rim: 0.1 }); cut([[-12.8, -15], [-6.4, -13.4], [-12.8, -11.6]], stripe, { rim: 0.2 });
  cut([[-0.4, -1.4], [0.5, -1.4], [0.9, -22], [0.1, -22]], sienna, { rim: 0.14 });
  // The sail is five cloths of white and red, cut on the slant of its long yard.
  const a = [-9.6, -5.6], b = [11.4, -27], c = [10.2, -5.2], mix = (p, r, u) => [p[0] + (r[0] - p[0]) * u, p[1] + (r[1] - p[1]) * u], bulge = (p, u) => [p[0] + Math.sin(u * Math.PI) * 1.6, p[1] + Math.sin(u * Math.PI) * 0.5];
  for (let i = 0; i < 6; i++) { const u = i / 6, v = (i + 1) / 6, foot = (w) => bulge(mix(a, c, w), 0), head = (w) => mix(a, b, w); cut([head(u), head(v), foot(v), foot(u)].filter((p, j) => !(i === 0 && j === 3)), i % 2 ? stripe : white); }
  cut([[10.2, -5.2], [11.4, -27], [13.2, -16]], white); cut([[-11.4, -4.4], [-10.6, -3.6], [13, -28], [12.4, -28.6]], sienna, { rim: 0.14 });
}

/** A round tower or a wall in courses of honey stone, with a sloping foot. */
function wall(out, x0, x1, top, base, lean, seed) {
  const cut = kit(out, 0, 0), rows = Math.round((base - top) / 4.4);
  for (let r = 0; r < rows; r++) {
    const y0 = top + ((base - top) * r) / rows, y1 = top + ((base - top) * (r + 1)) / rows, L = (y) => x0 - lean * ((y - top) / (base - top)), R = (y) => x1 + lean * ((y - top) / (base - top)), n = Math.max(2, Math.round((x1 - x0) / 8.5)), shift = r % 2 ? 0.5 : 0;
    const joints = [0, ...Array.from({ length: n }, (_, i) => (i + shift) / n).filter((u) => u > 0.02), 1];
    for (let i = 0; i + 1 < joints.length; i++) { const [u, v] = [joints[i], joints[i + 1]], at = (w, y) => [L(y) + (R(y) - L(y)) * w, y]; cut([at(u, y0), at(v, y0), at(v, y1), at(u, y1)], honey, { seed: (seed + r * 0.37 + i * 0.61) % 1, grain: 0.04 }); }
  }
  cut([[x0 - 1.2, top], [x1 + 1.2, top], [x1 + 1.2, top - 1.5], [x0 - 1.2, top - 1.5]], sienna, { rim: 0.2 });
  for (let x = x0 - 1; x < x1; x += 4.4) cut([[x, top - 1.5], [x + 2.7, top - 1.5], [x + 2.7, top - 4.4], [x, top - 4.4]], honey, { seed: (x * 0.31) % 1 });
}

function flag(out, x, y, s) {
  const cut = kit(out, x, y, s); cut([[-0.4, 0], [0.4, 0], [0.4, -19], [-0.4, -19]], brass, { rim: 0.1 });
  const f = (u, v) => [0.5 + u * 15, -18.6 + v * 9.4 + Math.sin(u * 5) * 0.7]; const grid = [[0, 0.4, 0, 0.36], [0.56, 1, 0, 0.36], [0, 0.4, 0.64, 1], [0.56, 1, 0.64, 1]];
  const patch = (a, b, c, d, kind) => cut([f(a, c), f((a + b) / 2, c), f(b, c), f(b, d), f((a + b) / 2, d), f(a, d)], kind, { rim: 0.16 });
  for (const [a, b, c, d] of grid) patch(a, b, c, d, porphyry);
  patch(0.4, 0.56, 0, 0.36, white); patch(0.4, 0.56, 0.64, 1, white); patch(0, 1, 0.36, 0.64, white);
}

/** Every piece for a picture this wide, from the back to the front. */
export function pieces(W) {
  const out = [], wide = W > 200, sea = 62, sun = { x: wide ? W * 0.36 : W * 0.3, y: 30, r: 9.5 };
  const back = kit(out, 0, 0);
  // The sky: rays cut from the sun outwards, two blues turn about.
  const rays = 26, far = W * 1.3, clip = ([x, y]) => [x, Math.min(y, sea + 1)];
  for (let i = 0; i < rays; i++) { const a = (i / rays) * Math.PI * 2, b = ((i + 1) / rays) * Math.PI * 2, p = (w, r) => [sun.x + Math.cos(w) * r, sun.y + Math.sin(w) * r]; const down = (w) => { const s = Math.sin(w), r = s > 0.02 ? Math.min(far, (sea + 1 - sun.y) / s) : far; return p(w, r); }; back([p(a, sun.r + 5), down(a), down(b), p(b, sun.r + 5)].map(clip), i % 2 ? sky : lapis, { grain: a + 1.3, rim: 0.24 }); }
  for (let i = 0; i < 26; i++) { const a = ((i - 0.5) / 26) * Math.PI * 2, b = ((i + 0.5) / 26) * Math.PI * 2, p = (w, r) => [sun.x + Math.cos(w) * r, sun.y + Math.sin(w) * r]; back([p(a, sun.r), p((a + b) / 2, sun.r + 5.3), p(b, sun.r)], i % 2 ? giallo : sienna, { rim: 0.2 }); back([p(a, sun.r), p((a + b) / 2, sun.r + 5.3), p((a + b) / 2, sun.r + 5), p(a, sun.r + 0.1)], lapis, { rim: 0 }); }
  back(Array.from({ length: 40 }, (_, i) => [sun.x + Math.cos((i / 40) * 6.2832) * sun.r, sun.y + Math.sin((i / 40) * 6.2832) * sun.r]), giallo, { seed: 0.4 });
  // The far shore and the second fort.
  if (wide) { back([[-4, sea + 1], [-4, 51], [16, 47], [40, 50], [60, 55], [84, 58], [96, sea + 1]], bardiglio, { curved: false, seed: 0.2 }); }
  const right = wide ? W - 104 : W - 62;
  // The harbour, in rows of scallops: lapis, green and grey.
  const scales = (y, r, kind, i) => { for (let x = -r + (i % 2) * r; x < W + r * 2; x += r * 2) { const arc = (rad) => [...Array.from({ length: 13 }, (_, j) => { const a = Math.PI - (Math.PI * j) / 12; return [x + Math.cos(a) * rad, y - Math.sin(a) * rad * 0.78]; }), [x + rad, y + r * 0.7], [x - rad, y + r * 0.7]]; const seed = (k) => (x * k + y * 0.31) % 1; back(arc(r), white, { seed: seed(0.017), rim: 0.24 }); back(arc(r * 0.86), kind, { seed: seed(0.023), rim: 0.2 }); back(arc(r * 0.46), kind === verde ? lapis : verde, { seed: seed(0.031), rim: 0.2 }); } };
  // Rows of scales from the horizon to the viewer, each half covering the one behind.
  let turn = 0; const waves = (...rows) => { for (const [y, r] of rows) scales(y, r, turn % 2 ? verde : lapis, turn++); };
  back([[-4, sea], [W + 4, sea], [W + 4, sea + 6], [-4, sea + 6]], lapis); waves([66, 5.2]); 
  // The Ottoman fleet: each galley is slid into its place in turn.
  const fleet = wide ? [[26, 65, 0.86, 1.4, porphyry], [100, 66, 0.92, 2, porphyry], [146, 68, 0.96, 2.6, verde]] : [[16, 66, 0.72, 1.4, porphyry], [47, 68, 0.78, 2, verde]];
  for (const [x, y, s, when, stripe] of fleet) galley(out, x, y, s, 1, { when, long: 1.7, from: [-46, 0] }, stripe);
  waves([72.4, 6], [77.4, 6.8]);
  // Saint Elmo's walls on their rock, with the knights' flag above.
  const cut = kit(out, 0, 0);
  cut([[right - 22, 74.6], [right - 13, 68.6], [right - 2, 65], [W + 4, 61], [W + 4, 80], [right + 30, 79.4], [right + 2, 78.4], [right - 14, 77]], sienna, { seed: 0.7 });
  if (wide) { wall(out, right + 44, right + 74, 33, 52, 1, 0.3); wall(out, right + 6, right + 40, 45, 67, 3, 0.1); wall(out, right + 36, right + 82, 49, 69, 3, 0.5); wall(out, right + 78, right + 108, 42, 67, 3, 0.8); flag(out, right + 59, 28.6, 1.05); }
  else { wall(out, right + 24, right + 46, 34, 50, 1, 0.3); wall(out, right + 6, right + 32, 47, 67, 2.4, 0.1); wall(out, right + 28, right + 70, 50, 68, 2.4, 0.5); flag(out, right + 35, 29.6, 0.92); }
  const gate = wide ? right + 59 : right + 47; cut([[gate - 3.4, 69], [gate - 3.4, 60], [gate - 2.4, 57.6], [gate, 56.6], [gate + 2.4, 57.6], [gate + 3.4, 60], [gate + 3.4, 69]], black, { seed: 0.3 });
  for (const x of wide ? [right + 14, right + 23, right + 32, right + 88, right + 97] : [right + 12, right + 19, right + 26]) cut([[x - 1.2, 56.6], [x + 1.2, 56.6], [x + 1.2, 54], [x, 52.8], [x - 1.2, 54]], black, { rim: 0.2 });
  waves([83, 7.8]);
  if (wide) { galley(out, 62, 81.4, 1.2, 1, { when: 3, long: 1.8, from: [-60, 0] }, verde); }
  waves([91.4, 9], [98.4, 10], [106, 11]);
  // Shot from the walls: black stone balls, and white marble where they strike the water.
  const guns = wide ? [[right + 14, 56, 128, 74, 5.4], [right + 23, 56, 94, 73, 6], [right + 32, 56, 150, 88, 6.6], [right + 14, 56, 76, 90, 7.3], [right + 23, 56, 140, 78, 8]] : [[right + 12, 56, 50, 80, 5.4], [right + 19, 56, 34, 78, 6.2], [right + 26, 56, 60, 88, 7]];
  for (const [gx, gy, x, y, when] of guns) {
    for (const [dx, dy, r] of [[-3.4, 0, 1.9], [-6.2, -0.8, 2.5]]) cut(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 6.2832; return [gx + dx + Math.cos(a) * r * (1 + 0.12 * Math.cos(a * 5)), gy + dy - 2 + Math.sin(a) * r * (1 + 0.12 * Math.cos(a * 5))]; }), white, { when, long: 0.6, from: [-dx, 1], seed: Math.abs(dx * 0.1) % 1 });
    for (const [a, h] of [[-0.9, 6], [-0.35, 9], [0.25, 8], [0.85, 5.4]]) cut([[x - 1, y], [x + Math.sin(a) * h * 0.55 - 0.9, y - h * 0.55], [x + Math.sin(a) * h, y - h], [x + Math.sin(a) * h * 0.45 + 0.9, y - h * 0.5], [x + 1, y]], white, { when: when + 0.95, long: 0.35, from: [0, 4], seed: h * 0.1 });
    cut(Array.from({ length: 16 }, (_, i) => [x + Math.cos((i / 16) * 6.2832) * 1.7, y - 0.4 + Math.sin((i / 16) * 6.2832) * 1.7]), black, { when: when + 0.12, long: 0.95, from: [gx - x, gy - y] });
  }
  return out;
}

export const marble = (canvas, size) => lay(canvas, size, pieces, MATERIAL);
