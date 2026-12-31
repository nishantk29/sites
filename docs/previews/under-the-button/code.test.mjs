import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, testTap } from './code.js';

const start = { likes: 128, heart: 'white', message: '' };
const good = 'likes = likes + 1\nheart = "red"\nmessage = "You liked this"';

test('the starting code passes the test', () => {
  assert.deepEqual(run(good, start).state, { likes: 129, heart: 'red', message: 'You liked this' });
  assert.equal(testTap(good).pass, true);
});
test('counting twice fails the test and says why', () => {
  assert.match(testTap('likes = likes + 2\nheart = "red"').why, /gave 130/);
});
test('times binds before plus', () => {
  assert.equal(run('likes = 2 + 3 * 4', start).state.likes, 14);
});
test('curly quotes from a phone keyboard work', () => {
  assert.equal(run('heart = \u201cblue\u201d', start).state.heart, 'blue');
});
test('mistakes are explained and change nothing', () => {
  for (const bad of ['heart = "red', 'likes = likes +', 'likes + 1', 'x = 1', 'heart = red', 'likes = "a" * 2', 'likes = alert(1)']) {
    const out = run(bad, start);
    assert.match(out.error, /^Line 1: /, bad);
    assert.equal(out.state, start);
  }
});
