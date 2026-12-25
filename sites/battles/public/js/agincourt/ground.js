// The field itself. It starts the day dark with rain, furrows and puddles unbroken, and turns to mud where men and horses
// have been: a small map holds the first moment each patch was trodden and how heavily, so the mud spreads with the clock
// (and draws back when the slider does).
import { poseAt, rng } from '../engine/timeline.js';
import { PICTURE, woodEdge } from './page.js';
import { read, standing } from './moves.js';

const GRAIN = 1.5, WIDE = PICTURE.x * 2 * GRAIN, TALL = (PICTURE.foot - PICTURE.hinge) * GRAIN;

export function trodden(army, tables, duration) {
  const first = new Float32Array(WIDE * TALL).fill(Infinity), weight = new Float32Array(WIDE * TALL);
  army.forEach((u, i) => {
    const reach = u.kind === 'knight' || u.kind === 'rider' ? 2 : 1;
    for (let t = u.from ?? 0; t <= duration; t += 0.5) {
      const pose = poseAt(u.keys, t);
      if (read(tables[i].speed, t) < 0.15 && !(pose.wild > 0.25 && pose.z > -20 && u.kind !== 'servant')) continue;
      for (const f of u.figures) {
        if (t > f.falls) continue;
        const [x, z] = standing(pose, f, u.kind), cx = Math.round((x + PICTURE.x) * GRAIN), cz = Math.round((z - PICTURE.hinge) * GRAIN);
        for (let a = -reach; a <= reach; a++) for (let b = -reach; b <= reach; b++) {
          const px = cx + a, pz = cz + b, k = pz * WIDE + px;
          if (px < 0 || pz < 0 || px >= WIDE || pz >= TALL) continue;
          if (t < first[k]) first[k] = t;
          weight[k] += reach;
        }
      }
    }
  });
  // Soften both maps: trodden ground has no straight edges, though the men who trod it stood in ranks.
  // For the first moment, only near neighbours in time count, or a later crossing would hold back an early one.
  const soft = (src, early) => {
    const out = new Float32Array(src.length), R = [-3, -1, 0, 1, 3], near = [];
    for (let z = 0; z < TALL; z++) for (let x = 0; x < WIDE; x++) {
      near.length = 0; let least = Infinity, sum = 0, n = 0;
      for (const b of R) for (const a of R) { const px = x + a, pz = z + b; if (px < 0 || pz < 0 || px >= WIDE || pz >= TALL) continue; const v = src[pz * WIDE + px]; near.push(v); if (v < least) least = v; }
      for (const v of near) if (!early || v < least + 6) { sum += v; n++; }
      out[z * WIDE + x] = least === Infinity ? Infinity : sum / n;
    }
    return out;
  };
  const when = soft(first, true), heavy = soft(weight);
  // Ground nobody reached borrows its neighbour's moment, so that the edge of the mud is drawn by its weight alone.
  for (let pass = 0; pass < 5; pass++) { const now = when.slice(); for (let k = WIDE; k < when.length - WIDE; k++) if (now[k] === Infinity) when[k] = Math.min(now[k - 1], now[k + 1], now[k - WIDE], now[k + WIDE]); }
  const edge = (k) => Math.min(1, Math.max(0, (Math.floor(k / WIDE) / GRAIN - 3) / 34)) ** 1.5; // lighter towards the far end of the page, where the French only stood
  const map = new Uint8Array(WIDE * TALL * 2);
  for (let k = 0; k < WIDE * TALL; k++) { map[k * 2] = when[k] === Infinity ? 255 : Math.round((when[k] / duration) * 254); map[k * 2 + 1] = Math.round(255 * (1 - Math.exp(-(heavy[k] / 12) * edge(k)))); }
  return { map, wide: WIDE, tall: TALL };
}

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Standing water: long puddles down the furrows that were always there (white), and small ones that only fill once feet
// have broken the ground (grey).
export function paintWater(scale) {
  const c = canvas(PICTURE.x * 2 * scale, (PICTURE.foot - PICTURE.hinge) * scale), g = c.getContext('2d'), rand = rng(88);
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.setTransform(scale, 0, 0, scale, PICTURE.x * scale, -PICTURE.hinge * scale);
  // Each pool is laid in rings, deeper towards the middle, so its edge is a slope the shader can cut cleanly at any size.
  const pool = (x, z, r, long, tone) => { for (let ring = 0; ring < 6; ring++) { const k = 1.35 - ring * 0.17; g.fillStyle = `rgba(${tone},${tone},${tone},.34)`; g.beginPath(); for (let i = 0; i <= 22; i++) { const a = (i / 22) * Math.PI * 2, q = k * (0.85 + 0.2 * Math.sin(a * 3 + x) * Math.cos(a * 2 + z)); g.lineTo(x + Math.cos(a) * r * q, z + Math.sin(a) * r * long * q); } g.fill(); } };
  for (let i = 0; i < 900; i++) { const z = -32 + rand() * 66, x = (rand() - 0.5) * 84; if (Math.abs(x) < woodEdge(z, x < 0 ? 0 : 1) - 2) pool(x, z, 0.18 + rand() * 0.34, 0.7 + rand() * 0.6, 118); }
  for (let i = 0; i < 170; i++) { const z = -30 + rand() * 62, x = Math.round(((rand() + rand() - 1) * 40) / 1.5) * 1.5 + 0.1; pool(x, z, 0.16 + rand() * 0.34, 3 + rand() * 6, 255); }
  for (let i = 0; i < 26; i++) { const z = 36 + rand() * 24, x = (rand() - 0.5) * 70; pool(x, z, 0.4 + rand() * 0.7, 0.7, 255); }
  return c;
}

// Churned mud, painted once as a tile: dabs, boot and hoof prints, slots of water. It repeats every MUD units.
const MUD = 15;
export function paintMud(size) {
  const c = canvas(size, size), g = c.getContext('2d'), rand = rng(1415), s = size / MUD;
  g.fillStyle = '#77542f'; g.fillRect(0, 0, size, size); g.scale(s, s); g.lineCap = 'round';
  // Each mark is painted again across the edges, so the tile has no seam.
  const mark = (r, draw) => { const x = rand() * MUD, z = rand() * MUD, turn = rand() * 6.28; for (const dx of [0, -MUD, MUD]) for (const dz of [0, -MUD, MUD]) { if (x + dx < -r || x + dx > MUD + r || z + dz < -r || z + dz > MUD + r) continue; g.save(); g.translate(x + dx, z + dz); g.rotate(turn); draw(); g.restore(); } };
  const blob = (rx, rz, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, rx, rz, 0, 0, 6.3); g.fill(); };
  for (let i = 0; i < 260; i++) { const r = 0.3 + rand() * 0.9, col = ['rgba(62,40,24,.34)', 'rgba(140,101,60,.4)', 'rgba(88,60,36,.4)'][i % 3]; mark(1.3, () => blob(r, r * 0.55, col)); }
  for (let i = 0; i < 230; i++) mark(0.6, () => { blob(0.34, 0.16, 'rgba(46,28,18,.72)'); g.strokeStyle = 'rgba(205,165,108,.7)'; g.lineWidth = 0.06; g.beginPath(); g.ellipse(0, 0.03, 0.37, 0.19, 0, 0.2, 2.9); g.stroke(); });
  for (let i = 0; i < 70; i++) mark(0.6, () => { g.strokeStyle = 'rgba(42,26,18,.75)'; g.lineWidth = 0.12; g.beginPath(); g.arc(0, 0, 0.24, 0.5, 5.2); g.stroke(); });
  for (let i = 0; i < 260; i++) { const l = 0.2 + rand() * 0.5; mark(0.7, () => { g.strokeStyle = i % 3 ? 'rgba(48,30,20,.6)' : 'rgba(214,176,118,.55)'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, 0.12, l, 0); g.stroke(); }); }
  return c;
}

const VS = `#version 300 es
uniform mat4 vp; uniform vec4 box; out vec2 q; out vec3 w;
void main(){ q=vec2(gl_VertexID&1,gl_VertexID>>1); w=vec3(mix(box.x,box.z,q.x),0.,mix(box.y,box.w,q.y)); gl_Position=vp*vec4(w,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 q; in vec3 w; uniform sampler2D paint,water,trod,mud; uniform float t,time,duration,dusk; uniform vec3 day; out vec4 c;
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec2 p=w.xz; vec3 col=texture(paint,q).rgb; float n=noise(p*1.3)*.6+noise(p*3.7)*.4, px=max(length(dFdx(p)),length(dFdy(p)));
  float fine=(noise(p*vec2(11.,4.))-.5)*(1.-smoothstep(.02,.06,px))+(noise(p*vec2(34.,12.))-.5)*(1.-smoothstep(.007,.02,px));
  col*=1.+.30*fine; // the grain of the earth, for when the reader is close; from further off it would only flicker
  vec2 tr=texture(trod,q+(vec2(noise(p*.45),noise(p*.45+7.))-.5)*vec2(.03,.045)).rg; float since=t-tr.r*duration, k=smoothstep(-.5,3.5,since+(n-.5)*3.)*smoothstep(.10,.62,tr.g+(n-.5)*.5);
  vec3 churn=mix(texture(mud,p/${MUD}.).rgb,texture(mud,p.yx/${MUD}.*.61+.37).rgb,smoothstep(.35,.65,noise(p*.17)));
  col=mix(col,churn*(1.06-.3*tr.g),k*.93); col=mix(col,vec3(.2,.13,.09),k*(1.-k)*.7);
  float rain=1.-smoothstep(4.,34.,t); col*=mix(vec3(1.),vec3(.70,.74,.84),rain*.62); // wet earth is dark; it pales as the morning goes on
  float pool=texture(water,q+(vec2(noise(p*2.3),noise(p*2.3+9.))-.5)*vec2(.0022,.004)).r; pool+=step(.12,pool)*k*.34-(1.-rain)*.04; float in_=smoothstep(.52,.60,pool), rim=in_*(1.-smoothstep(.60,.72,pool));
  vec3 sky=mix(mix(vec3(.72,.77,.78),vec3(.55,.64,.71),n),vec3(.96,.76,.50),dusk*.8); float shine=smoothstep(.80,.97,sin(p.y*2.6+p.x*.8+sin(time*.6+p.x*.9)*1.1+n*2.));
  sky=mix(sky,vec3(1.,.985,.93),shine*.75); col=mix(col,sky,in_*.82); col=mix(col,vec3(.2,.13,.1),rim*.55);
  c=vec4(col*day,1.); }`;

export function field(gl, program, texture, { army, tables, duration, painted, fine }) {
  const p = program(VS, FS, ['vp', 'box', 'paint', 'water', 'trod', 'mud', 't', 'time', 'duration', 'dusk', 'day']), vao = gl.createVertexArray();
  const paint = texture(painted), water = texture(paintWater(fine ? 12 : 8), 'one'), mud = texture(paintMud(fine ? 1024 : 768), 'tile'), map = trodden(army, tables, duration), trod = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, trod); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, map.wide, map.tall, 0, gl.RG, gl.UNSIGNED_BYTE, map.map);
  for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
  for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
  return { draw(light, t) {
    gl.useProgram(p.p); gl.bindVertexArray(vao); gl.uniformMatrix4fv(p.vp, false, light.viewProj); gl.uniform4f(p.box, -PICTURE.x, PICTURE.hinge, PICTURE.x, PICTURE.foot);
    gl.uniform1f(p.t, t); gl.uniform1f(p.time, light.time); gl.uniform1f(p.duration, duration); gl.uniform1f(p.dusk, light.dusk); gl.uniform3fv(p.day, light.day);
    [['paint', paint], ['water', water], ['trod', trod], ['mud', mud]].forEach(([name, tex], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(p[name], i); });
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.activeTexture(gl.TEXTURE0);
  } };
}
