// Red Cliffs' art: one night and the grey morning after it, painted in the lacquer of the Han. The reader stands inside each
// picture: on the deck of Cao Cao's ship, among Zhou Yu's rowers, in the small boat behind the burning ones. Each picture
// (stages.js) is a small world of its own in metres. This file gives it what it needs to place ships, crews, lights, fire and
// smoke, lays the colours in order, and passes from one picture to the next. A frame depends only on the moment (t), the idle
// clock and which of the "what if" versions is on.
import { toCome } from '../engine/ahead.js';
import { FIGURE } from '../engine/bones.js';
import { clamp, fresh } from '../engine/pace.js';
import { grainFor, studio } from '../engine/studio.js';
import { smooth } from '../engine/timeline.js';
import { DURATION } from './battle.js';
import { BOATS, SAIL, SHIPS, SIDE, boat, sideAt } from './boats.js';
import { CARVED, LOOKS, ROW, TOOL, carve, dyeTable } from './crew.js';
import { MAN, POSES, moveMan, stroke } from './drill.js';
import * as L from './lacquer.js';
import { nightAt } from './night.js';
import { PROPS, prop } from './props.js';
import { paintScrolls } from './scrolls.js';
import { eyeAt, stageAt } from './stages.js';
import { room } from '../engine/room.js';

const { sin, cos, floor, max, min, sqrt, hypot, PI } = Math, WHITE = [1, 1, 1], HELD = Object.fromEntries(Object.entries(TOOL).map(([k, v]) => [v, k]));
export const lesson = { mode: null };
const HULL = new Set(BOATS), GROUND = new Set(['bank', 'marsh', 'cliff']), MADE = (name, near) => (HULL.has(name) ? boat(name, near) : prop(name, near));
const WEIGHT = { smoke: 0.45, fire: 0, spark: 0, splash: 0.4, mist: 0, bank: 0.3, marsh: 0.3, cliff: 0.9, hawser: 0.4, sedge: 0.3, lantern: 0.5 }, UNSHADED = new Set(['smoke', 'fire', 'spark', 'mist', 'splash', 'bank', 'marsh', 'cliff', 'lantern', 'arrow', 'crow'].flatMap((k) => [k, `${k}-`]));
const first = (name) => HULL.has(name) || GROUND.has(name); // what shadows fall on is laid down before them
const share = (n) => { const s = sin(n * 127.1) * 43758.5453; return s - floor(s); };

/**
 * What a picture is made with. It is told how to put a thing down (`put`), how to send a man (`send`) and how far off a place is
 * (`near`, 0 when it is out of the picture), so test/red-cliffs-stages.test.mjs can ask what is in a picture without drawing it.
 */
export function kit({ near, put, send, small }) {
  const one = new Float32Array(FIGURE), m = fresh(), hulls = new Float32Array(L.HULLS * 4), trails = new Float32Array(L.HULLS * 4), lamps = new Float32Array(L.LAMPS * 4), glows = new Float32Array(L.LAMPS * 4), lights = []; let hullsUsed = 0, tallness = 1;
  const keen = small ? 0.6 : 1; // how far off the fine cut of a thing is still used: nearer on a phone, where it is drawn smaller
  const k = {
    t: 0, clock: 0, eye: [0, 0, 0], mode: null, wind: [0, -1], share, hulls, trails, lamps, glows, lights,
    /** An empty picture: when it is, where the eye stands and how many dots tall the picture is. */
    clear(tall, more) { tallness = tall; hulls.fill(0); trails.fill(0); lights.length = 0; hullsUsed = 0; return Object.assign(k, more); },
    /** A thing at a place. `room` is how far it reaches, so that what is off to one side is left out. */
    put(name, x, y, z, { size = 1, turn = 0, lean = 0, roll = 0, tall = 1, tint = WHITE, spare = 0, room = 2, fine = 30 } = {}) { const w = GROUND.has(name) ? 1 : near(x, y, z, room * size); if (w) put(name, x, y, z, size, turn, lean, roll, tall, tint, spare, w < fine * keen * max(1, size * 0.5)); return w; },
    /** A light: how far it reaches, and how large a halo of gold dust it has (0 for none). The nearest and strongest eight count. */
    light(x, y, z, reach, halo = 0.2) { if (near(x, y, z, reach * 3)) lights.push([x, y, z, reach, halo, reach / (3 + hypot(x - k.eye[0], y - k.eye[1], z - k.eye[2]))]); },
    lantern(x, y, z, reach = 5, size = 1) { k.put('lantern', x, y, z, { size, turn: x, roll: 0.05 * sin(k.clock * 1.3 + x), room: 0.5, fine: 18 }); if (reach) k.light(x, y, z, reach, 0.16); },
    /**
     * A ship afloat, with whatever she carries. `side`: the colour of her side. `sail`: how full it is, or null. `furl`: her sail
     * is rolled on its yard. `oars`: how many a side are being pulled. `own`: the ship underfoot. `burn`: how much of her has burned.
     * Gives back her own frame, to put lights and people aboard her with.
     */
    ship(name, x, z, turn = 0, { side = SIDE.plain, sail = null, dye = SAIL.cao, furl = false, wide = 7, high = 8.6, oars = 0, wet = true, lamps: hung = 0, reach = 5, flags = 0, flag = side, hoist = 1, own = false, speed = 0, burn = 0, roll, lean = 0, y, fine, mast = SHIPS[name].mast, foam = true } = {}) {
      const q = SHIPS[name], s0 = x * 0.13 + z * 0.07, Y = y ?? (own ? 0 : 0.07 * sin(k.clock * 0.7 + s0)), R = roll ?? (own ? 0 : 0.018 * sin(k.clock * 0.55 + s0 * 3)), w = own ? 1 : near(x, 5, z, q.long * 0.6 + 4), c = cos(turn), s = sin(turn), at = (a, b, d) => [x + c * a - s * d, Y + b, z + s * a + c * d], P = (n, a, b, d, o = {}) => k.put(n, ...at(a, b, d), { ...o, turn: turn + (o.turn ?? 0) });
      const f = { name, x, z, y: Y, turn, w, at, put: P, deck: q.deck, light: (a, b, d, reach_, halo) => k.light(...at(a, b, d), reach_, halo), lantern: (a, b, d, reach_, size) => k.lantern(...at(a, b, d), reach_, size), fire: (a, b, d, ...o) => k.fire(...at(a, b, d), ...o),
        man(kind, which, who, b = q.deck, more) { const [X, , Z] = at(who.x, 0, who.z); return k.man(kind, which, { ...who, x: X, z: Z, yaw: (who.yaw ?? 0) + turn, next: who.next?.map(([T, job, look]) => [T, job, look === undefined ? look : look + turn]), path: who.path?.map(([T, a, d]) => { const p = at(a, 0, d); return [T, p[0], p[2]]; }) }, Y + b, more); } };
      if (!w) return f; put(name, x, Y, z, 1, turn, lean, R, 1, side, own ? 2 : burn, own || w < (fine ?? 46) * keen); if (foam && hullsUsed < L.HULLS && w < 260) { hulls.set([x, z, q.long / 2, q.half], hullsUsed * 4); trails.set([c, s, speed, 0], hullsUsed++ * 4); }
      const o = { lean, roll: R, spare: own ? 2 : burn, fine: 60 };
      if (mast) { const tall = high / 8.6; P('mast', 0, q.deck, mast, { ...o, tall: tall * 1.08, room: 11 }); const over = q.deck + high * 1.02, foot = q.deck + 1.7, top = foot + (over - foot) * hoist; if (sail !== null) P('sail', 0, foot, mast - 0.22, { size: wide, tall: (top - foot) / wide, tint: dye, spare: sail, room: 1.2, fine: 12, lean }); else if (furl) P('furled', 0, top - 0.6, mast - 0.3, { size: wide * 0.95, tint: dye.map((v) => v * 0.8), room: 0.8, fine: 8, lean, roll: R + 0.03 }); }
      if (oars) for (const v of [-1, 1]) for (let i = 0; i < oars; i++) { const d = (i - (oars - 1) / 2) * 1.35 + 0.3, u = d / (q.long / 2), { w: b, y: h } = sideAt(q, u), t = stroke(k.clock, i), swing = (t.back - 0.5) * -0.55; P('oar', v * (b - 0.02), h - 0.24, d, { turn: (v > 0 ? 0 : PI) + v * swing, roll: -0.16 - 0.17 * (wet ? t.wet : 0.2), room: 3, fine: 16, spare: own ? 2 : 0 }); }
      const spots = [[0, q.free + 2.0, -q.long * 0.42], [0, q.free + 2.4, q.long * 0.43], [-q.half, q.free + 1.5, 0], [q.half, q.free + 1.5, 0]]; for (let i = 0; i < hung; i++) { const [a, b, d] = spots[i % 4]; if (i < 2) P('post', 0, q.free + 0.2, d + (i ? -0.4 : 0.4), { tall: i ? 1.1 : 0.95, turn: i ? PI : 0 }); k.lantern(...at(a, b, d), reach, 1.25); }
      for (let i = 0; i < flags; i++) { const d = [q.long * 0.36, -q.long * 0.34, 2][i % 3], a = [0.9, -0.9, q.half][i % 3]; P('pole', a, q.free, d, { ...o }); P('banner', a, q.free + 3.8, d, { size: 1.25, tint: flag, room: 2.4, spare: own ? 2 : 0 }); }
      return f;
    },
    /** A man. `who` has a place, a job (drill.js) and a number of his own; `y` is what he stands on. */
    man(kind, which, who, y = 0, { size = 1, shown = 1, grime = 0.10, light = 1 } = {}) {
      const looks = LOOKS[kind], look = Math.abs(which) % looks.length, l = looks[look], rides = who.rides || who.led, high = rides ? 1.3 : 0.9; if (!near(who.path ? 0 : who.x, y + high, who.path ? 0 : who.z, who.path ? 400 : 1.6)) return 0; moveMan(who, k.t, k.clock, m); const w = near(m.x, y + high, m.z, rides ? 2.2 : 1.4); if (!w || w < 1.6) return 0; shown *= m.shown; if (shown < 0.02) return 0;
      const g = grainFor((1.76 * tallness * (small ? 1.15 : 1.35)) / w), d = one, shade = w < 60, sharp = w < 26, rig = rides ? 1 : 0;
      d.fill(0); d[0] = m.x; d[1] = y; d[2] = m.z; d[3] = MAN * size * (0.96 + 0.08 * who.seed); d[4] = m.yaw; d[5] = m.tilt; d[7] = m.sunk + (who.sunk ?? 0); d[8] = m.a; d[9] = m.b; d[10] = m.k; d[11] = m.c; d[12] = m.w; d[13] = m.phase; d[14] = m.stride; d[15] = who.seed; d[16] = ROW[kind] + look; d[17] = m.tool; d[18] = who.grime ?? grime; d[19] = m.faded; d[20] = light * (0.95 + 0.1 * share(who.seed * 91)); d[21] = shown; d[22] = m.turn; d[24] = m.neck; d[25] = who.led ? 0 : 1;
      if (rig) { d[22] = 0.12 * sin(k.clock * 0.5 + who.seed * 30); send('horse', 1, g, d, shade); send('tack', 1, g, d, false); if (who.led) return w; d[22] = m.turn; }
      send(l.body, rig, g, d, shade); send(`${l.head}Head`, rig, g, d, sharp); if (l.over) send(l.over, rig, g, d, false); if (m.tool) { send(HELD[m.tool], rig, g, d, sharp); if (m.tool === TOOL.torch) { const A = POSES[m.a], B = POSES[m.b], tip = [0, 1, 2].map((i) => (A.hR[i] + (B.hR[i] - A.hR[i]) * m.k + (A.w[i] + (B.w[i] - A.w[i]) * m.k) * 34) * MAN), u = tip[1], c = cos(m.yaw), s = sin(m.yaw); k.put('fire', m.x - c * tip[0] + s * tip[2], y + u - 0.10, m.z - s * tip[0] - c * tip[2], { size: 0.42, tall: 1.35, turn: who.seed, room: 1.6 }); k.light(m.x - c * tip[0] + s * tip[2], y + u + 0.2, m.z - s * tip[0] - c * tip[2], 5.5, 0.22); } } return w;
    },
    /** Men in a line, each doing the same job in his own time. */
    line(kind, n, [x0, z0], [x1, z1], yaw, job, y, seed = 1, more = {}, look = {}) { for (let i = 0; i < n; i++) { const s = share(seed * 13.7 + i * 3.1), u = n > 1 ? i / (n - 1) : 0, spread = more.tidy ? 0 : 1; k.man(kind, i + floor(seed), { x: x0 + (x1 - x0) * u + (s - 0.5) * 0.4 * spread, z: z0 + (z1 - z0) * u + (share(seed + i) - 0.5) * 0.5 * spread, yaw: yaw + (s - 0.5) * 0.4 * spread, job, seed: s, late: i, ...more }, y, look); } },
    /** Rowers of an open ship on their benches, facing aft, in time with her oars. */
    rowers(f, kind, oars, seed = 1) { const q = SHIPS[f.name]; for (const v of [-1, 1]) for (let i = 0; i < oars; i++) { const d = (i - (oars - 1) / 2) * 1.35, b = sideAt(q, d / (q.long / 2)).w; f.man(kind, i + (v > 0 ? 2 : 0) + seed, { x: v * (b - 1.02), z: d - 0.12, yaw: PI, job: 'row', seed: share(i * 7.7 + v + seed), late: i }, q.deck); } },
    /** Fire standing on a spot: `size` is how tall. It lights what is round it. */
    fire(x, y, z, size = 1, n = 1, spread = 1, reach = size * 5) { for (let i = 0; i < n; i++) { const a = i * 2.4 + x, r = spread * sqrt((i + (n > 1 ? 0.5 : 0)) / n); k.put('fire', x + cos(a) * r, y - 0.05 - 0.05 * size, z + sin(a) * r, { size: size * (0.55 + 0.55 * share(i + x)), turn: i, room: 1.4, fine: 16 }); } if (reach) k.light(x, y + size * 0.6, z, reach, size * 0.13); },
    /** Sparks that go up from a spot and away down the wind. */
    sparks(x, y, z, { n = 24, rise = 14, drift = 14, spread = 2, size = 0.09, rate = 0.22, seed = 1 } = {}) { for (let i = 0; i < n * (small ? 0.6 : 1); i++) { const c = k.clock * rate * (0.7 + 0.6 * share(i + seed)) + share(i * 3.1 + seed), u = c - floor(c), id = i * 7 + floor(c) * 13 + seed, a = share(id) * 6.28, r = share(id + 1) * spread, sway = sin(k.clock * 2 + i) * u; k.put('spark', x + cos(a) * r + k.wind[0] * drift * u * u + sway, y + rise * u ** 0.8 * (0.5 + share(id + 2)), z + sin(a) * r + k.wind[1] * drift * u * u + sway * 0.6, { size: size * (1.15 - u) * (0.6 + 0.8 * share(id + 4)), room: 1 }); } },
    /** Smoke that keeps rising from one spot: `from` and `to` its size where it leaves and where it goes, `rise` how high, `drift` how far the wind takes it. */
    smoke(x, y, z, { from = 0.8, to = 6, rise = 26, drift = 26, n = 16, rate = 0.05, colour = [0.16, 0.12, 0.11], seed = 1, thick = 1 } = {}) {
      for (let i = 0; i < n; i++) { const c = k.clock * rate + i / n, u = c - floor(c), id = seed * 31 + i * 7 + floor(c) * 13; if (share(id + 9) > thick) continue; const size = from + (to - from) * u ** 0.8, v = u ** 1.4, X = x + k.wind[0] * drift * v + (share(id) - 0.5) * size * 0.9, Y = y + rise * u ** 0.85, Z = z + k.wind[1] * drift * v + (share(id + 5) - 0.5) * size * 0.9, tone = 0.8 + 0.5 * share(id + 2), w = near(X, Y, Z, 1.4 * size); if (w) put('smoke', X, Y, Z, size, share(id) * 6.3, 0, share(id + 3) * 6, 0.85, colour.map((q) => q * tone), clamp(u * 1.35 - 0.36), w < size * 16 * keen); }
    },
    splash(x, z, age, tall = 2, y = 0) { if (age <= 0 || age >= 1) return; k.put('splash', x, y - 0.1, z, { size: tall, turn: x, spare: age, room: 1, fine: 60 / tall }); },
    /** Arrows in the air from one place to another, one every `gap` seconds of the idle clock. */
    volley(from, to, n, { high = 2, spread = 2, rate = 0.8, seed = 1 } = {}) { const long = hypot(to[0] - from[0], to[2] - from[2]), turn = Math.atan2(to[0] - from[0], -(to[2] - from[2])); for (let i = 0; i < n; i++) { const c = k.clock * rate + share(i * 3.7 + seed) * 2, u = (c / 2 - floor(c / 2)) * 2.6; if (u > 1) continue; const id = i * 5 + floor(c / 2) * 11 + seed, a = (share(id) - 0.5) * spread, b = (share(id + 1) - 0.5) * spread; k.put('arrow', from[0] + (to[0] - from[0]) * u + a, from[1] + (to[1] - from[1]) * u + high * 4 * u * (1 - u) + b * 0.4, from[2] + (to[2] - from[2]) * u + b, { size: 1.05, turn, lean: Math.atan2(to[1] - from[1] + high * 4 * (1 - 2 * u), long), room: 1, fine: 60 }); } },
    mist(x, y, z, size, turn = 0, thick = 0.8, tall = 0.16) { k.put('mist', x, y, z, { size, turn, tall, spare: thick, room: 1 }); },
    /** The strongest eight lights go to the card, with where each stands in the picture. */
    kindle(view) {
      lights.sort((a, b) => b[5] - a[5]); lamps.fill(0); glows.fill(0);
      for (let i = 0; i < min(L.LAMPS, lights.length); i++) { const [x, y, z, reach, halo] = lights[i]; lamps.set([x, y, z, reach], i * 4); if (!halo) continue; const w = view[3] * x + view[7] * y + view[11] * z + view[15]; if (w < 1) continue; const near_ = clamp((w - 2.5) / 3), R = min(0.30, (reach * halo) / (0.575 * w)) * near_; if (R > 0.004) glows.set([((view[0] * x + view[4] * y + view[8] * z + view[12]) / w) * 0.5 + 0.5, ((view[1] * x + view[5] * y + view[9] * z + view[13]) / w) * 0.5 + 0.5, R, w], i * 4); }
    },
  };
  return k;
}

/** A moment's stage and what its kit is told, for engine/ahead.js to look through before the reader gets there. */
export function picture(t, eye) { const { stage } = stageAt(t); return { stage, now: { t, clock: t, eye, mode: null, wind: nightAt(stage, t, null).wind } }; }

export function create(canvas) {
  const shop = studio(canvas, { carve, carved: CARVED, shape: MADE }); if (!shop) return null;
  const { gl, small, program, texture, painted, bind, send, put, near } = shop;
  const sky = program(L.SKY_V, L.SKY_F), things = program(L.PROP_V, L.PROP_F), men = program(L.manV(false), L.MAN_F), riders = program(L.manV(true), L.MAN_F), ink = program(L.INK_V, L.INK_F(small ? 14 : 22)); if (![sky, things, men, riders, ink].every(Boolean)) return null;
  const scrolls = painted(paintScrolls(small ? 0.5 : 1), false, gl.REPEAT), dyes = dyeTable(), dye = texture(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, dyes.wide, dyes.tall, 0, gl.RGBA, gl.UNSIGNED_BYTE, dyes.data);
  const poses = new Float32Array(POSES.length * 20); POSES.forEach((q, i) => poses.set([...q.fL, q.lean, ...q.fR, q.drop, ...q.hL, q.nod, ...q.hR, q.twist, ...q.w, 0], i * 20));
  const still = matchMedia('(prefers-reduced-motion: reduce)'), k = kit({ near, put, send, small }), at = {}; let shown = null, wiped = -1, sheet = null;

  function draw({ t, clock, viewProj, eye, gap }) {
    if (gl.isContextLost()) return; const { stage } = stageAt(t), { leg } = eyeAt(t, at), now = performance.now(), sight = nightAt(stage, t, lesson.mode);
    const ray = (at_, i, name) => { const v = [viewProj[i], viewProj[i + 4], viewProj[i + 8]], q = i === 3 ? 1 : v[0] ** 2 + v[1] ** 2 + v[2] ** 2; gl.uniform3f(at_[name], v[0] / q, v[1] / q, v[2] / q); };
    const pen = (a) => { for (const n of ['uZen', 'uMid', 'uHor', 'uFar']) if (a[n]) gl.uniform3fv(a[n], sight[n]); gl.uniform1f(a.uDay, sight.uDay); gl.uniform4fv(a.uBlaze, sight.uBlaze); gl.uniform4fv(a.uGlow, k.glows); gl.uniformMatrix4fv(a.uView, false, viewProj); gl.uniform3fv(a.uEye, eye); gl.uniform1f(a.uClock, clock); gl.uniform1f(a.uStill, stage.still ?? 0); ray(a, 0, 'uRayX'); ray(a, 1, 'uRayY'); ray(a, 3, 'uRayZ'); };
    // A new picture for each new place the reader is set down in.
    if (shown !== null && shown !== leg && !still.matches) { sheet = shop.keep(ink, (a) => { pen(a); gl.uniform1f(a.uWipe, 1); bind(3, scrolls, a.uOld); }); wiped = now; } shown = leg;
    k.clear(room(canvas).tall || 340, { t, clock, eye, mode: lesson.mode, wind: sight.wind }); shop.start(viewProj, gap); stage.draw(k); k.kindle(viewProj);
    const tell = (a) => { for (const n of ['uSun', 'uKey', 'uAmb', 'uZen', 'uMid', 'uHor', 'uFar', 'uMoon', 'uMoonCol']) if (a[n]) gl.uniform3fv(a[n], sight[n]); for (const n of ['uClear', 'uMist', 'uDay']) gl.uniform1f(a[n], sight[n]); gl.uniform4fv(a.uBlaze, sight.uBlaze); gl.uniform4fv(a.uLamp, k.lamps); gl.uniform1f(a.uClock, clock); if (a.uView) gl.uniformMatrix4fv(a.uView, false, viewProj); gl.uniform3fv(a.uEye, eye); gl.uniform1f(a.uFloor, stage.floor ?? 1e5); gl.uniform4fv(a.uDeck, stage.deck ?? [-1e5, 1e5, -1e5, 1e5]); };
    shop.lay(sky, (a) => { tell(a); bind(0, scrolls, a.uClouds); gl.uniform2fv(a.uWay, stage.way ?? [0, 0]); gl.uniform1f(a.uCloud, stage.cloud ?? 1); gl.uniform1f(a.uHill, stage.hill ?? 1); gl.uniform4fv(a.uHull, k.hulls); gl.uniform4fv(a.uTrail, k.trails); });
    shop.hand(); for (const q of [men, riders]) { gl.useProgram(q.p); tell(q.at); gl.uniform4fv(q.at.uPose, poses); bind(0, dye, q.at.uDye); } gl.useProgram(things.p); tell(things.at); gl.uniform2fv(things.at.uWind, sight.wind);
    const crowd = [men, riders]; shop.everything(things, 0, WEIGHT, UNSHADED, first); shop.shadows(() => { shop.everything(things, 1, WEIGHT, UNSHADED); shop.everyone(crowd, 1); });
    shop.everything(things, 0, WEIGHT, UNSHADED, (name) => !first(name)); shop.everyone(crowd, 0, 0.9);
    const u = wiped < 0 ? 1 : min(1, (now - wiped) / 700); if (u >= 1) wiped = -1; else scene.onchange?.();
    shop.finish(ink, (a) => { pen(a); gl.uniform1f(a.uWipe, smooth(u)); bind(3, u < 1 ? sheet : scrolls, a.uOld); });
  }
  shop.expect(toCome({ kit, small, until: DURATION, eyeAt, picture }));
  const scene = { draw, nameAt: (u, t) => stageAt(t).stage.names?.(t, lesson.mode)[u.id] ?? null }; shop.onchange = () => scene.onchange?.();
  return scene;
}
