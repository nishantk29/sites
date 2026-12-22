// Adwa's art: a painted cloth in the manner of Ethiopian history painting, brought to life. The land is a low
// relief painted in flat colour with a black line; every figure is a flat cut-out from the sheet in sprites.js that
// always turns its painted side to you. This file is the only one that knows the style.
import { poseAt, place, rng, smooth } from '../engine/timeline.js';
import { FIELD, HILLS, heightAt, streamDistance, CAPTIONS } from './land.js';
import { PLACES } from './battle.js';
import { cells, paintSheet, CELL } from './sprites.js';

const FONT = '"Abyssinica SIL", Literata, serif';
const FRAME = 12;

const LAND_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float stream;
uniform mat4 vp; out vec3 vW; out vec3 vN; out float vS;
void main(){ vW=p; vN=n; vS=stream; gl_Position=vp*vec4(p,1.); }`;
const LAND_FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in float vS;
uniform float night; uniform float dusk; uniform vec2 field;
out vec4 o;
float hash(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
const vec3 INK=vec3(.106,.082,.071), WHITE=vec3(.957,.925,.847), RED=vec3(.722,.161,.122), YELLOW=vec3(.91,.71,.19),
  GREEN=vec3(.184,.478,.271), BLUE=vec3(.153,.314,.561);
void main(){
  vec2 q=vW.xz; float h=vW.y;
  // The ground: ochre laid on in long strokes.
  vec3 c=vec3(.875,.69,.33)*(0.93+0.1*noise(q*vec2(.35,1.4))+0.05*noise(q*3.1));
  // Mountains: bands of two greens with a black line between them, and a heavier line round the foot.
  float w=fwidth(h)+1e-4, k=(h-1.1)/3.1, f=fract(k), band=floor(k);
  if(h>1.1){
    vec3 g=mix(vec3(.25,.55,.31), vec3(.36,.64,.36), mod(band,2.));
    g*=0.94+0.1*noise(q*vec2(1.6,.5))+(dot(normalize(vN),normalize(vec3(-.5,.7,.5)))>.62?.05:-.04);
    float edge=min(f,1.-f)*3.1;
    c=mix(vec3(.1,.27,.16),g,smoothstep(.4,1.2,edge/w));
  }
  c=mix(c,INK,(1.-smoothstep(1.4,2.6,abs(h-1.1)/w))*step(.5,h));
  // The stream.
  float wave=sin(q.y*1.6+sin(q.x*2.)*1.2);
  vec3 water=mix(BLUE,WHITE,smoothstep(.86,.97,wave)*.8);
  c=mix(c,INK,1.-smoothstep(1.25,1.45,vS)); c=mix(c,water,1.-smoothstep(.95,1.05,vS));
  // The painted frame: red, yellow with black lozenges, green.
  float e=max(abs(q.x)-field.x, abs(q.y)-field.y);
  if(e>0.){
    float s=abs(q.x)-field.x>abs(q.y)-field.y?q.y:q.x;
    vec3 b=e<2.8?RED:e<6.?YELLOW:e<8.8?GREEN:WHITE;
    float loz=abs(fract(s/3.2)-.5)*2.+abs(e-4.4)/1.25;
    if(e>2.8&&e<6.&&loz<.62) b=INK;
    float l=min(min(abs(e-.0),abs(e-2.8)),min(abs(e-6.),abs(e-8.8)));
    b=mix(INK,b,smoothstep(.16,.3,l));
    c=b*(0.95+0.07*noise(q*2.));
  }
  // Cloth weave, then the hour: blue before dawn, warm towards evening.
  c*=0.965+0.035*sin(q.x*9.)*sin(q.y*9.);
  c=mix(c,c*vec3(.66,.74,.95),night*.6); c=mix(c,c*vec3(1.,.84,.68),dusk*.55);
  o=vec4(c,1.);
}`;

const CUT_VS = `#version 300 es
layout(location=0) in vec2 corner;
layout(location=1) in vec3 at; layout(location=2) in vec2 size; layout(location=3) in vec4 uv;
layout(location=4) in vec4 how;   // flip, flat, angle, fade
layout(location=5) in float alpha;
uniform mat4 vp; uniform vec3 right; uniform vec3 up;
out vec2 vUV; out float vFade; out float vAlpha;
void main(){
  float cx=corner.x*(how.x>.5?-1.:1.);
  vec3 w;
  if(how.y>.5){ float c=cos(how.z), s=sin(how.z); vec2 l=vec2(corner.x*size.x,(.5-corner.y)*size.y);
    w=at+vec3(l.x*c-l.y*s, 0., l.x*s+l.y*c); }
  else w=at+right*corner.x*size.x+up*corner.y*size.y;
  vec4 anchor=vp*vec4(at,1.); vec4 clip=vp*vec4(w,1.);
  // The whole cut-out takes the depth of its foot, so a slope behind a figure never slices through it.
  clip.z=(anchor.z/anchor.w-.0006)*clip.w;
  gl_Position=clip;
  vUV=vec2(mix(uv.x,uv.z,cx+.5), mix(uv.w,uv.y,corner.y)); vFade=how.w; vAlpha=alpha;
}`;
const CUT_FS = `#version 300 es
precision highp float;
in vec2 vUV; in float vFade; in float vAlpha;
uniform sampler2D sheet; uniform float night; uniform float dusk;
out vec4 o;
void main(){
  vec4 t=texture(sheet,vUV);
  if(t.a<.02) discard;
  vec3 c=mix(t.rgb, vec3(.72,.57,.3)*t.a, vFade);
  c=mix(c,c*vec3(.66,.74,.95),night*.6); c=mix(c,c*vec3(1.,.84,.68),dusk*.55);
  o=vec4(c,t.a)*vAlpha;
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

// The land as a mesh: a grid lifted by heightAt, out to the edge of the painted frame.
function landMesh() {
  const step = 1.25, x0 = -(FIELD.x + FRAME), z0 = -(FIELD.z + FRAME);
  const nx = Math.round((2 * -x0) / step), nz = Math.round((2 * -z0) / step);
  const v = new Float32Array((nx + 1) * (nz + 1) * 7);
  for (let j = 0, o = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, o += 7) {
    const x = x0 + i * step, z = z0 + j * step;
    const inside = Math.abs(x) <= FIELD.x && Math.abs(z) <= FIELD.z;
    const y = inside ? heightAt(x, z) : 0;
    const dx = heightAt(x + 0.5, z) - heightAt(x - 0.5, z), dz = heightAt(x, z + 0.5) - heightAt(x, z - 0.5);
    const l = Math.hypot(dx, 1, dz);
    v.set([x, y, z, -dx / l, 1 / l, -dz / l, inside ? streamDistance(x, z) : 9], o);
  }
  const idx = new Uint32Array(nx * nz * 6);
  for (let j = 0, o = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    idx.set([a, c, b, b, c, d], o); o += 6;
  }
  return { v, idx };
}

// Things that stand still: the town, churches, camps, trees, the words and Saint George. [cell, x, z, height, flat?]
function scenery() {
  const rand = rng(1888), out = [];
  const [ax, az] = PLACES.adwa;
  for (let i = 0; i < 16; i++) { const a = rand() * 6.28, r = 2 + rand() * 7; out.push(['hut', ax + Math.cos(a) * r * 0.8, az + Math.sin(a) * r, 2.6 + rand() * 0.6]); }
  for (const [dx, dz] of [[0, -1], [-4, 6], [3, -8]]) out.push(['church', ax + dx, az + dz, 4.4]);
  // Churches the accounts name: Enda Abba Garima, Enda Kidane Meret and Mariam Shavitu.
  out.push(['church', -47, 36, 3.8], ['church', PLACES.endaKidaneMeret[0] - 2, PLACES.endaKidaneMeret[1] - 8, 3.8], ['church', PLACES.mariamShavitu[0] - 3, PLACES.mariamShavitu[1] + 1, 3.8]);
  // The camps round the town; the emperor's tent was red.
  out.push(['redTent', -68, 12, 4.2]);
  for (const [cx, cz, n] of [[-66, 20, 9], [-70, -8, 8], [-58, 0, 7], [-57, 28, 5], [-68, 34, 5], [-57, -12, 5], [-63, -18, 4], [-69, -26, 5], [-52, -30, 5], [-41, -50, 3], [-66, 3, 4]]) {
    for (let i = 0; i < n; i++) out.push(['tent', cx + (rand() - 0.5) * 9, cz + (rand() - 0.5) * 13, 2.5 + rand() * 0.5]);
  }
  for (let i = 0; i < 150 && out.length < 190; i++) {
    const x = (rand() - 0.5) * 2 * (FIELD.x - 3), z = (rand() - 0.5) * 2 * (FIELD.z - 3), h = heightAt(x, z);
    if (h > 0.8 && h < 6 || (h <= 0.8 && rand() < 0.22 && streamDistance(x, z) > 3)) out.push([rand() < 0.6 ? 'tree' : 'tree2', x, z, 3 + rand() * 1.4]);
  }
  return out;
}

const FOOT = [['rifle0', 0.14], ['rifle1', 0.28], ['rifle2', 0.4], ['stripe0', 0.5], ['stripe1', 0.6], ['stripe2', 0.7], ['spear0', 0.76],
  ['spear1', 0.82], ['spear2', 0.87], ['band0', 0.92], ['band1', 0.96], ['pennant', 0.985], ['chief1', 2]];
const COURT = ['menelik', 'taytu', 'tabot', 'priest', 'priest', 'chief0', 'chief2', 'priest'];
// Which cut-out a figure wears, and how tall it stands.
function dress(unit, f, i) {
  if (unit.kind === 'court') return [COURT[i % COURT.length], i < 2 ? 4.8 : 3.6];
  if (unit.kind === 'foot') return unit.who && i === Math.floor(unit.figures.length / 2) ? [`chief${unit.id.length % 3}`, 4.1] : [FOOT.find(([, upTo]) => f.luck < upTo)[0], 3.3];
  if (unit.kind === 'horse') return [`horse${Math.floor(f.luck * 3)}`, 3.9];
  if (unit.kind === 'askari') return [f.luck < 0.5 ? 'askari' : 'askari2', 3.3];
  if (unit.kind === 'gun') return ['gun', 3.3];
  if (unit.kind === 'staff') return [i ? 'tricolore' : 'officer', 3.8];
  return [i === 0 ? 'tricolore' : f.luck < 0.5 ? 'italian' : 'italian2', 3.3];
}

const STRIDE = 14;
export function create(canvas, army) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;
  let land, cut;
  try {
    land = program(gl, LAND_VS, LAND_FS, ['vp', 'night', 'dusk', 'field']);
    cut = program(gl, CUT_VS, CUT_FS, ['vp', 'right', 'up', 'sheet', 'night', 'dusk']);
  } catch { return null; }

  const mesh = landMesh();
  const landVao = gl.createVertexArray();
  gl.bindVertexArray(landVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, mesh.v, gl.STATIC_DRAW);
  for (const [i, n, off] of [[0, 3, 0], [1, 3, 12], [2, 1, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, off); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);

  const still = scenery();
  const looks = army.map((u) => u.figures.map((f, i) => dress(u, f, i)));
  const max = army.reduce((n, u) => n + u.figures.length, 0) + still.length + CAPTIONS.length + 260;
  const rows = new Float32Array(max * STRIDE), sorted = new Float32Array(max * STRIDE), keys = new Float32Array(max);
  const order = new Uint32Array(max);
  const cutVao = gl.createVertexArray(), cutBuf = gl.createBuffer();
  gl.bindVertexArray(cutVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, 0, 0.5, 0, -0.5, 1, 0.5, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, cutBuf); gl.bufferData(gl.ARRAY_BUFFER, sorted.byteLength, gl.DYNAMIC_DRAW);
  for (const [i, n, off] of [[1, 3, 0], [2, 2, 3], [3, 4, 5], [4, 4, 9], [5, 1, 13]]) {
    gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, off * 4); gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);

  // The sheet of cut-outs. It is painted at once, and again when the caption font has arrived.
  const UV = cells(CAPTIONS);
  const sheet = gl.createTexture(), paper = document.createElement('canvas');
  const scene = { draw, onchange: null };
  const paint = () => {
    paintSheet(paper, CAPTIONS, FONT);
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

  const at = [0, 0];
  const ASPECT = CELL.w / CELL.h;
  let n = 0;
  // One cut-out: where its foot is, its size, which picture, and how it is shown.
  const put = (cell, x, y, z, w, h, flip, flat, angle, fade, alpha, layer) => {
    const o = n * STRIDE, uv = UV[cell];
    rows[o] = x; rows[o + 1] = y; rows[o + 2] = z; rows[o + 3] = w; rows[o + 4] = h;
    rows[o + 5] = uv[0]; rows[o + 6] = uv[1]; rows[o + 7] = uv[2]; rows[o + 8] = uv[3];
    rows[o + 9] = flip; rows[o + 10] = flat; rows[o + 11] = angle; rows[o + 12] = fade; rows[o + 13] = alpha;
    keys[n] = layer; n++;
  };

  function draw({ t, clock, viewProj, eye, cam }) {
    // Which way the picture plane faces: every upright cut-out is turned square to the eye.
    let fx = cam.x - eye[0], fy = -eye[1], fz = cam.z - eye[2];
    const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
    let rx = -fz, rz = fx; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
    const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
    const depth = (x, y, z) => (x - eye[0]) * fx + (y - eye[1]) * fy + (z - eye[2]) * fz;
    n = 0;

    // Flat on the cloth first: Saint George in the frame, the words, then the fallen.
    put('lunette', 0, 0.06, -(FIELD.z + 1.5), 30, 18.75, 0, 1, 0, 0, 1, 5e6);
    CAPTIONS.forEach(([, x, z, size], i) => put(`caption${i}`, x, heightAt(x, z) + 0.08, z, size * 10.4, size * 1.3, 0, 1, 0, 0, 0.9, 4e6));
    for (const [cell, x, z, h] of still) { const y = heightAt(x, z); put(cell, x, y, z, h * ASPECT, h, 0, 0, 0, 0, 1, depth(x, y, z)); }

    army.forEach((unit, ui) => {
      const pose = poseAt(unit.keys, t), ahead = poseAt(unit.keys, Math.min(unit.keys.at(-1).t, t + 0.6)), behind = poseAt(unit.keys, Math.max(0, t - 0.6));
      let hx = ahead.x - behind.x, hz = ahead.z - behind.z;
      const speed = Math.hypot(hx, hz);
      // Side-on figures look the way they move; standing, the Italians face west and the horsemen east.
      if (speed < 0.25) { hx = unit.side === 'italy' ? -1 : 1; hz = 0; }
      const flip = hx * rx + hz * rz > 0 ? 1 : 0;
      const sideOn = unit.side === 'italy' || unit.kind === 'horse';
      const marching = Math.min(1, speed * 1.2);
      unit.figures.forEach((f, fi) => {
        const [cell, tall] = looks[ui][fi];
        const fallen = t >= f.falls;
        const p = fallen ? poseAt(unit.keys, f.falls) : pose;
        place(p, f.u, f.v, at);
        const loose = unit.side === 'ethiopia' ? 0.9 + p.wild * 1.6 : 0.3 + p.wild * 1.8;
        let x = at[0] + f.jx * loose, z = at[1] + f.jz * loose;
        if (fallen) {
          // The dead stay in the picture, laid on the cloth where they fell, as at the foot of the old paintings.
          const down = smooth(Math.min(1, (t - f.falls) / 1.6));
          const y = heightAt(x, z) + 0.05;
          put(cell, x, y, z, tall * ASPECT, tall, 0, 1, f.phase, 0.35 * down, 1, 3e6 + depth(x, y, z));
          return;
        }
        const stir = p.wild * 0.22;
        x += Math.sin(clock * 2.3 + f.phase) * stir; z += Math.cos(clock * 1.9 + f.phase * 2) * stir;
        const y = heightAt(x, z) + Math.abs(Math.sin(clock * 5 + f.phase)) * 0.16 * marching;
        put(cell, x, y, z, tall * ASPECT, tall, sideOn ? flip : 0, 0, 0, 0, 1, depth(x, y, z));
      });
      // Powder smoke where a unit is fighting. It depends on the moment alone, so a paused picture holds still.
      if (pose.wild > 0.25 && unit.kind !== 'court' && unit.kind !== 'staff') {
        const puffs = Math.min(6, Math.ceil(unit.figures.length / 14));
        for (let i = 0; i < puffs; i++) {
          const life = (t * 0.55 + i * 0.381 + ui * 0.17) % 1, seed = Math.floor(t * 0.55 + i * 0.381 + ui * 0.17) * 7 + i * 13 + ui * 31;
          const a = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1, b = Math.abs(Math.sin(seed * 78.233) * 12543.123) % 1;
          place(pose, a, b, at);
          const y = heightAt(at[0], at[1]) + 1.6 + life * 2.2, size = 1.3 + life * 2.4;
          put('smoke', at[0], y, at[1], size, size * 1.5, 0, 0, 0, 0, pose.wild * (1 - life) * 0.6, depth(at[0], y, at[1]) - 0.5);
        }
      }
    });

    // Farthest first, so nearer figures are painted over farther ones.
    for (let i = 0; i < n; i++) order[i] = i;
    const view = order.subarray(0, n);
    view.sort((a, b) => keys[b] - keys[a]);
    for (let i = 0; i < n; i++) { const from = view[i] * STRIDE; sorted.set(rows.subarray(from, from + STRIDE), i * STRIDE); }

    const night = 1 - smooth(Math.min(1, t / 15)), dusk = smooth(Math.min(1, Math.max(0, (t - 86) / 24)));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.11, 0.09, 0.075, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.useProgram(land.p);
    gl.uniformMatrix4fv(land.u.vp, false, viewProj); gl.uniform1f(land.u.night, night); gl.uniform1f(land.u.dusk, dusk);
    gl.uniform2f(land.u.field, FIELD.x, FIELD.z);
    gl.bindVertexArray(landVao); gl.drawElements(gl.TRIANGLES, mesh.idx.length, gl.UNSIGNED_INT, 0);

    gl.useProgram(cut.p);
    gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniformMatrix4fv(cut.u.vp, false, viewProj); gl.uniform3f(cut.u.right, rx, 0, rz); gl.uniform3f(cut.u.up, ux, uy, uz);
    gl.uniform1f(cut.u.night, night); gl.uniform1f(cut.u.dusk, dusk);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sheet); gl.uniform1i(cut.u.sheet, 0);
    gl.bindVertexArray(cutVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, cutBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sorted, 0, n * STRIDE);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    gl.bindVertexArray(null); gl.depthMask(true);
  }
  return scene;
}

export { HILLS };
