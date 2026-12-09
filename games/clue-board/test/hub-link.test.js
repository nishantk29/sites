// The in-game menu (Host tools) links back to the Game Night main page: same tab, an f-btn (44px+ tap target), keyboard reachable.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ui = readFileSync(new URL('../public/js/game-ui.js', import.meta.url), 'utf8');
const tools = ui.slice(ui.indexOf('function hostTools'), ui.indexOf('function buzzControls'));

test('Host tools holds an All games link to the hub', () => {
  assert.match(ui, /const HUB = 'https:\/\/gamenight\.hatethespurs\.com\/';/);
  assert.match(tools, /h\('a', \{ class: 'f-btn f-btn--secondary', href: HUB \}, 'All games'\)/);
  assert.doesNotMatch(tools, /target:/);
});
