// Adwa's art: a painted cloth in the manner of Ethiopian history painting, brought to life. The land is a low
// relief painted in flat colour with a black line (ground.js); every figure is a flat cut-out from the sheet in
// sprites.js that always turns its painted side to you, wears one of three painted poses, leans into his step and
// lies down when he is hit (moves.js says which). This file is the only one that puts the picture together.
import { poseAt, place, smooth } from '../engine/timeline.js';
import { FIELD, HILLS, heightAt, CAPTIONS } from './land.js';
import { PLACES, DURATION } from './battle.js';
import { cells, paintSheet, CELL } from './sprites.js';
import { LAND_VS, LAND_FS, landMesh, hour } from './ground.js';
import { SKY_VS, SKY_FS } from './sky.js';
import { scenery, peaks, trails, paths } from './extras.js';
import { tables, unitMove, figureMove, STEP, ACT } from './moves.js';

const FONT = '"Abyssinica SIL", Literata, serif';

const CUT_VS = `#version 300 es
layout(location=0) in vec2 corner;
layout(location=1) in vec3 at; layout(location=2) in vec2 size; layout(location=3) in vec4 uv;
layout(location=4) in vec4 how;   // flip; 0 upright, 1 flat on the cloth, 2 pinned to the picture's corner; angle; fade
layout(location=5) in float alpha;
layout(location=6) in vec3 more;  // lean, glow, shade
uniform mat4 vp; uniform vec3 right; uniform vec3 up;
out vec2 vUV; out float vFade; out float vAlpha; out vec2 vMore;
void main(){
  float cx=corner.x*(how.x>.5?-1.:1.);
  vec4 clip;
  if(how.y>1.5) clip=vec4(at.x+corner.x*size.x, at.y+(corner.y-.5)*size.y, 0., 1.);
  else {
    vec3 w;
    if(how.y>.5){ float c=cos(how.z), s=sin(how.z); vec2 l=vec2(corner.x*size.x,(.5-corner.y)*size.y);
      w=at+vec3(l.x*c-l.y*s, 0., l.x*s+l.y*c); }
    else { float c=cos(more.x), s=sin(more.x); vec2 l=vec2(corner.x*size.x, corner.y*size.y);
      w=at+right*(l.x*c-l.y*s)+up*(l.x*s+l.y*c); }
    vec4 anchor=vp*vec4(at,1.); clip=vp*vec4(w,1.);
    // The whole cut-out takes the depth of its foot, so a slope behind a figure never slices through it.
    clip.z=(anchor.z/anchor.w-.0006)*clip.w;
  }
  gl_Position=clip;
  vUV=vec2(mix(uv.x,uv.z,cx+.5), mix(uv.w,uv.y,corner.y)); vFade=how.w; vAlpha=alpha; vMore=more.yz;
}`;
const CUT_FS = `#version 300 es
precision highp float;
in vec2 vUV; in float vFade; in float vAlpha; in vec2 vMore;
uniform sampler2D sheet; uniform float night; uniform float dawn; uniform float dusk;
out vec4 o;
void main(){
  vec4 t=texture(sheet,vUV);
  if(t.a<.02) discard;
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
  if (unit.kind === 'staff') return [i ? 'tricolore' : 'officer', 5.6];
  return [i === 0 ? 'tricolore' : 'italian', 4.7];
}
const frac = (v) => v - Math.floor(v);

const STRIDE = 17;
export function create(canvas, army) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;
  let land, cut, sky;
  try {
    land = program(gl, LAND_VS, LAND_FS, ['vp', 'night', 'dawn', 'dusk', 'flicker', 'field', 'camp', 'eye', 'near']);
    sky = program(gl, SKY_VS, SKY_FS, ['f', 'r', 'u', 'k', 'night', 'dawn', 'dusk']);
    cut = program(gl, CUT_VS, CUT_FS, ['vp', 'right', 'up', 'sheet', 'night', 'dawn', 'dusk']);
  } catch { return null; }

  const mesh = landMesh();
  const landVao = gl.createVertexArray();
  gl.bindVertexArray(landVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, mesh.v, gl.STATIC_DRAW);
  for (const [i, n, off] of [[0, 3, 0], [1, 3, 12], [2, 1, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, off); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);

  const UV = cells(CAPTIONS);
  const still = scenery(), high = peaks(), worn = trails(army, DURATION), roads = paths(), paced = tables(army, DURATION);
  // Each figure's three pictures (standing, mid-step, using his weapon) and his height, found once.
  const looks = army.map((u) => u.figures.map((f, i) => {
    const [cell, tall] = dress(u, f, i);
    return { uv: [UV[cell], UV[`${cell}_s`] || UV[cell], UV[`${cell}_a`] || UV[cell]], tall: tall * (0.9 + 0.2 * frac(f.luck * 7.31)), shade: 0.88 + 0.2 * frac(f.luck * 13.7) };
  }));
  // Which way a man was facing when he was hit, kept so the dead do not turn over as the living move on.
  const fellFacing = army.map((u) => new Float32Array(u.figures.length * 2));
  const max = army.reduce((n, u) => n + u.figures.length, 0) * 2 + still.length + high.length + worn.length + roads.length + CAPTIONS.length + 420;
  const rows = new Float32Array(max * STRIDE), sorted = new Float32Array(max * STRIDE), keys = new Float32Array(max);
  const order = new Uint32Array(max);
  const cutVao = gl.createVertexArray(), cutBuf = gl.createBuffer();
  gl.bindVertexArray(cutVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, 0, 0.5, 0, -0.5, 1, 0.5, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, cutBuf); gl.bufferData(gl.ARRAY_BUFFER, sorted.byteLength, gl.DYNAMIC_DRAW);
  for (const [i, n, off] of [[1, 3, 0], [2, 2, 3], [3, 4, 5], [4, 4, 9], [5, 1, 13], [6, 3, 14]]) {
    gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, off * 4); gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);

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

  const at = [0, 0], man = {}, face = [0, 0];
  const ASPECT = CELL.w / CELL.h;
  let n = 0;
  // Behind the eye or off to one side: most of the field, when the reader stands in it. sight holds the frame's view.
  const sight = { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 1, rx: 1, rz: 0, wide: 1 };
  const hidden = (x, y, z, room) => {
    const dx = x - sight.x, dz = z - sight.z, deep = dx * sight.fx + (y - sight.y) * sight.fy + dz * sight.fz;
    return deep < 0 || Math.abs(dx * sight.rx + dz * sight.rz) > deep * sight.wide + room;
  };
  // One cut-out: where its foot is, its size, which picture, and how it is shown.
  const put = (uv, x, y, z, w, h, flip, flat, angle, fade, alpha, layer, lean = 0, glow = 0, shade = 1) => {
    if (n >= max || (flat === 0 && hidden(x, y, z, w + 2))) return;
    const o = n * STRIDE;
    rows[o] = x; rows[o + 1] = y; rows[o + 2] = z; rows[o + 3] = w; rows[o + 4] = h;
    rows[o + 5] = uv[0]; rows[o + 6] = uv[1]; rows[o + 7] = uv[2]; rows[o + 8] = uv[3];
    rows[o + 9] = flip; rows[o + 10] = flat; rows[o + 11] = angle; rows[o + 12] = fade; rows[o + 13] = alpha;
    rows[o + 14] = lean; rows[o + 15] = glow; rows[o + 16] = shade;
    keys[n] = layer; n++;
  };
  // Which way a unit looks at t: where it is going, or, when it stands, at the nearest enemy.
  const facing = (unit, move, t, out) => {
    if (move.go > 0.2) { out[0] = move.hx; out[1] = move.hz; return out; }
    let best = Infinity; out[0] = unit.side === 'italy' ? -1 : 1; out[1] = 0;
    for (const other of army) {
      if (other.side === unit.side || other.kind === 'court' || other.kind === 'staff') continue;
      const p = poseAt(other.keys, t), d = Math.hypot(p.x - move.pose.x, p.z - move.pose.z);
      if (p.alive > 0.05 && d < best) { best = d; out[0] = p.x - move.pose.x; out[1] = p.z - move.pose.z; }
    }
    return out;
  };
  // A drifting cloud that depends on the battle's clock alone, so a paused picture holds still.
  const cloud = (uv, pose, count, rate, seedBase, t, lift, big, strength, depth, hard = 0) => {
    for (let i = 0; i < count; i++) {
      const run = t * rate + i * 0.381 + seedBase, life = run % 1, seed = Math.floor(run) * 7 + i * 13 + seedBase * 180;
      const a = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1, b = Math.abs(Math.sin(seed * 78.233) * 12543.123) % 1;
      place(pose, a, b, at);
      const y = heightAt(at[0], at[1]) + lift * (0.4 + life), swell = hard > 0.5 ? Math.min(1, life * 5 + 0.1, (1 - life) * 2.6) * Math.min(1, 0.45 + strength) : 1, size = big * (0.6 + life) * swell;
      // From above, smoke is a wash; from among the men it is solid painted puffs that swell and are gone.
      const whole = strength * (1 - life) * Math.min(1, life * 6), solid = depth(at[0], y, at[1]) > 12 ? Math.min(1, (1 - life) * 9) : 0;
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

    // Flat on the cloth first: Saint George in the frame, the roads, the ground the armies have trodden, then the words.
    if (near < 1) put(UV.lunette, 0, 0.06, -(FIELD.z + 1.5), 30, 18.75, 0, 1, 0, 0, 1 - near, 5e6);
    for (const [x, z, angle] of roads) put(UV.track, x, heightAt(x, z) + 0.1, z, 2, 3.6, 0, 1, angle, 0, 0.5, 4.6e6);
    for (const mark of worn) {
      if (mark.t > t) break;
      put(UV.track, mark.x, heightAt(mark.x, mark.z) + 0.12, mark.z, mark.wide, mark.wide * 1.25, 0, 1, mark.angle, 0, Math.min(1, (t - mark.t) / 2) * 0.42, 4.5e6);
    }
    if (near < 1) CAPTIONS.forEach(([, x, z, size], i) => put(UV[`caption${i}`], x, heightAt(x, z) + 0.08, z, size * 10.4, size * 1.3, 0, 1, 0, 0, 0.9 * (1 - near), 4e6));
    const flat = n;
    // Seen from among the men, Saint George rides in his arch on the western sky, where the Adwa paintings put him. By night he waits.
    const day = near * (1 - night);
    if (day > 0.01) put(UV.lunette, -150, 1, -6, 46, 28.75, 0, 0, 0, 0, day, 1e6);
    // The painted peaks stand on their mountains; trees bend a little in the wind off the plateau.
    for (const [cell, x, z, tall, wide] of high) { const y = heightAt(x, z) * 0.3; put(UV[cell], x, y, z, wide, tall, 0, 0, 0, 0, 1, depth(x, y, z)); }
    for (const [cell, x, z, h, sways] of still) {
      const y = heightAt(x, z);
      if (cell === 'fire') { const lick = 1 + 0.16 * Math.sin(clock * 9 + x * 3) + 0.1 * Math.sin(clock * 13.7 + z); put(UV.fire, x, y, z, h * ASPECT, h * lick, 0, 0, 0, 0, 1, depth(x, y, z), 0, 1); continue; }
      // Nothing painted may stand right in front of the eye: it thins out as the camera comes up to it.
      const big = sways ? 1.05 : 1.45, deep = depth(x, y, z), seen = near > 0 ? Math.min(1, Math.max(0, (deep - 13) / 2)) : 1;
      if (seen <= 0) continue;
      put(UV[cell], x, y, z, h * ASPECT * big, h * big, 0, 0, 0, 0, seen, deep, sways ? Math.sin(clock * 0.9 + x * 0.3 + z * 0.2) * 0.035 + Math.sin(clock * 2.3 + x) * 0.012 : 0);
    }

    army.forEach((unit, ui) => {
      const move = unitMove(unit, paced[ui], t), pose = move.pose;
      facing(unit, move, t, face);
      const flip = face[0] * rx + face[1] * rz > 0 ? 1 : 0, turn = flip ? -1 : 1;
      const horse = unit.kind === 'horse';
      unit.figures.forEach((f, fi) => {
        const look = looks[ui][fi], tall = look.tall;
        figureMove(unit, f, move, t, man);
        let x = man.x, z = man.z;
        if (man.down > 0) {
          // The dead stay in the picture where they fell, lying as men lie, a little sunk into the cloth's colour.
          const kept = fellFacing[ui];
          if (!kept[fi * 2] && !kept[fi * 2 + 1]) { const then = unitMove(unit, paced[ui], f.falls); facing(unit, then, f.falls, at); kept[fi * 2] = at[0] || 1e-3; kept[fi * 2 + 1] = at[1]; }
          const wasFlip = kept[fi * 2] * rx + kept[fi * 2 + 1] * rz > 0 ? 1 : 0, side = f.phase > Math.PI ? 1 : -1;
          const y = heightAt(x, z) + 0.25 * man.down;
          put(look.uv[man.down < 0.4 ? 2 : 0], x, y, z, tall * ASPECT, tall, wasFlip, 0, 0, 0.3 * man.down, 1, depth(x, y, z) + 0.6, man.lean * side, 0, look.shade);
          return;
        }
        const y = heightAt(x, z) + man.lift * (horse ? 1.6 : 1);
        // A galloping horse rocks from its hind legs to its forelegs; a man leans the way he runs.
        const lean = horse ? Math.sin(move.path / 4.2 * Math.PI * 2 + f.phase) * 0.1 * move.go : man.lean;
        const uv = look.uv[man.frame === ACT ? (horse ? 0 : 2) : man.frame === STEP ? 1 : 0];
        const deep = depth(x, y, z), seen = near > 0 ? Math.min(1, Math.max(0, (deep - 8) / 1.2)) : 1;
        if (seen <= 0) return;
        put(uv, x, y, z, tall * ASPECT, tall, flip, 0, 0, 0, seen, deep, lean * turn, 0, look.shade);
        if (man.flash > 0) {
          const reach = tall * 0.42 * -turn, fyy = y + tall * 0.52;
          put(UV.flash, x + rx * reach, fyy, z + rz * reach, tall * 0.34, tall * 0.5, 0, 0, 0, 0, man.flash, depth(x, y, z) - 0.2, 0, 1);
        }
      });
      if (unit.kind === 'court' || unit.kind === 'staff' || pose.alive < 0.02) return;
      // Powder smoke where a unit is fighting, and by day the dust a marching or riding unit lifts.
      if (pose.wild > 0.25) cloud(UV.smoke, pose, Math.min(7, Math.ceil(unit.figures.length / 12)), 0.5, ui * 0.17, t, 3.4, 3.2, pose.wild * 0.62, depth, near);
      if (move.go > 0.45 && night < 0.6) cloud(UV.dust, pose, Math.min(horse ? 9 : 5, Math.ceil(unit.figures.length / 9)), 0.7, ui * 0.23 + 0.5, t, 1.2, horse ? 4.6 : 3.4, move.go * (1 - night) * (horse ? 0.75 : 0.5), depth);
      // The mountain guns and the cartridges went on mules: a short train walks behind each battery while it marches.
      if (unit.kind === 'gun' && move.go > 0.1) {
        const hl = Math.hypot(move.hx, move.hz) || 1;
        for (let k = 0; k < 3; k++) {
          const x = pose.x - (move.hx / hl) * (3.5 + k * 3.2) + Math.sin(k * 5 + ui) * 0.8, z = pose.z - (move.hz / hl) * (3.5 + k * 3.2) + Math.cos(k * 3 + ui), y = heightAt(x, z) + Math.abs(Math.sin(move.path * 1.6 + k * 2)) * 0.14;
          put(UV.mule, x, y, z, 4.4 * ASPECT, 4.4, flip, 0, 0, 0, 1, depth(x, y, z));
        }
      }
    });

    // Vultures gather over the valleys once the brigades have broken.
    if (t > 88) for (let k = 0; k < 9; k++) {
      const [cx, cz] = k % 3 ? PLACES.mariamShavitu : PLACES.belah, a = clock * (0.22 + k * 0.013) + k * 2.1, r = 7 + (k % 4) * 3;
      const x = cx + 6 + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.8, y = 13 + (k % 3) * 2.5;
      put(UV.bird, x, y, z, 3.4, 3.4 * 1.5, Math.sin(a) > 0 ? 1 : 0, 0, 0, 0, smooth(Math.min(1, (t - 88 - k * 0.8) / 3)) * 0.85, depth(x, y, z), Math.sin(a * 2) * 0.2);
    }
    // The moon and the sun look down from the corners of the picture, as they do in the old paintings.
    const tallNdc = 0.34, wideNdc = tallNdc * ASPECT * 1.5 * canvas.height / canvas.width, sun = Math.max(dawn * (1 - night), Math.min(1, dusk * 2.6));
    if (night > 0.01) put(UV.moon, -0.74, 0.92 - tallNdc * 0.62, 0, wideNdc, tallNdc * 1.5, 0, 2, 0, 0, night, -1e6, 0, 1);
    if (sun > 0.01) put(UV.sun, 0.74, 0.92 - tallNdc * 0.62 - (dusk > 0 ? dusk * 0.12 : (1 - dawn) * 0.2), 0, wideNdc, tallNdc * 1.5, 0, 2, 0, 0, sun, -1e6, 0, 1);

    // Farthest first, so nearer figures are painted over farther ones.
    for (let i = 0; i < n; i++) order[i] = i;
    // What lies flat on the cloth is already in its order and goes first; only what stands up is sorted.
    order.subarray(flat, n).sort((a, b) => keys[b] - keys[a]);
    sorted.set(rows.subarray(0, flat * STRIDE));
    for (let i = flat; i < n; i++) { const from = order[i] * STRIDE; sorted.set(rows.subarray(from, from + STRIDE), i * STRIDE); }

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.11 * (1 - night * 0.5), 0.09 * (1 - night * 0.3), 0.075 + night * 0.06, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (near > 0) {
      gl.useProgram(sky.p); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(null);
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

    gl.useProgram(cut.p);
    gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniformMatrix4fv(cut.u.vp, false, viewProj); gl.uniform3f(cut.u.right, rx, 0, rz); gl.uniform3f(cut.u.up, ux, uy, uz);
    gl.uniform1f(cut.u.night, night); gl.uniform1f(cut.u.dawn, dawn); gl.uniform1f(cut.u.dusk, dusk);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sheet); gl.uniform1i(cut.u.sheet, 0);
    gl.bindVertexArray(cutVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, cutBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sorted, 0, n * STRIDE);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    gl.bindVertexArray(null); gl.depthMask(true);
  }
  return scene;
}

export { HILLS };
