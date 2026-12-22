// Red Cliffs' art: an ink painting that moves. The ground is one sheet of paper painted by a shader (river, washes,
// shoreline, place names); everything standing on it is a brush mark cut from the sheet in atlas.js and set upright
// facing the viewer, the way Chinese painted maps show hills and ships side-on. Colour is kept to what a painter of
// "light colour" landscapes used: ink, a little indigo and ochre, and cinnabar red for cloth, seal and fire.
import { rng, place, poseAt, smooth } from '../engine/timeline.js';
import { paintAtlas, paintNames } from './atlas.js';
import { RIVER } from './battle.js';

const FONT = '"Ma Shan Zheng"';
const NAMES = { x: -80, z: -76, w: 160, d: 152 };
const STRIDE = 14, MAX = 2600;
// When the fire ships are lit, and the wind: from the south-east, which is up the screen.
const LIT = 60, WIND = [-0.22, -1];
// When Huang Gai's ships have their load of reeds under red cloths; until then they look like the rest of the fleet.
const LOADED = 40;

const GROUND_VS = `#version 300 es
layout(location=0) in vec2 p; uniform mat4 vp; out vec2 w;
void main(){ w=p*420.; gl_Position=vp*vec4(w.x,0.,w.y,1.); }`;
const GROUND_FS = `#version 300 es
precision highp float;
in vec2 w; out vec4 o;
uniform vec3 paper; uniform float clock, fire, ash, half_; uniform sampler2D names; uniform vec4 rect; uniform vec2 res;
float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
void main(){
  vec3 ink=vec3(.115,.1,.085);
  // The paper: uneven tone, and fibres that stay with the screen like the sheet itself.
  vec2 s=gl_FragCoord.xy;
  float fibre=noise(vec2(s.x*.7,s.y*.045))*.6+noise(vec2(s.x*.04,s.y*.6))*.4;
  vec3 sheet=paper*(.95+.08*fbm(w*.04+3.))*(.985+.03*fibre);
  sheet*=1.-.07*smoothstep(.62,.8,fbm(w*.021+40.));
  float mid=2.5*sin(w.x/28.);
  float d=abs(w.y-mid)-half_+(fbm(w*.16)-.5)*3.4+(noise(w*.9)-.5)*.7;
  float water=smoothstep(.7,-.7,d);
  // Land: thin wash, wetter in blotches.
  float blot=fbm(w*.07+11.);
  vec3 land=sheet*mix(vec3(.95,.925,.86),vec3(.80,.78,.70),smoothstep(.3,.75,blot));
  land*=1.-.16*smoothstep(7.,0.,d);
  // Water: left pale, graded darker under each bank, with broken lines running with the current.
  vec3 wat=sheet*vec3(.93,.955,.94);
  wat*=1.-.2*smoothstep(-7.,0.,d);
  float across=(w.y-mid)*.42+fbm(vec2(w.x*.1,w.y*.35))*1.3+sin(w.x*.33-clock*.35+floor(w.y*.8)*1.9)*.07;
  float row=floor(across), line=abs(fract(across)-.5);
  float gap=smoothstep(.5,.74,noise(vec2(w.x*.1-clock*.06+row*7.3,row*3.1)));
  wat=mix(wat,ink,.17*smoothstep(.07,.015,line)*gap*water);
  vec3 c=mix(land,wat,water);
  // The shoreline: one dark stroke that runs dry in places.
  float shore=smoothstep(1.5,.1,abs(d-.4))*(.3+.7*smoothstep(.3,.6,noise(w*vec2(.8,2.6))));
  c=mix(c,ink,shore*.62);
  // Firelight on the water, then ash and scorched ground along the north bank.
  float flick=.6+.4*noise(vec2(w.x*.35,w.y*.5-clock*1.5));
  float band=exp(-pow((w.y-mid+8.)/8.,2.))*smoothstep(62.,40.,abs(w.x+4.));
  c=mix(c,vec3(.74,.26,.13),fire*band*flick*.36*(.35+.65*water));
  float burnt=smoothstep(-6.,-12.,w.y-mid)*smoothstep(-42.,-24.,w.y)*smoothstep(64.,46.,abs(w.x));
  c*=1.-ash*burnt*(.1+.26*smoothstep(.35,.7,fbm(w*.3+5.)));
  // Soot drifting downwind dulls the far bank while the fleet burns.
  c*=1.-fire*.2*smoothstep(-8.,-46.,w.y)*(.6+.4*fbm(w*.05+vec2(0.,clock*.05)));
  // Beyond the scene the painting thins out to bare paper.
  c=mix(c,sheet,.82*smoothstep(72.,128.,length(w*vec2(.8,1.))));
  vec2 uv=(w-rect.xy)/rect.zw;
  if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){ vec4 n=texture(names,uv); c=c*(1.-n.a)+n.rgb; }
  vec2 q=s/res-.5;
  c*=1.-.3*smoothstep(.35,.78,length(q*vec2(1.,1.15)));
  o=vec4(c,1.);
}`;
const MARK_VS = `#version 300 es
layout(location=0) in vec2 corner;
layout(location=1) in vec3 at; layout(location=2) in vec3 size; layout(location=3) in vec4 uv; layout(location=4) in vec4 tint;
uniform mat4 vp; uniform vec3 right, up, lamp;
out vec2 vUv; out vec4 vTint;
void main(){
  float c=cos(size.z), s=sin(size.z);
  vec2 q=vec2(corner.x*size.x, corner.y*size.y); q=vec2(q.x*c-q.y*s, q.x*s+q.y*c);
  vUv=vec2(mix(uv.x,uv.z,corner.x+.5), mix(uv.w,uv.y,corner.y)); vTint=vec4(tint.rgb*lamp,tint.a);
  gl_Position=vp*vec4(at+right*q.x+up*q.y,1.);
}`;
const MARK_FS = `#version 300 es
precision mediump float;
in vec2 vUv; in vec4 vTint; uniform sampler2D sheet; out vec4 o;
void main(){ vec4 t=texture(sheet,vUv); o=vec4(t.rgb*vTint.rgb,t.a)*vTint.a; }`;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const at = (name) => gl.getUniformLocation(p, name);
  return { p, at };
}
function texture(gl, source, unit) {
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

const inWater = (x, z) => Math.abs(z - RIVER.mid(x)) < RIVER.half - 1;

// The fire spreads outwards from where Huang Gai's ships strike, not from the edges of the fleet: hand the times the
// timeline gives (how many ships are lost by when) to the ships in order of distance from that point.
function spreadFire(army) {
  const fleet = army.find((u) => u.id === 'caoFleet'), ships = army.find((u) => u.id === 'fireShips');
  const hit = poseAt(ships.keys, 64), moored = poseAt(fleet.keys, 60), at = [0, 0];
  const times = fleet.figures.map((f) => f.falls).sort((a, b) => a - b);
  fleet.figures.map((f) => { place(moored, f.u, f.v, at); return { f, far: Math.max(0, Math.abs(at[0] - hit.x) - hit.w / 2) + (1 - f.v) * 5 + f.luck * 9 }; })
    .sort((a, b) => a.far - b.far).forEach(({ f }, i) => { f.falls = times[i]; });
}

// The things that never move: cliffs, hills, trees, reeds, banks of mist and the tents of Cao Cao's camp.
// Hills grow larger towards the viewer, and nothing on the near bank stands tall enough to hide the fleets.
function layScenery(cells) {
  const rand = rng(1082), out = [];
  const add = (name, x, z, w, h, alpha = 1, extra = {}) => out.push({ cell: extra.v === undefined ? cells[name][Math.floor(rand() * cells[name].length)] : cells[name][extra.v], x, z, w, h, alpha, flip: rand() < 0.5, ...extra });
  const tree = (x, z, kinds, big = 1) => { const tall = (4.6 + rand() * 2.4) * big; add('tree', x, z, tall * 0.873, tall, 0.8 + rand() * 0.2, { v: kinds[Math.floor(rand() * kinds.length)] }); };
  for (let i = 0; i < 7; i++) add('farHill', -120 + i * 40 + rand() * 14, -92 - rand() * 12, 62, 17.7, 0.8);
  for (let i = 0; i < 4; i++) add('hill', -84 + i * 52 + rand() * 20, -76 - rand() * 6, 26, 15.5, 0.6);
  // The ranges carry on to the west, where the road to Huarong leads. Laid with their own numbers so nothing else moves.
  [[-168, -84], [-212, -66], [-150, -40], [-196, -22]].forEach(([x, z], i) => out.push({ cell: cells.farHill[i % cells.farHill.length], x, z, w: 62, h: 17.7, alpha: 0.8, flip: i % 2 === 0 }));
  [[-112, -66], [-128, -38]].forEach(([x, z], i) => out.push({ cell: cells.hill[i % cells.hill.length], x, z, w: 26, h: 15.5, alpha: 0.6, flip: i % 2 === 1 }));
  // The south bank: the Red Cliffs on the water, and behind them range after range.
  for (let i = 0; i < 6; i++) add('cliff', -16 + i * 9.6 + rand() * 2, 22.5 + (i % 2) * 2.2 + rand(), 19 + rand() * 3, 9.6 + rand() * 1.2);
  // Ground kept clear for the title written on the painting.
  const clear = (x) => x > 40 && x < 64;
  for (let i = 0; i < 8; i++) { const x = -94 + i * 24 + rand() * 9; if ((x > -30 && x < 40) || clear(x)) continue; add('hill', x, 25 + rand() * 4, 19, 10.5, 0.9); }
  for (let i = 0; i < 7; i++) { const x = -98 + i * 31 + rand() * 12; if (clear(x)) continue; add('hill', x, 41 + rand() * 6, 25 + rand() * 4, 14 + rand() * 2, 0.95); }
  for (let i = 0; i < 6; i++) add('hill', -100 + i * 40 + rand() * 14, 62 + rand() * 8, 40 + rand() * 8, 23 + rand() * 4);
  for (let i = 0; i < 6; i++) add('mist', -80 + i * 32 + rand() * 12, 34 + (i % 3) * 14, 56, 28, 0.85, { drift: rand() * 6.283 });
  for (let i = 0; i < 3; i++) add('mist', -70 + i * 60 + rand() * 20, -70 - rand() * 8, 60, 26, 0.8, { drift: rand() * 6.283 });
  // Wulin, the "black forest" bank: winter groves behind the camp and along the shore.
  const groves = Array.from({ length: 22 }, () => ({ x: -76 + rand() * 152, z: -16 - rand() ** 1.4 * 56, r: 3 + rand() * 7 }));
  for (const g of groves) for (let i = 0; i < 3 + Math.floor(g.r * 0.9); i++) {
    const a = rand() * 6.283, d = Math.sqrt(rand()) * g.r, x = g.x + Math.cos(a) * d * 1.5, z = g.z + Math.sin(a) * d;
    if (z > -35 && z < -18.5 && Math.abs(x) < 51) continue;
    // No trees on the written names, or just in front of them where a trunk would stand across a character.
    if (z > -14.5 || (x > 54 && x < 70 && z < -19 && z > -44) || (x < -62 && z < -46)) continue;
    tree(x, z, [0, 0, 1, 1, 2, 2, 3, 5]);
  }
  for (let i = 0; i < 16; i++) { const x = -76 + rand() * 152; if (clear(x)) continue; tree(x, 16 + rand() * 3, [3, 4, 4, 5, 1], 0.9); }
  for (let i = 0; i < 80; i++) {
    const x = -78 + rand() * 156, north = rand() < 0.6, off = RIVER.half + 0.4 + rand() * 2.4;
    add('reed', x, RIVER.mid(x) + (north ? -off : off), 3.6, 2.2, 0.9);
  }
  // The marsh on the way to Huarong.
  for (let i = 0; i < 46; i++) add('reed', -78 + rand() * 52, -38 - rand() * 32, 3.8, 2.3, 0.85);
  // The camp: tents in loose rows behind the moored fleet. Each has the moment the fire reaches it.
  for (let i = 0; i < 40; i++) {
    const col = i % 20, row = Math.floor(i / 20), x = -47 + col * 4.9 + rand() * 2.4, z = -20 - row * 8.5 - rand() * 3.4;
    add('tent', x, z, 4.3, 3.45, 1, { tent: 67 + Math.abs(x + 6) * 0.16 + row * 4.5 + rand() * 4, luck: rand(), phase: rand() * 6.283 });
  }
  // The road to Huarong is kept clear of trees, so the column that ends the battle on it can be seen.
  // Taken out afterwards, so that everything else stays where it was.
  const road = [-32, -42, -72, -71], rx = road[2] - road[0], rz = road[3] - road[1];
  const onRoad = (s) => {
    const u = Math.min(1, Math.max(0, ((s.x - road[0]) * rx + (s.z - road[1]) * rz) / (rx * rx + rz * rz)));
    return Math.hypot(s.x - road[0] - rx * u, s.z - road[1] - rz * u) < 5.5;
  };
  return out.filter((s) => !(cells.tree.includes(s.cell) && onRoad(s)));
}

export function create(canvas, army) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  let ground, mark;
  try { ground = program(gl, GROUND_VS, GROUND_FS); mark = program(gl, MARK_VS, MARK_FS); } catch { return null; }

  const { canvas: sheet, cells } = paintAtlas(Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)));
  texture(gl, sheet, 0);
  const blank = document.createElement('canvas'); blank.width = blank.height = 2;
  let names = texture(gl, blank, 1);
  // The place names need the brush font; paint them when it has arrived.
  document.fonts?.load(`64px ${FONT}`, '赤壁').then((got) => {
    if (!got.length) return;
    gl.deleteTexture(names); names = texture(gl, paintNames(FONT, NAMES), 1);
    repaint?.();
  }).catch(() => {});
  let repaint = null, lastFrame = null;

  const quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const marks = gl.createVertexArray();
  gl.bindVertexArray(marks);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, 0, 0.5, 0, -0.5, 1, 0.5, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, MAX * STRIDE * 4, gl.DYNAMIC_DRAW);
  [[1, 3, 0], [2, 3, 3], [3, 4, 6], [4, 4, 10]].forEach(([loc, n, off]) => {
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, STRIDE * 4, off * 4); gl.vertexAttribDivisor(loc, 1);
  });

  spreadFire(army);
  const scenery = layScenery(cells);
  const raw = new Float32Array(MAX * STRIDE), sorted = new Float32Array(MAX * STRIDE), depth = new Float32Array(MAX), over = new Uint8Array(MAX);
  const order = new Uint16Array(MAX);
  let n = 0;
  // One brush mark: where it stands, how big, which cell, how strong, a tilt, mirrored or not, and a darkening.
  const put = (cell, x, y, z, w, h, alpha = 1, tilt = 0, flip = false, dark = 1, top = 0) => {
    if (n >= MAX || alpha <= 0.004) return;
    over[n] = top;
    const o = n++ * STRIDE;
    raw[o] = x; raw[o + 1] = y; raw[o + 2] = z; raw[o + 3] = w; raw[o + 4] = h; raw[o + 5] = tilt;
    raw[o + 6] = flip ? cell[2] : cell[0]; raw[o + 7] = cell[1]; raw[o + 8] = flip ? cell[0] : cell[2]; raw[o + 9] = cell[3];
    raw[o + 10] = dark; raw[o + 11] = dark; raw[o + 12] = dark; raw[o + 13] = alpha;
  };
  const pick = (name, i) => { const list = cells[name], k = Math.floor(i) % list.length; return list[k < 0 ? k + list.length : k]; };

  // Fire on one burning thing: tongues of flame that flicker with the clock, and smoke carried off by the wind.
  function burn(x, z, since, lasts, size, f, i, smoky) {
    const u = since / lasts;
    if (u <= 0 || u >= 1) return;
    const strength = Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.6;
    const tick = Math.floor(clockNow * 7 + f.phase * 3);
    const tall = size * (0.85 + 0.3 * Math.sin(clockNow * 9 + f.phase * 5)) * (0.5 + strength * 0.6);
    put(pick('flame', tick + i), x + Math.sin(clockNow * 5 + f.phase) * 0.15, 1.2, z + 0.05, tall * 0.8, tall, 0.95 * Math.min(1, strength * 1.6), 0, (tick + i) % 2 === 0, glow);
    if (i % 2) put(pick('flame', tick + i + 1), x + 1.1, 1.4, z + 0.04, tall * 0.55, tall * 0.7, 0.9 * strength, 0, tick % 2 === 1, glow);
    if (!smoky) return;
    for (let k = 0; k < 2; k++) {
      const age = (since * 0.16 + clockNow * 0.07 + f.luck + k * 0.5) % 1, reach = age * (20 + f.luck * 12);
      put(pick('smoke', i + k), x + WIND[0] * reach + Math.sin(f.phase + age * 5) * 1.6, 3 + age * 9, z + WIND[1] * reach, 7 + age * 17, 7 + age * 17, (1 - age) ** 1.2 * 0.85 * strength, f.phase + age * 0.8, false, 1, 1);
    }
    const spark = (since * 0.5 + clockNow * 0.5 + f.phase) % 1;
    put(cells.ember[0], x + WIND[0] * spark * 9 + Math.sin(f.phase * 9 + spark * 9), 3 + spark * 8, z + WIND[1] * spark * 9, 0.5, 0.5, (1 - spark) * strength, 0, false, glow);
  }

  // Long after the flames a wreck still smoulders: a thin thread of smoke that leans with the wind.
  function smoulder(x, z, since, f, i) {
    const strength = smooth(Math.min(1, Math.max(0, since / 6)));
    if (strength <= 0) return;
    for (let k = 0; k < 3; k++) {
      const age = (clockNow * 0.05 + f.luck + k / 3) % 1, reach = age * 18;
      put(pick('smoke', i + k), x + WIND[0] * reach + Math.sin(f.phase + age * 4) * 0.8, 2 + age * 9, z + WIND[1] * reach, 3 + age * 9, 3 + age * 9, Math.sin(Math.PI * age) * 0.3 * strength, f.phase + age, false, 1, 1);
    }
  }

  // By lamplight everything on the sheet is dimmer except the fire, which keeps its own light.
  let clockNow = 0, glow = 1;
  const SHIPS = { caoShip: [6.7, 5.45], caoBoat: [4.7, 2.9], alliedShip: [5, 5.2], alliedBoat: [4.3, 2.75], fireShip: [5.1, 4.95], fireShipSail: [5.1, 4.95] };
  // Which ship a figure of a fleet is: a few tall warships among many small covered boats.
  function shipOf(unit, f, i, t) {
    const k = (f.phase * 3.1) % 1;
    if (unit.kind === 'fireship') return [t > 50 ? 'fireShipSail' : t > LOADED ? 'fireShip' : 'alliedShip', t > LOADED ? 0 : i % 4];
    if (unit.side === 'cao') return k < 0.26 ? ['caoShip', i % 2] : k < 0.46 ? ['caoShip', 2] : ['caoBoat', i % 3];
    return unit.kind === 'warship' && k < 0.6 ? ['alliedShip', i % 4] : ['alliedBoat', i % 2];
  }
  function compose(t, clock) {
    n = 0; clockNow = clock;
    const at = [0, 0];
    for (const s of scenery) {
      if (s.drift !== undefined) { put(s.cell, s.x + Math.sin(clock * 0.05 + s.drift) * 5, 0, s.z, s.w, s.h, s.alpha * (0.8 + 0.2 * Math.sin(clock * 0.08 + s.drift * 2)), 0, s.flip); continue; }
      if (s.tent === undefined) { put(s.cell, s.x, 0, s.z, s.w, s.h, s.alpha, 0, s.flip); continue; }
      // The camp goes up after the first clash; each tent burns when the fire reaches it and leaves a grey mark.
      const up = smooth(Math.min(1, Math.max(0, (t - 24) / 6))), gone = smooth(Math.min(1, Math.max(0, (t - s.tent) / 5)));
      put(s.cell, s.x, 0, s.z, s.w, s.h * (1 - gone * 0.7), up * (1 - gone * 0.78), 0, s.flip, 1 - gone * 0.5);
      burn(s.x, s.z, t - s.tent + 1.5, 9, 4.8, s, Math.round(s.x + 60), s.luck < 0.4);
    }
    army.forEach((unit) => {
      const pose = poseAt(unit.keys, t), before = poseAt(unit.keys, Math.max(0, t - 0.5));
      const dx = pose.x - before.x, dz = pose.z - before.z, pace = Math.min(1, Math.hypot(dx, dz) * 1.4);
      const cao = unit.side === 'cao', ship = unit.kind === 'warship' || unit.kind === 'fireship';
      unit.figures.forEach((f, i) => {
        const fallen = t >= f.falls, p = fallen ? poseAt(unit.keys, f.falls) : pose;
        place(p, f.u, f.v, at);
        // Moored ships keep their ranks; everything else stands loosely, and scatters when the unit breaks.
        const loose = ship ? (p.wild < 0.05 && p.d < 7 ? 0.5 : 1.5 + p.wild * 2.4) : 1.5 + p.wild * 2.6;
        let x = at[0] + f.jx * loose * 1.5, z = at[1] + f.jz * loose;
        if (!fallen && p.wild > 0) { x += Math.sin(clock * 1.7 + f.phase) * p.wild * 0.5; z += Math.cos(clock * 1.3 + f.phase * 2) * p.wild * 0.4; }
        const gone = fallen ? Math.min(1, (t - f.falls) / 9) : 0;
        const big = 0.9 + f.luck * 0.22, tone = 0.84 + ((f.phase * 7.3) % 1) * 0.16;
        const faceLeft = Math.abs(dx) > 0.05 ? dx < 0 : !cao;
        // Ships ride the water, and soldiers crossing it are shown in boats; everyone else walks.
        if (ship || (unit.kind === 'foot' && !fallen && inWater(x, z))) {
          const [name, v] = shipOf(unit, f, i, t), [w, h] = SHIPS[name];
          const rock = fallen ? 0 : Math.sin(clock * 1.2 + f.phase), lift = fallen ? -gone * 0.9 : 0.1 + rock * 0.1;
          if (fallen) {
            // A burnt ship settles into the river as a few dry strokes and fades.
            const whole = 1 - smooth(Math.min(1, gone * 2.4)), lean = f.jx > 0 ? 1 : -1;
            put(cells[name][v], x, lift, z, w * big, h * big, whole * tone, gone * 0.5 * lean, faceLeft, 1 - gone * 0.6);
            // The wreck stays a while as dry strokes, then thins away.
            put(pick('hulk', i), x, lift * 0.6, z, w * 0.95, w * 0.56, (1 - whole) * (0.9 - gone * 0.4) * (1 - 0.45 * smooth(Math.min(1, Math.max(0, (t - f.falls - 9) / 30)))), lean * 0.1, faceLeft);
            if (t > LIT) burn(x, z, t - f.falls + 2.5, unit.kind === 'fireship' ? 7 : 11, h * 1.35 + 1.5, f, i, i % 2 === 0);
            if (i % 7 === 0) smoulder(x, z, t - f.falls - 8, f, i);
            return;
          }
          put(cells[name][v], x, lift, z, w * big, h * big, tone, rock * 0.028, unit.kind === 'fireship' && t > LOADED ? false : faceLeft);
          if (unit.kind === 'fireship' && t >= LIT) burn(x, z, t - LIT + 0.4 + f.luck, 40, 6, f, i, true);
          else if (t > LIT && t > f.falls - 2.5) burn(x, z, t - f.falls + 2.5, 11, h * 1.35 + 1.5, f, i, i % 2 === 0);
          return;
        }
        if (fallen) { put(pick('fallen', i), x, 0, z, 3, 1.5, 0.66 - gone * 0.3, 0, f.jx > 0); if (cao && f.falls > 62 && f.falls < 84 && i % 5 === 0) burn(x, z, t - f.falls + 1, 6, 3.6, f, i, false); return; }
        const hop = Math.abs(Math.sin(clock * 6 + f.phase)) * 0.2 * pace;
        if (unit.kind === 'horse') put(pick('horse', i + Math.floor(f.luck * 3)), x, hop * 1.4, z, 4.5 * big, 3.7 * big, tone, Math.sin(clock * 6 + f.phase) * 0.04 * pace, faceLeft);
        else put(pick(cao ? 'footCao' : 'footAllied', i + Math.floor(f.luck * 5)), x, hop, z, 4.2 * big, 3.2 * big, tone, 0, faceLeft);
      });
    });
    // Arrows in the first clash.
    if (t > 15 && t < 25) for (let i = 0; i < 36; i++) {
      const u = (t * 0.8 + i * 0.137) % 1, way = i % 2 ? 1 : -1, x0 = -6 + ((i * 7.93) % 22) - way * 9;
      put(cells.arrow[0], x0 + way * 18 * u, 2 + Math.sin(u * Math.PI) * 4, ((i * 3.1) % 9) - 5, 1.6, 0.4, Math.sin(u * Math.PI), way * (0.5 - u) * 0.9, way < 0);
    }
    // The crews get away in the small boats tied behind.
    const ships = army.find((u) => u.id === 'fireShips');
    if (t > LIT && t < 76) {
      const from = poseAt(ships.keys, LIT), u = smooth(Math.min(1, (t - LIT) / 13));
      ships.figures.forEach((f) => { place(from, f.u, f.v, at); put(cells.skiff[0], at[0] + 1.5 - u * 6, 0.1, at[1] + 1 + u * 13 + f.jz, 2.7, 1.8, Math.min(1, (t - LIT) * 2, (76 - t) / 3), 0, false); });
    }
    // One great column of smoke from the burning fleet, carried north-west on the wind across the whole bank.
    for (let k = 0; k < 5; k++) {
      const x0 = -40 + k * 18, since = t - (63 + Math.abs(x0 + 6) * 0.2);
      const power = smooth(Math.min(1, Math.max(0, since / 6))) * (1 - smooth(Math.min(1, Math.max(0, (t - 80) / 12))));
      if (power > 0) for (let i = 0; i < 9; i++) {
        const age = (i / 9 + clock * 0.035 + k * 0.23) % 1, reach = 4 + age * 62, wide = 9 + age * 34;
        put(pick('smoke', i + k), x0 + WIND[0] * reach * 1.6 + Math.sin(k * 3 + age * 7) * 3, 4 + age * 16, -11 + WIND[1] * reach, wide, wide, power * 0.8 * Math.sin(Math.PI * Math.min(1, age * 4)) * (1 - age) ** 0.9, k + i * 1.7 + age, false, 1, 1);
      }
    }
    // The pall that hangs over Wulin once the fleet is alight, thinning as the fires die.
    const pall = smooth(Math.min(1, Math.max(0, (t - 64) / 10))) * (1 - 0.6 * smooth(Math.max(0, (t - 86) / 14)));
    if (pall > 0) for (let i = 0; i < 18; i++) {
      const drift = (clock * 0.02 + i * 0.37) % 1;
      put(pick('smoke', i), -56 + i * 6.4 + Math.sin(i * 2.4) * 5 + WIND[0] * drift * 12, 9 + (i % 4) * 2.5, -24 - (i % 5) * 8 + WIND[1] * drift * 10, 30 + (i % 3) * 8, 30 + (i % 3) * 8, pall * 0.5 * Math.sin(Math.PI * drift), i + drift, false, 1, 1);
    }
  }

  function sort(eye, forward) {
    for (let i = 0; i < n; i++) {
      const o = i * STRIDE;
      order[i] = i;
      // Smoke is laid on last, over whatever it drifts across.
      depth[i] = (raw[o] - eye[0]) * forward[0] + (raw[o + 1] - eye[1]) * forward[1] + (raw[o + 2] - eye[2]) * forward[2] - over[i] * 5000;
    }
    const view = order.subarray(0, n);
    view.sort((a, b) => depth[b] - depth[a]);
    for (let i = 0; i < n; i++) sorted.set(raw.subarray(view[i] * STRIDE, view[i] * STRIDE + STRIDE), i * STRIDE);
  }

  const dark = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => { const set = document.documentElement.getAttribute('data-theme'); return set ? set === 'dark' : dark.matches; };

  function draw(frame) {
    lastFrame = frame;
    const { t, clock, viewProj, eye, cam } = frame;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    // The fire's glow rises as the fleet catches and dies down by the end; the ash stays.
    const fire = smooth(Math.min(1, Math.max(0, (t - LIT) / 8))) * (1 - 0.8 * smooth(Math.min(1, Math.max(0, (t - 80) / 18))));
    gl.useProgram(ground.p);
    gl.uniformMatrix4fv(ground.at('vp'), false, viewProj);
    // An old sheet in the light theme; the same sheet seen by lamplight in the dark one.
    const night = isDark();
    gl.uniform3fv(ground.at('paper'), night ? [0.722, 0.66, 0.54] : [0.925, 0.885, 0.79]);
    gl.uniform1f(ground.at('clock'), clock); gl.uniform1f(ground.at('fire'), fire);
    gl.uniform1f(ground.at('ash'), smooth(Math.min(1, Math.max(0, (t - 64) / 16)))); gl.uniform1f(ground.at('half_'), RIVER.half);
    gl.uniform4f(ground.at('rect'), NAMES.x, NAMES.z, NAMES.w, NAMES.d); gl.uniform2f(ground.at('res'), canvas.width, canvas.height);
    gl.uniform1i(ground.at('names'), 1);
    gl.bindVertexArray(quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    glow = night ? 1.28 : 1;
    compose(t, clock);
    const forward = [cam.x - eye[0], -eye[1], cam.z - eye[2]], l = Math.hypot(...forward);
    forward.forEach((v, i) => { forward[i] = v / l; });
    const rl = Math.hypot(forward[0], forward[2]) || 1, right = [-forward[2] / rl, 0, forward[0] / rl];
    const up = [right[1] * forward[2] - right[2] * forward[1], right[2] * forward[0] - right[0] * forward[2], right[0] * forward[1] - right[1] * forward[0]];
    sort(eye, forward);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(mark.p);
    gl.uniformMatrix4fv(mark.at('vp'), false, viewProj);
    gl.uniform3fv(mark.at('right'), right); gl.uniform3fv(mark.at('up'), up);
    gl.uniform3fv(mark.at('lamp'), night ? [0.78, 0.745, 0.685] : [1, 1, 1]);
    gl.uniform1i(mark.at('sheet'), 0);
    gl.bindVertexArray(marks);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, sorted, 0, n * STRIDE);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }
  repaint = () => { if (lastFrame) draw(lastFrame); };
  // A theme switch while paused still has to repaint the sheet.
  dark.addEventListener('change', repaint);
  new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return { draw, marks: () => n, sheet };
}
