// "Open in…": hand a trip to a transit app, from where you are (or a chosen start) to a station or dock. Pure.
// Each link follows the app's own published format (checked 2026-12-21) and carries no tracking parameters:
//   Citymapper  https://citymapper.com/news/2386 (https link opens the app when installed, else the website)
//   Google Maps https://developers.google.com/maps/documentation/urls/get-started (api=1, travelmode=transit)
//   Apple Maps  Apple's Map Links reference (maps.apple.com/?saddr=&daddr=&dirflg=r), which every iOS version opens; the
//               newer unified /directions URL needs iOS 18.4
//   Transit     https://transitapp.com/apis (transit://directions?from=lat,lon&to=lat,lon; app scheme only)
//   Moovit      https://moovit.com/developers/deeplinking (moovit://directions; app scheme only; partner_id left out)
// Apps with only an app scheme get a web page to fall back to when the app is not installed.

const ll = (p) => `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`;
const q = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');

/**
 * to, from: { lat, lon, name }; from is optional (the app then starts from the phone's location).
 * Returns [{ id, name, href, fallback? }] in a fixed order.
 */
export function handoffLinks(to, from) {
  return [
    { id: 'citymapper', name: 'Citymapper', href: `https://citymapper.com/directions?${q({ startcoord: from && ll(from), startname: from?.name, endcoord: ll(to), endname: to.name })}` },
    { id: 'transit', name: 'Transit', href: `transit://directions?${q({ from: from && ll(from), to: ll(to) })}`, fallback: 'https://transitapp.com/' },
    { id: 'google', name: 'Google Maps', href: `https://www.google.com/maps/dir/?${q({ api: 1, origin: from && ll(from), destination: ll(to), travelmode: 'transit' })}` },
    { id: 'apple', name: 'Apple Maps', href: `https://maps.apple.com/?${q({ saddr: from && ll(from), daddr: ll(to), dirflg: 'r' })}` },
    { id: 'moovit', name: 'Moovit', href: `moovit://directions?${q({ orig_lat: from?.lat.toFixed(5), orig_lon: from?.lon.toFixed(5), orig_name: from?.name, dest_lat: to.lat.toFixed(5), dest_lon: to.lon.toFixed(5), dest_name: to.name })}`, fallback: 'https://moovit.com/' },
  ];
}

/** HTML for the "Open in…" row. esc is the page's HTML escaper. */
export function handoffHtml(to, from, esc) {
  const links = handoffLinks(to, from);
  return `<div class="handoff" data-testid="handoff"><p class="handoff-label">${from ? `From ${esc(from.name)}, open in` : 'Open directions in'}</p>`
    + `<div class="handoff-row">${links.map((l) => `<a class="nk-btn nk-btn--secondary handoff-link" href="${esc(l.href)}"${l.fallback ? ` data-fallback="${esc(l.fallback)}"` : ' target="_blank" rel="noopener"'} data-app="${l.id}">${esc(l.name)}</a>`).join('')}</div></div>`;
}

/**
 * An app-scheme link opens the app; if the page is still in front a moment later, the app is not installed, so go
 * to its web page instead. Wire once on a container.
 */
export function wireHandoff(root, win = window) {
  root.addEventListener('click', (e) => {
    const a = e.target.closest('a.handoff-link[data-fallback]');
    if (!a) return;
    const fallback = a.dataset.fallback;
    let left = false;
    const away = () => { left = true; };
    win.document.addEventListener('visibilitychange', away, { once: true });
    win.addEventListener('pagehide', away, { once: true });
    setTimeout(() => { if (!left && !win.document.hidden) win.open(fallback, '_blank', 'noopener'); }, 1500);
  });
}

// The chosen start for "from here to there" lives for this visit only (sessionStorage), never on a server.
const FROM_KEY = 'nyc-trains:trip-from';
export function tripFrom() { try { return JSON.parse(sessionStorage.getItem(FROM_KEY) || 'null'); } catch { return null; } }
export function setTripFrom(p) { try { if (p) sessionStorage.setItem(FROM_KEY, JSON.stringify(p)); else sessionStorage.removeItem(FROM_KEY); } catch { /* private mode */ } }

/** The "Open in…" block for a place, with a button to make it the start of a trip (or clear the start). */
export function tripBlock(place, esc) {
  const from = tripFrom();
  const here = from && from.lat === place.lat && from.lon === place.lon;
  const start = here
    ? '<button type="button" class="nk-btn nk-btn--secondary" data-trip-from="clear">Clear start</button>'
    : `<button type="button" class="nk-btn nk-btn--secondary" data-trip-from="set">Start trips here</button>`;
  return `${here ? `<p class="handoff-label">Trips start here. Open another station or dock to plan to it.</p>` : handoffHtml(place, from, esc)}<div class="handoff-start">${start}${from && !here ? '<button type="button" class="nk-btn nk-btn--secondary" data-trip-from="clear">From my location</button>' : ''}</div>`;
}
