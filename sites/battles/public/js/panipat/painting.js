// Panipat's art: a page in the manner of Akbar's painters, with the reader standing inside it. The people and beasts are carved in
// parts (near.js), bent by the card (engine/bones.js, elephant.js) and moved as moves.js says; country.js holds everything that does
// not breathe; gouache.js paints it all. create() returns a scene that depends only on the moment (t) and the idle clock, so the
// slider can jump anywhere.
import { rng, smooth } from '../engine/timeline.js';
import { FIGURE } from '../engine/bones.js';
import { clamp, clear, fresh, ramp } from '../engine/pace.js';
import { grainFor, studio } from '../engine/studio.js';
import { troddenMap } from '../engine/trodden.js';
import { DITCH, DURATION } from './battle.js';
import { LOOKS, ROW, TOOL, dyeTable } from './figures.js';
import { CYCLE, MAN, POSE, POSES, SHOOTING, along, figureMove, horseOf, isArcher, looseTime, markFor, morningTo, pathsFor, rides, towers } from './moves.js';
import { CARVED, carve } from './near.js';
import { kites, plant, shape } from './country.js';
import { GUNS, STANDARDS, bearersOf, company, dust, recoil, smoke } from './extras.js';
import { NAMED, PLANTS, paintBand, paintClouds, paintNames, paintPlants } from './backdrop.js';
import * as G from './gouache.js';
import { room } from '../engine/room.js';

const rad = Math.PI / 180, { max, min, hypot, sin, cos, floor } = Math, BOX = { x: 78, north: -58, south: 78 };
const GEAR = { [TOOL.lance]: ['lance'], [TOOL.bow]: ['bow'], [TOOL.drawn]: ['bow', 'arrow'], [TOOL.spear]: ['spear'], [TOOL.matchlock]: ['matchlock'], [TOOL.sabre]: ['sabre'], [TOOL.linstock]: ['linstock'], [TOOL.goad]: ['goad'], [TOOL.parasol]: ['parasol'], [TOOL.ramrod]: ['ramrod'], [TOOL.stick]: ['stick'] };
const NONE = [1, 1, 1], WEIGHT = { tree: 0.6, cypress: 0.6, flag: 0.85, puff: 0.8, dust: 0.25, town: 0.9 }, NO_SHADE = new Set(['tree', 'tree-', 'cypress', 'cypress-', 'puff', 'puff-', 'dust', 'dust-', 'flash', 'kite', 'rope']);

export function create(canvas, army) {
  const shop = studio(canvas, { carve, carved: CARVED, shape }); if (!shop) return null;
  const { gl, small, program, texture, painted, buffer, quad, bind, send, put, near } = shop;
  const sky = program(G.SKY_V, G.SKY_F), land = program(G.LAND_V, G.LAND_F), flower = program(G.PLANT_V, G.PLANT_F), prop = program(G.PROP_V, G.PROP_F), rigs = G.RIGS.map((r) => program(G.manV(r), G.MAN_F)), arrow = program(G.ARROW_V, G.ARROW_F), ink = program(G.INK_V, G.INK_F);
  if (![sky, land, flower, prop, ...rigs, arrow, ink].every(Boolean)) return null;

  // ---- Surfaces ----
  const paths = pathsFor(army, DURATION), fine = small ? 0.5 : 1;
  const map = troddenMap({ box: BOX, duration: DURATION, each: (t, tread) => army.forEach((u, ui) => u.figures.forEach((f, i) => { const w = paths[ui][i]; if (t <= f.falls && along(w.speed, t) > 0.2) tread(along(w.x, t), along(w.z, t), rides(u.kind) || towers(u.kind) ? 2 : 1); })) });
  const trod = texture(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, map.wide, map.tall, 0, gl.RG, gl.UNSIGNED_BYTE, map.map);
  const names = painted(paintNames(small ? 6 : 10, '"Aref Ruqaa", serif'), true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const band = painted(paintBand(fine), false, gl.REPEAT), clouds = painted(paintClouds(fine), false, gl.REPEAT), plants = painted(paintPlants(fine), false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const dyes = dyeTable(), dye = texture(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, dyes.wide, dyes.tall, 0, gl.RGBA, gl.UNSIGNED_BYTE, dyes.data);
  const poses = new Float32Array(POSES.length * 20); POSES.forEach((q, i) => poses.set([...q.fL, q.lean, ...q.fR, q.drop, ...q.hL, q.nod, ...q.hR, q.twist, ...q.w, 0], i * 20));
  const country = plant(), plain = quad([-900, -900, 900, -900, -900, 900, 900, 900]), card = quad([0, 0, 1, 0, 0, 1, 1, 1]);

  // Arrows: two to each loose, since one figure stands for a hundred men.
  const rand = rng(932), shots = [];
  army.forEach((u, ui) => { const w = SHOOTING[u.id]; if (w) u.figures.forEach((f, i) => { if (!isArcher(u, i)) return; const p = paths[ui][i]; for (let n = 0; n * CYCLE < w[1] - w[0]; n++) { const at = looseTime(u, f, n); if (at > min(f.falls, w[1])) break; const x = along(p.x, at), z = along(p.z, at), to = markFor(u, x, z), off = hypot(to[0] - x, to[1] - z), a = Math.atan2(to[0] - x, to[1] - z); for (let k = 0; k < 2; k++) shots.push(x + sin(a) * 0.9, 3.25, z + cos(a) * 0.9, at + k * 0.07, to[0] + (rand() - 0.5) * 9, 0, to[1] + (rand() - 0.5) * 7, 0.35 + off * 0.034, rand() < 0.6 ? 1 : 0, rand(), u.side === 'babur' ? 1 : 0, 0); } }); });
  const arrowVao = gl.createVertexArray(); gl.bindVertexArray(arrowVao); buffer(gl.ARRAY_BUFFER, new Float32Array(shots)); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);

  // ---- Who is on the field ----
  const bearers = army.map(bearersOf), unitOf = (id) => army.findIndex((u) => u.id === id), babur = paths[unitOf('babur')][0], guns = unitOf('matchlocks');
  let tallness = 1, stood = [0, 90, 0]; const one = new Float32Array(FIGURE), m = fresh(), n = fresh();
  const horsed = (kind) => rides(kind);
  /** One figure in all its parts. `part`: 'horse' for a horse without its man, 'man' for a man thrown from his. */
  function add(kind, pick, p, size = 1, seed = 0.5, shown = 1, tone = 1, part = '') {
    shown *= p.shown; if (shown <= 0.02) return; const big = towers(kind), rig = big ? 2 : horsed(kind) && part !== 'man' ? 1 : 0, w = near(p.x, big ? 3 : 1.6, p.z, big ? 7 : rig ? 3.6 : 2.6); if (!w || w < (big ? 5 : rig ? 3.4 : 2.5)) return;
    const g = grainFor((MAN * 100 * tallness * (small ? 1.2 : 1.45)) / w), look = LOOKS[kind][pick % LOOKS[kind].length], d = one;
    d[0] = p.x; d[1] = 0; d[2] = p.z; d[3] = MAN * size; d[4] = p.yaw * rad; d[5] = rig ? p.roll : p.tilt; d[6] = rig ? p.rear : 0; d[7] = rig ? 0 : p.sunk; d[8] = p.a; d[9] = p.b; d[10] = p.k; d[11] = p.c; d[12] = p.w; d[13] = p.phase; d[14] = p.stride; d[15] = seed;
    d[16] = ROW[kind] + (pick % LOOKS[kind].length); d[17] = p.tool; d[18] = rig === 2 ? 0.3 : 0.22; d[19] = p.faded; d[20] = tone; d[21] = shown; d[22] = p.turn; d[23] = p.gallop; d[24] = p.neck; d[25] = p.rider; d[26] = p.drop; d[27] = 0;
    if (big) return tower(kind, pick, p, g, seed);
    const shade = stood[1] > 14 || w < 42, sharp = shade && w < 22; // in a crowd far off nobody sees whose shadow is whose
    if (rig) { send('horse', 1, g, one, shade); send(look.bard ? 'bard' : 'saddle', 1, g, one, false); if (look.bard && g < 3) send('saddle', 1, g, one, false); if (!p.rider) return; if (kind === 'drummer') send('drums', 1, g, one); }
    d[22] = p.turn; send(look.body, rig, g, one, shade); send(`${look.head}Head`, rig, g, one, sharp); if (p.tool) for (const q of GEAR[p.tool]) send(q, rig, g, one, shade);
    const lancer = p.tool === TOOL.lance || p.tool === TOOL.sabre; if (lancer) send('shieldArm', rig, g, one, sharp);
    if (g < 3) { if (kind === 'archer' || (p.tool === TOOL.bow || p.tool === TOOL.drawn)) send('quiver', rig, g, one, false); if (rig && look.body !== 'foot') send('scabbard', rig, g, one, false); if (kind === 'archer' && pick % 3 === 1) send('shieldBack', rig, g, one, false); if (p.stuck) send('stuck', rig, g, one, false); }
  }
  // An elephant, its driver, and two men behind him; or the Sultan under his canopy.
  const crew = new Float32Array(FIGURE);
  function tower(kind, pick, p, g, seed) {
    const d = one, up = p.rider > 0; send('elephant', 2, g, d); send('housing', 2, g, d, false); if (kind === 'sultan') send('canopy', 2, g, d); if (!up) return;
    crew.set(d); crew[21] *= p.aboard; if (crew[21] <= 0.02) return; crew[22] = 0.25 * sin(seed * 30); crew[25] = 1; crew[16] = ROW.elephant + (pick % LOOKS.elephant.length); send('foot', 2, g, crew, false); send('turbanHead', 2, g, crew, false); send('goad', 2, g, crew, false);
    if (kind === 'sultan') { crew.set(d); crew[21] *= p.aboard; crew[25] = 4; crew[8] = crew[9] = crew[11] = POSE.rest; crew[17] = TOOL.sabre; crew[22] = 0.3 * sin(crew[13]); send('coat', 2, g, crew); send('sultanHead', 2, g, crew); if (g < 3) send('sabre', 2, g, crew); return; }
    for (const seat of [2, 3]) { const look = (pick + seat) % LOOKS.crew.length, l = LOOKS.crew[look], bow = seat === 3, archer = bow && p.wild > 0.15, c = (p.beat + seat * 0.4) % 1; crew[25] = seat; crew[16] = ROW.crew + look; crew[22] = 0; crew[17] = archer ? (c < 0.62 ? TOOL.drawn : TOOL.bow) : bow ? TOOL.bow : TOOL.spear; crew[11] = POSE.ride;
      if (archer) { crew[8] = c < 0.62 ? POSE.nock : POSE.loosedA; crew[9] = c < 0.62 ? POSE.fullA : POSE.nock; crew[10] = c < 0.62 ? smooth(clamp((c - 0.2) / 0.28)) : ramp(c, 0.75, 1); crew[12] = ramp(p.wild, 0.15, 0.3); } else { crew[8] = POSE.level; crew[9] = POSE.thrust; crew[10] = c < 0.5 ? smooth(c * 2) : 1 - smooth(c * 2 - 1); crew[12] = bow ? 0 : ramp(p.wild, 0.1, 0.3); }
      send(l.body, 2, g, crew); send(`${l.head}Head`, 2, g, crew, false); for (const q of GEAR[crew[17]]) send(q, 2, g, crew, false); }
  }

  const screens = [];
  function people(t, clock) {
    screens.length = 0;
    army.forEach((unit, ui) => {
      if (unit.kind === 'gun') return; const big = towers(unit.kind), up = horsed(unit.kind);
      unit.figures.forEach((f, i) => {
        const w = paths[ui][i], at = min(t, f.falls), x = along(w.x, at), z = along(w.z, at), k = bearers[ui].indexOf(i); if (k < 0 && !near(x, 2, z, big ? 9 : 8)) return;
        figureMove(unit, i, paths[ui], t, clock, m); const pick = floor(f.luck * 997), size = (big ? 0.9 + 0.2 * f.luck : 0.95 + f.jz * 0.12), tone = 0.96 + f.jx * 0.10, dead = m.state === 'dead'; m.beat = (t / 2.6 + f.luck) % 1; if (big) m.wild = max(m.wild, ramp(t, 24, 30) * 0.4);
        if (unit.kind === 'matchlock' && !dead) screens.push([i, m.x, m.z]);
        if (k >= 0 && !dead) { const [, what, colour] = STANDARDS[unit.id][k], r = m.yaw * rad, X = m.x + cos(r) * 0.62 + sin(r) * 0.15, Z = m.z + sin(r) * 0.62 - cos(r) * 0.15, lean = 0.05 * sin(m.phase * Math.PI * 2) * m.stride + 0.02 * sin(clock * 0.7 + ui); m.tool = TOOL.none; m.a = m.b = m.c = up ? POSE.shade : POSE.ease; m.turn = 0; if (near(X, 3, Z, 5) > 5) { if (what === 'tail') put('tail', X, 0, Z, 1, ui, lean, k); else { put('staff', X, 0, Z, 1, 0.4 + ui, lean, 0); put('flag', X, 0, Z, 1, 0.35 + ui * 0.03, lean, ui * 0.37 + k * 0.21, 1, colour); } } }
        if (!dead) { add(unit.kind, pick, m, size, f.luck, 1, tone); if (up && m.gallop > 0.3 && near(m.x, 1, m.z, 5)) dust(put, m, f.luck); return; }
        if (!up) { add(unit.kind, pick, m, size, f.luck, 1, tone); return; }
        // A fallen rider lies where he was hit, thrown clear of his horse.
        if (horseOf(m, f, n)) { add(unit.kind, pick, n, size, f.luck, 1, tone, 'horse'); if (m.horse === 'loose') { dust(put, n, f.luck); } }
        const r = m.yaw * rad, out = m.thrown * 1.1 * m.down.down; m.x += cos(r) * out; m.z += sin(r) * out; m.drop = -40 * (1 - m.down.down); m.stride = 0; add(unit.kind, pick, m, size, f.luck, 1, tone, 'man');
      });
    });
    company((kind, look, p) => add(kind, look, p), t, clock, babur);
  }
  function standing(t, clock) {
    for (const [name, x, z, size, turn, tint] of country) {
      if (name === 'tree' || name === 'cypress') { const w = near(x, size * 0.5, z, size * 0.8); if (w > size * 0.5) put(name, x, 0, z, size, turn, 0, turn, 1, tint, 0, w < 46); }
      else { const w = near(x, name === 'town' ? 5 : 1.5, z, name === 'town' ? 18 : 6); if (w) put(name, x, 0, z, size, turn, 0, 0, 1, tint ?? NONE, 0, w < 34 || !['cart', 'branches'].includes(name)); }
    }
    for (const g of GUNS) if (near(g.x, 1, g.z, 3)) { put('gun', g.x, 0, g.z - recoil(g, t), 1); if (g.i % 2) put('shot', g.x + 1.7, 0, g.z - 1.4, 1, 1); }
    kites((name, x, y, z, ...rest) => { if (near(x, y, z, 1.5)) put(name, x, y, z, ...rest); }, t, clock); smoke(put, near, t, screens);
  }

  // The day: the sun comes up on the left of Babur's line, in the east, and stands high in the south by noon.
  const day = { sun: [0, 1, 0], morn: 1 };
  function hour(t) { const k = morningTo(t), a = 1.42 - 1.25 * k, up = 0.16 + 0.96 * k; day.morn = 1 - ramp(t, 10, 62); day.sun[0] = sin(a) * cos(up); day.sun[1] = sin(up); day.sun[2] = cos(a) * cos(up); }
  // Names stand over the men's heads; a unit some way off is named above its own horizon.
  function nameHeight(u, x, z) { const heads = u.kind === 'sultan' ? 9 : towers(u.kind) ? 7.6 : u.kind === 'babur' ? 7 : horsed(u.kind) ? 5.6 : 3.4, far = hypot(x - stood[0], z - stood[2]); if (stood[1] > 14) return heads; return far > 36 ? null : max(min(heads, stood[1] + far * 0.21), stood[1] + far * 0.13); }

  const scene = { draw, nameHeight }; shop.onchange = () => scene.onchange?.();
  function draw({ t, clock, viewProj, eye, cam, gap }) {
    if (gl.isContextLost()) return; tallness = room(canvas).tall || 340; stood = eye; hour(t); shop.start(viewProj, gap); people(t, clock); standing(t, clock);
    const tell = (at) => { gl.uniform3fv(at.uSun, day.sun); if (at.uMorn) gl.uniform1f(at.uMorn, day.morn); if (at.uView) gl.uniformMatrix4fv(at.uView, false, viewProj); if (at.uEye) gl.uniform3fv(at.uEye, eye); if (at.uClock) gl.uniform1f(at.uClock, clock); };
    const field = (at) => { bind(0, trod, at.uTrod); gl.uniform4f(at.uBox, -BOX.x, BOX.north, BOX.x, BOX.south); gl.uniform1f(at.uT, t); gl.uniform1f(at.uLong, DURATION); gl.uniform4f(at.uDitch, DITCH.from, DITCH.to, DITCH.z, DITCH.back); };
    shop.lay(sky, (at) => { tell(at); bind(1, clouds, at.uClouds); bind(2, band, at.uBand); });
    gl.useProgram(land.p); tell(land.at); field(land.at); bind(3, names, land.at.uNames); gl.uniform4f(land.at.uNamed, -NAMED.x, NAMED.hinge, NAMED.x, NAMED.foot); gl.uniform1f(land.at.uLetters, smooth(clamp((cam.dist - 60) / 40))); gl.uniform3f(land.at.uFacing, NAMED.at[0], NAMED.at[1], cam.z > eye[2] ? -1 : 1); gl.bindVertexArray(plain); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    shop.hand();
    for (const q of rigs) { gl.useProgram(q.p); tell(q.at); gl.uniform4fv(q.at.uPose, poses); bind(0, dye, q.at.uDye); }
    gl.useProgram(prop.p); tell(prop.at);
    shop.shadows(() => { shop.everything(prop, 1, WEIGHT, NO_SHADE); shop.everyone(rigs, 1); });
    shop.everything(prop, 0, WEIGHT, NO_SHADE); shop.everyone(rigs, 0, 0.85);
    if (eye[1] < 14) { const across = small ? 60 : 92; gl.useProgram(flower.p); tell(flower.at); field(flower.at); bind(1, plants, flower.at.uPlants); gl.uniform1f(flower.at.uKinds, PLANTS.kinds); gl.uniform3f(flower.at.uAhead, viewProj[3], 0, viewProj[11]); gl.uniform1i(flower.at.uAcross, across); gl.bindVertexArray(card); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, across * across); }
    if (t > 29) { gl.useProgram(arrow.p); tell(arrow.at); gl.uniform1f(arrow.at.uT, t); gl.uniform1f(arrow.at.uDot, 0.56 / shop.tall()); gl.bindVertexArray(arrowVao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 18, shots.length / 12); }
    shop.finish(ink);
  }
  return scene;
}
