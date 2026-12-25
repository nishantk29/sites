// First Panipat in enamel on gold, the jewellers' work of Mughal courts: clear red glass over an engraved ground, and
// every colour kept apart by a gold wire. The guns hold the middle while the horse archers ride round behind.
import { lay } from './pieces.js';
import { smooth } from './wool-drawing.js';

export const GLASS = { crimson: 0, emerald: 1, lapis: 2, white: 3, turquoise: 4, gold: 5, saffron: 6, slate: 7, skin: 8, night: 9, wine: 10 };
const { crimson, emerald, lapis, white, turquoise, gold, saffron, slate, skin, night, wine } = GLASS;

const MATERIAL = `
vec4 stuff(){float k=what.x,seed=what.y;vec3 c,deep;float clear_=1.;
  if(k<.5){deep=vec3(.36,.004,.045);c=vec3(.93,.035,.11);}else if(k<1.5){deep=vec3(.0,.13,.07);c=vec3(.02,.60,.30);}else if(k<2.5){deep=vec3(.006,.03,.24);c=vec3(.05,.24,.86);}else if(k<3.5){deep=vec3(.80,.78,.74);c=vec3(.98,.96,.92);clear_=0.;}
  else if(k<4.5){deep=vec3(.02,.42,.46);c=vec3(.16,.78,.78);clear_=.25;}else if(k<5.5){deep=vec3(.55,.31,.07);c=vec3(1.,.74,.27);clear_=0.;}else if(k<6.5){deep=vec3(.80,.32,.01);c=vec3(1.,.66,.10);clear_=.6;}else if(k<7.5){deep=vec3(.20,.25,.33);c=vec3(.48,.56,.66);clear_=.2;}
  else if(k<8.5){deep=vec3(.70,.38,.24);c=vec3(.88,.58,.40);clear_=0.;}else if(k<9.5){deep=vec3(.02,.015,.03);c=vec3(.08,.06,.10);clear_=0.;}else{deep=vec3(.20,.004,.03);c=vec3(.56,.012,.07);}
  vec2 d=(at-lamp)*vec2(.0085,.017);float pool=exp(-dot(d,d)*1.1);
  // Engraving under the clear glass: fine waves cut in rings, which flash as the light goes by.
  vec2 m=at-vec2(view.x*.45,32.);float a=atan(m.y,m.x),r=length(m);float petals=sin(a*48.);float wave=sin(r*2.1+petals*.85*smoothstep(4.,30.,r));float cut_=wave*.5+.5;float flash=pow(max(0.,cos(a*4.+(lamp.x-at.x)*.03+wave*.5+petals*.4)),3.);
  float depth=mix(.50,.86,cut_)*(.62+.5*pool)+flash*.30;depth=mix(.72+.2*noise(q*.5),depth,clear_);vec3 col=mix(deep,c,clamp(depth,0.,1.15));
  // The glass is domed a little inside each cell and pools dark against the wire.
  float gloss=smoothstep(.16,.0,abs(d.x*1.2+d.y*.7+noise(at*.05)*.3-.12))*pool;col*=.70+.50*pool;col+=vec3(1.,.95,.9)*gloss*.16;col+=vec3(1.,.8,.6)*step(.9965,hash(floor(q*5.)))*.25*clear_;
  float w=edge;if(k>4.5&&k<5.5){float g=noise(q*1.4+lamp*.08);col=mix(deep,c,.45+.5*g)*(.7+.55*pool)+vec3(1.,.9,.6)*pow(g,5.)*.8*pool;}
  col*=1.-.42*smoothstep(.0,.42,w)*(1.-smoothstep(.42,.5,w));
  // The wire: round, bright on the side towards the lamp.
  float wire=smoothstep(.42,.52,w);float side=dot(n,normalize(lamp-at+.01));float round_=1.-abs(w-.74)*3.;vec3 g=mix(vec3(.38,.19,.04),vec3(1.,.77,.32),clamp(.45+.34*side+.28*round_,0.,1.))*(.72+.55*pool)+vec3(1.,.93,.72)*pow(max(0.,.5+.35*side+.3*round_),6.)*.45*pool;col=mix(col,g,wire);
  return vec4(pow(col,vec3(.92)),1.);}`;

const circle = (x, y, r, n = 20, squash = 1) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r * squash]);
function kit(out, x, y, s = 1, flip = 1, base = {}) { let k = 0; return (points, kind, { curved = true, ...extra } = {}) => { const { rim = 0.42, ...rest } = extra; out.push({ seed: (x * 0.13 + ++k * 0.618) % 1, kind, rim, ...base, ...rest, outline: (curved ? smooth(points, true, 5) : points).map(([u, v]) => [x + u * s * flip, y + v * s]) }); }; }
/** A wire drawn along a line, as a thin gold piece. */
function wire(cut, pts, w, kind = gold, extra = {}) { const p = pts.length > 2 ? smooth(pts, false, 4) : pts, side = (sign) => p.map(([x, y], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - ((b[1] - a[1]) / l) * w * sign, y + ((b[0] - a[0]) / l) * w * sign]; }); cut([...side(1), ...side(-1).reverse()], kind, { curved: false, rim: 0.18, ...extra }); }

function elephant(out, x, y, s, base) {
  const cut = kit(out, x, y, s, 1, base);
  wire(cut, [[90, 28], [95, 40], [93, 52]], 1, slate); cut([[50, 48], [61, 49], [60, 64], [61, 77], [51, 77], [50, 63]], night); cut([[68, 46], [80, 46], [78, 62], [79, 77], [69, 77], [68, 62]], night);
  cut([[30, 22], [40, 13], [56, 10], [74, 12], [86, 20], [92, 34], [90, 47], [84, 53], [60, 56], [42, 54], [32, 46]], slate);
  cut([[34, 46], [47, 49], [46.4, 64], [48, 78], [36, 78], [35, 63]], slate); cut([[76, 45], [91, 41], [89, 60], [91, 78], [79, 78], [78, 63]], slate);
  for (const [u, v] of [[38, 77], [42, 77.4], [46, 77], [81, 77], [85, 77.4], [89, 77]]) cut(circle(u, v, 1.7, 10), white, { curved: false, rim: 0.2 });
  // The cloth, the canopied seat and those in it.
  cut([[45, 10.5], [60, 9], [76, 11], [81, 27], [80, 41], [62, 44], [43, 42], [41, 27]], emerald, { curved: false }); cut([[48, 14], [60, 12.6], [73, 14.4], [77, 27], [76, 36], [62, 39], [47, 37.4], [45, 27]], crimson, { curved: false }); cut(circle(61, 26, 7.6), saffron, { curved: false }); for (let i = 0; i < 8; i++) { const a = i * 0.7854; cut([[61, 26], [61 + Math.cos(a - 0.3) * 4.4, 26 + Math.sin(a - 0.3) * 4.4], [61 + Math.cos(a) * 6.8, 26 + Math.sin(a) * 6.8], [61 + Math.cos(a + 0.3) * 4.4, 26 + Math.sin(a + 0.3) * 4.4]], i % 2 ? turquoise : white, { rim: 0.2 }); }
  for (let i = 0; i < 8; i++) cut(circle(45.5 + i * 4.7, 44.6 + Math.sin(i * 0.45) * 0.8, 1.5, 9), gold, { curved: false, rim: 0.2 });
  cut([[52, -8], [54, -18], [60, -21], [66, -18], [68, -8]], skin, { rim: 0.3 }); cut([[53, 0], [54, -8], [60, -10], [66, -8], [67, 0]], lapis); cut([[53, -14], [55, -21], [60, -24], [65, -21], [67, -14], [60, -16]], saffron);
  cut([[46, 10], [44, -2], [76, -2], [74, 11]], turquoise, { curved: false }); for (let i = 0; i < 4; i++) cut([[47.4 + i * 6.8, 8], [47 + i * 6.8, 1], [52 + i * 6.8, 1], [52 + i * 6.8, 8]], crimson, { curved: false, rim: 0.24 });
  for (const u of [46, 73]) cut([[u, -2], [u + 1.4, -2], [u + 1.4, -30], [u, -30]], gold, { curved: false, rim: 0.14 }); cut([[41, -29], [46, -37], [56, -41], [60, -47], [64, -41], [74, -37], [79, -29], [60, -31]], crimson); cut([[42, -28], [60, -31], [79, -28], [78, -25], [60, -27.6], [43, -25]], saffron, { curved: false });
  // Head: ear, trunk, tusk, and a jewelled plate on the brow.
  cut([[6, 22], [1, 33], [-1, 46], [1, 57], [7, 63], [13.6, 61], [13, 57], [8.4, 55], [8, 47], [10, 39], [16, 33], [14, 24]], slate); cut([[30, 20], [25, 9], [15, 7], [7, 13], [4, 24], [8, 33], [16, 38], [28, 37], [34, 29]], slate);
  cut([[12, 34], [6, 40], [-4, 41], [-9, 37], [-5, 44.6], [6, 46], [14, 40]], white); cut([[24, 13], [35, 11], [42, 21], [40, 33], [32, 40], [25, 32]], slate); cut([[27, 17], [34, 15.6], [38.4, 22], [36.8, 31], [32, 35], [28, 29]], skin, { rim: 0.24 });
  cut([[9, 11], [16, 7.4], [22, 9.6], [16, 24]], saffron, { curved: false }); cut(circle(15.6, 13, 2.4, 10), crimson, { curved: false, rim: 0.24 }); cut([[10, 22.4], [13, 20.8], [15.4, 22.6], [12.8, 24]], night, { rim: 0.22 });
  cut([[30, 8], [31, -4], [36, -8], [41, -3], [42, 9]], white); cut(circle(35, -11.4, 4.2, 14), skin, { curved: false }); cut([[30.4, -12], [32, -18], [37, -18.6], [40, -13], [35, -13.8]], lapis); wire(cut, [[32, -3], [24, -1], [18, 4]], 0.9, skin);
}

const HORSE = [[3, 23], [5, 17], [11, 10.5], [15, 7], [16.5, 1.5], [20, 6.5], [28, 10], [37, 18], [46, 22.5], [58, 23], [69, 19.5], [78, 23], [82, 31], [80.5, 40], [84, 46.5], [91, 52.5], [95, 60.5], [100, 64], [95, 67.5], [90, 63.5], [84, 56], [75, 50], [69, 43.5], [57, 43], [46, 41.5], [39, 41], [31, 45], [21, 46.5], [14, 51], [9, 58], [4.5, 56], [9, 47.5], [16, 41], [26, 38], [30, 32], [26.5, 24.5], [20, 21], [13, 25], [7, 27.5]];
/** A horse archer at the gallop, facing right, turned in the saddle to shoot. */
function archer(out, x, y, s, { horse, coat }, base) {
  const cut = kit(out, x, y, s, -1, base);
  cut([[33, 36], [38, 42], [30, 50], [24, 60], [20, 67], [16, 66], [20, 54], [25, 45]], night); cut([[68, 38], [76, 42], [75, 51], [86, 66], [80, 68], [70, 55], [62, 44]], night); cut([[77, 23], [86, 19], [97, 25], [104, 36], [96, 33], [87, 28], [80, 29]], night); cut(HORSE, horse);
  cut([[18, 5], [28, 9], [39, 18], [36, 21], [27, 15], [18, 10]], night, { rim: 0.24 }); cut(circle(12.6, 14.4, 1, 8), night, { curved: false, rim: 0 }); wire(cut, [[9.6, 12], [11, 18], [13, 25]], 0.55); wire(cut, [[11, 18], [24, 19], [42, 18]], 0.5);
  cut([[42, 20], [54, 22], [66, 20], [68, 33], [55, 37], [43, 33]], emerald); cut([[45, 23.4], [54, 25], [63, 23.4], [64.4, 31], [55, 34], [46, 31]], saffron, { rim: 0.26 });
  cut([[47, 20], [55, 21], [50, 34], [46, 43], [38, 47], [37, 43.6], [42, 38], [43, 28]], crimson === coat ? white : saffron); cut([[44, 24], [42, 12], [45, 2], [52, -1], [58, 3], [60, 12], [61, 24]], coat); wire(cut, [[43, 16], [51, 17.4], [60, 16]], 0.9);
  // The bow, drawn back over the horse's tail.
  const bow = [[74, -20], [79, -14], [77, -7], [80, 0], [77, 7], [79, 14], [73, 20]]; wire(cut, [[74, -20], [52, 1], [73, 20]], 0.26, white, { rim: 0 }); wire(cut, bow, 0.95, gold); wire(cut, [[51, 1], [84, 1]], 0.42, white, { rim: 0.1 }); cut([[84, -0.8], [88, 1], [84, 2.8]], gold, { curved: false, rim: 0.12 });
  cut([[53, -1], [64, -0.6], [78, -1.6], [79, 2.4], [64, 4], [54, 5]], coat); cut(circle(78.6, 0.6, 2, 9), skin, { curved: false, rim: 0.2 }); cut([[47, -3], [40, -1], [45, 5], [52, 4]], coat);
  cut([[46, -1], [45, -8], [49, -13], [55, -12], [58, -7], [55, -1], [50, 1.6]], skin); cut([[43, -8], [45, -16], [52, -22], [58, -15], [59, -9], [51, -11.6]], saffron); cut([[51, -21], [53, -28], [56, -22]], crimson, { rim: 0.24 });
}

/** A gun behind its cart: a wheel, a tall shield and a barrel, tied to the next with rope. */
function cart(out, x, y, s, fire) {
  const cut = kit(out, x, y, s); cut([[-12, -4], [-10, -32], [-4, -36], [2, -32], [4, -4]], emerald, { curved: false }); cut([[-9, -7], [-7.4, -29], [-4, -31.6], [-0.4, -29], [1, -7]], turquoise, { curved: false, rim: 0.3 });
  cut([[-4, -29], [-1.4, -22], [-4, -15], [-6.6, -22]], crimson, { curved: false }); cut(circle(-4, -10.6, 2, 10), saffron, { curved: false, rim: 0.24 });
  cut([[-14, -17], [-2, -19.4], [22, -21.4], [24, -22.6], [24, -13.6], [22, -14.6], [-2, -12], [-14, -12.6], [-16.4, -14.8]], gold, { curved: false, rim: 0.3 }); for (const u of [0, 10, 18]) cut([[u, -20.4 - u * 0.05], [u + 1.7, -20.6 - u * 0.05], [u + 1.7, -12.4 - u * 0.1], [u, -12.2 - u * 0.1]], crimson, { curved: false, rim: 0.2 });
  cut(circle(0, -4, 10.4, 26), saffron, { curved: false }); cut(circle(0, -4, 8.4, 22), night, { curved: false, rim: 0.24 }); for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.2, p = (r, d) => [Math.cos(a + d) * r, -4 + Math.sin(a + d) * r]; cut([p(1.6, -0.5), p(8.2, -0.11), p(8.2, 0.11), p(1.6, 0.5)], white, { curved: false, rim: 0.2 }); } cut(circle(0, -4, 2.7, 12), crimson, { curved: false, rim: 0.3 });
  for (const when of fire) { for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 1.9, r = i % 2 ? 11 : 17, p = (q, d) => [25 + Math.cos(a + d) * q, -18 + Math.sin(a + d) * q]; cut([p(1.4, -0.4), p(r * 0.55, -0.16), p(r, 0), p(r * 0.55, 0.16), p(1.4, 0.4)], i % 2 ? crimson : saffron, { when: when + i * 0.012, long: 0.3, from: [-9 * s, 0], rim: 0.26 }); } cut(circle(27, -18, 3, 12), white, { curved: false, when: when + 0.1, long: 0.3, from: [-6, 0], rim: 0.26 }); }
}

/** One flowering plant, set in rows over the ground as in a prayer carpet. */
function plant(out, x, y, s, k) {
  const cut = kit(out, x, y, s, k % 2 ? 1 : -1); for (const [u, v] of [[0, -10], [-4.6, -7], [4.6, -7.4]]) wire(cut, [[0, 0], [u * 0.3, v * 0.6], [u, v]], 0.28, emerald, { rim: 0.12 });
  cut([[0, 0], [-3.4, -2], [-6, -1.6], [-3, 0.6]], emerald, { rim: 0.2 }); cut([[0, 0], [3.4, -2.4], [6.2, -2], [3, 0.6]], emerald, { rim: 0.2 });
  const [a, b] = [[white, saffron], [turquoise, white], [saffron, crimson]][k % 3]; for (const [u, v, r] of [[0, -12, 2], [-5, -8.4, 1.4], [5, -8.8, 1.4]]) { for (let i = 0; i < 5; i++) { const w = i * 1.2566 - 1.57; cut(circle(u + Math.cos(w) * r * 0.95, v + Math.sin(w) * r * 0.95, r * 0.72, 9), a, { curved: false, rim: 0.2 }); } cut(circle(u, v, r * 0.55, 8), b, { curved: false, rim: 0.14 }); }
}

/** Every cell for a picture this wide, back to front. */
export function cells(W) {
  const out = [], wide = W > 200, cut = kit(out, 0, 0), ground = 74;
  cut([[-3, -3], [W + 3, -3], [W + 3, ground + 1], [-3, ground + 1]], crimson, { curved: false, rim: 0 }); cut([[-3, ground], [W + 3, ground], [W + 3, 104], [-3, 104]], wine, { curved: false, rim: 0 });
  // A scalloped arch of cloud along the top, a sun with a face of plain gold, and rows of plants.
  for (let x = -6, i = 0; x < W + 12; x += 13, i++) { cut([[x, -4], [x + 0.6, 4], [x + 6.5, 9.4], [x + 12.4, 4], [x + 13, -4]], i % 2 ? lapis : emerald, { curved: false }); cut([[x + 4, -2], [x + 4.4, 3], [x + 6.5, 5.6], [x + 8.6, 3], [x + 9, -2]], saffron, { curved: false, rim: 0.24 }); }
  const sx = wide ? W * 0.345 : W * 0.5; if (wide) { for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832, p = (r, d) => [sx + Math.cos(a + d) * r, 28 + Math.sin(a + d) * r]; cut([p(9.4, -0.13), p(i % 2 ? 13 : 16, 0), p(9.4, 0.13)], i % 2 ? saffron : gold, { curved: false, rim: 0.24 }); } cut(circle(sx, 28, 9.6, 34), saffron, { curved: false }); cut(circle(sx, 28, 6.6, 26), gold, { curved: false, rim: 0.3 }); }
  for (let row = 0; row < 2; row++) for (let x = 6 + row * 9, i = 0; x < W; x += 18, i++) plant(out, x, 84.5 + row * 11.5, 0.72 + row * 0.12, i + row);
  cut([[-3, ground - 1], [W + 3, ground - 1], [W + 3, ground + 0.6], [-3, ground + 0.6]], gold, { curved: false, rim: 0.2 });
  const guns = wide ? [[24, 3.4], [62, 4.1]] : [[17, 3.4]];
  for (const [x, when] of guns) { cart(out, x, ground + 0.6, wide ? 1.02 : 0.86, [when]); }
  if (wide) wire(cut, [[28, 66], [38, 71], [50, 66]], 0.5, saffron);
  // The elephants had never heard cannon. They are close at first, and shy away from it.
  const herd = wide ? (W > 290 ? [[W - 120, 0.52, 6.1], [W - 184, 0.56, 5.5]] : [[W - 156, 0.58, 5.5]]) : [[W - 66, 0.56, 5.2]];
  for (const [x, s, when] of herd) elephant(out, x, ground + 1 - 78 * s, s, { when, long: -1.6, from: [wide ? -13 : -8, 0] });
  // Then the riders come round both ends.
  const looks = [{ horse: white, coat: lapis }, { horse: saffron, coat: turquoise }, { horse: slate, coat: saffron }];
  const riders = wide ? [[W - 34, 15, 0.42, 7, 1], [W - 4, 86 - 36, 0.56, 7.5, 0]] : [[56, 18, 0.4, 6.4, 0]];
  for (const [x, y, s, when, look] of riders) archer(out, x, y, s, looks[look], { when, long: 2.6, from: [wide ? -150 : -70, y < 30 ? 0 : 6] });
  return out;
}

export const enamel = (canvas, size) => lay(canvas, size, cells, MATERIAL);
