import { describe, expect, it } from 'vitest';
import {
  DEFAULT_VPN,
  manualSteps,
  REOPEN_STEP,
  SERVICE_SEARCH,
  serviceLink,
  shortcutInput,
  shortcutRecipe,
  shortcutUrl,
  VPNS,
  vpnById,
} from '../src/shared/watch';

describe('shortcut URL', () => {
  it('encodes name and "<CC>|<url>" input', () => {
    const url = 'https://www.netflix.com/search?q=The%20Lantern%20Keepers&x=1';
    expect(shortcutInput('de', url)).toBe(`DE|${url}`);
    const s = shortcutUrl('de', url);
    expect(s.startsWith('shortcuts://run-shortcut?name=Reelmap%20Watch&input=text&text=')).toBe(true);
    const text = new URL(s.replace('shortcuts://', 'https://x/')).searchParams.get('text');
    expect(text).toBe(`DE|${url}`);
    expect(s).not.toContain('|');
    expect(s).not.toContain(' ');
    expect(s.split('&').length).toBe(3);
  });
});

describe('VPN data', () => {
  it('names no VPN until you pick one', () => {
    expect(DEFAULT_VPN).toBe('other');
    expect(vpnById('nope').id).toBe('other');
    expect(vpnById('expressvpn').name).toBe('ExpressVPN');
  });
  it('carries no command-line claims', () => {
    expect(JSON.stringify(VPNS)).not.toMatch(/cli|linux/i);
  });
});

describe('manual steps', () => {
  it('always include the reopen step, for every VPN', () => {
    for (const v of VPNS) {
      const steps = manualSteps(v.id, 'France', 'Netflix');
      expect(steps).toContain(REOPEN_STEP);
      expect(steps[0]).toContain('France');
    }
    expect(manualSteps('other', 'France', 'Netflix')[0]).toContain('your VPN app');
  });
  it('is one step when the title is in the country you are in', () => {
    expect(manualSteps('nordvpn', 'France', 'Netflix', false)).toEqual(['Open Netflix and search for the title.']);
  });
});

describe('shortcut recipe', () => {
  it('uses the vendor location action when documented (Proton VPN)', () => {
    const steps = shortcutRecipe('protonvpn');
    expect(steps.some((s) => s.action.includes('Connect to region'))).toBe(true);
    expect(steps.at(-1)!.action).toBe('Open URLs');
  });
  it('falls back to Set VPN per country for ExpressVPN and says why', () => {
    const steps = shortcutRecipe('expressvpn');
    const text = steps.map((s) => s.detail).join(' ');
    expect(text).toContain('Set VPN');
    expect(text).toContain('not one that takes a location');
    expect(steps[0]!.detail).toContain('Reelmap Watch');
  });
});

describe('service links', () => {
  it('builds a search link for known services', () => {
    const l = serviceLink(8, 'Netflix', 'Paper Moons & Co', null);
    expect(l.kind).toBe('search');
    expect(l.url).toBe('https://www.netflix.com/search?q=Paper%20Moons%20%26%20Co');
    expect(l.label).toBe('Opens Netflix search for this title');
  });
  it('one id maps to one entry, and every entry is an https URL with one {q}', () => {
    const ids = SERVICE_SEARCH.flatMap((e) => e.ids);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of SERVICE_SEARCH) {
      expect(e.url).toMatch(/^https:\/\//);
      expect(e.url.split('{q}')).toHaveLength(2);
    }
    expect(serviceLink(119, 'Amazon Prime Video', 'X', null).url).toBe('https://www.primevideo.com/search/?phrase=X');
  });
  it('falls back to the TMDB watch link, then to none', () => {
    const tmdb = 'https://www.themoviedb.org/movie/1/watch?locale=DE';
    expect(serviceLink(99999, 'Unknown+', 'X', tmdb)).toMatchObject({ kind: 'tmdb', url: tmdb });
    expect(serviceLink(99999, 'Unknown+', 'X', null)).toMatchObject({ kind: 'none', url: '' });
  });
});
