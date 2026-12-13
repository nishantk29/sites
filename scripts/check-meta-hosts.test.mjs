import test from 'node:test';
import assert from 'node:assert/strict';
import { pageProblems, checkAll, metaUrls } from './check-meta-hosts.mjs';

const head = (h) => `<link rel="canonical" href="https://${h}/"><meta property="og:url" content="https://${h}/"><meta property="og:image" content="https://${h}/icons/icon-512.png"><meta name="twitter:image" content="https://${h}/icons/icon-512.png">`;

test('reads canonical, og:url, og:image and twitter:image', () => {
  assert.deepEqual(metaUrls(head('a.example.com')).map(([k]) => k), ['canonical', 'og:url', 'og:image', 'twitter:image']);
});

test('a page on its own host has no problems; a stale host is named', () => {
  assert.deepEqual(pageProblems(head('gamenight.hatethespurs.com'), 'gamenight.hatethespurs.com'), []);
  const bad = pageProblems(head('games.hatethespurs.com'), 'gamenight.hatethespurs.com');
  assert.equal(bad.length, 4);
  assert.match(bad[0], /canonical is games\.hatethespurs\.com/);
});

test('every app in the repo points its meta at its own canonical host', () => {
  assert.deepEqual(checkAll(), []);
});
