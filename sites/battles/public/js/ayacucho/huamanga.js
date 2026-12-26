// Ayacucho's art: the battlefield as one carved block of Huamanga stone, the white alabaster of Ayacucho, with small
// carved soldiers that carry a little paint and gold, as the city's carvers made them in the 1820s. This file is the
// only one that knows the style. It has its own small WebGL2 renderer: a carved ground, turned and cut figures drawn
// many at a time, a shadow map, cloth flags and powder smoke. No library.
import { rng, place, poseAt, smooth, fallTime } from '../engine/timeline.js';
import { SLAB, height, northZ, southZ, gullyX, gullyReach, mountain, onPlain, noise as noise2 } from './ground.js';
import { VOLLEYS, DURATION } from './battle.js';
import { STONE, COAT, TRIM, BLACK, GOLD, WOOD, TILE, LEAF, FLASH, LIMB, HIP, KNEE, GUN_GRIP, FLOATS,
  footSoldier, mount, fieldGun, tent, tuft, maguey, rock, flagCloth, lowSoldier, lowMount } from './figures.js';
import { house, tree, FARM, sideOf, roundFarm, trodden } from './country.js';
import { closeSoldier, closeMount } from './carving.js';
import { pathTable, pathAt, CYCLE, gait, drill, fall, FIRE } from './drill.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const HEAD = '"Ibarra Real Nova"';

const COLOURS = {
  patriot: { coat: rgb('#1d3a8c'), colombia: rgb('#d9a531'), peru: rgb('#b5382c') },
  royalist: { coat: rgb('#a8231f'), trim: rgb('#d2a23a') },
};

// ---------------------------------------------------------------------------------------------------------------
// The slab: the ground as a grid of points, with cut sides and a wooden board beneath.
// Each corner is 12 numbers: place, facing, wash colour and strength, kind (0 top, 1 cut side, 2 board), hollow shade.
function layGround() {
  const S = 0.7, nx = Math.round((SLAB.x1 - SLAB.x0) / S), nz = Math.round((SLAB.z1 - SLAB.z0) / S);
  const verts = [], index = [];
  const STRAW = rgb('#b3a24c'), MEADOW = rgb('#47672a');
  const mixc = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
  const ss = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  const ICHU = rgb('#ab9850'), PUNA = rgb('#5d6b3a'), BANK = rgb('#5e4c44');
  const GRASS = rgb('#5e7a2c'), WATER = rgb('#2a6a80'), ROCK = rgb('#7a5a6e'), EARTH = rgb('#b5762f');
  const rand = rng(1824);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = SLAB.x0 + (i / nx) * (SLAB.x1 - SLAB.x0), z = SLAB.z0 + (j / nz) * (SLAB.z1 - SLAB.z0);
    const h = height(x, z), e = 0.35;
    const n = [height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)];
    const l = Math.hypot(...n);
    // A hollow is darker: compare this point with the ground around it.
    let around = 0;
    for (const [dx, dz] of [[2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4], [1.7, 1.7], [-1.7, 1.7], [1.7, -1.7], [-1.7, -1.7]]) around += height(x + dx, z + dz);
    const hollow = Math.min(0.55, Math.max(0, (around / 8 - h) * 0.2));
    // Thin washes of colour, as on painted Huamanga pieces: grass on the plain, water in the ravines, rock on the mountain.
    const m = mountain(x, z), grow = x < 72 ? 1 : 0;
    const dn = Math.abs(z - northZ(x)), ds = Math.abs(z - southZ(x));
    let wash = GRASS, amount = 0;
    const t1 = noise2(x * 0.06, z * 0.06), t2 = noise2(x * 0.17 + 4, z * 0.17);
    // A ravine is a cut of dark rock with a thread of water at the bottom, and only where it is deep: up on the
    // mountain's flank it is a dry fold.
    const deep = 1 - ss(30, 58, x), nearest = Math.min(dn, ds);
    if (grow && nearest < 3.1 && deep > 0.05) {
      if (nearest < 0.75 && deep > 0.4) { wash = mixc(WATER, [0.75, 0.86, 0.88], 0.35 * rand()); amount = 0.92; }
      else { wash = mixc(BANK, EARTH, 0.25 * rand() + 0.3 * ss(1.6, 3.1, nearest)); amount = (0.82 - 0.2 * ss(2.2, 3.1, nearest)) * (0.4 + 0.6 * deep); }
    }
    else if (onPlain(x, z)) { wash = mixc(mixc(GRASS, STRAW, ss(0.5, 0.8, t1)), MEADOW, ss(0.55, 0.85, t2) * 0.65); amount = 0.78 + 0.12 * rand(); if (gullyReach(z) > 0.5 && Math.abs(x - gullyX(z)) < 2.2) { wash = EARTH; amount = 0.85; } }
    else if (m > 0.02) {
      // Condorcunca: ichu straw and puna green low down, bare violet-brown rock towards the crest.
      wash = mixc(mixc(ICHU, PUNA, ss(0.45, 0.8, t2) * 0.7), ROCK, ss(0.12, 0.7, m + (t1 - 0.5) * 0.25));
      amount = (0.86 - m * 0.22) * (0.78 + 0.22 * rand());
    }
    else { wash = EARTH; amount = 0.62; }
    verts.push(x, h, z, n[0] / l, n[1] / l, n[2] / l, wash[0], wash[1], wash[2], amount, 0, hollow);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    index.push(a, c, b, b, c, d);
  }
  // The cut sides of the block, and the board it stands on.
  const quad = (p, n, kind) => {
    const at = verts.length / 12;
    for (const q of p) verts.push(q[0], q[1], q[2], n[0], n[1], n[2], 0.25, 0.16, 0.1, kind === 2 ? 1 : 0, kind, 0);
    index.push(at, at + 1, at + 2, at + 1, at + 3, at + 2);
  };
  const edge = (from, to, n) => {
    const steps = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / S);
    for (let k = 0; k < steps; k++) {
      const a = [from[0] + ((to[0] - from[0]) * k) / steps, from[1] + ((to[1] - from[1]) * k) / steps];
      const b = [from[0] + ((to[0] - from[0]) * (k + 1)) / steps, from[1] + ((to[1] - from[1]) * (k + 1)) / steps];
      quad([[a[0], height(a[0], a[1]), a[1]], [b[0], height(b[0], b[1]), b[1]], [a[0], SLAB.floor, a[1]], [b[0], SLAB.floor, b[1]]], n, 1);
    }
  };
  edge([SLAB.x0, SLAB.z0], [SLAB.x0, SLAB.z1], [-1, 0, 0]); edge([SLAB.x1, SLAB.z0], [SLAB.x1, SLAB.z1], [1, 0, 0]);
  edge([SLAB.x0, SLAB.z0], [SLAB.x1, SLAB.z0], [0, 0, -1]); edge([SLAB.x0, SLAB.z1], [SLAB.x1, SLAB.z1], [0, 0, 1]);
  const o = 26, y = SLAB.floor;
  quad([[SLAB.x0 - o, y, SLAB.z0 - o], [SLAB.x1 + o, y, SLAB.z0 - o], [SLAB.x0 - o, y, SLAB.z1 + o], [SLAB.x1 + o, y, SLAB.z1 + o]], [0, 1, 0], 2);
  return { verts: new Float32Array(verts), index: new Uint32Array(index) };
}

// Place names cut into the stone and filled with gold. Drawn on a hidden 2D canvas in the headline face, then laid
// over the slab from above. Seen from behind Sucre's line (looking east), north is on the left, so the words read
// from north to south.
const PX = 10;
function writeNames(c2d) {
  const W = c2d.canvas.width, H = c2d.canvas.height;
  c2d.clearRect(0, 0, W, H);
  c2d.fillStyle = '#fff'; c2d.strokeStyle = '#fff'; c2d.textAlign = 'center'; c2d.textBaseline = 'middle';
  const X = (z) => (z - SLAB.z0) * PX, Y = (x) => (SLAB.x1 - x) * PX;
  const word = (text, x, z, size, italic, spacing = 0) => {
    c2d.font = `${italic ? 'italic 600' : '700'} ${size * PX}px ${HEAD}, Georgia, serif`;
    if ('letterSpacing' in c2d) c2d.letterSpacing = `${spacing * PX}px`;
    c2d.fillText(text, X(z) + (spacing * PX) / 2, Y(x));
  };
  word('Condorcunca', 70, 0, 5.6, false, 0.7);
  word('Ayacucho', -52, 0, 9, false, 1.2);
  word('9 de diciembre de 1824', -61.5, 0, 3.6, true, 0.15);
  word('Quinua', -74, -18, 3.4, true, 0.2);
  word('Jatunhuayco', -30, 47, 2.6, true, 0.3);
  word('Ventamayo', -30, -46.5, 2.6, true, 0.3);
  // An arrow down the slope towards the village, and a north point.
  c2d.lineWidth = 0.45 * PX; c2d.lineCap = 'round'; c2d.lineJoin = 'round';
  const line = (...p) => { c2d.beginPath(); p.forEach(([x, z], i) => c2d[i ? 'lineTo' : 'moveTo'](X(z), Y(x))); c2d.stroke(); };
  line([-71.5, -27], [-78.5, -27]); line([-76.3, -28.6], [-78.5, -27], [-76.3, -25.4]);
  line([-72, 48], [-72, 39]); line([-70.2, 41.4], [-72, 39], [-73.8, 41.4]);
  word('N', -72, 35.5, 3.4, false);
}

// ---------------------------------------------------------------------------------------------------------------
// Shaders. LIGHT is shared: sun, shadow and the look of the stone.
const LIGHT = `
uniform vec3 sun; uniform vec3 eye; uniform mat4 lightVp; uniform float night; uniform highp sampler2DShadow shade;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float shadowAt(vec3 w, float facing){
  vec4 p=lightVp*vec4(w,1.); vec3 q=p.xyz*.5+.5;
  if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.) return 1.;
  float bias=mix(.0042,.0014,clamp(facing,0.,1.)), s=0.;
  // Four soft taps (each already blends four texels) are enough and keep phones quick.
  for(int i=0;i<2;i++) for(int j=0;j<2;j++) s+=texture(shade, vec3(q.xy+(vec2(i,j)-.5)*(1.7/float(textureSize(shade,0).x)), q.z-bias));
  return s/4.;
}
// stone: 1 for bare alabaster, 0 for paint or wood. gold: 1 for gold leaf.
vec3 lightStone(vec3 colour, vec3 N, vec3 w, float stone, float gold, float hollow){
  vec3 V=normalize(eye-w); float facing=dot(N,sun), sh=shadowAt(w,facing);
  // Light bleeds a little way round an alabaster form, and where it is blocked the stone glows warm from inside.
  float lit=mix(clamp(facing,0.,1.), clamp((facing+.32)/1.32,0.,1.), .75*stone)*sh;
  vec3 sky=mix(vec3(.50,.44,.40), vec3(.62,.65,.72), N.y*.5+.5)*(1.-hollow);
  // In the dark theme the carving is seen by lamplight: less light from the room, and a warmer lamp.
  vec3 c=colour*(sky*mix(.34,.17,night)+mix(vec3(1.,.93,.82),vec3(1.,.80,.56),night)*1.5*lit);
  c+=colour*vec3(.95,.5,.26)*stone*(1.-lit)*.2;
  float sp=pow(max(dot(N,normalize(sun+V)),0.), mix(64.,22.,gold))*sh;
  c+=mix(vec3(.9,.88,.84)*.16*stone, vec3(1.,.8,.4)*.85, gold)*sp;
  c+=colour*pow(1.-max(dot(N,V),0.),3.)*.09*stone;
  // Bright stone rolls off softly instead of burning out to flat white.
  return 1.-exp(-c*1.3);
}
vec3 veined(vec3 base, vec2 at){
  float v=noise(at*.07+noise(at*.19)*2.2), fine=noise(at*.9);
  float vein=smoothstep(.46,.5,v)*smoothstep(.54,.5,v);
  float cloud=noise(at*.025+3.);
  return base*(.93+.05*fine+.06*cloud)*mix(vec3(1.),vec3(.86,.80,.72),vein*.8);
}`;
const STONE_COLOUR = 'vec3(.94,.895,.815)';

// The painted board behind the carving: a high clear sky, brushed cloud, and range behind range of the Andes, each paler
// than the one in front, with snow on the farthest. It is one triangle over the whole picture, drawn first.
const SKY_VS = `#version 300 es
uniform vec3 f, s, u; out vec3 ray;
void main(){ vec2 q=vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2))*2.-1.; ray=f+s*q.x+u*q.y; gl_Position=vec4(q,1.,1.); }`;
const SKY_FS = `#version 300 es
precision highp float;
in vec3 ray; uniform float day; uniform float dusk; uniform float warm; uniform vec3 haze; out vec4 o;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float range(float a, float seed, float wide){ return .55*noise(vec2(a*wide,seed))+.28*noise(vec2(a*wide*2.7,seed+7.))+.12*noise(vec2(a*wide*7.,seed+3.)); }
// A ridge where the noise folds over: sharp crests, wide flanks.
float sharp(vec2 p){ return 1.-abs(2.*noise(p)-1.); }
float crag(vec2 p){ return .66*sharp(p)+.25*sharp(p*vec2(2.3,3.1)+7.)+.09*sharp(p*vec2(5.1,9.)+3.); }
void main(){
  vec3 d=normalize(ray); float up=d.y/max(.15,length(d.xz)), a=atan(d.x,d.z)*3.;
  vec3 c=mix(haze, vec3(.30,.50,.74)*(.86+.2*day), smoothstep(.0,.62,up));
  // Cloud laid on with a dry brush: long strokes, thicker low down.
  float b=noise(vec2(a*1.6+noise(vec2(a*3.,up*9.))*.7, up*13.))*.65+noise(vec2(a*7.,up*46.))*.35;
  c=mix(c, vec3(1.,.97,.92), smoothstep(.5,.78,b)*smoothstep(.03,.12,up)*smoothstep(.75,.2,up)*.8);
  // Three ranges, the nearest first: each is cut into faces, a bright side and a dark side to every spur, with snow on the farthest.
  for(int i=2;i>=0;i--){ float k=float(i), wide=1.5+k*.8, seed=k*13.+2.;
    float top=.17-.045*k+(.13-.03*k)*(range(a,seed,wide)-.45)+(.03-.009*k)*(sharp(vec2(a*(5.+k*2.),seed))-.5)+.008*(sharp(vec2(a*19.,seed+5.))-.5);
    float on=smoothstep(top+.0015,top-.0015,up); if(on<=0.) continue;
    float deep=top-up, f=6.+k*1.5, bend=noise(vec2(a*f*.9,deep*9.+seed))-.5; vec2 q=vec2(a*f+deep*(sharp(vec2(a*1.7,seed))-.5)*14.+bend*1.1, deep*(9.+k*3.)+seed);
    float cut=crag(q), side=(crag(q+vec2(.06,0.))-cut)*3.8, lie=clamp(.5+side,0.,1.);
    vec3 m=k>1.5?mix(vec3(.40,.43,.32),vec3(.66,.62,.42),lie) : k>.5?mix(vec3(.38,.43,.46),vec3(.62,.62,.56),lie) : mix(vec3(.40,.45,.58),vec3(.66,.67,.72),lie);
    if(i==0) m=mix(m, mix(vec3(.66,.76,.93),vec3(1.,.99,.97),lie), smoothstep(-.012,.012,.075-deep+(cut-.5)*.09));
    c=mix(c, mix(m, haze, clamp(.42-.13*k+smoothstep(.0,.16,deep)*(.42-.1*k),0.,1.)), on); if(on>.99) break; }
  // The same sky late in the day, and by lamplight: deep blue, the snow still a little pale.
  c=mix(c, c*vec3(1.1,.9,.7)+vec3(.07,.03,.0), warm*smoothstep(.5,.0,up));
  c=mix(c, c*c*vec3(.25,.29,.41)+vec3(.012,.016,.034), dusk);
  o=vec4(c,1.);
}`;

const GROUND_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 wash; layout(location=3) in vec2 more;
uniform mat4 vp; out vec3 vW; out vec3 vN; out vec4 vWash; out vec2 vMore;
void main(){ vW=p; vN=n; vWash=wash; vMore=more; gl_Position=vp*vec4(p,1.); }`;
const GROUND_FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec4 vWash; in vec2 vMore;
uniform sampler2D names; uniform vec4 slab; uniform vec3 fog;
out vec4 o;
${LIGHT}
void main(){
  vec3 N=normalize(vN); float kind=vMore.x;
  vec3 c; float stone=1., gold=0.;
  if(kind>1.5){
    // The board: dark walnut, with the grain running east to west.
    float g=noise(vec2(vW.x*.12,vW.z*2.4)), far=length(vW.xz-vec2(9.,0.));
    c=mix(vec3(.17,.105,.07),vec3(.26,.165,.10),g)*(1.-smoothstep(95.,150.,far)*.75); stone=0.;
    c=lightStone(c,N,vW,0.,0.,0.);
    o=vec4(mix(c,fog,smoothstep(105.,150.,far)),1.); return;
  }
  if(kind>.5){
    // A cut side: saw marks across it.
    c=veined(${STONE_COLOUR}, vec2(vW.x+vW.z, vW.y*3.))*(.94+.05*sin(vW.y*9.+noise(vW.xz)*3.));
  } else {
    c=veined(${STONE_COLOUR}, vW.xz);
    // Chisel marks: short strokes that follow the fall of the ground.
    float steep=1.-N.y, tool=noise(vec2(vW.x*2.6+vW.y*3., vW.z*.9))-.5;
    N=normalize(N+vec3(tool,0.,noise(vW.xz*2.2)-.5)*(.14+steep*.9));
    // The paint is laid on by hand: uneven, and rubbed thin in places so the stone shows through.
    float wear=smoothstep(.25,.8,noise(vW.xz*.3)*.7+noise(vW.xz*1.6)*.5);
    c=mix(c, vWash.rgb*(.78+.34*noise(vW.xz*.6)+.12*noise(vW.xz*4.)), vWash.a*(.7+.3*wear));
    // The mountain: beds of darker rock, scrub in the hollows, and the mule path that climbs it in turns.
    float hill=smoothstep(3.5,8.,vW.y)*(1.-smoothstep(.0,.5,vMore.y));
    if(hill>0.){
      float bed=noise(vec2(vW.y*.9+noise(vW.xz*.16)*3.2, vW.z*.07+3.)), scrub=noise(vW.xz*.21+5.)*.65+noise(vW.xz*.9)*.35;
      c*=1.-hill*(.34*smoothstep(.52,.74,bed)-.05);
      c=mix(c, vec3(.36,.40,.24), hill*smoothstep(.56,.74,scrub)*.55);
      float turn=abs(fract(vW.y*.075)-.5)*2., way=abs(vW.z-mix(-7.,9.,turn)+(noise(vW.xz*.4)-.5)*2.);
      c=mix(c, vec3(.86,.78,.62), hill*smoothstep(.75,.35,way)*.75);
    }
    // Close to the eye the carver's hand shows: gouge strokes through the paint, and chips where the bare stone looks out.
    float hand=smoothstep(30.,5.,distance(eye,vW)); vec2 g=vW.xz;
    if(hand>0.){
      float stroke=noise(vec2(g.x*5.+noise(g*1.1)*4., g.y*1.5)), fine=noise(vec2(g.x*17.+noise(g*2.)*3., g.y*5.));
      c*=1.-hand*(.34*smoothstep(.56,.82,stroke)+.16*fine-.12);
      c=mix(c, ${STONE_COLOUR}*.92, hand*smoothstep(.86,.93,noise(g*2.7+9.))*.6);
      N=normalize(N+vec3(stroke-.5,0.,fine-.5)*hand*.42);
    }
    vec2 uv=vec2((vW.z-slab.x)/(slab.y-slab.x), (slab.w-vW.x)/(slab.w-slab.z));
    float a=texture(names,uv).r;
    float cut=a*(1.-a)*4.;
    c=mix(c*(1.-.45*cut), vec3(.80,.60,.22), smoothstep(.45,.75,a)*.93);
    gold=smoothstep(.45,.75,a); stone=1.-gold;
    // A painted border round the edge of the block: carmine between two lines of gold leaf.
    float edge=min(min(vW.x-slab.z, slab.w-vW.x), min(vW.z-slab.x, slab.y-vW.z));
    float band=1.-smoothstep(3.3,3.4,edge), line=(smoothstep(.5,.6,edge)-smoothstep(.95,1.05,edge))+(smoothstep(2.75,2.85,edge)-smoothstep(3.2,3.3,edge));
    c=mix(c, vec3(.50,.10,.09)*(.9+.2*noise(vW.xz*.8)), band*.94);
    // Between the gold lines a stepped band is inlaid in the colours of the cloth woven in this region: indigo ground,
    // orange stairs edged in cream, and a stepped diamond in each corner. Each step is one small square with a seam.
    vec2 dd=vec2(min(vW.x-slab.z, slab.w-vW.x), min(vW.z-slab.x, slab.y-vW.z));
    float across=(edge-1.05)/.34, along=(max(dd.x,dd.y)-1.05)/.34;
    float inner=step(0.,across)*step(across,5.);
    float row=floor(across), col=floor(along);
    vec3 indigo=vec3(.10,.17,.42), orange=vec3(.90,.47,.12), cream=vec3(.93,.87,.72);
    vec3 inlay=indigo;
    if(col<5.){
      float ax=abs(col-2.), ay=abs(row-2.); float reach=ax+ay;
      inlay = reach<.5?cream : reach<2.5?orange : indigo;
    } else {
      float k=mod(col-5.,10.); float tooth=(k<5.?k:9.-k)+1.;
      inlay = row<tooth-1.?orange : row<tooth?cream : indigo;
    }
    vec2 cell=fract(vec2(along,across));
    float seam=smoothstep(.0,.1,min(cell.x,cell.y));
    inlay*=(.8+.2*seam)*(.9+.2*noise(vW.xz*6.));
    c=mix(c, inlay, inner*band);
    c=mix(c, vec3(.80,.60,.22), line); gold=max(gold,line); stone=min(stone,1.-band);
  }
  o=vec4(lightStone(c,N,vW,stone,gold,vMore.y),1.);
}`;

// A figure: its mesh (each corner knows its limb and the point that limb swings about), then per figure where it
// stands, its turn, how far it has fallen and which way, size, two paints and how much paint is left, and the figure's
// moves: a1 is the stride (radians), how hard the legs work, how far the arms swing, and the weapon's pitch;
// a2 is a lifted left arm, the flash of a shot, how far the knees have given way, and the right arm.
const FIGURE_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float paint; layout(location=7) in vec4 rig;
layout(location=3) in vec3 at; layout(location=4) in vec4 pose; layout(location=5) in vec3 coat; layout(location=6) in vec4 trim;
layout(location=8) in vec4 a1; layout(location=9) in vec4 a2;
uniform mat4 vp; out vec3 vW; out vec3 vN; out float vPaint; out vec3 vCoat; out vec4 vTrim; out vec3 vL; out float vLuck;
vec3 rx(vec3 v, vec3 c, float a){ vec3 d=v-c; float s=sin(a), k=cos(a); return c+vec3(d.x, d.y*k-d.z*s, d.y*s+d.z*k); }
vec3 rn(vec3 v, float a){ float s=sin(a), k=cos(a); return vec3(v.x, v.y*k-v.z*s, v.y*s+v.z*k); }
void main(){
  vec3 q=p, m=n;
  int L=int(rig.w+.5); vLuck=fract(sin(pose.w*913.7)*437.5);              // each man's own number, from his height
  float st=a1.x, leg=a1.y, swing=a1.z, wp=a1.w, armL=a2.x, flash=a2.y, bend=a2.z, armR=a2.w;
  float raise=clamp(-wp/1.5708,0.,1.), PI=3.14159;
  if(L==1||L==2){ float a=sin(st+(L==2?PI:0.))*leg+bend*.7; q=rx(q,rig.xyz,a); m=rn(m,a); }
  else if(L==12||L==13){
    float ph=st+(L==13?PI:0.);
    float flex=-max(0.,cos(ph))*leg*1.3-bend*1.2; q=rx(q,rig.xyz,flex); m=rn(m,flex);
    float a=sin(ph)*leg+bend*.7; q=rx(q,vec3(rig.x,rig.y+.44,rig.z),a); m=rn(m,a);
  }
  else if(L==3){ float a=-sin(st)*swing+armL; q=rx(q,rig.xyz,a); m=rn(m,a); }
  else if(L==4){ float a=raise*1.2+armR; q=rx(q,rig.xyz,a); m=rn(m,a); }
  else if(L==5||L==9){
    if(L==9) q=rig.xyz+(q-rig.xyz)*flash;
    q=rx(q,vec3(.36,1.2,-.06),wp)+vec3(-.1,.42,-.05)*raise; m=rn(m,wp);
  }
  else if(L==6){ q=rx(q,rig.xyz,wp); m=rn(m,wp); }
  else if(L>=21&&L<=24){ float a=sin(st+(L==21?0.:L==22?.5:L==23?3.:3.5))*leg; q=rx(q,rig.xyz,a); m=rn(m,a); }
  else if(L>=31){                                                              // below the knee or the hock
    float ph=st+(L==31?0.:L==32?.5:L==33?3.:3.5), bend=(L<33?-1.25:.95)*max(0.,cos(ph))*leg; q=rx(q,rig.xyz,bend); m=rn(m,bend);
    float a=sin(ph)*leg; q=rx(q,vec3(rig.x,.92,L<33?-.62:.6),a); m=rn(m,a);
  }
  else if(L==27){ float a=(fract(vLuck*7.3)-.5)*.9*(1.-raise), k=cos(a), e=sin(a); vec3 d=q-rig.xyz; q=rig.xyz+vec3(d.x*k+d.z*e, d.y, d.z*k-d.x*e); m=vec3(m.x*k+m.z*e, m.y, m.z*k-m.x*e); }
  else if(L==25){ float a=sin(st*2.)*.12*leg; q=rx(q,rig.xyz,a); m=rn(m,a); }
  else if(L==26){ float a=sin(st*2.+1.)*.3*leg+.15; q=rx(q,rig.xyz,a); m=rn(m,a); }
  float c=cos(pose.x), s=sin(pose.x);
  mat3 turn=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  q=turn*(q*pose.w); m=turn*m;
  vec3 ax=vec3(cos(pose.z),0.,sin(pose.z)); float ct=cos(pose.y), sn=sin(pose.y);
  q=q*ct+cross(ax,q)*sn+ax*dot(ax,q)*(1.-ct); m=m*ct+cross(ax,m)*sn+ax*dot(ax,m)*(1.-ct);
  vW=q+at; vN=m; vPaint=paint; vCoat=coat; vTrim=trim; vL=(L==0||L==27)?p-rig.xyz:p;
  gl_Position=vp*vec4(vW,1.);
}`;
const FIGURE_FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in float vPaint; in vec3 vCoat; in vec4 vTrim; in vec3 vL; in float vLuck;
out vec4 o;
${LIGHT}
// Soft-edged marks of the brush, as sharp as the picture allows: 1 inside, 0 outside.
float mark(float d, float w){ float e=fwidth(d)*.7+w; return smoothstep(e,-e,d); }
// A face as Huamanga's painters give one: warm skin, a touch of red on the cheek, brows, dark eyes, a moustache on some,
// hair at the sides and back. p is measured from the middle of the head, which looks towards -z.
vec3 faceAt(vec3 p){
  float own=fract(vLuck*13.7), x=abs(p.x), front=smoothstep(.02,-.05,p.z);
  vec3 skin=mix(vec3(.62,.40,.27), vec3(.93,.70,.54), own), hair=mix(vec3(.07,.05,.045), vec3(.22,.13,.08), fract(vLuck*5.1));
  vec3 c=skin*(.96+.08*noise(p.xy*40.));
  c=mix(c, c*vec3(1.12,.74,.66), front*.6*smoothstep(.05,.015,length(vec2(x-.088,p.y+.035))));
  float lid=length(vec2((x-.06)/.029,(p.y-.015)/.0135))-1.;
  c=mix(c, skin*.62, front*smoothstep(.55,.0,lid)*.55);
  c=mix(c, vec3(.86,.82,.75), front*mark(lid*.0135,.0008));
  c=mix(c, vec3(.06,.04,.035), front*mark(max(length(vec2(x-.057,p.y-.018))-.0125, lid*.0135),.0008));
  c=mix(c, hair*.7, front*mark(abs(lid*.0135-.001)-.0022,.0008)*smoothstep(.012,.02,p.y));
  c=mix(c, hair, front*mark(abs(p.y-.052+(x-.055)*(x-.055)*4.)-.0065*(1.4-x*6.),.001)*step(.022,x)*step(x,.108));
  c=mix(c, vec3(.50,.17,.14), front*mark(max(abs(p.y+.078+.6*x*x)-.0065, x-.036),.001));
  if(own>.42) c=mix(c, hair, front*mark(max(abs(p.y+.058+1.6*x*x)-.0105*(1.25-x*8.), x-.074),.001));
  float line=p.z+.045*noise(p.yx*60.)-(p.y>-.03?-.045:.03+(-.03-p.y)*1.2), grown=smoothstep(-.012,.012,line)*smoothstep(-.115,-.095,p.y);
  float ear=length(vec2((p.z-.005)/.036,(p.y-.012)/.045))-1.;
  return mix(c, hair*(.8+.5*noise(vec2(atan(p.x,p.z)*26.,p.y*14.))), grown*(1.-(1.-smoothstep(-.1,.1,ear))*step(.12,x)));
}
void main(){
  int id=int(vPaint+.5);
  if(id==8){ o=vec4(1.,.84,.5,1.); return; }
  vec3 stoneC=veined(${STONE_COLOUR}, vL.xy*9.+vW.xz*.3);
  // Hides: bay, chestnut, dark bay, dapple grey, black; a mane goes with each.
  float coat=fract(vLuck*3.3); vec3 hide=coat<.34?vec3(.40,.22,.13):coat<.6?vec3(.52,.27,.14):coat<.78?vec3(.24,.15,.11):coat<.92?vec3(.70,.67,.63)*(.82+.3*noise(vL.zy*16.)):vec3(.13,.11,.105);
  vec3 paint = id==1||id==13?vCoat : id==2?vTrim.rgb : id==10?faceAt(vL) : id==11?hide*(.92+.14*noise(vL.zy*7.)) : id==12?(coat>.34&&coat<.6?vec3(.40,.20,.10):vec3(.09,.075,.07))*(.75+.6*noise(vec2(vL.y*5.,vL.z*42.))) : id==14?vec3(.60,.62,.66) : id==3?vec3(.12,.105,.10) : id==4?vec3(.80,.60,.22) : id==5?vec3(.34,.21,.13) : id==6?vec3(.66,.29,.19) : id==15?vec3(.90,.86,.77) : vec3(.33,.42,.24);
  if(id==6){ // Tiles lie in courses up the slope, each fired a little differently.
    float up=abs(vL.z)*8.6, row=floor(up), run=floor((vL.x+.98)/.115); paint*=(.82+.36*fract(sin(row*37.1+run*91.7+sign(vL.z)*13.)*437.5))*(1.-.45*mark(fract(up)-.10,.05));
  }
  if(id==7){ // Leaves: dark within and below, lit on top, dabbed on; here and there the pink berries of the molle.
    float dab=noise(vL.xy*26.+vL.z*19.)*.6+noise(vL.zy*61.+vL.x*40.)*.4;
    paint=mix(vec3(.17,.26,.13), vec3(.45,.55,.25), clamp(smoothstep(.75,1.95,vL.y)*.75+(dab-.45)*1.1,0.,1.));
    paint=mix(paint, vec3(.72,.33,.30), smoothstep(.80,.88,noise(vL.xz*17.+vL.y*23.+vLuck*40.))*.55);
  }
  if(id==15){ // Lime wash over adobe: it has come away at the foot and in patches, and the courses of mud brick show.
    vec2 b=vec2(vL.x+vL.z, vL.y); float row=floor(b.y/.085), bare=smoothstep(.50,.62, noise(b*vec2(3.1,4.3)+vLuck*9.)*.62+noise(b*15.)*.22+.34*(1.-smoothstep(.08,.42,b.y)));
    vec2 k=vec2(fract((b.x+mod(row,2.)*.11)/.22)*.22, fract(b.y/.085)*.085); float joint=1.-mark(.008-min(min(k.x,.22-k.x),min(k.y,.085-k.y))+.004,.004);
    vec3 mud=vec3(.60,.43,.28)*(.86+.26*noise(vec2(row*7.1,floor((b.x+mod(row,2.)*.11)/.22)*3.3)))*(.72+.28*joint);
    paint*=.90+.13*noise(b*vec2(9.,2.5)); paint=mix(paint, mud, bare);
  }
  if(id==13){
    // The coat front: white belts crossed on chest and back with a brass plate, a row of buttons, a piped edge.
    float x=vL.x, y=vL.y, front=step(vL.z,0.), belt=min(abs(x-.6*y),abs(x+.6*y))*.857-.031;
    paint*=1.-.35*mark(abs(belt-.004)-.007,.002);
    paint=mix(paint, vTrim.rgb, front*mark(abs(x-.02)-.006,.001)*.8);
    paint=mix(paint, vec3(.86,.66,.26), front*mark(length(vec2(x+.012,mod(y+.5,.075)-.0375))-.0125,.001));
    paint=mix(paint, vec3(.93,.90,.83), mark(belt,.001));
    paint=mix(paint, vec3(.86,.66,.26), front*mark(max(abs(x),abs(y)*.8)-.038,.001));
  }
  // Paint wears thin in places, and a fallen figure loses it.
  float left = id==0 ? 0. : vTrim.a*(.86+.14*noise(vL.xy*14.+vL.z*5.));
  float gold = id==4 ? left : id==14 ? .55*left : 0.;
  vec3 N=normalize(gl_FrontFacing?vN:-vN);
  o=vec4(lightStone(mix(stoneC,paint,left), N, vW, 1.-left*.85, gold, 0.),1.);
}`;

const FLAG_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float paint;
layout(location=3) in vec3 at; layout(location=4) in vec4 pose;
uniform mat4 vp; uniform float time; out vec3 vW; out vec3 vN; out vec2 vUv; out float vCloth; out float vKind;
void main(){
  vec3 q=p, m=n; vCloth=step(8.5,paint); vUv=n.xy; vKind=pose.w;
  if(vCloth>.5){
    float wave=sin(n.x*6.5-time*3.4+pose.z)*.16*n.x+sin(n.x*11.-time*5.+n.y*3.)*.04*n.x;
    q.x+=wave; q.y-=n.x*n.x*.12; m=normalize(vec3(1.,0.,-cos(n.x*6.5-time*3.4+pose.z)*.9*n.x));
  }
  float c=cos(pose.x), s=sin(pose.x); mat3 turn=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  // A broken battalion's colour dips.
  float ct=cos(pose.y), st=sin(pose.y); q=vec3(q.x, q.y*ct-q.z*st, q.y*st+q.z*ct); m=vec3(m.x, m.y*ct-m.z*st, m.y*st+m.z*ct);
  vW=turn*q+at; vN=turn*m; gl_Position=vp*vec4(vW,1.);
}`;
const FLAG_FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec2 vUv; in float vCloth; in float vKind;
out vec4 o;
${LIGHT}
void main(){
  vec3 c=vec3(.34,.21,.13);
  if(vCloth>.5){
    vec2 u=vUv;
    if(vKind<.5){ c = u.y<.34?vec3(.86,.66,.18) : u.y<.67?vec3(.16,.26,.52) : vec3(.68,.18,.16); }          // Colombia
    else if(vKind<1.5){ c = (u.x<.33||u.x>.67)?vec3(.72,.19,.17):vec3(.93,.90,.84);                           // Peru, 1822
      if(length((u-vec2(.5,.5))*vec2(1.48,1.))<.13) c=vec3(.84,.62,.2); }
    else { float d=min(abs(u.x-u.y), abs(u.x+u.y-1.)); c=mix(vec3(.68,.16,.15), vec3(.93,.90,.84), smoothstep(.07,.1,d)); } // Cross of Burgundy
    // Woven cloth: fine threads show in the dye. The colours themselves stay as the real flags were.
    // Far off they blend, or they would draw a false check over the cloth.
    vec2 w=u*vec2(520.,360.), f=1.-smoothstep(vec2(.8),vec2(2.2),fwidth(w)); c*=.94+.045*sin(w.x)*f.x+.045*sin(w.y)*f.y;
    c*=1.-.16*(1.-smoothstep(.0,.03,min(min(u.y,1.-u.y),1.-u.x)))-.10*noise(u*vec2(3.,2.)+vKind*5.);   // hems, and a season of rain and sun
  }
  vec3 N=normalize(vN); if(dot(N,eye-vW)<0.) N=-N;
  vec3 lit=lightStone(c,N,vW,0.,0.,0.);
  o=vec4(mix(lit, c*.9, vCloth*.35),1.);
}`;

const SMOKE_VS = `#version 300 es
layout(location=0) in vec2 corner; layout(location=1) in vec4 at; layout(location=2) in float fade; layout(location=3) in float tint;
uniform mat4 vp; uniform vec3 right; uniform vec3 up; out vec2 vC; out float vFade; out float vTint;
void main(){ vC=corner; vFade=fade; vTint=tint; gl_Position=vp*vec4(at.xyz+(right*corner.x+up*corner.y)*at.w,1.); }`;
// tint: a whole number for what it is (0 powder smoke, 1 dust, 2 the flash of a shot) and a fraction that makes each one different.
const SMOKE_FS = `#version 300 es
precision highp float;
in vec2 vC; in float vFade; in float vTint; out vec4 o;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
void main(){
  float kind=floor(vTint+.001), seed=fract(vTint+.001)*60., r=length(vC);
  if(kind>1.5){
    // A tongue of fire with a few sparks of light round it; it adds light and hides almost nothing.
    float turn=atan(vC.y,vC.x), spike=pow(abs(cos(turn*2.5+seed)),7.)*(.55+.45*noise(vec2(turn*3.,seed)));
    float core=exp(-r*r*16.), glow=core*1.3+exp(-r*r*3.2)*.34*(1.-r)+spike*pow(max(0.,1.-r),2.2)*.9; glow*=step(r,1.);
    o=vec4(mix(vec3(1.,.50,.13),vec3(1.,.95,.78),clamp(core*1.6+spike*.25,0.,1.))*glow, min(1.,core))*vFade; return;
  }
  float curl=noise(vC*1.7+seed)*.62+noise(vC*4.3-seed)*.38, a=smoothstep(1.,.12,r+(curl-.5)*.75)*step(r,1.)*vFade;
  float top=clamp(.5+.42*vC.y+(curl-.5)*.9,0.,1.);
  vec3 smoke=mix(vec3(.66,.64,.63),vec3(1.,.98,.94),top), dust=mix(vec3(.62,.50,.36),vec3(.82,.70,.52),top);
  o=vec4((kind>.5?dust:smoke)*a, a); }`;

// Shadow pass: the same shapes, seen from the sun, depth only.
const DEPTH_FS = `#version 300 es
precision highp float; void main(){}`;
// The shadow pass runs the same vertex code; what it would hand to the painter becomes plain working values.
const depthOf = (vs) => vs.replace(/\bout (?=vec|float)/g, '');

// ---------------------------------------------------------------------------------------------------------------
const FIG = 22; // numbers per figure: place 3, pose 4, coat 3, trim 4, moves 8

export function create(canvas, army) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;
  const program = (vs, fs, names) => {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + src);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    return { prog, loc: Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)])) };
  };
  const LIT = ['vp', 'sun', 'eye', 'lightVp', 'shade', 'night'];
  let P;
  try {
    P = {
      ground: program(GROUND_VS, GROUND_FS, [...LIT, 'names', 'slab', 'fog']),
      figure: program(FIGURE_VS, FIGURE_FS, LIT),
      flag: program(FLAG_VS, FLAG_FS, [...LIT, 'time']),
      smoke: program(SMOKE_VS, SMOKE_FS, ['vp', 'right', 'up']),
      sky: program(SKY_VS, SKY_FS, ['f', 's', 'u', 'day', 'dusk', 'warm', 'haze']),
      groundDepth: program(depthOf(GROUND_VS), DEPTH_FS, ['vp']),
      figureDepth: program(depthOf(FIGURE_VS), DEPTH_FS, ['vp']),
      flagDepth: program(depthOf(FLAG_VS), DEPTH_FS, ['vp', 'time']),
    };
  } catch (e) { console.error(e); return null; }

  // The ground.
  const ground = layGround();
  const groundVao = gl.createVertexArray();
  gl.bindVertexArray(groundVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, ground.verts, gl.STATIC_DRAW);
  for (const [i, n, off] of [[0, 3, 0], [1, 3, 3], [2, 4, 6], [3, 2, 10]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, off * 4); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ground.index, gl.STATIC_DRAW);
  gl.bindVertexArray(null);

  // Names in gold.
  const names = gl.createTexture();
  const sheet = document.createElement('canvas');
  sheet.width = (SLAB.z1 - SLAB.z0) * PX; sheet.height = (SLAB.x1 - SLAB.x0) * PX;
  const c2d = sheet.getContext('2d');
  const scene = { onchange: null };
  const loadNames = () => {
    writeNames(c2d);
    gl.bindTexture(gl.TEXTURE_2D, names);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (scene.onchange) scene.onchange();
  };
  loadNames();
  if (document.fonts) Promise.all([document.fonts.load(`700 40px ${HEAD}`), document.fonts.load(`italic 600 40px ${HEAD}`)]).then(loadNames, () => {});

  // One batch per kind of figure: a mesh and a list of figures to draw with it.
  function batch(mesh, capacity, stride = FIG, layout = [[3, 3, 0], [4, 4, 3], [5, 3, 7], [6, 4, 10], [8, 4, 14], [9, 4, 18]], shadowMesh = null) {
    const buf = gl.createBuffer(), data = new Float32Array(capacity * stride);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    // The same list of figures can be drawn with more than one mesh: the full one, and a cheaper one for the sun's view.
    const wire = (m) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m, gl.STATIC_DRAW);
      for (const [i, n, off] of [[0, 3, 0], [1, 3, 3], [2, 1, 6], [7, 4, 7]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, FLOATS * 4, off * 4); }
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      for (const [i, n, off] of layout) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4); gl.vertexAttribDivisor(i, 1); }
      gl.bindVertexArray(null);
      return vao;
    };
    const b = { vao: wire(mesh), buf, data, count: 0, corners: mesh.length / FLOATS, stride };
    if (shadowMesh) b.shadow = { vao: wire(shadowMesh), corners: shadowMesh.length / FLOATS };
    return b;
  }
  const send = (b) => { gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.data, 0, b.count * b.stride); };

  // Officers, drummers and standard-bearers march with their battalions. They are carvings for the eye: the armies
  // in the history are counted without them.
  const dice = rng(4242);
  for (const u of army) {
    u.extras = [];
    if (u.kind !== 'foot' || u.figures.length < 12) continue;
    const gone = fallTime(u.keys, 0.45);
    const add = (role, across, deep) => u.extras.push({ role, u: across, v: deep, jx: 0, jz: 0, phase: dice() * 6.283, luck: dice(), falls: gone });
    add('officer', 0.5, -0.2); add('drummer', 0.36, 1.12);
    if (u.flag) add('ensign', 0.5, 0.04);
  }
  // A battalion fought in a long line three ranks deep, not in a square. The same men are laid out again inside the
  // footprint the history gives the unit: long ranks with a gap at the colour, a few files not quite closed up.
  for (const u of army) {
    if (u.kind !== 'foot' || u.figures.length < 12) continue;
    const n = u.figures.length, cols = Math.ceil(n / 3);
    u.figures.forEach((f, i) => {
      const rank = i % 3, col = Math.floor(i / 3), across = (col + 0.5 + (rank === 1 ? 0.3 : 0)) / cols;
      f.u = 0.5 + (across - 0.5) * 1.16 + (across > 0.5 ? 0.035 : -0.035); f.v = 0.3 + rank * 0.2 + (f.luck - 0.5) * 0.05;
    });
  }
  for (const u of army) u.all = u.extras.length ? u.figures.concat(u.extras) : u.figures;
  const paths = army.map((u) => pathTable(u.keys, DURATION));

  // The camp and the village: people and animals who belong to no army. They walk loops on the real clock, so they
  // keep moving while the battle is paused, and stand still when the visitor asks for less motion.
  const loop = (pts) => {
    let total = 0;
    const segs = pts.map((a, i) => { const b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), g = { a, b, l, at: total }; total += l; return g; });
    return { segs, total };
  };
  const walkOn = (path, s) => {
    s = ((s % path.total) + path.total) % path.total;
    const g = path.segs.find((q) => s < q.at + q.l) || path.segs[path.segs.length - 1], u = (s - g.at) / g.l;
    return [g.a[0] + (g.b[0] - g.a[0]) * u, g.a[1] + (g.b[1] - g.a[1]) * u, Math.atan2(-(g.b[0] - g.a[0]), -(g.b[1] - g.a[1]))];
  };
  const crowd = [];
  const file = (kind, pts, n, gap, speed, size, colours) => {
    const path = loop(pts);
    for (let i = 0; i < n; i++) { const c = colours[i % colours.length]; crowd.push({ kind, path, at: -i * gap, speed, size, coat: rgb(c[0]), trim: rgb(c[1]), phase: dice() * 6.283 }); }
  };
  const MULE = [['#5b4331', '#2f6f9a'], ['#6a5440', '#a8412f'], ['#4c392b', '#c9a23a'], ['#74604a', '#3f7f57'], ['#58412f', '#a8412f']];
  const LLAMA = [['#e8dfcc', '#e8dfcc'], ['#b39a76', '#b39a76'], ['#6b5238', '#6b5238'], ['#d4c7ad', '#d4c7ad']];
  const FOLK = [['#a8412f', '#e2c36b'], ['#2f6f9a', '#e8dfcc'], ['#c9923a', '#7a2e4a'], ['#3f7f57', '#e8dfcc'], ['#7a2e4a', '#c9923a']];
  const SKIRT = [['#b3306f', '#2f6f9a'], ['#d57a1e', '#3f7f57'], ['#2f6f9a', '#d9a531'], ['#3f7f57', '#b3306f'], ['#8a2f2f', '#e8dfcc']];
  file('mule', [[-44, -27], [-33, -27], [-33, -20], [-44, -20]], 5, 2.3, 0.45, 0.62, MULE);
  file('villager', [[-45.5, -26], [-32, -26], [-32, -21], [-45.5, -21]], 2, 9, 0.45, 0.95, FOLK);
  file('woman', [[-44, 16], [-30, 16], [-30, 24], [-44, 24]], 5, 2.4, 0.5, 0.95, SKIRT);
  file('llama', [[-41, -11], [-37, -11], [-37, -6], [-41, -6]], 4, 4.5, 0.1, 0.62, LLAMA);
  file('mule', [[63, -18], [70, -18], [70, -12], [63, -12]], 4, 3, 0.4, 0.62, MULE);
  file('villager', [[62, -17], [71, -17], [71, -13], [62, -13]], 2, 8, 0.4, 0.95, FOLK);
  // Neighbours from Quinua stand at the edge of the village to watch.
  for (let i = 0; i < 8; i++) {
    const c = FOLK[i % FOLK.length], x = -66 + (i % 2) * 1.6, z = -9 + i * 2.5;
    crowd.push({ kind: i % 3 === 2 ? 'woman' : 'villager', still: [x, z, -1.57 + (dice() - 0.5) * 0.6], speed: 0, size: i % 3 === 2 ? 0.92 : 0.95, coat: rgb(c[0]), trim: rgb(c[1]), phase: dice() * 6.283, at: 0 });
  }
  // Sucre's staff wait behind the line; at the end Canterac rides down from the mountain with a few officers to where Sucre waits.
  const BLUE = rgb('#1d3a8c'), RED = rgb('#a8231f'), LACE = rgb('#d2a23a');
  const rider = (from, to, t0, t1, coat, size = 1.22) => crowd.push({ kind: 'general', ride: { from, to, t0, t1 }, speed: 0, size, coat, trim: LACE, phase: dice() * 6.283, at: 0 });
  rider([-16.5, -0.6], [-16.5, -0.6], 0, 1, BLUE); rider([-17.5, 3.4], [-17.5, 3.4], 0, 1, BLUE); rider([-15.6, 5.6], [-15.6, 5.6], 0, 1, BLUE, 1.15);
  rider([58, 3], [38.8, 3.2], 84, 97, RED, 1.3); rider([60, 1.5], [40.9, 1.6], 84.6, 97.5, RED); rider([61, 4.5], [41.3, 4.8], 85, 98, RED); rider([62.5, 2.5], [43, 3.2], 85.5, 98.4, RED, 1.15);
  const kindOfCrowd = (k) => crowd.filter((c) => c.kind === k).length;

  const count = (kind) => army.filter((u) => u.kind === kind).reduce((n, u) => n + u.figures.length, 0);
  const extrasOf = (role) => army.reduce((n, u) => n + u.extras.filter((e) => e.role === role).length, 0);
  // The men and horses who fill the field come in two meshes: the full carving, and a cheap one for when they are a few
  // dots high and for every shadow. Both draw from the same list of figures.
  // Those who stand tall in the picture get a third, the closest carving, up to CLOSE of each kind.
  const CLOSE = 48, near = (hi, lo, n, best) => { const b = batch(hi, n, FIG, undefined, lo); b.far = batch(lo, n); b.close = batch(best, Math.min(n, CLOSE), FIG, undefined, lo); b.wanted = []; b.cut = Infinity; return b; };
  const kinds = {
    foot: near(footSoldier('line'), lowSoldier(), count('foot'), closeSoldier('line')),
    officer: near(footSoldier('officer'), lowSoldier(), extrasOf('officer'), closeSoldier('officer')),
    drummer: near(footSoldier('drummer'), lowSoldier(), extrasOf('drummer'), closeSoldier('drummer')),
    ensign: near(footSoldier('ensign'), lowSoldier(), extrasOf('ensign'), closeSoldier('ensign')),
    lancer: near(mount({ arm: 'lance' }), lowMount({ arm: 'lance' }), count('lancer'), closeMount({ arm: 'lance' })),
    horse: near(mount(), lowMount(), count('horse'), closeMount()),
    general: near(mount({ hat: 'bicorne' }), lowMount(), count('general') + 9, closeMount({ hat: 'bicorne' })),
    gun: batch(fieldGun(), count('gun')),
    mule: batch(mount({ rider: false, pack: true }), kindOfCrowd('mule')),
    llama: batch(mount({ rider: false, llama: true }), kindOfCrowd('llama')),
    villager: batch(footSoldier('villager'), kindOfCrowd('villager') + 1),
    woman: batch(footSoldier('woman'), kindOfCrowd('woman')),
  };
  const far = Object.values(kinds).flatMap((b) => [b.far, b.close]).filter(Boolean);
  const flagged = army.filter((u) => u.flag);
  const flags = batch(flagCloth(), flagged.length, 8, [[3, 3, 0], [4, 4, 3]]);

  // Things that never move: the house at the gully, Quinua's roofs at the western edge, a few molle trees, tents.
  const fixed = (mesh, list, plain) => {
    const b = batch(mesh, list.length, undefined, undefined, plain);
    list.forEach(([x, z, turn, size, coat = [0, 0, 0], drop = 0.05], i) => b.data.set([x, height(x, z) - drop, z, turn, 0, 0, size, coat[0], coat[1], coat[2], coat[0] || 1, coat[1] || 1, coat[2] || 1, 1, 0, 0, 0, 0, 0, 0, 0, 0], i * FIG));
    b.count = list.length; send(b);
    return b;
  };
  const rand = rng(9);
  const trees = [];
  while (trees.length < 46) {
    const x = SLAB.x0 + 3 + rand() * 120, z = SLAB.z0 + 3 + rand() * (SLAB.z1 - SLAB.z0 - 6);
    const nearRavine = Math.min(Math.abs(z - northZ(x)), Math.abs(z - southZ(x)));
    if ((nearRavine > 6.5 && nearRavine < 11 && !onPlain(x, z)) || (x < -66 && onPlain(x, z) && Math.abs(z) > 6)) trees.push([x, z, rand() * 6, 1.1 + rand() * 0.9]);
  }
  // The lettering cut into the plain, and the ravines and the gully, are kept clear of grass and stones.
  const clear = (x, z) => (x > -80 && x < -44 && Math.abs(z) < 30) || (x > 52 && Math.abs(z) < 20) || Math.abs(z - northZ(x)) < 3.4 || Math.abs(z - southZ(x)) < 3.6 || (gullyReach(z) > 0.4 && Math.abs(x - gullyX(z)) < 2.8);
  const scatter = (n, test, make) => {
    const out = [];
    for (let tries = 0; out.length < n && tries < n * 30; tries++) {
      const x = SLAB.x0 + 4 + rand() * (SLAB.x1 - SLAB.x0 - 8), z = SLAB.z0 + 4 + rand() * (SLAB.z1 - SLAB.z0 - 8);
      if (!clear(x, z) && mountain(x, z) < 0.55 && test(x, z)) out.push(make(x, z));
    }
    return out;
  };
  const grass = [['#6d8a2e', 0], ['#7d8f34', 0], ['#a39a46', 0], ['#58762c', 0]].map(([c]) => rgb(c));
  const tufts = scatter(900, (x, z) => noise2(x * 0.09, z * 0.09) > 0.4, (x, z) => [x, z, rand() * 6.3, 0.8 + rand() * 0.7, grass[Math.floor(rand() * grass.length)], 0.02]);
  // Small puna flowers among the ichu: low clumps of yellow, white and violet, with their own dice so nothing else moves.
  { const r = rng(57), petals = ['#e6c63c', '#f0ead8', '#9273b8', '#e6c63c'].map(rgb);
    for (let i = 0; i < 900 && tufts.length < 1180; i++) { const x = -40 + r() * 80, z = -30 + r() * 60, c = petals[Math.floor(r() * 4)], size = 0.38 + r() * 0.3; if (!clear(x, z) && onPlain(x, z) && noise2(x * 0.21 + 3, z * 0.21) > 0.52) tufts.push([x, z, r() * 6.3, size, c, 0.02]); } }
  const rocks = scatter(110, (x, z) => noise2(x * 0.05 + 9, z * 0.05) > 0.55 || rand() < 0.15, (x, z) => [x, z, rand() * 6.3, 0.2 + rand() * 0.55, [0, 0, 0], 0.12]);
  // The gully is a cut in the plain: stones lie along both lips and down its walls, where the water left them.
  { const r = rng(91); for (let z = -30; z < 9.5; z += 0.55) for (const side of [-1, 1]) { const x = gullyX(z) + side * (0.7 + r() * 1.5); if (gullyReach(z) > 0.3 && z > northZ(x) + 1) rocks.push([x, z + r() * 0.5, r() * 6.3, 0.22 + r() * 0.55, [0, 0, 0], 0.12]); } }
  const magueys = scatter(70, (x, z) => mountain(x, z) > 0.05 || noise2(x * 0.07, z * 0.07 + 5) > 0.62, (x, z) => [x, z, rand() * 6.3, 0.8 + rand() * 0.6, rgb(rand() < 0.5 ? '#6f8f6a' : '#7e9a72'), 0.02]);
  const camp = [[60, -24], [63.5, -26], [66, -22.5], [61.5, -20.5], [60, 20], [63.5, 23], [66, 19], [62, 17], [-40, -30], [-36, -31], [-32, -30.5]];
  const tents = camp.map(([x, z], i) => [x, z, (i % 3) * 0.5 - 0.5 + (x > 0 ? 1.57 : 0), 1.15, rgb(['#e8dfcc', '#d8cdb3', '#c9bd9c'][i % 3]), 0.1]);
  const scenery = [
    fixed(house(false), [[...FARM, [0, 0, 0], 0], [-74, 12, 0.2, 1.5], [-77, 6, 1.4, 1.4], [-71, 19, -0.3, 1.4], [-77, 16.5, 0.9, 1.3], [-70.5, 6.5, 0.1, 1.3]]),
    fixed(house(true), [[-75.5, -4, 1.57, 1.6]]),
    fixed(tent(), tents),
  ];
  // The molles near the reader are hung with leaves; those further off, and all their shadows, are masses of green. Which are which,
  // and which are in the picture at all, is asked again every frame.
  const over = trodden(army), standing = trees.filter(([x, z]) => !over(x, z)), LEAFY = 38;
  const leafy = fixed(tree(true), standing, tree(false)), plain = fixed(tree(false), standing), molles = leafy.data.slice();
  const setTrees = () => {
    leafy.count = plain.count = 0;
    for (let i = 0; i < standing.length; i++) { const o = i * FIG, w = seen(molles[o], molles[o + 1], molles[o + 2]); if (!w) continue; const b = w < LEAFY ? leafy : plain; b.data.set(molles.subarray(o, o + FIG), b.count++ * FIG); }
    send(leafy); send(plain);
  };
  scenery.push(leafy, plain);
  // Grass, stones and maguey are too small to throw a shadow worth drawing twice.
  const grassBatch = fixed(tuft(), tufts), small = [grassBatch, fixed(rock(), rocks), fixed(maguey(), magueys)];

  // Smoke: soft round puffs that always face the viewer. The last number of each is its tint: 0 powder smoke, 1 dust.
  const puffs = [];
  { const r = rng(77); for (const v of VOLLEYS) { const n = v.gun ? 5 : Math.round(v.len * 2.4); for (let i = 0; i < n; i++) puffs.push({ v, a: r(), b: r(), c: r() }); } }
  // Each musket near the reader makes its own flash and its own puff; those further off are lost in the volley's smoke.
  const DUST = 420, HEARTHS = camp.length * 3, PUFF = 6, SHOTS = 150, NEAR_SHOT = 45, SHOT_SMOKE = 2.2;
  const blankVao = gl.createVertexArray(); // the sky has no corners of its own
  const smokeVao = gl.createVertexArray(), smokeBuf = gl.createBuffer(), smokeData = new Float32Array((puffs.length + DUST + HEARTHS + (SHOTS + 8) * 2) * PUFF);
  gl.bindVertexArray(smokeVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, smokeBuf); gl.bufferData(gl.ARRAY_BUFFER, smokeData, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, PUFF * 4, 0); gl.vertexAttribDivisor(1, 1);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, PUFF * 4, 16); gl.vertexAttribDivisor(2, 1);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, PUFF * 4, 20); gl.vertexAttribDivisor(3, 1);
  gl.bindVertexArray(null);

  // The shadow map: the scene's depth as the sun sees it.
  const SHADOW = Math.min(innerWidth, innerHeight) < 600 ? 1024 : 2048;       // a phone has a quarter of the pixels to fill
  const shadeTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadeTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW, SHADOW, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  const shadeFbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadeFbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadeTex, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const lightVp = new Float32Array(16);
  function aimSun(sun) {
    const f = [-sun[0], -sun[1], -sun[2]];
    let s = [f[2], 0, -f[0]]; const sl = Math.hypot(...s); s = s.map((x) => x / sl);
    const u = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]];
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const x of [SLAB.x0, SLAB.x1]) for (const y of [SLAB.floor, 46]) for (const z of [SLAB.z0, SLAB.z1]) {
      [s, u, f].forEach((axis, i) => { const d = axis[0] * x + axis[1] * y + axis[2] * z; lo[i] = Math.min(lo[i], d); hi[i] = Math.max(hi[i], d); });
    }
    [s, u, f].forEach((axis, i) => {
      const half = (hi[i] - lo[i]) / 2, mid = (hi[i] + lo[i]) / 2;
      lightVp[i] = axis[0] / half; lightVp[4 + i] = axis[1] / half; lightVp[8 + i] = axis[2] / half; lightVp[12 + i] = -mid / half;
    });
    lightVp[3] = lightVp[7] = lightVp[11] = 0; lightVp[15] = 1;
  }

  // Where every figure stands at time t, and what it is doing. Each figure: place (3), pose (4: turn, tilt, tilt axis,
  // size), coat (3), trim (3) and paint left, then its moves (a1, a2: see the figure shader).
  const at = [0, 0], PI2 = Math.PI * 2;
  const dust = [], shots = [];
  const put = (b, x, y, z, spin, tilt, axis, size, coat, trim, paint, a1, a2) => {
    const o = b.count++ * FIG, d = b.data;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = spin; d[o + 4] = tilt; d[o + 5] = axis; d[o + 6] = size;
    d[o + 7] = coat[0]; d[o + 8] = coat[1]; d[o + 9] = coat[2]; d[o + 10] = trim[0]; d[o + 11] = trim[1]; d[o + 12] = trim[2]; d[o + 13] = paint;
    d[o + 14] = a1[0]; d[o + 15] = a1[1]; d[o + 16] = a1[2]; d[o + 17] = a1[3]; d[o + 18] = a2[0]; d[o + 19] = a2[1]; d[o + 20] = a2[2]; d[o + 21] = a2[3];
  };
  const A1 = [0, 0, 0, 0], A2 = [0, 0, 0, 0], TINT = [0, 0, 0];
  const volleyAt = (pose, t, guns) => VOLLEYS.some((v) => !v.gun === !guns && t >= v.t0 && t <= v.t1 && Math.abs(pose.x - v.x) < 12 && Math.abs(pose.z - v.z) < v.len / 2 + 7);

  // A man under LOW_PX tall on the canvas is a few dots: he gets the cheap mesh. One that is nowhere near the picture
  // (nor near enough to throw a shadow into it) is not sent at all.
  const LOW_PX = 76, CLOSE_SHARE = 0.2, REACH = 5, MAN = 2.4;
  let seen = () => 1, perUnit = 0, reach = 0;
  const looking = (vp) => {
    const ax = Math.hypot(vp[0], vp[4], vp[8]), ay = Math.hypot(vp[1], vp[5], vp[9]), aw = Math.hypot(vp[3], vp[7], vp[11]);
    perUnit = (ay * canvas.height) / 2; reach = (MAN * perUnit) / (canvas.height * CLOSE_SHARE);
    // The clip-space w of a point, or 0 when a figure standing there cannot reach the picture.
    seen = (x, y, z) => {
      const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
      if (w + aw * REACH <= 0) return 0;
      const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12], cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
      return Math.abs(cx) <= w + (ax + aw) * REACH && Math.abs(cy) <= w + (ay + aw) * REACH ? Math.max(w, 0.01) : 0;
    };
  };
  // Which carving a figure gets, from how tall he stands in the picture: a fifth of its height and more is close.
  const meshFor = (b, w) => {
    if (!b.far) return b;
    if (w < reach) b.wanted.push(w);
    return (MAN * perUnit) / w < LOW_PX ? b.far : w < Math.min(reach, b.cut) && b.close.count < CLOSE ? b.close : b;
  };
  // When more men stand close than CLOSE, the nearest have it: says whether the line between them has moved since the last count.
  const recut = () => {
    let moved = false;
    for (const k in kinds) {
      const b = kinds[k]; if (!b.far) continue;
      const cut = b.wanted.length > CLOSE ? b.wanted.sort((p, q) => p - q)[CLOSE - 1] : Infinity;
      if (Math.abs(Math.min(cut, reach) - Math.min(b.cut, reach)) > reach * 0.08) moved = true;
      b.cut = cut;
    }
    return moved;
  };
  const send_ = (b, x, y, z, spin, tilt, axis, size, coat, trim, paint, a1, a2) => {
    const w = seen(x, y, z);
    if (w) put(meshFor(b, w), x, y, z, spin, tilt, axis, size, coat, trim, paint, a1, a2);
  };

  function setFigures(t, clock) {
    for (const k in kinds) { kinds[k].count = 0; if (kinds[k].far) { kinds[k].far.count = kinds[k].close.count = 0; kinds[k].wanted.length = 0; } }
    flags.count = 0; dust.length = shots.length = 0;
    army.forEach((unit, ui) => {
      const kind = unit.kind, side = COLOURS[unit.side];
      const pose = poseAt(unit.keys, t), before = poseAt(unit.keys, Math.max(0, t - 0.5));
      const vx = pose.x - before.x, vz = pose.z - before.z, speed = Math.hypot(vx, vz), perSecond = speed * 2;
      // A formation faces its front; one that is running faces the way it runs.
      const r = (pose.a * Math.PI) / 180;
      let fx = Math.sin(r), fz = -Math.cos(r);
      const run = smooth(Math.min(1, Math.max(0, (speed - 0.3) / 0.25)));
      if (run > 0) { fx += (vx / speed - fx) * run; fz += (vz / speed - fz) * run; }
      const turn = Math.atan2(-fx, -fz);
      const coat = side.coat, trim = unit.side === 'patriot' ? side[unit.flag === 'peru' || unit.division === 'lamar' ? 'peru' : 'colombia'] : side.trim;
      const foot = kind === 'foot', mounted = kind === 'lancer' || kind === 'horse' || kind === 'general';
      const size = foot ? 0.96 : kind === 'general' ? 1.3 : kind === 'gun' ? 1.4 : 1.05;
      // What the whole unit is doing: marching in order, charging, running away, firing, or standing.
      const amp = gait(perSecond);
      const fleeing = perSecond > 0.5 && pose.wild >= 0.5, charging = perSecond > 1.1 && !fleeing;
      const firing = foot && perSecond < 0.7 && pose.wild < 0.85 && volleyAt(pose, t, false);
      const serving = kind === 'gun' && volleyAt(pose, t, true);
      const cycle = mounted ? CYCLE.horse : CYCLE.foot;
      let standing = 0, bearer = null;
      const list = unit.all;
      const lagPose = [null, null, null, null], lagWalk = [0, 0, 0, 0];
      for (const f of list) {
        const b = kinds[f.role || kind] || kinds.foot, role = f.role || 'line';
        // Ragged lines: nobody sets off or stops at the same instant. Four delays a unit, each worked out once a frame.
        const slot = Math.min(3, Math.floor((f.luck % 0.37) * 10.8)), lag = slot * 0.083;
        if (!lagPose[slot]) { lagPose[slot] = { ...poseAt(unit.keys, Math.max(0, t - lag)) }; lagWalk[slot] = pathAt(paths[ui], Math.max(0, t - lag)); }
        const fallen = t >= f.falls, since = t - f.falls;
        // Where a man fell does not change, so it is looked up once.
        const p = fallen ? (f.fell || (f.fell = { ...poseAt(unit.keys, f.falls) })) : lagPose[slot];
        place(p, f.u, f.v, at);
        const spread = kind === 'gun' ? 0 : 0.16 + p.wild * 1.9;
        let x = at[0] + f.jx * spread, z = at[1] + f.jz * spread, y = 0;
        if (Math.abs(x - FARM[0]) < 12 && Math.abs(z - FARM[1]) < 9) { roundFarm(x, z, f.end ?? (f.end = sideOf(unit, f)), at); x = at[0]; z = at[1]; }
        let spin = turn + f.jx * p.wild * 1.5 + (f.luck - 0.5) * 0.12, tilt = 0, axis = spin + Math.PI, paint = 1, size_ = size * (0.95 + 0.1 * f.luck);
        // Nothing below is worked out for a man the picture cannot show: only what the unit's count, colour and dust need.
        if (!fallen) { x += Math.sin(clock * 2.3 + f.phase) * p.wild * 0.12; z += Math.cos(clock * 2 + f.phase * 2) * p.wild * 0.12; }
        const ground = fallen ? (f.lies ?? (f.lies = height(x, z))) : height(x, z), w = seen(x, ground, z);
        if (!fallen) {
          if (foot && amp > 0.35 && dust.length < DUST && f.luck > 0.86) dust.push([x, z, perSecond, vx, vz]);
          else if (mounted && amp > 0.35 && dust.length < DUST && f.luck > 0.55) dust.push([x, z, perSecond * 1.2, vx, vz]);
        }
        if (!w) { if (!fallen) { standing++; if (role === 'ensign') bearer = { x, z, spin, y: 0 }; } continue; }
        const a1 = A1, a2 = A2, tint = TINT;
        a1[0] = a1[1] = a1[2] = a1[3] = a2[0] = a2[1] = a2[2] = a2[3] = 0;
        tint[0] = coat[0] * (0.86 + 0.28 * ((f.phase * 7) % 1)); tint[1] = coat[1] * (0.9 + 0.2 * f.luck); tint[2] = coat[2] * (0.9 + 0.2 * ((f.phase * 3) % 1));
        // Ranks step off one after another, like thread laid row on row; the order comes apart as a line breaks.
        const rankStep = foot && !fleeing ? f.v * 4.4 * (1 - Math.min(1, p.wild * 2.5)) : 0;
        const st = PI2 * (lagWalk[slot] / cycle) + f.phase * (fleeing ? 1 : 0.3) + rankStep;
        a1[0] = st;
        if (fallen) {
          const h = fall(since), pr = (p.a * Math.PI) / 180;
          spin = Math.atan2(-Math.sin(pr), Math.cos(pr)) + f.jx * 1.2;
          paint = 1 - 0.4 * smooth(Math.min(1, since / 1.6));    // a little worn: a fallen man is still a man in a coat
          const down = mounted ? h.tilt : (f.luck > 0.35 ? -h.tilt : h.tilt);
          tilt = down;
          axis = mounted ? Math.atan2(-Math.cos(pr), Math.sin(pr)) : spin + Math.PI;
          a2[2] = h.bend * (1 - 0.8 * h.drop) + h.drop * 0.3 * f.luck; a2[0] = h.arms * 2.4 + h.drop * f.luck * 1.1; a2[3] = h.arms * 2.6 + h.drop * (1 - f.luck) * 0.9; a1[3] = h.drop * 1.7;
          y = -h.drop * 0.05;
          if (!foot && !mounted && kind !== 'gun') a2[2] = 0;
        } else {
          standing++;
          tilt = amp * (mounted ? 0.05 : 0.05);
          if (foot || role !== 'line') {
            const swing = fleeing ? 1 : 0.4;
            a1[1] = (fleeing ? 0.62 : charging ? 0.55 : 0.42) * amp; a1[2] = swing * amp;
            y = Math.abs(Math.cos(st)) * 0.05 * amp * size_;
            if (role === 'ensign') { a2[3] = 0.9; }
            else if (role === 'drummer') {
              const beat = (firing || amp > 0.3 || p.wild > 0.1) ? Math.sin(clock * 15 + f.phase) * 0.3 : 0;
              a2[0] = 0.5 + beat; a2[3] = 0.5 - beat; a1[3] = beat * 1.2;
            } else if (role === 'officer') {
              a1[3] = charging ? -1.3 : firing ? -0.2 + 0.2 * Math.sin(clock * 3 + f.phase) : fleeing ? 0.4 : 0.35;
              a2[3] = charging ? 1.0 : 0;
            } else if (fleeing) {
              a1[3] = 0.9; a2[3] = Math.sin(st + Math.PI) * 0.9; a2[0] = 0.15;      // the musket trails behind, the arms pump
              tilt = 0.28;
            } else if (firing) {
              const c = (t + f.luck * FIRE.cycle) % FIRE.cycle, d = drill(c);
              a1[3] = d.wp; a2[1] = d.flash * (0.9 + 0.3 * f.luck); a2[0] = Math.max(0, -d.wp / 1.5708) * 1.35; a1[1] = 0; a1[2] = 0;
              tilt = -d.recoil * 0.1; y = 0;
              const since_ = c - FIRE.shot;
              if (since_ >= 0 && since_ < SHOT_SMOKE && w < NEAR_SHOT && shots.length < SHOTS) { a2[1] = 0; shots.push([x + (Math.cos(spin) * 0.26 - Math.sin(spin) * 1.55) * size_, ground + 1.63 * size_, z + (-Math.sin(spin) * 0.26 - Math.cos(spin) * 1.55) * size_, -Math.sin(spin), -Math.cos(spin), since_, f.luck, 1]); }
            } else if (charging) {
              a1[3] = -1.45; a2[0] = 1.2; tilt = 0.2;
            } else {
              a1[3] = 0.06 * Math.sin(f.phase) + 0.04 * Math.sin(st * 2) * amp;
              if (amp < 0.05) { tilt = Math.sin(clock * 0.9 + f.phase) * 0.012; a1[1] = 0; a1[2] = 0; }
            }
          } else if (mounted) {
            a1[0] = st; a1[1] = 0.75 * amp; tilt = 0.04 * amp * Math.sin(st * 2) + 0.05 * amp;
            y = Math.abs(Math.sin(st)) * 0.07 * amp;
            if (kind === 'lancer') a1[3] = charging ? -1.3 : fleeing ? 0.2 : 0.0;
            else if (kind === 'horse') a1[3] = charging ? -0.7 : fleeing ? 0.6 : 0.3;
            else a1[3] = amp > 0.2 ? -0.5 : 0.2;
            if (fleeing) tilt += 0.06;
          } else if (kind === 'gun' && serving) {
            const c = (t + f.phase * 0.7) % 5.5, since_ = c - 1;
            if (since_ >= 0 && since_ < 0.5) { shots.push([x - Math.sin(spin) * 2.2, ground + 1.0, z - Math.cos(spin) * 2.2, -Math.sin(spin), -Math.cos(spin), since_, f.luck, 2.6]); const back = Math.sin((since_ / 0.5) * Math.PI) * 0.45; x += Math.sin(turn) * back; z += Math.cos(turn) * back; }
          }
        }
        if (role === 'ensign' && !fallen) bearer = { x, z, spin, y };
        put(meshFor(b, w), x, ground + y, z, spin, tilt, axis, size_, tint, trim, paint, a1, a2);
      }
      // The battalion's colour is carried at the front of the middle file while a fifth of its men still stand.
      if (unit.flag && standing / list.length > 0.2) {
        const at2 = bearer || { x: place(pose, 0.5, 0.04, at)[0], z: at[1], spin: turn };
        const px = at2.x + Math.cos(at2.spin) * 0.42, pz = at2.z - Math.sin(at2.spin) * 0.42;
        const o = flags.count++ * 8, d = flags.data;
        d[o] = px; d[o + 1] = height(px, pz); d[o + 2] = pz;
        d[o + 3] = 0.6; d[o + 4] = smooth(Math.min(1, pose.wild)) * 0.45; d[o + 5] = unit.figures[0].phase;
        d[o + 6] = unit.flag === 'colombia' ? 0 : unit.flag === 'peru' ? 1 : 2; d[o + 7] = 0;
      }
    });
    // The camp and the village, on the real clock.
    for (const c of crowd) {
      const b = kinds[c.kind], s = c.speed;
      let x, z, spin, a;
      if (c.ride) {
        const { from, to, t0, t1 } = c.ride, u = smooth(Math.min(1, Math.max(0, (t - t0) / (t1 - t0))));
        x = from[0] + (to[0] - from[0]) * u; z = from[1] + (to[1] - from[1]) * u; a = u > 0 && u < 1 ? 1 : 0;
        spin = Math.atan2(-(to[0] - from[0] || 1), -(to[1] - from[1]));
      } else if (c.still) { [x, z, spin] = c.still; a = 0; }
      else { const w = walkOn(c.path, clock * s + c.at); x = w[0]; z = w[1]; spin = w[2]; a = 1; }
      const cyc = c.kind === 'mule' || c.kind === 'llama' ? CYCLE.beast : CYCLE.foot;
      const st = PI2 * ((c.ride ? t * 1.6 * a : clock * s + c.at) / cyc) + c.phase;
      A1.fill(0); A2.fill(0);
      A1[0] = st; A1[1] = (c.kind === 'mule' || c.kind === 'llama' ? 0.55 : 0.38) * a; A1[2] = 0.3 * a;
      if (c.kind === 'woman' || c.kind === 'villager') A2[2] = 0;
      const sway = a ? Math.abs(Math.cos(st)) * 0.05 : 0;
      send_(b, x, height(x, z) + sway * c.size, z, spin + (a ? 0 : Math.sin(clock * 0.4 + c.phase) * 0.08), a ? 0.03 : Math.sin(clock * 0.8 + c.phase) * 0.012, spin + Math.PI, c.size, c.coat, c.trim, 1, A1, A2);
    }
    for (const k in kinds) { send(kinds[k]); if (kinds[k].far) { send(kinds[k].far); send(kinds[k].close); } }
    send(flags);
  }

  function setSmoke(t, clock) {
    let n = 0;
    const push = (x, y, z, size, fade, tint) => { smokeData.set([x, y, z, size, fade, tint], n++ * PUFF); };
    for (const [x, y, z, fx, fz, age, luck, big] of shots) {
      const out = big * (0.25 + 1.15 * (1 - Math.exp(-age * 3.4))), wind = age * 0.35;
      push(x + fx * out + wind, y + age * 0.22 * big, z + fz * out, big * (0.2 + 0.62 * (1 - Math.exp(-age * 3)) + age * 0.2), Math.min(1, age * 14) * Math.max(0, 1 - age / SHOT_SMOKE) ** 1.2 * 0.95, luck * 0.98);
      if (age < 0.16) push(x + fx * 0.18 * big, y, z + fz * 0.18 * big, big * (0.75 + luck * 0.35), 1 - (age / 0.16) ** 2, 2 + luck * 0.98);
    }
    for (const { v, a, b, c } of puffs) {
      const period = v.gun ? 5.5 : 3.4, age = (((t - v.t0 + a * period) % period) + period) % period, born = t - age;
      if (born < v.t0 - 0.01 || born > v.t1) continue;
      const u = age / period;
      const x = v.x + (b - 0.5) * 1.6 + u * 2.2 + Math.sin(clock * 0.5 + a * 9) * 0.2, z = v.z + (c - 0.5) * v.len + Math.cos(clock * 0.4 + b * 9) * 0.2;
      push(x, height(x, z) + 1.3 + u * (v.gun ? 6 : 4.2), z, (v.gun ? 1.9 : 1.05) + u * (v.gun ? 4.2 : 2.6), smooth(Math.min(1, u * 7)) * (1 - u) * (1 - u) * 0.62, a * 0.98);
    }
    // Dust kicked up by marching and galloping men, low and tan, drifting back the way they came.
    dust.forEach(([x, z, sp, vx, vz], i) => {
      const age = (clock * 0.6 + i * 0.173) % 1, l = Math.hypot(vx, vz) || 1;
      const px = x - (vx / l) * age * 1.8, pz = z - (vz / l) * age * 1.8;
      // A line at a run kicks up more than one that marches: a little bigger, and it hangs lower behind them so the men stay clear.
      const run = Math.min(1, Math.max(0, (sp - 0.9) / 1.2));
      push(px, height(px, pz) + 0.25 + age * (1.2 + run * 0.4), pz, (0.7 + age * 1.5) * (1 + run * 0.3), Math.min(1, sp * 0.4) * Math.sin(age * Math.PI) * 0.27, 1 + ((i * 0.37) % 1) * 0.98);
    });
    // Cook fires in the camps.
    camp.forEach(([x, z], i) => {
      for (let k = 0; k < 3; k++) {
        const age = (clock * 0.22 + k / 3 + i * 0.37) % 1, px = x + 1.3 + age * 0.9 + Math.sin(clock * 0.5 + i) * 0.2;
        push(px, height(x, z) + 1 + age * 5, z + 0.4, 0.45 + age * 1.4, Math.sin(Math.min(1, age * 3) * 1.57) * (1 - age) * 0.4, ((i * 3 + k) * 0.29) % 0.98);
      }
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, smokeBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, smokeData, 0, n * PUFF);
    return n;
  }

  const root = document.documentElement, darkMode = matchMedia('(prefers-color-scheme: dark)');
  const instanced = (b) => { if (b.count) { gl.bindVertexArray(b.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, b.corners, b.count); } };
  const shadowed = (b) => { if (b.shadow && b.count) { gl.bindVertexArray(b.shadow.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, b.shadow.corners, b.count); } else instanced(b); };

  scene.draw = ({ t, clock, viewProj, eye, cam, duration }) => {
    looking(viewProj);
    // Far off, grass is a speck: show fewer tufts, a few at a time as the camera pulls back, so none pops in or out at once.
    grassBatch.count = Math.round(tufts.length * Math.min(1, Math.max(0.35, 1.7 - cam.dist / 100)));
    setFigures(t, clock); if (recut()) setFigures(t, clock); setTrees();
    const smokeCount = setSmoke(t, clock);
    // The light is a lamp over a carving more than a sun: it stands to the north-west so the mountain's face is lit,
    // and climbs a little as the morning goes on (the battle ran from about ten o'clock to one).
    const k = t / duration, late = smooth(Math.min(1, Math.max(0, (t - 86) / 12)));   // the terms were signed that evening
    let sun = [-0.22 + 0.1 * k - 0.2 * late, 0.62 + 0.2 * k - 0.36 * late, -0.62 + 0.14 * k]; const l = Math.hypot(...sun); sun = sun.map((x) => x / l);
    aimSun(sun);
    const casters = [...Object.values(kinds), ...far, ...scenery], all = [...casters, ...small];

    gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadeFbo);
    gl.viewport(0, 0, SHADOW, SHADOW); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    gl.useProgram(P.groundDepth.prog); gl.uniformMatrix4fv(P.groundDepth.loc.vp, false, lightVp);
    gl.bindVertexArray(groundVao); gl.drawElements(gl.TRIANGLES, ground.index.length, gl.UNSIGNED_INT, 0);
    gl.useProgram(P.figureDepth.prog); gl.uniformMatrix4fv(P.figureDepth.loc.vp, false, lightVp);
    casters.forEach(shadowed);
    gl.useProgram(P.flagDepth.prog); gl.uniformMatrix4fv(P.flagDepth.loc.vp, false, lightVp); gl.uniform1f(P.flagDepth.loc.time, clock);
    instanced(flags);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const dark = (root.getAttribute('data-theme') || (darkMode.matches ? 'dark' : 'light')) === 'dark';
    const fog = dark ? [0.065, 0.05, 0.045] : [0.2, 0.155, 0.13];
    // Seen from the saddle there is a sky: the pale blue-white of a clear Andean morning, warming towards noon.
    const day = [0.66 + 0.1 * k + 0.1 * late, 0.76 + 0.04 * k - 0.04 * late, 0.86 - 0.16 * late], sky = dark ? fog : day;
    gl.clearColor(sky[0], sky[1], sky[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    {
      const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), high = Math.tan(0.28), wide = high * canvas.width / canvas.height;
      gl.useProgram(P.sky.prog); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.bindVertexArray(blankVao);
      gl.uniform3f(P.sky.loc.f, -sy * cp, -sp, -cy * cp); gl.uniform3f(P.sky.loc.s, cy * wide, 0, -sy * wide); gl.uniform3f(P.sky.loc.u, -sy * sp * high, cp * high, -cy * sp * high);
      gl.uniform1f(P.sky.loc.day, k); gl.uniform1f(P.sky.loc.dusk, dark ? 1 : 0); gl.uniform1f(P.sky.loc.warm, late); gl.uniform3fv(P.sky.loc.haze, day); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shadeTex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, names);
    const lit = ({ prog, loc }) => {
      gl.useProgram(prog); gl.uniformMatrix4fv(loc.vp, false, viewProj); gl.uniformMatrix4fv(loc.lightVp, false, lightVp);
      gl.uniform3fv(loc.sun, sun); gl.uniform3fv(loc.eye, eye); gl.uniform1i(loc.shade, 0); gl.uniform1f(loc.night, dark ? 1 : 0.6 * late);
    };
    lit(P.ground); gl.uniform1i(P.ground.loc.names, 1); gl.uniform3fv(P.ground.loc.fog, sky);
    gl.uniform4f(P.ground.loc.slab, SLAB.z0, SLAB.z1, SLAB.x0, SLAB.x1);
    gl.bindVertexArray(groundVao); gl.drawElements(gl.TRIANGLES, ground.index.length, gl.UNSIGNED_INT, 0);
    lit(P.figure); all.forEach(instanced);
    lit(P.flag); gl.uniform1f(P.flag.loc.time, clock); instanced(flags);

    if (smokeCount) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.useProgram(P.smoke.prog); gl.uniformMatrix4fv(P.smoke.loc.vp, false, viewProj);
      const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
      gl.uniform3f(P.smoke.loc.right, cy, 0, -sy); gl.uniform3f(P.smoke.loc.up, -sy * sp, cp, -cy * sp);
      gl.bindVertexArray(smokeVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, smokeCount);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
  };
  return scene;
}
