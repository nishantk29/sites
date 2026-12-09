// Validates politician data files: JSON Schema (ajv) plus referential checks
// the schema cannot express. Used by the build scripts and by the tests.
import Ajv from 'ajv';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = join(ROOT, 'data', 'politicians');

const schema = JSON.parse(readFileSync(join(ROOT, 'schema', 'politician.schema.json'), 'utf8'));
const ajv = new Ajv({ allErrors: true, strict: false });
const validateSchema = ajv.compile(schema);

const isRealDate = (s) => {
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

/** Returns a list of human-readable error strings (empty when valid). */
export function validatePolitician(data, fileName) {
  const errors = [];
  if (!validateSchema(data)) {
    for (const e of validateSchema.errors) errors.push(`schema ${e.instancePath || '/'} ${e.message}`);
    return errors;
  }
  if (fileName && basename(fileName, '.json') !== data.id) errors.push(`id "${data.id}" must equal file name "${basename(fileName)}"`);

  const topicIds = new Set();
  for (const t of data.topics) {
    if (topicIds.has(t.id)) errors.push(`duplicate topic id ${t.id}`);
    topicIds.add(t.id);
  }
  for (const d of [data.termStart, data.reviewedThrough, data.termEnd].filter(Boolean)) if (!isRealDate(d)) errors.push(`invalid date ${d}`);
  if (data.termEnd && data.termEnd <= data.termStart) errors.push(`termEnd ${data.termEnd} must be after termStart ${data.termStart}`);
  if (data.photo) {
    for (const src of [data.photo.src, data.photo.thumb?.src].filter(Boolean)) {
      if (!existsSync(join(ROOT, 'public', src))) errors.push(`photo file missing: public${src}`);
    }
  }

  const byId = new Map();
  for (const item of data.items) {
    if (byId.has(item.id)) errors.push(`duplicate item id ${item.id}`);
    byId.set(item.id, item);
  }
  for (const item of data.items) {
    const where = `item ${item.id}`;
    for (const t of item.topics) if (!topicIds.has(t)) errors.push(`${where}: unknown topic ${t}`);
    for (const [k, v] of Object.entries(item.dates)) if (!isRealDate(v)) errors.push(`${where}: invalid dates.${k} ${v}`);
    for (const s of item.sources) if (s.date && !isRealDate(s.date)) errors.push(`${where}: invalid source date ${s.date}`);
    for (const ref of item.advances || []) {
      const target = byId.get(ref);
      if (!target) errors.push(`${where}: advances unknown item ${ref}`);
      else if (target.section === 'action') errors.push(`${where}: advances must point to platform/promise items, not action ${ref}`);
    }
    for (const ref of item.relatedTo || []) {
      const target = byId.get(ref);
      if (!target) errors.push(`${where}: relatedTo unknown item ${ref}`);
      else if (target.section !== 'platform') errors.push(`${where}: relatedTo must point to platform items, not ${target.section} ${ref}`);
    }
    for (const h of item.history || []) if (!isRealDate(h.date)) errors.push(`${where}: invalid history date ${h.date}`);
    const hist = (item.history || []).map((h) => h.date);
    if (hist.length && [...hist].sort().join() !== hist.join()) errors.push(`${where}: history must be in date order`);
    if (item.history?.length && item.history.at(-1).status !== item.status) errors.push(`${where}: last history status must equal status`);
  }
  for (const ref of data.featured || []) {
    const target = byId.get(ref);
    if (!target) errors.push(`featured: unknown item ${ref}`);
    else if (target.section === 'action') errors.push(`featured: ${ref} is an action; feature platform or promise items`);
  }
  return errors;
}

// ---------- seats ----------

export const SEATS_DIR = join(ROOT, 'data', 'seats');
const seatSchema = JSON.parse(readFileSync(join(ROOT, 'schema', 'seat.schema.json'), 'utf8'));
const validateSeatSchema = ajv.compile(seatSchema);

/** Seat file checks: schema, id = file name, real dates, newest first, known politician ids. */
export function validateSeat(seat, fileName, politicianIds = null) {
  const errors = [];
  if (!validateSeatSchema(seat)) {
    for (const e of validateSeatSchema.errors) errors.push(`schema ${e.instancePath || '/'} ${e.message}`);
    return errors;
  }
  if (fileName && basename(fileName, '.json') !== seat.id) errors.push(`id "${seat.id}" must equal file name "${basename(fileName)}"`);
  seat.holders.forEach((h, i) => {
    for (const d of [h.termStart, h.termEnd]) if (!isRealDate(d)) errors.push(`holder ${h.name}: invalid date ${d}`);
    if (h.termEnd <= h.termStart) errors.push(`holder ${h.name}: termEnd must be after termStart`);
    const prev = seat.holders[i - 1];
    if (prev && h.termStart >= prev.termStart) errors.push(`holders must be ordered newest first (${h.name} after ${prev.name})`);
    if (h.politicianId && politicianIds && !politicianIds.has(h.politicianId)) errors.push(`holder ${h.name}: no politician file ${h.politicianId}`);
  });
  return errors;
}

export function loadSeatFiles(dir = SEATS_DIR) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => ({ file: join(dir, f), data: JSON.parse(readFileSync(join(dir, f), 'utf8')) }));
}

/** Every https URL cited anywhere in a politician file. */
/**
 * True when a sources-log entry proves the page was fetched: a direct fetch
 * that returned HTTP 200, or a Parallel extract, which reports no HTTP code
 * and is recorded with http_status null plus its extract id.
 */
export function fetchedOk(entry) {
  if (!entry) return false;
  if (entry.http_status === 200) return true;
  return entry.http_status === null && entry.fetched_via === 'parallel-extract' && /^extract_[a-z0-9]+$/.test(entry.extract_id || '');
}

export function citedUrls(data) {
  const urls = new Set([data.termStartSource]);
  for (const item of data.items) for (const s of item.sources) urls.add(s.url);
  return [...urls];
}

export function loadPoliticianFiles(dir = DATA_DIR) {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => ({ file: join(dir, f), data: JSON.parse(readFileSync(join(dir, f), 'utf8')) }));
}
