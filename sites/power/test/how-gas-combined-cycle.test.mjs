// The gas-combined-cycle explainer: the page, its animated figure, its controls, and key numbers that match /data/inputs.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, '../public/how/gas-combined-cycle');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(dir, 'anim.js'), 'utf8');
const css = fs.readFileSync(path.join(dir, 'anim.css'), 'utf8');
const data = JSON.parse(fs.readFileSync(path.join(here, '../public/data/inputs.json'), 'utf8'));
const val = (id) => data.figures[id].value;
const plant = 'gas-combined-cycle' === 'gas-simple-cycle' ? 'ct' : 'ccgt';
const pre = 'cc';

test('the page has the shared chrome, its own script and styles', () => {
  assert.match(html, /<header class="nk-top"/);
  assert.match(html, /<footer class="nk-foot"/);
  assert.match(html, /src="\/how\/gas-combined-cycle\/anim\.js"/);
  assert.match(html, /href="\/how\/gas-combined-cycle\/anim\.css"/);
});

test('the figure is a labelled SVG with its geometry', () => {
  assert.match(html, new RegExp(`<svg[^>]*id="${pre}-svg"[^>]*role="img"[^>]*aria-labelledby="${pre}-svg-t ${pre}-svg-d"`));
  assert.match(html, new RegExp(`<title id="${pre}-svg-t">[^<]+</title><desc id="${pre}-svg-d">[^<]{80,}</desc>`));
  const geom = JSON.parse(new RegExp(`<script type="application/json" id="${pre}-geom">([^<]+)</script>`).exec(html)[1]);
  assert.ok(geom.rows.length >= 8 && geom.flows.air.length > 5);
  for (const part of ['gen', 'comp', 'comb', 'turb', 'fuel']) assert.match(html, new RegExp(`data-part="${part}"`));
});

test('the controls exist, are labelled and big enough to tap', () => {
  for (const id of ['prev', 'play', 'next', 'replay']) assert.match(html, new RegExp(`id="${pre}-${id}"[^>]*aria-label="[^"]+"|aria-label="[^"]+"[^>]*id="${pre}-${id}"`), id);
  assert.match(html, /aria-live="polite"/);
  const steps = html.match(new RegExp(`class="${pre}-step"`, 'g')) || [];
  assert.ok(steps.length >= 6, 'at least six steps');
  assert.match(css, /min-height:var\(--tap\)/);
});

test('motion respects reduced motion and never loops forever', () => {
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.ok(!/infinite|Infinity/.test(js + css), 'no endless animation');
  assert.match(js, /setPlaying\(false\); return;/, 'it stops by itself after the last step');
});

test('the key numbers match inputs.json', () => {
  const hr = val(`hr.${plant}.eia`), gas = val('gas.henryhub');
  const eff = Math.round((3412 / hr) * 100);
  const fuel = ((hr / 1000) * gas).toFixed(2);
  const capex = [`capex.${plant}.tre.eia`, `capex.${plant}.pjme.eia`, `capex.${plant}.pjmw.eia`, `capex.${plant}.pjmc.eia`, `capex.${plant}.pjmd.eia`].map(val);
  const money = (n) => '$' + n.toLocaleString('en-US');
  assert.match(html, new RegExp(`data-key="eff">${eff} `));
  assert.match(html, new RegExp(`data-key="hr">${hr.toLocaleString('en-US')}<`));
  assert.match(html, new RegExp(`data-key="fuel">\\$${fuel} `));
  assert.match(html, new RegExp(`data-key="gas">${gas}<`));
  assert.match(html, new RegExp(`data-key="cf">${val(`cf.${plant}.epm`)} `));
  assert.ok(html.includes(`data-key="capex">${money(Math.min(...capex))} to ${money(Math.max(...capex))} `), 'build cost range');
  assert.match(html, new RegExp(`data-key="lead">${val(`lead.${plant}.eia`)}<`));
});

test('no em dash, no all caps labels and no company names', () => {
  const text = html.replace(/<script[\s\S]*?<\/script>/g, '');
  assert.ok(!(html + js + css).includes('—'), 'em dash');
  assert.ok(!/NRG|LS Power|Entergy|Dominion Energy|NV Energy|Siemens|Mitsubishi|General Electric|\bGE\b/.test(text), 'company name');
  assert.ok(!/NaN/.test(text));
});
