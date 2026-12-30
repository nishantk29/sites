// The sums of listening, with nothing of the browser in them.
// From the phone's rate down to the 16,000 a second a pack hears: each new sample is the average of those it replaces.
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
// A phone too slow to listen well is asked to type instead, before anything large is fetched. The best of three, so that one pause does not decide.
// 3 ms on the computer where a second of speech took 0.2; at 13 a short question would take about five seconds.
export const SLOW = 13;
export function slow(now = () => performance.now()) {
  let best = Infinity;
  for (let k = 0; k < 3; k++) { const a = new Float32Array(4096).fill(1.0001), t = now(); let s = 0; for (let j = 0; j < 1000; j++) for (let i = 0; i < 4096; i++) s += a[i] * 0.5; best = Math.min(best, now() - t + (s < 0)); }
  return best > SLOW;
}
