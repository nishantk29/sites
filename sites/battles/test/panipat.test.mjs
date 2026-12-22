import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildArmy, poseAt, place, chapterAt } from '../public/js/engine/timeline.js';
import { UNITS, CHAPTERS, DURATION, MEN_PER_FIGURE, CARTS, DITCH, SHOTS } from '../public/js/panipat/battle.js';
import { readFileSync } from 'node:fs';
import { cartLine } from '../public/js/panipat/ground.js';

// The page as it ships, and its words without the markup.
const html = readFileSync(new URL('../public/panipat/index.html', import.meta.url), 'utf8');
const words = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const army = buildArmy(UNITS, 1526);
const unit = (id) => army.find((u) => u.id === id);
const standing = (id, t) => unit(id).figures.filter((f) => f.falls > t).length;
const at = (id, t) => poseAt(unit(id).keys, t);
const side = (name) => army.filter((u) => u.side === name);
const men = (units, t = 0) => units.filter((u) => !['elephant', 'sultan', 'babur', 'gun'].includes(u.kind)).reduce((n, u) => n + standing(u.id, t), 0) * MEN_PER_FIGURE;

test('every unit has a finite place at every second, inside the picture', () => {
  for (const u of army) for (let t = 0; t <= DURATION; t++) {
    const pose = poseAt(u.keys, t);
    for (const f of u.figures) {
      const [x, z] = place(pose, f.u, f.v);
      assert.ok(Math.abs(x) <= 75 && Math.abs(z) <= 72, `${u.id} at ${t}s is off the field: ${x}, ${z}`);
    }
  }
});

test('keys run forwards in time, chapters cover the whole battle and name real units', () => {
  for (const u of army) u.keys.reduce((a, b) => (assert.ok(b.t > a.t, u.id), b));
  assert.equal(CHAPTERS[0].t, 0);
  assert.ok(CHAPTERS.at(-1).t < DURATION);
  assert.equal(chapterAt(CHAPTERS, DURATION), CHAPTERS.length - 1);
  CHAPTERS.reduce((a, b) => (assert.ok(b.t > a.t), b));
  for (const c of CHAPTERS) for (const id of c.focus || []) assert.ok(unit(id)?.label, `${c.title} points at ${id}, which has no name tag`);
});

test('the numbers drawn sit inside what the sources allow', () => {
  assert.ok(men(side('babur')) >= 12000 && men(side('babur')) <= 15000, `Babur ${men(side('babur'))}`);
  assert.ok(men(side('lodi')) >= 30000 && men(side('lodi')) <= 50000, `the Sultan ${men(side('lodi'))}`);
});

test('Babur stands behind his carts, with the ditch on his left hand', () => {
  for (const u of side('babur')) assert.ok(at(u.id, 0).z < CARTS.z, `${u.id} starts north of the cart line`);
  assert.ok(at('right', 0).x < at('centre', 0).x && at('centre', 0).x < at('left', 0).x, 'right wing west, left wing east');
  assert.ok(DITCH.from > at('left', 0).x, 'the ditch is beyond the left wing');
  for (const id of ['aliQuli', 'mustafa']) assert.ok(CARTS.gaps.some((g) => Math.abs(g - at(id, 0).x) < 1), `${id} fires through a gap`);
  assert.ok(at('mustafa', 0).x > at('aliQuli', 0).x, 'Mustafa is on the left of the centre');
});

test('the Sultan comes on, leans towards Babur’s right, and never crosses the carts', () => {
  assert.ok(at('lodiCentre', 28).z < at('lodiCentre', 12).z - 30, 'a fast advance north');
  assert.ok(at('lodiCentre', 28).x < at('lodiCentre', 12).x, 'leaning west');
  for (const u of side('lodi')) for (let t = 0; t <= DURATION; t++) {
    const pose = poseAt(u.keys, t);
    for (const f of u.figures) assert.ok(place(pose, f.u, f.v)[1] > CARTS.z + 2, `${u.id} is through the carts at ${t}s`);
  }
});

test('the reserve goes to the right when the advance leans that way', () => {
  assert.ok(Math.abs(at('reserve', 12).x) < 8);
  assert.ok(at('reserve', 26).x < -20);
});

test('the flanking parties end up behind the Sultan’s army, one from each end', () => {
  const rear = at('lodiFoot', 70).z;
  assert.ok(at('flankRight', 70).z > rear && at('flankLeft', 70).z > rear, 'both are south of his last line');
  assert.ok(at('flankRight', 52).x < at('lodiLeft', 52).x - 4, 'the right party passes outside his left wing');
  assert.ok(at('flankLeft', 52).x > at('lodiRight', 52).x + 4, 'the left party passes outside his right wing');
});

test('the Sultan’s wings are crowded into his centre', () => {
  const gap = (t) => at('lodiRight', t).x - at('lodiLeft', t).x;
  assert.ok(gap(76) < gap(40) * 0.5, `the army is half as wide: ${gap(40)} to ${gap(76)}`);
  assert.ok(at('lodiCentre', 76).wild === 1);
});

test('the guns fire while the armies are locked, not before or after', () => {
  for (const id in SHOTS) for (const t of SHOTS[id]) assert.ok(t >= CHAPTERS[4].t && t < CHAPTERS[5].t, `${id} at ${t}`);
});

test('the Sultan falls about noon and his men around him', () => {
  const fell = unit('sultan').figures[0].falls;
  assert.ok(fell > CHAPTERS[5].t && fell < CHAPTERS[6].t, `fell at ${fell}`);
  const died = 130 - standing('lodiCentre', DURATION);
  assert.ok(died * MEN_PER_FIGURE >= 5000, 'five or six thousand died around him');
});

test('losses: between Babur’s count and the later reports for the Sultan, few for Babur', () => {
  const dead = men(side('lodi'), 0) - men(side('lodi'), DURATION);
  assert.ok(dead >= 15000 && dead <= 22000, `the Sultan lost ${dead}`);
  const lost = men(side('babur'), 0) - men(side('babur'), DURATION);
  assert.ok(lost < 800, `Babur lost ${lost}`);
  assert.equal(standing('elephants', DURATION) >= 14, true, 'the elephants are mostly taken, not killed');
});

test('the same moment always looks the same', () => {
  assert.deepEqual(buildArmy(UNITS, 1526), buildArmy(UNITS, 1526));
});

test('the page says the painting style is later than the battle', () => {
  assert.match(words, /not a picture from 1526/);
  assert.match(words, /no picture of the battle survives from that time/);
  assert.match(words, /about 65 years later/);
});

test('the page says the main account is the winner’s own, and that the other side left none', () => {
  assert.match(words, /it is still the winner’s account/);
  assert.match(words, /Nothing written at the time survives from the Sultan’s side/);
  assert.match(words, /The main source, and one side’s/);
});

test('the page says what is uncertain and links its sources', () => {
  for (const doubt of ['The date.', 'Which way they faced.', 'Which side the Sultan leaned to.', 'What the guns did.', 'The dead.']) assert.ok(words.includes(doubt), doubt);
  const sources = html.slice(html.indexOf('<h2>Sources</h2>'));
  const links = [...sources.matchAll(/<a href="(https:\/\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(links.length >= 6, `sources are linked, found ${links.length}`);
  assert.ok(links.some((l) => l.includes('gutenberg.org')), 'the memoir itself is linked');
});

test('the numbers the page gives for the picture are the numbers drawn', () => {
  const thousands = (n) => Math.round(n / 1000).toLocaleString('en') + ',000';
  assert.ok(words.includes(`about ${thousands(men(side('babur')))} men for Babur`), thousands(men(side('babur'))));
  assert.ok(words.includes(`about ${thousands(men(side('lodi')))} for the Sultan`), thousands(men(side('lodi'))));
  const dead = men(side('lodi')) - men(side('lodi'), DURATION);
  assert.ok(dead > 19000 && dead < 20000 && words.includes('nearly 20,000 of the Sultan’s men dead'), `${dead} dead drawn`);
  assert.ok(words.includes(`The ${unit('elephants').figures.length} elephants stand for hundreds`));
  assert.ok(words.includes(`the ${cartLine(CARTS).filter((spot) => spot.kind === 'cart').length} carts for about 700`));
  assert.ok(words.includes(`One figure stands for about ${MEN_PER_FIGURE} soldiers`));
});

test('the page loads its fonts from its own folder', () => {
  const css = readFileSync(new URL('../public/css/panipat.css', import.meta.url), 'utf8');
  assert.doesNotMatch(html + css, /fonts\.googleapis|fonts\.gstatic/);
  for (const [, file] of css.matchAll(/url\("?(\/fonts\/[^")]+)"?\)/g)) readFileSync(new URL(`../public${file}`, import.meta.url));
});
