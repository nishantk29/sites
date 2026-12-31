// Proof that the daily visit finds faults: a small page with one of each planted, and the same page without them.
//   PW_DIR=<dir with playwright> node scripts/loop/selftest.mjs
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const page = (faults) => `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>t</title>
<style>button{display:block;height:48px;width:200px;margin:8px}input{height:48px;margin:8px}#cover{position:fixed;left:0;top:0;width:100%;height:70px}
${faults ? 'main{touch-action:none}' : ''}</style>
<main><button id="ok">Works</button><button id="dead">Nothing</button>${faults ? '<div id="cover"></div>' : ''}
<input type="search" id="q"><ul id="found" style="margin-top:${faults ? 420 : 4}px"></ul><div style="height:1200px"></div></main>
<script>ok.onclick=()=>ok.insertAdjacentHTML('afterend','<p class="more">Done</p>');
q.oninput=()=>found.innerHTML='<li>'+q.value+'</li>';
${faults ? '' : "dead.onclick=()=>dead.insertAdjacentHTML('afterend','<p class=\"other\">Done</p>');"}</script>`;

const server = http.createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(page(req.url.startsWith('/faulty'))); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const visit = async (route) => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'loop-'));
  await promisify(execFile)(process.execPath, [path.join(here, 'visit.mjs'), '--out', out, '--states', '6', base + route]);
  return JSON.parse(fs.readFileSync(path.join(out, 'findings.json'), 'utf8'));
};
const faulty = await visit('/faulty');
const clean = await visit('/clean');
server.close();

const missing = ['covered control', 'tap does nothing', 'hidden by keyboard', 'swipe does not scroll'].filter((k) => !faulty.some((f) => f.kind === k));
console.log('planted page:', faulty.map((f) => `${f.kind}: ${f.what}`));
console.log('clean page:', clean.map((f) => `${f.kind}: ${f.what}`));
if (missing.length || clean.length) { console.error(`FAILED. Missed: ${missing.join(', ') || 'none'}. False alarms: ${clean.length}`); process.exit(1); }
console.log('All four planted faults found, no false alarms.');
