import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { BATTLES } from '../battles.mjs';
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

for (const { slug } of BATTLES.filter((b) => b.ready)) {
  test(`${slug}: its first frame stands in the picture's place while the moving one loads`, () => {
    const page = read(`../public/${slug}/index.html`), stage = page.slice(page.indexOf('id="stage"'), page.indexOf('<canvas'));
    assert.ok(stage.includes(`srcset="/openings/${slug}-small.webp"`), 'a small one for a phone');
    assert.match(stage, new RegExp(`<img class="stage__still" src="/openings/${slug}\\.webp" alt=""`), 'behind the canvas, and silent, since the canvas has the words');
    assert.ok(statSync(new URL(`../public/openings/${slug}-small.webp`, import.meta.url)).size < 90_000, 'light on a phone');
    assert.ok(statSync(new URL(`../public/openings/${slug}.webp`, import.meta.url)).size < 200_000, 'light on a laptop');
  });
}

test('the names wait for the picture, and nothing fades when motion is turned off', () => {
  const css = read('../public/site.css'), js = read('../public/js/engine/player.js');
  assert.match(css, /\.stage:not\(\.is-drawn\) #labels[^{]*\{ visibility: hidden; \}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ #field \{ transition: none; \} \}/);
  assert.match(js, /!drawn && scene\.ready !== false/, 'art that is still being made does not count as drawn');
});
