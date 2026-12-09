// The Host Menu (gear) sheet links back to the Game Night main page: same tab, a .btn (48px+), a real link so Tab reaches it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const host = readFileSync(new URL('../public/js/host.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
const sheet = host.slice(host.indexOf('function settingsSheet'), host.indexOf('function restartSheet'));
const list = sheet.slice(sheet.indexOf('<div class="menu-list">'), sheet.indexOf('<div class="rules">'));

test('settings sheet menu list holds an All games link to the hub, after the other rows', () => {
  assert.match(list, /<a class="btn ghost" href="https:\/\/gamenight\.hatethespurs\.com\/">\$\{ui\('caret-down', 'ui-back'\)\} All games<\/a>\s*<\/div>/);
  assert.doesNotMatch(list, /target=/);
  assert.match(css, /\n\.btn\{[^}]*min-height:48px/);
});
