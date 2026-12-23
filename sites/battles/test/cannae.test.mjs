// Cannae teaches its strategy: one short lesson per chapter, the idea in one sentence, and where else it was used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHAPTERS, LESSONS, STRATEGY, IDEA } from '../public/js/cannae/battle.js';

const page = readFileSync(new URL('../public/cannae/index.html', import.meta.url), 'utf8');

test('every chapter has a lesson of what each side wanted and why it worked', () => {
  assert.equal(LESSONS.length, CHAPTERS.length);
  for (const line of LESSONS) for (const key of ['hannibal', 'rome', 'why']) assert.ok(line[key] && line[key].length < 140, `${key}: short lines`);
});

test('the page names the strategy, ends on the idea in one sentence, and says where else it was used', () => {
  assert.equal(STRATEGY, 'Surround them');
  assert.ok(page.includes('The strategy: surround them'));
  assert.ok(page.includes(IDEA.replace(/^L/, 'l')), 'the idea is on the page');
  assert.equal(IDEA.split('. ').length, 1, 'one sentence');
  assert.match(page, /First Panipat/);
  assert.match(page, /Schlieffen/);
});

test('the page has no paper look: it uses the shared full-screen theatre', () => {
  assert.match(page, /href="\/css\/theatre\.css"/);
});
