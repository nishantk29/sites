// Validates data/prompts.json: unique ids, 25+ answers per prompt, tiers 1 to 6 all present,
// no two answers that normalise to the same text. Run: node scripts/check-answers.mjs
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildIndex, normalise } from '../public/js/engine.js';

export const MIN_ANSWERS = 25;

export function validateBank(bank) {
  const errors = [];
  if (!bank || !Array.isArray(bank.prompts)) return ['file must be an object with a prompts array'];
  const ids = new Set();
  bank.prompts.forEach((p, i) => {
    const where = p?.id ?? `prompts[${i}]`;
    if (typeof p?.id !== 'string' || !/^[a-z0-9-]+$/.test(p.id)) errors.push(`${where}: id must be lowercase words joined by dashes`);
    if (ids.has(p?.id)) errors.push(`${where}: duplicate id`);
    ids.add(p?.id);
    if (typeof p?.text !== 'string' || !/^Name (a|an) /.test(p.text)) errors.push(`${where}: text must read "Name a ..."`);
    if (typeof p?.category !== 'string' || !p.category) errors.push(`${where}: category missing`);
    if (!Array.isArray(p?.answers)) {
      errors.push(`${where}: answers missing`);
      return;
    }
    if (p.answers.length < MIN_ANSWERS) errors.push(`${where}: ${p.answers.length} answers, needs ${MIN_ANSWERS}`);
    const tiers = new Set();
    p.answers.forEach((entry, j) => {
      if (typeof entry?.a !== 'string' || !normalise(entry.a)) errors.push(`${where}: answer ${j} has no text`);
      if (!Number.isInteger(entry?.tier) || entry.tier < 1 || entry.tier > 6) errors.push(`${where}: "${entry?.a}" tier must be 1 to 6`);
      else tiers.add(entry.tier);
      if (entry?.alias !== undefined && (!Array.isArray(entry.alias) || entry.alias.some((x) => typeof x !== 'string'))) {
        errors.push(`${where}: "${entry?.a}" alias must be a list of text`);
      }
    });
    for (let t = 1; t <= 6; t++) if (!tiers.has(t)) errors.push(`${where}: no tier ${t} answer`);
    try {
      buildIndex(p);
    } catch (e) {
      errors.push(e.message);
    }
  });
  return errors;
}

const here = dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const bank = JSON.parse(readFileSync(join(here, '..', 'data', 'prompts.json'), 'utf8'));
  const errors = validateBank(bank);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log(`prompts.json ok: ${bank.prompts.length} prompts`);
}
