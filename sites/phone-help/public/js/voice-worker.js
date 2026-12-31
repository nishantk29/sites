// The backup listening: fetches a language's pack, keeps it, and turns sound into words. All of it runs here, away from the page, so
// that the page never waits for it (owner, 2026-12-30: "Dont make the site janky"). No sound leaves the phone. voice.js speaks to it.
import { CALLED, COMMIT, ENGINE, packOf, PACKS, pieces } from './voice-packs.js';
import { slow, thin } from './sound.js';
const at = (f) => new URL(`../voice/${f}`, import.meta.url), KEEP = `voice-${COMMIT.slice(0, 8)}`;
const open = () => caches.open(KEEP).catch(() => null);
const plain = (blob) => new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
let x, pack, loaded;

// One file, from the shelf or from the site. A piece that is already here is not fetched again, so a second try carries on.
async function file(f, tell = () => {}) {
  const s = await open(), old = await s?.match(at(f)).catch(() => null); if (old) { const b = await old.blob(); tell(b.size); return b; }
  const r = await fetch(at(f)); if (!r.ok) throw new Error(f);
  const from = r.body.getReader(), bits = []; let n = 0;
  for (;;) { const { done, value } = await from.read(); if (done) break; bits.push(value); n += value.length; tell(n); }
  const b = new Blob(bits); await s?.put(at(f), new Response(b)).catch(() => {}); return b; // a private window keeps nothing: the pack then lasts as long as the page
}
async function load(lang) {
  const name = packOf(lang); if (loaded === name) return;
  const all = PACKS[name][0], got = []; let sum = 0, said = -1;
  const tell = (n) => { const p = Math.floor((Math.min(all, sum + n) / all) * 100); if (p !== said) postMessage({ type: 'part', part: said = p }); };
  const [speech, relaxed, basic] = await Promise.all(Object.keys(ENGINE).sort((a, b) => 'spr'.indexOf(a[0]) - 'spr'.indexOf(b[0])).map((f) => file(f))).then(([s, p, r]) => [s, r, p]);
  for (const f of pieces(name)) { const b = await file(f, tell); got.push(b); sum += b.size; }
  if (sum !== all) { const s = await open(); for (const f of pieces(name)) await s?.delete(at(f)); throw new Error('the pack is not whole'); }
  for (const k of await caches.keys().catch(() => [])) if (k.startsWith('voice-') && k !== KEEP) await caches.delete(k);
  const newer = await relaxed.arrayBuffer();
  x = (await WebAssembly.instantiate(WebAssembly.validate(newer) ? newer : await basic.arrayBuffer(), { env: { now: () => performance.now() / 1000 } })).instance.exports;
  const a = put(new Uint8Array(await plain(new Blob(got)))), v = put(new Uint8Array(await plain(speech)));
  pack = tellWhy((e, n) => x.tinyasr_load(a[0], a[1], v[0], v[1], e, n)); free(a); free(v); loaded = name;
}

const mem = () => new Uint8Array(x.memory.buffer);
const put = (b) => { const p = x.tinyasr_alloc(b.length); mem().set(b, p); return [p, b.length]; };
const free = ([p, n]) => x.tinyasr_dealloc(p, n);
const str = (p) => { if (!p) return ''; const m = mem(); let e = p; while (m[e]) e++; return new TextDecoder().decode(m.slice(p, e)); };
function tellWhy(make) { const e = put(new Uint8Array(512)), r = make(e[0], 512), why = str(e[0]); free(e); if (!r) throw new Error(why || 'failed'); return r; }
function words(lang, sound) {
  const l = put(new TextEncoder().encode(`${CALLED[lang] || lang}\0`)), f = tellWhy((e, n) => x.tinyasr_file_new(pack, l[0], 4, e, n)), p = x.tinyasr_alloc(sound.length * 4); free(l);
  new Float32Array(x.memory.buffer, p, sound.length).set(sound); x.tinyasr_file_push(f, p, sound.length); x.tinyasr_dealloc(p, sound.length * 4); x.tinyasr_file_finish(f);
  let text = ''; for (let r; (r = x.tinyasr_file_next(f));) for (const w of JSON.parse(str(r))) text += (w.join ? '' : ' ') + w.text;
  x.tinyasr_file_free(f); return text.trim();
}

onmessage = async ({ data: m }) => {
  try {
    if (!loaded && slow()) { postMessage({ type: 'slow' }); return; }
    await load(m.lang);
    postMessage(m.type === 'words' ? { type: 'words', text: words(m.lang, thin(m.bits, m.rate)) } : { type: 'loaded' });
  } catch (e) { postMessage({ type: 'fault', why: String(e?.message || e) }); }
};
