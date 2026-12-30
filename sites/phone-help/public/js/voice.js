// The page's side of the backup listening: the microphone, and the worker that does the rest.
import { COMMIT, packOf, pieces } from './voice-packs.js';
import { finished } from './sound.js';
// The eight bytes are the smallest program there is: they fail where a page may not run one.
const runs = () => { try { return !!new WebAssembly.Module(Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0)); } catch { return false; } };
export const canHear = (lang) => !!(packOf(lang) && globalThis.WebAssembly && globalThis.DecompressionStream && globalThis.AudioWorkletNode && globalThis.caches && navigator.mediaDevices?.getUserMedia
  && (navigator.hardwareConcurrency ?? 4) >= 4 && (navigator.deviceMemory ?? 4) >= 3 && runs());

// Is the pack still here? Safari clears it after a week without a visit, and a private window keeps none.
export async function kept(lang) {
  try { const s = await caches.open(`voice-${COMMIT.slice(0, 8)}`), all = await Promise.all(pieces(packOf(lang)).map((f) => s.match(new URL(`../voice/${f}`, import.meta.url)))); return all.every(Boolean); } catch { return false; }
}

let engine, rest, stay; // stay: nothing was kept, so the worker is all there is of the pack
export function sleep() { clearTimeout(rest); engine?.terminate(); engine = undefined; }
// Asks the worker one thing. "slow" and any fault end it. `stop` ends it from outside.
function ask(message, tell = () => {}) {
  clearTimeout(rest); engine ||= new Worker(new URL('voice-worker.js', import.meta.url), { type: 'module' });
  const e = engine; return new Promise((ok, no) => {
    const end = (why) => { if (engine === e) sleep(); no(new Error(why)); };
    e.onerror = () => end('fault');
    e.onmessage = ({ data: d }) => { if (d.type === 'part') tell(d.part); else if (d.type === 'slow' || d.type === 'fault') end(d.type); else { if (!stay) rest = setTimeout(sleep, 60_000); ok(d); } }; // it holds 120 MB of the phone's memory
    e.postMessage(message);
  });
}
export async function bring(lang, tell) { stay = false; await ask({ type: 'load', lang }, tell); stay = !(await kept(lang)); if (stay) clearTimeout(rest); }
// Longer than 15 seconds is too slow to be of use.
export async function words(lang, { bits, rate }) {
  let late; const wait = new Promise((_, no) => { late = setTimeout(() => { sleep(); no(new Error('slow')); }, 15_000); });
  try { return (await Promise.race([ask({ type: 'words', lang, bits, rate }), wait])).text; } finally { clearTimeout(late); }
}
// Call it from a tap: an iPhone starts sound only then. `sound` comes when the person has finished, or when stop() is called.
export async function hear() {
  const ctx = new AudioContext(); ctx.resume().catch(() => {}); let mic;
  try { mic = await navigator.mediaDevices.getUserMedia({ audio: true }); await ctx.audioWorklet.addModule(new URL('ear.js', import.meta.url)); } catch (e) { mic?.getTracks().forEach((x) => x.stop()); ctx.close().catch(() => {}); throw e; }
  const from = ctx.createMediaStreamSource(mic), ear = new AudioWorkletNode(ctx, 'ear'), bits = [], rate = ctx.sampleRate, over = finished(rate); let stop, late;
  const sound = new Promise((ok) => { stop = () => { stop = () => {}; clearTimeout(late); mic.getTracks().forEach((x) => x.stop()); ctx.close().catch(() => {}); ok({ bits, rate }); }; });
  late = setTimeout(() => stop(), 17_000); // where no sound comes at all
  ear.port.onmessage = ({ data }) => { bits.push(data); if (over(data)) stop(); }; from.connect(ear); ear.connect(ctx.destination);
  return { stop: () => stop(), sound };
}
