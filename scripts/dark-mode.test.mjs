// Dark mode on every app (docs/design-standard.md, "Dark"): with the system set to dark, the home, help, credits and 404 pages of every
// app stand on a dark ground (the shared one is rgb(27, 26, 23), the `ground` token), carry no light patches, and keep their text at 4.5:1
// (3:1 for large text), in Chromium AND WebKit. Fixes belong in the shared tokens, not in a per-app override.
//
// Needs Playwright and the browsers, so by default it SKIPS when they are missing; CI installs them and runs it with DARK_REQUIRED=1.
//   PW_DIR       folder that has playwright installed (CI)      PW_CHROMIUM   a Chromium-family binary (for example Brave)
//   DARK_ENGINES comma list, default "chromium,webkit"            DARK_DEBUG=1  list every finding
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const REQUIRED = process.env.DARK_REQUIRED === '1';
const ENGINES = (process.env.DARK_ENGINES || 'chromium,webkit').split(',').map((s) => s.trim()).filter(Boolean);
let pw = null;
try { pw = createRequire((process.env.PW_DIR || ROOT) + '/')('playwright'); } catch { /* no playwright here */ }
const skip = !pw && !REQUIRED ? 'playwright is not installed here; CI runs this with DARK_REQUIRED=1' : false;

const MAX_GROUND_LUMINANCE = 0.06; // relative luminance of the page ground in dark: near-black (the shared ground is 0.01; Quest Night's own blue is 0.04)
const PAGES = ['index.html', 'help.html', 'credits.html', '404.html'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

// every app that ships static pages; worker-rendered sites (Reelmap, Receipts, Manuals) have no HTML on disk and are not covered here
const apps = ['games', 'sites'].flatMap((kind) => fs.readdirSync(path.join(ROOT, kind)).map((n) => ({ id: `${kind}/${n}`, pub: path.join(ROOT, kind, n, 'public') })))
  .filter((a) => PAGES.some((p) => fs.existsSync(path.join(a.pub, p))))
  // CHECK_APPS="games/x sites/y" limits the run to those apps (CI sets it when a pull request changes only those apps' folders).
  .filter((a) => !process.env.CHECK_APPS || process.env.CHECK_APPS.split(/[\s,]+/).includes(a.id));

function serve(dir) {
  return new Promise((resolve) => {
    const s = http.createServer((q, res) => {
      let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
      const f = path.join(dir, p);
      if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve(s));
  });
}

// Runs in the page: returns the ground and every contrast or light-patch finding.
function audit() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const toRgb = (c) => { if (/^rgba?\(/.test(c)) return c; cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return `rgba(${d[0]}, ${d[1]}, ${d[2]}, ${d[3] / 255})`; }; // oklch, color(srgb ...)
  const parse = (c) => { const m = toRgb(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [r, g, b, a]; };
  const over = (top, bottom) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + bottom[i] * (1 - a)).concat(1); };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (x, y) => { const a = lum(x), b = lum(y); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const bgOf = (el) => { // composite the backgrounds from the nearest opaque ancestor down to el; null when an image sits under it
    const stack = [];
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.backgroundImage !== 'none') return null;
      const c = parse(cs.backgroundColor); if (c && c[3] > 0) { stack.push(c); if (c[3] === 1) break; }
    }
    let base = [255, 255, 255, 1];
    for (const c of stack.reverse()) base = over(c, base);
    return base;
  };
  const out = { ground: null, text: [], patches: [] };
  const gb = parse(getComputedStyle(document.body).backgroundColor), gh = parse(getComputedStyle(document.documentElement).backgroundColor);
  out.ground = (gb && gb[3] > 0 ? gb : gh)?.slice(0, 3) ?? null; out.groundLum = out.ground ? lum(out.ground) : null;
  // the shared tokens themselves must have flipped on any page that carries them
  for (const n of ['--f-ground', '--nk-ground']) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim();
    if (v && lum(parse(v)) > 0.06) out.text.push(`token ${n} is ${v} in dark`);
  }
  const seen = new Set();
  for (const el of document.body.querySelectorAll('*')) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0 || r.width < 2 || r.height < 2) continue;
    if (el.closest('[hidden],svg,[aria-hidden="true"]')) continue;
    const bg = bgOf(el);
    const own = parse(cs.backgroundColor);
    // a light patch: a big, nearly neutral, light panel (filled buttons and skip links are inverted by design, so only panels count)
    if (own && own[3] === 1 && r.width * r.height > 4000 && !el.closest('a,button,label,summary,input,select,.skip')) {
      const [R, G, B] = own, chroma = Math.max(R, G, B) - Math.min(R, G, B);
      if (lum(own) > 0.5 && chroma < 40) out.patches.push(`${el.tagName.toLowerCase()}.${(el.className?.baseVal ?? el.className ?? '').toString().split(' ')[0]} ${cs.backgroundColor}`);
    }
    const direct = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!direct || !bg) continue;
    const fg = parse(cs.color); if (!fg) continue;
    const c = ratio(over(fg, bg), bg);
    const px = parseFloat(cs.fontSize), large = px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700);
    if (c < (large ? 3 : 4.5)) {
      const key = `${el.tagName}|${cs.color}|${bg.slice(0, 3)}`; if (seen.has(key)) continue; seen.add(key);
      out.text.push(`${c.toFixed(2)}:1 ${large ? '(large) ' : ''}"${el.textContent.trim().slice(0, 30)}" ${cs.color} on rgb(${bg.slice(0, 3).map(Math.round)}) in ${el.tagName.toLowerCase()}.${(el.className?.baseVal ?? el.className ?? '').toString().split(' ')[0]}`);
    }
  }
  return out;
}

for (const engine of ENGINES) {
  test(`dark mode: every app's home, help, credits and 404 are dark, whole and readable, ${engine}`, { skip, timeout: 600000 }, async (t) => {
    const exe = engine === 'chromium' ? process.env.PW_CHROMIUM || undefined : undefined;
    let browser;
    try { browser = await pw[engine].launch(exe ? { executablePath: exe } : {}); }
    catch (e) { if (REQUIRED) throw e; return t.skip(`${engine} is not installed here`); }
    const problems = [];
    for (const app of apps) {
      const srv = await serve(app.pub); const base = `http://127.0.0.1:${srv.address().port}`;
      for (const file of PAGES) {
        if (!fs.existsSync(path.join(app.pub, file))) continue;
        for (const [w, h] of [[390, 844], [1280, 800]]) {
          const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', serviceWorkers: 'block' });
          const page = await ctx.newPage();
          await page.goto(`${base}/${file}`, { waitUntil: 'load' }).catch(() => {});
          await page.waitForTimeout(400);
          const r = await page.evaluate(audit);
          const at = `${app.id}/${file} ${w}px ${engine}`;
          if (r.groundLum == null || r.groundLum > MAX_GROUND_LUMINANCE) problems.push(`${at}: ground is rgb(${r.ground?.map(Math.round)}), not dark`);
          for (const x of r.patches) problems.push(`${at}: light patch ${x}`);
          for (const x of r.text) problems.push(`${at}: low contrast ${x}`);
          await ctx.close();
        }
      }
      srv.close();
    }
    await browser.close();
    if (process.env.DARK_DEBUG) console.log(problems.join('\n'));
    assert.deepEqual(problems, [], `${problems.length} dark-mode problems`);
  });
}
