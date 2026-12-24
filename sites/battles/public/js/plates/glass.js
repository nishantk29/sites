// Austerlitz in cut glass, the craft of the country it was fought in: colour laid over clear crystal, then ground away
// so the light comes through. The mist sinks, the sun comes up, and the column climbs the hill left open in the middle.
import { lay } from './pieces.js';
import { smooth } from './wool-drawing.js';

export const CRYSTAL = { sky: 0, amber: 1, cobalt: 2, ruby: 3, forest: 4, clear: 5, frost: 6, hill: 7, smoke: 8, gilt: 9, far: 10 };
const { sky, amber, cobalt, ruby, forest, clear, frost, hill, smoke, gilt, far } = CRYSTAL;

const MATERIAL = `
vec4 stuff(){float k=what.x,seed=what.y;vec3 c;float cut_=0.,soft=0.;
  if(k<.5){c=mix(vec3(.42,.62,.86),vec3(.99,.84,.66),smoothstep(0.,66.,at.y+8.*noise(at*.03)));cut_=1.;}else if(k<1.5)c=vec3(1.,.66,.16);else if(k<2.5)c=vec3(.03,.16,.66);else if(k<3.5)c=vec3(.80,.03,.10);else if(k<4.5)c=vec3(.04,.38,.27);else if(k<5.5)c=vec3(.93,.97,1.);else if(k<6.5){c=vec3(.90,.95,1.);soft=1.;}
  else if(k<7.5){c=mix(vec3(.20,.44,.56),vec3(.07,.24,.42),smoothstep(40.,100.,at.y));cut_=2.;}else if(k<8.5)c=vec3(.10,.13,.22);else if(k<9.5)c=vec3(.94,.68,.22);else{c=vec3(.52,.68,.84);cut_=2.;}
  vec2 d=(at-lamp)*vec2(.0085,.015);float pool=exp(-dot(d,d));float glint=0.,shade=0.;vec2 to=normalize(lamp-at+.01);
  if(cut_>.5&&cut_<1.5){ // The sky: long mitre cuts fanning out from the sun, as on the foot of a goblet.
    vec2 s=at-vec2(view.x*.5+(view.x>200.?46.:20.),29.);float a=atan(s.y,s.x),r=length(s);float n1=a*9.549,f=abs(fract(n1)-.5)*2.;float cell=hash(vec2(floor(n1),3.));float side=fract(n1)<.5?1.:-1.;
    shade=(f-.5)*.13+side*.06*cos(a*2.+lamp.x*.03);glint=pow(max(0.,1.-abs(f-.97)*18.),2.)*(.35+.65*cell);shade*=smoothstep(8.,40.,r)*.8;glint*=smoothstep(12.,70.,r)*.6;
  }else if(cut_>1.5){ // The hills: crossed cuts, each diamond ground to four small faces.
    vec2 g=vec2(at.x*.10+at.y*.13,at.x*.10-at.y*.13);vec2 f=fract(g)-.5;vec2 id=floor(g);float up=abs(f.x)>abs(f.y)?sign(f.x):0.,ri=abs(f.x)>abs(f.y)?0.:sign(f.y);vec2 face=normalize(vec2(up+ri,up-ri)+.001);shade=dot(face,to)*.20+(hash(id)-.5)*.10;glint=pow(max(0.,1.-min(.5-abs(f.x),.5-abs(f.y))*13.),2.)*.55+step(.86,hash(id+floor(lamp.x*.05)))*.22;
  }
  // Coloured glass is darker where it is thick and glows where the light has come through it.
  float thick=noise(at*.09+seed*20.);vec3 col=c*(.74+.34*pool+shade*2.+.16*thick);col+=c*c*pow(noise(at*vec2(.16,.30)+lamp*.02+seed*9.),3.)*(k<.5?.12:1.3)*(1.-soft);
  float streak=smoothstep(.10,.0,abs(fract((at.x*.5+at.y*.22-lamp.x*.15)*.075+seed)-.5));if(k>.5&&cut_<.5)col+=vec3(1.)*streak*.18;
  col+=vec3(1.,.98,.94)*glint*(.35+.65*pool);
  // The bevel: one side catches the sun, the other holds the dark, with a little colour split between.
  float w=edge;float bev=smoothstep(.0,.14,w);float turn=dot(n,to);vec3 split=vec3(turn,turn*.96+.05*sin(at.x*.7),turn*.90+.1*cos(at.y*.6));vec3 face=mix(c*.42,vec3(1.,.99,.96),smoothstep(-.35,.75,split));col=mix(col,face,bev*(cut_>.5?.55:.86));col+=vec3(1.)*pow(max(0.,1.-abs(w-.12)*7.),4.)*.45*(.4+.6*pool);
  float alpha=1.;if(soft>.5){float g=noise(q*3.)*.10;col=vec3(.93,.965,1.)*(.92+.12*pool)+g-.05;float into=1.-pow(clamp(length((q-vec2(what.z,what.w))/vec2(30.,6.5)),0.,1.),2.);alpha=.72*into*(.75+.4*noise(q*vec2(.06,.3)));}
  return vec4(col,alpha);}`;

const circle = (x, y, r, n = 20, squash = 1) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r * squash]);
function kit(out, x, y, s = 1, flip = 1, base = {}) { let k = 0; return (points, kind, { curved = true, ...extra } = {}) => { const { rim = 0.5, ...rest } = extra; out.push({ seed: (x * 0.13 + ++k * 0.618) % 1, kind, rim, ...base, ...rest, outline: (curved ? smooth(points, true, 5) : points).map(([u, v]) => [x + u * s * flip, y + v * s]) }); }; }

/** The hill: its height at any place across the picture. */
export const ridge = (W, x) => { const u = (x - W / 2) / (W > 200 ? 62 : 46); return 84 - 25 * Math.exp(-u * u) + Math.sin(x * 0.09) * 0.8; };

/** A foot soldier in step, facing right, about 34 high. `coat` and `hat` tell the armies apart. */
function soldier(out, x, y, s, flip, { coat, hat, step = 1 }, base) {
  const cut = kit(out, x, y, s, flip, base), k = step;
  cut([[-3, -15], [1, -15], [1.5 - 4 * k, -7], [-1 - 6 * k, -1], [-3 - 6 * k, -1.4], [-3.4 - 3 * k, -8]], coat, { rim: 0.32 }); cut([[-3.4 - 6.4 * k, -2], [-0.4 - 6 * k, -2.2], [1.6 - 6 * k, 0], [-3.4 - 6.6 * k, 0.4]], coat, { rim: 0.2 });
  cut([[-2, -15], [3.4, -15], [4 + 2.6 * k, -8], [3 + 3 * k, -1], [0.6 + 3 * k, -1], [0.6 + 2 * k, -7]], coat, { rim: 0.36 }); cut([[0.4 + 3 * k, -2], [3.4 + 3 * k, -2], [6.4 + 3 * k, 0.2], [0.2 + 3 * k, 0.4]], coat, { rim: 0.2 });
  cut([[-7.6, -25.6], [-3.6, -26.4], [-3, -17], [-7, -16.6]], coat, { curved: false, rim: 0.3 });
  cut([[-4, -26], [0, -27.4], [4, -26], [4.4, -20], [3.8, -14], [-2, -13.4], [-6.4, -10.4], [-4.4, -18]], coat); cut([[1.2, -26.4], [3.8, -25.6], [4, -16], [1.8, -15.4]], clear, { rim: 0.26 });
  cut([[-3.8, -25.4], [-1, -13.6], [0.8, -13.8], [-2, -26]], clear, { curved: false, rim: 0.2 });
  cut([[6.4, -41], [7.6, -41], [7.8, -14], [6, -14]], clear, { curved: false, rim: 0.2 }); cut([[6.5, -41], [7, -49], [7.5, -41]], clear, { curved: false, rim: 0.14 });
  cut([[-1.6, -25], [1.6, -24.8], [5, -18.4], [8.6, -17], [8, -14.8], [3.6, -15.6], [-0.4, -20]], coat, { rim: 0.36 }); cut(circle(7.6, -16, 1.4, 9), clear, { curved: false, rim: 0.2 });
  cut(circle(1, -30, 3.2, 14), clear, { curved: false, rim: 0.34 });
  if (hat) { cut([[-3, -31], [-3.6, -40], [5, -40], [4.4, -31]], coat, { curved: false, rim: 0.34 }); cut([[-3, -31.4], [6.6, -31], [6.4, -30], [-3, -30.4]], clear, { curved: false, rim: 0.14 }); cut(circle(1.4, -35.4, 1.6, 10), clear, { curved: false, rim: 0.2 }); cut([[1, -40], [-0.4, -46], [1.6, -49], [3, -45], [2.4, -40]], ruby, { rim: 0.28 }); }
  else { cut([[-3.4, -31], [-2.6, -36], [1, -38], [4.6, -36], [5, -31]], coat, { rim: 0.3 }); cut([[-2.8, -36], [-5, -44], [1, -47], [6.4, -43.6], [4.8, -36]], coat, { rim: 0.4 }); }
}

/** A standard: a pole, a square of three colours and a gilt bird. */
function standard(out, x, y, s, base) { const cut = kit(out, x, y, s, 1, base); cut([[-0.7, 0], [0.7, 0], [0.7, -58], [-0.7, -58]], gilt, { curved: false, rim: 0.2 }); [cobalt, clear, ruby].forEach((c, i) => cut([[1 + i * 7.4, -55 + i * 0.8], [8.2 + i * 7.4, -54.4 + i * 0.8], [8.2 + i * 7.4, -36.4 + i], [1 + i * 7.4, -37 + i]], c, { curved: false })); cut([[-1, -58], [-2, -63], [-9, -69], [-8, -61], [-3, -58.6]], gilt, { rim: 0.3 }); cut([[1, -58], [2, -63], [9, -69], [8, -61], [3, -58.6]], gilt, { rim: 0.3 }); cut([[-2.4, -57], [-2.6, -64], [0, -69], [2.6, -68], [1.8, -65.6], [2.4, -57]], gilt, { rim: 0.3 }); }

/** Every piece for a picture this wide, back to front. */
export function facets(W) {
  const out = [], wide = W > 200, cut = kit(out, 0, 0), mid = W / 2, sun = mid + (wide ? 46 : 20);
  cut([[-3, -3], [W + 3, -3], [W + 3, 103], [-3, 103]], sky, { curved: false, rim: 0 });
  // The sun, cut as a star of long points round a clear boss.
  const sunY = 29, ray = (i, n, r0, r1, half) => { const a = (i / n) * 6.2832 - 1.5708, p = (r, d) => [sun + Math.cos(a + d) * r, sunY + Math.sin(a + d) * r]; return [p(r0, 0), p((r0 + r1) * 0.42, half), p(r1, 0), p((r0 + r1) * 0.42, -half)]; }, rise = { when: 0.05, long: -5.5, from: [0, 42] };
  for (let i = 0; i < 16; i++) cut(ray(i, 16, 8, i % 2 ? 15 : 21, 0.15), i % 2 ? clear : amber, { curved: false, ...rise }); cut(circle(sun, sunY, 9.4, 32), amber, { curved: false, ...rise, rim: 0.9 }); for (let i = 0; i < 8; i++) cut(ray(i, 8, 0.6, 7.4, 0.3), i % 2 ? amber : clear, { curved: false, ...rise, rim: 0.3 });
  const line = (f, a, b, step = 4) => { const p = []; for (let x = a; x <= b; x += step) p.push([x, f(x)]); return p; };
  cut([...line((x) => 66 - 5 * Math.sin(x * 0.045 + 1) - 3 * Math.sin(x * 0.11), -6, W + 8), [W + 6, 103], [-6, 103]], far, { curved: false });
  // The hill top empties: the army on it marches down to both sides after the weak wing it was shown.
  const allies = wide ? [[-112, -26, 1.4], [-98, -30, 1.1], [-84, -34, 0.8], [58, 34, 0.8], [71, 30, 1.1], [84, 26, 1.4], [97, 24, 1.7], [110, 20, 2]] : [[36, 20, 0.8], [50, 26, 1.1]], fs = wide ? 0.62 : 0.56;
  cut([...line((x) => ridge(W, x), -6, W + 8, 3), [W + 6, 103], [-6, 103]], hill, { curved: false });
  allies.forEach(([to, from, when], i) => { const x = mid + to, y = ridge(W, x) + 3; soldier(out, x, y, fs, Math.sign(to), { coat: forest, hat: false, step: i % 2 ? 1 : 0.5 }, { when, long: -5, from: [(from - to), ridge(W, mid + from) + 3 - y] }); });
  // The column: through the mist and up the middle to the top.
  const column = wide ? [[-52, 5.6], [-39, 5.4], [-26, 5.2], [-13, 5]] : [[-46, 5.4], [-32, 5.2], [-18, 5]], cs = wide ? 0.86 : 0.8;
  const place = (dx) => [mid + dx, ridge(W, mid + dx) + 4]; { const [x, y] = place(wide ? 1 : -5); standard(out, x, y, wide ? 0.8 : 0.72, { when: 4.9, long: -5.2, from: [-22, 46] }); }
  column.forEach(([dx, when], i) => { const [x, y] = place(dx); soldier(out, x, y, cs, 1, { coat: cobalt, hat: true, step: i % 2 ? 1 : 0.6 }, { when, long: -5.2, from: [-22, 46] }); });
  // Mist in the low ground, sinking as the sun climbs.
  for (let i = 0; i < (wide ? 9 : 5); i++) { const x = (i + 0.5) * (W / (wide ? 9 : 5)), y = 79 + (i % 3) * 5, w = 26 + (i % 2) * 9; cut([[x - w, y + 2], [x - w * 0.6, y - 4], [x - w * 0.1, y - 6], [x + w * 0.5, y - 4], [x + w, y + 1], [x + w * 0.5, y + 5], [x - w * 0.4, y + 6]], frost, { when: 0.6 + i * 0.1, long: -8, from: [i % 2 ? 14 : -14, -26 + (i % 3) * 5], rim: 0, cast: false, grain: x, extra: y }); }
  return out;
}

export const glass = (canvas, size) => lay(canvas, size, facets, MATERIAL);
