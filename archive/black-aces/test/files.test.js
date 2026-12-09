import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const pub = new URL('../public/', import.meta.url).pathname;
const jsDir = join(pub, 'js');
const mods = readdirSync(jsDir).filter((f) => f.endsWith('.js'));
const html = readFileSync(join(pub, 'index.html'), 'utf8');

test('every public/js module is imported somewhere (or loaded by index.html)', () => {
  const sources = mods.map((m) => [m, readFileSync(join(jsDir, m), 'utf8')]);
  for (const m of mods) {
    const viaHtml = html.includes(`/js/${m}`);
    const viaImport = sources.some(([o, src]) => o !== m && new RegExp(`from\\s+['"]\\./${m.replace('.', '\\.')}['"]`).test(src));
    assert.ok(viaHtml || viaImport, `${m} is never imported`);
  }
});

test('index.html references existing files', () => {
  const refs = [...html.matchAll(/(?:href|src)="(\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(refs.length >= 3);
  for (const r of refs) assert.ok(existsSync(join(pub, r)), `${r} missing`);
});

test('stylesheet font and local imports exist; no network calls', () => {
  const css = readFileSync(join(pub, 'styles.css'), 'utf8');
  for (const m of css.matchAll(/url\("(\/[^"]+)"\)/g)) assert.ok(existsSync(join(pub, m[1])), m[1]);
  for (const m of mods) {
    const src = readFileSync(join(jsDir, m), 'utf8');
    assert.ok(!/\bfetch\(|XMLHttpRequest|https?:\/\//.test(src), `${m} makes network calls`);
    for (const i of src.matchAll(/from\s+'(\.\/[^']+)'/g)) assert.ok(existsSync(join(jsDir, i[1])), `${m} imports missing ${i[1]}`);
  }
  assert.ok(!/https?:\/\//.test(css + html.replace(/<link[^>]*>/g, '')));
});

test('FAQ has 12+ entries covering the card roles', async () => {
  const { FAQ } = await import('../public/js/faq.js');
  assert.ok(FAQ.length >= 12);
  const all = FAQ.map((f) => f.q + f.a).join(' ');
  for (const w of ['Seer', 'Healer', 'Hunter', 'Villager', 'tie', 'majority']) assert.match(all, new RegExp(w, 'i'));
});
