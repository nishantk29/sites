#!/usr/bin/env node
// Rechecks every item whose rule a program can settle (`criteria`) against its public record and writes
// data/checks.json. No keys, no model, no judgment: the same adapters and scorer the Worker's daily check uses.
//
// Items with a `rule` and no `criteria` are set by hand: a person read the record the rule names and wrote the
// date in rule.setOn. This script does not fetch those records and never changes those dates. It lists them, so
// whoever runs it sees how old each reading is.
//
//   node scripts/check-records.mjs            check and write data/checks.json
//   node scripts/check-records.mjs --dry-run  check and print, write nothing
//
// The site shows an item only while its record here says the public source agrees with the published status,
// and prints that record's date as "Last checked". So this file is the only place the date comes from.
//
// All or nothing: if any source cannot be read (network error, timeout, a block), nothing is written and the
// script exits 1, so a failed run can never move a date forward. A source that is read and disagrees is not a
// failure: it is written with ok: false, and that item drops off the site until a person looks.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, loadPoliticianFiles } from './validate.mjs';
import { metricSources } from '../src/adapters/metric-index.js';
import { criteriaErrors, scoreItem } from '../src/autorate-score.js';
import { fillTemplate } from '../src/adapters/http.js';
import { checkKey } from '../src/visible.js';

export const CHECKS_FILE = join(ROOT, 'data', 'checks.json');

/** One item's record from one observation. Pure. */
export function recordFor(item, observation, today) {
  const verdict = scoreItem({ criteria: item.criteria, observation, today });
  const url = fillTemplate(item.criteria.evidenceUrl, item.criteria.params);
  if (!verdict.rated) return { checkedAt: today, ok: false, status: null, source: item.criteria.source, url, note: verdict.reason };
  return { checkedAt: today, ok: verdict.proposedStatus === item.status, status: verdict.proposedStatus, source: item.criteria.source, url };
}

/**
 * Checks every criteria item. Returns { items, failures }: failures lists sources that could not be read.
 * fetchFn, today and sleep are injectable for tests.
 */
export async function checkAll({ files = loadPoliticianFiles(), fetchFn = fetch, today = new Date().toISOString().slice(0, 10), sleep, env = process.env } = {}) {
  const items = {};
  const failures = [];
  const cache = new Map();
  for (const { data: p } of files) {
    for (const item of p.items || []) {
      if (!item.criteria) continue;
      const key = checkKey(p.id, item.id);
      const errors = criteriaErrors(item.criteria);
      const source = metricSources[item.criteria.source];
      if (errors.length || !source) { failures.push(`${key}: ${errors[0] || `unknown source ${item.criteria.source}`}`); continue; }
      let observation;
      try {
        observation = await source(item.criteria, { fetch: fetchFn, env, cache, sleep, today });
      } catch (e) {
        failures.push(`${key}: ${String(e?.message || e)}`);
        continue;
      }
      // A source that is switched off, or answered with an error of its own, was not read.
      if (!observation?.ok) { failures.push(`${key}: ${observation?.reason || 'source failed'}`); continue; }
      items[key] = recordFor(item, observation, today);
    }
  }
  return { items, failures };
}

/** Items set by hand: [{ key, status, setOn, source }], oldest reading first. Pure; fetches nothing. */
export function handSet(files = loadPoliticianFiles()) {
  const out = [];
  for (const { data: p } of files) {
    for (const item of p.items || []) {
      if (item.rule && !item.criteria) out.push({ key: checkKey(p.id, item.id), status: item.status, setOn: item.rule.setOn, source: item.rule.source.url });
    }
  }
  return out.sort((a, b) => a.setOn.localeCompare(b.setOn) || a.key.localeCompare(b.key));
}

const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dry = process.argv.includes('--dry-run');
  const { items, failures } = await checkAll();
  const keys = Object.keys(items);
  for (const k of keys.sort()) console.log(`${items[k].ok ? 'agrees  ' : 'DIFFERS '} ${k}${items[k].note ? ` (${items[k].note})` : ''}`);
  if (failures.length) {
    console.error(`\n${failures.length} source(s) could not be read; data/checks.json was not changed:\n  ${failures.join('\n  ')}`);
    process.exit(1);
  }
  const out = { about: 'Written by scripts/check-records.mjs. Do not edit by hand. One record per item that has a written rule.', items: sorted(items) };
  const next = `${JSON.stringify(out, null, 2)}\n`;
  if (dry) console.log(`\ndry run: ${keys.length} item(s) checked, nothing written`);
  else if (existsSync(CHECKS_FILE) && readFileSync(CHECKS_FILE, 'utf8') === next) console.log(`\n${keys.length} item(s) checked, no change`);
  else { writeFileSync(CHECKS_FILE, next); console.log(`\n${keys.length} item(s) checked, data/checks.json written`); }
  const byHand = handSet();
  if (byHand.length) {
    console.log(`\n${byHand.length} item(s) are set by hand and were not fetched. Oldest readings:`);
    for (const h of byHand.slice(0, 10)) console.log(`  ${h.setOn}  ${h.status.padEnd(11)} ${h.key}  ${h.source}`);
  }
  const differs = keys.filter((k) => !items[k].ok);
  if (differs.length) console.log(`${differs.length} item(s) no longer agree with the public record and will be hidden until a person looks.`);
}
