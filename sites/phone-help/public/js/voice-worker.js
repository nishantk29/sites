// Turns sound into words, on this phone and away from the page so that it never stalls. voice.js speaks to it.
let x, pack;
const mem = () => new Uint8Array(x.memory.buffer);
const put = (b) => { const p = x.tinyasr_alloc(b.length); mem().set(b, p); return [p, b.length]; };
const free = ([p, n]) => x.tinyasr_dealloc(p, n);
const str = (p) => { if (!p) return ''; const m = mem(); let e = p; while (m[e]) e++; return new TextDecoder().decode(m.slice(p, e)); };
function tell(make) { const e = put(new Uint8Array(512)), r = make(e[0], 512), why = str(e[0]); free(e); if (!r) throw new Error(why || 'failed'); return r; }
onmessage = async ({ data: m }) => {
  try {
    if (m.type === 'load') {
      x = (await WebAssembly.instantiate(WebAssembly.validate(m.relaxed) ? m.relaxed : m.plain, { env: { now: () => performance.now() / 1000 } })).instance.exports;
      const a = put(new Uint8Array(m.model)), v = put(new Uint8Array(m.speech));
      pack = tell((e, n) => x.tinyasr_load(a[0], a[1], v[0], v[1], e, n)); free(a); free(v); postMessage({ type: 'loaded' }); return;
    }
    const l = put(new TextEncoder().encode(`${m.lang}\0`)), f = tell((e, n) => x.tinyasr_file_new(pack, l[0], 4, e, n)), p = x.tinyasr_alloc(m.sound.length * 4); free(l);
    new Float32Array(x.memory.buffer, p, m.sound.length).set(m.sound); x.tinyasr_file_push(f, p, m.sound.length); x.tinyasr_dealloc(p, m.sound.length * 4); x.tinyasr_file_finish(f);
    let text = ''; for (let r; (r = x.tinyasr_file_next(f));) for (const w of JSON.parse(str(r))) text += (w.join ? '' : ' ') + w.text;
    x.tinyasr_file_free(f); postMessage({ type: 'words', text: text.trim() });
  } catch (e) { postMessage({ type: 'fault', why: String(e?.message || e) }); }
};
