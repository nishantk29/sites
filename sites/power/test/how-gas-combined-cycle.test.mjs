// The gas-combined-cycle explainer: the page, its live 3D plant, its controls, and key numbers that match /data/inputs.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARROWS } from '../tools/web/src/cc-arrows.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, '../public/how/gas-combined-cycle');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(dir, 'anim.css'), 'utf8') + fs.readFileSync(path.join(dir, '../machine.css'), 'utf8');
const js = ['combined.js', 'cc-scene.js', 'cc-shots.js', 'stage.js', 'gas.js', 'flow.js', 'air.js', 'parts.js'].map((f) => fs.readFileSync(path.join(here, '../tools/web/src', f), 'utf8')).join('\n');
const built = fs.readFileSync(path.join(dir, 'scene.js'), 'utf8');
const data = JSON.parse(fs.readFileSync(path.join(here, '../public/data/inputs.json'), 'utf8'));
const val = (id) => data.figures[id].value;

test('the page has the shared chrome, its own script and styles', () => {
  assert.match(html, /<header class="nk-top"/);
  assert.match(html, /<footer class="nk-foot"/);
  assert.match(html, /<script type="module" src="\/how\/gas-combined-cycle\/scene\.js">/);
  assert.match(html, /href="\/how\/gas-combined-cycle\/anim\.css"/);
  assert.match(html, /href="\/how\/machine\.css"/);
  assert.ok(built.startsWith('/* Built from sites/power/tools/web. Includes three.js, MIT'), 'the built script says where it came from');
  assert.ok(!/from\s*"three/.test(built), 'nothing left to fetch from elsewhere');
  for (const [, file] of built.matchAll(/from"(\.\.\/\.\.\/3d\/[\w-]+\.js)"/g)) assert.ok(fs.existsSync(path.join(dir, file)), `${file}, the part shared with the other machine pages, is there`);
  assert.match(fs.readFileSync(path.join(dir, '../../3d/three-LICENSE.txt'), 'utf8'), /MIT License[\s\S]*three\.js authors/, 'three.js ships with its licence');
});

test('the machine is a labelled picture, and the steps tell the story without it', () => {
  assert.match(html, /<canvas id="gt-canvas"[^>]*tabindex="0"[^>]*role="img"[^>]*aria-label="[^"]{80,}"/);
  const shots = [...html.matchAll(/data-shot="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(shots, ['intro', 'whole', 'apart', 'gas', 'heat', 'boil', 'steam', 'cool', 'out']);
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1, 'one h1');
  for (const s of shots) assert.match(js, new RegExp(`\\n {2}${s}: \\{`), `the camera knows ${s}`);
  for (const part of ['comp', 'comb', 'turb', 'gen', 'grid', 'exhaust', 'hrsg', 'drum', 'steam', 'stack', 'st', 'gen2', 'cond', 'water']) assert.match(html, new RegExp(`class="gt-term" data-part="${part}"`), part);
  assert.match(html, /class="gt-flat"/);
});

test('without 3D graphics or scripts there is a still picture in its place', () => {
  const posters = [...html.matchAll(/(?:srcset|src)="\/how\/gas-combined-cycle\/(poster-[a-z-]+\.jpg)"/g)].map((m) => m[1]);
  assert.deepEqual(posters.sort(), ['poster-dark-wide.jpg', 'poster-dark.jpg', 'poster-light-wide.jpg', 'poster-light.jpg']);
  for (const f of posters) {
    const size = fs.statSync(path.join(dir, f)).size;
    assert.ok(size > 10_000 && size < 200_000, `${f} is a real picture and a light one (${size} bytes)`);
  }
  assert.match(css, /\.gt\.is-live \.gt-poster\{display:none\}/, 'the still picture gives way to the live machine');
  assert.match(css, /\.gt:not\(\.is-live\) canvas\{display:none\}/);
  assert.match(js, /catch \(err\) \{ root\.classList\.add\('is-flat'\)/, 'a failed start says so on the page');
});

test('pointing at a part names it, and pressing it goes to its step', () => {
  const names = js.match(/const NAMES = \{([^}]+)\}/)[1], steps = js.match(/const STEP_OF = \{([^}]+)\}/)[1];
  const shots = new Set([...html.matchAll(/data-shot="(\w+)"/g)].map((m) => m[1]));
  for (const part of ['inlet', 'comp', 'comb', 'fuel', 'turb', 'shaft', 'gen', 'grid', 'exhaust', 'hrsg', 'drum', 'steam', 'stack', 'st', 'gen2', 'cond', 'water']) {
    assert.match(names, new RegExp(`\\b${part}: '[A-Z][a-z ]+'`), `${part} has a plain name`);
    const step = steps.match(new RegExp(`\\b${part}: '(\\w+)'`));
    assert.ok(step && shots.has(step[1]), `${part} leads to a step on the page`);
  }
});

test('the wide layout is the same test in the styles and the script', () => {
  const q = js.match(/const wideQ = window\.matchMedia\('([^']+)'\)/)[1].replace(/\s/g, '');
  assert.ok(css.replace(/\s/g, '').includes(`@media${q}{`), q);
});

test('it draws less when frames come slowly', () => {
  assert.match(js, /function pace\(sec\)/);
  assert.match(js, /renderer\.shadowMap\.autoUpdate = false/, 'shadows are redrawn only while parts move');
});

test('the controls exist, are labelled and big enough to tap', () => {
  for (const id of ['gt-back', 'gt-next', 'gt-play']) assert.match(html, new RegExp(`class="nk-btn nk-btn--(primary|secondary)" id="${id}"`), `${id} is a shared button, 52px tall`);
  assert.equal((html.match(/nk-btn--primary/g) || []).length, 1, 'one primary button');
});

test('every step says what to watch, and its arrows can be drawn', async () => {
  const steps = [...html.matchAll(/<section class="gt-step[^"]*"[^>]*data-shot="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)];
  assert.ok(steps.length > 5);
  for (const [, shot, body] of steps) if (shot !== 'intro') assert.match(body, /<\/h2>\s*<p class="gt-watch"><strong>Watch:<\/strong> [^<]+\.<\/p>/, shot);
  for (const [shot, list] of Object.entries(ARROWS)) {
    assert.ok(steps.some((s) => s[1] === shot), `${shot} is a step on the page`);
    assert.ok(list.length <= 3, `${shot} has few enough arrows to follow`);
  }
});

test('motion respects reduced motion and never runs forever', () => {
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(js, /const IDLE_AFTER = \d+;/);
  assert.match(js, /ms - lastInput < IDLE_AFTER \* 1000/, 'it comes to rest by itself when nobody is using it');
  assert.ok(!/infinite/.test(css), 'no endless animation');
});

test('each part is built under the name the page uses for it', () => {
  for (const part of ['hrsg', 'drum', 'steam', 'stack', 'st', 'gen2', 'cond', 'water']) assert.match(js, new RegExp(`make\\('${part}'`), part);
  assert.match(js, /buildParts\(\{ stack: false \}\)/, 'the gas turbine comes without its own stack');
});

test('the key numbers match inputs.json', () => {
  const hr = val('hr.ccgt.eia'), gas = val('gas.henryhub');
  const eff = Math.round((3412 / hr) * 100);
  const fuel = ((hr / 1000) * gas).toFixed(2);
  const capex = ['tre', 'pjme', 'pjmw', 'pjmc', 'pjmd'].map((r) => val(`capex.ccgt.${r}.eia`));
  const money = (n) => '$' + n.toLocaleString('en-US');
  assert.match(html, new RegExp(`data-key="eff">${eff} `));
  assert.match(html, new RegExp(`data-key="hr">${hr.toLocaleString('en-US')}<`));
  assert.match(html, new RegExp(`data-key="fuel">\\$${fuel} `));
  assert.match(html, new RegExp(`data-key="gas">${gas}<`));
  assert.match(html, new RegExp(`data-key="cf">${val('cf.ccgt.epm')} `));
  assert.ok(html.includes(`data-key="capex">${money(Math.min(...capex))} to ${money(Math.max(...capex))} `), 'build cost range');
  assert.match(html, new RegExp(`data-key="lead">${val('lead.ccgt.eia')}<`));
});

test('no em dash, no all caps labels and no company names', () => {
  const text = html.replace(/<script[\s\S]*?<\/script>/g, '');
  assert.ok(!(html + js + css).includes('—'), 'em dash');
  assert.ok(!/NRG|LS Power|Entergy|Dominion Energy|NV Energy|Siemens|Mitsubishi|General Electric|\bGE\b/.test(text), 'company name');
  assert.ok(!/NaN/.test(text));
});
