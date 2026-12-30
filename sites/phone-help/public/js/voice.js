// Listening on the phone itself, for when its own listening does not work. A language's pack is fetched once and kept; no sound leaves the page.
import { CALLED, COMMIT, ENGINE, packOf, PACKS, pieces } from './voice-packs.js';
const at = (f) => new URL(`../voice/${f}`, import.meta.url), KEEP = `voice-${COMMIT.slice(0, 8)}`;
// The eight bytes are the smallest program there is: they fail where a page may not run one.
const runs = () => { try { return !!new WebAssembly.Module(Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0)); } catch { return false; } };
export const canHear = () => !!(globalThis.WebAssembly && globalThis.DecompressionStream && globalThis.AudioWorkletNode && globalThis.caches && navigator.mediaDevices?.getUserMedia && runs());
const shelf = () => caches.open(KEEP).catch(() => null);
const held = {}; // the pack of someone whose browser keeps nothing, as in a private window: it lasts as long as the page

export async function ready(lang) {
  const name = packOf(lang); if (!name || !canHear()) return false; if (held[name]) return true;
  const s = await shelf(), found = s ? await Promise.all(pieces(name).map((f) => s.match(at(f)).catch(() => null))) : [null];
  return found.every(Boolean);
}

// The program's own files, kept beside the packs. A new version of it is a new shelf, and the old one goes.
async function file(f) {
  const s = await shelf(), old = await s?.match(at(f)).catch(() => null); if (old) return old.arrayBuffer();
  const r = await fetch(at(f)); if (!r.ok) throw new Error(f); const b = await r.arrayBuffer();
  await s?.put(at(f), new Response(b)).catch(() => {}); return b;
}
const tidy = async () => { for (const k of await caches.keys()) if (k.startsWith('voice-') && k !== KEEP) await caches.delete(k); };

// Brings the pack in, telling how much of it has come. A piece that is already here is not fetched again, so a second try carries on.
export async function bring(lang, tell = () => {}) {
  const name = packOf(lang), all = PACKS[name][0]; await Promise.all(Object.keys(ENGINE).map(file)); // first, as they are small: without them the pack is no use
  const s = await shelf(), got = []; let sum = 0, kept = !!s;
  for (const f of pieces(name)) {
    if (await s?.match(at(f)).catch(() => null)) { got.push(null); sum += +(await s.match(at(f))).headers.get('content-length') || 0; tell(Math.min(1, sum / all)); continue; }
    const r = await fetch(at(f)); if (!r.ok) throw new Error(f);
    const from = r.body.getReader(), bits = []; let n = 0;
    for (;;) { const { done, value } = await from.read(); if (done) break; bits.push(value); n += value.length; tell(Math.min(1, (sum + n) / all)); }
    sum += n; const piece = new Blob(bits); got.push(piece);
    if (s) await s.put(at(f), new Response(piece, { headers: { 'content-length': n, 'content-type': 'application/octet-stream' } })).catch(() => { kept = false; });
  }
  tidy().catch(() => {});
  if (sum !== all) { await Promise.all(pieces(name).map((f) => s?.delete(at(f)).catch(() => {}))); throw new Error('the pack is not whole'); }
  if (!kept) held[name] = new Blob(await Promise.all(got.map(async (b, i) => b || (await s.match(at(pieces(name)[i]))).blob())));
}
async function model(name) {
  const s = held[name] ? null : await shelf(), blob = held[name] || new Blob(await Promise.all(pieces(name).map(async (f) => (await s.match(at(f))).blob())));
  return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

let engine, loaded, rest;
const reply = (type) => new Promise((ok, no) => { const e = engine, f = ({ data: d }) => { if (d.type !== type && d.type !== 'fault') return; e.removeEventListener('message', f); if (d.type === 'fault') no(new Error(d.why)); else ok(d); }; e.addEventListener('message', f); e.addEventListener('error', () => no(new Error('the engine stopped')), { once: true }); });
export function sleep() { engine?.terminate(); engine = loaded = undefined; }
async function wake(lang) {
  const name = packOf(lang); if (loaded === name) return; sleep();
  const [m, speech, relaxed, plain] = await Promise.all([model(name), file('speech.bin').then((b) => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), file('relaxed.wasm'), file('plain.wasm')]);
  engine = new Worker(new URL('voice-worker.js', import.meta.url)); const on = reply('loaded'); engine.postMessage({ type: 'load', model: m, speech, relaxed, plain }, [m]); await on; loaded = name;
}
export async function words(lang, sound) {
  clearTimeout(rest);
  try { await wake(lang); const on = reply('words'); engine.postMessage({ type: 'hear', lang: CALLED[lang] || lang, sound }); return (await on).text; } catch (e) { sleep(); throw e; } finally { rest = setTimeout(sleep, 60_000); } // it holds 120 MB of the phone's memory
}

// From the phone's rate down to the 16,000 a second the pack hears: each new sample is the average of those it replaces.
export function thin(bits, rate) {
  const all = new Float32Array(bits.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of bits) { all.set(p, i); i += p.length; }
  const step = rate / 16000, out = new Float32Array(Math.floor(all.length / step));
  for (let k = 0; k < out.length; k++) { const a = Math.floor(k * step), b = Math.max(a + 1, Math.floor((k + 1) * step)); let t = 0; for (let j = a; j < b; j++) t += all[j]; out[k] = t / (b - a); }
  return out;
}
// Says when the person has finished: 1.6 quiet seconds after speech, 15 seconds in all, or 8 without a word. Quiet is measured
// against the room, so a fan does not count as talking.
export function finished(rate) {
  let floor = 0.02, spoke = 0, quiet = 0, all = 0;
  return (p) => {
    let e = 0; for (const v of p) e += v * v; e = Math.sqrt(e / p.length); const t = p.length / rate; all += t;
    floor = e < floor ? floor * 0.9 + e * 0.1 : Math.min(0.02, floor * (1 + 0.05 * t));
    if (e > Math.max(0.006, floor * 3)) { spoke += t; quiet = 0; } else quiet += t;
    return all > 15 || (spoke > 0.25 ? quiet > 1.6 : all > 8);
  };
}
// Call it from a tap: an iPhone starts sound only then. `sound` comes when the person has finished, or when stop() is called.
export async function hear() {
  const ctx = new AudioContext(); ctx.resume().catch(() => {}); let mic;
  try { mic = await navigator.mediaDevices.getUserMedia({ audio: true }); await ctx.audioWorklet.addModule(new URL('ear.js', import.meta.url)); } catch (e) { mic?.getTracks().forEach((x) => x.stop()); ctx.close(); throw e; }
  const from = ctx.createMediaStreamSource(mic), ear = new AudioWorkletNode(ctx, 'ear'), bits = [], over = finished(ctx.sampleRate); let stop;
  const sound = new Promise((ok) => { stop = () => { stop = () => {}; mic.getTracks().forEach((x) => x.stop()); const rate = ctx.sampleRate; ctx.close(); ok(thin(bits, rate)); }; });
  ear.port.onmessage = ({ data }) => { bits.push(data); if (over(data)) stop(); }; from.connect(ear); ear.connect(ctx.destination);
  return { stop: () => stop(), sound };
}
