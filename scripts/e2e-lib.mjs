// Helpers for the games' browser end-to-end scripts (games/*/test/e2e/*.e2e.mjs). They are not part of `npm test`: they
// need a browser and a running dev server (`npx wrangler dev` in the game's folder, or any static server of its public/).
//   BASE      the game's address (default http://localhost:8787)
//   PW_CHROMIUM  path to a Chromium or Chrome for Testing binary (default: Playwright's own)
//   PW_ENGINE    webkit to run in WebKit instead of Chromium
// Playwright comes from the repo's node_modules (or PW_DIR, as scripts/smoke-browser.mjs).
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium, webkit } = require(process.env.PW_DIR ? `${process.env.PW_DIR}/node_modules/playwright` : 'playwright');

export const BASE = process.env.BASE || 'http://localhost:8787';
export { assert };

// PW_ENGINE=webkit runs the same script in Playwright's WebKit (Safari's engine); every script should pass in both.
export async function launch() {
  if (process.env.PW_ENGINE === 'webkit') return webkit.launch();
  return chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined });
}

// A phone-sized page. Dialogs (window.confirm) are recorded and accepted, so a leftover confirm shows up in `page.dialogs`.
export async function openPhone(browser, { url = BASE, width = 390, height = 844, context = null } = {}) {
  const ctx = context || await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.dialogs = [];
  page.errors = [];
  page.on('dialog', (d) => { page.dialogs.push(d.message()); d.accept().catch(() => {}); });
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(url);
  return page;
}

// Click a visible button or link by its text (exact, or a regular expression).
export async function tap(page, text, { within = null } = {}) {
  const root = within ? page.locator(within) : page;
  const pattern = text instanceof RegExp ? text : new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);
  const el = root.locator('button:visible, a:visible, label:visible').filter({ hasText: pattern }).first();
  await el.waitFor({ state: 'visible', timeout: 4000 });
  await el.click();
  await page.waitForTimeout(120);
}

export const buttons = (page, within = 'body') => page.locator(`${within} button:visible, ${within} a.f-btn:visible`).allInnerTexts().then((all) => all.map((t) => t.trim()).filter(Boolean));
export const heading = (page) => page.locator('h1:visible, h2:visible').first().innerText();

// Back and Forward as the browser's buttons, then a moment for the game to react.
export async function back(page) { await page.goBack({ waitUntil: 'commit' }).catch(() => {}); await page.waitForTimeout(350); }
export async function reload(page) { await page.reload(); await page.waitForTimeout(400); }
