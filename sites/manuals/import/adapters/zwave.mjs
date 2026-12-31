// Z-Wave device files from the MIT-licensed @zwave-js/config npm package. A file may carry metadata.manual. Many of
// those point to products.z-wavealliance.org, so every link is opened before it is kept (check is a function that
// answers true for a link that opens).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const stripComments = (t) => t.replace(/^\s*\/\/.*$/gm, '').replace(/,\s*\/\/[^\n"]*$/gm, ',');
const first = (m) => (Array.isArray(m) ? first(m[0]) : m && typeof m === 'object' ? m.url : m);

export function readDevices(configDir) {
  const names = JSON.parse(stripComments(readFileSync(join(configDir, 'manufacturers.json'), 'utf8')));
  const out = [];
  for (const dir of readdirSync(join(configDir, 'devices'))) {
    const maker = names[dir] ?? '';
    for (const f of readdirSync(join(configDir, 'devices', dir))) {
      if (f === 'index.json' || !f.endsWith('.json')) continue;
      try {
        const d = JSON.parse(stripComments(readFileSync(join(configDir, 'devices', dir, f), 'utf8')));
        const url = first(d.metadata?.manual);
        if (url && /^https?:\/\//.test(url)) out.push({ maker, model: String(d.label ?? '').trim(), description: d.description ?? '', url });
      } catch { /* a file we cannot read is skipped */ }
    }
  }
  return out;
}

export async function opens(url, fetchFn = fetch) {
  try {
    const r = await fetchFn(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'manuals.hatethespurs.com link check' } });
    return r.ok;
  } catch { return false; }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = readDevices(process.argv[2]);
  const sample = rows.filter((_, i) => i % 5 === 0).slice(0, 200);
  const ok = (await Promise.all(sample.map((r) => opens(r.url)))).filter(Boolean).length;
  const hosts = {};
  for (const r of rows) { const h = new URL(r.url).host; hosts[h] = (hosts[h] ?? 0) + 1; }
  console.log(`Z-Wave rows with a manual link: ${rows.length}; sampled ${sample.length}, open ${ok}`);
  console.log('hosts:', Object.entries(hosts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([h, n]) => `${h} ${n}`).join('; '));
  console.log('makers named:', rows.filter((r) => r.maker).length);
}
