// Panipat's art: a page from a Mughal manuscript that moves. The ground is one painted sheet lying flat; every
// figure is a small flat painting that always faces the viewer, so men and animals stay in profile however the
// page is tilted. That is how the court painters stacked a crowd up the page. This file owns the renderer.
import { rng, place, poseAt, smooth } from '../engine/timeline.js';
import * as more from './more.js';
import { scenery, birds } from './extras.js';
import { PACE, pathTable, pathAt, speedAt, horsePose, stepPose, matchlockPose, lieAt, lightAt } from './moves.js';
import { project } from '../engine/camera.js';
import { paintSheet } from './sprites.js';
import { paintGround, SPAN, PAGE } from './ground.js';
import { CARTS, DITCH, SHOTS, DURATION } from './battle.js';

const GROUND_VS = `#version 300 es
layout(location=0) in vec2 p; uniform mat4 vp; out vec2 w;
void main(){ w=p*420.; gl_Position=vp*vec4(w.x,0.,w.y,1.); }`;
const GROUND_FS = `#version 300 es
precision highp float;
in vec2 w; uniform sampler2D page; uniform vec2 edge; uniform vec3 light; uniform vec4 trod; out vec4 o;
float hash(vec2 q){ return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec3 c=texture(page,(w+${SPAN}.)/${2 * SPAN}.).rgb;
  float fw=fwidth(w.x)+fwidth(w.y);
  c*=1.+.05*(hash(floor(w*5.))-.5)*clamp(.5/fw,0.,1.);
  // Where the Sultan's army has passed the grass is trodden to pale earth, pocked with hoof marks.
  float worn=smoothstep(trod.z-2.,trod.z+5.,w.y)*smoothstep(trod.w+6.,trod.w-4.,w.y)*smoothstep(trod.y+8.,trod.y-4.,abs(w.x-trod.x));
  float mark=step(.8,hash(floor(w*vec2(5.,6.4))))*clamp(.25/fw,0.,1.);
  c=mix(c,vec3(.83,.76,.58)*(1.-.1*mark),worn*.36*step(max(abs(w.x)-edge.x,abs(w.y)-edge.y),-10.));
  c*=light;
  // Beyond the page: a mount of dark blue paper sprinkled with gold.
  vec2 d=abs(w)-edge; float past=max(d.x,d.y);
  vec3 mount=vec3(.105,.135,.26);
  mount=mix(mount,vec3(.79,.63,.23),step(.996,hash(floor(w*1.6)))*clamp(.9/fw,0.,1.)*.45);
  mount*=1.-.45*smoothstep(4.,0.,past);
  mount=mix(mount,vec3(.075,.095,.19),smoothstep(230.,400.,length(w)));
  o=vec4(mix(c,mount,clamp(past/fw+.5,0.,1.)),1.);
}`;
// One sprite: where its feet are, its size, its place on the sheet, and turn, flip, alpha, wash.
const SPRITE_VS = `#version 300 es
layout(location=0) in vec2 corner; layout(location=1) in vec3 at; layout(location=2) in vec2 size;
layout(location=3) in vec4 uv; layout(location=4) in vec4 how;
uniform mat4 vp; uniform vec3 right; uniform vec3 up;
out vec2 vUV; out vec2 vFade;
void main(){
  vec2 l=corner*size; float c=cos(how.x), s=sin(how.x);
  l=vec2(l.x*c-l.y*s, l.x*s+l.y*c);
  float u=how.y>0. ? corner.x+.5 : .5-corner.x;
  vUV=vec2(mix(uv.x,uv.z,u), mix(uv.w,uv.y,corner.y)); vFade=how.zw;
  gl_Position=vp*vec4(at+right*l.x+up*l.y,1.);
}`;
const SPRITE_FS = `#version 300 es
precision mediump float;
in vec2 vUV; in vec2 vFade; uniform sampler2D sheet; uniform vec3 light; out vec4 o;
void main(){
  vec4 c=texture(sheet,vUV);
  // The fallen lose their colour and keep their ink line, like a drawing left unpainted.
  float l=dot(c.rgb,vec3(.3,.59,.11))/max(c.a,.001);
  c.rgb=mix(c.rgb, mix(vec3(.3,.25,.22),vec3(.9,.86,.74),l)*c.a, vFade.y);
  c.rgb*=light;
  o=c*vFade.x;
}`;
const STRIDE = 13;

function program(gl, vs, fs, names) {
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  return { prog, at: Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)])) };
}

function texture(gl, source, premultiplied) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiplied);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  return tex;
}

const ARCHERS = [['flankRight', 48, 86], ['flankLeft', 48, 86], ['right', 52, 86], ['left', 50, 86], ['centre', 60, 84], ['vanguard', 60, 84]];
const TARGETS = ['lodiVan', 'lodiCentre', 'lodiFoot', 'lodiLeft', 'lodiRight', 'elephants'];
const frac = (x) => x - Math.floor(x);

// A browser that cannot draw the page (no WebGL2, or a shader or texture it refuses) gets the words alone.
export function create(canvas, army) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;
  try { return paint(canvas, gl, army); } catch { return null; }
}

function paint(canvas, gl, army) {
  const rand = rng(1526);
  const sheet = paintSheet(rand, more);
  const sprite = sheet.at;
  const ground = program(gl, GROUND_VS, GROUND_FS, ['vp', 'page', 'edge', 'light', 'trod']);
  const figures = program(gl, SPRITE_VS, SPRITE_FS, ['vp', 'right', 'up', 'sheet', 'light']);
  const sheetTex = texture(gl, sheet.canvas, true);
  let pageTex = texture(gl, paintGround(rng(932), { CARTS, DITCH }, null), false);

  const quad = gl.createVertexArray(), quadBuf = gl.createBuffer();
  gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const fixed = scenery(rand);
  const max = army.reduce((n, u) => n + u.figures.length, 0) * 2 + fixed.length + 520;
  const raw = new Float32Array(max * STRIDE), data = new Float32Array(max * STRIDE);
  const depth = new Float32Array(max), order = new Uint16Array(max);
  const vao = gl.createVertexArray(), cornerBuf = gl.createBuffer(), buf = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, 0, 0.5, 0, -0.5, 1, 0.5, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  for (const [i, n, off] of [[1, 3, 0], [2, 2, 3], [3, 4, 5], [4, 4, 9]]) {
    gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, off * 4); gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);

  // The lettering needs its font. When it arrives, paint the page again with the names on it and ask to be redrawn.
  const scene = { draw, onchange: null };
  if (typeof FontFace === 'function') {
    const face = new FontFace('Panipat Nastaliq', 'url(/fonts/noto-nastaliq-urdu-panipat.woff2)');
    face.load().then(() => {
      document.fonts.add(face);
      gl.deleteTexture(pageTex);
      pageTex = texture(gl, paintGround(rng(932), { CARTS, DITCH }, '"Panipat Nastaliq"'), false);
      if (scene.onchange) scene.onchange();
    }).catch(() => {});
  }

  const unit = Object.fromEntries(army.map((u) => [u.id, u]));
  const fell = army.map((u) => u.figures.map(() => null)); // where each fallen figure lies, worked out once
  const at = [0, 0], to = [0, 0];
  let n = 0, eye = [0, 0, 0], fwd = [0, 0, 1], right = [1, 0, 0];

  function put(s, x, y, z, scale, turn, flip, alpha, wash, bias = 0) {
    if (n >= max) return;
    const o = n * STRIDE;
    raw[o] = x; raw[o + 1] = y; raw[o + 2] = z; raw[o + 3] = s.w * scale; raw[o + 4] = s.h * scale;
    raw[o + 5] = s.u0; raw[o + 6] = s.v0; raw[o + 7] = s.u1; raw[o + 8] = s.v1;
    raw[o + 9] = turn; raw[o + 10] = flip; raw[o + 11] = alpha; raw[o + 12] = wash;
    depth[n] = (x - eye[0]) * fwd[0] + (y - eye[1]) * fwd[1] + (z - eye[2]) * fwd[2] + bias;
    order[n] = n; n++;
  }

  // The paintings each figure may wear, worked out once, and how far each unit has gone at every moment.
  const paths = army.map((u) => pathTable(u.keys, DURATION));
  const HORSE = ['stand', 'walk0', 'walk1', 'gallop0', 'gallop1', 'back', 'horse', 'man'];
  const looks = army.map((u) => u.figures.map((f, fi) => {
    const set = (name) => Object.fromEntries(HORSE.map((k) => [k, sprite[name + k] || sprite[name.replace('Flag', '0') + k]]));
    switch (u.kind) {
      case 'archer': return set(fi % 11 === 5 ? 'archerFlag' : `archer${(fi * 5 + u.figures.length) % 6}`);
      case 'afghan': return set(fi % 13 === 6 ? 'afghanFlag' : `afghan${(fi * 7 + u.figures.length) % 6}`);
      case 'babur': return { ...set('babur'), horse: sprite.archer2horse, man: sprite.archer2man };
      case 'matchlock': return { matchlock: sprite[`matchlock${fi % 3}`], load: sprite[`load${fi % 3}`], blow: sprite[`blow${fi % 3}`], man: sprite.matchlockman };
      case 'foot': return { 0: sprite[`foot${fi % 3}0`], '-1': sprite[`foot${fi % 3}-1`], 1: sprite[`foot${fi % 3}1`], man: sprite.footman };
      case 'gun': return { stand: sprite.gun };
      case 'sultan': return { '-1': sprite['sultan-1'], 1: sprite.sultan1, '-1up': sprite['sultan-1'], '1up': sprite.sultan1 };
      default: return { '-1': sprite[`elephant${fi % 3}-1`], 1: sprite[`elephant${fi % 3}1`], '-1up': sprite[`elephant${fi % 3}-1up`], '1up': sprite[`elephant${fi % 3}1up`] };
    }
  }));
  const WASH = 0.42; // the fallen keep a little of their colour, so the field still shows whose men they were

  // One living figure: which painting, how it leans and how far off the ground it is.
  function living(u, f, fi, look, pose, speed, dist, clock, t, x, z, size, flip) {
    const beat = f.phase / 6.2832, lean = (f.jx + f.jz) * 0.035;
    if (u.kind === 'elephant' || u.kind === 'sultan') {
      // An elephant sways as it walks. Frightened, it throws up its trunk, rears a little and turns on its own men.
      const fear = u.kind === 'sultan' ? 0 : pose.wild;
      const balks = fear > 0.2 && Math.sin(clock * 0.8 + f.phase) + fear * 1.5 > 1.1;
      const step = stepPose(speed, dist, beat, PACE.beast) || (fi % 2 ? 1 : -1);
      const back = f.luck < fear * 0.6 ? -1 : 1;
      const sway = Math.sin((dist / PACE.beast + beat) * Math.PI) * 0.03 * Math.min(1, speed) + (balks ? 0.07 + 0.05 * Math.sin(clock * 2.3 + f.phase) : 0);
      put(look[balks ? `${step}up` : step], x, 0, z, size, sway * flip * back, flip * back, 1, 0);
      return;
    }
    if (u.kind === 'matchlock') { put(look[matchlockPose(t, fi).does], x, 0, z, size, lean, 1, 1, 0); return; }
    if (u.kind === 'gun') { put(look.stand, x, 0, z, size, 0, 1, 1, 0); return; }
    if (u.kind === 'foot') {
      const run = Math.max(speed, pose.wild > 0.6 ? 0.5 : 0), step = stepPose(run, dist + (speed < 0.1 ? clock * 0.8 * pose.wild : 0), beat, PACE.foot);
      put(look[step], x, step ? 0.12 : 0, z, size, lean + step * 0.03 * flip, flip, 1, 0);
      return;
    }
    // Horsemen. In the press a horse that is not going anywhere still stamps and half turns.
    const stir = speed < 0.1 && pose.wild > 0.4 ? pose.wild * 0.35 : 0;
    let name = horsePose(Math.max(speed, stir), dist + clock * stir * 1.6, beat);
    if (name[0] === 'g' && u.id.startsWith('flank') && t > 46 && t < 66 && fi % 3 === 0) name = 'back';
    const fly = name === 'gallop0' || name === 'back', gathered = name === 'gallop1';
    put(look[name], x, fly ? 0.34 : 0, z, size, (lean + (fly ? 0.05 : gathered ? -0.06 : 0)) * flip, flip, 1, 0);
  }

  function fill(t, clock, viewProj, aspect) {
    n = 0;
    for (const [name, x, z, scale, flip] of fixed) put(sprite[name], x, 0, z, scale, name[1] === 'r' || name[1] === 'u' ? Math.sin(clock * 0.7 + x) * 0.025 : 0, flip, 1, 0);
    birds(put, sprite, t, clock);
    const foe = poseAt(unit.lodiCentre.keys, t);
    army.forEach((u, ui) => {
      const pose = poseAt(u.keys, t), before = poseAt(u.keys, Math.max(0, t - 0.4));
      const dx = pose.x - before.x, dz = pose.z - before.z, moved = Math.hypot(dx, dz);
      const marching = Math.min(1, moved * 1.6), speed = speedAt(paths[ui], t), dist = pathAt(paths[ui], t);
      // Which way the unit faces: the way it is going, or else towards the enemy.
      let hx = 0, hz = u.side === 'babur' ? 1 : -1;
      if (moved > 0.12) { hx = dx / moved; hz = dz / moved; }
      else if (u.side === 'babur') { const l = Math.hypot(foe.x - pose.x, foe.z - pose.z) || 1; hx = (foe.x - pose.x) / l; hz = (foe.z - pose.z) / l; }
      let across = hx * right[0] + hz * right[2];
      if (Math.abs(across) < 0.15) across = u.side === 'babur' ? 0.15 : -0.15;
      const beast = u.kind === 'elephant' || u.kind === 'sultan';
      const base = u.kind === 'elephant' ? 2.6 : u.kind === 'afghan' ? 0.9 : 0.5; // elephants keep no dressing
      const ranked = u.kind === 'elephant'; // they come on in two loose ranks, big ones and small ones together
      u.figures.forEach((f, fi) => {
        const size = ranked ? 0.84 + f.luck * 0.3 : 0.92 + f.luck * 0.16, back = ranked ? (fi % 2 - 0.5) * 6.4 : 0, look = looks[ui][fi];
        if (t >= f.falls) {
          // The fallen lie where they fell and are not cleared away: the horse on its side, the rider beside it.
          const lie = fell[ui][fi] || (fell[ui][fi] = lieAt(u.keys, f, [0, 0], base).map((v, i) => v + i * back));
          const k = smooth(Math.min(1, (t - f.falls) / 1.4)), flip = f.jx > 0 ? 1 : -1;
          if (beast) { put(look[-1], lie[0], 0.2, lie[1], size, flip * 1.45 * k, flip, 1, WASH * k, 5); return; }
          if (k < 1) put(look.stand || look.matchlock || look[0], lie[0], 0.2, lie[1], size, flip * 1.3 * k, flip, 1 - k, 0, 4);
          if (look.horse) put(look.horse, lie[0], 0, lie[1], size, 0, flip, k, WASH, 6);
          put(look.man, lie[0] + (look.horse ? f.jz * 3.4 : 0), 0, lie[1] + (look.horse ? 0.9 + f.luck : 0), size, f.jz * 0.5, f.luck > 0.5 ? 1 : -1, k, WASH, 6);
          return;
        }
        place(pose, f.u, f.v, at);
        const loose = base + pose.wild * 2.2, stir = pose.wild * 0.3;
        const x = at[0] + f.jx * loose + Math.sin(clock * 3.1 + f.phase) * stir;
        const z = at[1] + back + f.jz * loose + Math.cos(clock * 2.7 + f.phase * 2) * stir;
        const flip = across + pose.wild * (1 - marching) * f.jx * 2.6 >= 0 ? 1 : -1;
        living(u, f, fi, look, pose, speed, dist, clock, t, x, z, size, flip);
      });
      // Dust: curled clouds left where a galloping troop has just been, swelling and thinning as they hang.
      if (speed > 1 && !beast) for (let i = 0; i < 7; i++) {
        const age = ((t * 0.45 + i / 7) % 1) * 2.6, was = poseAt(u.keys, Math.max(0, t - age));
        place(was, frac(i * 0.618 + Math.floor(t * 0.45 + i / 7) * 0.37), frac(i * 0.414), at);
        put(sprite.dust, at[0], 0.3 + age * 0.5, at[1], 0.5 + age * 0.42, 0, i % 2 ? 1 : -1, Math.min(1, age * 2.5) * (1 - age / 2.6) * 0.8 * Math.min(1, speed - 1 + 0.4), 0, 3);
      }
    });

    // Gun smoke: a curled cloud that swells, drifts and thins. Each gun fires at the moments set in battle.js.
    const puff = (x, z, age, size, life) => {
      if (age < 0 || age > life) return;
      const grow = smooth(Math.min(1, age / (life * 0.35)));
      const thin = 1 - smooth(Math.max(0, (age - life * 0.55) / (life * 0.45)));
      put(sprite.smoke, x + age * 0.45, 1.2 + age * 1.1, z + 1.6 + age * 0.2, size * (0.3 + grow * 0.5 + age * 0.03), Math.sin(clock * 0.7 + x) * 0.06, x % 2 > 1 ? 1 : -1, Math.min(1, age / 0.2) * thin, 0, -3);
    };
    for (const id in SHOTS) {
      const pose = poseAt(unit[id].keys, t);
      unit[id].figures.forEach((f, fi) => {
        place(pose, f.u, f.v, at);
        for (const shot of SHOTS[id]) {
          const age = t - shot - fi * 0.7;
          puff(at[0], at[1], age, 1, 5);
          if (age >= 0 && age < 0.4) put(sprite.flash, at[0] + 0.3, 1.6, at[1] + 1.4, 1.1, -0.5, -1, 1 - age / 0.4, 0, -2);
        }
      });
    }
    // The matchlocks behind the screens, in ones and twos while the enemy is close.
    if (t > 33 && t < 78) {
      const pose = poseAt(unit.matchlocks.keys, t);
      unit.matchlocks.figures.forEach((f, fi) => {
        place(pose, f.u, f.v, at);
        const age = matchlockPose(t, fi).turn;
        puff(at[0] + 2, at[1] + 1.5, age, 0.34, 2.2);
        if (age >= 0 && age < 0.3) put(sprite.flash, at[0] + 2.4, 1.9, at[1] + 1, 0.5, 0, 1, 1 - age / 0.3, 0, -2);
      });
    }
    // Arrows from the wings and the flanking parties into the crowded army.
    for (let i = 0; i < 96; i++) {
      const [id, from, until] = ARCHERS[i % ARCHERS.length];
      if (t < from || t > until) continue;
      const src = unit[id], dst = unit[TARGETS[(i * 5) % TARGETS.length]];
      const u = frac(t / (1.5 + (i % 5) * 0.14) + i * 0.3819);
      place(poseAt(src.keys, t), frac(i * 0.618), frac(i * 0.414), at);
      place(poseAt(dst.keys, t), frac(i * 0.271 + 0.2), frac(i * 0.733), to);
      const far = Math.hypot(to[0] - at[0], to[1] - at[1]);
      if (far > 46 || far < 4) continue;
      const point = (v) => [at[0] + (to[0] - at[0]) * v, 2.3 + Math.sin(Math.PI * v) * (2 + far * 0.13), at[1] + (to[1] - at[1]) * v];
      const a = point(u), b = point(u + 0.03), pa = project(viewProj, ...a), pb = project(viewProj, ...b);
      if (!pa || !pb) continue;
      put(sprite.arrow, a[0], a[1], a[2], 1.15, Math.atan2(-(pb[0] - pa[0]) * aspect, -(pb[1] - pa[1])), 1, Math.min(1, u * 8, (1 - u) * 8), 0, -1);
    }
  }

  function draw(frame) {
    const { t, clock, viewProj, cam } = frame;
    eye = frame.eye;
    const f = [cam.x - eye[0], -eye[1], cam.z - eye[2]], fl = Math.hypot(...f);
    fwd = [f[0] / fl, f[1] / fl, f[2] / fl];
    const rl = Math.hypot(fwd[2], fwd[0]) || 1;
    right = [-fwd[2] / rl, 0, fwd[0] / rl];
    const up = [right[1] * fwd[2] - right[2] * fwd[1], right[2] * fwd[0] - right[0] * fwd[2], right[0] * fwd[1] - right[1] * fwd[0]];
    fill(t, clock, viewProj, canvas.width / canvas.height);
    const light = lightAt(t), front = poseAt(unit.elephants.keys, t), rear = poseAt(unit.lodiFoot.keys, Math.min(t, 12));
    // Far things first, so near ones are painted over them.
    const sorted = order.subarray(0, n).sort((p, q) => depth[q] - depth[p]);
    for (let i = 0, o = 0; i < n; i++) for (let k = 0, from = sorted[i] * STRIDE; k < STRIDE; k++) data[o++] = raw[from + k];

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.clearColor(0.075, 0.095, 0.19, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);

    gl.disable(gl.BLEND);
    gl.useProgram(ground.prog); gl.bindTexture(gl.TEXTURE_2D, pageTex);
    gl.uniformMatrix4fv(ground.at.vp, false, viewProj); gl.uniform1i(ground.at.page, 0); gl.uniform2f(ground.at.edge, PAGE.x, PAGE.z);
    gl.uniform3fv(ground.at.light, light); gl.uniform4f(ground.at.trod, front.x, 30, Math.min(front.z, 36), rear.z);
    gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(figures.prog); gl.bindTexture(gl.TEXTURE_2D, sheetTex);
    gl.uniformMatrix4fv(figures.at.vp, false, viewProj); gl.uniform1i(figures.at.sheet, 0);
    gl.uniform3fv(figures.at.light, light); gl.uniform3fv(figures.at.right, right); gl.uniform3fv(figures.at.up, up);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * STRIDE);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    gl.bindVertexArray(null);
  }
  return scene;
}
