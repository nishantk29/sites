// One entry per product, with its documents together, then the first `limit` products by brand priority.
import { normalize, slugify } from '../src/lib/names.js';
import { clean, KIND_LABEL } from './clean.mjs';

const KIND_ORDER = Object.keys(KIND_LABEL);

export function group(rawItems, { limit = 250_000 } = {}) {
  const products = new Map();
  let dropped = 0;
  for (const raw of rawItems) {
    const c = clean(raw);
    if (!c) { dropped += 1; continue; }
    // A manual that names several models is listed under each of them.
    for (const model of c.models) {
      const key = `${slugify(c.brand)}/${normalize(model)}`;
      let p = products.get(key);
      if (!p) {
        p = { key, brand: c.brand, priority: c.priority, model, type: c.type, device: c.device, docs: [], seen: new Set() };
        products.set(key, p);
      }
      if (p.type === 'Everything else') { p.type = c.type; p.device = c.device; }
      // The same kind from the same source is the same manual uploaded twice. Items arrive most-downloaded first.
      const same = `${raw.source}|${c.kind}|${raw.lang ?? ''}`;
      if (p.seen.has(same)) continue;
      p.seen.add(same);
      p.docs.push({ kind: c.kind, title: `${c.brand} ${model} ${KIND_LABEL[c.kind].toLowerCase()}`, source: raw.source, url: raw.url });
    }
  }
  const list = [...products.values()]
    .sort((a, b) => a.priority - b.priority || a.model.localeCompare(b.model, 'en', { numeric: true }))
    .slice(0, limit)
    .map(({ seen, priority, ...p }) => ({ ...p, docs: p.docs.sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind)) }));
  return { products: list, dropped };
}
