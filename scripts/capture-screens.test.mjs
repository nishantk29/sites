// capture-screens: argument parsing, and the workflow stays hand-started, secret-free and safe with its inputs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { parseArgs } from './capture-screens.mjs';

test('parses the base, the folder and name=path pairs', () => {
  const a = parseArgs(['--base', 'http://127.0.0.1:8790/', '--out', '/tmp/s', 'home=/', 'rules=/#/rules', 'join=/#/join/{code}']);
  assert.equal(a.base, 'http://127.0.0.1:8790');
  assert.deepEqual(a.screens.map((s) => s.name), ['home', 'rules', 'join']);
  assert.equal(a.screens[2].path, '/#/join/{code}');
});

test('rejects a screen without a name, a name with odd characters, and a missing base', () => {
  assert.throws(() => parseArgs(['--base', 'x', '--out', 'y', '/rules']));
  assert.throws(() => parseArgs(['--base', 'x', '--out', 'y', '../up=/']));
  assert.throws(() => parseArgs(['--out', 'y', 'home=/']));
});

test('capture-screens.yml is started by hand, deploys nothing and reads its inputs through env', () => {
  const wf = fs.readFileSync(new URL('../.github/workflows/capture-screens.yml', import.meta.url), 'utf8');
  assert.match(wf, /^on:\n\s+workflow_dispatch:/m);
  assert.doesNotMatch(wf, /^\s*(push|pull_request|schedule):/m);
  assert.doesNotMatch(wf, /wrangler deploy|CLOUDFLARE|secrets\./);
  for (const line of wf.split('\n').filter((l) => /\$\{\{ inputs\./.test(l))) assert.match(line, /^\s+[A-Z]+: \$\{\{ inputs\.\w+ \}\}$/, line);
});
