// The in-game Menu sheet links back to the Game Night main page: same tab, a family button (44px+), a real link so Tab reaches it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
const menu = app.slice(app.indexOf('const menu = view.menu'), app.indexOf('const dock = view.menu'));

test('Menu sheet holds an All games link to the hub, before End game', () => {
  assert.match(app, /const HUB = 'https:\/\/gamenight\.hatethespurs\.com\/';/);
  assert.match(menu, /<a class="f-btn f-btn--secondary" href="\$\{HUB\}">All games<\/a>\s*<button[^>]*data-act="end"/);
  assert.doesNotMatch(menu, /target=/);
});
