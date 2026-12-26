// Midway's pictures (public/js/midway/stages.js), asked without drawing them: the kit that puts things down (scene.js) is given
// a pencil and a list instead of a canvas. What must stay true however a picture is rearranged. test/midway.test.mjs holds the
// battle itself, and test/glide.test.mjs the way from one stop to the next.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, chapterAt } from '../public/js/engine/timeline.js';
import { BONE } from '../public/js/engine/bones.js';
import { view, project } from '../public/js/engine/camera.js';
import { camOf } from '../public/js/engine/glide.js';
import { UNITS, CHAPTERS, DURATION, MOMENT, PLACES, hourAt } from '../public/js/midway/battle.js';
import { MARKED, clockAt, standing } from '../public/js/midway/chart.js';
import { CARVED, LOOKS, SLOTS, carve, dyeTable } from '../public/js/midway/crew.js';
import { MAN, POSES } from '../public/js/midway/drill.js';
import { kit } from '../public/js/midway/scene.js';
import { DECKS, SHIPS, halfDeck, ship } from '../public/js/midway/ships.js';
import { PROPS, prop } from '../public/js/midway/props.js';
import { STAGES, eyeAt, stageAt } from '../public/js/midway/stages.js';
import { PLANES, plane } from '../public/js/midway/wings.js';
import { nobodySnaps } from './snaps.mjs';

const dyes = dyeTable(), army = buildArmy(UNITS), unit = (id) => army.find((u) => u.id === id), hidden = (t) => t >= MOMENT.from && t < MOMENT.to;
// Where Next stops: a second before each following step, and the end. One of them is inside the close-up, which covers the picture.
const STOPS = [0, ...CHAPTERS.slice(1).map((c) => c.t - 1), DURATION].filter((t) => !hidden(t));
const SHAPES = [870 / 656, 390 / 343]; // a laptop's picture and a phone's

/** Everything in the picture at a second: the things, the men, and where the reader's eye is. */
function look(t, clock = 3) {
  const { stage } = stageAt(t), e = eyeAt(t), eye = [e.x, e.y, e.z], things = [], men = [];
  const k = kit({
    near: (x, y, z) => Math.max(0.01, Math.hypot(x - e.x, y - e.y, z - e.z)), small: false,
    put: (name, x, y, z, size, turn, lean, roll) => things.push({ name, x, y, z, size, turn, lean, roll }),
    send: (name, row, g, d) => { if (name.endsWith('Head')) men.push({ x: d[0], y: d[1], z: d[2], size: d[3], numbers: [...d] }); },
  });
  k.clear(656, { t, clock, eye, hour: hourAt(t), inside: stage.indoors?.(eye) ? 1 : 0, on: stage.on }); stage.draw(k);
  return { stage, eye, things, men, k, planes: things.filter((q) => PLANES.includes(q.name)) };
}
const seconds = (step) => Array.from({ length: Math.floor(DURATION / step) }, (_, i) => i * step + step / 2).filter((t) => !hidden(t));
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const away = (q, eye) => Math.hypot(q.x - eye[0], q.y - eye[1], q.z - eye[2]);
const framed = (t, [x, y, z], shape, edge = 0) => { const q = project(view(camOf(eyeAt(t), {}, 6), shape).viewProj, x, y, z); return Boolean(q) && q[0] > -edge && q[0] < 1 + edge && q[1] > -edge && q[1] < 1 + edge; };

test('the pictures follow one another through the whole day, and never change where Next stops', () => {
  STAGES.reduce((a, b) => (assert.ok(b.from > a.from, b.id), b));
  assert.equal(STAGES[0].from, 0); assert.equal(new Set(STAGES.map((s) => s.id)).size, STAGES.length);
  for (const { id, from, to, eye } of STAGES) {
    assert.ok(eye[0][0] <= from && eye.at(-1)[0] >= Math.min(to, DURATION) - 1, `${id}: the eye has a path for all of it`);
    eye.reduce((a, b) => (assert.ok(b[0] >= a[0], `${id} runs forwards`), b));
  }
  for (const t of STOPS) assert.equal(eyeAt(t).leg, eyeAt(Math.min(DURATION, t + 0.3)).leg, `the picture changes just after ${t}s`);
});

test('every thing, every man and the eye have a finite place at every moment', () => {
  for (const t of seconds(0.5)) {
    const { stage, eye, things, men } = look(t); assert.ok(eye.every(Number.isFinite), `the eye at ${t}s`); assert.ok(things.length, `${stage.id} is empty at ${t}s`);
    for (const { name, ...at } of things) if (!Object.values(at).every(Number.isFinite)) assert.fail(`${name} at ${t}s: ${JSON.stringify(at)}`);
    for (const m of men) if (!m.numbers.every(Number.isFinite)) assert.fail(`a man in ${stage.id} at ${t}s`);
  }
});

test('the eye stands at the height of a man on a deck, and never in the sea or in someone’s face', () => {
  for (const t of seconds(0.5)) {
    const { stage, eye, men } = look(t), { on, floor = 0 } = stage;
    assert.ok(eye[1] > 0.5, `under water at ${t}s`);
    if (on && !stage.indoors) assert.ok(eye[1] - floor > 1.1 && eye[1] - floor < 2.6, `${stage.id} at ${t}s: the eye is ${(eye[1] - floor).toFixed(1)} m above the deck`);
    for (const m of men) if (Math.hypot(m.x - eye[0], m.z - eye[2]) < 1.5 && Math.abs(m.y + 1 - eye[1]) < 2) assert.fail(`${stage.id} at ${t}s: a man stands in the reader's face`);
  }
});

test('people or aircraft are close enough to touch at every stop, at the size they really were', () => {
  for (const t of STOPS) {
    const { stage, eye, men, planes } = look(t), close = [...men.filter((m) => away(m, eye) < 24 && SHAPES.every((s) => framed(t, [m.x, m.y + 1, m.z], s, 0.02))), ...planes.filter((p) => away(p, eye) < 45 && SHAPES.every((s) => framed(t, [p.x, p.y, p.z], s, 0.2)))];
    assert.ok(close.length >= 1, `${stage.id} at ${t}s: nobody is near`);
    for (const m of men) assert.ok(m.size / MAN > 0.9 && m.size / MAN < 1.1, 'a man is as tall as a man');
  }
});

test('nobody snaps from one pose to another: hands and feet go no faster than a blow, and nobody starts, stops or turns at once', () => {
  nobodySnaps({ men: (t) => { const l = look(t, t); return l.men.filter((m) => away(m, l.eye) < 25).map((m) => m.numbers); }, poses: POSES, man: MAN, until: DURATION, cuts: (t, was) => hidden(t) || eyeAt(t).leg !== eyeAt(was).leg, where: (t) => stageAt(t).stage.id });
});

test('men on a flight deck stand on it, not beside it', () => {
  for (const t of seconds(1)) {
    const { stage, men } = look(t); if (!DECKS[stage.on]) continue; const d = DECKS[stage.on], [y, a, b] = d.deck;
    for (const m of men) if (Math.abs(m.y - y) < 0.05 && (m.z < a || m.z > b || Math.abs(m.x) > halfDeck(d, m.z) + 0.6)) assert.fail(`${stage.id} at ${t}s: a man at ${m.x.toFixed(1)}, ${m.z.toFixed(1)} has nothing under him`);
  }
});

// Whose aircraft each picture may show. Those already shot down may still be falling.
const FLYING = {
  dawn: { zero: ['zeroAkagi'], val: ['valAkagi'] }, outbound: { kate: ['kateSoryu', 'kateHiryu'], val: ['valAkagi', 'valKaga'], zero: ['zeroSoryu', 'zeroHiryu', 'zeroAkagi', 'zeroKaga'] },
  gunpit: { kate: ['kateSoryu', 'kateHiryu'], zero: ['zeroSoryu', 'zeroHiryu', 'zeroAkagi', 'zeroKaga'], wildcat: ['marines'] }, lowpass: { avenger: ['avengers'], marauder: ['marauders'], zero: ['patrol'] },
  nearmiss: { dauntless: ['henderson'] }, columns: { dauntless: ['henderson'], zero: ['patrol'] }, scout: { jake: ['toneScout'] }, hangar: { kate: ['kateHiryu', 'kateSoryu'] },
  torpedoes: { devastator: (t) => (t < 72 ? ['vt8'] : ['vt6']), zero: ['patrol'] }, overhead: { dauntless: ['mcclusky'] }, answer: { val: ['hiryuVals'], zero: ['hiryuEscort'] }, yorktown: { val: ['hiryuVals'] },
  tomonaga: { kate: ['tomonaga'], zero: ['tomonagaEscort'] }, torpedoed: { kate: ['tomonaga'] }, afternoon: { dauntless: ['gallaher'] }, outofthesun: { dauntless: ['gallaher'] }, hiryu: { dauntless: ['gallaher'] },
};
test('no picture shows more aircraft than the battle says were still flying', () => {
  for (const t of seconds(0.5)) {
    const { stage, planes } = look(t), count = {}; for (const p of planes) count[p.name] = (count[p.name] ?? 0) + 1;
    for (const [type, n] of Object.entries(count)) {
      const said = FLYING[stage.id]?.[type], ids = typeof said === 'function' ? said(t) : said; assert.ok(ids, `${stage.id} shows a ${type} that nobody sent`);
      const left = ids.reduce((sum, id) => sum + unit(id).figures.filter((f) => f.falls + 4 > t).length, 0); assert.ok(n <= left, `${stage.id} at ${t}s: ${n} of ${left} ${type}s`);
    }
  }
});

test('the numbers people remember are in the pictures: 15 of Torpedo 8, one Avenger home, 18 and 10 from Hiryū, 24 from Enterprise', () => {
  const n = (t, type) => look(t).planes.filter((p) => p.name === type).length;
  assert.ok(n(64, 'devastator') === 15 && n(71.5, 'devastator') < n(64, 'devastator')); assert.equal(n(34, 'avenger'), 6); assert.equal(n(39.8, 'avenger'), 1);
  assert.equal(n(99, 'val'), 18); assert.equal(n(115, 'kate'), 10); assert.equal(n(131, 'dauntless'), 24); assert.equal(n(137, 'dauntless'), 24);
});

test('aircraft fly nose first, no faster than they could, and none appears or vanishes in plain sight', () => {
  for (const t of seconds(0.1)) {
    if (stageAt(t).stage.id === 'overhead' || eyeAt(t).leg !== eyeAt(t + 0.05).leg) continue;
    const was = look(t).planes, now = look(t + 0.05).planes, twin = (p, list) => list.filter((q) => q.name === p.name).reduce((best, q) => (!best || apart(p, q) < apart(p, best) ? q : best), null);
    for (const p of now) {
      const q = twin(p, was), v = q ? apart(p, q) / 0.05 : Infinity;
      if (v > 240) { assert.ok(!framed(t, [p.x, p.y, p.z], SHAPES[0], 0.02) || look(t).things.some((c) => c.name === 'cloud' && apart(c, p) < c.size * 1.3), `${p.name} comes out of nowhere at ${t.toFixed(1)}s`); continue; }
      const dx = p.x - q.x, dz = p.z - q.z, over = Math.hypot(dx, dz); if (over / 0.05 > 30) assert.ok((Math.sin(p.turn) * dx - Math.cos(p.turn) * dz) / over > 0.3, `${p.name} at ${t.toFixed(1)}s flies sideways`);
    }
    for (const p of was) { const q = twin(p, now); if (!q || apart(p, q) > 12) assert.ok(p.y < 1 || !framed(t, [p.x, p.y, p.z], SHAPES[0], 0.02), `${p.name} vanishes at ${t.toFixed(1)}s, ${p.y.toFixed(0)} m up`); }
  }
});

test('every bomb that hits Hiryū lands forward, and none of the ones before that touches her', () => {
  // A bomb lights the deck all at once; the fires after it grow.
  const seen = new Set(), flashes = new Set(); for (let t = 142; t < 149; t += 0.1) { const { k } = look(t); for (let i = 0; i < k.lamps.length; i += 4) { const at = `${k.lamps[i]} ${k.lamps[i + 2]}`; if (k.lamps[i + 3] > 1.5 && !seen.has(at)) flashes.add(at); if (k.lamps[i + 3]) seen.add(at); } }
  assert.equal(flashes.size, unit('gallaher').hits); for (const f of flashes) assert.ok(Number(f.split(' ')[1]) < -20, `a bomb at ${f}`);
  for (let t = 44.5; t < 50; t += 0.5) { const { things } = look(t), her = things.find((q) => q.name === 'hiryu'); for (const s of things) if (s.name === 'splash') assert.ok(Math.hypot(s.x - her.x, s.z - her.z) > 25, `a bomb on Hiryū at ${t}s`); }
});

test('ships hold their course and do not jump', () => {
  for (const t of seconds(0.5)) {
    if (eyeAt(t).leg !== eyeAt(t + 0.1).leg) continue; const ships = (l) => l.things.filter((q) => SHIPS.includes(q.name)), was = ships(look(t)), now = ships(look(t + 0.1)); assert.equal(now.length, was.length, `a ship comes or goes at ${t}s`);
    now.forEach((q, i) => assert.ok(q.name === was[i].name && apart(q, was[i]) < 4 && Math.abs(q.turn - was[i].turn) < 0.05, `${q.name} jumps at ${t}s`));
  }
});

test('a torpedo in the air hangs under an aircraft flying low, and two of them hit Yorktown', () => {
  let carried = 0; for (const t of seconds(0.5)) { const { stage, things, planes } = look(t); if (!['torpedoes', 'torpedoed'].includes(stage.id)) continue; for (const q of things) if (q.name === 'torpedo') { carried++; assert.ok(q.y < 40 && planes.some((p) => apart(p, q) < 2.5), `a torpedo with no aircraft at ${t}s`); } }
  assert.ok(carried > 50); const struck = new Set(); for (let t = 125; t < 126.6; t += 0.1) for (const q of look(t).things) if (q.name === 'splash' && Math.abs(Math.abs(q.x) - 17) < 1 && q.size > 50) struck.add(q.z); assert.equal(struck.size, 2);
});

test('a name stands in the picture, near what it names, and belongs to the step', () => {
  for (const t of STOPS) {
    const { stage } = stageAt(t), names = Object.entries(stage.names(t)), { focus } = CHAPTERS[chapterAt(CHAPTERS, t)]; if (stage.id !== 'gunpit') assert.ok(names.length, `no name at ${t}s`);
    for (const [id, at] of names) { assert.ok(unit(id)?.label, `${id} has no name`); assert.ok(focus.includes(id), `${id} is not part of the step at ${t}s`); for (const s of SHAPES) assert.ok(framed(t, at, s), `${id} is out of the picture at ${t}s`); }
  }
});

test('the page can say where the reader stands at every second, and mark it on the small chart', () => {
  assert.ok(MARKED.length > 8); assert.equal(clockAt(0), '4:30 am'); assert.equal(clockAt(110), '12:00 pm');
  for (let t = 0; t <= DURATION; t += 0.5) {
    const { where, at } = standing(t), by = stageAt(t).stage.by(t); assert.match(where, /^(On|In|By|Beside|High above) .{6,}[^.]$/); assert.ok(unit(by) || PLACES[by], by);
    assert.ok(at.length === 2 && at.every((v) => Number.isFinite(v) && Math.abs(v) <= 75), `${by} at ${t}s: ${at}`); assert.match(clockAt(t), /^\d{1,2}:\d[05] (am|pm)$/);
  }
});

test('every ship, aircraft and thing is a whole, finite mesh, and lighter from far off', () => {
  for (const [names, make] of [[SHIPS, ship], [PLANES, plane], [PROPS, prop]]) for (const name of names) {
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
