// The city guide: every statement has a source, every source is used and reachable by https, and old addresses forward.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.js';
import guide from '../src/generated/guide.js';
import { start, today } from '../public/flow.js';
import { renderHome, renderPolicy } from '../src/guide/render.js';
import { createApp } from '../src/app.js';

const politician = JSON.parse(readFileSync(join(ROOT, 'data', 'politicians', 'zohran-mamdani.json'), 'utf8'));
const app = createApp([politician], { guide });
const get = (path) => app.fetch(new Request(`https://cityhall.hatethespurs.com${path}`));
const written = [...Object.values(guide.policyPages).map((d) => [`/policies/${d.id}/`, d]), ...Object.values(guide.partPages).map((d) => [`/government/${d.id}/`, d])];

/** Every object in a page that states something: it has `text`, `does` or `value`. */
function claims(node, found = []) {
  if (Array.isArray(node)) node.forEach((n) => claims(n, found));
  else if (node && typeof node === 'object') {
    if (node.text || node.does || node.value) found.push(node);
    Object.values(node).forEach((n) => claims(n, found));
  }
  return found;
}

describe('city guide', () => {
  it('cites a listed source for every statement and uses every source it lists', () => {
    for (const [path, d] of written) {
      const used = new Set();
      for (const c of claims(d)) {
        expect(c.s?.length, `${path}: ${c.text || c.does || c.value}`).toBeGreaterThan(0);
        c.s.forEach((id) => { expect(d.sources[id], `${path}: ${id}`).toBeTruthy(); used.add(id); });
      }
      expect([...used].sort(), path).toEqual(Object.keys(d.sources).sort());
      for (const s of Object.values(d.sources)) expect(s.url).toMatch(/^https:\/\//);
      expect(d.checked, path).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('names every body on a route', () => {
    const known = new Set(guide.bodies.map((b) => b.id));
    for (const p of Object.values(guide.policyPages)) {
      for (const r of p.route) expect(known.has(r.body), `${p.id}: ${r.body}`).toBe(true);
    }
  });

  it('puts every promise on file that the old site showed under one policy', () => {
    const listed = guide.policies.flatMap((p) => p.promises);
    const promises = politician.items.filter((i) => i.rule && i.section !== 'action').map((i) => i.id);
    expect(new Set(listed).size).toBe(listed.length);
    expect(promises.filter((id) => !listed.includes(id))).toEqual([]);
  });

  it('serves the home page and every written page with no status counts or score', async () => {
    for (const [path] of [['/'], ['/about/'], ...written]) {
      const res = await get(path);
      expect(res.status, path).toBe(200);
      expect(await res.text(), path).not.toMatch(/out of 10|rc-status|NaN|undefined|—/);
    }
  });

  it('forwards the old promise addresses', async () => {
    const res = await get('/zohran-mamdani/fare-free-buses/');
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('https://cityhall.hatethespurs.com/policies/free-buses/');
    expect((await get('/zohran-mamdani/')).headers.get('location')).toBe('https://cityhall.hatethespurs.com/');
    expect((await get('/policies/nothing/')).status).toBe(404);
  });

  it('wears one name everywhere, including the settings, credits and missing pages', async () => {
    for (const path of ['/', '/about/', '/credits/', '/settings/', '/nothing/', '/policies/jails/']) {
      const text = await (await get(path)).text();
      expect(text, path).toContain('<span class="nk-top__name">City Hall Explained</span>');
      expect(text, path).toContain('href="/upstream.css"');
      expect(text.replace(/<ul class="nk-notfound__list">[\s\S]*?<\/ul>/, ''), path).not.toMatch(/Policy Receipts|How New York Runs|>Upstream</);
    }
  });

  it('puts a gate on the river for every body on a plan, furthest first', async () => {
    const levels = ['washington', 'albany', 'authority', 'city', 'neighborhood', 'voters'];
    for (const p of Object.values(guide.policyPages)) {
      const text = await (await get(`/policies/${p.id}/`)).text();
      const gates = [...text.matchAll(/data-gate(?: data-yes)? data-zone="([a-z]+)"/g)].map((m) => levels.indexOf(m[1]));
      expect(gates.length, p.id).toBe(p.route.length);
      expect(gates, p.id).toEqual([...gates].sort((a, b) => a - b));
    }
  });

  it('links the front page to every plan and every part once in its lists, and each page to another', async () => {
    const home = await (await get('/')).text();
    const lists = home.slice(home.indexOf('id="policies"'));
    for (const [path] of written) {
      expect(lists.split(`href="${path}"`).length - 1, path).toBe(1);
      const to = /class="up-next"[\s\S]*?href="([^"]+)"/.exec(await (await get(path)).text())?.[1];
      expect(to, path).not.toBe(path);
      expect((await get(to)).status, path).toBe(200);
    }
  });

  it('keeps inline styles out, which the security policy would drop', async () => {
    for (const [path] of [['/'], ...written]) expect(await (await get(path)).text(), path).not.toMatch(/ style="|<style/);
  });

  it('divides the river in proportion where a cost divides', async () => {
    expect(await (await get('/policies/free-buses/')).text()).toContain('data-share="0.823"');
  });

  it('repaints the river when the device turns dark while the page is open', () => {
    const river = readFileSync(join(ROOT, 'public/river.js'), 'utf8');
    // Listening on the query that isDark() reads loses the change event in Chromium.
    expect(river).toMatch(/matchMedia\('\(prefers-color-scheme: dark\)'\)\.addEventListener\('change', recolour\)/);
    expect(river).not.toContain('night.addEventListener');
  });
});

describe('the gates explain themselves', () => {
  it('says what the river and the gates are before drawing them, and names every gate and where it ends', async () => {
    const html = await (await get('/')).text();
    expect(html).toContain('<h1>Who has to say\u00a0yes?</h1>');
    expect(html).toContain('Each red gate is someone who has to agree');
    expect(html).toContain('<b>Your street</b>');
    // The compass is out of the gate drawing, below the plans and the pages.
    expect(html.indexOf('data-north')).toBeGreaterThan(html.indexOf('id="government"'));
  });
});

describe('the river shows where each plan stands', () => {
  const read = (p) => JSON.parse(readFileSync(new URL(`../data/guide/${p}`, import.meta.url), 'utf8'));
  const status = read('status.json');
  const home = renderHome(guide);
  const drawn = JSON.parse(/<script type="application\/json" id="plans-data">([\s\S]*?)<\/script>/.exec(home)[1]);

  it('has a gate for every step of every plan the river draws, and no other', () => {
    expect(Object.keys(status.plans)).toEqual(Object.keys(drawn));
    for (const [id, plan] of Object.entries(status.plans)) {
      expect(Object.keys(plan.gates).sort(), id).toEqual(read(`policies/${id}.json`).route.map((r) => r.body).sort());
      for (const [body, g] of Object.entries(plan.gates)) {
        expect([true, false, null], `${id} ${body}`).toContain(g.yes);
        if (g.yes !== null) expect(g.url, `${id} ${body}`).toMatch(/^https:\/\//);
        expect(g.note.length, `${id} ${body}`).toBeGreaterThan(10);
      }
    }
  });

  it('draws open exactly the gates with a yes on record, and holds the water at the first other one', () => {
    for (const [id, plan] of Object.entries(drawn)) {
      const gates = Object.values(status.plans[id].gates);
      expect(plan.route.map((s) => s.yes).sort(), id).toEqual(gates.map((g) => g.yes).sort());
      expect(start(plan.route), id).toEqual(plan.route.map((s) => s.yes === true));
      const page = renderPolicy(guide, id);
      expect((page.match(/data-gate data-yes/g) || []).length, id).toBe(gates.filter((g) => g.yes === true).length);
      for (const g of gates.filter((x) => x.yes)) expect(page, id).toContain(g.url.replace(/&/g, '&amp;'));
    }
    expect(today(drawn['free-buses'].route)).toEqual({ title: 'Waiting on the State Legislature', also: 'Already said yes: Mayor.' });
    expect(today(drawn['rent-freeze'].route).title).toBe('Every gate has said yes');
  });
});
