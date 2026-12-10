// Text colour for a route bullet. No dependencies; shared by the page and the tests.
// Some line colours (the grey L and shuttles) are too light for white text: keep the brand
// text colour when it reaches 4.5:1, else use whichever of black or white reads better.
export function luminance(hex) {
  const c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
export function readableOn(bg, fg) {
  if (!/^[0-9a-f]{6}$/i.test(bg || '') || !/^[0-9a-f]{6}$/i.test(fg || '')) return fg;
  if (contrast(bg, fg) >= 4.5) return fg;
  return contrast(bg, '000000') >= contrast(bg, 'FFFFFF') ? '000000' : 'FFFFFF';
}
