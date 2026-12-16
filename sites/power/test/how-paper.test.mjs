// The technology How it works pages: section links like the rest of the site, and the paper theme (no stray greys).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SLUGS = ['gas-simple-cycle', 'gas-combined-cycle', 'solar', 'wind', 'battery', 'nuclear', 'hydro'];
const read = (p) => readFileSync(new URL(`../public/how/${p}`, import.meta.url), 'utf8');

test('every technology page carries the section links, with How it works as its section', () => {
  for (const s of SLUGS) {
    const nav = read(`${s}/index.html`).match(/<nav class="pw-sections" aria-label="Power sections">([\s\S]*?)<\/nav>/);
    assert.ok(nav, `${s} has the section links`);
    assert.deepEqual([...nav[1].matchAll(/href="([^"]+)"/g)].map((m) => m[1]), ['/cost/', '/how/', '/prices/'], s);
    assert.match(nav[1], /href="\/how\/" aria-current="true"/, s);
  }
});

test('each page sets its own technology accent with ink text, and has no hard-coded white or grey faces', () => {
  for (const s of SLUGS) {
    const css = read(`${s}/anim.css`);
    assert.match(css, /--accent:#[0-9A-F]{6};\s*--accent-ink:#1B1A17;\s*--tech-deep:#[0-9A-F]{6}/, s);
    assert.ok(!/#fff(fff)?\b/i.test(css), `${s} has no white faces`);
    assert.ok(!/--anatomy-(face|top|shade-\d|hi|mid|lo|faint):#/.test(css), `${s} neutrals come from the paper tokens`);
    assert.ok(!/stroke-width:3[;}]/.test(css), `${s} outlines are 2px`);
  }
});
