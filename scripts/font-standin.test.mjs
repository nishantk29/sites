// Nothing moves when a game's fonts arrive: each has a stand-in of the same width next in line (scripts/font-standin.mjs),
// and text is held back until its own font is here (owner ask 2026-12-26: "The fonts should load" "before being shown").
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(import.meta.dirname, '..');
const kit = fs.readFileSync(path.join(ROOT, 'packages/game-kit/family.css'), 'utf8');
const faces = (css) => [...css.matchAll(/@font-face\s*\{[^}]*\}/g)].map((m) => m[0]);
const standIns = (css, name) => faces(css).filter((f) => f.includes(`font-family:"${name}"`) && /size-adjust:[\d.]+%/.test(f) && /local\("ArialMT"\)|local\("Arial-BoldMT"\)/.test(f));

test('the kit: Rubik has a regular and a bold stand-in, first after it wherever it is named', () => {
  assert.equal(standIns(kit, 'Text stand-in').length, 2);
  for (const m of kit.matchAll(/--f-(?:ui|display)-font:"Rubik",([^;]*)/g)) assert.match(m[1], /^"Text stand-in",/);
});

for (const game of fs.readdirSync(path.join(ROOT, 'games'))) {
  const dir = path.join(ROOT, 'games', game, 'public');
  if (!fs.existsSync(dir)) continue;
  const css = fs.readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  test(`${game}: text waits for its font, and the title face has a stand-in`, () => {
    for (const f of faces(css).filter((x) => x.includes('url('))) assert.match(f, /font-display:block/, f);
    for (const m of css.matchAll(/--f-display-font:"([^"]+)","([^"]+)"/g)) assert.equal(m[2], m[1] === 'Rubik' ? 'Text stand-in' : 'Title stand-in', m[0]);
    if (/--f-display-font:"(?!Rubik")/.test(css)) assert.equal(standIns(css, 'Title stand-in').length, 1);
  });
}
