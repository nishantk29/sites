// Refreshes the figures in public/data/inputs.json that have a machine-readable public source. No model is involved:
// it downloads two files, picks fixed rows, checks them and rewrites the same figure ids.
//   1. NLR (formerly NREL) Annual Technology Baseline, summary CSV on the Open Energy Data Initiative bucket:
//      fixed O&M and capacity factor for land-based wind, offshore wind and large nuclear.
//   2. EIA Short-Term Energy Outlook bulk file (no key): the Henry Hub price projected for next year.
// Everything else in inputs.json comes from PDFs (EIA AEO assumptions, the PJM and ERCOT cost studies) and is checked
// by hand; those figures are not touched here and keep their own "checked" dates under data.sources.
//
// Run: node scripts/refresh-data.mjs            (downloads, validates, writes)
//      node scripts/refresh-data.mjs --check    (downloads, validates, writes nothing; exit 1 if a value would change)
//      --atb-file <csv> / --steo-file <txt>     use a file already on disk instead of downloading it
// .github/workflows/power-data-refresh.yml runs it once a year and opens a pull request with the result.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const INPUTS = path.join(HERE, '../public/data/inputs.json');
const RECORDED = path.join(HERE, '../test/source-values.json');
const BUCKET = 'https://oedi-data-lake.s3.amazonaws.com';
const STEO_URL = 'https://www.eia.gov/opendata/bulk/STEO.zip';

// One ATB row per figure. `default` 1 is the technology ATB itself marks as representative of recent plants.
// lo and hi are sanity bounds on the published value; a value outside them stops the run.
export const ATB_FIGURES = [
  { id: 'fom.wind.us.atb', technology: 'LandbasedWind', parameter: 'Fixed O&M', units: '$/kW-yr', dec: 2, lo: 15, hi: 90, unit: '$/kW-year', label: 'Fixed O&M, onshore wind, US' },
  { id: 'cf.wind.us', technology: 'LandbasedWind', parameter: 'CF', units: '', dec: 1, scale: 100, lo: 25, hi: 60, unit: 'percent', label: 'Capacity factor, onshore wind, US' },
  { id: 'fom.woff.us.atb', technology: 'OffShoreWind', parameter: 'Fixed O&M', units: '$/kW-yr', dec: 2, lo: 40, hi: 200, unit: '$/kW-year', label: 'Fixed O&M, offshore wind, US' },
  { id: 'cf.woff.us', technology: 'OffShoreWind', parameter: 'CF', units: '', dec: 1, scale: 100, lo: 30, hi: 65, unit: 'percent', label: 'Capacity factor, offshore wind, US' },
  { id: 'fom.nuc.us.atb', technology: 'Nuclear', parameter: 'Fixed O&M', units: '$/kW-yr', dec: 2, lo: 80, hi: 300, unit: '$/kW-year', label: 'Fixed O&M, new large nuclear reactor, US' },
  { id: 'cf.nuc.us', technology: 'Nuclear', parameter: 'CF', units: '', dec: 1, scale: 100, lo: 80, hi: 98, unit: 'percent', label: 'Capacity factor, new large nuclear reactor, US' },
];
// The slice of ATB used: the Moderate scenario, the case without tax credits, a 30-year cost recovery period.
const ATB_SLICE = { scenario: 'Moderate', core_metric_case: 'R&D', crpyears: '30', default: '1' };
const MAX_CHANGE = 0.5; // a figure that moves by more than half since the last run needs a person to look

const round = (n, d) => Math.round(n * 10 ** d) / 10 ** d;

// Splits one CSV record. Fields may be quoted and hold commas or doubled quotes.
export function splitCsv(record) {
  const out = []; let cur = ''; let quoted = false;
  for (let i = 0; i < record.length; i++) {
    const ch = record[i];
    if (quoted) {
      if (ch === '"' && record[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') quoted = false; else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  return out;
}

// Reads the ATB CSV as records (a quoted field can span lines) and returns the rows in the slice above for the
// technologies wanted. The file is hundreds of megabytes, so lines without a wanted technology are skipped unparsed.
export async function readAtbRows(lines) {
  const techs = [...new Set(ATB_FIGURES.map((f) => f.technology))];
  let header = null; let pending = '';
  const rows = [];
  for await (const raw of lines) {
    const line = pending ? `${pending}\n${raw}` : raw;
    if ((line.split('"').length - 1) % 2 === 1) { pending = line; continue; }
    pending = '';
    if (!header) { header = splitCsv(line.replace(/^\uFEFF/, '')); continue; }
    if (!techs.some((t) => line.includes(t))) continue;
    const cells = splitCsv(line);
    const row = Object.fromEntries(header.map((h, i) => [h, cells[i]]));
    if (Object.entries(ATB_SLICE).every(([k, v]) => row[k] === v) && techs.includes(row.technology)) rows.push(row);
  }
  if (!header || !['atb_year', 'core_metric_parameter', 'core_metric_variable', 'technology', 'units', 'value', 'default'].every((h) => header.includes(h))) {
    throw new Error('the ATB CSV no longer has the expected columns');
  }
  return rows;
}

// Picks the value for each figure: the first projection year at or after the edition year (large nuclear starts in 2030).
export function pickAtb(rows) {
  return ATB_FIGURES.map((f) => {
    const mine = rows.filter((r) => r.technology === f.technology && r.core_metric_parameter === f.parameter);
    const edition = Number(mine[0]?.atb_year);
    const years = [...new Set(mine.map((r) => Number(r.core_metric_variable)))].filter((y) => y >= edition).sort((a, b) => a - b);
    const hit = mine.filter((r) => Number(r.core_metric_variable) === years[0]);
    if (hit.length !== 1) throw new Error(`${f.id}: expected exactly one ATB row, found ${hit.length}`);
    const row = hit[0];
    if (row.units.trim() !== f.units) throw new Error(`${f.id}: ATB units are "${row.units}", expected "${f.units}"`);
    const value = round(Number(row.value) * (f.scale ?? 1), f.dec);
    if (!Number.isFinite(value) || value < f.lo || value > f.hi) throw new Error(`${f.id}: ${value} is outside ${f.lo} to ${f.hi}`);
    return { ...f, value, edition, year: years[0], detail: row.display_name };
  });
}

// The Henry Hub annual series from the STEO bulk file (one JSON object per line).
export function pickGas(steoText) {
  const line = steoText.split('\n').find((l) => l.includes('"series_id":"STEO.NGHHUUS.A"'));
  if (!line) throw new Error('the STEO bulk file has no Henry Hub annual series (STEO.NGHHUUS.A)');
  const s = JSON.parse(line);
  if (!/dollars per million btu/i.test(s.units)) throw new Error(`Henry Hub units are "${s.units}"`);
  const issued = s.last_updated.slice(0, 10);
  const year = String(Number(issued.slice(0, 4)) + 1);
  const point = s.data.find(([y]) => y === year);
  if (!point) throw new Error(`the STEO has no Henry Hub projection for ${year}`);
  const value = round(point[1], 2);
  if (!(value > 0.5 && value < 20)) throw new Error(`Henry Hub ${value} is outside 0.5 to 20`);
  return { value, year, issued };
}

function guardChange(id, before, after) {
  if (typeof before === 'number' && before !== 0 && Math.abs(after - before) / Math.abs(before) > MAX_CHANGE) {
    throw new Error(`${id}: ${before} to ${after} is a change of more than ${MAX_CHANGE * 100} percent; check the source by hand`);
  }
}

// Writes the picked values into the data and the recorded source values. Returns the ids whose value changed.
export function apply(data, recorded, { atb, atbMeta, gas, today }) {
  const changed = [];
  const set = (id, fig, rec) => {
    guardChange(id, data.figures[id]?.value, fig.value);
    if (data.figures[id]?.value !== fig.value) changed.push(id);
    data.figures[id] = { id, ...fig };
    recorded.figures[id] = rec;
  };
  if (atb) {
    const url = `https://atb.nlr.gov/electricity/${atbMeta.edition}/data`;
    const source = `NLR (formerly NREL), ${atbMeta.edition} Electricity Annual Technology Baseline, summary data ${atbMeta.version}`;
    for (const f of atb) {
      set(f.id, {
        label: f.label, value: f.value, unit: f.unit, source, url, date: atbMeta.date, tag: `NLR ATB ${atbMeta.edition}`, kind: 'published',
        ...(f.dec === 2 ? { dec: 2 } : {}),
        note: `${f.detail}, Moderate scenario, without tax credits, ${f.year} value. ${f.unit === 'percent' ? 'A representative plant, not a fleet average.' : '2023 dollars.'} Updated by scripts/refresh-data.mjs.`,
        ...(f.unit === 'percent' ? {} : { basis: '2023 dollars' }),
      }, { value: f.value, source: `${atbMeta.edition} Electricity ATB summary CSV ${atbMeta.version} (ATBe.csv)`, where: `technology ${f.technology}, ${f.detail}, ${f.parameter}, Moderate, R&D case, 30-year recovery, ${f.year}`, url });
    }
    data.sources.atb = { ...data.sources.atb, checked: today, edition: `${atbMeta.edition} ${atbMeta.version}` };
  }
  if (gas) {
    const url = 'https://www.eia.gov/outlooks/steo/report/natgas.php';
    set('gas.henryhub', {
      label: `Henry Hub natural gas price, ${gas.year} projected`, value: gas.value, unit: '$/MMBtu',
      source: `EIA, Short-Term Energy Outlook, natural gas price at Henry Hub, ${gas.year} projected`, url, date: gas.issued, tag: 'EIA STEO', kind: 'published',
      note: `Annual average for ${gas.year} from the outlook issued ${gas.issued}. Hub price only, no basis or transport to PJM or ERCOT. Updated by scripts/refresh-data.mjs.`,
    }, { value: gas.value, source: `EIA Short-Term Energy Outlook, issued ${gas.issued}`, where: `bulk file STEO.zip, series STEO.NGHHUUS.A, ${gas.year}`, url });
    data.sources.steo = { ...data.sources.steo, checked: today, edition: `issued ${gas.issued}` };
  }
  return changed;
}

// ---- downloading ------------------------------------------------------------------------------------------------------

async function get(url) {
  // EIA answers 403 to a request with no named client, so name this one (a generic name, no contact details).
  const res = await fetch(url, { headers: { 'user-agent': 'power-data-refresh/1.0', accept: '*/*' } });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res;
}

// The newest edition and version on the bucket, found by listing it (ATB/electricity/csv/<year>/<version>/ATBe.csv).
async function latestAtb() {
  const xml = await (await get(`${BUCKET}/?list-type=2&prefix=ATB/electricity/csv/`)).text();
  const files = [...xml.matchAll(/<Key>(ATB\/electricity\/csv\/(\d{4})\/v(\d+)\.(\d+)\.(\d+)\/ATBe\.csv)<\/Key><LastModified>([^<]+)</g)]
    .map((m) => ({ key: m[1], edition: Number(m[2]), v: [m[3], m[4], m[5]].map(Number), date: m[6].slice(0, 10) }));
  if (!files.length) throw new Error('no ATBe.csv found on the OEDI bucket');
  files.sort((a, b) => b.edition - a.edition || b.v[0] - a.v[0] || b.v[1] - a.v[1] || b.v[2] - a.v[2]);
  const top = files[0];
  return { url: `${BUCKET}/${top.key}`, edition: top.edition, version: `v${top.v.join('.')}`, date: top.date };
}

async function download(url, file) {
  const res = await get(url);
  await fs.promises.writeFile(file, res.body);
}

async function main() {
  const args = process.argv.slice(2);
  const flag = (name) => { const i = args.indexOf(name); return i === -1 ? null : args[i + 1]; };
  const check = args.includes('--check');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'power-data-'));
  const today = new Date().toISOString().slice(0, 10);

  const atbMeta = await latestAtb();
  let atbFile = flag('--atb-file');
  if (!atbFile) { atbFile = path.join(tmp, 'ATBe.csv'); console.log(`downloading ${atbMeta.url}`); await download(atbMeta.url, atbFile); }
  const rows = await readAtbRows(readline.createInterface({ input: fs.createReadStream(atbFile, 'utf8'), crlfDelay: Infinity }));
  const atb = pickAtb(rows);
  if (atb[0].edition !== atbMeta.edition) throw new Error(`the file is the ${atb[0].edition} edition but the bucket's newest is ${atbMeta.edition}`);

  let steoFile = flag('--steo-file');
  if (!steoFile) {
    const zip = path.join(tmp, 'STEO.zip');
    console.log(`downloading ${STEO_URL}`);
    await download(STEO_URL, zip);
    execFileSync('unzip', ['-o', '-q', zip, 'STEO.txt', '-d', tmp]);
    steoFile = path.join(tmp, 'STEO.txt');
  }
  const gas = pickGas(fs.readFileSync(steoFile, 'utf8'));

  const data = JSON.parse(fs.readFileSync(INPUTS, 'utf8'));
  const recorded = JSON.parse(fs.readFileSync(RECORDED, 'utf8'));
  const before = JSON.stringify(data.figures);
  const changed = apply(data, recorded, { atb, atbMeta, gas, today });
  for (const f of atb) console.log(`${f.id}: ${f.value} ${f.unit} (${f.detail}, ${f.year})`);
  console.log(`gas.henryhub: ${gas.value} $/MMBtu (${gas.year}, issued ${gas.issued})`);
  console.log(changed.length ? `changed: ${changed.join(', ')}` : 'no value changed');
  if (check) process.exit(JSON.stringify(data.figures) === before ? 0 : 1);
  fs.writeFileSync(INPUTS, `${JSON.stringify(data, null, 1)}\n`);
  fs.writeFileSync(RECORDED, `${JSON.stringify(recorded, null, 1)}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(`refresh failed: ${e.message}`); process.exit(1); });
}
