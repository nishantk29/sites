// Layout check: node scripts/layout-check.mjs --out DIR URL [URL...]
// Opens each page at a small iPhone and a large iPhone (Safari's bars showing), an iPad and a laptop, in WebKit and
// Chromium, light and dark. It saves pictures and lists what a script can see: sideways scroll, text cut off or
// overlapping, awkward line breaks, lines that stop early, edges that nearly line up, sideways scroll with larger text, controls off screen or too small, and the next button not reachable without scrolling.
// A clean report is not a pass: a person still opens every sheet-*.jpg and judges spacing, balance and whether text
// sits beside the picture it explains.
//
//   --out DIR        where pictures and report.md go (default ./layout-shots)
//   --main SELECTOR  the button a first-time visitor needs; must be on the first screen
//   --steps FILE     JSON list of button texts to tap in order, e.g. ["Play","Deal"]. Each must already be on screen:
//                    Playwright's own click scrolls to a button by itself, which hides exactly this fault.
//   --engines webkit,chromium   --schemes light,dark   --sizes se,max,ipad,laptop (also: phone, the size CI uses)
//   --json FILE      also write the findings as JSON (scripts/layout-ci.mjs compares them with the known list)
//   --no-sheets      skip the contact sheets
//   --no-live        refuse /api/ and other hosts, so a run does not change with the trains or the news
//
// URL may be live or local. WebKit is not preinstalled in cloud threads: see scripts/layout-check-webkit.sh.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire((process.env.PW_DIR || process.cwd()) + '/');
let pw;
try { pw = require('playwright'); } catch { pw = createRequire('/opt/node-tools/node_modules/')('playwright'); }

export const SIZES = {
  phone: { label: 'iPhone 393x659', width: 393, height: 659, phone: true, scale: 2 },
  se: { label: 'small iPhone 375x548', width: 375, height: 548, phone: true },
  max: { label: 'large iPhone 430x739', width: 430, height: 739, phone: true },
  ipad: { label: 'iPad 820x1106', width: 820, height: 1106, phone: true },
  laptop: { label: 'laptop 1280x720', width: 1280, height: 720, phone: false },
};

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const out = path.resolve(opt('out', 'layout-shots'));
const mainSel = opt('main', '');
const stepsFile = opt('steps', '');
const jsonFile = opt('json', '');
const flag = (name) => { const i = args.indexOf(`--${name}`); if (i >= 0) args.splice(i, 1); return i >= 0; };
const noSheets = flag('no-sheets');
const noLive = flag('no-live');
const steps = stepsFile ? JSON.parse(fs.readFileSync(stepsFile, 'utf8')) : [];
const engines = opt('engines', 'webkit,chromium').split(',');
const schemes = opt('schemes', 'light,dark').split(',');
const sizes = opt('sizes', 'se,max,ipad,laptop').split(',');
const urls = args;
if (!urls.length) { console.error('Usage: node scripts/layout-check.mjs --out DIR URL [URL...]'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });

// Runs in the page. Returns [kind, what] pairs.
function measure({ phone }) {
  const found = [];
  const vw = document.documentElement.clientWidth;
  const sx = window.scrollX, sy = window.scrollY;
  const name = (el) => {
    const t = (el.innerText || el.getAttribute('aria-label') || el.getAttribute('alt') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    const cls = typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/)[0]}` : '';
    return `${el.tagName.toLowerCase()}${cls}${t ? ` "${t}"` : ''}`;
  };
  const seen = (el) => {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false; // visually-hidden helpers
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.clipPath === 'inset(50%)' || (s.position === 'absolute' && e.offsetWidth <= 1)) return false;
      if (e.matches('.sr-only, .visually-hidden, [aria-hidden="true"][inert]')) return false;
    }
    return true;
  };
  // An ancestor that scrolls or clips sideways keeps its children from widening the page.
  const boxed = (el) => { for (let e = el.parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) if (getComputedStyle(e).overflowX !== 'visible') return true; return false; };

  const over = document.documentElement.scrollWidth - vw;
  if (over > 1) found.push(['sideways scroll', `page is ${over}px wider than the screen`]);

  const all = [...document.body.querySelectorAll('*')].filter((e) => !(e instanceof SVGElement && e.tagName !== 'svg'));
  const texts = [];
  for (const el of all) {
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
    const control = el.matches('button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button]');
    if (!own.length && !control) continue;
    if (!seen(el)) continue;
    const r = el.getBoundingClientRect();
    if ((r.right > vw + 1 || r.left < -1) && !boxed(el) && r.right > 0 && r.left < vw) found.push([control ? 'control off screen' : 'text off screen', name(el)]);
    const s = getComputedStyle(el);
    if (own.length && /hidden|clip/.test(s.overflowX + s.overflowY)) {
      if (el.scrollWidth > el.clientWidth + 1 && /hidden|clip/.test(s.overflowX)) found.push(['text cut off', `${name(el)}${s.textOverflow === 'ellipsis' ? ' (ends in …)' : ''}`]);
      else if (el.scrollHeight > el.clientHeight + 4 && /hidden|clip/.test(s.overflowY)) found.push(['text cut off', `${name(el)} (bottom)`]);
    }
    if (control && phone) {
      const inline = el.tagName === 'A' && s.display === 'inline' && el.parentElement.innerText.trim().length > el.innerText.trim().length + 10;
      const label = el.closest('label'); const box = label ? label.getBoundingClientRect() : r;
      if (!inline && (box.width < 43.5 || box.height < 43.5)) found.push(['control too small', `${name(el)} ${Math.round(box.width)}x${Math.round(box.height)}`]);
    }
    if (control) { // a button half hidden behind the edge of a box that does not scroll
      let l = r.left, t = r.top, x = r.right, y = r.bottom;
      for (let e = el.parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
        const es = getComputedStyle(e), c = e.getBoundingClientRect();
        if (/auto|scroll/.test(es.overflowX + es.overflowY)) break;
        if (/hidden|clip/.test(es.overflowX)) { l = Math.max(l, c.left); x = Math.min(x, c.right); }
        if (/hidden|clip/.test(es.overflowY)) { t = Math.max(t, c.top); y = Math.min(y, c.bottom); }
      }
      const shown = Math.max(0, x - l) * Math.max(0, y - t) / (r.width * r.height);
      if (shown > 0.05 && shown < 0.9) found.push(['control cut off', `${name(el)} (${Math.round(shown * 100)}% showing)`]);
    }
    for (const node of own) {
      const range = document.createRange(); range.selectNodeContents(node);
      for (let q of range.getClientRects()) {
        let box = { l: q.left, t: q.top, r: q.right, b: q.bottom };
        for (let e = el; e; e = e.parentElement) { // only the part a clipping ancestor lets through
          const es = getComputedStyle(e);
          if (es.overflowX !== 'visible' || es.overflowY !== 'visible') { const c = e.getBoundingClientRect(); if (e !== document.documentElement && e !== document.body) box = { l: Math.max(box.l, c.left), t: Math.max(box.t, c.top), r: Math.min(box.r, c.right), b: Math.min(box.b, c.bottom) }; }
        }
        if (box.r - box.l < 3 || box.b - box.t < 3) continue;
        let stuck = false; for (let e = el; e; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) stuck = true;
        const lead = (box.b - box.t) * 0.18; // a line's box is taller than its letters, so tight headings are not a collision
        texts.push({ el, stuck, ...box, t: box.t + lead, b: box.b - lead });
      }
    }
  }
  // Two pieces of text on top of each other. Line boxes touch by design, so ask for a third of the smaller one.
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el) || a.stuck !== b.stuck) continue;
    const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
    if (w > 3 && h > 0.35 * Math.min(a.b - a.t, b.b - b.t)) found.push(['text overlapping', `${name(a.el)} on ${name(b.el)}`]);
  }
  // Line breaks: a word left on its own, a heading line holding only "the" or "of", a number parted from its unit.
  const UNIT = /^(%|km|mi|miles?|m|ft|kg|lbs?|kW|MW|GW|kWh|MWh|GWh|TWh|million|billion|trillion|percent|years?|months?|weeks?|days?|hours?|hrs?|minutes?|mins?|seconds?|secs?|a\.?m\.?|p\.?m\.?|AM|PM)[.,;:!?)]*$/;
  const MONTH = /^(Jan|Feb|Mar|Apr|May|June?|July?|Aug|Sept?|Oct|Nov|Dec|January|February|March|April|August|September|October|November|December)\.?$/;
  for (const el of all) {
    if (!seen(el) || getComputedStyle(el).display === 'inline') continue;
    const words = (el.textContent || '').trim().split(/[ \t\n\r]+/); // a no-break space keeps two words one
    if (words.length < 2) continue;
    // Words set inside a decorative drawing are part of the picture, and which frame is on screen changes from run to run.
    if (el.closest('svg[aria-hidden="true"]')) continue;
    const heading = /^H[1-6]$/.test(el.tagName);
    const prose = /^(P|LI|DD|FIGCAPTION|BLOCKQUOTE)$/.test(el.tagName);
    const short = !prose && !heading && words.length <= 9 && !el.querySelector('br, svg, img');
    if (!heading && !prose && !short) continue;
    // Only words that run on as one sentence: a row or a stack of separate parts breaks where it is built to.
    if (/flex|grid|table/.test(getComputedStyle(el).display) && el.children.length) continue;
    if ([...el.querySelectorAll('*')].some((c) => getComputedStyle(c).display !== 'inline')) continue;
    const set = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      for (const m of n.textContent.matchAll(/[^ \t\n\r]+/g)) {
        const range = document.createRange(); range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
        const rects = [...range.getClientRects()], first = rects[0];
        const mid = (r) => r.top + r.height / 2;
        // Latin inside Arabic ("Line.") comes as two boxes on one row, so take both; a box on another row is a hyphen break.
        const row = rects.filter((r) => Math.abs(mid(r) - mid(first)) < 8), tail = rects.find((r) => !row.includes(r));
        const q = first && { top: first.top, height: first.height, width: row.reduce((sum, r) => sum + r.width, 0), left: Math.min(...row.map((r) => r.left)), right: Math.max(...row.map((r) => r.right)) };
        if (q && q.width > 1) set.push({ word: m[0], glued: m.index === 0 && set.length > 0 && !/[ \n\t\r]$/.test(set.at(-1).text), text: n.textContent.slice(0, m.index + m[0].length), y: q.top + q.height / 2, l: q.left, r: q.right, whole: !tail, tail, tied: getComputedStyle(n.parentElement).whiteSpace === 'nowrap' });
      }
    }
    // A column too narrow for a word cuts it in two ("Explain/ed"); a hyphen or a slash is a proper place to break.
    const cut = set.find((w) => w.tail && /^[A-Za-z’'\u00a0]{4,}[.,:;!?]?$/.test(w.word));
    if (cut) found.push(['word broken in the middle', `${name(el)} ("${cut.word.replace(/\u00a0/g, ' ')}")`]);
    const lines = [];
    for (const w of set) { if (lines.length && Math.abs(w.y - lines.at(-1)[0].y) < 8) lines.at(-1).push(w); else lines.push([w]); }
    if (lines.length < 2) continue;
    // A column too narrow for the last two words together cannot do better than leave one behind.
    const pair = set.length > 1 && set.at(-2).r - set.at(-2).l + set.at(-1).r - set.at(-1).l + parseFloat(getComputedStyle(el).fontSize) * 0.25 > el.clientWidth;
    if (!pair && set.length >= 3 && lines.at(-1).length === 1 && !lines.at(-1)[0].word.includes('\u00a0') && !/[\u3040-\u9fff]/.test(lines.at(-1)[0].word))  // a run of Chinese or Japanese is a phrase, not a word
      found.push(['one word on the last line', `${name(el)} ("${lines.at(-1)[0].word}")`]);
    // Words fill the line and break only when the next one will not fit (owner, 2026-12-28). Safari's
    // text-wrap: pretty and balance even out a whole paragraph and stop lines far short of the edge.
    if (prose && !el.querySelector('br, img, svg, button, input')) {
      const s = getComputedStyle(el);
      const width = el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
      for (let i = 1; i < lines.length; i++) {
        const next = lines[i][0];
        if (!next.whole || next.tied || /[\u3040-\u9fff]/.test(next.word)) continue;
        const end = lines[i - 1].at(-1); // words of different sizes on one row are not two lines
        if (s.direction === 'rtl' ? next.r <= end.l + 2 : next.l >= end.r - 2) continue;
        if (end.tail) continue; // the line broke inside that word, at its hyphen
        const carried = lines[i - 2]?.at(-1).tail; // the second half of a word broken at its hyphen starts this line
        const row = carried ? [...lines[i - 1], { l: carried.left, r: carried.right }] : lines[i - 1];
        const used = Math.max(...row.map((w) => w.r)) - Math.min(...row.map((w) => w.l));
        let need = next.r - next.l + parseFloat(s.fontSize) * 0.3;
        for (const w of lines[i].slice(1)) { if (!w.glued) break; need += w.r - w.l; } // "<abbr>ISO</abbr>s" is one word
        const spare = width - used - need;
        if (spare > width * 0.08) { found.push(['line stops early', `${name(el)} ("${next.word}" would have fitted)`]); break; }
      }
    }
    if (heading && lines.slice(0, -1).some((l) => l.length === 1 && l[0].word.length <= 3)) found.push(['odd heading break', name(el)]);
    for (let i = 1; i < lines.length; i++) {
      const before = lines[i - 1].at(-1).word, after = lines[i][0].word;
      const amount = /^[~$€£₹(]*\d[\d,.]*$/.test(before);
      if ((amount && UNIT.test(after)) || (MONTH.test(before) && /^\d{1,2}(st|nd|rd|th)?[.,;:)]*$/.test(after))) found.push(['number split from its unit', `${name(el)} ("${before}" / "${after}")`]);
    }
  }
  // Blocks of words that almost share a left edge read as a mistake: the same edge, or a clear indent.
  const edges = new Map();
  for (const el of all) {
    if (!/^(H[1-6]|P|UL|OL)$/.test(el.tagName) || !seen(el) || /center|right|end/.test(getComputedStyle(el).textAlign)) continue;
    if (el.closest('table, pre, nav, [popover]')) continue;
    const words = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
    if (!words) continue;
    const range = document.createRange(); range.selectNodeContents(words);
    const q = range.getClientRects()[0];
    if (q && q.width > 1 && q.left >= 0 && q.left < 80) { const k = Math.round(q.left); if (!edges.has(k)) edges.set(k, []); edges.get(k).push(el); }
  }
  const main = [...edges].sort((a, b) => b[1].length - a[1].length)[0];
  if (main && main[1].length > 2) for (const [left, els] of edges) if (Math.abs(left - main[0]) >= 2 && Math.abs(left - main[0]) <= 6) found.push(['left edges do not line up', `${name(els[0])} starts ${left - main[0]}px from the rest`]);
  // A picture stacked on its words, with left edges that nearly agree (owner ask 2026-12-26: the homepage panel).
  for (const art of all) {
    if (!art.matches('img, svg, canvas, video, picture') || art.closest('a, button, nav, header, footer') || !seen(art)) continue;
    const a = art.getBoundingClientRect();
    if (a.width < 60 || a.height < 40) continue;
    const words = [...(art.parentElement?.children || [])].find((e) => /^(H[1-6]|P|UL|OL|DL)$/.test(e.tagName) && seen(e) && !/center|right|end/.test(getComputedStyle(e).textAlign) && e.getBoundingClientRect().top >= a.bottom - 2);
    if (!words) continue;
    const range = document.createRange(); range.selectNodeContents(words);
    const q = range.getClientRects()[0];
    if (!q) continue;
    const off = Math.round(Math.abs(q.left - a.left)), centred = Math.abs(a.left + a.width / 2 - vw / 2) < 3;
    if (off >= 2 && off <= 32 && !centred) found.push(['picture and words do not line up', `${name(words)} starts ${off}px from the edge of the picture above it`]);
  }
  window.scrollTo(sx, sy);
  return found;
}

// Every button's words written twice over, as a long translation would be: it must still fit. Restored afterwards.
function longLabels() {
  const vw = document.documentElement.clientWidth;
  const found = [], changed = [];
  const controls = [...document.querySelectorAll('button, summary, [role=button], a[class*="btn"], a[class*="button"]')]
    .filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().width > 2 && e.innerText.trim() && !e.closest('svg'));
  const before = document.documentElement.scrollWidth;
  const names = controls.map((e) => `${e.tagName.toLowerCase()} "${e.innerText.trim().replace(/\s+/g, ' ').slice(0, 40)}"`);
  for (const el of controls) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent.trim()) { changed.push([n, n.textContent]); n.textContent = `${n.textContent.trim()} ${n.textContent.trim()}`; }
  }
  // The words themselves, measured: a button's invisible wider tap area (::after), or a name kept for
  // screen readers in a 1px box, is not a spill.
  const spills = (el, box) => {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      if (node.parentElement !== el && node.parentElement.offsetWidth <= 1) continue;
      const words = document.createRange(); words.selectNodeContents(node);
      if ([...words.getClientRects()].some((w) => w.width > 0 && (w.right > box.right + 2 || w.left < box.left - 2 || w.bottom > box.bottom + 2 || w.top < box.top - 2))) return true;
    }
    return false;
  };
  controls.forEach((el, i) => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    let boxed = false;
    for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).overflowX !== 'visible') boxed = true;
    if (!boxed && r.right > vw + 1) found.push(['long label', `${names[i]} runs off the screen`]);
    else if (/hidden|clip/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1) found.push(['long label', `${names[i]} is cut off`]);
    else if (s.display !== 'inline' && spills(el, r)) found.push(['long label', `${names[i]} spills out of its button`]);
  });
  if (document.documentElement.scrollWidth > Math.max(before, vw) + 1) found.push(['long label', 'the page scrolls sideways']);
  for (const [n, text] of changed) n.textContent = text;
  return found;
}

// How far the page jumped when its own fonts arrived: the layout shifts Chromium recorded around that moment.
async function fontShift() {
  const fonts = performance.getEntriesByType('resource').filter((e) => /\.(woff2?|ttf|otf)(\?|$)/.test(e.name));
  if (!fonts.length) return 0;
  const shifts = await new Promise((done) => {
    const seen = [];
    new PerformanceObserver((list) => seen.push(...list.getEntries())).observe({ type: 'layout-shift', buffered: true });
    setTimeout(() => done(seen), 100);
  });
  return shifts.filter((s) => fonts.some((f) => s.startTime >= f.responseEnd - 20 && s.startTime <= f.responseEnd + 300)).reduce((sum, s) => sum + s.value, 0);
}

// The tallest band of the screen, as a share of its height, with no words, picture or control in it.
function blank() {
  const spans = [];
  const add = (r) => { if (r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth) spans.push([Math.max(0, r.top), Math.min(innerHeight, r.bottom)]); };
  for (const el of document.body.querySelectorAll('*')) {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (el.matches('img, svg, canvas, video, iframe, input, select, textarea, button, hr') || getComputedStyle(el).backgroundImage.startsWith('url(')) add(el.getBoundingClientRect());
    for (const n of el.childNodes) {
      if (n.nodeType !== 3 || !n.textContent.trim()) continue;
      const range = document.createRange(); range.selectNodeContents(n);
      for (const r of range.getClientRects()) add(r);
    }
  }
  let end = 0, gap = 0;
  for (const [top, bottom] of spans.sort((a, b) => a[0] - b[0])) { gap = Math.max(gap, top - end); end = Math.max(end, bottom); }
  return Math.max(gap, innerHeight - end) / innerHeight;
}

// Is this element wholly on the first screen and not under something else (a fixed bar, a pop-up)?
function reach(el) {
  const r = el.getBoundingClientRect();
  if (r.bottom > innerHeight + 1 || r.top < -1) return `is off the first screen (ends at ${Math.round(r.bottom)}px of ${innerHeight})`;
  const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  if (top && top !== el && !el.contains(top) && !top.contains(el)) return `is covered by ${top.tagName.toLowerCase()}.${String(top.className).split(' ')[0]}`;
  return '';
}

const slug = (url) => url.replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'page';
const results = new Map(); // "url | kind | what" -> set of "engine size scheme"
const shots = [];
const add = (url, kind, what, where) => { const k = JSON.stringify([url, kind, what]); if (!results.has(k)) results.set(k, new Set()); results.get(k).add(where); };

// WebKit applies upgrade-insecure-requests to 127.0.0.1 too, which a local server cannot answer: the page is then
// photographed with no styles (Reelmap). Drop that one directive from the page itself, as scripts/header-align.e2e.mjs does.
async function allowHttp(route) {
  if (route.request().resourceType() !== 'document' || !/^http:\/\/(localhost|127\.0\.0\.1)/.test(route.request().url())) return route.fallback();
  const res = await route.fetch(); const headers = res.headers(); const csp = headers['content-security-policy'];
  if (csp) headers['content-security-policy'] = csp.replace(/;?\s*upgrade-insecure-requests/, '');
  return route.fulfill({ response: res, headers });
}

const browsers = {};
for (const engine of engines) {
  const launch = process.env.HTTPS_PROXY && urls.some((u) => !/localhost|127\.0\.0\.1/.test(u)) ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {};
  browsers[engine] = await pw[engine].launch(launch);
}

for (const url of urls) for (const engine of engines) for (const scheme of schemes) for (const size of sizes) {
  const z = SIZES[size], where = `${engine} ${size} ${scheme}`, id = `${slug(url)}--${engine}-${scheme}-${size}`;
  const ctx = await browsers[engine].newContext({ viewport: { width: z.width, height: z.height }, colorScheme: scheme, hasTouch: z.phone, deviceScaleFactor: z.scale || 1, serviceWorkers: 'block', ...(z.phone && engine === 'webkit' ? { isMobile: true } : {}) });
  if (noLive) await ctx.route((u) => u.pathname.startsWith('/api/') || !/^(localhost|127\.0\.0\.1)$/.test(u.hostname), (r) => r.abort());
  if (engine === 'webkit' && url.startsWith('http:')) await ctx.route('**/*', allowHttp);
  // A font that arrives late, as on a phone's connection, so a page that jumps when it lands is seen to.
  if (engine === 'chromium' && z.phone) await ctx.route(/\.(woff2?|ttf|otf)(\?|$)/, async (r) => { await new Promise((done) => setTimeout(done, 700)); await r.fallback().catch(() => {}); });
  const page = await ctx.newPage();
  // Every other check measures the styled page, so a page that lost a stylesheet of its own must say so.
  const noStyle = (req) => { if (req.resourceType() === 'stylesheet' && new URL(req.url()).hostname === new URL(url).hostname) add(url, 'stylesheet did not load', new URL(req.url()).pathname, where); };
  page.on('requestfailed', noStyle);
  page.on('response', (r) => { if (r.status() >= 400) noStyle(r.request()); });
  page.on('pageerror', (e) => add(url, 'script error', e.message.slice(0, 120), where));
  try {
    const res = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    if (res && res.status() >= 400 && !/404/.test(url)) add(url, 'did not load', `answered ${res.status()}`, where);
    await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(800);
    if (/\/ar(\/|$)|[?&]lang=ar\b/.test(url) && await page.evaluate(() => document.documentElement.dir) !== 'rtl') add(url, 'not right to left', 'an Arabic page without dir="rtl"', where);
    const first = `${id}.jpg`;
    await page.screenshot({ path: path.join(out, first), type: 'jpeg', quality: 70 });
    if (mainSel) {
      const el = await page.$(mainSel);
      if (!el) add(url, 'main button', `nothing matches ${mainSel}`, where);
      else { const why = await el.evaluate(reach); if (why) add(url, 'main button', why, where); }
    }
    // Scroll to the end and back so things that appear on scroll are there for the full-page picture.
    const tall = await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight && y < 30000; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); await new Promise((r) => setTimeout(r, 300)); return document.documentElement.scrollHeight; });
    const full = `${id}--full.jpg`;
    await page.screenshot({ path: path.join(out, full), type: 'jpeg', quality: 60, fullPage: true, ...(tall > 16000 ? { clip: { x: 0, y: 0, width: z.width, height: 16000 } } : {}) });
    for (const [kind, what] of await page.evaluate(measure, { phone: z.phone })) add(url, kind, what, where);
    if (z.phone) {
      if (engine === 'chromium' && await page.evaluate(fontShift) > 0.05) add(url, 'text moves when a font loads', 'the page jumps as its font arrives', where);
      for (const [kind, what] of await page.evaluate(longLabels)) add(url, kind, what, where);
    }
    if (size === 'se') { // a phone with its text set large must still not scroll sideways
      const style = await page.addStyleTag({ content: 'html { font-size: 150% !important }' });
      await page.waitForTimeout(300);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (wide > 1) add(url, 'larger text', `page is ${wide}px wider than the screen with text at 150%`, where);
      await style.evaluate((el) => el.remove());
    }
    const scrolled = [];
    const screens = Math.min(8, Math.ceil(tall / z.height));
    for (let i = 1; i < screens; i += 1) {
      await page.evaluate((y) => scrollTo(0, y), Math.round(i * (tall - z.height) / (screens - 1)));
      await page.waitForTimeout(500);
      // Not the last screen: a footer under a short page is not a fault.
      if (z.phone && i < screens - 1 && await page.evaluate(blank) > 0.6) add(url, 'mostly empty screen', `screen ${i + 1} of ${screens}`, where);
      const file = `${id}--scroll${i}.jpg`;
      await page.screenshot({ path: path.join(out, file), type: 'jpeg', quality: 60 });
      scrolled.push(file);
    }
    await page.evaluate(() => scrollTo(0, 0));
    shots.push({ url, engine, scheme, size, first, full, scrolled });
    let n = 0;
    for (const text of steps) {
      n += 1;
      const el = page.locator('button:visible, a:visible, label:visible, [role=button]:visible').filter({ hasText: text }).first();
      if (!(await el.count())) { add(url, 'next button', `step ${n} "${text}" not found`, where); break; }
      const why = await el.evaluate(reach);
      if (why) add(url, 'next button', `step ${n} "${text}" ${why}`, where);
      await el.click();
      await page.waitForTimeout(700);
      const file = `${id}--step${n}.jpg`;
      await page.screenshot({ path: path.join(out, file), type: 'jpeg', quality: 70 });
      for (const [kind, what] of await page.evaluate(measure, { phone: z.phone })) add(url, kind, `after step ${n}: ${what}`, where);
      shots.push({ url, engine, scheme, size, step: n, first: file });
    }
  } catch (e) {
    add(url, 'did not load', e.message.split('\n')[0].slice(0, 160), where);
  }
  await ctx.close();
}

// One sheet per page, engine and scheme: first screens side by side on top, whole pages below.
const sheetBrowser = browsers[engines[0]];
const data = (f) => `data:image/jpeg;base64,${fs.readFileSync(path.join(out, f)).toString('base64')}`;
const sheets = [];
for (const url of noSheets ? [] : urls) for (const engine of engines) for (const scheme of schemes) {
  const set = shots.filter((s) => s.url === url && s.engine === engine && s.scheme === scheme);
  if (!set.length) continue;
  const fig = (s, f, style) => `<figure><figcaption>${SIZES[s.size].label}${s.step ? ` step ${s.step}` : ''}</figcaption><img src="${data(f)}" style="${style}"></figure>`;
  const html = `<body style="margin:0;padding:16px;background:#888;font:14px sans-serif;width:max-content"><style>div{display:flex;gap:16px;align-items:flex-start;margin-bottom:24px}figure{margin:0}img{display:block}</style><p>${url} · ${engine} · ${scheme}</p>
<div>${set.map((s) => fig(s, s.first, `height:${Math.round(SIZES[s.size].height * 0.6)}px`)).join('')}</div>
${set.filter((s) => s.scrolled?.length).map((s) => `<div>${[s.first, ...s.scrolled].map((f, i) => fig({ ...s, step: 0 }, f, `height:${s.size === 'laptop' ? 240 : 300}px`)).join('')}</div>`).join('')}
<div>${set.filter((s) => s.full).map((s) => fig(s, s.full, `width:${s.size === 'laptop' ? 640 : s.size === 'ipad' ? 410 : 260}px`)).join('')}</div>`;
  const page = await sheetBrowser.newPage({ viewport: { width: 1200, height: 800 } });
  await page.setContent(html, { waitUntil: 'load' });
  const file = `sheet-${slug(url)}--${engine}-${scheme}.jpg`;
  await page.screenshot({ path: path.join(out, file), type: 'jpeg', quality: 65, fullPage: true });
  sheets.push(file);
  await page.close();
}
for (const b of Object.values(browsers)) await b.close();

const total = engines.length * schemes.length * sizes.length;
const lines = ['# Layout check', '', 'A script finds only some faults. Open every sheet below before calling a page good.', ''];
for (const url of urls) {
  lines.push(`## ${url}`, '');
  const rows = [...results].map(([k, w]) => [...JSON.parse(k), [...w]]).filter((r) => r[0] === url).sort((a, b) => a[1].localeCompare(b[1]));
  if (!rows.length) lines.push('The script found nothing.');
  for (const [, kind, what, wheres] of rows) lines.push(`- **${kind}**: ${what} — ${wheres.length === total ? 'everywhere' : [...new Set(wheres.map((w) => w.split(' ')[1]))].join(', ') + ` (${wheres.length} of ${total})`}`);
  lines.push('', ...sheets.filter((s) => s.startsWith(`sheet-${slug(url)}--`)).map((s) => `- [ ] ${s}`), '');
}
fs.writeFileSync(path.join(out, 'report.md'), lines.join('\n'));
if (jsonFile) fs.writeFileSync(jsonFile, JSON.stringify([...results].map(([k, w]) => [...JSON.parse(k), [...w]]), null, 1));
console.log(`${results.size} findings, ${sheets.length} sheets to look at: ${path.join(out, 'report.md')}`);
