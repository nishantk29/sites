// The pure part of scripts/header-align.e2e.mjs: what counts as misaligned. The browser run itself is in CI (browser-states).
import test from 'node:test';
import assert from 'node:assert/strict';
import { problems } from './header-align.e2e.mjs';

const good = { hin: { l: 48, r: 1232 }, home: { l: 48, w: 120, h: 44 }, help: { r: 1232 }, fin: { l: 48, r: 1232 }, cred: { l: 48 }, made: { r: 1232 }, content: { l: 48, r: 1232 }, textPage: false };

test('one left and one right edge passes', () => assert.deepEqual(problems(good), []));
test('the hub bug: a header 80px off the content fails', () => {
  assert.match(problems({ ...good, content: { l: 32, r: 1248 } }).join(), /content left 32/);
  assert.match(problems({ ...good, content: { l: 32, r: 1248 } }).join(), /content right 1248 runs past/);
});
test('within 1px passes, 2px fails', () => {
  assert.deepEqual(problems({ ...good, home: { l: 48.9, w: 120, h: 44 } }), []);
  assert.match(problems({ ...good, home: { l: 50, w: 120, h: 44 } }).join(), /home link left/);
});
test('a text page is a reading column: left edge must match, it may be narrower', () => {
  assert.deepEqual(problems({ ...good, textPage: true, content: { l: 48, r: 688 } }), []);
  assert.match(problems({ ...good, textPage: true, content: { l: 320, r: 960 } }).join(), /content left 320/);
  assert.match(problems({ ...good, content: { l: 48, r: 688 } }).join(), /content right 688 is not/);
});
test('footer, and the home link as a tap target', () => {
  assert.match(problems({ ...good, cred: { l: 64 } }).join(), /Credits/);
  const site = { ...good, cred: { l: good.cred.l + 80 } };
  assert.deepEqual(problems({ ...site, footFirst: good.cred }, 1, { family: false }), [], 'a Settings link before Credits is fine on a site');
  assert.match(problems({ ...site, footFirst: { l: good.cred.l + 16 } }, 1, { family: false }).join(), /footer row left/);
  assert.match(problems({ ...good, made: { r: 1200 } }).join(), /Made by/);
  assert.match(problems({ ...good, home: { l: 48, w: 120, h: 30 } }).join(), /under the 44px tap target/);
});
