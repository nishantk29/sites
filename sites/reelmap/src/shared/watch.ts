/**
 * Watch builders. Everything here is a pure string builder so it can be
 * unit tested. Sources for every VPN fact are in docs/vpn-support.md
 * (checked 2026-11-12).
 */
import SEARCH_URLS from './service-search.json';

export type VpnId = 'expressvpn' | 'nordvpn' | 'protonvpn' | 'norton' | 'surfshark' | 'mullvad' | 'other';

export interface VpnInfo {
  id: VpnId;
  name: string;
  /** Vendor Shortcuts action, as documented. */
  shortcuts: { action: string | null; takesLocation: boolean; platforms: string };
  source: string;
}

export const VPNS: readonly VpnInfo[] = [
  {
    id: 'expressvpn',
    name: 'ExpressVPN',
    shortcuts: { action: 'Connect (ExpressVPN)', takesLocation: false, platforms: 'iPhone and iPad' },
    source: 'https://www.expressvpn.com/support/vpn-setup/app-for-ios/',
  },
  {
    id: 'nordvpn',
    name: 'NordVPN',
    shortcuts: { action: 'Secure my connection', takesLocation: false, platforms: 'iPhone and iPad' },
    source: 'https://support.nordvpn.com/hc/en-us/articles/20278320217873',
  },
  {
    id: 'protonvpn',
    name: 'Proton VPN',
    shortcuts: { action: 'Connect to region', takesLocation: true, platforms: 'iPhone and iPad (paid plan)' },
    source: 'https://protonvpn.com/support/ios-shortcuts',
  },
  {
    id: 'surfshark',
    name: 'Surfshark',
    shortcuts: { action: null, takesLocation: false, platforms: 'iPhone and iPad' },
    source: 'https://support.surfshark.com/hc/en-us/articles/360010801220-How-to-set-up-Surfshark-on-iOS',
  },
  {
    id: 'norton',
    name: 'Norton VPN',
    shortcuts: { action: null, takesLocation: false, platforms: '' },
    source: 'https://support.norton.com/',
  },
  {
    id: 'mullvad',
    name: 'Mullvad',
    shortcuts: { action: null, takesLocation: false, platforms: '' },
    source: 'https://mullvad.net/en/help/using-mullvad-app-on-ios',
  },
  {
    id: 'other',
    name: 'Another VPN',
    shortcuts: { action: null, takesLocation: false, platforms: '' },
    source: 'https://support.apple.com/en-us/101583',
  },
];

/** Until you pick one, steps say "your VPN app". */
export const DEFAULT_VPN: VpnId = 'other';
export const SHORTCUT_NAME = 'Reelmap Watch';
export const REOPEN_STEP = 'Fully close and reopen the streaming app so it re-detects your region.';

export function vpnById(id: string | null | undefined): VpnInfo {
  return VPNS.find((v) => v.id === id) ?? VPNS.find((v) => v.id === DEFAULT_VPN)!;
}

/* ---------------- Shortcuts ---------------- */

/** The text handed to the shortcut: "<CC>|<url>". */
export function shortcutInput(cc: string, url: string): string {
  return `${cc.toUpperCase()}|${url}`;
}

/**
 * Apple documents shortcuts://run-shortcut?name=…&input=text&text=…
 * https://support.apple.com/guide/shortcuts/run-a-shortcut-from-a-url-apd624386f42/ios
 */
export function shortcutUrl(cc: string, url: string, name: string = SHORTCUT_NAME): string {
  return (
    'shortcuts://run-shortcut?name=' +
    encodeURIComponent(name) +
    '&input=text&text=' +
    encodeURIComponent(shortcutInput(cc, url))
  );
}

export interface RecipeStep {
  action: string;
  detail: string;
}

/** Steps to build the one reusable "Reelmap Watch" shortcut for a VPN. */
export function shortcutRecipe(vpnId: VpnId): RecipeStep[] {
  const vpn = vpnById(vpnId);
  const steps: RecipeStep[] = [
    { action: 'Create a shortcut', detail: `Open Shortcuts, tap +, and name it "${SHORTCUT_NAME}" exactly.` },
    { action: 'Receive input', detail: 'Turn on "Receive text from Share Sheet", or use Shortcut Input. Reelmap sends text like "DE|https://…".' },
    { action: 'Split Text', detail: 'Split Shortcut Input by Custom "|".' },
    { action: 'Get Item from List', detail: 'Get the First Item. Rename it Country.' },
    { action: 'Get Item from List', detail: 'Get the Last Item from Split Text. Rename it Link.' },
  ];
  if (vpn.shortcuts.takesLocation && vpn.shortcuts.action) {
    steps.push({
      action: `${vpn.name}: ${vpn.shortcuts.action}`,
      detail: `Add the ${vpn.name} action "${vpn.shortcuts.action}" and set its country to the Country variable. ${vpn.name} documents this action for ${vpn.shortcuts.platforms}.`,
    });
  } else {
    steps.push({
      action: 'Choose by country',
      detail:
        'Add "If" (Country is "DE") for each country you use, or "Choose from Menu". Inside each branch add "Set VPN", pick the VPN configuration you installed for that country, and set it to Connect.',
    });
    steps.push({
      action: 'Otherwise',
      detail: vpn.shortcuts.action
        ? `In the Otherwise branch, add "Show Notification" (Pick Country in ${vpn.name}), then "Open App" ${vpn.name}, then "Wait to Return". ${vpn.name} documents a "${vpn.shortcuts.action}" action, but not one that takes a location.`
        : `In the Otherwise branch, add "Show Notification" (Pick Country in your VPN), then "Open App" for your VPN, then "Wait to Return". ${vpn.id === 'other' ? 'Your VPN' : vpn.name} does not document a Shortcuts action that takes a location.`,
    });
  }
  steps.push({ action: 'Wait', detail: 'Add "Wait" for 3 seconds so the tunnel can come up.' });
  steps.push({ action: 'Open URLs', detail: 'Open the Link variable. This opens the streaming service in its app or browser.' });
  return steps;
}

/* ---------------- Manual steps (always available) ---------------- */

/** The steps for one service and country. With no VPN switch needed (the title is in the country you are in), it is one step. */
export function manualSteps(vpnId: VpnId, countryName: string, serviceName: string, needsVpn = true): string[] {
  const open = `Open ${serviceName} and search for the title.`;
  if (!needsVpn) return [open];
  const vpn = vpnById(vpnId);
  const app = vpn.id === 'other' ? 'your VPN app' : `the ${vpn.name} app`;
  return [`Open ${app} and connect to a server in ${countryName}.`, `Check that it says you are connected to ${countryName}.`, REOPEN_STEP, open];
}

export const SYSTEM_VPN_STEPS: string[] = [
  'If your VPN offers WireGuard or IKEv2 configuration files, download one per country you use.',
  'Import them into the WireGuard app or install the profile, so they appear in Settings, VPN.',
  'In your Reelmap Watch shortcut, use "Set VPN" to connect the configuration that matches the country.',
];

/* ---------------- Streaming service links ---------------- */

export interface ServiceLink {
  url: string;
  /** Honest description of what the link opens. */
  label: string;
  kind: 'search' | 'tmdb' | 'none';
}

/**
 * Public search pages by TMDB provider id, from service-search.json. TMDB does not give per-service title ids, so these
 * open the service's own search for the title, which the service app takes over where it supports universal links.
 * The list is data, not code, so the weekly link check (scripts/check-service-links.mjs) can drop an entry that has died;
 * a service with no entry falls back to the TMDB watch page.
 */
export interface SearchEntry {
  ids: number[];
  name: string;
  /** The search page, with {q} where the URL-encoded title goes. */
  url: string;
}
export const SERVICE_SEARCH: readonly SearchEntry[] = SEARCH_URLS;

export function serviceLink(providerId: number, providerName: string, title: string, tmdbLink: string | null): ServiceLink {
  const entry = SERVICE_SEARCH.find((e) => e.ids.includes(providerId));
  if (entry) {
    return {
      url: entry.url.replace('{q}', encodeURIComponent(title)),
      label: `Opens ${entry.name} search for this title`,
      kind: 'search',
    };
  }
  if (tmdbLink) {
    return { url: tmdbLink, label: `Opens the TMDB watch page, which links to ${providerName}`, kind: 'tmdb' };
  }
  return { url: '', label: `No link available for ${providerName}`, kind: 'none' };
}
