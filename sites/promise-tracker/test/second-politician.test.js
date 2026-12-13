// Proves a second politician needs data only: build a registry from
// data/politicians plus the fake fixture, and render it with the same code.
import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRegistry } from '../scripts/build-registry.mjs';
import { DATA_DIR, validatePolitician } from '../scripts/validate.mjs';
import { createApp } from '../src/app.js';
import { NOT_GATHERED, NOT_SOURCED } from '../src/render.js';
import { ROOT } from './helpers.js';

describe('second politician by data only', () => {
  it('renders /dummy-official/ and lists both on the index', async () => {
    const outFile = join(ROOT, 'test', '.tmp', 'registry-with-dummy.js');
    const { ids } = buildRegistry({ dirs: [DATA_DIR, join(ROOT, 'test', 'fixtures', 'politicians')], outFile });
    expect(ids).toEqual(['bill-de-blasio', 'david-dinkins', 'ed-koch', 'eric-adams', 'michael-bloomberg', 'rudy-giuliani', 'zohran-mamdani', 'dummy-official']);
    const { politicians, seats } = await import(pathToFileURL(outFile).href);
    const app = createApp(politicians, { seats });

    const index = await (await app.fetch(new Request('https://x.example/'))).text();
    expect(index).toMatch(/<a class="nk-official official official--scored" href="\/zohran-mamdani\/">[\s\S]*?<span class="nk-official__name">Zohran Mamdani<\/span>/);
    expect(index).toMatch(/<a class="nk-official official official--plain" href="\/dummy-official\/">[\s\S]*?<span class="nk-official__name">Dummy Official \(test fixture\)<\/span>/);

    const res = await app.fetch(new Request('https://x.example/dummy-official/'));
    expect(res.status).toBe(200);
    const html = await res.text();
    for (const id of ['plant-trees', 'fill-potholes', 'first-tree-planted']) expect(html).toContain(`id="${id}"`);
    expect(html).toContain('Status: </span>Working on it<');
    expect(html).toContain('Status: </span>Not started<');
    expect(html).toContain('<dt>Promises in office</dt><dd><a href="#fill-potholes">');
    expect(html).toContain('<option value="roads">Roads</option>');
    // 2 promise-type items reviewed < 5: no number
    expect(html).toContain('<p class="nk-score__none">Not enough data yet</p>');
    // no seat, no channels, no photo: those sections are simply absent
    expect(html).not.toContain('id="cmp-h"');
    expect(html).not.toContain('id="ch-h"');
    expect(html).not.toContain('class="hero__photo"');

    const filtered = await (await app.fetch(new Request('https://x.example/dummy-official/?topic=roads'))).text();
    expect(filtered).toContain('Showing 0 of 3 promises and actions. 1 match.');
  });

  it('a minimal member with no items, photo or channels gets the "not sourced yet" state, no score, no charts', async () => {
    const member = {
      id: 'minimal-member',
      name: 'Minimal Member',
      office: 'Member of the City Council',
      chamber: 'City Council',
      district: 'District 99',
      state: 'New York',
      jurisdiction: 'New York City',
      termStart: '2026-01-01',
      termEnd: '2029-12-31',
      termStartSource: 'https://example.org/oath',
      reviewedThrough: '2026-11-22',
      topics: [{ id: 'general', label: 'General', keywords: ['city'] }],
      sourceAdapters: [],
      items: [],
    };
    expect(validatePolitician(member, 'minimal-member.json')).toEqual([]);
    const seat = { id: 'council-99', name: 'Council District 99', holders: [
      { name: 'Minimal Member', politicianId: 'minimal-member', termStart: '2026-01-01', termEnd: '2029-12-31', termSource: 'https://example.org/terms' },
      { name: 'Earlier Member', termStart: '2022-01-01', termEnd: '2025-12-31', termSource: 'https://example.org/terms' },
    ] };
    const app = createApp([member], { seats: [seat] });
    const html = await (await app.fetch(new Request('https://x.example/minimal-member/'))).text();
    expect(html).toContain('<h1 class="display">Minimal Member</h1>');
    expect(html).toContain('Member of the City Council, District 99, New York');
    expect(html).toContain(NOT_SOURCED);
    expect(html).not.toContain('Promise score');
    expect(html).not.toContain('role="img"');
    expect(html).not.toContain('data-filter-form');
    // The shared top bar carries the site icon as an <img>; the page itself shows no photo.
    expect(html.replace(/<header class="nk-top">[\s\S]*?<\/header>/, '')).not.toContain('<img');
    expect(html).not.toContain('nk-links');
    expect(html).toContain('Day 326 of 1,461'.replace('Day', 'day'));
    expect(html).toMatch(/<footer class="nk-foot">[\s\S]*Made by hatethespurs/);

    // same seat, with a seat record: nobody has a score, so there is nothing to compare and no placeholder rows
    const withSeat = await (await createApp([{ ...member, seat: 'council-99' }], { seats: [seat] }).fetch(new Request('https://x.example/minimal-member/'))).text();
    expect(withSeat).not.toContain('id="cmp-h"');
    expect(withSeat).not.toContain(NOT_GATHERED);

    const index = await (await app.fetch(new Request('https://x.example/'))).text();
    expect(index).toContain('not scored yet');
    expect(index).toContain('<span class="nk-official__initials" aria-hidden="true">MM</span>');
  });

  it('the shipped registry does not include the fixture', async () => {
    const { politicians } = await import('../src/generated/registry.js');
    expect(politicians.map((p) => p.id)).not.toContain('dummy-official');
  });
});
