// The small things that make a page look careless: a date split over two lines, a last word left alone, sources run
// together, a colour that means nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pages, tidy, tie, tail, PUBLIC } from '../tools/breaks.mjs';

const css = fs.readFileSync(path.join(PUBLIC, 'site.css'), 'utf8');
const PARTS = ['make', 'move', 'keep', 'pay', 'run'];

test('dates and numbers stay with what they belong to, and a short last word is not left alone', () => {
  assert.equal(tie('signed December 3, 2026, at 345 kV'), 'signed December&nbsp;3,&nbsp;2026, at 345&nbsp;kV');
  assert.equal(tie('Order 1920 (June 2026)'), 'Order&nbsp;1920 (June&nbsp;2026)');
  assert.equal(tail('and less current heats the wires less.'), 'and less current heats the wires&nbsp;less.');
  assert.equal(tail('It is known as an interconnection agreement.'), 'It is known as an interconnection agreement.');
});

test('every page has been through tools/breaks.mjs', () => {
  for (const f of pages()) { const t = fs.readFileSync(f, 'utf8'); assert.ok(tidy(t) === t, `${path.relative(PUBLIC, f)}: run node tools/breaks.mjs`); }
});

test('each part of the site has one colour, in light and dark, and its pages use no other behind their sections', () => {
  for (const p of PARTS) assert.equal(css.split(`[data-part="${p}"]{--tint:`).length - 1, 3, p);
  for (const f of pages()) {
    const t = fs.readFileSync(f, 'utf8'), name = path.relative(PUBLIC, f);
    assert.ok(!/<section class="stop"[^>]*data-tint/.test(t), `${name}: a section with a colour of its own`);
    if (t.includes('class="stop"')) assert.match(t, new RegExp(`<main id="main" class="dash lesson" data-part="(${PARTS.join('|')})">`), name);
  }
});

test('money is written the way it is said, sign first, with the unit in words', () => {
  for (const f of ['js/app.js', 'js/home.js', 'cost/index.html', 'cost/compare/index.html']) {
    const said = fs.readFileSync(path.join(PUBLIC, f), 'utf8').split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
    assert.ok(!/\$\/(kW|MW)-?(year|day|h)?\b/.test(said), `${f}: write "$ per kW", not "$/kW"`);
    assert.ok(!/(\)}|<\/b>|<\/span>) ?(<[^>]+>)*\$ per/.test(said), `${f}: the sign goes before the number`);
  }
  assert.match(fs.readFileSync(path.join(PUBLIC, 'js/app.js'), 'utf8'), /CONE is the cost of new entry/);
});

test('a phone gets one menu row under the top bar, and sources wait at the foot of the page', () => {
  for (const f of ['cost/index.html', 'grid/index.html', 'keep/index.html', 'run/index.html', 'tech/index.html']) {
    const page = fs.readFileSync(path.join(PUBLIC, f), 'utf8');
    assert.match(page, /<nav class="pw-steps"[^>]*><details class="pw-parts">/, `${f} folds the parts into the page row`);
    const at = page.search(/<details class="fold" id="(fold-)?sources"/);
    assert.ok(at > 0 && page.indexOf('<section class=', at) === -1, `${f} keeps its sources after every section`);
  }
});

test('the front and path pictures are built from the machine pages\' own models, so every drawing is in one style', () => {
  const front = path.join(PUBLIC, '../tools/web/front'), scene = fs.readFileSync(path.join(front, 'scene.js'), 'utf8'), machines = fs.readFileSync(path.join(front, 'machines.js'), 'utf8');
  assert.match(scene, /import \{ batteries, gasPlant, solarRows, windBlades, windTower \} from '\.\/machines\.js'/);
  for (const model of ['parts', 'cc-scene', 'wd-scene', 'bt-scene', 'sl-scene']) assert.match(machines, new RegExp(`from '\\.\\./src/${model}\\.js'`));
  const blades = scene.match(/BLADES = ([\d.]+)/)[1];
  assert.ok(fs.readFileSync(path.join(PUBLIC, 'js/town.js'), 'utf8').includes(`u * ${blades};`), 'the turning blades are the size of the drawn ones');
});

test('with larger text the front page still fits a phone', () => {
  const css = fs.readFileSync(new URL('../public/site.css', import.meta.url), 'utf8');
  // A plain rem floor grows with the reader's text size and pushed the picture and its names off the side.
  assert.match(css, /\.town__pic\{[^}]*width:clamp\(min\(20rem,100%\)/);
  assert.match(css, /\.town__bar\{display:flex;flex-wrap:wrap/);
});
