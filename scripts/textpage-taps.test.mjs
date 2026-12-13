// Credits and other text pages: a link inside a list item (the credits list) is a 44px tap target, in the games' kit and the sites' design system.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { componentCss } from '../packages/foundation/components.mjs';

for (const [p, tap, file] of [['f-', 'var(--f-tap)', 'packages/game-kit/family.css'], ['nk-', 'var(--tap)', 'packages/nk-design-system/css/chrome.css']]) {
  test(`${p} text page list links are tap-sized`, () => {
    const rule = `.${p}textpage li > a{display:inline-flex;align-items:center;min-height:${tap}}`;
    assert.ok(componentCss(p).includes(rule));
    assert.ok(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').includes(rule), `${file} is stale: run npm run sync-foundation`);
  });
}
