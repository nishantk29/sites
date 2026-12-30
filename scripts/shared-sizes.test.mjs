// The shared stylesheets set the sizes every site and game starts from (owner, 2026-12-28: readability first): controls
// are at least 48 by 48 pixels and the shared note under a game's buttons is body text. Playing cards are not shared
// controls (a hand of 13 cannot give each one 48 pixels), so packages/card-table is left out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const SHEETS = ['packages/game-kit/family.css', 'packages/game-kit/table.css', 'packages/nk-design-system/css/tokens.css',
  'packages/nk-design-system/css/base.css', 'packages/nk-design-system/css/chrome.css',
  'packages/nk-design-system/css/components.css', 'packages/nk-design-system/css/standard.css'];
const CONTROL = /btn|button|link| a$| a[:,]|summary|toggle|tap|credit/;

test('the tap tokens are 48px', () => {
  assert.match(read('packages/game-kit/family.css'), /--f-btn-h-sm:48px; --f-tap:48px/);
  assert.match(read('packages/nk-design-system/css/tokens.css'), /--tap: 48px;/);
});

test('no shared control is set smaller than 48px', () => {
  const small = [];
  for (const file of SHEETS) {
    for (const [, selector, body] of read(file).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      // A drawn mark inside a control (::before, an svg) is not what a finger aims at.
      if (!CONTROL.test(selector.trim()) || /::(before|after)| svg$| input$|__mark|__icon|__dot|__moon|__sun|> span$/.test(selector.trim())) continue;
      for (const [rule, px] of body.matchAll(/(?<![\w-])(?:min-height|min-width|height|width)\s*:\s*(\d+)px/g)) {
        if (Number(px) > 4 && Number(px) < 48) small.push(`${file}: ${selector.trim()} { ${rule} }`);
      }
    }
  }
  assert.deepEqual(small, []);
});

test('the note under a game\'s buttons is body text', () => {
  assert.match(read('packages/game-kit/family.css'), /\.f-home__note\{[^}]*font-size:var\(--f-fs-body\)/);
});
