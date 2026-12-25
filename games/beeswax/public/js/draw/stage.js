// Puts one night on screen: the camera, who stands where, the shine creeping over each tile, light and sparkle.
// It only ever reads the state of the night, so a phone that is sent the state by another phone can draw it too.
import { place, bones, sweep, doorOpen, tiltAt, DOOR, HARMLESS } from '../core/step.js';
import { WALL, RIGHT } from '../core/floor.js';
import { painter } from './paint.js';
import { mat, hex } from './form.js';
import { LOOKS } from './looks.js';
import { makeRoom, lightOf, TOP } from './room.js';
import * as people from './people.js';

const { mul, move, size, turnX, turnY, turnZ, chain } = mat;
const PITCH = 1.02, LENS = 1 / Math.tan(0.21);
const BIG = 1.24; // people are drawn a little larger than life, so they read on a phone
const SWAP = [1, 0, 3, 2], YAW = [Math.PI / 2, 0, -Math.PI / 2, Math.PI];
const near = (a, b, k) => a + (b - a) * k;

export function makeStage(canvas, { calm = false } = {}) {
  const gfx = painter(canvas); if (!gfx) return null;
  const cast = people.cast((f) => gfx.keep(f)), T = cast.things;
  let f = null, g = null, look = LOOKS.green, room = null, swap = false, eye = mat.one(), at = [0, 0, 0], zoom = 1, box = null, wide = 1, high = 1;
  let shine = null, wipe = null, was = null, now = null, way = null, bright = 1, sparks = [], ring = [0, 0, 0, 0], last = null, whaleTurn = 0, fall = new Map(), tail = 0;
  const feel = new Map(); // how far each one has walked, and the way it is turning

  // where a spot on the plan is in the room, and which way a plan direction points
  const spot = (x, y) => (swap ? [y + .5, x + .5] : [x + .5, y + .5]);
  const facing = (d) => YAW[swap ? SWAP[d] : d];
  const cellAt = (i) => spot(i % f.w, Math.floor(i / f.w));

  function build() {
    room?.drop();
    g = { w: swap ? f.h : f.w, h: swap ? f.w : f.h, at: (x, y) => (swap ? f.cell[x * f.w + y] : f.cell[y * f.w + x]), box: ([a, b, c, d]) => (swap ? [b, a, d, c] : [a, b, c, d]) };
    look = LOOKS[f.look]; const [a, b, c] = look.stone.on;
    room = gfx.keep(makeRoom(f, g, look)); gfx.floor(g.w, g.h, { a, b, c, kind: look.stone.kind, seed: (f.id.length % 7) / 9 + .1 }, lightOf(f, g, look));
  }
  function camera() {
    const c = Math.cos(PITCH), s = Math.sin(PITCH), W = g.w, H = g.h, asp = wide / high, mid = [W / 2, 0, H / 2];
    const pts = []; const side = swap ? .72 : .45; for (const x of [side, W - side]) for (const p of [[TOP, .4], [TOP + 1.75, .1], [TOP, H - .35]]) pts.push([x, p[0], p[1]]); // the rim may run off the edges
    const make = (d) => {
      const e = [mid[0], s * d, mid[2] + c * d], view = new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); // looking down the slope
      const v = mul(view, move(-e[0], -e[1], -e[2])), n = Math.max(1, d - 18), z = d + 30, p = new Float32Array([LENS / asp, 0, 0, 0, 0, LENS, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]);
      return { m: mul(p, v), e };
    };
    const span = (m) => { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15], x = (m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, y = (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, x1, y0, y1]; };
    const L = box.left / wide * 2 - 1, R = 1 - box.right / wide * 2, B = box.bottom / high * 2 - 1, U = 1 - box.top / high * 2;
    let lo = 8, hi = 400; for (let k = 0; k < 26; k++) { const d = (lo + hi) / 2, q = span(make(d).m); if (q[1] - q[0] > R - L || q[3] - q[2] > U - B) lo = d; else hi = d; }
    const { m, e } = make(hi), q = span(m), ox = (L + R) / 2 - (q[0] + q[1]) / 2, slack = (U - B) - (q[3] - q[2]), oy = (B + U) / 2 - (q[2] + q[3]) / 2 + (swap ? slack * .32 : 0); // on an upright phone the thumbs get the space below
    eye = mul(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ox, oy, 0, 1]), m); at = e; zoom = LENS / 2;
  }

  // ---- polish: each tile remembers what it was, what it is turning into, and how far the wipe has got
  function floorShine(s, dt) {
    let moved = !last;
    for (const i of f.polish) {
      const to = s.shine[i] >= s.coats ? 1 : s.shine[i] ? .42 : 0;
      if (to !== now[i]) { was[i] = wipe[i] > .5 ? now[i] : was[i]; now[i] = to; wipe[i] = last ? 0 : 1; const c = s.cleaners.find((c) => c.at === i && c.d >= 0); way[i] = c ? c.d : way[i]; }
      if (wipe[i] < 1) { wipe[i] = Math.min(1, wipe[i] + dt * (now[i] > was[i] ? .085 : .05)); moved = true; }
    }
    if (!moved) return;
    for (const i of f.polish) { shine[i * 4] = Math.round(wipe[i] * 255); shine[i * 4 + 1] = way[i]; shine[i * 4 + 2] = Math.round(was[i] * 255); shine[i * 4 + 3] = Math.round(now[i] * 255); }
    gfx.shine(f.w, f.h, shine);
  }

  // ---- where someone is between two sixtieths, how far they have walked and which way they are turned
  function stand(e, before, part, key, dt) {
    const a = place(f, e), b = before ? place(f, before) : a, far = Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > .7, x = far ? a.x : near(b.x, a.x, part), y = far ? a.y : near(b.y, a.y, part), [X, Z] = spot(x, y), want = facing(e.face);
    let q = feel.get(key); if (!q) feel.set(key, q = { X, Z, walk: 0, yaw: want, v: 0, up: 0 });
    const gone = Math.hypot(X - q.X, Z - q.Z); if (gone < 1) q.walk += gone * 6.2;
    let turn = (want - q.yaw) % (Math.PI * 2); if (turn > Math.PI) turn -= Math.PI * 2; if (turn < -Math.PI) turn += Math.PI * 2; q.yaw += turn * Math.min(1, .28 * dt); q.v = near(q.v, dt ? gone / dt * 60 : 0, .2);
    q.X = X; q.Z = Z; q.x = x; q.y = y; q.m = chain(move(X, 0, Z), turnY(q.yaw), size(BIG)); return q;
  }
  const spray = (X, Y, Z, n, color, fast = 1, big = .16) => { if (calm) n = Math.ceil(n / 4); for (let k = 0; k < n && sparks.length < 260; k++) { const a = Math.random() * 6.28, v = (.4 + Math.random()) * .035 * fast; sparks.push({ x: X, y: Y, z: Z, vx: Math.cos(a) * v, vy: (.5 + Math.random()) * .035 * fast, vz: Math.sin(a) * v, t: 1, s: big * (.5 + Math.random()), c: color, d: .018 + Math.random() * .02 }); } };

  function happen(e, s) {
    if (!f) return;
    const c = e.at >= 0 ? cellAt(e.at) : s.cleaners[e.n] && feel.get(`c${e.n}`) ? [feel.get(`c${e.n}`).X, feel.get(`c${e.n}`).Z] : [g.w / 2, g.h / 2];
    if (e.k === 'polish' && s.shine[e.at] >= s.coats) spray(c[0], .06, c[1], 2, [.75, .85, .95], .5, .20);
    if (e.k === 'sheet' || e.k === 'lost' || e.k === 'freed') spray(c[0], .5, c[1], 18, [1, .8, .4], 1.1);
    if (e.k === 'smash') { spray(c[0], .6, c[1], 26, [.45, .7, 1], 1.6, .13); for (let k = 0; k < 9; k++) { const a = k * .7, r = .3 + (k % 3) * .16; fall.set(`v${e.at}/${k}`, chain(move(c[0] + Math.cos(a) * r, 0, c[1] + Math.sin(a) * r), turnY(k * 2.1), size(.8 + (k % 4) * .2))); } }
    if (e.k === 'cover' || e.k === 'lid') spray(c[0], .5, c[1], 12, [.9, .9, .85], 1, .12);
    if (e.k === 'caught') spray(c[0], .4, c[1], 14, [.7, .85, 1], .9);
    if (e.k === 'won') ring = [c[0], c[1], 0, 1];
    if (e.k === 'key') fall.clear();
  }

  function draw(s, before, part, time, dt) {
    const list = [{ f: room }], glass = [], dark = new Float32Array(96), light = [], pts = []; let shadows = 0;
    const shade = (X, Z, r, a = .62) => { if (shadows < 24) { dark.set([X, Z, r, a], shadows * 4); shadows++; } };
    const lamp = (x, y, z, r, c, k = 1, yaw = null, cone = 0) => { if (light.length < 6) light.push([[x, y, z, r], [c[0] * k, c[1] * k, c[2] * k, 1], yaw === null ? [0, 0, 0, 0] : [Math.sin(yaw), 0, Math.cos(yaw), cone]]); };
    floorShine(s, dt);
    const glow = s.state === 'won' ? 1.55 : s.state === 'play' ? (f.dark ? .20 : 1) : .55; bright = near(bright, glow, Math.min(1, .05 * dt));
    if (s.lamp >= 0) { const [X, Z] = cellAt(f.lamps[s.lamp]); lamp(X, 1.3, Z, 3.4, [1.5, 1.1, .6], .9 + .1 * Math.min(1, s.lampT / 60) * Math.sin(time * 20) * (s.lampT < 120 ? 1 : 0)); }

    // the people who clean
    s.cleaners.forEach((c, n) => {
      const q = stand(c, before?.cleaners[n], part, `c${n}`, dt), held = c.state === 'case', slide = Math.max(0, Math.min(1, (q.v - 5.4) / 1.4)); q.slide = near(q.slide || 0, held ? 0 : slide, Math.min(1, .15 * dt));
      if (c.safe && !held && !calm && Math.floor(s.t / 5) % 3 === 0 && c.safe < 200) { /* a soft blink just after being let out */ shade(q.X, q.Z, .3, .3); return; }
      const m = held ? chain(move(q.X, .07, q.Z), turnY(q.yaw), size(1.08)) : q.m;
      people.poseCleaner(list, cast.crew[n], m, { walk: q.walk, slide: q.slide, t: time, caught: held, stun: c.stun > 0 });
      shade(q.X, q.Z, held ? .55 : .36);
      if (c.sheet && !held) list.push({ f: T.fold, m: chain(q.m, move(0, .34, -.24), turnX(1.35), size(.8)), quiet: true });
      if (held) { list.push({ f: T.post, m: move(q.X, 0, q.Z) }); glass.push({ f: T.pane, m: move(q.X, 0, q.Z) }); lamp(q.X, 1.2, q.Z, 1.7, [.7, .95, 1.1], .8); } else if (f.dark) lamp(q.X + Math.sin(q.yaw) * .2, .55, q.Z + Math.cos(q.yaw) * .2, 6.2, [2.1, 1.75, 1.15], 1, q.yaw, 1); else lamp(q.X, .9, q.Z, 1.5, [1, .8, .5], .32);
    });

    // the exhibits
    s.exhibits.forEach((e, n) => {
      const q = stand(e, before?.exhibits[n], part, `e${n}`, dt), still = e.sleep > 0 || e.d < 0, k = e.kind;
      if (k === 'guest' && e.sleep > 0) return;
      const drop = q.up = near(q.up, e.cover ? 1 : 0, Math.min(1, .16 * dt));
      let m = q.m; if (e.sleep > 0) { m = mul(m, move(0, .05, 0)); list.push({ f: T.plate, m: chain(move(q.X, 0, q.Z), size(1.25)), tint: [.10, .09, .08, 1] }); if (e.sleep < 50 && !calm) m = mul(m, turnZ(Math.sin(e.sleep * .9) * .06)); }
      const o = { walk: q.walk, t: time, still, v: q.v };
      if (k === 'armour') people.poseArmour(list, cast.armour, m, { ...o, still: still || e.cover > 0 });
      else if (k === 'bust') people.poseBust(list, cast.bust, m, { ...o, still: still || !!e.still || e.cover > 0 });
      else if (k === 'moths') { if (!e.cover) people.poseMoths(list, cast.moth, m, o); }
      else if (k === 'cat') people.poseCat(list, cast.cat, m, { ...o, dash: e.dash, moving: !still && !e.cover && (e.dash || q.v > .3) });
      else if (k === 'wax') people.poseWax(list, cast.wax, m, { ...o, covered: e.cover > 0 });
      else if (k === 'guest') people.poseGuest(list, cast.guests[n % 3], m, o);
      else if (k === 'skeleton') {
        const chainOf = bones(f, e).map((b, i) => { const [X, Z] = i ? spot(b.x, b.y) : [q.X, q.Z]; return { X, Z }; });
        const spots = chainOf.map((b, i) => { const a = chainOf[i - 1]; if (i) { const d = Math.hypot(a.X - b.X, a.Z - b.Z); b.yaw = d > .05 && d < 1.4 ? Math.atan2(a.X - b.X, a.Z - b.Z) : a.yaw; shade(b.X, b.Z, .34, .5); } else b.yaw = q.yaw; return { m: chain(move(b.X, e.sleep ? .05 : 0, b.Z), turnY(b.yaw), size(BIG)) }; });
        people.poseSkeleton(list, cast.bones, spots, o);
      }
      if (drop > .02 && k !== 'wax') { const flat = k === 'cat' ? .72 : k === 'moths' ? .75 : 1.06; list.push({ f: T.drape, m: chain(move(q.X, (1 - drop) * 1.2, q.Z), turnY(n), size(1.3 * drop + .1, 1.2 * flat * Math.min(1, drop * 1.2) * (1 + (e.cover < 50 && e.cover ? Math.sin(e.cover * .9) * .05 : 0)), 1.3 * drop + .1)) }); }
      shade(q.X, q.Z, k === 'moths' ? .30 : .38, k === 'moths' ? .35 : .62);
      if (f.dark && !HARMLESS.has(k) && !e.cover) pts.push(q.X + Math.sin(q.yaw) * .1, .72, q.Z + Math.cos(q.yaw) * .14 + .02, .16, 1, .35, .15, .9);
    });

    // things lying and standing about
    f.sheets.forEach((i, n) => { if (!s.sheets[n]) return; const [X, Z] = cellAt(i); list.push({ f: T.fold, m: chain(move(X, .02 + (calm ? 0 : Math.sin(time * 2 + n) * .02 + .03), Z), turnY(.5 + (calm ? 0 : time * .5))) }); shade(X, Z, .3, .5); });
    f.lamps.forEach((i, n) => { const [X, Z] = cellAt(i), on = s.lamp === n; list.push({ f: T.plate, m: move(X, 0, Z), glow: on ? .9 : 0, quiet: true }); if (on) pts.push(X, .12, Z, 1.1, 1, .75, .35, .5); });
    f.vases.forEach((i, n) => { const [X, Z] = cellAt(i); list.push({ f: T.stand, m: move(X, 0, Z) }); shade(X, Z, .5, .6); if (s.vases[n]) list.push({ f: T.vase, m: move(X, .40, Z) }); else if (!fall.has(`v${i}/0`)) happen({ k: 'smash', at: i }, s); });
    for (const m of fall.values()) list.push({ f: T.shard, m, quiet: true });
    f.lift.forEach((j, i) => { if (j >= 0) { const [X, Z] = cellAt(i); list.push({ f: T.lift, m: move(X, 0, Z) }); } });
    f.mirrors.forEach((i, n) => { const [X, Z] = cellAt(i), x = i % f.w, along = f.cell[i - 1] !== WALL && x > 0 ? RIGHT : 1, m = chain(move(X, 0, Z), turnY((along === RIGHT) !== swap ? Math.PI / 2 : 0)); if (s.known[n]) list.push({ f: T.mirror, m }); else { const q = calm ? .5 : (Math.sin(time * 1.3 + n) * .5 + .5); for (const d of [-.5, .5]) list.push({ f: T.glint, m: chain(m, move(0, .004, d)), glow: .10 + .25 * q, quiet: true }); } });
    f.doors.forEach((i) => {
      const [X, Z] = cellAt(i), x = i % f.w, side = (f.cell[i - 1] === WALL && x > 0) !== swap, m = chain(move(X, 0, Z), turnY(side ? 0 : Math.PI / 2)), open = doorOpen(s, f.cell[i]), key = `d${i}`; let q = feel.get(key); if (!q) feel.set(key, q = { o: open ? 1 : 0 }); q.o = near(q.o, open ? 1 : 0, Math.min(1, .13 * dt));
      const left = (s.t % DOOR) / DOOR, shake = !calm && !open && left > .85 ? Math.sin(time * 40) * .012 : 0;
      list.push({ f: T.arch, m }); for (const d of [-1, 1]) if (q.o < .97) list.push({ f: T.leaf, m: chain(m, move(d * (.235 + q.o * .30) + shake, 0, 0), size(1 - q.o * .7, 1, 1)) });
      const clock = chain(move(X, .98, Z + .04), turnX(.75)); list.push({ f: T.face, m: clock, tint: open ? null : [.75, .35, .28, .35] }); list.push({ f: T.hand, m: chain(clock, move(0, .035, 0), turnY(Math.PI - left * Math.PI * 2)) });
    });
    if (s.lost.state === 1) { const [X, Z] = cellAt(f.lost); list.push({ f: T.items[f.item], m: chain(move(X, .16 + (calm ? 0 : Math.sin(time * 3) * .05), Z), turnY(calm ? .4 : time * 1.2), size(1.5)), glow: .15 }); shade(X, Z, .26, .5); if (s.lost.t > 240 || Math.floor(s.lost.t / 12) % 2) pts.push(X, .25, Z, 1.2, 1, .8, .4, .45); }

    // the whale turns above its stand, and its tail comes down where the shadow was
    const w = sweep(f, s); let zone = [0, 0, 0, 0], on = 0;
    if (f.whale) {
      const [a, b, c, d] = g.box(f.whale), X = (a + c + 1) / 2, Z = (b + d + 1) / 2; let to = whaleTurn, dip = 0;
      if (w) { const z = g.box(w.zone); zone = [z[0], z[1], z[2] + 1, z[3] + 1]; on = w.warn ? Math.min(1, w.at / 60) : Math.max(0, 1 - (w.at - 174) / 60); to = Math.atan2(X - (zone[0] + zone[2]) / 2, Z - (zone[1] + zone[3]) / 2); dip = w.warn ? Math.max(0, (w.at - 110) / 40) * .4 : w.hit ? -1.1 : 0; }
      let turn = (to - whaleTurn) % (Math.PI * 2); if (turn > Math.PI) turn -= Math.PI * 2; if (turn < -Math.PI) turn += Math.PI * 2; whaleTurn += turn * Math.min(1, .025 * dt); tail = near(tail, dip, Math.min(1, .3 * dt));
      const k = Math.min(g.w, g.h) / 13 * 1.75, sway = calm ? 0 : Math.sin(time * .8), m = chain(move(X, TOP + 1.25 + sway * .04, Z), turnY(whaleTurn), turnZ(sway * .03), size(k));
      list.push({ f: cast.whale.body, m }, { f: cast.whale.tail, m: chain(m, move(0, 0, -1.8), turnX(-tail * .6 + sway * .08), turnY(sway * .12)) });
    }
    if (dt) { // sparkle
      sparks = sparks.filter((p) => (p.t -= p.d * dt) > 0);
      for (const p of sparks) { p.x += p.vx * dt; p.y = Math.max(.02, p.y + p.vy * dt); p.z += p.vz * dt; p.vy -= .0016 * dt; }
      if (ring[3] > 0) { ring[2] += .22 * dt; ring[3] = Math.max(0, 1 - ring[2] / 24); }
      if (s.state === 'won' && !calm && Math.random() < .5) spray(Math.random() * g.w, .1, Math.random() * g.h, 1, [1, .9, .6], .6, .3);
    }
    for (const p of sparks) pts.push(p.x, p.y, p.z, p.s, p.c[0], p.c[1], p.c[2], p.t);

    let view = eye;
    if (f.tilts && !calm) { const a = tiltAt(s.t), k = .035, X = Math.cos(a), Y = Math.sin(a), [tx, tz] = swap ? [Y, X] : [X, Y]; view = chain(eye, move(g.w / 2, 0, g.h / 2), turnZ(-tx * k), turnX(tz * k), move(-g.w / 2, 0, -g.h / 2)); }
    const flat = (n) => { const o = new Float32Array(24); light.forEach((l, i) => o.set(l[n], i * 4)); return o; };
    last = s;
    gfx.draw({ eye: view, at, back: hex(look.back).map((v) => v ** .4545), list, glass, sparks: pts, dark, span: [1 / g.w, 1 / g.h, 0, 0], gloom: bright, lampAt: flat(0), lampIs: flat(1), lampTo: flat(2), zone, zoneOn: on, ring, swap, wet: look.wet * (s.state === 'won' ? 1.8 : 1), zoom });
  }

  return {
    draw, happen,
    load(plan) { f = plan; g = null; const n = f.w * f.h; shine = new Uint8Array(n * 4); wipe = new Float32Array(n).fill(1); was = new Float32Array(n); now = new Float32Array(n); way = new Uint8Array(n); feel.clear(); sparks = []; fall.clear(); ring = [0, 0, 0, 0]; last = null; bright = f.dark ? .2 : .35; whaleTurn = 0; },
    // w, h in points; free: how much of each edge is taken by buttons and bars
    size(w, h, ratio, free) {
      wide = w; high = h; box = free; gfx.size(Math.round(w * ratio), Math.round(h * ratio));
      const up = (w - free.left - free.right) < (h - free.top - free.bottom); if (!g || up !== swap) { swap = up; feel.clear(); build(); }
      camera(); if (last) gfx.shine(f.w, f.h, shine);
    },
    // a way on the screen, as a way on the plan
    turn: (d) => (d < 0 ? d : swap ? SWAP[d] : d),
    get swapped() { return swap; },
    // where a spot on the plan lands on the canvas, from 0 to 1 across and down (tools/art.mjs crops with it)
    aim(x, y) { const [X, Z] = spot(x, y), w = eye[3] * X + eye[11] * Z + eye[15]; return [(1 + (eye[0] * X + eye[8] * Z + eye[12]) / w) / 2, (1 - (eye[1] * X + eye[9] * Z + eye[13]) / w) / 2]; },
    // a new night on the same floor
    fresh() { fall.clear(); ring = [0, 0, 0, 0]; sparks = []; feel.clear(); },
  };
}
