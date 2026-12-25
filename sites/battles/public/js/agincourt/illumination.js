// Agincourt's art: a page from an illuminated book, in the manner of Paris about 1410. The field, sky and border are
// painted flat (page.js, ground.js); the people stand up from the page as jointed painted puppets that always face the
// reader (figures.js, rig.js) and move as moves.js says. Gold is lit separately, so it glints as the page turns.
import { place, poseAt, rng, smooth } from '../engine/timeline.js';
import { DURATION, ESTIMATES } from './battle.js';
import { LOOKS, ROW } from './figures.js';
import { FLAGS, PAGE, PICTURE, SKY, VILLAGES, paintField, paintPage, paintPiece, paintSky, pieceCell, woodEdge } from './page.js';
import { MAN, STRIDE, figureMove, fresh, posesAt, read, tables } from './moves.js';
import { FIGURE, rig } from './rig.js';
import { quiver } from './shafts.js';
import { field } from './ground.js';
import { company, crows } from './extras.js';

// --- the renderer ------------------------------------------------------------------------------------------------
const SHEET_VS = `#version 300 es
uniform mat4 vp; uniform vec3 o,u,v; out vec2 q; out vec3 w;
void main(){ q=vec2(gl_VertexID&1,gl_VertexID>>1); w=o+u*q.x+v*q.y; gl_Position=vp*vec4(w,1.); }`;
const SHEET_FS = `#version 300 es
precision highp float; in vec2 q; in vec3 w;
uniform sampler2D paint,metal; uniform vec3 eye,n,s; uniform float time; uniform vec3 day; uniform int kind; uniform vec4 page; out vec4 c;
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
void main(){
  if(kind==0){ // the dark table, with the page's shadow
    vec2 a=max(page.xy-w.xz,w.xz-page.zw); float d=length(max(a-vec2(-1.,1.),0.));
    float grain=noise(w.xz*vec2(.25,5.))*.5+noise(w.xz*vec2(.6,17.))*.5;
    vec3 t=mix(vec3(.105,.075,.06),vec3(.17,.12,.09),grain)*exp(-dot(w.xz,w.xz)/70000.);
    c=vec4(t*(1.-.75*exp(-d*.16))*day,1.); return; }
  vec4 p=texture(paint,q);
  float grain=noise(w.xz*9.+w.y*7.)*.6+noise(w.xz*31.+w.y*29.)*.4;
  vec3 col=p.rgb*(.965+.07*grain);
  float g=texture(metal,q).r;
  if(g>.02){
    vec2 e=1.5/vec2(textureSize(metal,0));
    float gx=textureLod(metal,q+vec2(e.x,0),1.5).r-textureLod(metal,q-vec2(e.x,0),1.5).r, gy=textureLod(metal,q+vec2(0,e.y),1.5).r-textureLod(metal,q-vec2(0,e.y),1.5).r;
    vec3 N=normalize(n-(normalize(cross(n,s))*gy*-.7+s*gx*.7)+.16*(vec3(noise(w.xz*1.3+w.y),noise(w.zx*1.7+w.y*1.1),noise(w.xz*2.1+9.))-.5));
    vec3 V=normalize(eye-w), L=normalize(vec3(-.55+.35*sin(time*.23),.8,-.35+.25*cos(time*.17))), H=normalize(L+V);
    float dif=max(dot(N,L),0.), sp=pow(max(dot(N,H),0.),46.), sh=pow(max(dot(N,H),0.),7.);
    vec3 gold=vec3(.50,.31,.09)*(.55+.55*dif)+vec3(.95,.68,.25)*sh*.55+vec3(1.,.93,.66)*sp*1.1;
    col=mix(col,gold*(.35+.65*smoothstep(.0,.45,p.r)),g); }
  if(kind==2) col=mix(col,vec3(1.05,.70,.40),(1.-day.b)*1.55*smoothstep(.30,1.,q.y)*(1.-g)); // the evening comes up from the hills
  c=vec4(col*day,p.a); }`;
// Single painted pieces (trees, houses, banners, crows). Each is a strip of eight slices, so that cloth can wave and trees can lean.
const PIECE_VS = `#version 300 es
layout(location=0) in vec3 at; layout(location=1) in vec4 box; layout(location=2) in vec4 uv; layout(location=3) in vec4 more;
uniform mat4 vp; uniform vec2 lens; uniform float time; out vec2 q; out vec4 k; out float fold;
void main(){ vec2 e=vec2(float(gl_VertexID>>1)/8.,gl_VertexID&1); vec2 p=mix(box.xy,box.zw,e); fold=0.;
  if(more.z>0.){ float a=smoothstep(.07,.55,e.x),w=e.x*7.5-time*2.6+more.z*2.; p.y+=sin(w)*.42*a-a*a*.5; p.x-=a*(.55+.3*sin(w*.5)); fold=a*cos(w); }
  if(more.z<0.){ float up=1.-e.y; p.x+=up*up*(sin(time*.8+more.z*7.)*.16+sin(time*1.9+more.z*3.)*.05); }
  float c=cos(more.x),s=sin(more.x); p=vec2(p.x*c-p.y*s,p.x*s+p.y*c); gl_Position=vp*vec4(at,1.); gl_Position.xy+=p*lens; q=mix(uv.xy,uv.zw,e); k=more; }`;
const PIECE_FS = `#version 300 es
precision highp float; in vec2 q; in vec4 k; in float fold; uniform sampler2D paint; uniform vec3 day; out vec4 c;
void main(){ vec4 p=texture(paint,q); float a=p.a*k.y; if(a<.06) discard; c=vec4(p.rgb/max(p.a,.01)*day*k.w*(1.-.17*fold+.1*max(0.,-fold)),a); }`;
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
  const sheet = program(SHEET_VS, SHEET_FS, ['vp', 'o', 'u', 'v', 'paint', 'metal', 'eye', 'n', 's', 'time', 'kind', 'page', 'day']);
  const piece = program(PIECE_VS, PIECE_FS, ['vp', 'lens', 'paint', 'day', 'time']);
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  // `kind`: a picture with see-through edges, 'one' for a mask, 'tile' for a pattern that repeats.
  const texture = (board, kind) => {
    const one = kind === 'one' || kind === true, wrap = kind === 'tile' ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !one);
    gl.texImage2D(gl.TEXTURE_2D, 0, one ? gl.R8 : gl.RGBA, one ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, board); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, wrap);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    board.width = board.height = 0; // hand the memory back once the picture is on the card
    return t;
  };
  const bare = gl.createVertexArray(), vao = gl.createVertexArray(), buf = gl.createBuffer();
  let room = 0;
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  for (const [i, n, off] of [[0, 3, 0], [1, 4, 3], [2, 4, 7], [3, 4, 11]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, FLOATS * 4, off * 4); gl.vertexAttribDivisor(i, 1); }
  return {
    gl, texture, program,
    // The page, the table and the sky: flat sheets, laid one over the other with no depth.
    sheets(list, { viewProj, eye, time, day }) {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0.06, 0.045, 0.04, 1); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(bare); gl.useProgram(sheet.p);
      gl.uniformMatrix4fv(sheet.vp, false, viewProj); gl.uniform3fv(sheet.eye, eye); gl.uniform1f(sheet.time, time); gl.uniform3fv(sheet.day, day);
      gl.uniform1i(sheet.paint, 0); gl.uniform1i(sheet.metal, 1); gl.uniform4f(sheet.page, -PAGE.x, PAGE.top, PAGE.x, PAGE.bottom); gl.uniform3f(sheet.s, 1, 0, 0);
      for (const { kind, o, u, v, n, paint, metal } of list) {
        gl.uniform1i(sheet.kind, kind); gl.uniform3fv(sheet.o, o); gl.uniform3fv(sheet.u, u); gl.uniform3fv(sheet.v, v); gl.uniform3fv(sheet.n, n);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, metal || null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, paint || null);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    },
    // Everything that stands: a depth buffer sorts it, and soft edges are shared out between the samples of each pixel.
    standing() { gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); },
    pieces(paint, data, count, { viewProj: m, time, day }) {
      gl.useProgram(piece.p); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      if (data.length > room) { room = data.length; gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); } else gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * FLOATS);
      gl.uniformMatrix4fv(piece.vp, false, m); gl.uniform2f(piece.lens, Math.hypot(m[0], m[4], m[8]), Math.hypot(m[1], m[5], m[9]));
      gl.uniform3fv(piece.day, day); gl.uniform1f(piece.time, time); gl.uniform1i(piece.paint, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, paint); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 18, count);
    },
  };
}

// --- one board that holds every painted piece ----------------------------------------------------------------------
function paintAtlas(q, wide) {
  const jobs = [];
  for (const [name, n] of [['tree', 5], ['castle', 1], ['church', 1], ['house', 2], ['cart', 2], ['crow', 5], ['splash', 3]]) for (let v = 0; v < n; v++) jobs.push([`${name}/${v}`, pieceCell(name), (g) => paintPiece(g, name, v)]);
  for (const v of VILLAGES) jobs.push([`scroll/${v}`, pieceCell('scroll'), (g) => paintPiece(g, 'scroll', v)]);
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
  return { board: c, cells };
}

// --- the picture at one moment ---------------------------------------------------------------------------------------
let reading = 1; // which of the three modern estimates is on the field
export const setReading = (i) => { reading = Math.max(0, Math.min(ESTIMATES.length - 1, i)); };

const clamp = (v) => Math.min(1, Math.max(0, v)), rad = Math.PI / 180;

function plantWoods() {
  const rand = rng(77), out = [];
  const clear = [[-56, 2, 10, 16], [56, 9, 10.5, 17], [-27, 58, 8, 9]]; // x, z, half width, half depth
  for (let z = PICTURE.hinge + 1; z < PICTURE.foot - 2; z += 3.3) for (let x = -64; x <= 64; x += 3.7) {
    const px = x + (rand() - 0.5) * 2.6, pz = z + (rand() - 0.5) * 2.4, edge = woodEdge(pz, px < 0 ? 0 : 1);
    if (Math.abs(px) < edge + 1.4 || Math.abs(px) > 64.5 || clear.some(([a, b, r, q]) => Math.hypot((px - a) / r, (pz - b) / q) < 1)) continue;
    out.push(['tree/' + Math.floor(rand() * 5), px, pz, 0.05 + rand() * 0.02, rand() < 0.5, -0.2 - rand()]);
  }
  out.push(['castle/0', -56, -6, 0.056], ['church/0', 57, 1, 0.056], ['house/0', 50.5, 4.5, 0.05], ['house/1', 61, 6, 0.05, true],
    ['house/1', -31, 57, 0.05], ['house/0', -23.5, 58.5, 0.05, true], ['cart/0', -14.5, 59.6, 0.05], ['cart/1', 11.5, 60.6, 0.05], ['cart/0', 19.5, 58.4, 0.05, true],
    ['scroll/Azincourt', -56, -1, 0.085], ['scroll/Tramecourt', 57, 10.6, 0.085], ['scroll/Maisoncelle', -27, 62.8, 0.085]);
  return out;
}

export function create(canvas, army) {
  const paint = renderer(canvas);
  if (!paint) return null;
  const { gl } = paint, small = Math.min(screen.width, screen.height) < 700, most = gl.getParameter(gl.MAX_TEXTURE_SIZE), paced = tables(army, DURATION);
  const atlas = paintAtlas(small ? 1.2 : 1.8, Math.min(most, small ? 2048 : 3072)), pieces = paint.texture(atlas.board);
  const boards = { page: paintPage(small ? 6.5 : 10.6), sky: paintSky(small ? 11 : 16) }, tex = {};
  const earth = field(gl, paint.program, paint.texture, { army, tables: paced, duration: DURATION, painted: paintField(small ? 14 : 22), fine: !small });
  for (const k in boards) tex[k] = { paint: paint.texture(boards[k].colour), metal: paint.texture(boards[k].metal, 'one') };
  const puppets = rig(gl, paint.program), shafts = quiver(gl, paint.program, army), woods = plantWoods();

  // Figures ordered front rank first, so a smaller reading thins a unit from the back. The man nearest a banner carries it.
  const ranks = army.map((u) => { const order = u.figures.map((_, i) => i).sort((a, b) => u.figures[a].v - u.figures[b].v || Math.abs(u.figures[a].u - 0.5) - Math.abs(u.figures[b].u - 0.5)); const r = []; order.forEach((i, k) => { r[i] = k; }); return r; });
  const nearest = (unit, ui, u, v) => unit.figures.reduce((best, f, i) => (ranks[ui][i] < Math.min(...unit.counts) && Math.hypot(f.u - u, (f.v - v) * 0.6) < best[0] ? [Math.hypot(f.u - u, (f.v - v) * 0.6), i] : best), [9, 0])[1];
  const bearers = army.map((u, ui) => (u.flags || []).map(([, a, b]) => nearest(u, ui, a, b)));
  const king = nearest(army.find((u) => u.id === 'king'), army.findIndex((u) => u.id === 'king'), 0.5, 0.9);

  const total = army.reduce((n, u) => n + u.figures.length, 0), room = woods.length + 260, raw = new Float32Array(room * FLOATS);
  const lists = [{ data: new Float32Array((total + 90) * FIGURE), n: 0 }, { data: new Float32Array(90 * FIGURE), n: 0 }], light = { day: [1, 1, 1] }, m = fresh(), thrown = fresh();
  let n = 0;
  const put = (key, x, y, z, size, { flip = false, alpha = 1, turn = 0, wave = 0, light = 1 } = {}) => {
    const c = atlas.cells[key], o = n * FLOATS;
    if (!c || alpha <= 0 || n >= room) return;
    raw[o] = x; raw[o + 1] = y; raw[o + 2] = z;
    raw[o + 3] = c.x0 * size * (flip ? -1 : 1); raw[o + 4] = c.y0 * size; raw[o + 5] = c.x1 * size * (flip ? -1 : 1); raw[o + 6] = c.y1 * size;
    raw[o + 7] = c.u0; raw[o + 8] = c.v0; raw[o + 9] = c.u1; raw[o + 10] = c.v1;
    raw[o + 11] = turn; raw[o + 12] = alpha; raw[o + 13] = wave; raw[o + 14] = light; n++;
  };
  // The woods and houses never change, so they are written once and stay at the front of the list.
  for (const [key, x, z, size, flip, sway] of woods) put(key, x, 0, z, size, { flip, wave: sway || 0 });
  const fixed = n;
  const horsed = (kind) => kind === 'knight' || kind === 'rider' || kind === 'beast';
  // Whoever cannot reach the picture is not sent to the card: at most of our shots that is more than half the field.
  const seen = (x, z) => { const v = light.viewProj, w = v[3] * x + v[11] * z + v[15], room = w + 9; return w > 1 && Math.abs(v[0] * x + v[8] * z + v[12]) < room * 1.04 + 9 && Math.abs(v[1] * x + v[9] * z + v[13]) < room + 16; };
  const add = (kind, look, p, size = 1, seed = 0.5, shown = 1, tone = 1) => {
    const list = lists[horsed(kind) ? 1 : 0], d = list.data, o = list.n * FIGURE, horse = horsed(kind);
    if (o + FIGURE > d.length || shown * p.shown <= 0.02 || !seen(p.x, p.z)) return;
    d[o] = p.x; d[o + 1] = 0; d[o + 2] = p.z; d[o + 3] = MAN * size * (p.small || 1);
    d[o + 4] = p.yaw * rad; d[o + 5] = horse ? p.roll : p.tilt; d[o + 6] = horse ? p.rear : 0; d[o + 7] = p.sunk;
    d[o + 8] = p.a; d[o + 9] = p.b; d[o + 10] = p.k; d[o + 11] = p.c; d[o + 12] = p.w; d[o + 13] = p.phase; d[o + 14] = p.stride; d[o + 15] = seed;
    d[o + 16] = ROW[kind] + (look % LOOKS[kind].length); d[o + 17] = p.tool; d[o + 18] = p.mud; d[o + 19] = p.faded; d[o + 20] = tone; d[o + 21] = shown * p.shown; d[o + 22] = p.turn; d[o + 23] = p.gallop;
    d[o + 24] = p.neck; d[o + 25] = p.rider; d[o + 26] = p.drop; d[o + 27] = p.stuck; list.n++;
  };

  const at = [0, 0], held = [];
  function people(t, clock) {
    army.forEach((unit, ui) => {
      if (unit.from && t < unit.from) return;
      const poses = posesAt(unit, t), pose = poses[0], show = clamp((t - (unit.from || -9)) / 2.5) * clamp((pose.z + 60) / 5), tb = paced[ui];
      held.length = 0;
      unit.figures.forEach((f, i) => {
        if (ranks[ui][i] >= unit.counts[reading]) return;
        const dead = t >= f.falls, pick = Math.floor(f.luck * 997);
        if (!dead && show <= 0) return;
        figureMove(unit, f, tb, poses, t, clock, m);
        const flag = unit.flags ? bearers[ui].indexOf(i) : -1, kind = unit.id === 'king' && i === king ? 'king' : unit.kind;
        if (flag >= 0) { held[flag] = [m.x, m.z, m.stride, m.phase]; if (!dead) { m.tool = 0; m.stuck = 0; } }
        if (kind === 'king') m.tool = 15;
        add(kind, pick, m, 0.95 + f.jz * 0.13, f.luck, dead ? 1 : show, 0.95 + f.jx * 0.14);
        // A rider whose horse goes down, or who is thrown at the stakes, lies beside it.
        if (dead && horsed(kind)) { Object.assign(thrown, m, { x: m.x + (f.jx > 0 ? 2.4 : -2.4), z: m.z + 1.2 + f.jz, a: 21 + (pick % 3), b: 21 + (pick % 3), c: 0, w: 1, tilt: (m.roll > 0 ? 1 : -1) * Math.abs(m.roll), roll: 0, yaw: m.yaw + 70, rider: 1, sunk: 0.2 }); add('frenchArms', pick, thrown, 1, f.luck); }
        if (kind === 'knight' && !dead && m.gallop > 0.25) { const c = (m.phase * 2 + f.luck) % 1; put(`splash/${Math.min(2, Math.floor(c * 3))}`, m.x + f.jx, 0, m.z + 0.4 - c * 1.5, 0.07, { flip: pick % 2 > 0, alpha: 1 - c * 0.3 }); }
      });
      (unit.flags || []).forEach(([name, u, v], k) => {
        const fall = unit.side === 'france' ? smooth(clamp((0.62 - pose.alive) / 0.2)) : 0, by = held[k];
        if (by) { at[0] = by[0] + 0.75; at[1] = by[1] + 0.05; } else place(pose, u, v, at);
        // Carried on the march a banner swings with the step; standing, it stirs; at the end of the day the English ones dip.
        const step = by ? by[2] * Math.sin(by[3] * Math.PI * 2) * 0.07 : 0, dip = unit.side === 'england' ? smooth(clamp((t - 106) / 6)) * 0.16 * (name === 'england' ? 0.3 : 1) : 0;
        put(`flag/${name}`, at[0], 0, at[1], 0.05, { turn: step + 0.025 * Math.sin(clock * 0.7 + ui + k) - fall * 1.35 - dip, alpha: show * (1 - clamp((fall - 0.8) * 5)), wave: 1 + ui + k });
      });
    });
  }

  return {
    draw({ t, clock, viewProj, eye, cam }) {
      n = fixed; lists[0].n = lists[1].n = 0;
      const dusk = smooth(clamp((t - 84) / 36)), dawn = 1 - smooth(clamp(t / 26));
      // The sky stands up behind the field while the reader is in front of it, and lies back into the page from elsewhere.
      const up = smooth(clamp((Math.cos(cam.yaw) - 0.15) / 0.5)) * (1 - smooth(clamp((cam.pitch - 1.12) / 0.36))) * 1.42;
      const rise = [0, Math.sin(up) * SKY, -Math.cos(up) * SKY], H = PICTURE.hinge;
      Object.assign(light, { viewProj, eye, time: clock, dusk, yaw: Math.atan2(-viewProj[8], viewProj[0]), tall: canvas.height });
      light.day[0] = 1 - dusk * 0.07 - dawn * 0.09; light.day[1] = 1 - dusk * 0.2 - dawn * 0.05; light.day[2] = 1 - dusk * 0.33 + dawn * 0.02;
      paint.sheets([
        { kind: 0, o: [-500, -1.5, -500], u: [1000, 0, 0], v: [0, 0, 1000], n: [0, 1, 0] },
        { kind: 1, o: [-PAGE.x, 0, PAGE.top], u: [PAGE.x * 2, 0, 0], v: [0, 0, PAGE.bottom - PAGE.top], n: [0, 1, 0], ...tex.page },
        { kind: 2, o: [-70, rise[1], H + rise[2]], u: [140, 0, 0], v: [-rise[0], -rise[1], -rise[2]], n: [0, Math.cos(up), Math.sin(up)], ...tex.sky },
      ], light);
      earth.draw(light, t);
      people(t, clock);
      company((kind, look, p) => add(kind, look, p), t, clock);
      crows(put, t, clock);
      puppets.load(lists);
      puppets.shadows(light);
      paint.standing();
      paint.pieces(pieces, raw, n, light);
      shafts.draw(light, t);
      puppets.figures(light);
      gl.bindVertexArray(null);
    },
  };
}
