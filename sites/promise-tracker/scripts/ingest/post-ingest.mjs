#!/usr/bin/env node
// POST built roster/congress data to the Worker's /ingest endpoint.
// Reads INGEST_TOKEN and INGEST_URL from the environment (repo secret in CI,
// never written to files). Usage:
//   INGEST_TOKEN=... INGEST_URL=https://policyreceipts.hatethespurs.com/ingest \
//     node scripts/ingest/post-ingest.mjs [--roster] [--congress]

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function loadJson(p) {
  return JSON.parse(readFileSync(p, 'utf8'));
}

export function rosterPayload(dir = join(ROOT, 'data', 'roster')) {
  return {
    kind: 'roster',
    builtAt: new Date().toISOString(),
    members: loadJson(join(dir, 'members.json')),
    seats: loadJson(join(dir, 'seats.json')),
    vacancies: loadJson(join(dir, 'vacancies.json')),
    indexes: loadJson(join(dir, 'indexes.json')),
    coverage: loadJson(join(dir, 'coverage.json')),
    sources: loadJson(join(dir, 'sources.json')),
    zipToDistrict: loadJson(join(dir, 'zip-to-district.json')).lookup,
    zipMeta: loadJson(join(dir, 'zip-to-district.json')).meta,
  };
}

export function mergeShardDir(dir) {
  if (!existsSync(dir)) return undefined;
  const out = {};
  for (const name of readdirSync(dir).sort()) {
    if (!name.endsWith('.json')) continue;
    out[name.replace(/\.json$/, '')] = loadJson(join(dir, name));
  }
  return out;
}

export function congressPayload(dir = join(ROOT, 'data', 'congress')) {
  const read = (name, fallback) => {
    const p = join(dir, name);
    return existsSync(p) ? loadJson(p) : fallback;
  };
  const votesByMember = existsSync(join(dir, 'votes-by-member.json'))
    ? read('votes-by-member.json')
    : mergeShardDir(join(dir, 'votes-by-member'));
  const billsByMember = existsSync(join(dir, 'bills-by-member.json'))
    ? read('bills-by-member.json')
    : mergeShardDir(join(dir, 'bills-by-member'));
  const payload = {
    kind: 'congress',
    builtAt: new Date().toISOString(),
    coverage: read('coverage.json', null),
    sources: read('sources.json', []),
    stubbed: read('coverage.json', {}).stubbed || [],
    votes: read('votes.json', undefined),
    votesByMember,
    bills: read('bills.json', undefined),
    billsByMember,
    votesByBill: read('votes-by-bill.json', undefined),
    writes: [],
  };
  const sumDir = join(dir, 'bills-summaries');
  if (existsSync(sumDir)) {
    const names = readdirSync(sumDir).filter((n) => n.endsWith('.json')).sort();
    if (names.length === 1) {
      payload.writes.push({ key: 'congress:summaries', value: loadJson(join(sumDir, names[0])) });
    } else {
      names.forEach((name, i) => {
        payload.writes.push({ key: `congress:summaries:${i}`, value: loadJson(join(sumDir, name)) });
      });
    }
  }
  return payload;
}

export async function postIngest({ url, token, payload, fetchFn = fetch }) {
  if (!token) throw new Error('INGEST_TOKEN is not set');
  if (!url) throw new Error('INGEST_URL is not set');
  const res = await fetchFn(url, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text }; }
  if (!res.ok) throw new Error(`ingest HTTP ${res.status}: ${text.slice(0, 400)}`);
  return body;
}

async function main(argv = process.argv.slice(2)) {
  const url = process.env.INGEST_URL;
  const token = process.env.INGEST_TOKEN;
  const doRoster = argv.includes('--roster') || (!argv.includes('--congress') && !argv.includes('--roster'));
  const doCongress = argv.includes('--congress') || argv.includes('--all');
  const results = [];
  if (doRoster) results.push(await postIngest({ url, token, payload: rosterPayload() }));
  if (doCongress && existsSync(join(ROOT, 'data', 'congress', 'coverage.json'))) {
    results.push(await postIngest({ url, token, payload: congressPayload() }));
  }
  for (const r of results) console.log(JSON.stringify(r));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
