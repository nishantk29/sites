// Cannae's art: one summer day on the plain by the Aufidus, laid in stone and glass as a Roman floor. The reader stands inside
// each picture, at the height of a man or a rider. Each picture (stages.js) is a small world of its own in metres. This file
// gives it what it needs to place men, horses, ranks far off, shields on the ground and dust, lays the colours in order, and
// passes from one picture to the next. A frame depends only on the moment (t) and the idle clock.
import { toCome } from '../engine/ahead.js';
import { FIGURE } from '../engine/bones.js';
import { clamp, fresh } from '../engine/pace.js';
import { grainFor, studio } from '../engine/studio.js';
import { smooth } from '../engine/timeline.js';
import { DURATION } from './battle.js';
import { CARVED, LOOKS, ROW, TOOL, carve, dyeTable, tint } from './crew.js';
import { lightAt } from './daylight.js';
import { MAN, POSES, facing, moveMan } from './drill.js';
import { PROPS, prop } from './props.js';
import { eyeAt, stageAt } from './stages.js';
import * as P from './tesserae.js';
import { room } from '../engine/room.js';

const { sin, cos, floor, max, min, hypot, atan2, PI } = Math, WHITE = [1, 1, 1], HELD = Object.fromEntries(Object.entries(TOOL).map(([k, v]) => [v, k]));
const WEIGHT = { dust: 0.10, bird: 0.5, citadel: 0.6,  tuft: 0.25, reeds: 0.35, dart: 0.5, shot: 0.3, romans: 0.8, africans: 0.8, gauls: 0.8, spaniards: 0.8, horse: 0.8, numids: 0.8, helms: 0.8, teals: 0.8, manes: 0.8 }, UNSHADED = new Set(['bird', 'dart', 'shot', 'citadel', 'rise', 'tuft', 'dust'].flatMap((k) => [k, `${k}-`]));
export const SHIELD = { scutum: 'scutum', thureos: 'thureos', parma: 'parma', caetra: 'parma' }, STONE = { large: 4.4, small: 3.3 }; // how many points of the screen one stone is wide
const share = (n) => { const s = sin(n * 127.1) * 43758.5453; return s - floor(s); };

/**
 * What a picture is made with. It is told how to put a thing down (`put`), how to send a man (`send`) and how far off a place is
 * (`near`, 0 when it is out of the picture), so test/cannae-stages.test.mjs can ask what is in a picture without drawing it.
 */
export function kit({ near, put, send, small }) {
  const one = new Float32Array(FIGURE), m = fresh(), worn = new Float32Array(12), river = new Float32Array(4), rise = new Float32Array(4); let tallness = 1, wornUsed = 0;
  const keen = small ? 0.6 : 1; // how far off the fine cut of a thing is still used: nearer on a phone, where it is drawn smaller
  const k = {
    t: 0, clock: 0, eye: [0, 0, 0], share, worn, river, rise,
    /** An empty picture: when it is, where the eye stands and how many dots tall the picture is. */
    clear(tall, more) { tallness = tall; worn.fill(0); river.fill(0); rise.fill(0); wornUsed = 0; return Object.assign(k, more); },
    /** Ground that has been trodden to dust: a place, how wide, and how badly. */
    tread(x, z, wide, much = 1) { if (wornUsed < 3) worn.set([x, z, wide, much], wornUsed++ * 4); },
    /** The Aufidus, west of the line x = `x` + `lean` * z, `wide` metres across. */
    water(x, lean, wide) { river.set([x, lean, wide, 1]); },
    /** A low rise of ground, flat on top: its middle, how wide it is and how high. */
    hill(x, z, wide, high) { rise.set([x, z, wide, high]); put('rise', x, 0, z, wide, 0, 0, 0, high / wide, WHITE, 0, true); },
    /** A thing at a place. `room` is how far it reaches, so that what is off to one side is left out. */
    put(name, x, y, z, { size = 1, turn = 0, lean = 0, roll = 0, tall = 1, tint = WHITE, spare = 0, room = 1.5, fine = 26 } = {}) { const w = near(x, y, z, room * size); if (w) put(name, x, y, z, size, turn, lean, roll, tall, tint, spare, w < fine * keen * max(1, size * 0.5)); return w; },
    /** A man or a rider. `who` has a place, a job (drill.js) and a number of his own. */
    man(kind, which, who, y = 0, { size = 1, shown = 1, grime = 0.12, light = 1 } = {}) {
      const looks = LOOKS[kind], look = Math.abs(which) % looks.length, l = looks[look], rides = Boolean(who.rides || who.led), high = rides ? 1.3 : 0.9, still = !who.path; if (still && !near(who.x, y + high, who.z, 1.6)) return 0; moveMan(who, k.t, k.clock, m); const w = near(m.x, y + high, m.z, rides ? 2.2 : 1.4); if (!w || w < 1.5) return 0; shown *= m.shown ?? 1; if (shown < 0.02) return 0;
      const g = grainFor((1.7 * tallness * (small ? 1.15 : 1.35)) / w), d = one, shade = w < 70, sharp = w < 30, rig = rides ? 1 : 0;
      d.fill(0); d[0] = m.x; d[1] = y; d[2] = m.z; d[3] = MAN * size * (0.96 + 0.08 * who.seed); d[4] = m.yaw; d[5] = m.tilt; d[6] = m.rear || m.roll || 0; d[7] = m.sunk + (who.sunk ?? 0); d[8] = m.a; d[9] = m.b; d[10] = m.k; d[11] = m.c; d[12] = m.w; d[13] = m.phase; d[14] = m.stride; d[15] = who.seed; d[16] = ROW[kind] + look; d[17] = m.tool; d[18] = who.grime ?? grime; d[19] = m.faded; d[20] = light * (0.95 + 0.1 * share(who.seed * 91)); d[21] = shown; d[22] = m.turn; d[23] = m.gallop ?? 0; d[24] = m.neck; d[25] = who.led ? 0 : 1; d[26] = m.drop ?? 0;
      if (rig) { d[22] = 0.12 * sin(k.clock * 0.5 + who.seed * 30); send(l.bareback ? 'pony' : 'horse', 1, g, d, shade); if (!l.bareback) send('tack', 1, g, d, false); if (who.led) return w; d[22] = m.turn; }
      send(l.body, rig, g, d, shade); send(`${l.head}Head`, rig, g, d, sharp); if (l.over) send(l.over, rig, g, d, false); if (l.wrap) send(l.wrap, rig, g, d, shade); if (m.tool) send(HELD[m.tool], rig, g, d, sharp);
      if (l.board && !who.bare) { if (m.down < 0.25) send(l.board, rig, g, d, shade); else if (who.falls !== undefined || who.job === 'lie') k.put(SHIELD[l.board], m.x + 0.75 * cos(who.seed * 40), y, m.z + 0.75 * sin(who.seed * 40), { turn: who.seed * 20, tint: tint(l.shield), roll: 0.12, room: 0.8 }); } return w;
    },
    /** Men in a line, each doing the same job in his own time. */
    line(kind, n, [x0, z0], [x1, z1], yaw, job, seed = 1, more = {}, look = {}) { for (let i = 0; i < n; i++) { const s = share(seed * 13.7 + i * 3.1), u = n > 1 ? i / (n - 1) : 0, loose = more.tidy ? 0.25 : 1; k.man(kind, i * 3 + floor(seed), { x: x0 + (x1 - x0) * u + (s - 0.5) * 0.4 * loose, z: z0 + (z1 - z0) * u + (share(seed + i) - 0.5) * 0.5 * loose, yaw: yaw + (s - 0.5) * 0.4 * loose, job, seed: s, late: i, ...more }, 0, look); } },
    /** Ranks far off, each carved as one row. `name` is a rank of props.js, `wide` how many stand side by side, `deep` how many rows; after `front` rows only what shows of a man is drawn (`behind`). */
    ranks(name, [x, z], yaw, wide, deep, tint, { gap = 1.7, across = 6.5, bob = 0, skip = 0, seed = 1, curve = 0, front = 99, behind = name } = {}) {
      const c = cos(yaw), s = sin(yaw); for (let j = 0; j < deep; j++) for (let i = 0; i < wide; i++) { const id = share(i * 7.3 + j * 3.7 + seed); if (id < skip) continue; const a = (i - (wide - 1) / 2) * across + (id - 0.5) * 0.5, b = j * gap + (share(id * 99) - 0.5) * 0.3 + curve * a * a, X = x + c * a - s * b, Z = z + s * a + c * b, up = bob * Math.abs(sin(k.clock * 3.2 + id * 6 + j)), v = 0.90 + 0.2 * share(id * 57); k.put(j < front ? name : behind, X, up * 0.06, Z, { turn: yaw + (id - 0.5) * 0.08 + 2 * curve * a, tint: tint.map((q) => q * v), room: across * 0.55, fine: 34 }); }
    },
    /** Dust that keeps rising from one spot: `from` and `to` its size where it leaves and where it goes. `grow` lets it begin and end little by little. */
    dust(x, y, z, { from = 0.5, to = 2.6, rise = 2.4, drift = 6, n = 8, rate = 0.10, colour = [0.90, 0.70, 0.46], seed = 1, thick = 1, wide = 1, grow = 1 } = {}) {
      if (grow < 0.03) return;
      for (let i = 0; i < n; i++) { const c = k.clock * rate + i / n + share(seed * 3.3), u = c - floor(c), id = seed * 31 + i * 7 + floor(c) * 13; if (share(id + 9) > thick) continue; const size = grow * (from + (to - from) * u ** 0.7), X = x + (share(id) - 0.5) * wide * 2 + k.wind[0] * drift * u, Y = y + size * 0.25 + rise * u ** 0.8, Z = z + (share(id + 5) - 0.5) * wide * 2 + k.wind[1] * drift * u, tone = 0.88 + 0.24 * share(id + 2), w = near(X, Y, Z, 1.3 * size); if (w > size * 2.2) put('dust', X, Y, Z, size, share(id) * 6.3, 0, share(id + 3) * 6, 0.62, colour.map((q) => q * tone), clamp(0.18 + u * 1.05), w < size * 14 * keen); }
    },
    /** Javelins or sling shot in the air from one place to another, one after another on the idle clock. */
    volley(name, from, to, n, { high = 2, spread = 4, rate = 0.8, seed = 1, long = 2 } = {}) { const far = hypot(to[0] - from[0], to[2] - from[2]), turn = facing(to[0] - from[0], to[2] - from[2]); for (let i = 0; i < n; i++) { const c = (k.clock * rate + share(i * 3.7 + seed) * long) / long, u = (c - floor(c)) * (long + 0.6); if (u > 1) continue; const id = i * 5 + floor(c) * 11 + seed, a = (share(id) - 0.5) * spread, b = (share(id + 1) - 0.5) * spread; k.put(name, from[0] + (to[0] - from[0]) * u + a, from[1] + (to[1] - from[1]) * u + high * 4 * u * (1 - u), from[2] + (to[2] - from[2]) * u + b, { turn, lean: atan2(to[1] - from[1] + high * 4 * (1 - 2 * u), far), room: 1, fine: 60 }); } },
    /** Grass, stones and lost things strewn over the ground round a place, but not within `clear` ([x, z, how far]), where the reader stands. */
    strew(name, n, [x, z], wide, seed = 1, more = {}) { const [cx, cz, open] = more.clear ?? [0, 0, 0]; for (let i = 0; i < n; i++) { const a = share(seed + i * 1.9) * 6.283, r = wide * Math.sqrt(share(seed * 2.3 + i * 3.1)); if (hypot(x + cos(a) * r - cx, z + sin(a) * r - cz) < open) continue; k.put(name, x + cos(a) * r, more.y ?? 0, z + sin(a) * r, { turn: share(i + seed) * 6.28, size: (more.size ?? 1) * (0.75 + 0.5 * share(i * 7.7 + seed)), roll: more.roll ? (share(i * 5.1) - 0.5) * more.roll : 0, lean: more.lean ? (share(i * 9.1) - 0.5) * more.lean : 0, tint: more.tints ? more.tints[i % more.tints.length] : WHITE, room: 0.8, fine: more.fine ?? 18 }); } },
    birds(x, y, z, n, wide, seed = 1) { for (let i = 0; i < n; i++) { const r = wide * (0.5 + share(seed + i)), a = k.clock * (0.16 + 0.05 * share(i + 3)) + i * 1.7; k.put('bird', x + cos(a) * r, y + share(i * 7 + seed) * wide * 0.4, z + sin(a) * r, { size: 1.1, turn: facing(-sin(a), cos(a)), roll: -0.3, room: 1.5 }); } },
  };
  return k;
}

/** A moment's stage and what its kit is told, for engine/ahead.js to look through before the reader gets there. */
export function picture(t, eye) { const { stage } = stageAt(t); return { stage, now: { t, clock: t, eye, wind: lightAt(stage, t).wind } }; }

export function create(canvas) {
  const shop = studio(canvas, { carve, carved: CARVED, shape: prop }); if (!shop) return null;
  const { gl, small, program, texture, bind, send, put, near } = shop;
  const sky = program(P.SKY_V, P.SKY_F), things = program(P.PROP_V, P.PROP_F), men = program(P.manV(false), P.MAN_F), riders = program(P.manV(true), P.MAN_F), ink = program(P.INK_V, P.INK_F); if (![sky, things, men, riders, ink].every(Boolean)) return null;
  const dyes = dyeTable(), dye = texture(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, dyes.wide, dyes.tall, 0, gl.RGBA, gl.UNSIGNED_BYTE, dyes.data);
  const poses = new Float32Array(POSES.length * 20); POSES.forEach((q, i) => poses.set([...q.fL, q.lean, ...q.fR, q.drop, ...q.hL, q.nod, ...q.hR, q.twist, ...q.w, 0], i * 20));
  const still = matchMedia('(prefers-reduced-motion: reduce)'), k = kit({ near, put, send, small }), at = {}, stone = small ? STONE.small : STONE.large, crowd = [men, riders]; let shown = null, wiped = -1, sheet = null;

  function draw({ t, clock, viewProj, eye, gap }) {
    if (gl.isContextLost()) return; const { stage } = stageAt(t), { leg } = eyeAt(t, at), now = performance.now(), light = lightAt(stage, t), tall = room(canvas).tall || 340, dot = 0.5751 / tall; // the lens takes in 0.575 of a metre at a metre's distance
    // A new picture for each new place the reader is set down in.
    if (shown !== null && shown !== leg && !still.matches) { sheet = shop.keep(ink, (a) => { gl.uniform1f(a.uStone, stone); gl.uniform1f(a.uWipe, 1); bind(3, dye, a.uOld); }); wiped = now; } shown = leg;
    k.clear(tall, { t, clock, eye, wind: light.wind }); shop.start(viewProj, gap); stage.draw(k);
    const tell = (a) => { for (const n of ['uSun', 'uKey', 'uAmb', 'uZen', 'uMid', 'uHor', 'uFar']) if (a[n]) gl.uniform3fv(a[n], light[n]); gl.uniform1f(a.uClear, light.uClear); gl.uniform1f(a.uDust, light.uDust); gl.uniform1f(a.uClock, clock); gl.uniform1f(a.uDot, dot); gl.uniform1f(a.uStone, stone); if (a.uView) gl.uniformMatrix4fv(a.uView, false, viewProj); gl.uniform3fv(a.uEye, eye); };
    shop.lay(sky, (a) => { tell(a); gl.uniform4fv(a.uRiver, k.river); gl.uniform4fv(a.uRise, k.rise); gl.uniform4fv(a.uWorn, k.worn); gl.uniform1f(a.uCloud, stage.cloud ?? 1); gl.uniform1f(a.uHill, stage.hill ?? 1); gl.uniform1f(a.uGreen, stage.green ?? 0); gl.uniform1f(a.uCast, stage.cast ?? 0); gl.uniform3fv(a.uDisc, light.uDisc); });
    shop.hand(); for (const q of crowd) { gl.useProgram(q.p); tell(q.at); gl.uniform4fv(q.at.uPose, poses); bind(0, dye, q.at.uDye); } gl.useProgram(things.p); tell(things.at); gl.uniform2fv(things.at.uWind, light.wind);
    gl.colorMask(false, false, false, false); shop.everything(things, 0, WEIGHT, UNSHADED, (name) => name === 'rise'); gl.colorMask(true, true, true, true); // it hides what stands behind it, and is painted already
    shop.shadows(() => { shop.everything(things, 1, WEIGHT, UNSHADED); shop.everyone(crowd, 1); }); shop.everything(things, 0, WEIGHT, UNSHADED, (name) => name !== 'rise'); shop.everyone(crowd, 0, 0.95);
    const u = wiped < 0 ? 1 : min(1, (now - wiped) / 750); if (u >= 1) wiped = -1; else scene.onchange?.();
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shop.form); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D);
    shop.finish(ink, (a) => { gl.uniform1f(a.uStone, stone); gl.uniform1f(a.uWipe, smooth(u)); bind(3, u < 1 ? sheet : dye, a.uOld); });
  }
  shop.expect(toCome({ kit, small, until: DURATION, eyeAt, picture }));
  const scene = { draw, nameAt: (u, t) => stageAt(t).stage.names?.(t)[u.id] ?? null }; shop.onchange = () => scene.onchange?.();
  return scene;
}

