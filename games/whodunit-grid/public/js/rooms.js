// The house in flat shapes: one piece of furniture for each room, the roof, and the night behind it. Original art; the
// rooms are named in words beside it, so all of it is decorative.
const DIM = 'opacity=".55"';
// Each stands on y=40 in a 64 by 40 box and takes the room's own text colour.
const FURNITURE = {
  Library: `<path d="M8 0h48v40h-4v-3H12v3H8zm4 4v13h40V4zm0 17v13h40V21z"/><path ${DIM} d="M14 7h4v10h-4zm6-2h5v12h-5zm7 3h4v9h-4zm12-3h4v12h-4zm6 2h5v10h-5zM15 24h5v10h-5zm7-2h4v12h-4zm12 1h4v11h-4zm6 2h5v9h-5zm7-2h3v11h-3z"/>`,
  Kitchen: '<path d="M10 16h44v24h-5v-2H15v2h-5zm7 8v10h18V24zm24 0v4h8v-4zm0 7v4h8v-4z"/><path opacity=".55" d="M20 4h14v2h4v3h-4v5H20V9h-4V6h4zm5-4h4v3h-4zM43 9h9v5h-9z"/>',
  Cellar: `<path d="M6 14h22c3 8 3 18 0 26H6c-3-8-3-18 0-26z"/><path d="M38 14h20c3 8 3 18 0 26H38c-3-8-3-18 0-26z"/><path ${DIM} d="M22 0h20c2 4 2 8 0 12H22c-2-4-2-8 0-12z"/>`,
  Attic: `<path d="M8 22c0-6 4-9 9-9h22c5 0 9 3 9 9zm0 3h16v5h8v-5h16v15H8z"/><path ${DIM} d="M54 10h4v27h4v3H50v-3h4zM48 0h16l3 11H45z"/>`,
  Gallery: `<path fill-rule="evenodd" d="M4 0h32v25H4zm4 4v17h24V4z"/><path fill-rule="evenodd" d="M42 3h18v22H42zm4 4v14h10V7z"/><path ${DIM} d="M10 19l7-9 5 6 3-3 5 6zM12 31h40v3h-4v6h-3v-6H19v6h-3v-6h-4z"/>`,
  Scullery: `<path d="M6 17h52v5H54v18H10V22H6zm9 9v10h34V26z"/><path ${DIM} d="M28 17V7c0-5 9-5 9 0v3h-3V7c0-1-3-1-3 0v10zM42 8h12v9H42z"/>`,
  Study: `<path d="M4 18h56v5h-3v17h-4V23H27v17H7V23H4zm8 9v3h10v-3zm0 6v3h10v-3z"/><path ${DIM} d="M38 0l12 6-3 5-11-6zM36 3l3 1-4 11h6v3H29v-3h3z"/>`,
  Pantry: `<path d="M4 13h56v4H4zm0 21h56v4H4z"/><path ${DIM} d="M9 3h9v10H9zm1-3h7v2h-7zm13 5h11v8H23zm1-3h9v2h-9zm17 1h8v10h-8zm1-3h6v2h-6zM8 24h12v10H8zm1-3h10v2H9zm18 1h9v12h-9zm1-3h7v2h-7zm15 6h12v9H43zm1-3h10v2H44z"/>`,
  Parlour: `<path d="M18 4c0-3 2-4 5-4h18c3 0 5 1 5 4v12H18z"/><path d="M8 18c0-6 8-6 8 0v3h32v-3c0-6 8-6 8 0v17h-4v5h-4v-4H16v4h-4v-5H8z"/><path ${DIM} d="M19 14h26v5H19z"/>`,
  Nursery: `<path d="M6 8h4v5h44V8h4v32h-4v-5H10v5H6zm4 9v14h4V17zm8 0v14h4V17zm8 0v14h4V17zm8 0v14h4V17zm8 0v14h4V17zm8 0v14h4V17z"/><path ${DIM} d="M30 0h3v5h-3zM21 5h22v2h-2v4h-3V7h-5v4h-3V7h-5v4h-3V7h-1z"/>`,
};
export const roomArt = (name) => `<svg viewBox="0 0 64 40" aria-hidden="true" focusable="false" fill="currentColor">${FURNITURE[name] || ''}</svg>`;

export const roofSvg = '<svg viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M0 30 26 0h248l26 30z"/></svg>';

// The garden at night, behind the house: trees either side that a phone crops away (the moon is in the CSS, on a laptop's wider sky).
export function nightSvg() {
  const tree = (x, r) => `<circle cx="${x}" cy="${560 - r}" r="${r}"/><circle cx="${x - r * 0.7}" cy="${590 - r * 0.6}" r="${r * 0.7}"/><circle cx="${x + r * 0.7}" cy="${590 - r * 0.6}" r="${r * 0.7}"/><path d="M${x - 9} 540h18v160h-18z"/>`;
  return `<svg viewBox="0 0 1000 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><g>${tree(60, 100)}${tree(215, 70)}${tree(800, 80)}${tree(950, 110)}</g></svg>`;
}
