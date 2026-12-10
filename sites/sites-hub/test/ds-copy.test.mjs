// The hub serves a pinned copy of the shared design system. This test fails if the copy
// drifts from packages/nk-design-system or if ds.lock names a different version.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const hub = path.resolve(here, '..');
const source = path.resolve(hub, '../../packages/nk-design-system');
const copy = path.join(hub, 'public/ds');

test('ds.lock names the version of the source package', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(source, 'package.json'), 'utf8'));
  const lock = fs.readFileSync(path.join(copy, 'ds.lock'), 'utf8');
  assert.match(lock, new RegExp(`^nk-design-system v${pkg.version.replace(/\./g, '\\.')} [0-9a-f]{40}\\n?$`));
});

test('CSS and font copies match the source package byte for byte', () => {
  for (const rel of ['css/tokens.css', 'css/base.css', 'css/components.css', 'css/chrome.css', 'fonts/geist-var.woff2']) {
    assert.deepEqual(
      fs.readFileSync(path.join(copy, rel)),
      fs.readFileSync(path.join(source, rel)),
      `${rel} drifted from packages/nk-design-system; re-copy it and update ds.lock`,
    );
  }
});
