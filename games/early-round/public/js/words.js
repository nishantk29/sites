// Small words and pictures used in more than one place.
export const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v); }
  el.append(...kids.flat().filter((x) => x != null)); return el;
};
export const icon = (body, cls = 'er-icon') => { const s = h('span', { class: cls, 'aria-hidden': 'true' }); s.innerHTML = `<svg viewBox="0 0 24 24" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`; return s; };
export const ICONS = {
  milk: '<path d="M9.500 3h5M10 3v4l-2 3.500V20a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-9.500L14 7V3M8 13h8"/>', flowers: '<circle cx="12" cy="8" r="2"/><path d="M12 6c-1.500-4 4-4 1.500 0.500M13.500 9c4 1.500 1 5-1 1.500M10.500 9.500c-2.500 3.500-5-1-1-1.500M10.800 6.500C6.500 5 9.500 1.500 12 5M12 11v10M12 17c3 0 5-1.500 5.500-4M12 19c-2.500 0-4.500-1.500-5-3.500"/>',
  ice: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>', papers: '<path d="M4 5h13v13a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2zM17 9h3v9a2 2 0 0 1-1 2M7 9h7M7 12.500h7M7 16h4"/>',
  coffee: '<path d="M5 10h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 11h1.500a2.500 2.500 0 0 1 0 5H16M8.500 3.500c-1 1.200 1 2.300 0 3.500M12.500 3.500c-1 1.200 1 2.300 0 3.500"/>', oranges: '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 6V3.500M12 5.500c1.500-2.500 4-2.500 5-2-0.500 2-2.500 3-5 2"/>',
  pause: '<path d="M8.500 5v14M15.500 5v14" stroke-width="3.400"/>', slide: '<path d="M5 20C5 11 10 7 19 7M14.500 2.500 19 7l-4.500 4.500M10 21c0-2 0.500-3.500 1.500-5"/>', cup: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.500H4c0 3 1 4.500 3.500 5M17 5.500h3c0 3-1 4.500-3.500 5M12 14v4M8.500 20.500h7"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>', clean: '<path d="M12 3l7.500 3v5.500c0 4.500-3 7.500-7.500 9.500-4.500-2-7.500-5-7.500-9.500V6zM8.500 12l2.500 2.500 4.500-5"/>',
};
export const nth = (n) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
export const time = (t) => { const s = t / 60, m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`; };
export const PACES = { gentle: { name: 'Gentle', tune: 0.88, skill: 0.35, wait: 0.07 }, steady: { name: 'Steady', tune: 0.945, skill: 0.75, wait: 0.04 }, quick: { name: 'Quick', tune: 1, skill: 1, wait: 0 } };
