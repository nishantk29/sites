// "Not set to light" is only dark when the device is dark too. A rule for :root:not([data-theme="light"]) that stands
// outside a prefers-color-scheme:dark block also runs on a light phone: Imposter Night's dropdown arrows were pale on
// pale that way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

// The selectors that name "not light" with no dark media query around them.
export function strayDark(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/"[^"]*"|url\([^)]*\)/g, (s) => (s === '"light"' ? s : '""'));
  const open = []; const stray = []; let from = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '{') {
      const head = text.slice(from, i).trim();
      const dark = open.some((h) => /prefers-color-scheme:\s*dark/.test(h));
      const everywhere = head.split(',').some((x) => x.trim() === ':root'); // the same rule for light and dark
      if (!everywhere && /(^|[\s,]):root:not\(\[data-theme="light"\]\)/.test(head) && !dark) stray.push(head);
      open.push(head); from = i + 1;
    } else if (text[i] === '}') { open.pop(); from = i + 1; } else if (text[i] === ';') from = i + 1;
  }
  return stray;
}

test('it finds a dark rule left outside the dark media query', () => {
  assert.deepEqual(strayDark(':root:not([data-theme="light"]) select{color:#fff}'), [':root:not([data-theme="light"]) select']);
  assert.deepEqual(strayDark('@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) select{color:#fff}}'), []);
});

test('no game or site uses its dark colours on a light device', () => {
  const found = [];
  for (const group of ['games', 'sites']) {
    for (const app of readdirSync(join(root, group))) {
      const dir = join(root, group, app, 'public');
      if (!existsSync(dir)) continue;
      for (const f of readdirSync(dir, { recursive: true })) {
        if (!String(f).endsWith('.css')) continue;
        for (const s of strayDark(readFileSync(join(dir, String(f)), 'utf8'))) found.push(`${group}/${app}/${f}: ${s}`);
      }
    }
  }
  assert.deepEqual(found, []);
});
