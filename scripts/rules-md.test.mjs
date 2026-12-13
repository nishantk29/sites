// R-039 (the file half): every game except the hub has a RULES.md with real content. check-basics only warned. Whether the rules were
// checked against a named source has no convention to test yet, so that half of R-039 stays a gap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, apps } from './repo-files.mjs';

export const missing = (base = ROOT) => apps(base).filter((a) => a.startsWith('games/') && a !== 'games/hub').filter((a) => {
  const f = join(base, a, 'RULES.md');
  return !existsSync(f) || readFileSync(f, 'utf8').trim().split('\n').length < 5;
});

test('every game has a RULES.md of at least five lines', () => {
  assert.deepEqual(missing(), []);
  const tmp = mkdtempSync(join(tmpdir(), 'rules-'));
  mkdirSync(join(tmp, 'games/x'), { recursive: true });
  writeFileSync(join(tmp, 'games/x/wrangler.jsonc'), '{}');
  assert.deepEqual(missing(tmp), ['games/x'], 'a game with no RULES.md is caught');
});
