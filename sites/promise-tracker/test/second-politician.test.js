// Adding a person is still data only: a file under data/politicians and, once the check has run, a record in
// data/checks.json. Without a rule and a check, the same file shows nothing.
import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRegistry } from '../scripts/build-registry.mjs';
import { DATA_DIR } from '../scripts/validate.mjs';
import { createApp } from '../src/app.js';
import { ROOT } from './helpers.js';

const criteria = { metric: 'order-exists', source: 'nycgov-page', kind: 'exists', params: { phrase: 'Test Order 1' }, evidenceUrl: 'https://www.nyc.gov/test-order-1', cadence: 'yearly' };

describe('second politician by data only', () => {
  it('appears once one item has a rule and an agreeing check, and shows only that item', async () => {
    const outFile = join(ROOT, 'test', '.tmp', 'registry-with-dummy.js');
    const { ids } = buildRegistry({ dirs: [DATA_DIR, join(ROOT, 'test', 'fixtures', 'politicians')], outFile });
    expect(ids).toContain('dummy-official');
    const { politicians } = await import(pathToFileURL(outFile).href);
    const page = (app, path) => app.fetch(new Request(`https://x.example${path}`));

    const none = createApp(politicians, { checks: { items: {} }, today: () => '2026-12-21' });
    expect((await page(none, '/dummy-official/')).status).toBe(404);
    expect(await (await page(none, '/')).text()).not.toContain('Dummy Official');

    const withRule = politicians.map((p) => (p.id !== 'dummy-official' ? p : { ...p, items: p.items.map((i) => (i.id === 'first-tree-planted' ? { ...i, criteria } : i)) }));
    const checks = { items: { 'dummy-official/first-tree-planted': { checkedAt: '2026-12-20', ok: true, status: 'kept', source: 'nycgov-page', url: criteria.evidenceUrl } } };
    const app = createApp(withRule, { checks, today: () => '2026-12-21' });
    const html = await (await page(app, '/dummy-official/')).text();
    expect(html).toContain('<h1 class="rc-who__name">Dummy Official (test fixture)</h1>');
    expect(html).toContain('id="first-tree-planted"');
    expect(html).not.toContain('id="plant-trees"');
    expect(html).toContain('<b>2 more are held back.</b>');
    expect(html).toContain('Last checked <time datetime="2026-12-20">Dec 20, 2026</time>');
    expect(html).toMatch(/<footer class="nk-foot">[\s\S]*Made by hatethespurs/);
    expect(await (await page(app, '/')).text()).toContain('href="/dummy-official/"');
    const item = await (await page(app, '/dummy-official/first-tree-planted/')).text();
    expect(item).toContain('The promise this moves forward');
    expect(item).toContain('Plant a tree in every fictional park');
  });

  it('the shipped registry does not include the fixture', async () => {
    const { politicians } = await import('../src/generated/registry.js');
    expect(politicians.map((p) => p.id)).not.toContain('dummy-official');
  });
});
