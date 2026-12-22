// The pure part of scripts/header-align.e2e.mjs: what counts as misaligned. The browser run itself is in CI (browser-states).
import test from 'node:test';
import assert from 'node:assert/strict';
import { problems } from './header-align.e2e.mjs';

const good = { hin: { l: 48, r: 1232 }, logo: { l: 48, w: 32, h: 32 }, help: { r: 1232 }, fin: { l: 48, r: 1232 }, cred: { l: 48 }, made: { r: 1232 }, content: { l: 48, r: 1232 }, textPage: false };

test('one left and one right edge passes', () => assert.deepEqual(problems(good), []));
test('the hub bug: a header 80px off the content fails', () => {
  assert.match(problems({ ...good, content: { l: 32, r: 1248 } }).join(), /content left 32/);
  assert.match(problems({ ...good, content: { l: 32, r: 1248 } }).join(), /content right 1248 runs past/);
});
test('within 1px passes, 2px fails', () => {
  assert.deepEqual(problems({ ...good, logo: { l: 48.9, w: 32, h: 32 } }), []);
  assert.match(problems({ ...good, logo: { l: 50, w: 32, h: 32 } }).join(), /logo left/);
});
test('a text page is a reading column: left edge must match, it may be narrower', () => {
  assert.deepEqual(problems({ ...good, textPage: true, content: { l: 48, r: 688 } }), []);
  assert.match(problems({ ...good, textPage: true, content: { l: 320, r: 960 } }).join(), /content left 320/);
  assert.match(problems({ ...good, content: { l: 48, r: 688 } }).join(), /content right 688 is not/);
});
test('footer and logo size', () => {
  assert.match(problems({ ...good, cred: { l: 64 } }).join(), /Credits/);
  assert.deepEqual(problems({ ...good, cred: { l: good.cred.l + 80 }, footL: good.cred.l }), [], 'a Settings link before Credits is fine');
  assert.match(problems({ ...good, footL: good.cred.l + 16 }).join(), /first link/);
  assert.match(problems({ ...good, made: { r: 1200 } }).join(), /Made by/);
  assert.match(problems({ ...good, logo: { l: 48, w: 36, h: 36 } }).join(), /not 32x32/);
});
