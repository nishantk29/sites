import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { missingNotes } from './picture-notes.mjs';
import { lookApps, typesFor } from './pictures.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('a changed page needs a line from the author and one from a fresh reader', () => {
  const ids = ['sites/power:home'];
  assert.equal(missingNotes(ids, '').length, 2);
  const one = '## What I saw\n\n- sites/power:home: the title fits on two lines\n\n## Fresh look\n';
  assert.deepEqual(missingNotes(ids, one), [{ heading: 'Fresh look', id: 'sites/power:home' }]);
  assert.deepEqual(missingNotes(ids, `${one}\n- \`sites/power:home\`: I knew what to tap first\n`), []);
  assert.equal(missingNotes(ids, '## What I saw\n- sites/power:home: ok\n## Fresh look\n- sites/power:home: ok').length, 2);
  assert.equal(missingNotes(ids, `<!--\n${one}- sites/power:home: an example only\n-->`).length, 2);
  assert.deepEqual(missingNotes([], ''), []);
});

test('every app has page types, and every site is listed by name', () => {
  for (const dir of ['games', 'sites']) for (const name of fs.readdirSync(path.join(ROOT, dir))) {
    if (!fs.existsSync(path.join(ROOT, dir, name, 'wrangler.jsonc'))) continue;
    assert.ok(typesFor(`${dir}/${name}`)?.length, `${dir}/${name}`);
    if (dir === 'sites') assert.ok(JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/page-types.json'), 'utf8'))[`${dir}/${name}`], `${dir}/${name} is not in scripts/page-types.json`);
  }
});

test('only apps whose looks could have changed are pictured', () => {
  const apps = ['games/hearts', 'sites/power'];
  assert.deepEqual(lookApps(['sites/power/public/styles.css', 'scripts/pictures.mjs', '.github/workflows/ci.yml'], apps), ['sites/power']);
  assert.deepEqual(lookApps(['sites/power/test/a.test.js', 'games/hearts/README.md'], apps), []);
  assert.deepEqual(lookApps(['packages/foundation/lines.mjs'], apps), apps);
});
