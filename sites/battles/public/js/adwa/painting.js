// Adwa's art: a painted cloth in the manner of Ethiopian history painting, brought to life. The land is a low relief painted in
// flat colour with a black line (ground.js). Everyone on it is a cut-out that always turns its painted side to you: people, horses
// and guns are jointed like puppets (rig.js, puppets.js) and hold themselves as joints.js says, from what moves.js says they are
// doing. This file is the only one that puts the picture together.
import { poseAt, place, smooth, buildArmy } from '../engine/timeline.js';
import { FIELD, HILLS, heightAt, CAPTIONS } from './land.js';
import { PLACES, DURATION, FOLK } from './battle.js';
import { cells, paintSheet, CELL, SHEET, PUPPET } from './sprites.js';
import { CAST } from './puppets.js';
import { KIND, KINDS, PARTS, GROUND, rigTable, whereIs } from './rig.js';
import { LAND_VS, LAND_FS, landMesh, hour } from './ground.js';
import { SKY_VS, SKY_FS } from './sky.js';
import { scenery, peaks, trails, paths } from './extras.js';
import { tables, unitMove, unitMoves, figureMove, FALL } from './moves.js';
import { manJoints, horseJoints, gunJoints } from './joints.js';

const FONT = '"Abyssinica SIL", Alegreya, serif';

const CUT_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 corner; // across, up, and which piece
layout(location=1) in vec3 at; layout(location=2) in vec2 size; layout(location=3) in vec4 uv;
layout(location=4) in vec4 how;   // which way he faces; 0 upright, 1 flat on the cloth, 2 pinned to the picture's corner, 3 and up a jointed figure; angle; fade
layout(location=5) in float alpha;
layout(location=6) in vec3 more;  // lean, glow, shade
layout(location=7) in vec4 bend0; layout(location=8) in vec4 bend1; layout(location=9) in vec4 bend2; layout(location=10) in vec4 bend3;
uniform mat4 vp; uniform vec3 right; uniform vec3 up; uniform highp sampler2D rig; uniform float glass;
out vec2 vUV; out float vFade; out float vAlpha; out vec3 vMore;
mat2 turned(float a){ float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }
void main(){
  int n=int(corner.z); if(glass>.5&&how.y>2.5) n=PIECES-1-n; float shade=1., jointed=0.; vec2 cut=corner.xy-vec2(.5,0.), l;
  vec4 clip;
  if(how.y<2.5){
    if(n>0){ gl_Position=vec4(2.,2.,2.,1.); return; } // the rest have one piece
    float cx=cut.x*(how.x>.5?-1.:1.);
    vUV=vec2(mix(uv.x,uv.z,cx+.5), mix(uv.w,uv.y,cut.y)); l=cut*size;
  } else {
    // A jointed figure: where this corner of this piece is once it has turned with everything it hangs from (whereIs in rig.js).
    int k=(int(how.y+.5)-3)*3, j=int(texelFetch(rig,ivec2(n,k+1),0).z);
    if(j<0){ gl_Position=vec4(2.,2.,2.,1.); return; }
    float a[16]=float[16](bend0.x,bend0.y,bend0.z,bend0.w,bend1.x,bend1.y,bend1.z,bend1.w,bend2.x,bend2.y,bend2.z,bend2.w,bend3.x,bend3.y,bend3.z,bend3.w);
    vec4 box=texelFetch(rig,ivec2(j,k),0), hang=texelFetch(rig,ivec2(j,k+2),0);
    vec2 c=vec2(corner.x,1.-corner.y)*box.zw, p=turned(a[j])*(box.xy+c), pin=hang.xy;
    shade=hang.w; jointed=1.;
    for(int i=0;i<4;i++){ int q=int(hang.z); if(q<0) break; vec4 from=texelFetch(rig,ivec2(q,k+2),0); p+=turned(a[q])*(pin-from.xy); pin=from.xy; hang=from; }
    p+=pin+vec2(a[14],a[15]);
    l=vec2((p.x-64.)/128.*size.x*how.x, (GROUND-p.y)/192.*size.y);
    vUV=uv.xy+(texelFetch(rig,ivec2(j,k+1),0).xy+c)*SCALE;
  }
  if(how.y>1.5&&how.y<2.5) clip=vec4(at.x+l.x, at.y+l.y-.5*size.y, 0., 1.);
  else {
    vec3 w;
    if(how.y>.5&&how.y<1.5){ float c=cos(how.z), s=sin(how.z); l.y=.5*size.y-l.y; w=at+vec3(l.x*c-l.y*s, 0., l.x*s+l.y*c); }
    else { float c=cos(more.x), s=sin(more.x); w=at+right*(l.x*c-l.y*s)+up*(l.x*s+l.y*c); }
    vec4 anchor=vp*vec4(at,1.); clip=vp*vec4(w,1.);
    // The whole cut-out takes the depth of its foot, so a slope behind a figure never slices through it.
    clip.z=(anchor.z/anchor.w-.0006+(glass>1.5?.00006:0.)-(glass>.5?float(n)*.000004:0.))*clip.w;
  }
  gl_Position=clip;
  vFade=how.w; vAlpha=alpha; vMore=vec3(more.y,more.z*shade,jointed);
}`.replace('GROUND', GROUND.toFixed(1))
  .replace('PIECES', PARTS).replace('SCALE', (PUPPET / SHEET.w).toFixed(8));
const CUT_FS = `#version 300 es
precision highp float;
in vec2 vUV; in float vFade; in float vAlpha; in vec3 vMore;
uniform sampler2D sheet; uniform float glass; uniform float night; uniform float dawn; uniform float dusk;
out vec4 o;
void main(){
  vec4 t=texture(sheet,vUV,vMore.z*-.6);
  if(t.a<(glass>1.5?.985:glass>.5?.4:.02)) discard;
  if(glass>1.5){ o=vec4(0.); return; }
  vec3 c=mix(t.rgb, vec3(.72,.57,.3)*t.a, vFade)*vMore.y;
  // Fires, flashes, the moon and the sun keep their own light; everything else takes the hour's.
  vec3 lit=mix(c,c*vec3(.6,.72,1.)+vec3(.0,.01,.05)*t.a,night); lit=mix(lit,lit*vec3(1.12,.86,.8),dawn*.5); lit=mix(lit,lit*vec3(1.,.8,.62),dusk*.6);
  o=vec4(mix(lit,c,vMore.x),t.a)*vAlpha;
}`;

function program(gl, vs, fs, names) {
  const make = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, make(gl.VERTEX_SHADER, vs)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return { p, u: Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)])) };
}

const FOOT = [['rifle0', 0.14], ['rifle1', 0.28], ['rifle2', 0.4], ['stripe0', 0.5], ['stripe1', 0.6], ['stripe2', 0.7], ['spear0', 0.76],
  ['spear1', 0.82], ['spear2', 0.87], ['band0', 0.92], ['band1', 0.96], ['pennant', 0.985], ['chief1', 2]];
// Two ranks of four, west to east: the emperor and the empress stand on the side the reader sees them from.
const COURT = ['priest', 'chief0', 'priest', 'menelik', 'priest', 'chief2', 'tabot', 'taytu'];
// Which cut-out a figure wears, and how tall it stands. The figures are large on purpose: in this manner of painting
// the people are the picture, and the land is small under them.
function dress(unit, f, i) {
  if (unit.kind === 'court') { const who = COURT[i % COURT.length]; return [who, who === 'menelik' || who === 'taytu' ? 7.2 : 5.4]; }
  if (unit.kind === 'foot') return unit.who && i === Math.floor(unit.figures.length / 2) ? [`chief${unit.id.length % 3}`, 6] : [FOOT.find(([, upTo]) => f.luck < upTo)[0], 4.7];
  if (unit.kind === 'horse') return [`horse${Math.floor(f.luck * 3)}`, 5.6];
  if (unit.kind === 'askari') return [f.luck < 0.5 ? 'askari' : 'askari2', 4.7];
  if (unit.kind === 'gun') return ['gun', 4.6];
  if (unit.kind === 'water') return ['woman', 4.6];
  if (unit.kind === 'captive') return ['captive', 4.7];
  if (unit.kind === 'staff') return [i ? 'tricolore' : 'officer', 5.6];
  return [i === 0 ? 'tricolore' : 'italian', 4.7];
}
const PEACEFUL = ['court', 'staff', 'water', 'captive'];
// What somebody holds, where it is not what everyone of his rig holds.
const HANDS = { woman: 'water', captive: 'captive' };
const frac = (v) => v - Math.floor(v);

const CLOSE = 9.2; // nearer than this a man thins out, and at 8 he is gone
const STEP = 2.2; // over the last steps before that he moves aside, out of the picture
const SOLID = 45; // men nearer than this hide what is behind them
const STRIDE = 33; // numbers for one cut-out: 17 for where and how, 16 for its joints
export function create(canvas, soldiers) {
  const army = [...soldiers, ...buildArmy(FOLK, 7)];
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;
  let land, cut, sky;
  try {
    land = program(gl, LAND_VS, LAND_FS, ['vp', 'night', 'dawn', 'dusk', 'flicker', 'field', 'camp', 'eye', 'near']);
    sky = program(gl, SKY_VS, SKY_FS, ['f', 'r', 'u', 'k', 'night', 'dawn', 'dusk']);
    cut = program(gl, CUT_VS, CUT_FS, ['vp', 'right', 'up', 'sheet', 'rig', 'glass', 'night', 'dawn', 'dusk']);
  } catch { return null; }

  const mesh = landMesh();
  const landVao = gl.createVertexArray();
  gl.bindVertexArray(landVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, mesh.v, gl.STATIC_DRAW);
  for (const [i, n, off] of [[0, 3, 0], [1, 3, 12], [2, 1, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, off); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);

  const UV = cells(CAPTIONS);
  const still = scenery(), high = peaks(), worn = trails(soldiers, DURATION), roads = paths(), paced = tables(army, DURATION);
  // Who each figure is, which rig he hangs on and how tall he stands, found once. `side` is the way he faces the reader, -1 to 1:
  // a man who turns round is a card turned over, and he keeps the side he had when he fell.
  const looks = army.map((u) => u.figures.map((f, i) => {
    const [cell, tall] = dress(u, f, i);
    return { uv: UV[cell], kind: CAST[cell][0], hold: HANDS[cell] || CAST[cell][0], rig: KIND[CAST[cell][0]] + 3, side: 0, want: 1, wait: 0, pass: 0, turn: 0, laid: false, new: true, bends: new Float32Array(16), tall: tall * (0.9 + 0.2 * frac(f.luck * 7.31)), shade: 0.88 + 0.2 * frac(f.luck * 13.7) };
  }));
  // Which way a man was facing when he was hit, kept so the dead do not turn over as the living move on.
  const fellFacing = army.map((u) => new Float32Array(u.figures.length * 2));
  const max = army.reduce((n, u) => n + u.figures.length, 0) * 2 + still.length + high.length + worn.length + roads.length + CAPTIONS.length + 420;
  const rows = new Float32Array(max * STRIDE), sorted = new Float32Array(max * STRIDE), keys = new Float32Array(max);
  const order = new Uint32Array(max);
  const cutVao = gl.createVertexArray(), cutBuf = gl.createBuffer();
  gl.bindVertexArray(cutVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Array.from({ length: PARTS }, (_, k) => [0, 0, k, 1, 0, k, 0, 1, k, 0, 1, k, 1, 0, k, 1, 1, k]).flat()), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, cutBuf); gl.bufferData(gl.ARRAY_BUFFER, sorted.byteLength, gl.DYNAMIC_DRAW);
  const from = (first) => { for (const [i, n, off] of [[1, 3, 0], [2, 2, 3], [3, 4, 5], [4, 4, 9], [5, 1, 13], [6, 3, 14], [7, 4, 17], [8, 4, 21], [9, 4, 25], [10, 4, 29]]) gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, (first * STRIDE + off) * 4); };
  for (let i = 1; i <= 10; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
  from(0);
  gl.bindVertexArray(null);

  // The rigs, as a small table the drawing program looks things up in.
  const rig = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, rig);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, PARTS, KINDS.length * 3, 0, gl.RGBA, gl.FLOAT, rigTable());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  // The sheet of cut-outs. It is painted at once, and again when the caption font has arrived.
  const sheet = gl.createTexture(), paper = document.createElement('canvas');
  // A name hangs just over the heads of the men it belongs to, wherever the ground carries them.
  const scene = { draw, onchange: null, nameHeight: (unit, x, z) => heightAt(x, z) + (unit.kind === 'court' ? 7.4 : 5.4) };
  const paint = () => {
    // Close up a man fills half the picture, so the sheet is painted finer, as far as the screen can show it.
    paintSheet(paper, CAPTIONS, FONT, Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) / 2048, Math.max(screen.width, screen.height) * devicePixelRatio > 1100 ? 2 : 1.5));
    gl.bindTexture(gl.TEXTURE_2D, sheet);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const more = gl.getExtension('EXT_texture_filter_anisotropic');
    if (more) gl.texParameterf(gl.TEXTURE_2D, more.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    if (scene.onchange) scene.onchange();
  };
  paint();
  if (document.fonts && document.fonts.load) document.fonts.load('44px "Abyssinica SIL"', 'Adwa').then(paint, () => {});

  // The ground does not move: its height under what stands on it is asked for once.
  const heights = new Map(), level = (x, z) => { const k = x * 1000 + z; let y = heights.get(k); if (y === undefined) heights.set(k, y = heightAt(x, z)); return y; };
  for (const mark of worn) mark.y = heightAt(mark.x, mark.z) + 0.12;
  const all = army.map((unit, ui) => unitMoves(unit, paced[ui], 0));
  const at = [0, 0], tip = [0, 0], man = {}, last = { t: -9, clock: -1 };
  // Where the shot comes out, in the units of the drawing: of a rifle as it stands on its butt, and of a mountain gun.
  const MUZZLE = { rifle: [79.6, 31], side: [66.6, 34] }, MOUTH = [6, 130];
  const woman = { uv: UV.woman, kind: 'tablet', rig: KIND.tablet + 3, luck: 0.5, bends: new Float32Array(16) }, IDLE = { move: { beat: 0, stride: 1 }, go: 0, hot: 0, fight: 0, since: -1, down: 0, round: 0, seconds: 3 };
  const train = [0, 1, 2].map((k) => ({ uv: UV.mule, kind: 'horse', rig: KIND.horse + 3, tall: 4.4 + k * 0.1, shade: 0.94 + k * 0.05, phase: k * 2.1, luck: 0.3 * k, bends: new Float32Array(16) }));
  const ASPECT = CELL.w / CELL.h;
  let n = 0, tick = 0;
  // Behind the eye or off to one side: most of the field, when the reader stands in it. sight holds the frame's view.
  const sight = { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 1, rx: 1, rz: 0, wide: 1 };
  const hidden = (x, y, z, room) => {
    const dx = x - sight.x, dz = z - sight.z, deep = dx * sight.fx + (y - sight.y) * sight.fy + dz * sight.fz;
    return deep < 0 || Math.abs(dx * sight.rx + dz * sight.rz) > deep * sight.wide + room;
  };
  // A whole unit out of the picture: nobody in it need be asked anything, except those who fell on the way.
  const away = (pose, room) => {
    const dx = pose.x - sight.x, dz = pose.z - sight.z, deep = dx * sight.fx - sight.y * sight.fy + dz * sight.fz;
    return deep < -room || Math.abs(dx * sight.rx + dz * sight.rz) > Math.max(0, deep) * sight.wide + room;
  };
  // One cut-out: where its foot is, its size, which picture, and how it is shown.
  const put = (uv, x, y, z, w, h, flip, flat, angle, fade, alpha, layer, lean = 0, glow = 0, shade = 1) => {
    if (n >= max || (flat !== 2 && hidden(x, y, z, w + 2))) return;
    const o = n * STRIDE;
    rows[o] = x; rows[o + 1] = y; rows[o + 2] = z; rows[o + 3] = w; rows[o + 4] = h;
    rows[o + 5] = uv[0]; rows[o + 6] = uv[1]; rows[o + 7] = uv[2]; rows[o + 8] = uv[3];
    rows[o + 9] = flip; rows[o + 10] = flat; rows[o + 11] = angle; rows[o + 12] = fade; rows[o + 13] = alpha;
    rows[o + 14] = lean; rows[o + 15] = glow; rows[o + 16] = shade;
    keys[n] = layer; n++;
  };
  // A jointed figure: its place and its angles.
  const stand = (look, x, y, z, side, fade, alpha, layer, lean = 0) => {
    const was = n; put(look.uv, x, y, z, look.tall * ASPECT, look.tall, side, look.rig, 0, fade, alpha, layer, lean, 0, look.shade);
    if (n > was) rows.set(look.bends, was * STRIDE + 17);
  };
  // Which way a unit looks at t: where it is going, or, when it stands, at the nearest enemy.
  const facing = (unit, move, t, out) => {
    if (move.go > 0.35) { out[0] = move.hx; out[1] = move.hz; return out; }
    let best = Infinity; out[0] = unit.side === 'italy' ? -1 : 1; out[1] = 0;
    for (const other of army) {
      if (other.side === unit.side || PEACEFUL.includes(other.kind)) continue;
      const p = poseAt(other.keys, t), d = Math.hypot(p.x - move.pose.x, p.z - move.pose.z);
      if (p.alive > 0.05 && d < best) { best = d; out[0] = p.x - move.pose.x; out[1] = p.z - move.pose.z; }
    }
    return out;
  };
  // The enemies near a unit that stands, and how much each draws the eye. Every man settles on one of them for himself, so a unit
  // with enemies on two sides faces both ways, and as they move its men turn one by one.
  const foes = [], nobody = { turn: 0, pull: 0, i: 0 };
  const around = (unit, move, all, rx, rz) => {
    foes.length = 0; let best = Infinity;
    army.forEach((other, i) => {
      if (other.side === unit.side || PEACEFUL.includes(other.kind)) return;
      const p = all[i][0].pose, dx = p.x - move.pose.x, dz = p.z - move.pose.z, d = Math.hypot(dx, dz) || 1;
      if (p.alive > 0.05) { foes.push({ turn: (dx * rx + dz * rz) / d, pull: d, i }); if (d < best) best = d; }
    });
    for (const foe of foes) foe.pull = (best / foe.pull) ** 3;
    return foes;
  };
  const chosen = (f) => { let best = nobody, most = 0; for (const foe of foes) { const v = foe.pull * (0.35 + frac(f.luck * 61.7 * (foe.i + 3))); if (v > most) { most = v; best = foe; } } return best.turn; };
  // A drifting cloud that depends on the battle's clock alone, so a paused picture holds still.
  const cloud = (uv, pose, count, rate, seedBase, t, lift, big, strength, depth, hard = 0) => {
    const thin = uv === UV.dust ? 1 : 0; // dust right before the reader's eyes would only be a brown film over the men
    for (let i = 0; i < count; i++) {
      const run = t * rate + i * 0.381 + seedBase, life = run % 1, seed = Math.floor(run) * 7 + i * 13 + seedBase * 180;
      const a = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1, b = Math.abs(Math.sin(seed * 78.233) * 12543.123) % 1;
      place(pose, a, b, at);
      const y = heightAt(at[0], at[1]) + lift * (0.4 + life), swell = hard > 0.5 ? Math.min(1, life * 5 + 0.1, (1 - life) * 2.6) * Math.min(1, 0.45 + strength) : 1, size = big * (0.6 + life) * swell;
      // From above, smoke is a wash; from among the men it is solid painted puffs that swell and are gone.
      const veil = thin ? Math.min(1, Math.max(0, (depth(at[0], y, at[1]) - 14) / 10)) : 1, whole = veil * strength * (1 - life) * Math.min(1, life * 6), solid = depth(at[0], y, at[1]) > 12 ? Math.min(1, (1 - life) * 9) : 0;
      put(uv, at[0], y, at[1], size, size * 1.5, i & 1, 0, 0, 0, whole + (solid - whole) * hard, depth(at[0], y, at[1]) - 0.5);
    }
  };

  function draw({ t, clock, viewProj, eye, cam }) {
    // Which way the picture plane faces: every upright cut-out is turned square to the eye.
    let fx = cam.x - eye[0], fy = -eye[1], fz = cam.z - eye[2];
    const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
    let rx = -fz, rz = fx; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
    const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
    const depth = (x, y, z) => (x - eye[0]) * fx + (y - eye[1]) * fy + (z - eye[2]) * fz;
    const { night, dawn, dusk } = hour(t), near = 1 - smooth(Math.min(1, Math.max(0, (eye[1] - 24) / 22)));
    sight.x = eye[0]; sight.y = eye[1]; sight.z = eye[2]; sight.fx = fx; sight.fy = fy; sight.fz = fz; sight.rx = rx; sight.rz = rz;
    sight.wide = Math.tan(0.28) * canvas.width / canvas.height * 1.2;
    n = 0;

    // How much may change since the last picture; after a leap in time everything is simply where it should be.
    const leap = clock === last.clock || clock < last.clock || Math.abs(t - last.t) > 1, eased = leap ? 9 : Math.min(0.1, clock - last.clock); last.t = t; last.clock = clock; tick++;

    // Flat on the cloth first: Saint George in the frame, the roads, the ground the armies have trodden, then the words.
    if (near < 1) put(UV.lunette, 0, 0.06, -(FIELD.z + 1.5), 30, 18.75, 0, 1, 0, 0, 1 - near, 5e6);
    for (const [x, z, angle] of roads) put(UV.track, x, level(x, z) + 0.1, z, 2, 3.6, 0, 1, angle, 0, 0.5, 4.6e6);
    for (const mark of worn) {
      if (mark.t > t) break;
      put(UV.track, mark.x, mark.y, mark.z, mark.wide, mark.wide * 1.25, 0, 1, mark.angle, 0, Math.min(1, (t - mark.t) / 2) * 0.42, 4.5e6);
    }
    if (near < 1) CAPTIONS.forEach(([, x, z, size], i) => put(UV[`caption${i}`], x, heightAt(x, z) + 0.08, z, size * 10.4, size * 1.3, 0, 1, 0, 0, 0.9 * (1 - near), 4e6));
    const flat = n;
    // Seen from among the men, Saint George rides in his arch on the western sky, where the Adwa paintings put him. By night he waits.
    const day = near * (1 - night);
    if (day > 0.01) put(UV.lunette, -150, 1, -6, 46, 28.75, 0, 0, 0, 0, day, 1e6);
    // The painted peaks stand on their mountains; trees bend a little in the wind off the plateau.
    for (const [cell, x, z, tall, wide] of high) { const y = level(x, z) * 0.3; put(UV[cell], x, y, z, wide, tall, 0, 0, 0, 0, 1, depth(x, y, z)); }
    for (const thing of still) {
      const [cell, x, z, h, sways] = thing, y = level(x, z);
      if (hidden(x, y, z, h)) { thing.seen = undefined; continue; }
      if (cell === 'fire') { const lick = 1 + 0.16 * Math.sin(clock * 9 + x * 3) + 0.1 * Math.sin(clock * 13.7 + z); put(UV.fire, x, y, z, h * ASPECT, h * lick, 0, 0, 0, 0, 1, depth(x, y, z), 0, 1); continue; }
      // Nothing painted may stand right in front of the eye: it is gone within a third of a second when the camera comes up to it, so a
      // camera that stops there never leaves a ghost.
      const big = sways ? 1.05 : 1.45, deep = depth(x, y, z), clear = near > 0 && deep < (thing.seen < 0.5 ? 14.6 : 14) ? 0 : 1;
      thing.seen = leap || thing.seen === undefined ? clear : Math.min(1, Math.max(0, thing.seen + (clear ? 3 : -3) * eased));
      const seen = thing.seen;
      if (seen <= 0) continue;
      if (cell === 'woman') { Object.assign(woman, { shade: 0.9 + 0.12 * frac(x * 0.37), tall: h, phase: frac(z * 0.71) * 6 }); if (!hidden(x, y, z, h)) manJoints('water', IDLE, woman, h, 0, clock, woman.bends); stand(woman, x, y, z, frac(x * 1.7) > 0.5 ? 1 : -1, 0, seen, deep); continue; }
      put(UV[cell], x, y, z, h * ASPECT * big, h * big, 0, 0, 0, 0, seen, deep, sways ? Math.sin(clock * 0.9 + x * 0.3 + z * 0.2) * 0.035 + Math.sin(clock * 2.3 + x) * 0.012 : 0);
    }

    const flatly = Math.hypot(fx, fz) || 1, gx = fx / flatly, gz = fz / flatly, aside = near * (CLOSE * sight.wide / 1.2 + 1.7);
    for (let ui = 0; ui < army.length; ui++) unitMoves(army[ui], paced[ui], t, all[ui]);
    army.forEach((unit, ui) => {
      const moves = all[ui], move = moves[0], pose = move.pose, horse = unit.kind === 'horse', gun = unit.kind === 'gun';
      const way = Math.hypot(move.hx, move.hz) || 1, ahead = (move.hx * rx + move.hz * rz) / way, across = Math.min(1, Math.abs(ahead) + 0.12), going = move.go > 0.35;
      // A crowd that comes at the reader parts and runs by on both sides of him.
      const toward = move.go * smooth(Math.min(1, Math.max(0, (-(move.hx * gx + move.hz * gz) / way - 0.35) / 0.4)));
      const out = away(pose, Math.hypot(pose.w, pose.d) / 2 + Math.abs(pose.b) + 12);
      if (!going && !out) around(unit, move, all, rx, rz);
      unit.figures.forEach((f, fi) => {
        const look = looks[ui][fi], tall = look.tall, kept = fellFacing[ui];
        if (out && t < f.falls) { look.side = 0; look.new = true; look.laid = false; return; }
        // Once down he only has to be put where he lies.
        if (look.laid && !leap && t > f.falls + FALL + 0.1) {
          const [x, z] = f.lies, y = look.y + 0.18;
          if (hidden(x, 0, z, tall)) { look.side = 0; look.new = true; look.laid = false; } else stand(look, x, y, z, look.side, 0.24, 1, depth(x, y, z) + 0.6, f.phase > Math.PI ? 1.5 : -1.5);
          return;
        }
        figureMove(unit, f, moves, t, man);
        let x = man.x, z = man.z; const lift = man.down * 0.18;
        if (man.since < 0 && !gun) {
          // Anyone else the reader comes right up to steps out of his way too, so that nobody turns see-through before his eyes.
          const dx = x - eye[0], dz = z - eye[2], off = dx * rx + dz * rz, deep = dx * gx + dz * gz;
          const part = deep > 2 ? Math.max(toward * smooth(Math.min(1, Math.max(0, (17 - deep) / 7))), smooth(Math.min(1, Math.max(0, (CLOSE + STEP - deep) / STEP)))) : 0;
          if (part > 0) {
            look.pass ||= off > 0 ? 1 : -1; const room = aside * part, more = room - off * look.pass;
            if (more > 0) { x += rx * more * look.pass; z += rz * more * look.pass; }
          } else look.pass = 0;
        }
        if (leap) look.new = true;
        if (hidden(x, 0, z, tall)) { look.side = 0; look.new = true; return; }
        const gone = man.since > FALL + 0.1; if (!gone || look.new) look.y = heightAt(x, z);
        const y = look.y + lift, deep = depth(x, y, z), seen = near > 0 && man.since < 0 ? Math.min(1, Math.max(0, (deep - 8) / (CLOSE - 8))) : 1;
        if (seen <= 0) return;
        // Which side of the card is up. A man who comes nearly straight at you keeps the side he has.
        let want = look.side < 0 ? -1 : 1;
        if (man.since < 0) { const turn = going ? ahead : foes.length ? (!look.side || (tick + fi) % 8 === 0 ? (look.turn = chosen(f)) : look.turn) : unit.side === 'italy' ? -rx : rx; if (!look.side || Math.abs(turn) > 0.12) want = turn > 0 ? -1 : 1; } else if (!look.side || leap) {
          if (!kept[fi * 2] && !kept[fi * 2 + 1]) { const then = unitMove(unit, paced[ui], f.falls); facing(unit, then, f.falls, at); kept[fi * 2] = at[0] || 1e-3; kept[fi * 2 + 1] = at[1]; }
          want = kept[fi * 2] * rx + kept[fi * 2 + 1] * rz > 0 ? -1 : 1;
        }
        // He takes a moment to notice, and a third of a second to turn.
        if (leap || !look.side) { look.side = look.want = want; look.wait = 0; }
        else if (want !== look.want) { look.wait += eased; if (look.wait > 0.1 + f.luck * 0.9) { look.want = want; look.wait = 0; } } else look.wait = 0;
        if (look.side !== look.want) look.side = look.want > 0 ? Math.min(1, look.side + eased * 6) : Math.max(-1, look.side - eased * 6);
        if (!look.side) look.side = 0.01 * look.want;
        // Far off, a man's joints are worked out one picture in three, turn and turn about: nobody can tell, and it is most of the work.
        const bends = look.bends;
        if (look.new || (!gone && (deep < 28 || (tick + fi) % (deep < 50 ? 3 : 5) === 0))) {
          look.new = false; if (horse) horseJoints(man, f, tall, across, clock, bends); else if (gun) gunJoints(man, tall, bends); else manJoints(look.hold, man, f, tall, across, clock, bends);
        }
        // Falling, he goes over backwards or on his face, and lies as men lie, a little sunk into the cloth's colour.
        look.laid = gone && look.side === look.want;
        stand(look, x, y, z, look.side, 0.24 * man.down, seen, deep + man.down * 0.6, man.lean * (f.phase > Math.PI ? 1 : -1));
        if (man.puff >= 0 && !horse && (gun || look.kind === 'rifle' || look.kind === 'side')) {
          whereIs(look.kind, gun ? 'body' : 'tool', gun ? MOUTH : look.kind === 'side' ? MUZZLE.side : MUZZLE.rifle, bends, tip);
          const reach = ((tip[0] - 64) / 128) * tall * ASPECT * look.side, high = ((GROUND - tip[1]) / 192) * tall, big = gun ? 1.9 : 1, p = man.puff;
          if (man.flash > 0) put(UV.flash, x + rx * reach + ux * high, y + uy * high - 1.35 * big, z + rz * reach + uz * high, 1.5 * big, 2.25 * big, 0, 0, 0, 0, 1, deep - 0.2, p * 9, 1);
          const size = (0.7 + 1.6 * Math.sqrt(p)) * big * Math.min(1, (1 - p) * 3), out = reach - look.side * (0.3 + p * 1.1) * big;
          // A puff grows upwards from the ground rather than into it.
          if (near > 0) put(UV.smoke, x + rx * out + ux * high, Math.max(y + uy * high - size * 0.75 + p * 0.5, (gun ? Math.max(y, heightAt(x + rx * out, z + rz * out)) : y) + 0.1 - size * 0.34), z + rz * out + uz * high, size, size * 1.5, fi & 1, 0, 0, 0, near, deep - 0.15);
        }
      });
      if (PEACEFUL.includes(unit.kind) || pose.alive < 0.02) return;
      // Powder smoke where a unit is fighting, and by day the dust a marching or riding unit lifts.
      if (pose.wild > 0.25 && !gun) cloud(UV.smoke, pose, Math.min(6, Math.ceil(unit.figures.length / 16)), 0.42, ui * 0.17, t, 4.2, 3, pose.wild * 0.62, depth, near);
      if (move.go > 0.45 && night < 0.6) cloud(UV.dust, pose, Math.min(horse ? 9 : 5, Math.ceil(unit.figures.length / 9)), 0.7, ui * 0.23 + 0.5, t, 1.2, horse ? 4.6 : 3.4, move.go * (1 - night) * (horse ? 0.75 : 0.5), depth);
      // The mountain guns and the cartridges went on mules: a short train walks behind each battery while it marches.
      if (unit.kind === 'gun' && move.go > 0.1) {
        const hl = Math.hypot(move.hx, move.hz) || 1;
        for (let k = 0; k < 3; k++) {
          const x = pose.x - (move.hx / hl) * (3.5 + k * 3.2) + Math.sin(k * 5 + ui) * 0.8, z = pose.z - (move.hz / hl) * (3.5 + k * 3.2) + Math.cos(k * 3 + ui), y = heightAt(x, z), one = train[k];
          Object.assign(man, { go: move.go, hot: 0, fight: 0, down: 0, round: 0, move }); horseJoints(man, one, one.tall, across, clock, one.bends, true); stand(one, x, y, z, ahead > 0 ? -1 : 1, 0, 1, depth(x, y, z));
        }
      }
    });

    // Vultures gather over the valleys once the brigades have broken.
    if (t > 88) for (let k = 0; k < 9; k++) {
      const [cx, cz] = k % 3 ? PLACES.mariamShavitu : PLACES.belah, a = clock * (0.22 + k * 0.013) + k * 2.1, r = 7 + (k % 4) * 3;
      const x = cx + 6 + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.8, y = 13 + (k % 3) * 2.5;
      put(UV.bird, x, y, z, 3.4, 3.4 * 1.5, Math.sin(a) > 0 ? 1 : 0, 0, 0, 0, smooth(Math.min(1, (t - 88 - k * 0.8) / 3)) * 0.85, depth(x, y, z), Math.sin(a * 2) * 0.2);
    }
    // The moon and the sun look down from the corners of the picture, as they do in the old paintings, and hang behind whatever stands there.
    const hung = near > 0.5 ? 9e5 : -1e6, tallNdc = 0.34, wideNdc = tallNdc * ASPECT * 1.5 * canvas.height / canvas.width, sun = Math.max(dawn * (1 - night), Math.min(1, dusk * 2.6));
    if (night > 0.01) put(UV.moon, -0.74, 0.92 - tallNdc * 0.62, 0, wideNdc, tallNdc * 1.5, 0, 2, 0, 0, night, hung, 0, 1);
    if (sun > 0.01) put(UV.sun, 0.74, 0.92 - tallNdc * 0.62 - (dusk > 0 ? dusk * 0.12 : (1 - dawn) * 0.2), 0, wideNdc, tallNdc * 1.5, 0, 2, 0, 0, sun, hung, 0, 1);

    // Farthest first, so nearer figures are painted over farther ones.
    for (let i = 0; i < n; i++) order[i] = i;
    // What lies flat on the cloth is already in its order and goes first; only what stands up is sorted.
    order.subarray(flat, n).sort((a, b) => keys[b] - keys[a]);
    sorted.set(rows.subarray(0, flat * STRIDE));
    let whole = n;
    for (let i = flat, to = flat * STRIDE; i < n; i++) { if (whole === n && near > 0 && keys[order[i]] < CLOSE) whole = i; for (let k = order[i] * STRIDE, end = k + STRIDE; k < end;) sorted[to++] = rows[k++]; }

    // In a crowd most of a man is behind other men. Where the near ones are solid is found first, nearest first, so that neither the
    // land nor the men behind them are painted there only to be painted over.
    let solid = 0;
    if (near > 0) for (let i = whole - 1; i >= flat && n + solid < max; i--) {
      const row = order[i] * STRIDE; if (keys[order[i]] > SOLID) break;
      if (rows[row + 10] > 2.5 && rows[row + 12] === 0 && rows[row + 13] === 1) { for (let k = row, to = (n + solid) * STRIDE, end = k + STRIDE; k < end;) sorted[to++] = rows[k++]; solid++; }
    }

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.11 * (1 - night * 0.5), 0.09 * (1 - night * 0.3), 0.075 + night * 0.06, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(cut.p); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.uniformMatrix4fv(cut.u.vp, false, viewProj); gl.uniform3f(cut.u.right, rx, 0, rz); gl.uniform3f(cut.u.up, ux, uy, uz);
    gl.uniform1f(cut.u.night, night); gl.uniform1f(cut.u.dawn, dawn); gl.uniform1f(cut.u.dusk, dusk);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, rig); gl.uniform1i(cut.u.rig, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sheet); gl.uniform1i(cut.u.sheet, 0);
    gl.bindVertexArray(cutVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, cutBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sorted, 0, (n + solid) * STRIDE);
    if (solid) { gl.colorMask(false, false, false, false); gl.uniform1f(cut.u.glass, 2); from(n); gl.drawArraysInstanced(gl.TRIANGLES, 0, PARTS * 6, solid); gl.colorMask(true, true, true, true); }
    if (near > 0) {
      gl.useProgram(sky.p); gl.depthMask(false); gl.disable(gl.BLEND); gl.bindVertexArray(null);
      gl.uniform3f(sky.u.f, fx, fy, fz); gl.uniform3f(sky.u.r, rx, 0, rz); gl.uniform3f(sky.u.u, ux, uy, uz); gl.uniform2f(sky.u.k, Math.tan(0.28) * canvas.width / canvas.height, Math.tan(0.28));
      gl.uniform1f(sky.u.night, night); gl.uniform1f(sky.u.dawn, dawn); gl.uniform1f(sky.u.dusk, dusk); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.useProgram(land.p);
    gl.uniformMatrix4fv(land.u.vp, false, viewProj); gl.uniform1f(land.u.night, night); gl.uniform1f(land.u.dawn, dawn); gl.uniform1f(land.u.dusk, dusk);
    gl.uniform1f(land.u.flicker, Math.sin(clock * 7.3) + Math.sin(clock * 11.1)); gl.uniform2f(land.u.field, FIELD.x, FIELD.z);
    gl.uniform3f(land.u.eye, eye[0], eye[1], eye[2]); gl.uniform1f(land.u.near, near);
    gl.uniform2f(land.u.camp, PLACES.adwa[0] - 2, PLACES.adwa[1]);
    gl.bindVertexArray(landVao); gl.drawElements(gl.TRIANGLES, mesh.idx.length, gl.UNSIGNED_INT, 0);

    gl.useProgram(cut.p); gl.bindVertexArray(cutVao); gl.bindBuffer(gl.ARRAY_BUFFER, cutBuf);
    gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1f(cut.u.glass, 0); from(0); gl.drawArraysInstanced(gl.TRIANGLES, 0, PARTS * 6, whole);
    // Those about to pass the eye turn to glass. Their pieces must not show through each other, so they are laid down front piece
    // first and each keeps out whatever would come behind it.
    if (whole < n) { gl.uniform1f(cut.u.glass, 1); gl.depthMask(true); from(whole); gl.drawArraysInstanced(gl.TRIANGLES, 0, PARTS * 6, n - whole); }
    gl.bindVertexArray(null); gl.depthMask(true);
  }
  return scene;
}

export { HILLS };
