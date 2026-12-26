// Red Cliffs' pictures (public/js/red-cliffs/stages.js), asked without drawing them: the kit that puts things down (scene.js) is
// given a pencil and a list instead of a canvas. What must stay true however a picture is rearranged. test/red-cliffs.test.mjs
// holds the battle itself, and test/glide.test.mjs the way from one stop to the next.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, chapterAt } from '../public/js/engine/timeline.js';
import { BONE } from '../public/js/engine/bones.js';
import { view, project } from '../public/js/engine/camera.js';
import { camOf } from '../public/js/engine/glide.js';
import { UNITS, CHAPTERS, DURATION, MOMENT, RIVER, WHAT_IF } from '../public/js/red-cliffs/battle.js';
import { BOATS, SHIPS, boat } from '../public/js/red-cliffs/boats.js';
import { dotsAt, river, standing } from '../public/js/red-cliffs/chart.js';
import { CARVED, LOOKS, SLOTS, carve, dyeTable } from '../public/js/red-cliffs/crew.js';
import { JOBS, MAN, POSES, moveMan } from '../public/js/red-cliffs/drill.js';
import { SKIES, nightAt } from '../public/js/red-cliffs/night.js';
import { PROPS, prop } from '../public/js/red-cliffs/props.js';
import { kit } from '../public/js/red-cliffs/scene.js';
import { STAGES, eyeAt, stageAt } from '../public/js/red-cliffs/stages.js';
import { nobodySnaps } from './snaps.mjs';

const dyes = dyeTable(), army = buildArmy(UNITS, 208), unit = (id) => army.find((u) => u.id === id), hidden = (t, mode) => !mode && t >= MOMENT.from && t < MOMENT.to;
// Where Next stops: a second before each following step, and the end. One of them is inside the close-up, which covers the picture.
const STOPS = [0, ...CHAPTERS.slice(1).map((c) => c.t - 1), DURATION].filter((t) => !hidden(t));
const SHAPES = [870 / 736, 390 / 343]; // a laptop's picture and a phone's

/** Everything in the picture at a second: the things, the men, and where the reader's eye is. */
function look(t, { mode = null, clock = 3 } = {}) {
  const { stage } = stageAt(t), e = eyeAt(t), eye = [e.x, e.y, e.z], things = [], men = [], horses = [];
  const k = kit({
    near: (x, y, z) => Math.max(0.01, Math.hypot(x - e.x, y - e.y, z - e.z)), small: false,
    put: (name, x, y, z, size, turn, lean, roll, tall, tint, spare) => things.push({ name, x, y, z, size, turn, lean, roll, tall, spare }),
    send: (name, rig, g, d) => { if (name.endsWith('Head')) men.push({ x: d[0], y: d[1], z: d[2], size: d[3], lies: d[7], numbers: [...d] }); if (name === 'horse') horses.push({ x: d[0], y: d[1], z: d[2] }); },
  });
  k.clear(736, { t, clock, eye, mode, wind: nightAt(stage, t, mode).wind }); stage.draw(k);
  return { stage, eye, things, men, horses, k, ships: things.filter((q) => BOATS.includes(q.name)) };
}
const seconds = (step, from = 0, to = DURATION) => Array.from({ length: Math.floor((to - from) / step) }, (_, i) => from + i * step + step / 2);
const away = (q, eye) => Math.hypot(q.x - eye[0], q.y + 1 - eye[1], q.z - eye[2]);
const framed = (t, [x, y, z], shape, edge = 0) => { const q = project(view(camOf(eyeAt(t), {}, 6), shape).viewProj, x, y, z); return Boolean(q) && q[0] > -edge && q[0] < 1 + edge && q[1] > -edge && q[1] < 1 + edge; };

test('the pictures follow one another through the whole battle, and never change where Next stops', () => {
  STAGES.reduce((a, b) => (assert.ok(b.from > a.from, b.id), b)); assert.equal(STAGES[0].from, 0); assert.equal(new Set(STAGES.map((s) => s.id)).size, STAGES.length);
  STAGES.forEach(({ id, from, eye }, i) => { const to = STAGES[i + 1]?.from ?? DURATION; assert.ok(eye[0][0] <= from && eye.at(-1)[0] >= to, `${id}: the eye has a path for all of it`); eye.reduce((a, b) => (assert.ok(b[0] >= a[0], `${id} runs forwards`), b)); });
  for (const t of [...STOPS, 73.5]) assert.equal(eyeAt(t).stage, eyeAt(Math.min(DURATION, t + 0.3)).stage, `the picture changes just after ${t}s`);
  for (const t of [MOMENT.from, MOMENT.to]) assert.ok(STAGES.some((s) => s.from === t), 'a new picture starts at each edge of the close-up');
});

test('every thing, every man and the eye have a finite place at every moment, in both "what if" versions too', () => {
  for (const mode of [null, ...Object.keys(WHAT_IF)]) for (const t of mode ? seconds(0.5, 46, 74) : seconds(0.5)) {
    const { stage, eye, things, men } = look(t, { mode }); assert.ok(eye.every(Number.isFinite), `the eye at ${t}s`); assert.ok(things.length, `${stage.id} is empty at ${t}s`);
    for (const { name, ...at } of things) if (!Object.values(at).every(Number.isFinite)) assert.fail(`${name} at ${t}s: ${JSON.stringify(at)}`);
    for (const m of men) if (!m.numbers.every(Number.isFinite)) assert.fail(`a man in ${stage.id} at ${t}s: number ${m.numbers.findIndex((v) => !Number.isFinite(v))}`);
  }
});

test('the eye stands at the height of a man on a deck or a bank, never in the river or in someone’s face', () => {
  for (const t of seconds(0.25)) {
    const { stage, eye, men, horses } = look(t), up = eye[1] - (stage.floor ?? 0); assert.ok(up > 1.0 && up < 3.4, `${stage.id} at ${t}s: the eye is ${up.toFixed(1)} m above the boards`);
    for (const m of [...men, ...horses]) if (Math.hypot(m.x - eye[0], m.z - eye[2]) < 1.1 && Math.abs(m.y + 1 - eye[1]) < 1.6) assert.fail(`${stage.id} at ${t}s: a man stands in the reader's face`);
  }
});

test('people are close by at every stop, whole in the picture, at the size they really were', () => {
  for (const t of STOPS) {
    const { stage, eye, men } = look(t); assert.ok(men.filter((m) => away(m, eye) < 16 && SHAPES.every((s) => framed(t, [m.x, m.y + 1.3, m.z], s))).length >= 3, `${stage.id} at ${t}s: nobody is near`);
    for (const m of men) assert.ok(m.size / MAN > 0.9 && m.size / MAN < 1.1, 'a man is as tall as a man');
  }
});

test('everyone on a deck has that deck under them, and does not stand beside the ship', () => {
  const aboard = (m, s) => { const c = Math.cos(s.turn), k = Math.sin(s.turn), a = m.x - s.x, b = m.z - s.z; return Math.abs(c * a + k * b) < SHIPS[s.name].half + 0.4 && Math.abs(c * b - k * a) < SHIPS[s.name].long / 2 + 0.4; };
  for (const t of seconds(1)) {
    const { stage, men, ships } = look(t); if (!(stage.deck?.[1] < 5)) continue; // on a bank there is room for everyone
    for (const m of men) if (m.y > 0.1 && Math.abs(m.y - stage.floor) < 0.4 && m.lies === 0 && Math.hypot(m.x, m.z) < 40 && !ships.some((s) => aboard(m, s)) && m.y > 1.6) assert.fail(`${stage.id} at ${t}s: a man at ${m.x.toFixed(1)}, ${m.z.toFixed(1)} has nothing under him`);
  }
});

test('nobody runs faster than legs can carry, or turns up from nowhere in plain sight', () => {
  for (const t of seconds(0.5)) {
    if (eyeAt(t).stage !== eyeAt(t + 0.1).stage) continue; const was = look(t, { clock: t }).men, now = look(t + 0.1, { clock: t + 0.1 }).men, { eye } = look(t);
    for (const m of now) { if (away(m, eye) > 30 || !framed(t, [m.x, m.y + 1, m.z], SHAPES[0])) continue; const near = Math.min(...was.map((q) => Math.hypot(q.x - m.x, q.z - m.z))); assert.ok(near < 0.9, `${stageAt(t).stage.id} at ${t}s: a man moves ${(near * 10).toFixed(0)} m in a second at ${m.x.toFixed(1)}, ${m.z.toFixed(1)}`); }
  }
});

test('nobody snaps from one pose to another: hands and feet go no faster than a blow, and nobody starts, stops or turns at once', () => {
  nobodySnaps({ men: (t) => { const l = look(t, { clock: t }); return l.men.filter((m) => away(m, l.eye) < 25).map((m) => m.numbers); }, poses: POSES, man: MAN, until: DURATION, cuts: (t, was) => hidden(t) || eyeAt(t).leg !== eyeAt(was).leg, where: (t) => stageAt(t).stage.id });
});

test('every job gives a whole pose at every moment, and a man who has fallen stays where he fell', () => {
  for (const job of Object.keys(JOBS)) for (const seed of [0.1, 0.55, 0.93]) for (let c = 0; c < 12; c += 0.35) { const m = moveMan({ x: 1, z: 2, yaw: 0.3, job, seed }, 50 + c, c, {}); for (const [k, v] of Object.entries(m)) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${job}: ${k}`); }
  const who = { path: [[80, 0, 0], [90, 0, 30]], job: 'run', seed: 0.4, falls: 84 }, at = (t) => { const m = moveMan(who, t, t, {}); return [m.x, m.z]; }; assert.deepEqual(at(88), at(95)); assert.ok(at(88)[1] < 16, 'he goes no further than where he was hit');
});

test('ships hold their course and do not jump', () => {
  for (const mode of [null, ...Object.keys(WHAT_IF)]) for (const t of mode ? seconds(0.5, 60, 73) : seconds(0.5)) {
    if (eyeAt(t).stage !== eyeAt(t + 0.1).stage) continue; const was = look(t, { mode }).ships, now = look(t + 0.1, { mode }).ships; assert.equal(now.length, was.length, `a ship comes or goes at ${t}s`);
    now.forEach((q, i) => assert.ok(q.name === was[i].name && Math.hypot(q.x - was[i].x, q.z - was[i].z) < 1.6 && Math.abs(q.turn - was[i].turn) < 0.05, `${q.name} jumps at ${t}s`));
  }
});

// What the histories say, and the pictures must keep to.
const lit = (l) => l.things.filter((q) => q.name === 'fire' && q.size > 1.6).length;
test('ten fire ships set out, hidden under cloths, and none of them burns before the crews are close', () => {
  assert.equal(look(49).things.filter((q) => q.name === 'cover').length, 10); assert.equal(look(56).things.filter((q) => q.name === 'cover').length, 10); assert.equal(look(63).things.filter((q) => q.name === 'load').length, 10);
  for (const t of seconds(1, 0, 60)) assert.equal(lit(look(t)), 0, `something burns at ${t}s`); assert.ok(lit(look(65)) > 20); assert.ok(lit(look(72)) > lit(look(67)) * 0.9 && lit(look(83)) > 20);
});
test('no rope or chain joins one of Cao Cao’s moored ships to the next', () => {
  for (const t of [32, 37]) { const l = look(t); for (const h of l.things.filter((q) => ['hawser', 'plank'].includes(q.name))) assert.ok(l.ships.filter((s) => Math.hypot(s.x - h.x, s.z - h.z) < SHIPS[s.name].long).length < 2, 'the chains are the novel’s'); }
});
test('with the wind turned Cao Cao’s ships stay whole, and with room between them most get away', () => {
  const burnt = (mode, t = 72) => look(t, { mode }).ships.filter((s) => s.name !== 'skiff' && s.z < -45 && s.spare > 0.3).length, all = (mode) => look(72, { mode }).ships.filter((s) => s.z < -45).length;
  assert.equal(burnt('wind'), 0); assert.ok(burnt('spread') >= 1 && burnt('spread') < all('spread') / 2); assert.ok(burnt(null) > 5);
  const [x, z] = nightAt(stageAt(70).stage, 70, null).wind, [a, b] = nightAt(stageAt(70).stage, 70, 'wind').wind; assert.ok(z < 0 && b === -z && a === -x, 'the wind of the attack blows towards Cao Cao’s bank');
});
test('the first picture is lit by the moon, the fire reddens the sky, and the last pictures have the first light of day', () => {
  assert.equal(STAGES[0].light(0).sky, 'moon'); assert.ok(Math.max(...SKIES.moon.uAmb) > 0.25); assert.ok(nightAt(stageAt(80).stage, 80).uHor[0] > 2 * nightAt(stageAt(50).stage, 50).uHor[0]); assert.ok(SKIES[STAGES.at(-1).light(99).sky].uDay > 0.4);
});

test('a name stands in the picture, near what it names, and belongs to the step', () => {
  for (const t of STOPS) {
    const { stage } = stageAt(t), names = Object.entries(stage.names(t, null)).filter(([, at]) => at), { focus } = CHAPTERS[chapterAt(CHAPTERS, t)]; assert.ok(names.length, `no name at ${t}s`);
    for (const [id, at] of names) { assert.ok(unit(id)?.label, `${id} has no name`); assert.ok(focus.includes(id), `${id} is not part of the step at ${t}s`); for (const s of SHAPES) assert.ok(framed(t, at, s), `${id} is out of the picture at ${t}s`); }
  }
});

test('the page can say where the reader stands at every second, and the chart shows the battle’s own numbers', () => {
  for (let t = 0; t <= DURATION; t += 0.5) { const { where, at } = standing(t); assert.match(where, /^(On|In) .{6,}[^.]$/); assert.ok(at.length === 2 && Math.abs(at[0]) < 78 && at[1] > -66 && at[1] < 26, `${t}s: ${at}`); }
  const afloat = (t) => { const [x, z] = standing(t).at; return Math.abs(z - RIVER.mid(x)) < RIVER.half; }; for (const t of [3, 10, 18, 35, 48, 56, 63, 70, 77]) assert.ok(afloat(t), `at ${t}s the reader is on the water`); for (const t of [84, 90, 97]) assert.ok(!afloat(t), `at ${t}s the reader is ashore`);
  assert.equal(dotsAt('fireShips', 50).length, 10); assert.equal(dotsAt('fireShips', 80).length, 0); for (const u of army) assert.equal(dotsAt(u.id, 71).length, u.figures.filter((f) => f.falls > 71).length); assert.match(river(), /^M-84 [-\d.]+L.*Z$/); assert.doesNotMatch(river(), /NaN/);
});

test('every ship and thing is a whole, finite mesh, and lighter from far off', () => {
  for (const [names, make] of [[BOATS, boat], [PROPS, prop]]) for (const name of names) {
    const near = make(name, true), far = make(name, false);
    for (const { v, count } of [near, far]) { assert.ok(count > 0 && count % 3 === 0 && v.length % count === 0, name); for (let i = 0; i < v.length; i++) if (!Number.isFinite(v[i])) assert.fail(`${name}: a corner is nowhere`); }
    assert.ok(far.count <= near.count, `${name}: ${near.count} near, ${far.count} far`);
  }
});

test('the parts of the crews are whole and hang on real bones, and every look has its row of colours', () => {
  const bones = new Set(Object.values(BONE));
  for (const name of CARVED) {
    const [fine, far] = [1, 0.2].map((g) => carve(name, g)); assert.ok(far.count <= fine.count, name);
    for (const { v, count } of [fine, far]) { assert.equal(v.length, count * 10); assert.equal(count % 3, 0); for (let i = 0; i < v.length; i += 10) { for (let j = 0; j < 10; j++) if (!Number.isFinite(v[i + j])) assert.fail(`${name}: a corner is nowhere`); if (!(v[i + 6] >= 0 && v[i + 6] < SLOTS.length)) assert.fail(`${name}: colour ${v[i + 6]}`); if (!bones.has(v[i + 8])) assert.fail(`${name}: bone ${v[i + 8]}`); } }
  }
  const { data, wide, tall } = dyes; assert.equal(data.length, wide * tall * 4); assert.equal(tall, Object.values(LOOKS).flat().length);
});
