// R-036: no Wordle, Connections, Murdoku, Cluedo, Catan, Hasbro, Monopoly or Krillion names anywhere in the repo (text or file names).
// Scans every tracked text file. A file that must name them (a test that bans them, the ledger, quiz data) is listed in
// scripts/banned-names-known.json with a reason. That list may only shrink: a listed file with no hit left fails until removed.
// Matching is case-aware on purpose: Title, lower or UPPER case only, so a camelCase identifier such as `clueDo` is not a hit.
// "Connections" is an ordinary word, so only its game uses are banned: "NYT Connections", or it as a page title or heading.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, trackedFiles, read } from './repo-files.mjs';

const NAMES = ['Wordle', 'Murdoku', 'Cluedo', 'Catan', 'Hasbro', 'Monopoly', 'Krillion'];
const forms = NAMES.flatMap((n) => [n, n.toLowerCase(), n.toUpperCase()]);
export const BANNED = new RegExp(`\\b(?:${forms.join('|')})\\b|\\bNYT Connections\\b|<(?:title|h1)[^>]*>\\s*Connections\\s*<`, 'g');

export const hits = (text) => [...new Set([...text.matchAll(BANNED)].map((m) => m[0].replace(/<[^>]*>/g, '').replace(/</g, '').trim() || m[0]))];

export function scan(base = ROOT, known = {}) {
  const found = {}; // file -> banned words
  for (const f of trackedFiles(base)) {
    const h = [...hits(read(base, f)), ...hits(f)];
    if (h.length) found[f] = [...new Set(h)];
  }
  return found;
}

const known = Object.fromEntries(JSON.parse(readFileSync(join(ROOT, 'scripts/banned-names-known.json'), 'utf8')).known.map((k) => [k.file, k.reason]));

test('the matcher catches the banned names and ignores identifiers', () => {
  assert.deepEqual(hits('Play Wordle or Catan'), ['Wordle', 'Catan']);
  assert.deepEqual(hits('MONOPOLY and hasbro'), ['MONOPOLY', 'hasbro']);
  assert.deepEqual(hits('<h1>Connections</h1> and NYT Connections'), ['Connections', 'NYT Connections']);
  assert.deepEqual(hits('const clueDo = 1; WebSocket connections; Catania'), []);
});

test('no banned game name appears in any tracked file or file name, outside the known list', () => {
  const found = scan();
  const fresh = Object.entries(found).filter(([f]) => !known[f]).map(([f, w]) => `${f}: ${w.join(', ')}`);
  assert.deepEqual(fresh, [], `Remove the name, or (if the file must name it) add the file to scripts/banned-names-known.json with a reason:\n${fresh.join('\n')}`);
  const stale = Object.keys(known).filter((f) => !found[f]);
  assert.deepEqual(stale, [], `No banned name left in these files; remove them from scripts/banned-names-known.json: ${stale.join(', ')}`);
});
