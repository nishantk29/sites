// Agincourt's art: a page from an illuminated book, in the manner of Paris about 1410. The field, sky and border are
// painted flat; the people stand up from the page as painted figures that always face the reader. No depth buffer:
// like a painter, it lays the far things first. Gold is lit separately, so it glints as the page turns.
import { place, poseAt, rng, smooth } from '../engine/timeline.js';
import { ESTIMATES } from './battle.js';
import { LOOKS, cellFor, paintFigure } from './figures.js';
import { FLAGS, PAGE, PICTURE, SKY, paintField, paintPage, paintPiece, paintSky, pieceCell, woodEdge } from './page.js';

// --- the renderer ------------------------------------------------------------------------------------------------
const SHEET_VS = `#version 300 es
uniform mat4 vp; uniform vec3 o,u,v; out vec2 q; out vec3 w;
void main(){ q=vec2(gl_VertexID&1,gl_VertexID>>1); w=o+u*q.x+v*q.y; gl_Position=vp*vec4(w,1.); }`;
const SHEET_FS = `#version 300 es
precision highp float; in vec2 q; in vec3 w;
uniform sampler2D paint,metal; uniform vec3 eye,n,s; uniform float time,dusk; uniform int kind; uniform vec4 page; out vec4 c;
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 day=mix(vec3(1.),vec3(.92,.78,.64),dusk);
  if(kind==0){ // the dark table, with the page's shadow
    vec2 a=max(page.xy-w.xz,w.xz-page.zw); float d=length(max(a-vec2(-1.,1.),0.));
    float grain=noise(w.xz*vec2(.25,5.))*.5+noise(w.xz*vec2(.6,17.))*.5;
    vec3 t=mix(vec3(.105,.075,.06),vec3(.17,.12,.09),grain)*exp(-dot(w.xz,w.xz)/70000.);
    c=vec4(t*(1.-.75*exp(-d*.16))*day,1.); return; }
  vec4 p=texture(paint,q);
  float grain=noise(w.xz*9.+w.y*7.)*.6+noise(w.xz*31.+w.y*29.)*.4;
  vec3 col=p.rgb*(kind==2?.90+.2*grain:.965+.07*grain);
  float g=texture(metal,q).r;
  if(g>.02){
    vec2 e=1.5/vec2(textureSize(metal,0));
    float gx=textureLod(metal,q+vec2(e.x,0),1.5).r-textureLod(metal,q-vec2(e.x,0),1.5).r, gy=textureLod(metal,q+vec2(0,e.y),1.5).r-textureLod(metal,q-vec2(0,e.y),1.5).r;
    vec3 N=normalize(n-(normalize(cross(n,s))*gy*-.7+s*gx*.7)+.16*(vec3(noise(w.xz*1.3+w.y),noise(w.zx*1.7+w.y*1.1),noise(w.xz*2.1+9.))-.5));
    vec3 V=normalize(eye-w), L=normalize(vec3(-.55+.35*sin(time*.23),.8,-.35+.25*cos(time*.17))), H=normalize(L+V);
    float dif=max(dot(N,L),0.), sp=pow(max(dot(N,H),0.),46.), sh=pow(max(dot(N,H),0.),7.);
    vec3 gold=vec3(.50,.31,.09)*(.55+.55*dif)+vec3(.95,.68,.25)*sh*.55+vec3(1.,.93,.66)*sp*1.1;
    col=mix(col,gold*(.35+.65*smoothstep(.0,.45,p.r)),g); }
  c=vec4(col*day,p.a); }`;
const PIECE_VS = `#version 300 es
layout(location=0) in vec3 at; layout(location=1) in vec4 box; layout(location=2) in vec4 uv; layout(location=3) in vec4 more;
uniform mat4 vp; uniform vec2 lens; out vec2 q; out vec4 k; out vec2 f;
void main(){ vec2 e=vec2(gl_VertexID&1,gl_VertexID>>1); vec2 p=mix(box.xy,box.zw,e); float c=cos(more.x),s=sin(more.x);
  p=vec2(p.x*c-p.y*s,p.x*s+p.y*c); gl_Position=vp*vec4(at,1.); gl_Position.xy+=p*lens; q=mix(uv.xy,uv.zw,e); k=more; f=e; }`;
const PIECE_FS = `#version 300 es
precision highp float; in vec2 q; in vec4 k; in vec2 f; uniform sampler2D paint; uniform float dusk,time; uniform vec2 px; out vec4 c;
void main(){ vec2 t=q; float shade=1.;
  if(k.z>0.){ float a=smoothstep(.08,.5,f.x); t.y+=sin(f.x*8.-time*3.2+k.z)*.016*a*px.y; shade=1.-.13*a*cos(f.x*8.-time*3.2+k.z); }
  vec4 p=texture(paint,t); c=vec4(p.rgb*mix(vec3(1.),vec3(.93,.79,.66),dusk)*shade*k.w,p.a)*k.y; }`;
const FLOATS = 15;

function renderer(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;
  const program = (vs, fs, names) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    return { p, ...Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)])) };
  };
  const sheet = program(SHEET_VS, SHEET_FS, ['vp', 'o', 'u', 'v', 'paint', 'metal', 'eye', 'n', 's', 'time', 'dusk', 'kind', 'page']);
  const piece = program(PIECE_VS, PIECE_FS, ['vp', 'lens', 'paint', 'dusk', 'time', 'px']);
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  const texture = (board, one) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !one);
    gl.texImage2D(gl.TEXTURE_2D, 0, one ? gl.R8 : gl.RGBA, one ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, board); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    board.width = board.height = 0; // hand the memory back once the picture is on the card
    return t;
  };
  const bare = gl.createVertexArray(), vao = gl.createVertexArray(), buf = gl.createBuffer();
  let room = 0;
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  for (const [i, n, off] of [[0, 3, 0], [1, 4, 3], [2, 4, 7], [3, 4, 11]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, FLOATS * 4, off * 4); gl.vertexAttribDivisor(i, 1); }
  return {
    gl, texture,
    sheets(list, { viewProj, eye, time, dusk }) {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0.06, 0.045, 0.04, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(bare); gl.useProgram(sheet.p);
      gl.uniformMatrix4fv(sheet.vp, false, viewProj); gl.uniform3fv(sheet.eye, eye); gl.uniform1f(sheet.time, time); gl.uniform1f(sheet.dusk, dusk);
      gl.uniform1i(sheet.paint, 0); gl.uniform1i(sheet.metal, 1); gl.uniform4f(sheet.page, -PAGE.x, PAGE.top, PAGE.x, PAGE.bottom); gl.uniform3f(sheet.s, 1, 0, 0);
      for (const { kind, o, u, v, n, paint, metal } of list) {
        gl.uniform1i(sheet.kind, kind); gl.uniform3fv(sheet.o, o); gl.uniform3fv(sheet.u, u); gl.uniform3fv(sheet.v, v); gl.uniform3fv(sheet.n, n);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, metal || null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, paint || null);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    },
    pieces(paint, data, count, { viewProj: m, time, dusk, size }) {
      gl.useProgram(piece.p); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      if (data.length > room) { room = data.length; gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); } else gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * FLOATS);
      gl.uniformMatrix4fv(piece.vp, false, m); gl.uniform2f(piece.lens, Math.hypot(m[0], m[4], m[8]), Math.hypot(m[1], m[5], m[9]));
      gl.uniform1f(piece.dusk, dusk); gl.uniform1f(piece.time, time); gl.uniform1i(piece.paint, 0); gl.uniform2f(piece.px, 210 / size[1], 210 / size[1]);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, paint); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    },
  };
}

// --- one board that holds every painted piece ----------------------------------------------------------------------
const POSES = { englishArms: 4, archer: 4, frenchArms: 4, crossbow: 3, knight: 2, rider: 2, loose: 1, servant: 2, prisoner: 1 };
const FALLEN = ['frenchArms', 'archer'];

function paintAtlas(q, wide) {
  const jobs = [];
  for (const kind in LOOKS) LOOKS[kind].forEach((_, look) => { for (let dir = 0; dir < 5; dir++) for (let p = 0; p < POSES[kind]; p++) { const pose = kind === 'loose' ? 1 : p; jobs.push([`${kind}/${look}/${dir}/${p}`, cellFor(kind, pose), (g) => paintFigure(g, kind, look, dir, pose)]); } });
  for (const kind of FALLEN) for (let look = 0; look < 3; look++) for (let dir = 0; dir < 5; dir++) jobs.push([`fallen/${kind}/${look}/${dir}`, cellFor(kind, 'fallen'), (g) => paintFigure(g, kind, look, dir, 'fallen')]);
  for (const [name, n] of [['tree', 5], ['castle', 1], ['church', 1], ['house', 2], ['cart', 2], ['stake', 3], ['arrow', 1]]) for (let v = 0; v < n; v++) jobs.push([`${name}/${v}`, pieceCell(name), (g) => paintPiece(g, name, v)]);
  for (const f of FLAGS) jobs.push([`flag/${f}`, pieceCell('flag'), (g) => paintPiece(g, 'flag', f)]);
  jobs.sort((a, b) => b[1].h - a[1].h);
  const pad = 4; let x = pad, y = pad, row = 0;
  const spots = jobs.map(([, { w, h }]) => {
    const W = Math.ceil(w * q), H = Math.ceil(h * q);
    if (x + W + pad > wide) { x = pad; y += row + pad; row = 0; }
    const spot = [x, y, W, H]; x += W + pad; row = Math.max(row, H); return spot;
  });
  const c = document.createElement('canvas'); c.width = wide; c.height = y + row + pad;
  const g = c.getContext('2d'), cells = {}, tall = c.height;
  jobs.forEach(([key, cell, paint], i) => {
    const [cx, cy, W, H] = spots[i];
    g.save(); g.beginPath(); g.rect(cx, cy, W, H); g.clip(); g.translate(cx + cell.ox * q, cy + cell.oy * q); g.scale(q, q); paint(g); g.restore();
    cells[key] = { x0: -cell.ox, x1: cell.w - cell.ox, y0: cell.oy, y1: cell.oy - cell.h, u0: cx / wide, u1: (cx + W) / wide, v0: cy / tall, v1: (cy + H) / tall };
  });
  return { board: c, cells, size: [wide, tall] };
}

// --- the picture at one moment ---------------------------------------------------------------------------------------
let reading = 1; // which of the three modern estimates is on the field
export const setReading = (i) => { reading = Math.max(0, Math.min(ESTIMATES.length - 1, i)); };

const MAN = 0.06, clamp = (v) => Math.min(1, Math.max(0, v));

function plantWoods() {
  const rand = rng(77), out = [];
  const clear = [[-56, 2, 10, 16], [56, 9, 10.5, 17], [-27, 58, 8, 9]]; // x, z, half width, half depth
  for (let z = PICTURE.hinge + 1; z < PICTURE.foot - 2; z += 3.3) for (let x = -64; x <= 64; x += 3.7) {
    const px = x + (rand() - 0.5) * 2.6, pz = z + (rand() - 0.5) * 2.4, edge = woodEdge(pz, px < 0 ? 0 : 1);
    if (Math.abs(px) < edge + 1.4 || Math.abs(px) > 64.5 || clear.some(([a, b, r, q]) => Math.hypot((px - a) / r, (pz - b) / q) < 1)) continue;
    out.push(['tree/' + Math.floor(rand() * 5), px, pz, 0.042 + rand() * 0.016, rand() < 0.5]);
  }
  out.push(['castle/0', -56, -6, 0.056], ['church/0', 57, 1, 0.056], ['house/0', 50.5, 4.5, 0.05], ['house/1', 61, 6, 0.05, true],
    ['house/1', -31, 57, 0.05], ['house/0', -23.5, 58.5, 0.05, true], ['cart/0', -7, 58, 0.045], ['cart/1', 0, 59.5, 0.045], ['cart/0', 7, 57.6, 0.045, true]);
  return out;
}

export function create(canvas, army) {
  const paint = renderer(canvas);
  if (!paint) return null;
  const small = Math.min(screen.width, screen.height) < 700, most = paint.gl.getParameter(paint.gl.MAX_TEXTURE_SIZE);
  const atlas = paintAtlas(small ? 0.55 : 0.8, Math.min(most, small ? 2560 : 4096)), figures = paint.texture(atlas.board);
  const boards = { page: paintPage(small ? 6.5 : 10.6), sky: paintSky(small ? 9 : 14) };
  const tex = { field: paint.texture(paintField(small ? 11 : 20)) };
  for (const k in boards) tex[k] = { paint: paint.texture(boards[k].colour), metal: paint.texture(boards[k].metal, true) };

  const woods = plantWoods(), rand = rng(9);
  const stakes = Array.from({ length: 76 }, (_, i) => {
    const wing = i < 58, s = i % 2 ? 1 : -1, k = Math.floor(i / 2);
    return wing ? [s * (24.5 + (k / 28) * 16), 11.8 + (k % 2) * 1.3 + rand() * 0.6, i % 3] : [s * (6 + (k - 29) * 0.8), 15 + (k % 2) + rand() * 0.4, i % 3];
  });
  // Figures ordered front rank first, so a smaller reading thins a unit from the back.
  const ranks = army.map((u) => { const order = u.figures.map((_, i) => i).sort((a, b) => u.figures[a].v - u.figures[b].v || Math.abs(u.figures[a].u - 0.5) - Math.abs(u.figures[b].u - 0.5)); const r = []; order.forEach((i, k) => { r[i] = k; }); return r; });

  const max = woods.length + stakes.length + army.reduce((n, u) => n + u.figures.length * 2 + 2, 0) + 260;
  const raw = new Float32Array(max * FLOATS), sorted = new Float32Array(max * FLOATS), far = new Float32Array(max), order = [];
  let n = 0, m;
  const put = (key, x, y, z, size, { flip = false, alpha = 1, turn = 0, wave = 0, light = 1, back = 0 } = {}) => {
    const c = atlas.cells[key], o = n * FLOATS;
    if (!c || alpha <= 0 || n >= max) return;
    raw[o] = x; raw[o + 1] = y; raw[o + 2] = z;
    raw[o + 3] = c.x0 * size * (flip ? -1 : 1); raw[o + 4] = c.y0 * size; raw[o + 5] = c.x1 * size * (flip ? -1 : 1); raw[o + 6] = c.y1 * size;
    raw[o + 7] = c.u0; raw[o + 8] = c.v0; raw[o + 9] = c.u1; raw[o + 10] = c.v1;
    raw[o + 11] = turn; raw[o + 12] = alpha; raw[o + 13] = wave; raw[o + 14] = light;
    far[n] = m[3] * x + m[11] * z + m[15] + back; n++;
  };

  const at = [0, 0];
  function people(t, clock, yaw) {
    const rx = Math.cos(yaw), rz = -Math.sin(yaw), ex = Math.sin(yaw), ez = Math.cos(yaw);
    const facing = (a) => { const r = (a * Math.PI) / 180, fx = Math.sin(r), fz = -Math.cos(r), th = Math.atan2(fx * rx + fz * rz, fx * ex + fz * ez); return [Math.min(4, Math.round(Math.abs(th) / (Math.PI / 4))), th < 0]; };
    army.forEach((unit, ui) => {
      const pose = poseAt(unit.keys, t), before = poseAt(unit.keys, Math.max(0, t - 0.4));
      const pace = Math.hypot(pose.x - before.x, pose.z - before.z), show = clamp((t - (unit.from || -9)) / 2.5) * clamp((pose.z + 60) / 5);
      if (unit.from && t < unit.from) return;
      // Men who retreat turn round where they stand; the block itself does not wheel.
      const vx = pose.x - before.x, vz = pose.z - before.z, r = (pose.a * Math.PI) / 180;
      const about = unit.side === 'france' && pace > 0.05 && vx * Math.sin(r) - vz * Math.cos(r) < 0 ? 180 : 0;
      const fight = t > 57 && t < 90 && pose.wild > 0.05, shoot = unit.kind === 'archer' && unit.side === 'england' && t > 27 && t < 62;
      unit.figures.forEach((f, i) => {
        if (ranks[ui][i] >= unit.counts[reading]) return;
        const down = t >= f.falls, p = down ? poseAt(unit.keys, f.falls) : pose, w = p.wild;
        place(p, f.u, f.v, at);
        const x = at[0] + f.jx * (0.8 + w * 3.4), z = at[1] + f.jz * (0.8 + w * 3.4), pick = Math.floor(f.luck * 997);
        const gone = down ? clamp((t - f.falls) / 1.6) : 0;
        if (gone > 0) {
          const kind = unit.side === 'england' && unit.kind === 'archer' ? 'archer' : 'frenchArms';
          put(`fallen/${kind}/${pick % 3}/${pick % 5}`, x, 0, z, MAN, { flip: pick % 2 === 1, alpha: smooth(gone), back: 1.5 });
        }
        if (gone >= 1 || show <= 0) return;
        const [dir, flip] = facing(p.a + about + f.jx * (14 + w * 90));
        const beat = Math.sin(clock * 5.2 + f.phase) > 0, slow = Math.sin(clock * 1.7 + f.phase * 3) > 0;
        let kind = unit.kind, act = 0;
        if (kind === 'knight' && t > 39 && f.luck < 0.5) kind = 'loose';
        if (pace > 0.05) act = beat ? 1 : 0;
        if (shoot && pace < 0.05) act = slow ? 2 : 0;
        if (fight) act = kind.endsWith('Arms') || (kind === 'archer' && t > 64) ? (slow && f.luck < 0.55 ? 3 : 2) : act;
        else if (kind === 'frenchArms' && t > 50 && t < 60 && unit.id !== 'main') act = 2;
        if (kind === 'archer' && act === 2 && t > 64) act = beat ? 1 : 0;
        if (kind === 'knight') act = pace > 0.05 ? 1 : 0;
        act = Math.min(act, POSES[kind] - 1);
        const hop = pace > 0.05 ? Math.abs(Math.sin(clock * 5.2 + f.phase)) * 0.16 : 0;
        put(`${kind}/${pick % LOOKS[kind].length}/${dir}/${act}`, x, hop, z, MAN * (0.96 + f.jz * 0.1), { flip, alpha: show * (1 - gone), light: 0.95 + f.jx * 0.1 });
      });
      (unit.flags || []).forEach(([name, u, v], k) => {
        const fall = unit.side === 'france' ? smooth(clamp((0.62 - pose.alive) / 0.2)) : 0;
        place(pose, u, v, at);
        put(`flag/${name}`, at[0], 0, at[1], 0.066, { turn: -fall * 1.35, alpha: show * (1 - clamp((fall - 0.8) * 5)), wave: 1 + ui + k });
      });
    });
  }

  // Volleys: every arrow's place depends only on the moment, so the slider can run them backwards.
  function arrows(t) {
    if (t < 27 || t > 63) return;
    const many = t < 48 ? 130 : 44, van = poseAt(army.find((u) => u.id === 'vanCentre').keys, t).z, R = [m[0], m[4], m[8]], U = [m[1], m[5], m[9]];
    const lr = Math.hypot(...R), lu = Math.hypot(...U);
    for (let i = 0; i < many; i++) {
      const turn = t * 0.62 + ((i * 0.6180339) % 1), u = turn % 1, shot = Math.floor(turn), born = t - u / 0.62;
      if (born < 27 || born > 61) continue;
      const h = (k) => ((Math.sin((i + 1) * 12.99 + shot * 7.13 + k * 41.3) * 43758.5) % 1 + 1) % 1, s = i % 2 ? 1 : -1;
      const ax = s * (24 + h(1) * 16), az = 14 + h(2) * 8, cav = t > 29 && t < 40 && h(5) < 0.6;
      const bx = cav ? s * (34 + h(3) * 8) : s * h(3) * 27, bz = cav ? -14 + h(4) * 18 : van - 4 + h(4) * 9, top = 9 + Math.abs(bz - az) * 0.16;
      const P = (q) => [ax + (bx - ax) * q, 3 + 4 * top * q * (1 - q) - 2.6 * q, az + (bz - az) * q], a = P(u), b = P(u + 0.02);
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const sx = (d[0] * R[0] + d[1] * R[1] + d[2] * R[2]) / lr, sy = (d[0] * U[0] + d[1] * U[1] + d[2] * U[2]) / lu;
      put('arrow/0', a[0], a[1], a[2], 0.042, { turn: Math.atan2(sy, sx), alpha: clamp(u * 12) * clamp((1 - u) * 14), back: -3 });
    }
  }

  return {
    draw({ t, clock, viewProj, eye, cam }) {
      m = viewProj; n = 0;
      const dusk = smooth(clamp((t - 84) / 36));
      // The sky stands up behind the field while the reader is in front of it, and lies back into the page from elsewhere.
      const up = smooth(clamp((Math.cos(cam.yaw) - 0.15) / 0.5)) * (1 - smooth(clamp((cam.pitch - 1.12) / 0.36))) * 1.42;
      const rise = [0, Math.sin(up) * SKY, -Math.cos(up) * SKY], H = PICTURE.hinge;
      const light = { viewProj, eye, time: clock, dusk };
      paint.sheets([
        { kind: 0, o: [-500, -1.5, -500], u: [1000, 0, 0], v: [0, 0, 1000], n: [0, 1, 0] },
        { kind: 1, o: [-PAGE.x, 0, PAGE.top], u: [PAGE.x * 2, 0, 0], v: [0, 0, PAGE.bottom - PAGE.top], n: [0, 1, 0], ...tex.page },
        { kind: 2, o: [-PICTURE.x - 1.2, 0, H], u: [PICTURE.x * 2 + 2.4, 0, 0], v: [0, 0, PICTURE.foot - H + 0.4], n: [0, 1, 0], paint: tex.field },
        { kind: 1, o: [-70, rise[1], H + rise[2]], u: [140, 0, 0], v: [-rise[0], -rise[1], -rise[2]], n: [0, Math.cos(up), Math.sin(up)], ...tex.sky },
      ], light);
      for (const [key, x, z, size, flip] of woods) put(key, x, 0, z, size, { flip });
      const planted = smooth(clamp((t - 24.5) / 2.5));
      if (planted) for (const [x, z, v] of stakes) put(`stake/${v}`, x, 0, z, 0.046 * planted, {});
      people(t, clock, cam.yaw);
      arrows(t);
      order.length = n; for (let i = 0; i < n; i++) order[i] = i;
      order.sort((a, b) => far[b] - far[a]);
      for (let i = 0; i < n; i++) { const o = order[i] * FLOATS, d = i * FLOATS; for (let k = 0; k < FLOATS; k++) sorted[d + k] = raw[o + k]; }
      paint.pieces(figures, sorted, n, { ...light, size: atlas.size });
    },
  };
}
