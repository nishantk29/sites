// A chosen option never looks like the page's main button (docs/requirements). The main button is solid ink; the kit
// gives a chosen one the game's accent and an ink ring, off the aria state, so what is seen and what is read out agree.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const files = (dir, ext) => readdirSync(join(ROOT, dir), { withFileTypes: true, recursive: true })
  .filter((f) => f.isFile() && f.name.endsWith(ext) && !f.parentPath.includes('node_modules')).map((f) => join(f.parentPath, f.name));
const games = readdirSync(join(ROOT, 'games'));
const css = games.flatMap((g) => { try { return files(`games/${g}/public`, '.css'); } catch { return []; } });
const js = games.flatMap((g) => { try { return files(`games/${g}/public`, '.js'); } catch { return []; } });

// every "selector{body}" with no nested braces, which is every plain rule, also inside @media
const rules = (text) => [...text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]]);
const CHOSEN = /\[aria-(pressed|checked|selected)="true"\]|:has\(input:checked\)|input:checked \+ span/;
export const inkChosen = (text) => rules(text).filter(([sel, body]) => sel.split(/,(?![^(]*\))/).some((s) => CHOSEN.test(s.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '')))
  && /background(-color)?:\s*var\(--f-ink\)/.test(body)).map(([sel]) => sel);
export const tintOverChosen = (text) => rules(text).filter(([sel, body]) => /\.f-std.*\.f-btn--secondary(?![\w-])/.test(sel) && /background(-color)?:/.test(body)
  && !/:disabled$/.test(sel) && !CHOSEN.test(sel)).map(([sel]) => sel);

test('the finders catch the faults they are for', () => {
  assert.equal(inkChosen('.a[aria-pressed="true"]{background:var(--f-ink)}').length, 1);
  assert.equal(inkChosen('.a:not([aria-pressed="true"]){background:var(--f-ink)}').length, 0);
  assert.equal(tintOverChosen('.f-std .x.f-btn--secondary{background:red}').length, 1);
  assert.equal(tintOverChosen('.f-std .x.f-btn--secondary:not([aria-pressed="true"]){background:red}').length, 0);
});

test('no game paints a chosen option like its main button', () => {
  assert.ok(css.length > 50);
  for (const f of css) assert.deepEqual(inkChosen(readFileSync(f, 'utf8')), [], f);
});

test('no game tints a chosen option back to a plain one', () => {
  for (const f of css) assert.deepEqual(tintOverChosen(readFileSync(f, 'utf8')), [], f);
});

test('an option is a secondary button whose state is the words true or false', () => {
  for (const f of js) {
    const text = readFileSync(f, 'utf8');
    assert.doesNotMatch(text, /'primary' : 'secondary', \{ 'aria-pressed'/, f);
    // the page helpers write a bare true as an empty attribute, which styles and screen readers do not see as pressed
    assert.doesNotMatch(text, /'aria-pressed': [\w.]+ === '?[\w.]+'?\s*[,}]/, f);
  }
});
