import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatcher, isTypingTarget, WORD, MESSAGE } from './egg.js';

test('coyg fires once, case-insensitively, and resets after a hit', () => {
  const m = createMatcher();
  const out = [...'xCoYg'].map((k) => m(k));
  assert.deepEqual(out, [false, false, false, false, true]);
  assert.equal([...'coyg'].map((k) => m(k)).pop(), true);
});

test('partial and overlapping input does not fire early', () => {
  const m = createMatcher();
  assert.equal([...'coy'].some((k) => m(k)), false);
  assert.equal([...'cocoyg'].map((k) => m(k)).pop(), true);
});

test('non-character keys are ignored', () => {
  const m = createMatcher();
  assert.equal(m('Enter'), false);
  assert.equal(m(undefined), false);
});

test('typing fields are never the egg target', () => {
  assert.equal(isTypingTarget({ tagName: 'INPUT' }), true);
  assert.equal(isTypingTarget({ tagName: 'TEXTAREA' }), true);
  assert.equal(isTypingTarget({ tagName: 'SELECT' }), true);
  assert.equal(isTypingTarget({ tagName: 'DIV', isContentEditable: true }), true);
  assert.equal(isTypingTarget({ tagName: 'BUTTON' }), false);
  assert.equal(isTypingTarget(null), false);
});

test('word and message are the agreed text', () => {
  assert.equal(WORD, 'coyg');
  assert.equal(MESSAGE, 'Come on you Gunners');
});
