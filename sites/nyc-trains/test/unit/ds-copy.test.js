// The page serves a pinned copy of the design-system tokens and font. Fails if the copy drifts from the package.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const source = new URL('../../../../packages/nk-design-system/', import.meta.url);
const copy = new URL('../../public/ds/', import.meta.url);

describe('design-system copy', () => {
  it.each(['css/tokens.css', 'css/chrome.css', 'fonts/geist-var.woff2'])('%s matches the source package', (rel) => {
    expect(fs.readFileSync(new URL(rel, copy)).equals(fs.readFileSync(new URL(rel, source)))).toBe(true);
  });
  it('ds.lock names the package version', () => {
    const pkg = JSON.parse(fs.readFileSync(new URL('package.json', source), 'utf8'));
    expect(fs.readFileSync(new URL('ds.lock', copy), 'utf8')).toMatch(new RegExp(`^nk-design-system v${pkg.version.replace(/\./g, '\\.')} `));
  });
});
