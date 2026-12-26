// The city guide: every statement has a source, every source is used and reachable by https, and old addresses forward.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.js';
import guide from '../src/generated/guide.js';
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

  it('lists every body a plan needs on its page', async () => {
    for (const p of Object.values(guide.policyPages)) {
      const text = await (await get(`/policies/${p.id}/`)).text();
      expect((text.match(/<li><h3>/g) || []).length, p.id).toBeGreaterThanOrEqual(p.route.length);
      for (const r of p.route) expect(text.replace(/\u00a0/g, ' '), p.id).toContain(`<h3>${guide.bodies.find((x) => x.id === r.body).name}</h3>`);
    }
  });

  it('names each plan and each part once on the front page, and links each page to another', async () => {
    const home = await (await get('/')).text();
    const lists = [...home.matchAll(/<ul class="up-(?:picks|plans|parts)"[^>]*>[\s\S]*?<\/ul>/g)].map((m) => m[0]).join('');
    for (const [path] of written) {
      expect(lists.split(`href="${path}"`).length - 1, path).toBe(1);
      const to = /class="up-next"[\s\S]*?href="([^"]+)"/.exec(await (await get(path)).text())?.[1];
      expect(to, path).not.toBe(path);
      expect((await get(to)).status, path).toBe(200);
    }
  });

  it('keeps a source number on the line of the word before it', async () => {
    const text = await (await get('/policies/free-buses/')).text();
    expect(text.match(/<span class="up-cite">/g).length).toBe(text.match(/<span class="up-tie">[^<\s]+<span class="up-cite">/g).length);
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

describe('the front page answers in plain words', () => {
  const home = renderHome(guide);

  it('opens with plain questions that each lead somewhere, and keeps the compass out of the way', () => {
    expect(home).toMatch(/What do you want to\sknow\?/);
    for (const href of ['#government', '/government/budget/', '/government/laws-and-rules/', '#promises', '/government/borough-neighborhood/']) expect(home, href).toMatch(new RegExp(`up-questions">[\\s\\S]*?href="${href}"`));
    expect(home).toMatch(/see who else has to\sagree/);
    expect(home.indexOf('data-north')).toBeGreaterThan(home.indexOf('id="government"'));
  });
  it('draws the river at the size it is shown, so its land lines up with the words', () => {
    const css = readFileSync(join(ROOT, 'public/guide.css'), 'utf8');
    expect(css).toMatch(/\.up-river \{[^}]*width: 100%; height: 100%/);
    const river = readFileSync(join(ROOT, 'public/river.js'), 'utf8');
    expect(river).toContain("f('off', this.off / this.zoom)");
    expect(river).toContain('z.to / this.zoom');
  });
  it('stops at plain land and draws no more dots than the river needs, so a slow phone keeps up', () => {
    const river = readFileSync(join(ROOT, 'public/river.js'), 'utf8');
    expect(river).toMatch(/if\(d>47\.\)\{gl_FragColor=vec4\(land,1\.\);return;\}/);
    expect(river.indexOf('if(d>47.)')).toBeLessThan(river.indexOf('float cr=fbm'));
    expect(river, 'a resize draws at once').toMatch(/if \(this\.g\) this\.draw\(\);\n    this\.wake/);
    expect(river).toContain('Math.min(phone ? 1 : 1.25, devicePixelRatio)');
  });
  it('keeps a page title larger than the headings under it on a phone', () => {
    const css = readFileSync(join(ROOT, 'public/guide.css'), 'utf8');
    const phone = css.split('\n').find((l) => l.includes('.up-sec h1 {'));
    expect(phone).toMatch(/h1 \{ font-size: var\(--fs-title1\)/);
    expect(phone).toMatch(/h2 \{ font-size: var\(--fs-title2\)/);
  });
  it('has the menu on settings and the not-found page too', async () => {
    for (const path of ['/settings/', '/nothing-here/']) expect(await (await get(path)).text(), path).toContain('class="up-nav"');
  });
  it('has the same menu on every page, marked where you are', async () => {
    for (const [path, label] of [['/policies/jails/', 'Promises'], ['/government/budget/', 'Money'], ['/government/schools/', 'Who runs it'], ['/government/laws-and-rules/', 'Laws']]) {
      const text = await (await get(path)).text();
      expect(/<a href="[^"]*" aria-current="(?:page|true)">([^<]+)<\/a>/.exec(text.slice(text.indexOf('class="up-nav"')))?.[1].replace(/\u00a0/g, ' '), path).toBe(label);
    }
    expect(home).toContain('class="up-nav"');
  });
});

describe('each promise shows where it stands', () => {
  const read = (p) => JSON.parse(readFileSync(new URL(`../data/guide/${p}`, import.meta.url), 'utf8'));
  const status = read('status.json');
  const home = renderHome(guide);
  const answers = Object.fromEntries(home.split('data-answer="').slice(1).map((part) => [part.slice(0, part.indexOf('"')), part.split('class="up-more"')[0]]));

  it('has an entry for every body on every plan it answers for, and no other', () => {
    expect(Object.keys(status.plans)).toEqual(Object.keys(answers));
    for (const [id, plan] of Object.entries(status.plans)) {
      expect(Object.keys(plan.gates).sort(), id).toEqual(read(`policies/${id}.json`).route.map((r) => r.body).sort());
      for (const [body, g] of Object.entries(plan.gates)) {
        expect([true, false, null], `${id} ${body}`).toContain(g.yes);
        if (g.yes !== null) expect(g.url, `${id} ${body}`).toMatch(/^https:\/\//);
        expect(g.note.length, `${id} ${body}`).toBeGreaterThan(10);
      }
    }
  });

  it('lists under Said yes exactly the bodies with a yes on record, on the front page and the plan page', () => {
    for (const [id, html] of Object.entries(answers)) {
      const gates = Object.values(status.plans[id].gates);
      const yes = gates.filter((g) => g.yes === true);
      const [said, waiting = ''] = html.split('up-group is-wait');
      expect((said.match(/<li>/g) || []).length, id).toBe(yes.length);
      expect(html, id).not.toMatch(/Source: <\/a>/);
      expect((waiting.match(/<li>/g) || []).length, id).toBe(gates.length - yes.length);
      const page = renderPolicy(guide, id);
      expect((page.split('up-group is-yes')[1].split('</ul>')[0].match(/<li>/g) || []).length, id).toBe(yes.length);
      for (const g of yes) for (const text of [said, page]) expect(text, id).toContain(g.url.replace(/&/g, '&amp;'));
    }
    expect(answers['free-buses']).toMatch(/1\sof\s5 has said\syes/);
    expect(answers['rent-freeze']).toMatch(/All 3 have said\syes/);
  });
});
