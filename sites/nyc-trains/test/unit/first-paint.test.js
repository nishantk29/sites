// The front page opens on the right tab, in its place, before anything is drawn: no tab swap, no footer flying past.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(new URL(`../../public/${f}`, import.meta.url), 'utf8');
const html = read('index.html'), css = read('styles.css'), app = read('app.js');

/** Runs the page's own opening script against a stand-in page and says what it shows. */
function open({ hash = '', saved = null, width = 390 }) {
  const code = html.match(/<script>\/\* Opens the right tab[\s\S]*?\*\/\n([\s\S]*?)<\/script>/)[1];
  const el = Object.fromEntries(['panel-stops', 'panel-stations', 'map-view', 'views'].map((id) => [id, { dataset: {} }]));
  const tabs = ['stops', 'stations', 'map'].map((tab) => ({ dataset: { tab }, setAttribute(k, v) { this[k] = v; } }));
  new Function('localStorage', 'location', 'matchMedia', 'document', code)(
    { getItem: () => saved }, { hash }, (q) => ({ matches: width >= Number(q.match(/\d+/)[0]) }),
    { querySelectorAll: () => tabs, getElementById: (id) => el[id] });
  return { tab: tabs.filter((t) => t['aria-selected']).map((t) => t.dataset.tab).join(), views: el.views.dataset.tab, shown: Object.keys(el).filter((id) => el[id].hidden === false) };
}

describe('the first paint', () => {
  it('opens the asked tab, then the last one used, then the map', () => {
    expect(open({}).tab).toBe('map');
    expect(open({ saved: 'stops' }).tab).toBe('stops');
    expect(open({ saved: 'stops', hash: '#stations' }).tab).toBe('stations');
    expect(open({ saved: 'gone', hash: '#gone' }).tab).toBe('map');
  });
  it('shows the same panels as showView in app.js at every width', () => {
    expect(app).toContain("(wide.matches && tab !== 'stops') || (mapWide.matches && tab === 'map')");
    expect(open({}).shown).toEqual(['map-view']);
    expect(open({ width: 800 }).shown).toEqual(['panel-stations', 'map-view']);
    expect(open({ hash: '#stations', width: 800 }).shown).toEqual(['panel-stations']);
    expect(open({ hash: '#stations', width: 1280 }).shown).toEqual(['panel-stations', 'map-view']);
    expect(open({ hash: '#stops', width: 1280 }).shown).toEqual(['panel-stops']);
  });
  it('keeps the footer below the first screen and the tabs above the picture', () => {
    expect(css).toMatch(/body:has\(\.tabbar\) main, \.line-page \{ min-height: calc\(100svh/);
    expect(html.indexOf('class="tabbar"')).toBeLessThan(html.indexOf('class="hero"'));
  });
  it('has a plain menu icon, with no disc behind it', () => {
    expect(css).toMatch(/\.nk-top \.nk-nav-btn \{ background: transparent; \}/);
    expect(css).not.toMatch(/\.nk-nav-btn \{[^}]*border-radius: 50%/);
  });
});
