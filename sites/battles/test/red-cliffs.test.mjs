import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildArmy, poseAt, place, chapterAt } from '../public/js/engine/timeline.js';
import { UNITS, CHAPTERS, DURATION, RIVER, MEN_PER_FIGURE, LESSONS, WHAT_IF } from '../public/js/red-cliffs/battle.js';

const army = buildArmy(UNITS, 208);
const unit = (id) => army.find((u) => u.id === id);
const standing = (id, t) => unit(id).figures.filter((f) => f.falls > t).length;
const at = (id, t) => poseAt(unit(id).keys, t);
const north = (x) => RIVER.mid(x) - RIVER.half;
const south = (x) => RIVER.mid(x) + RIVER.half;

test('every unit has a finite place at every second, inside the painting', () => {
  for (const u of army) for (let t = 0; t <= DURATION; t++) {
    const pose = poseAt(u.keys, t);
    for (const f of u.figures) {
      const [x, z] = place(pose, f.u, f.v);
      assert.ok(Math.abs(x) <= 75 && Math.abs(z) <= 72, `${u.id} at ${t}s is off the field: ${x}, ${z}`);
    }
  }
});

test('keys run forwards in time and chapters cover the whole battle', () => {
  for (const u of army) u.keys.reduce((a, b) => (assert.ok(b.t > a.t, u.id), b));
  assert.equal(CHAPTERS[0].t, 0);
  CHAPTERS.reduce((a, b) => (assert.ok(b.t > a.t, b.title), b));
  assert.ok(CHAPTERS.at(-1).t < DURATION);
  assert.equal(chapterAt(CHAPTERS, DURATION), CHAPTERS.length - 1);
});

test('every chapter names units that exist, so their labels can show', () => {
  const ids = new Set(UNITS.map((u) => u.id));
  for (const c of CHAPTERS) {
    assert.ok(c.focus?.length, `${c.title} has a focus`);
    for (const id of c.focus) assert.ok(ids.has(id), `${c.title} names ${id}`);
  }
});

test('the numbers on the page match the figures in the picture', () => {
  const men = (ids) => ids.reduce((n, id) => n + unit(id).figures.length, 0) * MEN_PER_FIGURE;
  // Zhou Yu's own estimate of Cao Cao's force was 220,000 to 240,000.
  assert.equal(men(['caoFleet', 'caoArmy', 'caoHorse']), 220000);
  // 30,000 under Zhou Yu and up to 20,000 with Liu Bei and Liu Qi.
  assert.equal(men(['zhouFleet']), 30000);
  assert.equal(men(['liuBei']), 20000);
  // The fire ships are drawn one for one: ten, as the later chronicle has it.
  assert.equal(unit('fireShips').figures.length, 10);
});

test('once moored, each fleet lies in the water on its own side of the river', () => {
  for (let t = 30; t <= 58; t += 4) {
    const cao = at('caoFleet', t), zhou = at('zhouFleet', t);
    assert.ok(cao.z < RIVER.mid(cao.x) && cao.z > north(cao.x) - 1, `Cao Cao's fleet at ${t}s`);
    assert.ok(zhou.z > RIVER.mid(zhou.x) && zhou.z < south(zhou.x) + 1, `Zhou Yu's fleet at ${t}s`);
  }
  assert.ok(at('caoArmy', 40).z < north(0), 'the camp is on the north bank');
});

test('the first clash is in midstream and Cao Cao draws back north afterwards', () => {
  assert.ok(Math.abs(at('caoFleet', 20).z - at('zhouFleet', 20).z) < 12, 'the fleets meet');
  assert.ok(at('caoFleet', 30).z < at('caoFleet', 20).z, 'Cao Cao withdraws to the north bank');
});

test('the fire ships leave the south bank and reach the moored fleet before it burns', () => {
  const start = at('fireShips', 44), strike = at('fireShips', 64), fleet = at('caoFleet', 64);
  assert.ok(start.z > RIVER.mid(start.x), 'they start on the allied side');
  assert.ok(Math.abs(strike.z - fleet.z) < 4 && Math.abs(strike.x - fleet.x) < fleet.w / 2, 'they reach the fleet');
  assert.equal(standing('fireShips', 60), 10, 'ten ships set out');
  assert.equal(standing('fireShips', 80), 0, 'and all ten burn');
  assert.ok(standing('caoFleet', 60) > 100, 'the fleet is whole until the fire');
});

test('the fire starts where the ships strike and spreads along the line', () => {
  // Checked on the data the renderer starts from: losses come after the strike, not before.
  assert.ok(standing('caoFleet', 63) > standing('caoFleet', 76));
  assert.ok(standing('caoFleet', 76) > standing('caoFleet', 90));
});

test('Zhou Yu crosses only after the fire has taken hold', () => {
  assert.ok(at('zhouFleet', 64).z > RIVER.mid(at('zhouFleet', 64).x), 'still on the south side at the strike');
  assert.ok(at('zhouFleet', 86).z < RIVER.mid(at('zhouFleet', 86).x), 'across by the end of the fire');
});

test('losses follow the histories: the fleet is lost, the allies come through', () => {
  const share = (ids) => ids.reduce((n, id) => n + standing(id, DURATION), 0) / ids.reduce((n, id) => n + unit(id).figures.length, 0);
  assert.ok(share(['caoFleet']) < 0.15, 'almost no ships are left');
  assert.ok(share(['caoArmy']) > 0.3 && share(['caoArmy']) < 0.6, 'more than half of the army, not all of it');
  assert.ok(share(['zhouFleet', 'liuBei']) > 0.85, 'the allies lose few');
});

test('the retreat ends in the north-west, towards Huarong, with the allies behind it', () => {
  const army0 = at('caoArmy', 60), army1 = at('caoArmy', DURATION), horse = at('caoHorse', DURATION), liu = at('liuBei', DURATION);
  assert.ok(army1.x < army0.x - 30 && army1.z < army0.z - 20, 'north-west of the camp');
  assert.ok(horse.z <= army1.z, 'the horsemen lead the way out');
  assert.ok(liu.z > army1.z && liu.z < north(liu.x), 'Liu Bei follows on the north bank');
});

test('the battle closes on a column marching up the road to Huarong, with the allied fleet following upstream', () => {
  const army = at('caoArmy', DURATION), fleet = at('zhouFleet', DURATION), crossed = at('zhouFleet', 83);
  assert.ok(army.w > army.d * 8 && army.a > 20 && army.a < 60, 'a long thin column, turned to the north-west');
  assert.ok(army.wild < 0.3, 'marching, no longer scattered');
  assert.ok(fleet.x < crossed.x - 20 && fleet.z < RIVER.mid(fleet.x), 'the fleet has moved upstream along the north bank');
});

test('the same moment always looks the same', () => {
  assert.deepEqual(buildArmy(UNITS, 208), buildArmy(UNITS, 208));
});

// The page itself: what it must say, whatever else changes. It is built by `node pages.mjs`.
const html = readFileSync(new URL('../public/red-cliffs/index.html', import.meta.url), 'utf8');
const prose = html.slice(html.indexOf('<div class="prose">'), html.indexOf('</main>'));
const section = (title) => { const from = prose.indexOf(`<h2>${title}</h2>`); assert.ok(from >= 0, `the page has "${title}"`); const to = prose.indexOf('<h2>', from + 4); return prose.slice(from, to < 0 ? undefined : to); };

test('the page keeps the history apart from the novel', () => {
  const part = section('History and the novel');
  assert.match(part, /Only in the novel/);
  for (const scene of ['east wind', 'boats of straw', 'chaining his ships', 'Guan Yu']) assert.ok(part.includes(scene), `names the novel's ${scene}`);
  // None of the novel's scenes is told as fact in the chapters.
  for (const c of CHAPTERS) assert.doesNotMatch(c.text, /Zhuge Liang|altar|straw|chain|Guan Yu/, c.title);
});

test('the page says what the art borrows from the time, and what it does not', () => {
  const part = section('About the art');
  assert.match(part, /not<\/em> how anyone in 208 would have painted/);
  assert.match(part, /lacquer ware of the Han dynasty/);
  assert.match(part, /do not say when in the day/);
});

test('the page says what is uncertain, marks its guess, and links its sources', () => {
  const doubt = section('What historians disagree about');
  for (const point of ['Where it happened', 'What decided it', 'How many fire ships', 'The dead']) assert.ok(doubt.includes(point), point);
  assert.match(doubt, /is a guess/);
  const links = section('Sources').match(/<a href="https:\/\/[^"]+"/g) || [];
  assert.ok(links.length >= 8, `eight sources are linked, found ${links.length}`);
  assert.ok(links.some((l) => l.includes('wikisource.org')), 'the Chinese text itself is one of them');
});

test('the page gives the numbers the picture is drawn from, in plain text', () => {
  assert.match(section('The numbers'), /220,000 to 240,000/);
  assert.match(section('Reading the picture'), /roughly <span id="scale">1000<\/span> men/);
  assert.doesNotMatch(prose.replace(/<[^>]+>/g, ''), /\u2014|NaN|undefined/, 'no em dash or stray value in the text');
});


test('each chapter teaches what both sides wanted and why it went as it did, and "what if" is marked as not history', () => {
  assert.equal(LESSONS.length, CHAPTERS.length);
  for (const line of [...LESSONS, ...Object.values(WHAT_IF)]) for (const key of ['cao', 'allies', 'why']) assert.ok(line[key].length > 5 && line[key].length < 110, line[key]);
  for (const line of LESSONS) assert.doesNotMatch(Object.values(line).join(' '), /Zhuge Liang|altar|straw|chain|Guan Yu/);
  assert.match(html, /What if\. A teaching aid, not history\./);
  assert.match(html, /The strategy: attack with fire/);
});
