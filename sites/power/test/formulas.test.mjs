// Breakeven formulas against numbers worked out by hand (the arithmetic is written beside each).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crf, revenueRequirement, breakeven, grossConePerMwDay, midpoint } from '../public/js/calc.js';

const near = (a, b, tol = 0.001) => assert.ok(Math.abs(a - b) < tol, `${a} is not within ${tol} of ${b}`);

test('capital recovery factor', () => {
  // 1.08^20 = 4.660957; CRF = 0.08 x 4.660957 / (4.660957 - 1) = 0.372877 / 3.660957 = 0.101852
  near(crf(0.08, 20), 0.101852, 0.000001);
  // 1.08^30 = 10.062657; CRF = 0.805013 / 9.062657 = 0.088827
  near(crf(0.08, 30), 0.088827, 0.000001);
  // a 0 percent rate repays in equal parts: 1 / 20
  assert.equal(crf(0, 20), 0.05);
});

test('revenue requirement', () => {
  // 0.101852 x 1000 + 10 = 111.852 dollars per kW-year
  near(revenueRequirement({ capex: 1000, fom: 10, r: 0.08, n: 20 }), 111.852, 0.001);
});

test('breakeven for a gas plant', () => {
  // 111.852 / (8.76 x 0.60) = 111.852 / 5.256 = 21.281; + 3 variable O&M; + 6.5 x 3 = 19.5 fuel -> 43.781
  near(breakeven({ capex: 1000, fom: 10, vom: 3, heatRate: 6.5, gas: 3, cf: 0.6, r: 0.08, n: 20 }), 43.781, 0.001);
});

test('breakeven for solar has no fuel term', () => {
  // capex 1500, fixed O&M 20, 30 years: 0.088827 x 1500 + 20 = 153.24; / (8.76 x 0.25) = 153.24 / 2.19 = 69.97
  near(breakeven({ capex: 1500, fom: 20, vom: 0, cf: 0.25, r: 0.08, n: 30 }), 69.97, 0.01);
});

test('gross CONE per MW-day', () => {
  // 111.852 x 1000 / 365 = 306.44
  near(grossConePerMwDay(111.852), 306.44, 0.01);
});

test('midpoint', () => {
  assert.equal(midpoint(1002, 1262), 1132);
});

test('a missing input gives null, never NaN', () => {
  assert.equal(breakeven({ capex: 1000, fom: 10, vom: 3, heatRate: 6.5, gas: 3, cf: null, r: 0.08, n: 20 }), null);
  assert.equal(breakeven({ capex: 1000, fom: 10, vom: 3, cf: 0, r: 0.08, n: 20 }), null);
  assert.equal(crf(NaN, 20), null);
  assert.equal(grossConePerMwDay(null), null);
  assert.equal(midpoint(null, 5), null);
});
