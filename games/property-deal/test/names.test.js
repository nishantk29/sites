// Property Deal is original: none of the names, card titles or colour-set names of a published board or card game.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const BANNED = [
  'monopoly', 'hasbro', 'boardwalk', 'park place', 'mr. monopoly', 'just say no', 'deal breaker', 'sly deal',
  'forced deal', 'debt collector', 'birthday', 'pass go', 'double the rent', 'railroad', 'utility',
];
const ROOT = join(import.meta.dirname, '..');

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

test('no published-game names in the game, its rules or its help page', () => {
  const targets = [...files(join(ROOT, 'public')).filter((p) => /\.(js|html|css)$/.test(p)), join(ROOT, 'RULES.md'), join(ROOT, 'README.md')];
  for (const file of targets) {
    if (file.includes(`${join('public', 'js', 'card-table')}`)) continue;
    const text = readFileSync(file, 'utf8').toLowerCase();
    for (const word of BANNED) assert.equal(text.includes(word), false, `${word} found in ${file}`);
  }
});
