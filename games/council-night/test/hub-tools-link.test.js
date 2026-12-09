// The Tools menu (the phone sheet and the wide-screen side pane share one pane) links back to the Game Night main page:
// same tab, a .btn (48px+), a real link so Tab reaches it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../public/js/table_ui.js', import.meta.url), 'utf8');
const pane = src.slice(src.indexOf('function toolsPane'), src.indexOf('<div class="tool-grid">'));

test('Table Tools menu holds an All games link to the hub', () => {
  assert.match(pane, /<a class="btn ghost" href="https:\/\/gamenight\.hatethespurs\.com\/">All games<\/a>/);
  assert.doesNotMatch(pane, /target=/);
});
