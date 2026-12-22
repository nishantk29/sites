// The link checker's pruning rules, with no network: what the weekly job may remove, and what it must leave alone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isGone, prune, report, tooManyFailures } from '../scripts/verify.mjs';

const doc = (url, extra = {}) => { const d = { type: 'user-manual', lang: 'en', url, checked: '2026-12-10', bytes: 10 }; return { ...d, was: { ...d }, ...extra }; };
const sample = () => [
  { brand: 'A', model: 'One', docs: [doc('https://a.example/ok.pdf', { checked: '2027-01-04' }), doc('https://a.example/gone.pdf', { dead: 'http 404' })] },
  { brand: 'B', model: 'Two', docs: [doc('https://b.example/blocked.pdf', { dead: 'http 403' })] },
  { brand: 'C', model: 'Three', docs: [doc('https://c.example/gone.pdf', { dead: 'http 410' })] },
];

test('only a 404 or a 410 counts as gone; a refusal, a timeout or a bot wall does not', () => {
  for (const r of ['http 404', 'http 410']) assert.equal(isGone(r), true, r);
  for (const r of ['http 403', 'http 429', 'http 500', 'not-a-pdf', 'network: fetch failed', 'too-large', 'empty', undefined]) assert.equal(isGone(r), false, String(r));
});

test('the weekly prune removes gone docs only, drops a model left with none, and leaves every other doc byte for byte', () => {
  const kept = prune(sample(), 'dead');
  assert.deepEqual(kept.map((e) => e.model), ['One', 'Two']);
  assert.deepEqual(kept[0].docs, [{ type: 'user-manual', lang: 'en', url: 'https://a.example/ok.pdf', checked: '2026-12-10', bytes: 10 }], 'a good doc is not restamped');
  assert.deepEqual(kept[1].docs.map((d) => d.url), ['https://b.example/blocked.pdf'], 'a blocked link stays');
  assert.ok(!JSON.stringify(kept).includes('"dead"') && !JSON.stringify(kept).includes('"was"'));
});

test('a hand prune drops every failed doc and keeps the new stamps', () => {
  const kept = prune(sample(), 'all');
  assert.deepEqual(kept.map((e) => e.model), ['One']);
  assert.equal(kept[0].docs[0].checked, '2027-01-04');
});

test('more than a fifth failing means a blocked machine, so nothing is written', () => {
  assert.equal(tooManyFailures(40, 197), true);
  assert.equal(tooManyFailures(39, 197), false);
  assert.equal(tooManyFailures(0, 0), false);
});

test('the report names each removal with its reason and lists unreachable links apart', () => {
  const s = sample();
  const text = report({ good: 1, gone: [{ e: s[0], d: s[0].docs[1], reason: 'http 404' }], unsure: [{ e: s[1], d: s[1].docs[0], reason: 'http 403' }], wrote: true });
  assert.match(text, /^Checked 3 manual links: 1 fine, 1 gone, 1 not reachable\./);
  assert.match(text, /## Removed[^\n]*\n\n- A One, user-manual \(en\): http 404\. https:\/\/a\.example\/gone\.pdf/);
  assert.match(text, /## Not reachable[^\n]*\n\n- B Two, user-manual \(en\): http 403\./);
});

test('the weekly workflow runs the dead-only prune on a schedule, opens a pull request, and never pushes to main or deploys', () => {
  const y = readFileSync(new URL('../../../.github/workflows/manuals-links.yml', import.meta.url), 'utf8');
  assert.match(y, /schedule:\s*\n\s*- cron: '[^']+ \* \* 1'/, 'weekly');
  assert.match(y, /workflow_dispatch:/);
  assert.match(y, /verify\.mjs --prune-dead --report/);
  assert.match(y, /gh pr create/);
  assert.doesNotMatch(y.replace(/^\s*#.*$/gm, ''), /wrangler|git push[^\n]*\bmain\b|--force|automerge|ANTHROPIC|OPENAI/i);
});
