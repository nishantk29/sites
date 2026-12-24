// Suspect portraits: a crisp line-drawn bust on a muted badge. Each suspect (by slot) has its own badge shape, tone and
// hairline, so they differ by shape as well as colour. Original art; no text, so the SVG is decorative (labels sit beside it).
const INK = '#1B1A17';
export const TONES = ['#D9B26A', '#8FB1C7', '#A9C2A0', '#D6A7A0', '#B9A6CB', '#9CC9C2'];
const SHAPES = [
  '<circle cx="20" cy="20" r="18"/>',
  '<rect x="2" y="2" width="36" height="36" rx="4"/>',
  '<path d="M20 2l16 9v18l-16 9L4 29V11z"/>',
  '<path d="M12 2h16l10 10v16L28 38H12L2 28V12z"/>',
  '<path d="M3 38V18C3 9 10 2 20 2s17 7 17 16v20z"/>',
  '<path d="M20 2 38 20 20 38 2 20z"/>',
];
// Hairlines: slicked part, bun, crop, long wave, brimmed cap.
const HAIR = [
  '<path d="M13 17c1-6 5-8 9-7 3 1 5 4 5 7"/><path d="M13 17c3-1 6-3 8-6"/>',
  '<path d="M13.5 16c0-5 3-7 6.5-7s6.5 2 6.5 7"/><circle cx="20" cy="7" r="2.6"/>',
  '<path d="M13.3 17c-.3-5 2.5-8 6.7-8s7 3 6.7 8"/><path d="M14.5 12.5h11"/>',
  '<path d="M13 22c-1.5-9 2-13 7-13s8.5 4 7 13"/><path d="M13 22c0 3 1 5 2 6M27 22c0 3-1 5-2 6"/>',
  '<path d="M12.5 15.5c1-4 4-6 7.5-6s6.500 2 7.5 6z"/><path d="M11 15.5h18"/>',
  '<path d="M13 18c0-7 4-9.5 7-9.5s7 2.500 7 9.500"/><path d="M13 14c4 1 10 0 12-3"/><circle cx="12.500" cy="19" r="2"/><circle cx="27.500" cy="19" r="2"/>',
];
export function avatar(i, size = 36) {
  const k = ((i % 6) + 6) % 6;
  return `<svg class="wd-av" viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true" focusable="false" fill="none" stroke="${INK}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><defs><clipPath id="wdc${k}">${SHAPES[k]}</clipPath></defs><g fill="${TONES[k]}" stroke-width="2">${SHAPES[k]}</g><g clip-path="url(#wdc${k})"><path d="M7 40c0-7 6-11 13-11s13 4 13 11" stroke-width="1.75"/><ellipse cx="20" cy="19" rx="6" ry="7.2" fill="${TONES[k]}" fill-opacity=".001"/>${HAIR[k]}<path d="M17.700 28.400l2.300 2 2.300-2" stroke-width="1.4"/></g></svg>`;
}
