import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { politicians as realPoliticians } from '../src/generated/registry.js';
import { seedPoliticians } from './helpers.js';

// Exact-row assertions run against the frozen seed file, not the growing real data.
const politicians = seedPoliticians();
const app = createApp(politicians);
const get = (path, env = {}) => app.fetch(new Request(`https://promises.example${path}`), env);

/** ids of rows that are rendered visible (no hidden attribute). */
function visibleRows(html) {
  return [...html.matchAll(/<li class="item" id="([^"]+)" data-item[^>]*?(\shidden)?>/g)].filter((m) => !m[2]).map((m) => m[1]);
}

describe('content-security-policy', () => {
  it('allows only the Cloudflare Web Analytics beacon and keeps scripts strict', async () => {
    const csp = (await get('/')).headers.get('content-security-policy');
    const dir = (name) => csp.split(';').map((s) => s.trim()).find((s) => s.startsWith(`${name} `));
    expect(dir('script-src')).toBe("script-src 'self' https://static.cloudflareinsights.com");
    expect(dir('connect-src')).toBe("connect-src 'self' https://cloudflareinsights.com");
    expect(dir('script-src')).not.toContain('unsafe-inline');
  });
});

describe('pages', () => {
  it('/ lists politicians with a footer disclaimer', async () => {
    const res = await get('/');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/text\/html/);
    const html = await res.text();
    expect(html).toContain('<a href="/zohran-mamdani/">Zohran Mamdani</a>');
    expect(html).toContain('Independent project. Not affiliated with any government, campaign, or party.');
    expect(html).toMatch(/Last updated <time datetime="\d{4}-\d{2}-\d{2}">/);
    expect(html).not.toContain('noindex');
    expect(html).toContain('<a class="skip-link" href="#main">');
  });

  it('/zohran-mamdani/ renders masthead, tally, sections and rows with sources and links', async () => {
    const res = await get('/zohran-mamdani/');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('<h1>Zohran Mamdani</h1>');
    expect(html).toContain('Mayor of New York City');
    expect(html).toContain('Term began');
    expect(html).toContain('Last reviewed <time datetime="2026-11-22">November 22, 2026</time>');
    for (const h of ['Campaign platform', 'Promises in office', 'Actions taken']) expect(html).toContain(h);
    expect(html).toContain('<table class="tally">');
    expect(visibleRows(html).sort()).toEqual(['executive-order-03-tenant-office', 'freeze-the-rent', 'rgb-votes-zero-percent-2026']);
    // status labels: platform "Kept", action "Done"
    expect(html).toMatch(/id="freeze-the-rent"[\s\S]*?Status: <\/span>Kept</);
    expect(html).toMatch(/id="rgb-votes-zero-percent-2026"[\s\S]*?Status: <\/span>Done</);
    // relations both ways
    expect(html).toContain('<span class="label">Advances:</span> <a href="#freeze-the-rent">Freeze the rent for rent-stabilized tenants</a>');
    expect(html).toContain('<span class="label">Advanced by:</span> <a href="#rgb-votes-zero-percent-2026">');
    // numbered source list with publisher + date
    expect(html).toContain('<ol class="sources"><li><a href="https://rentguidelinesboard.cityofnewyork.us/adopted-summary-of-guidelines-2026-27/" rel="noopener">NYC Rent Guidelines Board</a>, <time datetime="2026-06-25">June 25, 2026</time>.');
    expect(html).toContain('Showing all 3 items.');
    expect(html).toContain('aria-live="polite"');
    expect(html).not.toContain('noindex');
  });

  it('every form control has a label', async () => {
    const html = await (await get('/zohran-mamdani/')).text();
    const ids = [...html.matchAll(/<(?:input|select)[^>]*\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBe(4);
    for (const id of ids) expect(html).toContain(`<label for="${id}">`);
  });

  it('/zohran-mamdani redirects to the trailing-slash URL', async () => {
    const res = await get('/zohran-mamdani?status=kept');
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('https://promises.example/zohran-mamdani/?status=kept');
  });

  it('/zohran-mamdani/data.json returns the data file', async () => {
    const res = await get('/zohran-mamdani/data.json');
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.id).toBe('zohran-mamdani');
    expect(data.items).toHaveLength(3);
  });

  it('/methodology/ explains statuses, the weekly job and corrections', async () => {
    const res = await get('/methodology/');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('<h1>Methodology</h1>');
    expect(html).toContain('only <em>suggests</em>');
    expect(html).toContain('explicit reversal or abandonment');
    expect(html).toContain('Corrections: see the source links; this page is updated weekly.');
    expect(html).not.toContain('noindex');
  });

  it('unknown paths render the 404 page', async () => {
    for (const p of ['/nobody/', '/zohran-mamdani/extra', '/nope.css']) {
      const res = await get(p);
      expect(res.status).toBe(404);
      expect(await res.text()).toContain('<h1>Page not found</h1>');
    }
  });

  it('static paths are served from env.ASSETS', async () => {
    const ASSETS = { fetch: async (r) => new Response(`asset:${new URL(r.url).pathname}`) };
    const res = await get('/styles.css', { ASSETS });
    expect(await res.text()).toBe('asset:/styles.css');
  });
});

describe('server-side filters (no JS)', () => {
  const rows = async (qs) => visibleRows(await (await get(`/zohran-mamdani/${qs}`)).text());

  it('section filter', async () => {
    expect((await rows('?section=action')).sort()).toEqual(['executive-order-03-tenant-office', 'rgb-votes-zero-percent-2026']);
    const html = await (await get('/zohran-mamdani/?section=action')).text();
    expect(html).toMatch(/data-section-block="platform"[^>]*hidden/);
    expect(html).toContain('Showing 2 of 3 items.');
    expect(html).toMatch(/<details class="rail-block filters" data-filters open>/);
    expect(html).toContain('<option value="action" selected>');
  });

  it('search query', async () => {
    expect(await rows('?q=executive+order')).toEqual(['executive-order-03-tenant-office']);
    expect(await rows('?q=RENT%20guidelines')).toEqual(expect.arrayContaining(['freeze-the-rent', 'rgb-votes-zero-percent-2026']));
    expect(await rows('?q=zzzz')).toEqual([]);
  });

  it('status and topic filters', async () => {
    expect(await rows('?status=broken')).toEqual([]);
    expect((await rows('?status=kept&topic=housing')).length).toBe(3);
    expect((await rows('?topic=transit')).length).toBe(0);
    const html = await (await get('/zohran-mamdani/?topic=transit')).text();
    expect(html).toContain('No items in this section match the current filters.');
  });

  it('ignores unknown filter values and escapes the query', async () => {
    expect((await rows('?status=bogus&section=nope')).length).toBe(3);
    const html = await (await get('/zohran-mamdani/?q=%3Cscript%3E')).text();
    expect(html).not.toContain('<script>');
    expect(html).toContain('value="&lt;script&gt;"');
  });
});

describe('real data file', () => {
  it('renders every item of the shipped registry', async () => {
    const real = createApp(realPoliticians);
    for (const p of realPoliticians) {
      const res = await real.fetch(new Request(`https://promises.example/${p.id}/`));
      expect(res.status).toBe(200);
      const html = await res.text();
      expect(visibleRows(html).length).toBe(p.items.length);
      expect(html).toContain(`Showing all ${p.items.length} items.`);
    }
  });
});

describe('section counts and robots.txt', () => {
  it('each section heading shows its item count, narrowed by filters', async () => {
    const html = await (await get('/zohran-mamdani/')).text();
    for (const id of ['platform', 'promise', 'action']) {
      const n = politicians[0].items.filter((i) => i.section === id).length;
      expect(html).toMatch(new RegExp(`id="h-${id}"[^>]*>.*?data-section-count>${n} ${n === 1 ? 'item' : 'items'}<`));
    }
    const filtered = await (await get('/zohran-mamdani/?section=action')).text();
    expect(filtered).toMatch(/id="h-platform"[^>]*>.*?data-section-count>0 of \d+ items?</);
  });

  it('public/robots.txt disallows /review only', async () => {
    const { readFileSync } = await import('node:fs');
    const txt = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8');
    expect(txt).toMatch(/^Disallow: \/review$/m);
    expect(txt.match(/^Disallow:/gm)).toHaveLength(1);
  });
});
