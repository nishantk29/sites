/** One small icon set: 24px grid, 1.75 stroke, round caps. */
import { s } from './dom';

const PATHS: Record<string, string[]> = {
  search: ['M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z', 'M15.5 15.5 20 20'],
  close: ['M6 6l12 12M18 6 6 18'],
  check: ['M5 12.5l4.5 4.5L19 7'],
  back: ['M19 12H5M11 6l-6 6 6 6'],
  chevron: ['M9 6l6 6-6 6'],
  share: ['M12 3.5V15M8 7.5l4-4 4 4', 'M8.5 10.5H5v10h14v-10h-3.5'],
  external: ['M14 4h6v6M20 4l-9 9', 'M18 14v5H5V6h5'],
  globe: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z'],
  play: ['M8 5.5v13l10.5-6.5z'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v5.5M12 7.5v.01'],
};

export type IconName = keyof typeof PATHS;

export function icon(name: IconName, cls = 'icon'): SVGSVGElement {
  return s(
    'svg',
    { class: cls, viewBox: '0 0 24 24', width: 20, height: 20, 'aria-hidden': 'true', focusable: 'false' },
    ...(PATHS[name] ?? []).map((d) => s('path', { d })),
  );
}
