// Midway's art: a set of Japanese colour woodblock landscapes of the 1920s to 1940s, one for each part of the day, with the reader
// standing inside them. Each picture (stages.js) has its own small world in metres: a flight deck, a gun pit, the air beside a
// squadron. This file prints them: it hands each picture what it needs to place ships, aircraft, men, smoke and water, lays the
// blocks in order, and wipes from one sheet to the next. A frame depends only on the moment (t) and the idle clock.
import { toCome } from '../engine/ahead.js';
import { FIGURE } from '../engine/bones.js';
import { clamp, fresh, ramp } from '../engine/pace.js';
import { grainFor, studio } from '../engine/studio.js';
import { smooth } from '../engine/timeline.js';
import { DURATION, hourAt } from './battle.js';
import { paintClouds } from './clouds.js';
import { CARVED, LOOKS, ROW, TOOL, carve, dyeTable } from './crew.js';
import { inksAt, sunAt } from './day.js';
import { MAN, POSES, moveMan } from './drill.js';
import { PROPS, prop } from './props.js';
import { ESCORT, DECKS, SHIPS, ship } from './ships.js';
import { eyeAt, stageAt } from './stages.js';
import { PLANES, STANCE, plane } from './wings.js';
import * as W from './woodblock.js';
import { room } from '../engine/room.js';

const { sin, cos, floor, max, min, sqrt } = Math, WHITE = [1, 1, 1], HELD = Object.fromEntries(Object.entries(TOOL).map(([k, v]) => [v, k]));
const FLYERS = new Set(PLANES), HULL = new Set(SHIPS), GROUND = new Set(['ground', 'sidedeck']), MADE = (name, near) => (FLYERS.has(name) ? plane(name, near) : HULL.has(name) ? ship(name, near) : prop(name, near));
const WEIGHT = { smoke: 0.55, cloud: 0.2, fire: 0.4, splash: 0.6, streak: 0.1, wake: 0, ground: 0.3, hangar: 0.8 }, UNSHADED = new Set(['smoke', 'cloud', 'fire', 'splash', 'streak', 'wake', 'ground', 'sidedeck', 'flash', 'hole', 'well'].flatMap((k) => [k, `${k}-`]));
const first = (name) => HULL.has(name) || GROUND.has(name); // what shadows fall on is laid down before them
/** The unit bands Japan's four carriers painted round the tail: red for the First Division, blue for the Second. */
export const BANDS = { akagi: [0.78, 0.14, 0.12], kaga: [0.78, 0.14, 0.12], soryu: [0.18, 0.36, 0.66], hiryu: [0.18, 0.36, 0.66], none: [0.72, 0.74, 0.70] };
const share = (n) => { const s = sin(n * 127.1) * 43758.5453; return s - floor(s); };

/**
 * What a picture is made with. It is told how to put a thing down (`put`), how to send a man (`send`) and how far off a place is
 * (`near`, 0 when it is out of the picture), so test/midway-stages.test.mjs can ask what is in a picture without drawing it.
 */
export function kit({ near, put, send, small }) {
  const one = new Float32Array(FIGURE), m = fresh(), hulls = new Float32Array(W.HULLS * 4), trails = new Float32Array(W.HULLS * 4), lamps = new Float32Array(W.LAMPS * 4); let hullsUsed = 0, lampsUsed = 0, tallness = 1;
  const keen = small ? 0.55 : 1; // how far off the fine cut of a thing is still used: nearer on a phone, where it is drawn smaller
  const k = {
    t: 0, clock: 0, eye: [0, 0, 0], hour: 0, share, hulls, trails, lamps,
    /** An empty picture: when it is, where the eye stands and how many dots tall the picture is. */
    clear(tall, more) { tallness = tall; hulls.fill(0); lamps.fill(0); hullsUsed = lampsUsed = 0; return Object.assign(k, more); },
    /** A thing at a place. `room` is how far it reaches, so that what is off to one side is left out. */
    put(name, x, y, z, { size = 1, turn = 0, lean = 0, roll = 0, tall = 1, tint = WHITE, spare = 0, room = 2, fine = 45 } = {}) { const w = GROUND.has(name) ? 1 : near(x, y, z, room * size); if (w) put(name, x, y, z, size, turn, lean, roll, tall, tint, spare, w < fine * keen * max(1, size * 0.5)); return w; },
    /** A ship afloat, with the white water she throws. `own`: the one underfoot, whose island throws a shadow on her deck. */
    ship(name, x, z, turn = 0, { roll = 0, lean = 0, y = 0, own = false, speed = 0.8, glare = 0, foam = true } = {}) {
      const q = DECKS[name] ?? ESCORT[name], w = own || near(x, 12, z, q.long * 0.55); if (!w) return; put(name, x, y, z, 1, turn, lean, roll, 1, WHITE, own ? 2 : 0, own || w < 420);
      if (foam && hullsUsed < W.HULLS) { hulls.set([x, z, q.long / 2, q.beam], hullsUsed * 4); trails.set([cos(turn), sin(turn), speed, glare], hullsUsed++ * 4); }
    },
    /** An aircraft. `spin`: how fast its propeller turns, 0 to 1. `down`: standing on its wheels, at y. */
    plane(name, x, y, z, turn = 0, { up = 0, roll = 0, spin = 1, down = false, tint = BANDS.none } = {}) { const w = near(x, y + 1, z, 9); if (w) put(name, x, y + (down ? STANCE.up : 0), z, 1, turn, down ? STANCE.tip * (1 - up) : up, roll, down || name === 'jake' ? 11 : 10, tint, spin, w < 70); return w; },
    /** A man. `who` has a place, a job (drill.js) and a number of his own; `y` is what he stands on, `tilt` the slope of it. */
    man(kind, which, who, y = 0, { size = 1, shown = 1 } = {}) {
      const look = Math.abs(which);
      const w0 = near(who.path ? 0 : who.x, y + 0.9, who.path ? 0 : who.z, who.path ? 400 : 1.5); if (!w0) return; moveMan(who, k.t, k.clock, m); const w = near(m.x, y + 0.9, m.z, 1.4); if (!w || w < 2.4) return; shown *= m.shown; if (shown < 0.02) return;
      const g = grainFor((1.76 * tallness * (small ? 1.2 : 1.45)) / w), l = LOOKS[kind][look % LOOKS[kind].length], d = one, shade = w < 90, sharp = w < 30;
      d.fill(0); d[0] = m.x; d[1] = y; d[2] = m.z; d[3] = MAN * size * (0.96 + 0.08 * who.seed); d[4] = m.yaw; d[5] = m.tilt; d[7] = m.sunk; d[8] = m.a; d[9] = m.b; d[10] = m.k; d[11] = m.c; d[12] = m.w; d[13] = m.phase; d[14] = m.stride; d[15] = who.seed; d[16] = ROW[kind] + (look % LOOKS[kind].length); d[17] = m.tool; d[18] = who.grime ?? 0.12; d[19] = m.faded; d[20] = 0.95 + 0.1 * share(who.seed * 91); d[21] = shown; d[22] = m.turn;
      send(l.body, 0, g, d, shade); const bare = m.tool === TOOL.cap; send(bare ? 'bareHead' : `${l.head}Head`, 0, g, d, sharp); if (l.vest) send('vest', 0, g, d, false); if (m.tool) send(HELD[m.tool], 0, g, d, sharp);
    },
    /** Men in a line, each doing the same job in his own time. */
    line(kind, n, [x0, z0], [x1, z1], yaw, job, y, seed = 1, more = {}) { for (let i = 0; i < n; i++) { const s = share(seed * 13.7 + i * 3.1), u = n > 1 ? i / (n - 1) : 0; k.man(kind, i + floor(seed), { x: x0 + (x1 - x0) * u + (s - 0.5) * 0.5, z: z0 + (z1 - z0) * u + (share(seed + i) - 0.5) * 0.6, yaw: yaw + (s - 0.5) * 0.5, job, seed: s, ...more, next: more.next?.map(([at, then]) => [at + 0.4 * s, then]) }, y); } },
    fire(x, y, z, size = 1, n = 1, spread = 1) { for (let i = 0; i < n; i++) { const a = i * 2.4, r = spread * sqrt(i / n); k.put('fire', x + cos(a) * r, y - 0.1, z + sin(a) * r, { size: size * (0.75 + 0.5 * share(i + x)), turn: i, room: 1.4 }); } },
    /** Smoke that keeps rising from one spot: `size` where it leaves and where it goes, `rise` how high, `drift` how far the wind takes it. */
    smoke(x, y, z, { from = 1.5, to = 9, rise = 60, drift = [30, 10], n = 22, rate = 0.05, colour = [0.24, 0.22, 0.26], seed = 1, thick = 1 } = {}) {
      for (let i = 0; i < n; i++) { const c = k.clock * rate + i / n, u = c - floor(c), id = seed * 31 + i * 7 + floor(c) * 13, size = from + (to - from) * u ** 0.8, sway = (share(id) - 0.5) * size * 0.9, v = u ** 1.5; const X = x + drift[0] * v + sway, Y = y + rise * u ** 0.85, Z = z + drift[1] * v + (share(id + 5) - 0.5) * size * 0.9; if (share(id + 9) > thick) continue; const tone = 0.85 + 0.4 * share(id + 2), w = near(X, Y, Z, 1.4 * size); if (w) put('smoke', X, Y, Z, size, share(id) * 6.3, 0, share(id + 3) * 6, 0.85, colour.map((v2) => v2 * tone), clamp(u * 1.35 - 0.36), w < size * 24 * keen); }
    },
    /** One burst that hangs and thins: a shell going off in the air, or the smoke of a bomb. */
    puff(x, y, z, age, long, size, colour, seed = 1) { if (age < 0 || age > long) return; const u = age / long, w = near(x, y, z, size * 2); if (w) put('smoke', x + u * 2, y + u * size * 0.6, z, size * (0.35 + 0.65 * (1 - Math.exp(-age * 4))), seed * 3, 0, seed, 0.9, colour, clamp(u * 1.3 - 0.3), w < size * 24 * keen); },
    /** Shells bursting over a stretch of sky, from the first second to the last. `box`: x0, x1, y0, y1, z0, z1. */
    flak(from, to, rate, box, size = 3) { const n = floor(k.t * rate); for (let i = n; i > n - 5 * rate && i >= 0; i--) { const at = i / rate; if (at < from || at > to) continue; const age = k.t - at, x = box[0] + (box[1] - box[0]) * share(i * 1.7), y = box[2] + (box[3] - box[2]) * share(i * 2.9 + 1), z = box[4] + (box[5] - box[4]) * share(i * 4.3 + 2); if (age < 0.09) k.put('flash', x, y, z, { size: size * 0.7, room: 1 }); k.puff(x, y, z, age, 5, size, [0.20, 0.19, 0.23], i); } },
    splash(x, z, age, tall = 30, y = 0) { if (age <= 0 || age >= 1) return; k.put('splash', x, y - 0.2, z, { size: tall, turn: x, spare: age, room: 1, fine: 440 / tall }); },
    streaks(x, y, z, turn, up, reach, seed = 0, rate = 9) { for (let i = 0; i < 4; i++) { const c = k.clock * rate / 4 + i / 4 + seed, u = c - floor(c), d = u * reach + 2; k.put('streak', x + sin(turn) * cos(up) * d, y + sin(up) * d, z - cos(turn) * cos(up) * d, { size: 9, turn, lean: up, room: 1 }); } },
    lamp(x, y, z, strength) { if (lampsUsed < W.LAMPS) lamps.set([x, y, z, strength], lampsUsed++ * 4); },
  };
  return k;
}

/** A moment's stage and what its kit is told, for engine/ahead.js to look through before the reader gets there. */
export function picture(t, eye) { const { stage } = stageAt(t); return { stage, now: { t, clock: t, eye, hour: hourAt(t), inside: stage.indoors?.(eye) ? 1 : 0, on: stage.on } }; }

export function create(canvas) {
  const shop = studio(canvas, { carve, carved: CARVED, shape: MADE }); if (!shop) return null;
  const { gl, small, program, texture, painted, bind, send, put, near } = shop;
  const sky = program(W.SKY_V, W.SKY_F), things = program(W.PROP_V, W.PROP_F), men = program(W.MAN_V, W.MAN_F), ink = program(W.INK_V, W.INK_F); if (![sky, things, men, ink].every(Boolean)) return null;
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const clouds = painted(paintClouds(small ? 0.5 : 1), false, gl.REPEAT); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const dyes = dyeTable(), dye = texture(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, dyes.wide, dyes.tall, 0, gl.RGBA, gl.UNSIGNED_BYTE, dyes.data);
  const poses = new Float32Array(POSES.length * 20); POSES.forEach((q, i) => poses.set([...q.fL, q.lean, ...q.fR, q.drop, ...q.hL, q.nod, ...q.hR, q.twist, ...q.w, 0], i * 20));
  const still = matchMedia('(prefers-reduced-motion: reduce)'), k = kit({ near, put, send, small }), { hulls, trails, lamps } = k;

  // ---- One frame ----
  const at = {}; let shown = null, wiped = -1, sheet = null;
  function draw({ t, clock, viewProj, eye, gap }) {
    if (gl.isContextLost()) return; const { stage } = stageAt(t), { leg } = eyeAt(t, at), now = performance.now();
    // A new sheet for a new picture, and for each new place the reader is set down in within one.
    if (shown !== null && shown !== leg && !still.matches) { sheet = shop.keep(ink, (at) => { gl.uniform1f(at.uWipe, 1); bind(3, clouds, at.uOld); }); wiped = now; } shown = leg;
    const h = hourAt(t), inks = inksAt(stage.hour ? stage.hour(h) : h), sun = stage.indoors?.(eye) ? [0.16, 0.97, 0.18] : sunAt(stage.hour ? stage.hour(h) : h, stage.turn), inside = stage.indoors?.(eye) ? 1 : 0;
    k.clear(room(canvas).tall || 340, { t, clock, eye, hour: h, inside, on: stage.on }); shop.start(viewProj, gap); stage.draw(k);
    const day = (at) => { gl.uniform3fv(at.uSun, sun); for (const [name, n] of [['uZen', 'zen'], ['uMid', 'mid'], ['uHor', 'hor'], ['uDeep', 'deep'], ['uSea', 'sea'], ['uFar', 'far'], ['uFoam', 'foam'], ['uSunCol', 'sun'], ['uShade', 'shade'], ['uLight', 'light']]) if (at[name]) gl.uniform3fv(at[name], inks[n]); if (at.uLamp) gl.uniform4fv(at.uLamp, lamps); gl.uniform1f(at.uIn, inside); gl.uniform1f(at.uNight, ramp(h, 19, 20.4) + 0.7 * (1 - ramp(h, 4.6, 5.0))); gl.uniform1f(at.uClear, stage.clear ?? 320); if (at.uView) gl.uniformMatrix4fv(at.uView, false, viewProj); gl.uniform3fv(at.uEye, eye); gl.uniform1f(at.uClock, clock); gl.uniform1f(at.uFloor, stage.floor ?? 1e5); gl.uniform4fv(at.uDeck, stage.deck ?? [-1e5, 1e5, -1e5, 1e5]); };
    shop.lay(sky, (at) => { day(at); bind(0, clouds, at.uClouds); gl.uniform2fv(at.uWay, stage.way ?? [0, 0]); gl.uniform1f(at.uCloud, stage.cloud ?? 1); gl.uniform1f(at.uShoal, stage.shoal ?? 0); gl.uniform4fv(at.uHull, hulls); gl.uniform4fv(at.uTrail, trails); });
    shop.hand(); gl.useProgram(men.p); day(men.at); gl.uniform4fv(men.at.uPose, poses); bind(0, dye, men.at.uDye); gl.useProgram(things.p); day(things.at);
    shop.everything(things, 0, WEIGHT, UNSHADED, first);
    shop.shadows(() => { shop.everything(things, 1, WEIGHT, UNSHADED); shop.everyone([men], 1); });
    shop.everything(things, 0, WEIGHT, UNSHADED, (name) => !first(name)); shop.everyone([men], 0, 0.85);
    // The panes of the cockpits are a wash over whoever sits behind them.
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]); shop.everything(things, -1, WEIGHT, UNSHADED, (name, nearly) => nearly && FLYERS.has(name)); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.depthMask(true); gl.disable(gl.BLEND);
    const u = wiped < 0 ? 1 : min(1, (now - wiped) / 620); if (u >= 1) wiped = -1; else scene.onchange?.();
    shop.finish(ink, (at) => { gl.uniform1f(at.uWipe, smooth(u)); if (u < 1) bind(3, sheet, at.uOld); else bind(3, clouds, at.uOld); });
  }
  shop.expect(toCome({ kit, small, until: DURATION, eyeAt, picture }));
  const scene = { draw, nameAt: (u, t) => stageAt(t).stage.names?.(t)[u.id] ?? null }; shop.onchange = () => scene.onchange?.();
  return scene;
}
