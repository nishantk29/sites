// Proves a second politician needs data only: build a registry from
// data/politicians plus the fake fixture, and render it with the same code.
import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRegistry } from '../scripts/build-registry.mjs';
import { DATA_DIR } from '../scripts/validate.mjs';
import { createApp } from '../src/app.js';
import { ROOT } from './helpers.js';

describe('second politician by data only', () => {
  it('renders /dummy-official/ and lists both on the index', async () => {
    const outFile = join(ROOT, 'test', '.tmp', 'registry-with-dummy.js');
    const { ids } = buildRegistry({ dirs: [DATA_DIR, join(ROOT, 'test', 'fixtures', 'politicians')], outFile });
    expect(ids).toEqual(['zohran-mamdani', 'dummy-official']);
    const { politicians } = await import(pathToFileURL(outFile).href);
    const app = createApp(politicians);

    const index = await (await app.fetch(new Request('https://x.example/'))).text();
    expect(index).toContain('<a href="/zohran-mamdani/">Zohran Mamdani</a>');
    expect(index).toContain('<a href="/dummy-official/">Dummy Official (test fixture)</a>');

    const res = await app.fetch(new Request('https://x.example/dummy-official/'));
    expect(res.status).toBe(200);
    const html = await res.text();
    for (const id of ['plant-trees', 'fill-potholes', 'first-tree-planted']) expect(html).toContain(`id="${id}"`);
    expect(html).toContain('Status: </span>In progress<');
    expect(html).toContain('Status: </span>Not started<');
    expect(html).toContain('<span class="label">Promises in office:</span> <a href="#fill-potholes">');
    expect(html).toContain('<option value="roads">Roads</option>');

    const filtered = await (await app.fetch(new Request('https://x.example/dummy-official/?topic=roads'))).text();
    expect(filtered).toContain('Showing 1 of 3 items.');
  });

  it('the shipped registry does not include the fixture', async () => {
    const { politicians } = await import('../src/generated/registry.js');
    expect(politicians.map((p) => p.id)).not.toContain('dummy-official');
  });
});
