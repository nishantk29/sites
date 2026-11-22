import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createApp } from '../src/app.js';
import { NOT_GATHERED, headline, votesDetails, billsDetails, officeLine } from '../src/render.js';
import { politicians as realPoliticians, seats } from '../src/generated/registry.js';
import { seedPoliticians } from './helpers.js';
import { promiseScore, STATUS_LABEL } from '../src/score.js';
import { mergePeople } from '../src/member-page.js';

const zips = JSON.parse(readFileSync(new URL('../data/geo/nyc-zips.json', import.meta.url), 'utf8'));

// Exact-row assertions run against the frozen seed file, not the growing real data.
const politicians = seedPoliticians();
const app = createApp(politicians, { zips });
const get = (path, env = {}) => app.fetch(new Request(`https://promises.example${path}`), env);
const real = createApp(realPoliticians, { seats, zips });
const getReal = async (path) => (await real.fetch(new Request(`https://promises.example${path}`))).text();

/** ids of rows that are rendered visible (no hidden attribute). */
function visibleRows(html) {
  return [...html.matchAll(/<li class="item[^"]*" id="([^"]+)" data-item[^>]*?(\shidden)?>/g)].filter((m) => !m[2]).map((m) => m[1]);
}

describe('content-security-policy', () => {
  it('is unchanged: strict scripts, local images, no inline styles needed', async () => {
    const res = await get('/');
    const csp = res.headers.get('content-security-policy');
    const dir = (name) => csp.split(';').map((s) => s.trim()).find((s) => s.startsWith(`${name} `));
    expect(dir('script-src')).toBe("script-src 'self' https://static.cloudflareinsights.com");
    expect(dir('connect-src')).toBe("connect-src 'self' https://cloudflareinsights.com");
    expect(dir('img-src')).toBe("img-src 'self' data: https://unitedstates.github.io");
    expect(dir('style-src')).toBe("style-src 'self'");
    for (const path of ['/', '/zohran-mamdani/', '/methodology/', '/about-the-score/']) {
      const html = await getReal(path);
      expect(html, path).not.toMatch(/\sstyle="/);
      expect(html, path).not.toMatch(/<style/);
      expect(html, path).not.toMatch(/<script>(?!<)/);
    }
  });
});

describe('layout', () => {
  it('every page links the design system first, then the site stylesheet, with a glass nav, theme toggle and signature footer', async () => {
    for (const path of ['/', '/zohran-mamdani/', '/methodology/', '/about-the-score/', '/nobody/']) {
      const html = await getReal(path);
      const order = ['/ds/css/tokens.css', '/ds/css/base.css', '/ds/css/components.css', '/styles.css'].map((h) => html.indexOf(`href="${h}"`));
      expect(order.every((i) => i > 0), path).toBe(true);
      expect([...order].sort((a, b) => a - b)).toEqual(order);
      expect(html).toContain('<header class="nk-nav">');
      expect(html).toContain('data-theme-toggle');
      expect(html).toMatch(/<footer class="nk-footer">[\s\S]*Made by Hate the Spurs\./);
      expect(html).toContain('<a class="skip" href="#main">');
      expect(html).not.toMatch(/newsreader|public-sans/i);
    }
  });
});

describe('home page', () => {
  const NOT_BUILT = /not built|isn['’]t built|aren['’]t built/i;

  it('/ has the hero (accent line, name search, ZIP lookup), the scorecard, the people grid and how it works', async () => {
    const res = await get('/');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toMatch(/<h1 class="display">What did they promise\? <span class="hero__accent">What got done\?<\/span><\/h1>/);
    expect(html).toMatch(/<form class="hero__search" role="search" method="get" action="\/#people"/);
    expect(html).toMatch(/<label for="zip">Or your NYC ZIP code<\/label><input id="zip" name="zip"/);
    expect(html).toContain('The first full scorecard');
    expect(html).toContain('People we track');
    expect(html).toContain('How it works');
    expect(html).toContain('href="/zohran-mamdani/"');
    expect(html).not.toContain('noindex');
  });

  it('has no borough map, no street-address field, no disabled fields and no "not built" copy', async () => {
    for (const path of ['/', '/?zip=11372', '/?zip=11201', '/?zip=90210', '/?q=mamdani', '/?address=1+Centre+St']) {
      const html = await getReal(path);
      expect(html, path).not.toMatch(NOT_BUILT);
      expect(html, path).not.toMatch(/name="address"|Street address|class="map"/);
      expect(html, path).not.toMatch(/<(input|select|textarea|button)[^>]*\sdisabled/);
    }
  });

  it('hero uses the inauguration photo with the exact Wikimedia credit link', async () => {
    const html = await getReal('/');
    expect(html).toMatch(/<img src="\/img\/mamdani-inauguration\.jpg" width="960" height="1200"/);
    expect(html).toContain('<a href="https://commons.wikimedia.org/wiki/File:Zohran_Mamdani_Inauguration.jpg" rel="noopener">Nrbelex, CC BY 4.0, via Wikimedia Commons</a>');
  });

  it('featured scorecard: ring at the live score, promise counts from the data, real days in office, no invented party', async () => {
    const mamdani = realPoliticians.find((p) => p.id === 'zohran-mamdani');
    const s = promiseScore(mamdani);
    const html = await getReal('/');
    const feat = html.slice(html.indexOf('id="feat-h"'), html.indexOf('id="people"'));
    expect(feat).toContain(`aria-label="Promise score ${s.score.toFixed(1)} out of 10"`);
    expect(feat).toContain('class="nk-ring ring--lg"');
    for (const [k, label] of Object.entries(STATUS_LABEL)) {
      expect(feat).toMatch(new RegExp(`<span class="bars__l">${label}</span>.*?<span class="bars__n num">${s.counts[k]}</span>`));
    }
    expect(s.total).toBe(s.counts.kept + s.counts.in_progress + s.counts.stalled + s.counts.broken + s.counts.not_started);
    expect(feat).toContain(`<span class="num">${s.day.toLocaleString('en-US')}</span> of <span class="num">${s.full.toLocaleString('en-US')}</span> days so far`);
    expect(feat).toContain(`See all ${s.total} promises`);
    expect(feat).not.toMatch(/Democratic|Democrat/);
    expect(feat).toContain('src="/img/mamdani-portrait.jpg"');
  });

  it('name search works without JS', async () => {
    expect(await getReal('/?q=mamdani')).toContain('One person matches “mamdani”');
    const none = await getReal('/?q=nobody+here');
    expect(none).toContain('No one we track matches “nobody here”');
  });

  it('ZIP lookup: NYC ZIP -> mayor, others -> not covered, invalid -> asks for 5 digits', async () => {
    const nyc = await getReal('/?zip=11372');
    expect(nyc).toContain('11372 is in New York City. The mayor represents the whole city');
    expect(nyc).toMatch(/<li><a href="\/zohran-mamdani\/">Zohran Mamdani<\/a>, Mayor of New York City<\/li>/);
    expect(await getReal('/?zip=90210')).toContain('We only cover New York City so far.');
    expect(await getReal('/?zip=abc')).toContain('Type a 5-digit ZIP code');
    expect(await getReal('/?q=%3Cscript%3E')).not.toContain('<script>alert');
  });
});

describe('home page: people grid over the full roster', () => {
  const roster = mergePeople(realPoliticians, JSON.parse(readFileSync(new URL('../data/roster/members.json', import.meta.url), 'utf8')));
  const zctaCd = JSON.parse(readFileSync(new URL('../data/roster/zip-to-district.json', import.meta.url), 'utf8')).lookup;
  const full = createApp(realPoliticians, { seats, zips, rosterPeople: roster, zctaCd });
  const getFull = async (path) => (await full.fetch(new Request(`https://promises.example${path}`))).text();
  const cards = (html) => [...html.matchAll(/<li><a class="nk-official official[^"]*" href="\/([^/]+)\/">/g)].map((m) => m[1]);

  it('renders one page of 12 cards out of the whole roster, Mamdani first as the only scored official', async () => {
    const html = await getFull('/');
    const ids = cards(html);
    expect(ids).toHaveLength(12);
    expect(ids[0]).toBe('zohran-mamdani');
    expect(html).toContain(`Showing <span class="num">1–12</span> of <span class="num">${roster.length.toLocaleString('en-US')}</span>`);
    expect(html.match(/official--scored/g)).toHaveLength(1);
    expect(html).toContain('Not scored yet');
  });

  it('cards: GPO portrait with size and lazy loading, or initials; party only when present', async () => {
    const html = await getFull('/?office=senate');
    expect(html).toMatch(/<img src="https:\/\/unitedstates\.github\.io\/images\/congress\/450x550\/[A-Z0-9]+\.jpg" width="450" height="550" alt="" loading="lazy"/);
    expect(html).toMatch(/official__party">(Democrat|Republican|Independent)</);
    const council = await getFull('/?office=council');
    expect(council).toContain('class="nk-official__initials"');
    const mayor = await getFull('/?office=citywide');
    const m = mayor.slice(mayor.indexOf('<a class="nk-official official official--scored" href="/zohran-mamdani/"'));
    expect(m.slice(0, m.indexOf('</a>'))).not.toContain('official__party');
    expect(m.slice(0, m.indexOf('</a>'))).toContain('src="/img/mamdani-portrait.jpg"');
  });

  it('office filters, search and pager work together from query params', async () => {
    const senate = await getFull('/?office=senate');
    expect(senate).toContain('Showing <span class="num">1–12</span> of <span class="num">100</span>');
    expect(senate).toMatch(/<a href="\/\?office=senate#people" aria-current="true">Senate<\/a>/);
    const p2 = await getFull('/?office=senate&page=2');
    expect(p2).toContain('Showing <span class="num">13–24</span> of <span class="num">100</span>');
    expect(p2).toContain('href="/?office=senate&amp;page=3#people" rel="next"');
    expect(p2).toContain('href="/?office=senate#people" rel="prev"');
    const last = await getFull('/?office=senate&page=999');
    expect(last).toContain('Showing <span class="num">97–100</span> of <span class="num">100</span>');
    expect(last).not.toContain('rel="next"');
    const ny = await getFull('/?office=house&q=new+york');
    expect(ny).toMatch(/people match “new york”/);
    expect(ny).toContain('<input type="hidden" name="office" value="house">');
    expect(ny).toContain('href="/?q=new+york&amp;office=house&amp;page=2#people"');
    const council = await getFull('/?office=council');
    expect(council).toContain('of <span class="num">51</span>');
    const scored = await getFull('/?scored=1');
    expect(cards(scored)).toEqual(['zohran-mamdani']);
    expect(await getFull('/?office=bogus')).toMatch(/<a href="\/#people" aria-current="true">All<\/a>/);
  });

  it('ZIP lookup adds the House member from the ZCTA when that data exists', async () => {
    const html = await getFull('/?zip=11201');
    expect(html).toContain('11201 is in New York City.');
    expect(html).toMatch(/House member/);
    expect(html).toContain('Census ZCTA');
    expect(html).not.toMatch(/not built|isn['’]t built|aren['’]t built/i);
  });

  it('home render stays small: only 12 cards even for the full roster', async () => {
    const html = await getFull('/?office=house');
    expect(cards(html)).toHaveLength(12);
    expect(html.length).toBeLessThan(80_000);
  });
});

describe('politician page (seed data)', () => {
  it('renders the header, plain status labels and rows with details', async () => {
    const res = await get('/zohran-mamdani/');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('<h1 class="display">Zohran Mamdani</h1>');
    expect(html).toContain('Mayor of New York City');
    expect(html).toContain('In office since January 1, 2026.');
    expect(html).toContain('Checked through November 22, 2026.');
    for (const h of ['From the campaign', 'Promised in office', 'Actions on record']) expect(html).toContain(h);
    expect(visibleRows(html).sort()).toEqual(['executive-order-03-tenant-office', 'freeze-the-rent', 'rgb-votes-zero-percent-2026']);
    expect(html).toMatch(/id="freeze-the-rent"[\s\S]*?Status: <\/span>Done</);
    expect(html).toMatch(/id="rgb-votes-zero-percent-2026"[\s\S]*?Status: <\/span>Done</);
    expect(html).not.toMatch(/Status: <\/span>(Kept|In progress|Stalled|Under way|Reversed|Announced)</);
    expect(html).toContain('<summary>See the details</summary>');
    expect(html).toContain('<dt>Moved forward by</dt><dd><a href="#rgb-votes-zero-percent-2026">');
    expect(html).toContain('<a href="https://rentguidelinesboard.cityofnewyork.us/adopted-summary-of-guidelines-2026-27/" rel="noopener">');
    expect(html).toContain('Showing all 3 items.');
    expect(html).toContain('aria-live="polite"');
    expect(html).not.toContain('noindex');
  });

  it('every form control has a label', async () => {
    const html = await (await get('/zohran-mamdani/')).text();
    const ids = [...html.matchAll(/<(?:input|select)[^>]*\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toEqual(['f-q', 'f-status', 'f-topic', 'f-section']);
    for (const id of ids) expect(html).toMatch(new RegExp(`<label[^>]*for="${id}"`));
  });

  it('filter options use the plain labels and keep the stored values', async () => {
    const html = await (await get('/zohran-mamdani/')).text();
    for (const [v, l] of [['kept', 'Done'], ['in_progress', 'Working on it'], ['stalled', 'Stuck'], ['broken', 'Broken'], ['not_started', 'Not started']]) {
      expect(html).toContain(`<option value="${v}">${l}</option>`);
    }
  });

  it('/zohran-mamdani redirects to the trailing-slash URL', async () => {
    const res = await get('/zohran-mamdani?status=kept');
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('https://promises.example/zohran-mamdani/?status=kept');
  });

  it('/zohran-mamdani/data.json returns the raw data file (raw statuses)', async () => {
    const res = await get('/zohran-mamdani/data.json');
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.id).toBe('zohran-mamdani');
    expect(data.items).toHaveLength(3);
    expect(data.items[0].status).toBe('kept');
  });

  it('/methodology/ explains statuses, the weekly job and corrections', async () => {
    const html = await (await get('/methodology/')).text();
    expect(html).toContain('<h1 class="title1">Method and sources</h1>');
    expect(html).toContain('only <em>suggests</em>');
    expect(html).toContain('explicit reversal or abandonment');
    expect(html).toContain('Corrections: see the source links; this page is updated weekly.');
    expect(html).toContain('href="/about-the-score/"');
    expect(html).not.toContain('noindex');
  });

  it('unknown paths render the 404 page', async () => {
    for (const p of ['/nobody/', '/zohran-mamdani/extra', '/nope.css']) {
      const res = await get(p);
      expect(res.status).toBe(404);
      expect(await res.text()).toContain('<h1 class="title1">Page not found</h1>');
    }
  });

  it('static paths are served from env.ASSETS', async () => {
    const ASSETS = { fetch: async (r) => new Response(`asset:${new URL(r.url).pathname}`) };
    expect(await (await get('/styles.css', { ASSETS })).text()).toBe('asset:/styles.css');
    expect(await (await get('/og/zohran-mamdani.png', { ASSETS })).text()).toBe('asset:/og/zohran-mamdani.png');
  });
});

describe('server-side filters (no JS)', () => {
  const rows = async (qs) => visibleRows(await (await get(`/zohran-mamdani/${qs}`)).text());

  it('section filter', async () => {
    expect((await rows('?section=action')).sort()).toEqual(['executive-order-03-tenant-office', 'rgb-votes-zero-percent-2026']);
    const html = await (await get('/zohran-mamdani/?section=action')).text();
    expect(html).toMatch(/data-section-block="platform"[^>]*hidden/);
    expect(html).toContain('Showing 2 of 3 items.');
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
    expect(await (await get('/zohran-mamdani/?topic=transit')).text()).toContain('Nothing here matches. Try fewer filters.');
  });

  it('ignores unknown filter values and escapes the query', async () => {
    expect((await rows('?status=bogus&section=nope')).length).toBe(3);
    const html = await (await get('/zohran-mamdani/?q=%3Cscript%3E')).text();
    expect(html).not.toContain('<script>');
    expect(html).toContain('value="&lt;script&gt;"');
  });
});

describe('politician page (real data)', () => {
  const p = realPoliticians.find((x) => x.id === 'zohran-mamdani');

  it('renders every item, with headlines that never start with a bill or order number', async () => {
    const html = await getReal('/zohran-mamdani/');
    expect(visibleRows(html).length).toBe(p.items.length);
    expect(html).toContain(`Showing all ${p.items.length} items.`);
    const heads = [...html.matchAll(/<h4 class="nk-row__title"><a class="row-link" href="#[^"]+">([^<]+)<\/a>/g)].map((m) => m[1]);
    expect(heads).toHaveLength(p.items.length);
    for (const h of heads) expect(h).not.toMatch(/^(Executive Order|EO|Int|Intro|Local Law|Res|Resolution|Bill)\.?\s*(No\.?\s*)?\d/i);
  });

  it('keeps the page order: header, summary, big promises, charts, compare, channels, full list, method', async () => {
    const html = await getReal('/zohran-mamdani/');
    const marks = ['<h1 class="display">', 'id="summary-h"', 'id="big-h"', 'Progress so far', 'id="cmp-h"', 'id="ch-h"', 'id="all-h"', 'href="/methodology/">read the method'];
    const idx = marks.map((m) => html.indexOf(m));
    expect(idx.every((i) => i > 0), JSON.stringify(idx)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
  });

  it('header shows day N of M, reviewed date, photo with size and credit', async () => {
    const html = await getReal('/zohran-mamdani/');
    expect(html).toContain('In office since January 1, 2026. Today is day 326 of 1,461 in this term. Checked through November 22, 2026.');
    expect(html).toMatch(/<img src="\/img\/mamdani-inauguration\.jpg" width="960" height="1200" alt="Zohran Mamdani speaks/);
    expect(html).toContain('Nrbelex, CC BY 4.0, via Wikimedia Commons');
  });

  it('summary: score 4.7 / 10 with a gauge and a link to how the score works', async () => {
    const html = await getReal('/zohran-mamdani/');
    expect(html).toContain('<p class="nk-score__value">4.7<small>/ 10</small></p>');
    expect(html).toContain('Promise score: 4.7 out of 10');
    expect(html).toContain('83 promises. 4 done, 55 being worked on.');
    expect(html).toContain('<a class="nk-link-more" href="/about-the-score/">How the score works</a>');
  });

  it('big promises use plain titles and "What this means for you" only where forYou exists', async () => {
    const html = await getReal('/zohran-mamdani/');
    expect(html).toContain('>Freeze the rent on rent-stabilized apartments</a>');
    expect(html).toContain('<dt>Official title</dt><dd>Freeze the rent for rent-stabilized tenants</dd>');
    const withForYou = p.items.filter((i) => i.forYou).length;
    const featured = p.featured.length;
    expect((html.match(/What this means for you:/g) || []).length).toBe(withForYou + featured);
  });

  it('compare section: scores only holders with data, cites term dates, never invents numbers', async () => {
    const html = await getReal('/zohran-mamdani/');
    expect(html).toContain('Compared with past mayors');
    expect(html).toContain('Each score is from day 326 of that person’s term');
    expect((html.match(new RegExp(NOT_GATHERED, 'g')) || []).length).toBe(2);
    expect(html).toContain('Jan 1, 2022 – Dec 31, 2025');
    expect(html).toContain('Jan 1, 2014 – Dec 31, 2021');
    expect(html).toContain('href="https://en.wikipedia.org/wiki/List_of_mayors_of_New_York_City"');
  });

  it('official channels as a plain labelled list, with no Bluesky', async () => {
    const html = await getReal('/zohran-mamdani/');
    expect(html).toContain('<ul class="nk-links"><li><span>Official website</span><a href="https://www.nyc.gov/mayors-office" rel="noopener">nyc.gov/mayors-office</a></li>');
    for (const u of ['https://x.com/NYCMayor', 'https://www.instagram.com/nycmayor/', 'https://www.facebook.com/NYCMayor/', 'https://www.youtube.com/nycmayorsoffice', 'https://www.tiktok.com/@zohran_k_mamdani', 'https://www.youtube.com/@ZohranforNYC']) expect(html).toContain(`href="${u}"`);
    expect(html).not.toMatch(/bsky|bluesky/i);
  });

  it('charts are inline SVG with titles and fallbacks, in wide and narrow variants, and say the history is thin', async () => {
    const html = await getReal('/zohran-mamdani/');
    expect((html.match(/<div class="chart__narrow">/g) || []).length).toBe(3);
    expect(html).toContain('The history here is thin.');
    expect(html).toContain('<summary>Show the numbers</summary>');
    for (const m of html.matchAll(/<svg[^>]*role="img"[^>]*>/g)) expect(m[0]).toMatch(/aria-labelledby="[^"]+"/);
  });

  it('share card meta tags use absolute URLs', async () => {
    const html = await getReal('/zohran-mamdani/');
    expect(html).toContain('<meta property="og:image" content="https://promises.hatethespurs.com/og/zohran-mamdani.png">');
    expect(html).toContain('<meta property="og:image:width" content="1200">');
    expect(html).toContain('<meta property="og:image:height" content="630">');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect(html).toContain('<meta name="twitter:image" content="https://promises.hatethespurs.com/og/zohran-mamdani.png">');
  });
});

describe('/about-the-score/', () => {
  it('explains the score in plain words with a worked example from the live numbers', async () => {
    const res = await real.fetch(new Request('https://promises.example/about-the-score/'));
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('On November 22, 2026, Zohran Mamdani had 4 done, 55 being worked on, 2 stuck, 1 broken and 21 not started.');
    expect(html).toContain('326 ÷ 1,461 = 0.223');
    expect(html).toContain('Score: 10 × 31.5 ÷ 66.7 = 4.7 out of 10.');
    expect(html).toContain('Not enough data yet');
    const redirect = await real.fetch(new Request('https://promises.example/about-the-score'));
    expect(redirect.status).toBe(301);
  });
});

describe('headline()', () => {
  it('prefers plainTitle, strips leading bill / order numbers, falls back to the summary', () => {
    expect(headline({ title: 'Official', plainTitle: 'Plain' })).toBe('Plain');
    expect(headline({ title: 'EO 13 citywide audit and agency protocol updates' })).toBe('Citywide audit and agency protocol updates');
    expect(headline({ title: 'Int 0757-2026 — A Local Law about wages' })).toBe('A Local Law about wages');
    expect(headline({ title: 'Executive Order No. 16', summary: 'Creates an office for tenants. More text.' })).toBe('Creates an office for tenants.');
    expect(headline({ title: 'A 2% city income tax on earnings above $1 million' })).toBe('A 2% city income tax on earnings above $1 million');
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

  it('public/robots.txt disallows /review only', () => {
    const txt = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8');
    expect(txt).toMatch(/^Disallow: \/review$/m);
    expect(txt.match(/^Disallow:/gm)).toHaveLength(1);
  });
});

describe('roster votes and bills behind See the details', () => {
  it('copies official vote questions, positions, results, dates and source URLs', () => {
    const html = votesDetails([{
      voteId: 'house-119-1-2',
      position: 'Aye',
      question: 'On Passage',
      result: 'Passed',
      date: '2025-01-03',
      sourceUrl: 'https://clerk.house.gov/evs/2025/roll002.xml',
    }]);
    expect(html).toContain('<summary>See the details</summary>');
    expect(html).toContain('Aye');
    expect(html).toContain('On Passage');
    expect(html).toContain('Passed');
    expect(html).toContain('https://clerk.house.gov/evs/2025/roll002.xml');
  });

  it('copies official bill titles and CRS summaries, and invents nothing when a summary is missing', () => {
    const html = billsDetails({
      sponsor: [{ id: '119-hr-1', title: 'Example Jobs Act', url: 'https://www.congress.gov/bill/119th-congress/house-bill/1', latestActionDate: '2025-02-01', latestAction: 'Became Public Law', summary: 'CRS text', summarySource: 'CRS' }],
      cosponsor: [],
    });
    expect(html).toContain('Example Jobs Act');
    expect(html).toContain('CRS text');
    expect(html).toContain('https://www.congress.gov/bill/119th-congress/house-bill/1');
    expect(billsDetails({ sponsor: [], cosponsor: [] })).toBe('');
  });

  it('prints a House district in the office line without a raw chamber slug', () => {
    expect(officeLine({ office: 'U.S. Representative', chamber: 'house', state: 'AL', district: '4' })).toBe('U.S. Representative, AL-4');
    expect(officeLine({ office: 'Mayor of New York City' })).toBe('Mayor of New York City');
  });
});
