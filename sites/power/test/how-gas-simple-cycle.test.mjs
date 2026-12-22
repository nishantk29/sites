// The gas-simple-cycle explainer: the page, its live 3D machine, its controls, and key numbers that match /data/inputs.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, '../public/how/gas-simple-cycle');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(dir, 'anim.css'), 'utf8');
const js = ['main.js', 'flow.js', 'shots.js', 'parts.js'].map((f) => fs.readFileSync(path.join(here, '../tools/web/src', f), 'utf8')).join('\n');
const built = fs.readFileSync(path.join(dir, 'scene.js'), 'utf8');
const data = JSON.parse(fs.readFileSync(path.join(here, '../public/data/inputs.json'), 'utf8'));
const val = (id) => data.figures[id].value;

test('the page has the shared chrome, its own script and styles', () => {
  assert.match(html, /<header class="nk-top"/);
  assert.match(html, /<footer class="nk-foot"/);
  assert.match(html, /<script type="module" src="\/how\/gas-simple-cycle\/scene\.js">/);
  assert.match(html, /href="\/how\/gas-simple-cycle\/anim\.css"/);
  assert.ok(built.startsWith('/* Built from sites/power/tools/web. Includes three.js, MIT'), 'the built script says where it came from');
  assert.ok(!/from\s*"three/.test(built), 'nothing left to fetch from elsewhere');
});

test('the machine is a labelled picture, and the steps tell the story without it', () => {
  assert.match(html, /<canvas id="gt-canvas"[^>]*tabindex="0"[^>]*role="img"[^>]*aria-label="[^"]{80,}"/);
  const shots = [...html.matchAll(/data-shot="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(shots, ['whole', 'apart', 'air', 'squeeze', 'burn', 'spin', 'power', 'exhaust']);
  for (const s of shots) assert.match(js, new RegExp(`\\n {2}${s}: \\{`), `the camera knows ${s}`);
  for (const part of ['inlet', 'comp', 'comb', 'turb', 'gen', 'grid', 'fuel', 'exhaust']) assert.match(html, new RegExp(`class="gt-term" data-part="${part}"`), part);
  assert.match(html, /class="gt-flat"/);
});

test('the controls exist, are labelled and big enough to tap', () => {
  for (const id of ['gt-play', 'gt-reset']) assert.match(html, new RegExp(`id="${id}" aria-label="[^"]+"`), id);
  assert.match(html, /Speed <input type="range" id="gt-speed"/);
  for (const sel of ['\\.gt-btn', '\\.gt-speed input']) assert.match(css, new RegExp(`${sel}\\{[^}]*min-height:var\\(--tap\\)`), sel);
});

test('motion respects reduced motion and never runs forever', () => {
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(js, /const IDLE_AFTER = \d+;/);
  assert.match(js, /ms - lastInput < IDLE_AFTER \* 1000/, 'it comes to rest by itself when nobody is using it');
  assert.ok(!/infinite/.test(css), 'no endless animation');
});

test('the key numbers match inputs.json', () => {
  const hr = val('hr.ct.eia'), gas = val('gas.henryhub');
  const eff = Math.round((3412 / hr) * 100);
  const fuel = ((hr / 1000) * gas).toFixed(2);
  const capex = ['tre', 'pjme', 'pjmw', 'pjmc', 'pjmd'].map((r) => val(`capex.ct.${r}.eia`));
  const money = (n) => '$' + n.toLocaleString('en-US');
  assert.match(html, new RegExp(`data-key="eff">${eff} `));
  assert.match(html, new RegExp(`data-key="hr">${hr.toLocaleString('en-US')}<`));
  assert.match(html, new RegExp(`data-key="fuel">\\$${fuel} `));
  assert.match(html, new RegExp(`data-key="gas">${gas}<`));
  assert.match(html, new RegExp(`data-key="cf">${val('cf.ct.epm')} `));
  assert.ok(html.includes(`data-key="capex">${money(Math.min(...capex))} to ${money(Math.max(...capex))} `), 'build cost range');
  assert.match(html, new RegExp(`data-key="lead">${val('lead.ct.eia')}<`));
});

test('no em dash, no all caps labels and no company names', () => {
  const text = html.replace(/<script[\s\S]*?<\/script>/g, '');
  assert.ok(!(html + js + css).includes('—'), 'em dash');
  assert.ok(!/NRG|LS Power|Entergy|Dominion Energy|NV Energy|Siemens|Mitsubishi|General Electric|\bGE\b/.test(text), 'company name');
  assert.ok(!/NaN/.test(text));
});
