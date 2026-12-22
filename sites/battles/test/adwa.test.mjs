import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, poseAt, place, chapterAt } from '../public/js/engine/timeline.js';
import { UNITS, CHAPTERS, DURATION, MEN_PER_FIGURE, PLACES } from '../public/js/adwa/battle.js';
import { heightAt, HILLS } from '../public/js/adwa/land.js';

const army = buildArmy(UNITS, 1896);
const unit = (id) => army.find((u) => u.id === id);
const at = (id, t) => poseAt(unit(id).keys, t);
const side = (name) => army.filter((u) => u.side === name);
const count = (units) => units.reduce((n, u) => n + u.figures.length, 0);
const standing = (units, t) => units.reduce((n, u) => n + u.figures.filter((f) => f.falls > t).length, 0);
const gap = (a, b, t) => Math.hypot(at(a, t).x - at(b, t).x, at(a, t).z - at(b, t).z);
const soldiers = (name) => side(name).filter((u) => !['gun', 'court', 'staff'].includes(u.kind));

test('every unit has a finite place at every second, inside the painted cloth', () => {
  for (const u of army) for (let t = 0; t <= DURATION; t++) {
    const pose = poseAt(u.keys, t);
    for (const f of u.figures) {
      const [x, z] = place(pose, f.u, f.v);
      assert.ok(Math.abs(x) <= 75 && Math.abs(z) <= 72, `${u.id} at ${t}s is off the field: ${x}, ${z}`);
    }
  }
});

test('keys run forwards in time and chapters cover the whole battle', () => {
  for (const u of army) u.keys.reduce((a, b) => (assert.ok(b.t > a.t, `${u.id} at ${b.t}`), b));
  for (const u of army) assert.ok(u.keys.at(-1).t <= DURATION, u.id);
  assert.equal(CHAPTERS[0].t, 0);
  CHAPTERS.reduce((a, b) => (assert.ok(b.t > a.t), b));
  assert.ok(CHAPTERS.at(-1).t < DURATION);
  assert.equal(chapterAt(CHAPTERS, DURATION), CHAPTERS.length - 1);
});

test('the strengths match the sources: 14,519 under Baratieri, about 100,000 under Menelik', () => {
  const italy = count(soldiers('italy')) * MEN_PER_FIGURE, ethiopia = count(soldiers('ethiopia')) * MEN_PER_FIGURE;
  assert.ok(Math.abs(italy - 14519) <= 300, `Italy ${italy}`);
  assert.ok(ethiopia >= 90000 && ethiopia <= 110000, `Ethiopia ${ethiopia}`);
  // The four columns, from the Italian official count (Enciclopedia Italiana): 4,076, 2,493, 3,800 and 4,150.
  assert.equal(count([unit('albertone'), unit('turitto')]), 41);
  assert.equal(count([unit('arimondi')]), 25);
  assert.equal(count([unit('dabormida')]), 38);
  assert.equal(count([unit('ellena'), unit('galliano')]), 41);
  // 56 guns in eleven batteries; one painted gun is one battery.
  assert.equal(count(side('italy').filter((u) => u.kind === 'gun')), 11);
});

test('Albertone ends up far ahead of the pass he was meant to hold, and alone', () => {
  const [px, pz] = PLACES.kidaneMeretPass;
  const a = at('albertone', 20);
  assert.ok(Math.hypot(a.x - px, a.z - pz) > 22, 'well west of the pass on the sketch map');
  assert.ok(gap('albertone', 'arimondi', 20) > 35, 'out of reach of the centre');
  assert.ok(at('turitto', 17).x < at('albertone', 17).x - 15, 'the vanguard goes further still');
});

test('the first charges are driven back before the reserve comes in', () => {
  const m = unit('makonnen');
  const xs = [25, 28, 31, 34, 37, 40].map((t) => poseAt(m.keys, t).x);
  for (let i = 1; i < xs.length; i++) assert.ok((xs[i] - xs[i - 1]) * (i % 2 ? -1 : 1) > 0, 'forward, then back');
  assert.ok(at('shewa', 40).x < -40, 'the reserve is still held back at half past nine');
  assert.ok(at('shewa', 52).x > -25, 'and then goes in');
  assert.ok(standing([unit('gebeyehu')], 40) < 10, 'the vanguard is cut down');
});

test('Albertone is surrounded on the slope of Semayata before he breaks', () => {
  const a = at('albertone', 54);
  assert.ok(at('makonnen', 54).x < a.x, 'front, to the west');
  assert.ok(at('tekle', 54).z > a.z, 'round the south');
  assert.ok(at('taytu', 54).z < a.z, 'on the north');
  assert.equal(standing([unit('gunsA')], 60), 0, 'the guns are lost');
  assert.ok(at('albertone', 80).x > 40, 'what is left goes back east');
});

test('Dabormida goes down the wrong valley and a gap opens behind him', () => {
  const [vx, vz] = PLACES.mariamShavitu;
  const d = at('dabormida', 50);
  assert.ok(Math.hypot(d.x - vx, d.z - vz) < 16, 'in the valley of Mariam Shavitu');
  assert.ok(gap('dabormida', 'albertone', 50) > 55, 'nowhere near the brigade he was sent to help');
  assert.ok(gap('dabormida', 'arimondi', 50) > 30, 'and cut off from the centre');
  const [sx, sz] = PLACES.belahSpur;
  const m = at('makonnen', 68);
  assert.ok(Math.hypot(m.x - sx, m.z - sz) < 6, 'Ethiopians on the spur of Belah, between the two');
});

test('the centre is hit from three sides and gives way about noon', () => {
  const a = at('arimondi', 76);
  assert.ok(at('shewa', 76).x < a.x && at('guard', 76).z > a.z + 10 && at('makonnen', 76).z < a.z, 'front, left and right');
  assert.ok(at('arimondi', 100).x > 50 && at('ellena', 100).x > 50, 'both brigades go back east');
  assert.ok(gap('oromo', 'ellena', 92) < 22, 'the horsemen ride into the retreat');
});

test('Dabormida fights on after the rest are gone, and is taken from behind', () => {
  assert.ok(at('dabormida', 84).x < 0, 'still in the valley at one in the afternoon');
  assert.ok(at('arimondi', 84).alive < 0.6, 'when the centre has already broken');
  const d = at('dabormida', 92);
  assert.ok(at('makonnen', 92).x > d.x && at('mengesha', 92).x < d.x, 'enemies east and west of him');
  assert.ok(at('dabormida', 94).x < at('dabormida', 90).x, 'the last charge goes forward, to the west');
  assert.ok(at('dabormida', 112).x > 40 && at('dabormida', 112).z < -55, 'the retreat is to the north-east');
});

test('the dead follow the sources: about 6,000 under Baratieri, 4,000 to 7,000 under Menelik', () => {
  const dead = (name) => (count(soldiers(name)) - standing(soldiers(name), DURATION)) * MEN_PER_FIGURE;
  assert.ok(dead('italy') >= 5500 && dead('italy') <= 6600, `Italy ${dead('italy')}`);
  assert.ok(dead('ethiopia') >= 4000 && dead('ethiopia') <= 7000, `Ethiopia ${dead('ethiopia')}`);
  assert.equal(standing(army, 0), count(army), 'nobody has fallen at the start');
});

test('the emperor, the empress and the clergy are never among the fallen', () => {
  assert.equal(standing([unit('court')], DURATION), 8);
});

test('the land is where the battle needs it', () => {
  for (const name of ['abbaGarima', 'semayata', 'raio', 'belah', 'eshasho', 'shelloda']) {
    const [x, z] = PLACES[name];
    assert.ok(heightAt(x, z) > 5, `${name} is a mountain`);
  }
  for (const name of ['adwa', 'mariamShavitu', 'gundapta', 'rebbiArienni', 'kidaneMeretPass']) {
    const [x, z] = PLACES[name];
    assert.ok(heightAt(x, z) < 3.2, `${name} is low ground: ${heightAt(x, z)}`);
  }
  assert.ok(HILLS.every((h) => Math.abs(h.x) < 80 && Math.abs(h.z) < 76));
  // Nobody is asked to stand on a summit: the fighting was on slopes, saddles and valley floors.
  for (const u of army) for (let t = 0; t <= DURATION; t += 2) {
    const p = poseAt(u.keys, t);
    assert.ok(heightAt(p.x, p.z) < 7.5, `${u.id} at ${t}s stands at height ${heightAt(p.x, p.z).toFixed(1)}`);
  }
});

test('the same moment always looks the same', () => {
  assert.deepEqual(buildArmy(UNITS, 1896), buildArmy(UNITS, 1896));
});
