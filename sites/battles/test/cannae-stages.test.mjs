// Cannae's pictures (public/js/cannae/stages.js), asked without drawing them: the kit that puts things down (scene.js) is given a
// pencil and a list instead of a canvas. What must stay true however a picture is rearranged. test/battle.test.mjs holds the
// battle itself, and test/glide.test.mjs the way from one stop to the next.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, chapterAt } from '../public/js/engine/timeline.js';
import { BONE } from '../public/js/engine/bones.js';
import { view, project } from '../public/js/engine/camera.js';
import { camOf } from '../public/js/engine/glide.js';
import { UNITS, CHAPTERS, DURATION, MOMENT } from '../public/js/cannae/battle.js';
import { dotsAt, river, standing } from '../public/js/cannae/chart.js';
import { CARVED, LOOKS, ROW, SLOTS, TOOL, carve, dyeTable } from '../public/js/cannae/crew.js';
import { lightAt } from '../public/js/cannae/daylight.js';
import { JOBS, MAN, POSES, moveMan } from '../public/js/cannae/drill.js';
import { RING } from '../public/js/cannae/pocket.js';
import { PROPS, prop } from '../public/js/cannae/props.js';
import { kit } from '../public/js/cannae/scene.js';
import { STAGES, eyeAt, stageAt } from '../public/js/cannae/stages.js';

const dyes = dyeTable(), army = buildArmy(UNITS, 216), unit = (id) => army.find((u) => u.id === id), hidden = (t) => t >= MOMENT.from && t < MOMENT.to;
const kindOf = (row) => Object.keys(ROW).findLast((k) => ROW[k] <= row);
// Where Next stops: a second before each following step, and the end. One of them is inside the close-up, which covers the picture.
const STOPS = [0, ...CHAPTERS.slice(1).map((c) => c.t - 1), DURATION].filter((t) => !hidden(t));
const SHAPES = [870 / 736, 390 / 343]; // a laptop's picture and a phone's

/** Everything in the picture at a second: the things, the men, and where the reader's eye is. */
function look(t, { clock = 3 } = {}) {
  const { stage } = stageAt(t), e = eyeAt(t), eye = [e.x, e.y, e.z], things = [], men = [], horses = [], sent = new Set();
  const k = kit({
    near: (x, y, z) => Math.max(0.01, Math.hypot(x - e.x, y - e.y, z - e.z)), small: false,
    put: (name, x, y, z, size, turn, lean, roll, tall, tint, spare) => things.push({ name, x, y, z, size, turn, lean, roll, tall, spare }),
    send: (name, rig, g, d) => { sent.add(name); if (name.endsWith('Head')) men.push({ kind: kindOf(d[16]), rides: rig === 1, x: d[0], y: d[1], z: d[2], size: d[3], yaw: d[4], tool: d[17], numbers: [...d] }); if (name === 'horse' || name === 'pony') horses.push({ name, x: d[0], y: d[1], z: d[2] }); },
  });
  k.clear(736, { t, clock, eye, wind: lightAt(stage, t).wind }); stage.draw(k);
  return { stage, eye, things, men, horses, sent, k };
}
const seconds = (step, from = 0, to = DURATION) => Array.from({ length: Math.floor((to - from) / step) }, (_, i) => from + i * step + step / 2);
const away = (q, eye) => Math.hypot(q.x - eye[0], q.y + 1 - eye[1], q.z - eye[2]);
const framed = (t, [x, y, z], shape, edge = 0) => { const q = project(view(camOf(eyeAt(t), {}, 6), shape).viewProj, x, y, z); return Boolean(q) && q[0] > -edge && q[0] < 1 + edge && q[1] > -edge && q[1] < 1 + edge; };

test('the pictures follow one another through the whole battle, and never change where Next stops', () => {
  STAGES.reduce((a, b) => (assert.ok(b.from > a.from, b.id), b)); assert.equal(STAGES[0].from, 0); assert.equal(new Set(STAGES.map((s) => s.id)).size, STAGES.length);
  STAGES.forEach(({ id, from, eye }, i) => { const to = STAGES[i + 1]?.from ?? DURATION; assert.ok(eye[0][0] <= from && eye.at(-1)[0] >= to, `${id}: the eye has a path for all of it`); eye.reduce((a, b) => (assert.ok(b[0] >= a[0], `${id} runs forwards`), b)); });
  for (const t of STOPS) assert.equal(eyeAt(t).stage, eyeAt(Math.min(DURATION, t + 0.3)).stage, `the picture changes just after ${t}s`);
  for (const t of [MOMENT.from, MOMENT.to]) assert.ok(STAGES.some((s) => s.from === t), 'a new picture starts at each edge of the close-up');
  assert.ok(RING.from > MOMENT.from - 2 && RING.to < MOMENT.to, 'the ring is laid while the reader watches');
});

test('every thing, every man and the eye have a finite place at every moment', () => {
  for (const t of seconds(0.5)) {
    const { stage, eye, things, men } = look(t); assert.ok(eye.every(Number.isFinite), `the eye at ${t}s`); assert.ok(things.length, `${stage.id} is empty at ${t}s`);
    for (const { name, ...at } of things) if (!Object.values(at).every(Number.isFinite)) assert.fail(`${name} at ${t}s: ${JSON.stringify(at)}`);
    for (const m of men) if (!m.numbers.every(Number.isFinite)) assert.fail(`a man in ${stage.id} at ${t}s: number ${m.numbers.findIndex((v) => !Number.isFinite(v))}`);
  }
});

test('the eye stands at the height of a man or a rider, and never in someone’s face', () => {
  for (const t of seconds(0.25)) {
    const { stage, eye, men, horses } = look(t), up = eye[1] - (stage.floor ?? 0); assert.ok(up > 1.0 && up < 3.4, `${stage.id} at ${t}s: the eye is ${up.toFixed(1)} m above the ground`);
    for (const m of [...men, ...horses]) if (Math.hypot(m.x - eye[0], m.z - eye[2]) < 1.1) assert.fail(`${stage.id} at ${t}s: a man stands in the reader's face`);
  }
});

test('people are close by at every stop, whole in the picture, at the size they really were', () => {
  for (const t of STOPS) {
    const { stage, eye, men } = look(t); assert.ok(men.filter((m) => away(m, eye) < 16 && SHAPES.every((s) => framed(t, [m.x, m.y + 1.3, m.z], s))).length >= 3, `${stage.id} at ${t}s: nobody is near`);
    for (const m of men) assert.ok(m.size / MAN > 0.9 && m.size / MAN < 1.1, 'a man is as tall as a man');
  }
});

test('nobody runs faster than legs can carry, no horse gallops faster than a horse, and nobody turns up from nowhere in plain sight', () => {
  for (const t of seconds(0.5)) {
    if (eyeAt(t).stage !== eyeAt(t + 0.1).stage) continue; const was = look(t, { clock: t }).men, now = look(t + 0.1, { clock: t + 0.1 }).men, { eye } = look(t);
    for (const m of now) { if (away(m, eye) > 30 || !framed(t, [m.x, m.y + 1, m.z], SHAPES[0])) continue; const near = Math.min(...was.filter((q) => q.kind === m.kind).map((q) => Math.hypot(q.x - m.x, q.z - m.z))); assert.ok(near < (m.rides ? 1.5 : 0.8), `${stageAt(t).stage.id} at ${t}s: a ${m.kind} moves ${(near * 10).toFixed(0)} m in a second at ${m.x.toFixed(1)}, ${m.z.toFixed(1)}`); }
  }
});

test('nobody snaps from one pose to another: hands and feet go no faster than a blow, and legs and heads start and stop', () => {
  const step = 1 / 30, mix = (a, b, k) => a + (b - a) * k, limb = (d, part) => [0, 1, 2].map((i) => mix(POSES[d[11]][part][i], mix(POSES[d[8]][part][i], POSES[d[9]][part][i], d[10]), d[12]));
  const people = (t) => { const { men, eye } = look(t, { clock: t }), seen = new Map(); for (const m of men) if (away(m, eye) < 25) { const id = `${m.kind} ${m.numbers[15]}`; seen.set(id, seen.has(id) ? null : m); } return seen; };
  let was = null; for (let t = 0; t < DURATION; t += step) {
    if (hidden(t) || (was && eyeAt(t).leg !== eyeAt(t - step).leg)) { was = null; continue; } const now = people(t);
    for (const [id, m] of now) { const a = was?.get(id)?.numbers, b = m?.numbers; if (!a || !b) continue; const moved = Math.max(...['fL', 'fR', 'hL', 'hR'].map((q) => { const [p, r] = [limb(a, q), limb(b, q)]; return Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]); }));
      if (moved > 18) assert.fail(`${stageAt(t).stage.id} at ${t.toFixed(2)}s: a ${m.kind} moves a hand or a foot ${(moved * MAN).toFixed(2)} m at once`); assert.ok(Math.abs(a[14] - b[14]) < 0.45 && Math.abs(a[22] - b[22]) < 0.3 && Math.abs(a[24] - b[24]) < 0.2 && Math.abs(a[6] - b[6]) < 0.2 && Math.cos(a[4] - b[4]) > 0.9, `${stageAt(t).stage.id} at ${t.toFixed(2)}s: a ${m.kind} starts, stops or turns at once`); }
    was = now;
  }
});

test('every job gives a whole pose at every moment, and a man who has fallen stays where he fell', () => {
  for (const job of Object.keys(JOBS)) for (const seed of [0.1, 0.55, 0.93]) for (let c = 0; c < 12; c += 0.35) { const m = moveMan({ x: 1, z: 2, yaw: 0.3, job, seed, at: 52 }, 50 + c, c, {}); for (const [k, v] of Object.entries(m)) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${job}: ${k}`); }
  const who = { path: [[80, 0, 0], [90, 0, 30]], job: 'run', seed: 0.4, falls: 84 }, at = (t) => { const m = moveMan(who, t, t, {}); return [m.x, m.z]; }; assert.deepEqual(at(88), at(95)); assert.ok(at(88)[1] < 16, 'he goes no further than where he was hit');
});

// What Polybius says, and the pictures must keep to.
const on = (l, kind) => l.men.filter((m) => m.kind === kind), south = (m) => Math.cos(m.yaw) < 0;
test('Rome faces south and Hannibal’s line north until the jaws close', () => {
  for (const t of [3, 34, 40, 46]) { const l = look(t), rome = on(l, 'legion'), gauls = on(l, 'gaul'); assert.ok(rome.every(south), `a legionary looks the wrong way at ${t}s`); assert.ok(gauls.every((m) => !south(m)), `a Gaul looks the wrong way at ${t}s`); }
});
test('the middle of Hannibal’s line goes back a step at a time, and does not turn and run', () => {
  const back = (t) => on(look(t), 'gaul').reduce((n, m, _, l) => n + m.z / l.length, 0); assert.ok(back(41) > back(37.5) + 0.8 && back(47.5) > back(42.5) + 1.5, 'it gives ground'); for (const t of [37.5, 41, 42.5, 47.5]) assert.ok(on(look(t), 'gaul').every((m) => !south(m)));
});
test('the horsemen by the river get down and fight on foot (3.115), and nobody does so before they meet', () => {
  const onFoot = (t) => look(t).men.filter((m) => !m.rides && ['heavyHorse', 'romanHorse'].includes(m.kind)).length; assert.equal(onFoot(24), 0); assert.ok(onFoot(30) >= 4);
});
test('the Africans stand facing north until the legions are between them, then turn in (3.115)', () => {
  const east = (t) => on(look(t), 'african').filter((m) => Math.sin(m.yaw) > 0.8).length; assert.equal(east(49.5), 0); assert.ok(on(look(49.5), 'african').length > 20); assert.equal(east(55), on(look(55), 'african').length);
  assert.ok(on(look(52.5), 'african').every((m) => m.tool === TOOL.gladius), 'with swords drawn');
});
test('the Numidians ride without bridle or saddle cloth, and wear out the allied horse with javelins, not a charge', () => {
  const l = look(21); assert.ok(l.sent.has('pony')); assert.ok(on(l, 'numidian').length > 6); const nearest = Math.min(...on(l, 'romanHorse').flatMap((r) => on(l, 'numidian').map((n) => Math.hypot(r.x - n.x, r.z - n.z)))); assert.ok(nearest > 4, `${nearest.toFixed(1)} m apart`);
});
test('Hasdrubal’s horsemen strike the legions from behind, and the last ranks turn to meet them', () => {
  assert.ok(on(look(72.4), 'legion').every(south), 'nobody has looked round yet'); assert.ok(on(look(75.5), 'legion').filter((m) => !south(m)).length >= 8); assert.ok(on(look(76.5), 'heavyHorse').every(south));
});
test('the legions are packed so close in the end that nobody can move', () => {
  const men = look(79).men, gaps = men.map((m) => Math.min(...men.filter((q) => q !== m).map((q) => Math.hypot(q.x - m.x, q.z - m.z)))); assert.ok(men.length > 50); assert.ok(gaps.filter((g) => g < 0.85).length > men.length * 0.9);
});
test('the wind never blows dust into the Romans’ faces: Livy says so, Polybius does not, and the page says it is left out', () => { for (const s of STAGES) assert.ok(lightAt(s, s.from).wind[1] >= 0, s.id); });
test('the last picture is the field: hundreds lie on it, and only a few horsemen ride away', () => {
  const l = look(96); assert.ok(l.things.filter((q) => q.name === 'fallen').length >= 80); const off = on(l, 'romanHorse'); assert.ok(off.length > 0 && off.length <= 8 && off.every((m) => away(m, l.eye) > 80)); assert.ok(l.things.some((q) => q.name === 'citadel'));
});

test('a name stands in the picture, near what it names, and belongs to the step', () => {
  for (const t of STOPS) {
    const { stage } = stageAt(t), names = Object.entries(stage.names(t)).filter(([, at]) => at), { focus } = CHAPTERS[chapterAt(CHAPTERS, t)]; assert.ok(names.length, `no name at ${t}s`);
    for (const [id, at] of names) { assert.ok(unit(id)?.label, `${id} has no name`); assert.ok(!focus || focus.includes(id), `${id} is not part of the step at ${t}s`); for (const s of SHAPES) assert.ok(framed(t, at, s), `${id} is out of the picture at ${t}s`); }
  }
});

test('the page can say where the reader stands at every second, and the plan shows the battle’s own numbers', () => {
  for (let t = 0; t <= DURATION; t += 0.5) { const { where, at } = standing(t); assert.match(where, /^[A-Z].{12,48}[^.]$/); assert.ok(at.length === 2 && Math.abs(at[0]) < 78 && at[1] > -58 && at[1] < 34, `${t}s: ${at}`); }
  for (const u of army) { assert.equal(dotsAt(u.id, 0).length, u.figures.length); assert.equal(dotsAt(u.id, 71).length, u.figures.filter((f) => f.falls > 71).length); for (const t of [0, 31, 62, 100]) for (const [x, z] of dotsAt(u.id, t)) assert.ok(x > -56 && x < 82 && z < 40, `${u.id} is in the river or off the plan at ${t}s`); }
  assert.match(river(), /^M-6[\d.]+ -64L.*Z$/); assert.doesNotMatch(river(), /NaN/);
});

test('every thing is a whole, finite mesh, and lighter from far off', () => {
  for (const name of PROPS) {
    const near = prop(name, true), far = prop(name, false);
    for (const { v, count } of [near, far]) { assert.ok(count > 0 && count % 3 === 0 && v.length % count === 0, name); for (let i = 0; i < v.length; i++) if (!Number.isFinite(v[i])) assert.fail(`${name}: a corner is nowhere`); }
    assert.ok(far.count <= near.count, `${name}: ${near.count} near, ${far.count} far`);
  }
});

test('the parts of the men are whole and hang on real bones, and every look has its row of colours', () => {
  const bones = new Set(Object.values(BONE));
  for (const name of CARVED) {
    const [fine, far] = [1, 0.2].map((g) => carve(name, g)); assert.ok(far.count <= fine.count, name);
    for (const { v, count } of [fine, far]) { const wide = v.length / count; assert.ok(Number.isInteger(wide)); assert.equal(count % 3, 0); for (let i = 0; i < v.length; i += wide) { for (let j = 0; j < wide; j++) if (!Number.isFinite(v[i + j])) assert.fail(`${name}: a corner is nowhere`); if (!(v[i + 6] >= 0 && v[i + 6] < SLOTS.length)) assert.fail(`${name}: colour ${v[i + 6]}`); if (!bones.has(v[i + 8])) assert.fail(`${name}: bone ${v[i + 8]}`); } }
  }
  const { data, wide, tall } = dyes; assert.equal(data.length, wide * tall * 4); assert.equal(tall, Object.values(LOOKS).flat().length);
});
