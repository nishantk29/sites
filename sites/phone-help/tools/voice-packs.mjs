// Fetches the listening packs into public/voice/ before a release (wrangler.jsonc, "build"). VOICE_PACKS="ar hi-mr-ur"
// takes only the packs named, and VOICE_PACKS=none none of them. What is already there and whole is left alone. Our own site is asked first, so that a release still
// works if the packs' own repository goes away; every file is checked against its sum in public/js/voice-packs.js.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { COMMIT, ENGINE, PACKS, PIECE, pieces } from '../public/js/voice-packs.js';

const out = new URL('../public/voice/', import.meta.url), SITE = 'https://phonehelp.hatethespurs.com/voice/', THEIRS = `https://raw.githubusercontent.com/dkaraush/tinyasr/${COMMIT}/`;
const sum = (b) => createHash('sha256').update(b).digest('hex');
async function get(url) { const r = await fetch(url, { signal: AbortSignal.timeout(240_000) }); if (!r.ok) throw new Error(`${r.status} ${url}`); return Buffer.from(await r.arrayBuffer()); }
const twice = async (url) => get(url).catch(() => get(url));

async function whole(files, bytes, want, theirs) {
  const right = (b) => b.length === bytes && sum(b) === want;
  const here = files.map((f) => new URL(f, out));
  if (here.every((f) => existsSync(f)) && here.reduce((n, f) => n + statSync(f).size, 0) === bytes && right(Buffer.concat(here.map((f) => readFileSync(f))))) return 'kept';
  let b = await Promise.all(files.map((f) => get(SITE + f))).then(Buffer.concat).catch(() => null), from = 'our site';
  if (!b || !right(b)) { b = await twice(THEIRS + theirs); from = 'its repository'; }
  if (!right(b)) throw new Error(`${theirs} does not match its sum`);
  files.forEach((_, i) => writeFileSync(here[i], b.subarray(i * PIECE, (i + 1) * PIECE)));
  return from;
}

mkdirSync(out, { recursive: true });
const only = (process.env.VOICE_PACKS || '').split(' ').filter(Boolean), jobs = [
  ...Object.entries(ENGINE).map(([file, [theirs, bytes, want]]) => [file, [file], bytes, want, theirs]),
  ...Object.entries(PACKS).filter(([name]) => !only.length || only.includes(name)).map(([name, [bytes, want]]) => [name, pieces(name), bytes, want, `models/${name}.tzf.gz`]),
];
await Promise.all(Array.from({ length: 4 }, async () => { for (let j; (j = jobs.shift());) console.log(j[0], await whole(...j.slice(1))); }));
