// Browser guard for "why is the logo misaligned and inconsistent" (owner ask 2026-12-13; the logo left the top bar on 2026-12-25, so
// the name's home link is what sits on the edge now): on every app's home, help and credits page,
// in WebKit at 390, 768, 1280 and 1600 wide, the header, the page content and the footer share ONE left edge and ONE right edge, and
// the home link is at least a 44px tap target everywhere. Starts each app with `wrangler dev --local`, as scripts/no-resting-shadow.e2e.mjs.
//   node scripts/header-align.e2e.mjs [games/two-truths sites/reelmap ...]     default: every app
// Fails (exit 1) when, by more than 1px:
//   - the header's home link left (the name), the footer's "Credits" left, or the content's leftmost edge differs from the header container's left
//     (a site may put its own link before "Credits" in that row, as Manuals does with Settings: then that link must sit on the edge)
//   - the header's last icon (help), the footer's "Made by hatethespurs" right, or the content's rightmost edge differs from its right
//     (a text page is one reading column: only its left edge and "never wider than the container" are checked)
//   - the home link is under 44px tall
//   - a game's header name is not in that game's own title face, or its size or weight differs between games
// The left/right edges must also be the same container in every app at one width (so the hub, a game and a site line up).
// Env: PW_DIR (folder with playwright installed), SHOTS=/dir (a screenshot per page), ALIGN_TOL (px, default 1), SHARD=i/n.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { reporter } from './ci-report.mjs';
import { sameness } from './design-scope.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOL = Number(process.env.ALIGN_TOL ?? 1);
const WIDTHS = [390, 768, 1280, 1600];
const SHOTS = process.env.SHOTS;

// Runs in the page: every x we compare, as the browser laid it out.
export function measure() {
  const q = (s) => document.querySelector(s);
  const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, w: r.width, h: r.height }; };
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden'; };
  const home = q('.f-header-home, .nk-top__brand'); const title = q('.f-header .f-header-title, .nk-top__name');
  const ts = title && getComputedStyle(title);
  const icons = [...document.querySelectorAll('.f-header-help, .nk-top__icon-link, .f-nav-btn, .nk-nav-btn')].filter(vis);
  // content: the leftmost and rightmost edge of what sits in <main> (not the full-bleed bands, not decoration taken out of the flow)
  const vw = document.documentElement.clientWidth; const main = q('main'); let minL = Infinity; let maxR = -Infinity;
  if (main) for (const e of main.querySelectorAll('*')) {
    if (!vis(e) || e.closest('[aria-hidden="true"], [hidden], svg, picture, .f-playbar')) continue;
    const s = getComputedStyle(e); if (s.position === 'fixed' || s.position === 'absolute') continue;
    let scrolled = false; for (let p = e.parentElement; p && p !== main; p = p.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowX)) { scrolled = true; break; } // a table inside its own scroller
    if (scrolled) continue;
    const r = e.getBoundingClientRect(); if (r.width < 24 || r.height < 8) continue;
    if (r.left <= 0.5 && r.right >= vw - 0.5) continue; // a full-bleed band: its content is measured instead
    if (parseFloat(s.marginLeft) < 0 || parseFloat(s.marginRight) < 0) continue; // a band that bleeds past the margin on purpose and pads its words back in (Game Night's front): its content is measured instead
    minL = Math.min(minL, r.left); maxR = Math.max(maxR, r.right);
  }
  const cred = q('.f-footer-credits, .nk-foot__credit-link'); const cr = rect(cred);
  // the first item of the footer row "Credits" is in: whatever sits left of it on the same line, else "Credits" itself
  const row = cred ? [...cred.parentElement.children].filter((e) => vis(e) && e.getBoundingClientRect().top < cr.t + cr.h && e.getBoundingClientRect().bottom > cr.t) : [];
  const first = row.map(rect).sort((a, b) => a.l - b.l)[0];
  const made = q('.f-footer-made, .nk-foot__made');
  return {
    hin: rect(q('.f-header__in, .nk-top__in')), home: rect(home), help: rect(icons[icons.length - 1]?.matches('.nk-nav-btn, .f-nav-btn') ? icons[icons.length - 1].querySelector('path') : icons[icons.length - 1]), // the menu: its drawn lines end on the margin, its 44px box may reach past fin: rect(q('.f-footer__in, .nk-foot__in')), cred: cr, footFirst: first, made: rect(made),
    content: main ? { l: minL, r: maxR } : null, textPage: !!q('.f-textpage, .nk-textpage, .f-page--left'), vw,
    titleSize: ts && `${ts.fontSize} ${ts.fontWeight}`,
    titleFace: ts && ts.fontFamily.split(',')[0].replace(/["']/g, '').trim(),
    displayFace: ts && ts.getPropertyValue('--f-display-font').split(',')[0].replace(/["']/g, '').trim(),
    helpHref: [...document.querySelectorAll('.f-header-help, .nk-top__icon-link')].at(-1)?.getAttribute('href') ?? null, // in the menu when there is one, so not filtered by sight credHref: cred && cred.getAttribute('href'),
  };
}

// Pure: the problems in one page's measurements (unit-testable without a browser).
export function problems(m, tol = TOL, { family = true } = {}) {
  const out = []; const off = (a, b) => Math.abs(a - b) > tol;
  if (!m.hin || !m.home) return ['no header container or home link found'];
  const L = m.hin.l; const R = m.hin.r;
  if (off(m.home.l, L)) out.push(`home link left ${m.home.l} is not the header container's ${L}`);
  if (m.help && off(m.help.r, R)) out.push(`help icon right ${m.help.r} is not the container's ${R}`);
  if (m.fin && (off(m.fin.l, L) || off(m.fin.r, R))) out.push(`footer container ${m.fin.l}..${m.fin.r} is not ${L}..${R}`);
  // Sameness: a game's footer always starts with "Credits". A site may put its own link first; the row still starts on the edge.
  const start = family ? m.cred : m.footFirst ?? m.cred;
  if (start && off(start.l, L)) out.push(start.l === m.cred.l ? `"Credits" left ${start.l} is not ${L}` : `footer row left ${start.l} is not ${L}`);
  if (m.made && off(m.made.r, R)) out.push(`"Made by hatethespurs" right ${m.made.r} is not ${R}`);
  if (m.content && Number.isFinite(m.content.l)) {
    if (off(m.content.l, L)) out.push(`content left ${m.content.l} is not ${L}`);
    if (m.content.r > R + tol) out.push(`content right ${m.content.r} runs past ${R}`);
    else if (!m.textPage && off(m.content.r, R)) out.push(`content right ${m.content.r} is not ${R}`);
  }
  // The name is the way home: a 44px tap target on every app.
  if (m.home.h < 43.5) out.push(`the home link is ${m.home.h}px tall, under the 44px tap target`);
  return out;
}

// Reelmap's policy says upgrade-insecure-requests, which WebKit applies to 127.0.0.1 too: its stylesheet then fails with a TLS
// error and the page is measured unstyled. Drop that one directive from the page itself (as scripts/theme-toggle.test.mjs does).
async function allowHttp(route) {
  if (route.request().resourceType() !== 'document') return route.continue();
  const res = await route.fetch(); const headers = res.headers(); const csp = headers['content-security-policy'];
  if (csp) headers['content-security-policy'] = csp.replace(/;?\s*upgrade-insecure-requests/, '');
  return route.fulfill({ response: res, headers });
}

const freePort = () => new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
async function startApp(app) {
  const port = await freePort();
  const child = spawn('npx', ['wrangler', 'dev', '--local', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(await freePort())], { cwd: path.join(ROOT, app), stdio: 'ignore', detached: true });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 160; i++) { try { await fetch(base + '/'); return { base, stop: () => { try { process.kill(-child.pid); } catch {} } }; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  try { process.kill(-child.pid); } catch {}
  throw new Error('wrangler dev did not start in 80 seconds');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pw = createRequire((process.env.PW_DIR || ROOT) + '/')('playwright');
  const apps = process.argv.slice(2).filter((a) => !a.startsWith('-'));
  const all = [...fs.readdirSync(path.join(ROOT, 'games')).map((g) => `games/${g}`), ...fs.readdirSync(path.join(ROOT, 'sites')).map((s) => `sites/${s}`)]
    .filter((a) => fs.existsSync(path.join(ROOT, a, 'wrangler.jsonc')));
  const [si, sn] = (process.env.SHARD || '0/1').split('/').map(Number);
  const todo = (apps.length ? apps : all).filter((_, i) => i % sn === si);
  const browser = await pw.webkit.launch();
  let failures = 0; const rows = []; const seen = {};
  const rep = reporter('Header, content and footer edges', { docs: 'scripts/header-align.e2e.mjs (the header container sets the edges; content and footer must match it)' });
  const cmd = (app) => `PW_DIR=<playwright dir> node scripts/header-align.e2e.mjs ${app}`;
  for (const app of todo) {
    let server;
    try { server = await startApp(app); } catch (e) { rep.fail(app, `could not start the app: ${e.message}`, cmd(app)); failures++; continue; }
    try {
      const open = async (w, route) => { const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: 'block' }); const page = await ctx.newPage(); await page.route('**/*', allowHttp); await page.goto(server.base + route, { waitUntil: 'load' }).catch(() => {}); await page.waitForTimeout(400);
        return { ctx, page }; };
      const first = await open(1280, '/'); const m0 = await first.page.evaluate(measure); await first.ctx.close();
      // no header, or a game whose kit stylesheet did not load: nothing to measure here
      if (!m0.home || !m0.hin || m0.hin.h < 50) { console.log(`- ${app}: no styled header served without a build; skipped`); continue; }
      const pages = { home: '/' }; if (m0.helpHref && !/^https?:/.test(m0.helpHref)) pages.help = m0.helpHref; if (m0.credHref && !/^https?:/.test(m0.credHref)) pages.credits = m0.credHref.split('#')[0];
      for (const [name, route] of Object.entries(pages)) for (const w of WIDTHS) {
        const { ctx, page } = await open(w, route); const m = await page.evaluate(measure);
        if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `align-${app.replace('/', '_')}-${name}-${w}.png`) });
        await ctx.close();
        for (const p of problems(m, TOL, { family: sameness(app) })) { failures++; rep.fail(`${app} ${name} (${route}) at ${w}px`, p, cmd(app)); }
        // Cross-app agreement (one container, one logo treatment) is a sameness rule: only the Game Night family is compared.
        if (!m.hin) continue;
        rows.push(`${app} ${name} ${w}`);
        if (!sameness(app)) continue;
        (seen[w] ??= {})[`${app} ${name}`] = `${m.hin.l.toFixed(1)}..${m.hin.r.toFixed(1)}`;
        if (name === 'home' && w === 1280 && m.titleSize) {
          (seen.tile ??= {})[app] = m.titleSize;
          // each game has its own title face (Nishant, 2026-12-25): the name in the bar is set in it
          if (m.titleFace !== m.displayFace) { failures++; rep.fail(`${app} ${name}`, `the header name is in ${m.titleFace}, not the game's title face ${m.displayFace}`, cmd(app)); }
        }
      }
    } finally { server.stop(); }
  }
  await browser.close();
  // one container in every app: all pages at one width share the same edges
  for (const w of WIDTHS) { const vals = new Set(Object.values(seen[w] || {})); if (vals.size > 1) { failures++; rep.fail(`every app at ${w}px`, `apps disagree on the header container: ${JSON.stringify(Object.entries(seen[w]).reduce((a, [k, v]) => ((a[v] ??= []).push(k), a), {}))}`, 'PW_DIR=<playwright dir> node scripts/header-align.e2e.mjs'); } }
  if (new Set(Object.values(seen.tile || {})).size > 1) { failures++; rep.fail('every app, title', `the header name's size or weight differs between apps: ${JSON.stringify(Object.entries(seen.tile).reduce((a, [k, v]) => ((a[v] ??= []).push(k), a), {}))}`, 'PW_DIR=<playwright dir> node scripts/header-align.e2e.mjs'); }
  rep.done(`${rows.length} pages measured in WebKit.`);
  console.log(`${rows.length} pages measured in WebKit; ${failures ? failures + ' problem(s)' : 'header, content and footer share one left and one right edge everywhere'}`);
  process.exit(failures ? 1 : 0);
}
