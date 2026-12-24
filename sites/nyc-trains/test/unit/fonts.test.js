// The site's own typefaces: served from the site, credited, never fetched from a font host, and never preloaded.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8');
const css = read('public/styles.css');
const faces = [...css.matchAll(/@font-face \{[^}]*url\("([^"]+)"\)/g)].map((m) => m[1]);

describe('fonts', () => {
  it('uses Barlow for text and Barlow Semi Condensed for headings', () => {
    expect(faces).toEqual(['/fonts/barlow-400.woff2', '/fonts/barlow-700.woff2', '/fonts/barlow-semi-condensed-700.woff2']);
    expect(css).toMatch(/--font: "Barlow"/);
    expect(css).toMatch(/--font-display: "Barlow Semi Condensed"/);
  });
  it('ships each file with its licence, and credits them', () => {
    const credited = JSON.parse(read('app.json')).credits.reusedCode.flatMap((c) => c.files);
    for (const f of [...faces, '/fonts/barlow-OFL.txt']) {
      expect(fs.statSync(new URL(`public${f}`, root)).size).toBeGreaterThan(1000);
      expect(credited).toContain(`public${f}`);
    }
  });
  // No font preload: WebKit (Safari, iPhones) sometimes never fires load on a page that has one when it is opened again at its own
  // address (PR 412). The faces load as soon as the stylesheet asks for them. Do not put the links back.
  it.each(['index.html', 'line.html', 'help.html', '404.html'])('%s does not preload a font and calls no font host', (page) => {
    const html = read(`public/${page}`);
    expect(html).not.toMatch(/<link[^>]+rel="preload"[^>]*as="font"/);
    expect(html).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
  });
});
