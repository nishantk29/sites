// Reelmap takes the shared design system from packages/nk-design-system when it builds (scripts/build.mjs),
// rather than keeping a copy in public/. These checks keep it that way.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '..');
const source = path.resolve(root, '../../packages/nk-design-system');

describe('design system import', () => {
  it('ships no pasted copy of the package', () => {
    expect(existsSync(path.join(root, 'public/ds'))).toBe(false);
  });

  it('the build copies the package css and fonts to /ds', () => {
    const build = readFileSync(path.join(root, 'scripts/build.mjs'), 'utf8');
    expect(build).toContain("'../../packages/nk-design-system'");
    const pkg = JSON.parse(readFileSync(path.join(source, 'package.json'), 'utf8')) as { files: string[] };
    expect(pkg.files).toEqual(expect.arrayContaining(['css', 'fonts']));
    for (const rel of ['css/tokens.css', 'css/base.css', 'css/components.css', 'css/chrome.css', 'fonts/geist-var.woff2']) {
      expect(existsSync(path.join(source, rel)), `${rel} is missing from the package`).toBe(true);
    }
  });

  it('the page links the design system before its own CSS', () => {
    const html = readFileSync(path.join(root, 'src/client/index.html'), 'utf8');
    const order = ['/ds/css/tokens.css', '/ds/css/base.css', '/ds/css/components.css', '%CSS%'].map((href) => html.indexOf(`href="${href}"`));
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});
