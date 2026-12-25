// Agincourt's art: a painting in the manner of the illuminated books of Paris about 1410, with the reader standing inside it.
// The people are carved in parts (near.js), bent by the card (bones.js) and moved as moves.js says; country.js holds everything
// that does not breathe; tempera.js paints it all. create() returns a scene that depends only on the moment (t) and the idle
// clock, so the slider can jump anywhere.
import { place, rng, smooth } from '../engine/timeline.js';
import { DURATION, ESTIMATES } from './battle.js';
import { HELM, LOOKS, ROW, TOOL, dyeTable } from './figures.js';
import { MAN, figureMove, fresh, posesAt, tables, POSES } from './moves.js';
import { FIGURE } from './bones.js';
import { CARVED, PIN, carve } from './near.js';
import { PICTURE, plant, shape } from './country.js';
import { FLAGS, paintBanners } from './arms.js';
import { NAMED, paintMud, paintNames, paintWater, trodden } from './ground.js';
import { SHAFT, flights, stakes } from './shafts.js';
import { company, crows } from './extras.js';
import * as T from './tempera.js';

let reading = 1; // which of the three modern estimates is on the field
export const setReading = (i) => { reading = Math.max(0, Math.min(ESTIMATES.length - 1, i)); };

const clamp = (v) => Math.min(1, Math.max(0, v)), rad = Math.PI / 180, ramp = (t, a, b) => smooth(clamp((t - a) / (b - a)));
// Four carvings of everything: for the few beside the reader, for those behind them, for a crowd, for a crowd far off.
const GRAINS = [1, 0.6, 0.36, 0.2], TALL = [250, 120, 42]; // how tall a man must be on the screen, in points, for each of the first three
const PROP = 12, TOO_NEAR = 4.4;
const HEAD = { [HELM.bascinet]: 'bascinetHead', [HELM.kettle]: 'kettleHead', [HELM.hood]: 'hoodHead', [HELM.bare]: 'bareHead', [HELM.crown]: 'crownHead', [HELM.open]: 'openHead', [HELM.coif]: 'coifHead' };
const GEAR = { [TOOL.spear]: ['spear'], [TOOL.bow]: ['bow'], [TOOL.drawn]: ['bow', 'arrow'], [TOOL.mallet]: ['mallet'], [TOOL.stake]: ['stake', 'bow'], [TOOL.sword]: ['sword'], [TOOL.crossbow]: ['crossbow'], [TOOL.axe]: ['axe'], [TOOL.cross]: ['cross'], [TOOL.staff]: ['staff'], [TOOL.sack]: ['sack'] };
const horsed = (kind) => kind === 'knight' || kind === 'rider' || kind === 'beast';
const bodyOf = (kind, look) => (kind === 'priest' ? 'robe' : kind === 'herald' ? 'tabard' : look.long ? 'plateLong' : look.sleeve === look.legs && look.belt ? 'plate' : 'jack');

/** The same corners, each kept once, with a list of which three make each side: the card then bends every corner only once. */
function woven(mesh, per) {
  const { v, count } = mesh, bits = new Uint32Array(v.buffer, v.byteOffset, count * per), size = 1 << Math.ceil(Math.log2(count * 2 + 2)), slots = new Int32Array(size).fill(-1), index = new Uint16Array(count), out = new Float32Array(count * per); let n = 0;
  const kept = new Uint32Array(out.buffer);
  for (let i = 0; i < count; i++) {
    let h = 2166136261; for (let k = 0; k < per; k++) h = Math.imul(h ^ bits[i * per + k], 16777619) ^ (h >>> 13);
    let s = (h >>> 0) & (size - 1);
    for (;; s = (s + 1) & (size - 1)) {
      const at = slots[s]; if (at < 0) { slots[s] = n; kept.set(bits.subarray(i * per, i * per + per), n * per); index[i] = n++; break; }
      let same = true; for (let k = 0; k < per && same; k++) same = kept[at * per + k] === bits[i * per + k];
      if (same) { index[i] = at; break; }
    }
  }
  return { v: out.subarray(0, n * per), index, count };
}

export function create(canvas, army) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const at = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); at[n] = gl.getUniformLocation(p, n); }
    return { p, at };
  };
  const sky = program(T.SKY_V, T.SKY_F), land = program(T.LAND_V, T.LAND_F), tuft = program(T.TUFT_V, T.TUFT_F), prop = program(T.PROP_V, T.PROP_F), foot = program(T.manV(false), T.MAN_F), horse = program(T.manV(true), T.MAN_F), arrow = program(T.ARROW_V, T.ARROW_F), ink = program(T.INK_V, T.INK_F);
  if (!sky || !land || !tuft || !prop || !foot || !horse || !arrow || !ink) return null;

  // ---- Surfaces ----
  const small = Math.min(screen.width, screen.height) < 700, sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  const texture = (filter, wrap = gl.CLAMP_TO_EDGE) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? filter : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return t;
  };
  const painted = (board, one, wrap) => {
    const t = texture(gl.LINEAR_MIPMAP_LINEAR, wrap); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, one ? gl.R8 : gl.RGBA, one ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, board); gl.generateMipmap(gl.TEXTURE_2D); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    board.width = board.height = 0; return t; // hand the memory back once the picture is on the card
  };
  const paced = tables(army, DURATION), map = trodden(army, paced, DURATION), trod = texture(gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, map.wide, map.tall, 0, gl.RG, gl.UNSIGNED_BYTE, map.map);
  const water = painted(paintWater(small ? 8 : 12), true), mud = painted(paintMud(small ? 768 : 1024), false, gl.REPEAT), names = painted(paintNames(small ? 8 : 12, '"Grenze Gotisch", serif'), true), arms = painted(paintBanners(small ? 192 : 256), false);
  const dyes = dyeTable(), dye = texture(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, dyes.wide, dyes.tall, 0, gl.RGBA, gl.UNSIGNED_BYTE, dyes.data);
  const poses = new Float32Array(POSES.length * 20); POSES.forEach((q, i) => poses.set([...q.fL, q.lean, ...q.fR, q.drop, ...q.hL, q.nod, ...q.hR, q.twist, ...q.w, 0], i * 20));

  // ---- Shapes ----
  const buffer = (kind, data) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); return b; };
  const load = (mesh, per) => { const w = woven(mesh, per); gl.bindVertexArray(null); return { corners: buffer(gl.ARRAY_BUFFER, w.v), index: buffer(gl.ELEMENT_ARRAY_BUFFER, w.index), count: w.count }; };
  // One shape and one list of where to draw it. `layout` gives the numbers of each corner, then of each copy.
  const dress = (mesh, layout, list, each) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, mesh.corners);
    let at = 0, o = 0; for (const n of layout) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at++, n, gl.FLOAT, false, PIN * 4, o * 4); o += n; }
    gl.bindBuffer(gl.ARRAY_BUFFER, list); for (let i = 0; i < each / 4; i++) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, each * 4, i * 16); gl.vertexAttribDivisor(at++, 1); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.index); gl.bindVertexArray(null);
    return vao;
  };
  const BODY = [3, 3, 4], THING = [3, 3, 3, 1];
  // The parts of the people, carved when they are first wanted, one a frame, and the rest in idle moments. Until a fine one is ready a plain one stands in.
  const meshes = new Map(), bins = new Map(), soon = new Map(), later = [];
  const part = (name, g) => meshes.get(name)?.[g];
  const cut = (name, g) => { const all = meshes.get(name) ?? []; if (!all[g]) { all[g] = load(carve(name, GRAINS[g]), PIN); meshes.set(name, all); } return all[g]; };
  const bin = (name, mounted) => {
    const key = mounted ? name + '+' : name; let b = bins.get(key);
    if (!b) { cut(name, 3); b = { name, mounted, lists: GRAINS.map(() => ({ data: new Float32Array(FIGURE * 16), n: 0, buffer: gl.createBuffer(), vaos: [] })) }; bins.set(key, b); }
    return b;
  };
  const vaoOf = (b, list, g) => (list.vaos[g] ??= dress(part(b.name, g), BODY, list.buffer, FIGURE));
  // What the picture is waiting for comes first, then the rest. On a device with no idle moments one part is still carved now and then.
  const quiet = globalThis.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 250 }) : (f) => setTimeout(f, 40);
  const next = () => { for (const [key, w] of soon) { soon.delete(key); if (!part(...w)) return w; } while (later.length) { const w = later.pop(); if (!part(...w)) return w; } return null; };
  let busy = false;
  const ahead = (idle) => {
    busy = false; if (gl.isContextLost()) return; let shown = false;
    do { const w = next(); if (!w) break; cut(...w); shown ||= bins.has(w[0]) || bins.has(w[0] + '+'); } while (idle?.timeRemaining?.() > 7);
    if (shown) scene.onchange?.(); more();
  };
  const more = () => { if (!busy && (soon.size || later.length)) { busy = true; quiet(ahead); } };

  // Things that do not breathe: two carvings of each, near and far.
  const things = {}, thing = (name, nearly = true) => { const key = nearly ? name : name + '-'; return (things[key] ??= { mesh: load(shape(name, nearly), PIN), key, data: new Float32Array(PROP * 16), n: 0, buffer: gl.createBuffer(), vao: null }); };
  const put = (name, x, y, z, size, turn = 0, lean = 0, phase = 0, tall = 1, tint = NONE, spare = 0, nearly = true) => {
    const b = thing(name, nearly); if ((b.n + 1) * PROP > b.data.length) { const d = new Float32Array(b.data.length * 2); d.set(b.data); b.data = d; }
    const d = b.data; let o = b.n++ * PROP; d[o++] = x; d[o++] = y; d[o++] = z; d[o++] = size; d[o++] = turn; d[o++] = lean; d[o++] = phase; d[o++] = tall; d[o++] = tint[0]; d[o++] = tint[1]; d[o++] = tint[2]; d[o] = spare;
  };
  const NONE = [1, 1, 1], WEIGHT = { tree: 0.55, flag: 0.8, crow: 0.7, clod: 0.4 }, NO_SHADE = new Set(['tree', 'tree-', 'clod', 'clod-']);
  const country = plant();

  // The ground, and the shoots and clods about the reader's feet.
  const quad = (list) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buffer(gl.ARRAY_BUFFER, new Float32Array(list)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); return vao; };
  const plain = quad([-900, -900, 900, -900, -900, 900, 900, 900]), whole = quad([-1, -1, 3, -1, -1, 3]);
  const blades = () => { const v = []; for (let i = 0; i < 3; i++) { const a = i * 2.1, x = Math.cos(a), z = Math.sin(a), w = 0.055, l = 0.24 + i * 0.05; for (const [q, y, o] of [[-w, 0, 0], [w, 0, 0], [0, 1 - i * 0.16, l]]) v.push(x * o - z * q, y, z * o + x * q, x * 0.4, 0.8, z * 0.4); } return new Float32Array(v); };
  const lumps = () => { const m = shape('clod').v, v = []; for (let i = 0; i < m.length; i += PIN) v.push(...m.subarray(i, i + 6)); return new Float32Array(v); };
  const tufts = [blades(), lumps()].map((v) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buffer(gl.ARRAY_BUFFER, v); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); } gl.bindVertexArray(null); return { vao, count: v.length / 6 }; });

  // Arrows, three to each loose, since one figure stands for forty men.
  const shot = flights(army), many = new Float32Array(shot.length * 3), rand = rng(1415), arrowVao = gl.createVertexArray();
  for (let i = 0; i < shot.length; i += SHAFT) for (let k = 0; k < 3; k++) { const o = (i * 3) + k * SHAFT, j = (n) => (k ? (rand() - 0.5) * n : 0); many.set([shot[i] + j(1.6), shot[i + 1], shot[i + 2] + j(1.2), shot[i + 3] + j(0.24), shot[i + 4] + j(5), 0, shot[i + 6] + j(5), shot[i + 7], shot[i + 8], shot[i + 9] + k * 0.31, shot[i + 11], 0], o); }
  gl.bindVertexArray(arrowVao); buffer(gl.ARRAY_BUFFER, many); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, SHAFT * 4, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  const planted = stakes();

  // ---- Who is on the field ----
  // Figures ordered front rank first, so a smaller reading thins a unit from the back. The man nearest a banner carries it.
  const ranks = army.map((u) => { const order = u.figures.map((_, i) => i).sort((a, b) => u.figures[a].v - u.figures[b].v || Math.abs(u.figures[a].u - 0.5) - Math.abs(u.figures[b].u - 0.5)), r = []; order.forEach((i, k) => { r[i] = k; }); return r; });
  const nearest = (unit, ui, u, v) => unit.figures.reduce((best, f, i) => (ranks[ui][i] < Math.min(...unit.counts) && Math.hypot(f.u - u, (f.v - v) * 0.6) < best[0] ? [Math.hypot(f.u - u, (f.v - v) * 0.6), i] : best), [9, 0])[1];
  const bearers = army.map((u, ui) => (u.flags || []).map(([, a, b]) => nearest(u, ui, a, b))), royal = army.findIndex((u) => u.id === 'king'), king = nearest(army[royal], royal, 0.5, 0.05);

  let view = null, wideness = 1, tallness = 1, stood = [0, 90, 0];
  // How near a thing is, if it can reach the picture at all: whatever is off to one side is never sent to the card.
  const near = (x, y, z, room) => {
    const m = view, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < 1) return 0;
    const r = room * 3.8 + 0.4; // the lens: one unit at distance w covers about 3.5 / w of half the picture's height
    return Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]) < w + r * wideness && Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13]) < w + r ? w : 0;
  };
  const one = new Float32Array(FIGURE);
  const send = (name, mounted, g) => {
    const b = bin(name, mounted), list = b.lists[g]; if ((list.n + 1) * FIGURE > list.data.length) { const d = new Float32Array(list.data.length * 2); d.set(list.data); list.data = d; }
    list.data.set(one, list.n++ * FIGURE);
  };
  function add(kind, pick, p, t, size = 1, seed = 0.5, shown = 1, tone = 1) {
    shown *= p.shown; if (shown <= 0.02) return;
    const mounted = horsed(kind), w = near(p.x, 1.8, p.z, mounted ? 5.5 : 4.2); if (!w || w < TOO_NEAR * (mounted ? 1.5 : 1)) return;
    const tall = (MAN * 100 * tallness * 1.74) / w, g = tall > TALL[0] ? 0 : tall > TALL[1] ? 1 : tall > TALL[2] ? 2 : 3, look = LOOKS[kind][pick % LOOKS[kind].length], d = one;
    d[0] = p.x; d[1] = 0; d[2] = p.z; d[3] = MAN * size * (p.small || 1); d[4] = p.yaw * rad; d[5] = mounted ? p.roll : p.tilt; d[6] = mounted ? p.rear : 0; d[7] = p.sunk;
    d[8] = p.a; d[9] = p.b; d[10] = p.k; d[11] = p.c; d[12] = p.w; d[13] = p.phase; d[14] = p.stride; d[15] = seed;
    d[16] = ROW[kind] + (pick % LOOKS[kind].length); d[17] = p.tool; d[18] = p.mud; d[19] = p.faded; d[20] = tone; d[21] = shown; d[22] = p.turn; d[23] = p.gallop; d[24] = p.neck; d[25] = p.rider; d[26] = p.drop; d[27] = p.stuck;
    if (mounted) { send(kind === 'beast' && pick % 3 !== 2 ? 'load' : 'horse', true, g); if (look.cloth) send('trapper', true, g); if (!p.rider || kind === 'beast') return; }
    send(bodyOf(kind, look), mounted, g); send(kind === 'priest' ? 'tonsureHead' : HEAD[HELM[look.helm] ?? HELM.bare], mounted, g);
    if (p.tool) for (const n of GEAR[p.tool]) send(mounted && n === 'spear' ? 'lance' : n, mounted, g);
    if (kind === 'archer') { if (p.tool === TOOL.mallet && t < 62) send('bow', false, g); if (g < 3 && t < 62) send('sheaf', false, g); }
    if (p.stuck && g < 3) send('stuck', mounted, g);
  }

  const at = [0, 0], held = [], m = fresh(), thrown = fresh();
  function people(t, clock, wind) {
    army.forEach((unit, ui) => {
      if (unit.from && t < unit.from) return;
      const at4 = posesAt(unit, t), pose = at4[0], show = clamp((t - (unit.from || -9)) / 2.5) * clamp((pose.z + 60) / 5), tb = paced[ui]; held.length = 0;
      unit.figures.forEach((f, i) => {
        if (ranks[ui][i] >= unit.counts[reading]) return;
        const dead = t >= f.falls, pick = Math.floor(f.luck * 997); if (!dead && show <= 0) return;
        const flag = unit.flags ? bearers[ui].indexOf(i) : -1;
        // Most of the army is behind the reader or off to one side: pass over those before working out how they stand.
        if (flag < 0 && !horsed(unit.kind)) { if (dead && f.spot) { at[0] = f.spot[0]; at[1] = f.spot[1]; } else place(pose, f.u, f.v, at); if (!near(at[0], 1.8, at[1], dead ? 5 : 9)) return; }
        figureMove(unit, f, tb, at4, t, clock, m);
        const kind = ui === royal && i === king ? 'king' : unit.kind;
        if (flag >= 0) { held[flag] = [m.x, m.z, m.stride, m.phase, m.yaw]; if (!dead) { m.tool = 0; m.stuck = 0; } }
        if (kind === 'king') { m.tool = TOOL.sword; if (t < 12.5) { m.z -= 3.2 * (1 - ramp(t, 9.5, 12.5)); m.yaw += 180 * (1 - ramp(t, 8, 9.6)); } } // he stands out before his men and speaks to them, then takes his place
        add(kind, pick, m, t, 0.95 + f.jz * 0.13, f.luck, dead ? 1 : show, 0.95 + f.jx * 0.14);
        // A rider whose horse goes down, or who is thrown at the stakes, lies beside it.
        if (dead && horsed(kind)) { Object.assign(thrown, m, { x: m.x + (f.jx > 0 ? 2.2 : -2.2), z: m.z + 1.2 + f.jz, a: 21 + (pick % 3), b: 21 + (pick % 3), c: 0, w: 1, tilt: (m.roll > 0 ? 1 : -1) * Math.abs(m.roll), roll: 0, yaw: m.yaw + 70, rider: 1, sunk: 0.2 }); add('frenchArms', pick, thrown, t, 1, f.luck); }
        // Earth flies up behind a galloping horse.
        if (kind === 'knight' && !dead && m.gallop > 0.25) for (let k = 0; k < 4; k++) { const c = (m.phase * 2 + f.luck + k * 0.27) % 1, r = m.yaw * rad, side = Math.sin(pick * 3.1 + k * 2.3) * 0.7; if (near(m.x, 1, m.z, 4)) put('clod', m.x - Math.sin(r) * (0.6 + c * 2.6) + side, 0.1 + 5.2 * c * (1 - c) * (0.7 + 0.3 * Math.sin(k * 5 + pick)), m.z + Math.cos(r) * (0.6 + c * 2.6) + side * 0.4, 0.16 + 0.10 * ((pick + k) % 3), c * 9 + k, c * 7); }
      });
      (unit.flags || []).forEach(([name, u, v], k) => {
        const fall = unit.side === 'france' ? smooth(clamp((0.62 - pose.alive) / 0.2)) : 0, by = held[k];
        if (by) { const r = by[4] * rad; at[0] = by[0] + Math.cos(r) * 0.72 + Math.sin(r) * 0.42; at[1] = by[1] + Math.sin(r) * 0.72 - Math.cos(r) * 0.42; } else place(pose, u, v, at);
        // Carried on the march a banner swings with the step; standing, it stirs; at the end of the day the English ones dip.
        const step = by ? by[2] * Math.sin(by[3] * Math.PI * 2) * 0.05 : 0, dip = unit.side === 'england' ? ramp(t, 106, 112) * 0.16 * (name === 'england' ? 0.3 : 1) : 0, lean = step + 0.02 * Math.sin(clock * 0.7 + ui + k) + fall * 1.42 + dip;
        if (show < 0.3 || fall > 0.98 || !near(at[0], 4, at[1], 6)) return;
        put('staff', at[0], 0, at[1], 1, 0.4 + ui, lean, 0); put('flag', at[0], 0, at[1], 1, 0.4 + ui, lean, 1 + ui * 0.37 + k * 0.21, 1, [wind, 0, 0], FLAGS.indexOf(name));
      });
    });
  }
  function standing(t, clock) {
    for (const [name, x, z, turn, size, leaf] of country) {
      if (name === 'tree') { const w = near(x, size * 0.5, z, size); if (w > size * 0.7) put('tree', x, 0, z, size * 1.55, turn, 0, turn, 1, leaf, 0, w < 60); } else if (near(x, 4, z, 16)) put(name, x, 0, z, size, turn);
    }
    if (t > planted[3] - 1) for (let i = 0; i < planted.length; i += SHAFT) {
      const age = t - planted[i + 3]; if (age < 0 || !near(planted[i], 1, planted[i + 2], 3)) continue; const down = clamp(age / planted[i + 7]), dx = planted[i + 4] - planted[i], dz = planted[i + 6] - planted[i + 2];
      put('stake', planted[i], 0.95 * (1 - down) ** 2, planted[i + 2], planted[i + 5] / 2.3, Math.atan2(-dx, -dz), -Math.atan2(Math.hypot(dx, dz), planted[i + 5]));
    }
    crows((x, y, z, turn, size, fly, phase, peck) => { if (near(x, y, z, 1)) put('crow', x, y, z, size, turn, peck ? -0.75 : 0, phase, 1, NONE, fly); }, t, clock);
  }

  // ---- The canvas the picture is laid down on before the ink ----
  const colour = texture(gl.LINEAR), form = texture(gl.LINEAR), depth = texture(gl.NEAREST), target = gl.createFramebuffer();
  let tw = 0, th = 0, unit = 1, share = 1, slow = 0, before = 0, least = 0.5;
  // Drawn at the screen's own size, and at less on a device that cannot keep up.
  function pace() { const now = performance.now(), gap = now - before; before = now; slow = gap > 40 && gap < 1500 ? slow + Math.min(gap, 200) : Math.max(0, slow - 80); if (slow > 1200) { share = Math.max(least, share - 0.25); slow = 0; } }
  function size() {
    const point = canvas.width / Math.max(1, canvas.clientWidth), over = point < 1.5 ? 1.5 : 1, boost = over * share; least = Math.min(1, Math.max(0.5, 1 / (point * over))); // never less than one dot for each screen point
    const w = Math.round(canvas.width * boost), h = Math.round(canvas.height * boost); if (w === tw && h === th) return; tw = w; th = h; unit = point * boost;
    for (const t of [colour, form]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }
    gl.bindTexture(gl.TEXTURE_2D, depth); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH24_STENCIL8, w, h, 0, gl.DEPTH_STENCIL, gl.UNSIGNED_INT_24_8, null); gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colour, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, form, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.TEXTURE_2D, depth, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  }
  const bind = (n, t, where) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(where, n); };
  const ray = (at, i, k, name) => { const v = [k[i], k[i + 4], k[i + 8]], q = i === 3 ? 1 : v[0] ** 2 + v[1] ** 2 + v[2] ** 2; gl.uniform3f(at[name], v[0] / q, v[1] / q, v[2] / q); };
  // The day: grey after the rain, clear by the time the French come on, gold at the end. The sun goes from south-east to south-west, low, as in late October.
  const day = { sun: [0, 1, 0], rain: 0, dusk: 0, sunny: 1 };
  function hour(t) {
    day.rain = 1 - ramp(t, 2, 34); day.dusk = ramp(t, 88, 112); day.sunny = 0.4 + 0.6 * ramp(t, 4, 34); const a = 0.72 - 0.9 * ramp(t, 0, 84) - 0.95 * ramp(t, 84, 118), up = 0.52 - 0.26 * day.dusk; // from the south, turning west
    day.sun[0] = Math.sin(a) * Math.cos(up); day.sun[1] = Math.sin(up); day.sun[2] = Math.cos(a) * Math.cos(up);
  }
  // Names stand over the men's heads, clear of the banners; a unit some way off is named above its own horizon.
  function nameHeight(u, x, z) {
    const heads = horsed(u.kind) ? 6.4 : 4.7, over = u.flags ? 8.6 : heads, far = Math.hypot(x - stood[0], z - stood[2]);
    if (stood[1] - over > 5) return over;
    return far > 105 ? null : Math.max(heads, Math.min(over, stood[1] + far * 0.13), stood[1] + far * 0.05); // from close by, low enough to be in the picture
  }
  let first = true;
  const scene = { draw, nameHeight };
  function draw({ t, clock, viewProj, eye, cam }) {
    if (gl.isContextLost()) return;
    view = viewProj; wideness = canvas.height / canvas.width; tallness = canvas.clientHeight || 340; stood = eye; pace(); size(); hour(t);
    for (const b of bins.values()) for (const l of b.lists) l.n = 0; for (const k in things) things[k].n = 0;
    people(t, clock, 0.3); company((kind, look, p) => add(kind, look, p, t), t, clock); standing(t, clock);
    const wood = (at) => { gl.uniform3fv(at.uSun, day.sun); gl.uniform1f(at.uRain, day.rain); gl.uniform1f(at.uDusk, day.dusk); gl.uniform1f(at.uSunny, day.sunny); if (at.uView) gl.uniformMatrix4fv(at.uView, false, viewProj); if (at.uEye) gl.uniform3fv(at.uEye, eye); if (at.uClock) gl.uniform1f(at.uClock, clock); };
    const field = (at) => { bind(0, trod, at.uTrod); gl.uniform4f(at.uBox, -PICTURE.x, PICTURE.hinge, PICTURE.x, PICTURE.foot); gl.uniform1f(at.uT, t); gl.uniform1f(at.uLong, DURATION); };

    gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, tw, th); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true); gl.stencilMask(255);
    gl.clearBufferfv(gl.COLOR, 0, [0.6, 0.7, 0.8, 0]); gl.clearBufferfv(gl.COLOR, 1, [0.5, 0.5, 0, 0]); gl.clearBufferfi(gl.DEPTH_STENCIL, 0, 1, 0);
    gl.useProgram(sky.p); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); wood(sky.at); ray(sky.at, 0, viewProj, 'uRayX'); ray(sky.at, 1, viewProj, 'uRayY'); ray(sky.at, 3, viewProj, 'uRayZ'); gl.bindVertexArray(whole); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    gl.useProgram(land.p); wood(land.at); field(land.at); bind(1, water, land.at.uWater); bind(2, mud, land.at.uMud); bind(3, names, land.at.uNames); gl.uniform4f(land.at.uNamed, -NAMED.x, NAMED.hinge, NAMED.x, NAMED.foot); gl.uniform1f(land.at.uLetters, smooth(clamp((cam.dist - 70) / 45))); gl.bindVertexArray(plain); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // What is drawn many times goes to the card now.
    const send_ = (b, data) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); }, full = [];
    for (const b of bins.values()) b.lists.forEach((l, g) => { if (!l.n) return; send_(l.buffer, l.data.subarray(0, l.n * FIGURE)); let use = g; while (use < 3 && !part(b.name, use)) use++; if (use > g) soon.set(b.name + g, [b.name, g]); full.push([b, l, use]); });
    for (const k in things) { const b = things[k]; if (b.n) { send_(b.buffer, b.data.subarray(0, b.n * PROP)); b.vao ??= dress(b.mesh, THING, b.buffer, PROP); } }
    for (const q of [foot, horse]) { gl.useProgram(q.p); wood(q.at); gl.uniform4fv(q.at.uPose, poses); bind(0, dye, q.at.uDye); }
    gl.useProgram(prop.p); wood(prop.at); bind(1, arms, prop.at.uArms); gl.uniform1f(prop.at.uBanners, FLAGS.length);
    const everyone = (flat) => { for (const mounted of [false, true]) { const q = mounted ? horse : foot; gl.useProgram(q.p); gl.uniform1f(q.at.uFlat, flat); if (!flat) gl.uniform1f(q.at.uWeight, 0.72); for (const [b, l, g] of full) if (b.mounted === mounted) { const use = flat ? 3 : g; gl.bindVertexArray(vaoOf(b, l, use)); gl.drawElementsInstanced(gl.TRIANGLES, part(b.name, use).count, gl.UNSIGNED_SHORT, 0, l.n); } } };
    const everything = (flat) => { gl.useProgram(prop.p); gl.uniform1f(prop.at.uFlat, flat); for (const k in things) { const b = things[k]; if (!b.n || (flat && NO_SHADE.has(k))) continue; if (!flat) gl.uniform1f(prop.at.uWeight, WEIGHT[k.replace('-', '')] ?? 0.75); gl.bindVertexArray(b.vao); gl.drawElementsInstanced(gl.TRIANGLES, b.mesh.count, gl.UNSIGNED_SHORT, 0, b.n); } };
    // Shadows first: each spot is darkened once, however many shadows cross it.
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -40);
    bind(0, dye, foot.at.uDye); everything(1); everyone(1);
    gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true);
    everything(0); everyone(0);
    if (eye[1] < 14) { // shoots and clods, only for a reader who stands on the ground
      gl.useProgram(tuft.p); wood(tuft.at); field(tuft.at); gl.uniform3f(tuft.at.uAhead, viewProj[3], 0, viewProj[11]);
      tufts.forEach(({ vao, count }, i) => { const across = i ? (small ? 26 : 38) : small ? 56 : 84; gl.uniform1i(tuft.at.uAcross, across); gl.uniform1i(tuft.at.uClod, i); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, count, across * across); });
    }
    if (t > 25) { gl.useProgram(arrow.p); wood(arrow.at); gl.uniform1f(arrow.at.uT, t); gl.uniform1f(arrow.at.uDot, 0.56 / th); gl.bindVertexArray(arrowVao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 18, many.length / SHAFT); }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.DEPTH_TEST); gl.useProgram(ink.p); bind(0, colour, ink.at.uColour); bind(1, form, ink.at.uForm); bind(2, depth, ink.at.uDepth);
    gl.uniform2f(ink.at.uPx, 1 / tw, 1 / th); gl.uniform1f(ink.at.uUnit, unit); gl.bindVertexArray(whole); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
    if (first) { first = false; for (const g of [0, 1, 2]) for (const name of CARVED) later.push([name, g]); }
    more();
  }
  return scene;
}
