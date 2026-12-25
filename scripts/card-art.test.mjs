// The homepage plays a bundled copy of each site's own art. A site that changes its art fails here until the copy is rebuilt.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SITES, STAMPS, mark } from '../sites/sites-hub/tools/cards/build.mjs';

const made = JSON.parse(fs.readFileSync(STAMPS, 'utf8'));
for (const name of SITES) {
  test(`${name}: its homepage card is made from the art the site has now`, () => {
    assert.equal(mark(made[name].files), made[name].mark, `run node sites/sites-hub/tools/cards/build.mjs, then stills.mjs ${name} beside it`);
  });
  test(`${name}: the card is one file that mounts, and is small`, async () => {
    const file = new URL(`../sites/${name}/public/art/card.js`, import.meta.url), text = fs.readFileSync(file, 'utf8');
    assert.ok(text.length < 60_000, `${text.length} bytes`);
    globalThis.document ??= {}; // the tile wall's card is its own worker where there is no page
    const { mount } = await import(file);
    const show = mount({}, { dark: false });
    for (const part of ['size', 'start', 'stop', 'destroy']) assert.equal(typeof show[part], 'function', part);
    show.stop(); show.destroy();
  });
}

// The homepage lays each picture straight on its panel's colour. A still with a ground of its own would show as a box there.
for (const name of [...SITES, 'health-care']) {
  test(`${name}: its homepage stills are clear round the edges, not a filled rectangle`, () => {
    const { still } = JSON.parse(fs.readFileSync(new URL(`../sites/${name}/card.json`, import.meta.url), 'utf8')).art;
    for (const file of typeof still === 'string' ? [still] : Object.values(still)) {
      const b = fs.readFileSync(new URL(`../sites/${name}/${file}`, import.meta.url));
      assert.equal(b.toString('latin1', 12, 16), 'VP8X', file);
      assert.ok(b[20] & 0x10, `${file} has no clear parts: rebuild it with sites/sites-hub/tools/cards/stills.mjs`);
    }
  });
}
