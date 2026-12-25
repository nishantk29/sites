// What moves in Cannae's usual picture, and why: nothing here may claim more than battle.js does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, place, poseAt } from '../public/js/engine/timeline.js';
import { view, project } from '../public/js/engine/camera.js';
import { UNITS, CHAPTERS, MOMENT, DURATION } from '../public/js/cannae/battle.js';
import { DO, stepTable, stepsAt } from '../public/js/cannae/limbs.js';
import { makeHost, doing, worn, VOLLEYS } from '../public/js/cannae/host.js';
import { FOLK } from '../public/js/cannae/folk.js';
import { VIEWS, viewAt } from '../public/js/cannae/views.js';

const army = buildArmy(UNITS), unit = (id) => army.find((u) => u.id === id);
const drawn = (t, clock = 0) => { const men = []; makeHost(army, { put: (kind, x, y, z, turn, size, what, beat, gait, a, fall) => men.push({ kind, x, z, what, beat, gait, fall }) }).people(t, clock); return men; };

test('a unit that stands does not walk, and one that marches does', () => {
  const steps = stepTable(poseAt, unit('legions').keys, DURATION);
  assert.equal(stepsAt(steps, 4).beat, stepsAt(steps, 16).beat, 'the legions stand until 18 s');
  assert.ok(stepsAt(steps, 28).beat - stepsAt(steps, 22).beat > 3, 'and march from 18 to 31 s');
  for (let t = 0; t < DURATION; t += 0.5) { const a = stepsAt(steps, t).beat, b = stepsAt(steps, t + 0.5).beat; assert.ok(b >= a - 1e-3 && b - a < Math.PI * 2 * 2.2 * 0.5 + 1e-3, `no more steps than legs can take at ${t}s`); }
  for (const m of drawn(8)) if (m.kind === 'legion') assert.equal(m.gait, 0, 'no legionary strides while the block stands');
});

test('every figure of the count is drawn once, and the dead lie where they fell', () => {
  const all = UNITS.reduce((n, u) => n + u.figures, 0);
  for (const t of [0, 20, 39, 60, 82, 100]) assert.equal(drawn(t).length, all, `all ${all} figures at ${t}s`);
  const lying = (t) => drawn(t).filter((m) => m.fall && Math.abs(m.fall) > 1.4).map((m) => `${m.x.toFixed(3)} ${m.z.toFixed(3)}`);
  const then = new Set(lying(86)), later = new Set(lying(98));
  assert.ok(then.size > 200, 'most of the legions are down by 86 s');
  for (const place of then) assert.ok(later.has(place), 'a man who has fallen is still there twelve seconds on');
  const fallen = army.reduce((n, u) => n + u.figures.filter((f) => f.falls <= 90).length, 0);
  assert.equal(drawn(90).filter((m) => m.fall).length, fallen, 'only men whose own moment has come are down');
});

test('what a man does follows his unit: javelins in the volleys, swords only after the lines meet', () => {
  const legions = unit('legions'), front = { speed: 0.6, wild: 0, press: 0, frontness: 0.95, rim: 0.1 };
  assert.equal(doing(legions, 10, { ...front, speed: 0 }), DO.stand);
  assert.equal(doing(legions, 24, front), DO.march);
  assert.equal(doing(legions, (VOLLEYS.pila[0] + VOLLEYS.pila[1]) / 2, front), DO.throw);
  assert.equal(doing(legions, 34, front), DO.fight);
  assert.equal(doing(legions, 34, { ...front, frontness: 0.1 }), DO.march, 'the rear ranks only press forward');
  assert.equal(doing(unit('africaWest'), 30, { ...front, speed: 0 }), DO.stand, 'the Africans wait at both ends until 40 s');
  assert.equal(doing(unit('africaWest'), 60, front), DO.fight);
  assert.ok(VOLLEYS.skirmish[0] >= CHAPTERS[1].t && VOLLEYS.pila[1] <= CHAPTERS[2].t + 1, 'the volleys sit where the chapters put them');
  assert.ok(drawn(20).some((m) => m.what === DO.throw) && !drawn(8).some((m) => m.what === DO.throw));
});

test('the floor is trodden bare only where units have fought or gone', () => {
  const out = new Float32Array(56);
  assert.ok(worn(army, 0, out).every((n) => n === 0), 'a whole floor at the start');
  worn(army, 95, out); let most = 0; for (let i = 3; i < 56; i += 4) most = Math.max(most, out[i]);
  assert.ok(most > 0.9, 'and stones lost where the legions died');
});

test('the camera stays near the men, rises for the close-up, and keeps what a step speaks of in the picture', () => {
  for (let i = 1; i < VIEWS.length; i++) assert.ok(VIEWS[i][0] >= VIEWS[i - 1][0], 'views are in order');
  for (const t of [MOMENT.from - 0.5, MOMENT.to + 0.3]) { const v = viewAt(t); assert.ok(v.pitch > 1.1 && Math.abs(v.x) < 2 && Math.abs(v.z) < 3, `high over the legions at ${t}s, to join the close-up`); }
  // the first step speaks of horsemen on both wings and Africans at both ends: the opening holds the whole line
  for (const [w, h] of [[390, 344], [375, 220], [1280, 560]]) for (const id of ['romanHorse', 'alliedHorse', 'heavyHorse', 'numidians', 'africaWest', 'africaEast', 'legions', 'centre']) {
    const p = poseAt(unit(id).keys, 0), q = project(view(viewAt(0), w / h).viewProj, p.x, 1, p.z);
    assert.ok(q && q[0] > 0.03 && q[0] < 0.97 && q[1] > 0.05 && q[1] < 0.95, `${id} is in the ${w} wide picture as the battle opens`);
  }
  for (const t of [9.5, 16, 22, 28, 33, 36, 96]) assert.ok(viewAt(t).dist < 30 && viewAt(t).pitch < 0.4, `near the ground at ${t}s`);
  for (const [w, h] of [[390, 344], [375, 220], [1280, 560]]) CHAPTERS.forEach((c, i) => {
    if (c.t >= MOMENT.from && c.t < MOMENT.to) return; // the close-up covers these
    const end = Math.min(MOMENT.from, i + 1 < CHAPTERS.length ? CHAPTERS[i + 1].t : DURATION), focus = c.focus || ['legions', 'centre'];
    for (let t = c.t + 2; t < end - 1; t += 2) {
      // the second step opens on its first sentence, the skirmishers, before it goes to the horsemen by the river
      const names = i === 1 && t < 18.5 ? ['velites', 'slingers'] : focus;
      const { viewProj } = view(viewAt(t), w / h);
      // a close view holds part of a unit, not its middle: count the men of it that stand in the picture
      const inside = (id) => { const p = poseAt(unit(id).keys, t); let n = 0; for (const f of unit(id).figures) { const [x, z] = place(p, f.u, f.v), q = project(viewProj, x, 1, z); if (q && q[0] > 0.03 && q[0] < 0.97 && q[1] > 0.05 && q[1] < 0.97) n++; } return n; };
      const seen = names.some((id) => inside(id) >= 8);
      assert.ok(seen, `eight men or more of ${names.join(' or ')} are in the ${w} wide picture at ${t}s`);
    }
  });
});

test('far figures are cheap: the plain drawing of a man is under 600 corners', () => {
  for (const k of ['legion', 'velite', 'gaul', 'spaniard', 'african', 'slinger']) assert.ok(FOLK[k][1].count < 600, `${k}: ${FOLK[k][1].count}`);
});
