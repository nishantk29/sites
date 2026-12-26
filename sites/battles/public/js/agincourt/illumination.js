// Agincourt's art: a painting in the manner of the illuminated books of Paris about 1410, with the reader standing inside it.
// The people are carved in parts (near.js), bent by the card (engine/bones.js) and moved as moves.js says; country.js holds everything
// that does not breathe; tempera.js paints it all. create() returns a scene that depends only on the moment (t) and the idle
// clock, so the slider can jump anywhere.
import { place, rng, smooth } from '../engine/timeline.js';
import { DURATION, ESTIMATES } from './battle.js';
import { HELM, LOOKS, ROW, TOOL, dyeTable } from './figures.js';
import { MAN, figureMove, riderOf, fresh, posesAt, tables, POSES } from './moves.js';
import { FIGURE } from '../engine/bones.js';
import { PIN } from '../engine/anatomy.js';
import { grainFor, studio } from '../engine/studio.js';
import { CARVED, carve } from './near.js';
import { PICTURE, plant, shape } from './country.js';
import { FLAGS, paintBanners } from './arms.js';
import { NAMED, paintMud, paintNames, paintWater, trodden } from './ground.js';
import { SHAFT, flights, stakes } from './shafts.js';
import { company, crows } from './extras.js';
import * as T from './tempera.js';
import { room } from '../engine/room.js';

let reading = 1; // which of the three modern estimates is on the field
export const setReading = (i) => { reading = Math.max(0, Math.min(ESTIMATES.length - 1, i)); };

const clamp = (v) => Math.min(1, Math.max(0, v)), rad = Math.PI / 180, ramp = (t, a, b) => smooth(clamp((t - a) / (b - a)));
const TOO_NEAR = 4.4;
const HEAD = { [HELM.bascinet]: 'bascinetHead', [HELM.kettle]: 'kettleHead', [HELM.hood]: 'hoodHead', [HELM.bare]: 'bareHead', [HELM.crown]: 'crownHead', [HELM.open]: 'openHead', [HELM.coif]: 'coifHead' };
const GEAR = { [TOOL.spear]: ['spear'], [TOOL.bow]: ['bow'], [TOOL.drawn]: ['bow', 'arrow'], [TOOL.mallet]: ['mallet'], [TOOL.stake]: ['stake', 'bow'], [TOOL.sword]: ['sword'], [TOOL.crossbow]: ['crossbow'], [TOOL.axe]: ['axe'], [TOOL.cross]: ['cross'], [TOOL.staff]: ['staff'], [TOOL.sack]: ['sack'] };
const ON_FOOT = { knight: [0, 2, 4, 3], rider: [3, 0, 2] }; // the man-at-arms with the same coat as each horseman
const horsed = (kind) => kind === 'knight' || kind === 'rider' || kind === 'beast';
const bodyOf = (kind, look) => (kind === 'priest' ? 'robe' : kind === 'herald' ? 'tabard' : look.long ? 'plateLong' : look.sleeve === look.legs && look.belt ? 'plate' : 'jack');

export function create(canvas, army) {
  const shop = studio(canvas, { carve, carved: CARVED, shape }); if (!shop) return null;
  const { gl, small, program, texture, painted, buffer, quad, bind, send, put, near } = shop;
  const sky = program(T.SKY_V, T.SKY_F), land = program(T.LAND_V, T.LAND_F), tuft = program(T.TUFT_V, T.TUFT_F), prop = program(T.PROP_V, T.PROP_F), foot = program(T.manV(false), T.MAN_F), horse = program(T.manV(true), T.MAN_F), arrow = program(T.ARROW_V, T.ARROW_F), ink = program(T.INK_V, T.INK_F);
  if (!sky || !land || !tuft || !prop || !foot || !horse || !arrow || !ink) return null;

  // ---- Surfaces ----
  const paced = tables(army, DURATION), map = trodden(army, paced, DURATION), trod = texture(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, map.wide, map.tall, 0, gl.RG, gl.UNSIGNED_BYTE, map.map);
  const water = painted(paintWater(small ? 8 : 12), true), mud = painted(paintMud(small ? 768 : 1024), false, gl.REPEAT), names = painted(paintNames(small ? 8 : 12, '"Grenze Gotisch", serif'), true), arms = painted(paintBanners(small ? 192 : 256), false);
  const dyes = dyeTable(), dye = texture(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, dyes.wide, dyes.tall, 0, gl.RGBA, gl.UNSIGNED_BYTE, dyes.data);
  const poses = new Float32Array(POSES.length * 20); POSES.forEach((q, i) => poses.set([...q.fL, q.lean, ...q.fR, q.drop, ...q.hL, q.nod, ...q.hR, q.twist, ...q.w, 0], i * 20));

  const NONE = [1, 1, 1], WEIGHT = { tree: 0.55, flag: 0.8, crow: 0.7, clod: 0.4 }, NO_SHADE = new Set(['tree', 'tree-', 'clod', 'clod-']);
  const country = plant();

  // The ground, and the shoots and clods about the reader's feet.
  const plain = quad([-900, -900, 900, -900, -900, 900, 900, 900]);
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

  let tallness = 1, stood = [0, 90, 0];
  const one = new Float32Array(FIGURE);
  function add(kind, pick, p, t, size = 1, seed = 0.5, shown = 1, tone = 1) {
    shown *= p.shown; if (shown <= 0.02) return;
    const mounted = horsed(kind), rig = mounted ? 1 : 0, w = near(p.x, 1.8, p.z, mounted ? 5.5 : 4.2); if (!w || w < TOO_NEAR * (mounted ? 1.5 : 1)) return;
    const tall = (MAN * 100 * tallness * 1.74) / w, g = grainFor(tall), look = LOOKS[kind][pick % LOOKS[kind].length], d = one;
    d[0] = p.x; d[1] = 0; d[2] = p.z; d[3] = MAN * size * (p.small || 1); d[4] = p.yaw * rad; d[5] = mounted ? p.roll : p.tilt; d[6] = mounted ? p.rear : 0; d[7] = p.sunk;
    d[8] = p.a; d[9] = p.b; d[10] = p.k; d[11] = p.c; d[12] = p.w; d[13] = p.phase; d[14] = p.stride; d[15] = seed;
    d[16] = ROW[kind] + (pick % LOOKS[kind].length); d[17] = p.tool; d[18] = p.mud; d[19] = p.faded; d[20] = tone; d[21] = shown; d[22] = p.turn; d[23] = p.gallop; d[24] = p.neck; d[25] = p.rider; d[26] = p.drop; d[27] = p.stuck;
    if (mounted) { send(kind === 'beast' && pick % 3 !== 2 ? 'load' : 'horse', 1, g, one); if (look.cloth) send('trapper', 1, g, one); if (!p.rider || kind === 'beast') return; }
    send(bodyOf(kind, look), rig, g, one); send(kind === 'priest' ? 'tonsureHead' : HEAD[HELM[look.helm] ?? HELM.bare], rig, g, one);
    if (p.tool) for (const n of GEAR[p.tool]) send(mounted && n === 'spear' ? 'lance' : n, rig, g, one);
    if (kind === 'archer') { if (p.tool === TOOL.mallet && t < 62) send('bow', 0, g, one); if (g < 3 && t < 62) send('sheaf', 0, g, one); }
    if (p.stuck && g < 3) send('stuck', rig, g, one);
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
        // A rider whose horse goes down, or who is thrown at the stakes, falls beside it in his own colours.
        if (horsed(kind) && m.rider === 0 && riderOf(unit, f, tb, t, thrown)) add('frenchArms', ON_FOOT[kind][pick % LOOKS[kind].length], thrown, t, 1, f.luck);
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
  const scene = { draw, nameHeight }, rigs = [foot, horse]; shop.onchange = () => scene.onchange?.();
  function draw({ t, clock, viewProj, eye, cam, gap }) {
    if (gl.isContextLost()) return;
    tallness = room(canvas).tall || 340; stood = eye; hour(t); shop.start(viewProj, gap);
    people(t, clock, 0.3); company((kind, look, p) => add(kind, look, p, t), t, clock); standing(t, clock);
    const wood = (at) => { gl.uniform3fv(at.uSun, day.sun); gl.uniform1f(at.uRain, day.rain); gl.uniform1f(at.uDusk, day.dusk); gl.uniform1f(at.uSunny, day.sunny); if (at.uView) gl.uniformMatrix4fv(at.uView, false, viewProj); if (at.uEye) gl.uniform3fv(at.uEye, eye); if (at.uClock) gl.uniform1f(at.uClock, clock); };
    const field = (at) => { bind(0, trod, at.uTrod); gl.uniform4f(at.uBox, -PICTURE.x, PICTURE.hinge, PICTURE.x, PICTURE.foot); gl.uniform1f(at.uT, t); gl.uniform1f(at.uLong, DURATION); };

    shop.lay(sky, wood);
    gl.useProgram(land.p); wood(land.at); field(land.at); bind(1, water, land.at.uWater); bind(2, mud, land.at.uMud); bind(3, names, land.at.uNames); gl.uniform4f(land.at.uNamed, -NAMED.x, NAMED.hinge, NAMED.x, NAMED.foot); gl.uniform1f(land.at.uLetters, smooth(clamp((cam.dist - 70) / 45))); gl.bindVertexArray(plain); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    shop.hand();
    for (const q of rigs) { gl.useProgram(q.p); wood(q.at); gl.uniform4fv(q.at.uPose, poses); bind(0, dye, q.at.uDye); }
    gl.useProgram(prop.p); wood(prop.at); bind(1, arms, prop.at.uArms); gl.uniform1f(prop.at.uBanners, FLAGS.length);
    shop.shadows(() => { shop.everything(prop, 1, WEIGHT, NO_SHADE); shop.everyone(rigs, 1); });
    shop.everything(prop, 0, WEIGHT, NO_SHADE); shop.everyone(rigs, 0, 0.72);
    if (eye[1] < 14) { // shoots and clods, only for a reader who stands on the ground
      gl.useProgram(tuft.p); wood(tuft.at); field(tuft.at); gl.uniform3f(tuft.at.uAhead, viewProj[3], 0, viewProj[11]);
      tufts.forEach(({ vao, count }, i) => { const across = i ? (small ? 26 : 38) : small ? 56 : 84; gl.uniform1i(tuft.at.uAcross, across); gl.uniform1i(tuft.at.uClod, i); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, count, across * across); });
    }
    if (t > 25) { gl.useProgram(arrow.p); wood(arrow.at); gl.uniform1f(arrow.at.uT, t); gl.uniform1f(arrow.at.uDot, 0.56 / shop.tall()); gl.bindVertexArray(arrowVao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 18, many.length / SHAFT); }
    shop.finish(ink);
  }
  return scene;
}
