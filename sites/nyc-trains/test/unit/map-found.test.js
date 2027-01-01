import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// On 2026-12-31 a station typed with Directions open was listed under the whole form, behind a phone's keyboard.
test('what the map search finds sits right under the search box, above the Directions form', () => {
  const html = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
  expect(html.indexOf('id="map-found"')).toBeGreaterThan(html.indexOf('id="dir-toggle"'));
  expect(html.indexOf('id="map-found"')).toBeLessThan(html.indexOf('id="dir-form"'));
});
