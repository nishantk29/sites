// The yearly mix and the cost-of-money picture: the numbers in the words match the numbers in the data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { YEARS, NAMES, shares } from '../public/js/mix.js';
import { PLANTS, price } from '../public/js/loan.js';

const read = (p) => fs.readFileSync(new URL(`../public/${p}`, import.meta.url), 'utf8');

test('every year has five sources, and the words on the page match', () => {
  assert.equal(Object.keys(YEARS).length, 19);
  for (const v of Object.values(YEARS)) assert.equal(v.length, NAMES.length);
  assert.ok(shares(2007)[0] > 48 && shares(2007)[0] < 50, 'nearly half');
  assert.deepEqual(shares(2025).slice(0, 3).map(Math.round), [17, 41, 18]);
  const first = (test) => Number(Object.keys(YEARS).find((y) => test(YEARS[y])));
  assert.equal(first(([coal, gas]) => gas > coal), 2016);
  assert.equal(first(([coal, , , green]) => green > coal), 2020);
  assert.equal(Math.min(...Object.values(YEARS).map((v) => v[0])), YEARS[2024][0]);
  for (const n of ['2,016', '652', '737']) assert.ok(read('tech/index.html').includes(n), n);
});

test('the cost-of-money picture uses the calculator’s own figures', () => {
  const f = JSON.parse(read('data/inputs.json')).figures;
  const v = (id) => f[id].value;
  const [gas, wind, solar, nuclear] = PLANTS;
  assert.deepEqual([gas.build, wind.build, solar.build, nuclear.build], ['capex.ccgt.tre.eia', 'capex.wind_on.tre.t4', 'capex.solar.tre.eia', 'capex.nuclear.tre.t4'].map(v));
  assert.deepEqual([gas.fixed, wind.fixed, solar.fixed, nuclear.fixed].map(Math.round), ['fom.ccgt.eia', 'fom.wind.us.atb', 'fom.solar.eia', 'fom.nuc.us.atb'].map((id) => Math.round(v(id))));
  for (const [p, id] of [[gas, 'cf.ccgt.epm'], [wind, 'cf.wind.us'], [solar, 'cf.solar.epm'], [nuclear, 'cf.nuc.us']]) assert.ok(Math.abs(p.use * 100 - v(id)) < 1.5, id);
});

test('dearer money raises every price, nuclear most and gas least', () => {
  const rise = PLANTS.map((p) => price(p, 12).money - price(p, 6).money);
  assert.ok(rise.every((n) => n > 0));
  assert.equal(Math.max(...rise), rise[3]);
  assert.equal(Math.min(...rise), rise[0]);
});
