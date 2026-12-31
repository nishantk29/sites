// Plays one step: a clock, a hand and a screen. frame(t) draws any moment, so the same code gives the film, the pause, the
// still picture for reduced motion, and a recording.
import { W, H, screens, phone, hand, cardFront, cardBack, icon, BUTTONS, SWITCH } from './draw.js';
import { show } from './shows.js';

const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => 1 - (1 - v) ** 3;
const both = (v) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2);
const seg = (t, a, b, f = both) => f(clamp((t - a) / (b - a)));
const mix = (a, b, v) => a + (b - a) * v;
// The red pen: once round the thing to press, a little past where it began, never a perfect circle.
const loop = ([x, y, rx, ry]) => { let d = ''; for (let i = 0; i <= 44; i += 1) { const a = -2.3 + (i / 44) * 6.9, r = 0.95 + (i / 44) * 0.12; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * rx * r).toFixed(1)} ${(y + Math.sin(a) * ry * r + Math.sin(a * 2) * 2).toFixed(1)}`; } return d; };

// A story's drawings, and where each one is at a moment (stories.js).
const parts = (list, ctx) => list.map(([svg]) => `<g data-part>${typeof svg === 'function' ? svg(ctx) : svg}</g>`).join('');
function moment(keys, t) {
  const n = keys.findIndex((k) => k[0] > t), a = keys[n < 0 ? keys.length - 1 : Math.max(0, n - 1)], b = keys[n < 0 ? keys.length - 1 : n];
  const v = a === b ? 1 : both(clamp((t - a[0]) / (b[0] - a[0]))), all = (k) => [k[1], k[2], k[3] ?? 1, k[4] ?? 0, k[5] ?? 1];
  const x = all(a), y = all(b);
  return x.map((q, i) => mix(q, y[i], v));
}

// The pause button has a strip of its own beside the phone, on the right, or on the left in a language read from the right. The
// phone moves over, and is drawn a little smaller only where that is not enough. EDGE: the phone's own buttons stand out this far.
export const LANE = 58, EDGE = 21;
export function clear(k, x, w, lane) { // k: the scale. x: the middle of the view, both before the button is thought of
  if (!lane) return [k, x];
  const room = w - LANE, s = Math.min(k, room / (W + 2 * EDGE)), half = w / s / 2;
  return [s, lane === 'left' ? Math.min(x, half - LANE / s - EDGE) : Math.max(x, W + EDGE - room / s + half)];
}

// step: from fixes.js. look: the fix (whose hand it is). ctx: { os, rtl, uiRtl, say, sample }.
export function scene(stage, step, look, ctx) {
  const name = step.on[0], args = step.on[1].show ? show(step.on[1].show, ctx.os) : step.on[1];
  const s = screens[name](ctx, args);
  const next = step.to && screens[step.to[0]](ctx, step.to[1]);
  const friend = step.then === 'rings' && screens.call(ctx, { friend: true });
  const story = step.do === 'story' ? args : null;
  const flat = step.do === 'flip' || !!story?.flat;
  const inner = `<g data-now>${s.svg}</g>${next ? `<g data-next transform="translate(${W} 0)">${next.svg}</g>` : ''}${friend ? `<g data-friend opacity="0">${friend.svg}</g>` : ''}`;
  stage.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><g data-waves></g><g data-body>${flat ? `<g data-card>${story?.card ? `<g transform="translate(138 130) rotate(-7)">${cardFront()}</g>` : ''}</g>` : phone(ctx, inner)}</g>${story ? `<g data-props${flat ? '' : ' class="glass"'}>${story.under || ''}${parts(story.layers, ctx)}</g>` : ''}<g data-coins></g><path data-loop fill="none" stroke="var(--mark)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" pathLength="100" stroke-dasharray="100 200" opacity="0"/><g data-trail></g><g data-hand transform="translate(900 900)">${hand(look.hand, { two: step.button === 'both' })}</g><g data-hold></g>${story?.tops ? `<g data-tops>${parts(story.tops, ctx)}</g>` : ''}</svg>`;
  const svg = stage.firstElementChild;
  const $ = (q) => svg.querySelector(`[data-${q}]`), set = (q, a, v) => { const e = typeof q === 'string' ? $(q) : q; if (e) e.setAttribute(a, v); };
  const place = (x, y, r = -24, press = 0, flip = 1) => set('hand', 'transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r}) scale(${(flip * (1 - press * 0.05)).toFixed(3)} ${(1 - press * 0.05).toFixed(3)})`);
  // ring(target, t): drawn as the hand comes, there while it presses, gone before the screen changes. t counts from the press.
  let aim = null; // where the finger presses, up or down, in the picture at rest
  const ring = (at, t) => { aim = at; const v = seg(t, -800, -150); const e = svg.querySelector('path[data-loop]'); e.setAttribute('d', loop(at.ring || [at.x, at.y, 40, 40])); e.setAttribute('stroke-dashoffset', (100 * (1 - v)).toFixed(1)); e.setAttribute('opacity', v > 0 ? (1 - seg(t, 330, 480)).toFixed(2) : 0); };
  const field = (v) => { stage.style.setProperty('--dim', (1 - v).toFixed(2)); };
  const inFrom = (t, x, y, a = 500, b = 1250) => { const v = seg(t, a, b, ease); return [mix(x + 300, x, v), mix(y + 420, y, v)]; };
  const outTo = (t, x, y, a, b) => { const v = seg(t, a, b, both); return [mix(x, x + 300, v), mix(y, y + 440, v)]; };
  const spin = (t) => set('spin', 'transform', `translate(138 206) rotate(${Math.floor(t / 110) * 36})`);
  const rings = (t, a) => { // a call comes in and can be heard
    const v = seg(t, a, a + 350);
    set('friend', 'opacity', v);
    const on = t > a + 350 ? Math.sin((t - a) / 28) * (((t - a) % 1100) < 720 ? 1 : 0) : 0;
    set('body', 'transform', `rotate(${(on * 2.2).toFixed(2)} 138 250)`);
    $('waves').innerHTML = [0, 1, 2].map((i) => { const p = ((t - a - 350) / 1500 + i / 3) % 1; return t > a + 350 ? `<circle cx="138" cy="200" r="${170 + p * 320}" fill="none" stroke="var(--pen)" stroke-width="${10 - p * 8}" opacity="${(0.5 * (1 - p)).toFixed(2)}"/>` : ''; }).join('');
  };
  const slideTo = (t, k, a, b) => { // drag a dot along its line
    const v = seg(t, a, b), x = mix(mix(k.x0, k.x1, k.v), k.x1, v);
    set('dot', 'cx', x); const f = $('fill'); if (f) f.setAttribute('d', f.getAttribute('d').replace(/H[-\d.]+$/, `H${x}`));
    return [x, v];
  };
  const restart = (t, a) => {
    set('off', 'opacity', 1); set('logo', 'opacity', seg(t, a, a + 300));
    const l = $('load'); if (l) l.setAttribute('d', `M98 290h${1 + 79 * seg(t, a + 300, a + 2200)}`);
    set('back', 'opacity', seg(t, a + 2400, a + 2900));
  };

  // Each action: how long it runs, the moment that tells the story as a still, where to look, and what happens when.
  const acts = {
    tap: () => {
      const p = s.at[step.at], r = step.at === 'settings' ? -58 : -30, dir = ctx.rtl ? -1 : 1;
      return { dur: 3400, pose: 1500, y: 210, frame(t) {
        const [x, y] = t < 1900 ? inFrom(t, p.x, p.y) : outTo(t, p.x, p.y, 1900, 2700);
        place(x, y, r, seg(t, 1300, 1450) - seg(t, 1600, 1750)); ring(p, t - 1420);
        set('hit', 'opacity', seg(t, 1400, 1500));
        const v = seg(t, 1850, 2350); set('next', 'transform', `translate(${dir * W * (1 - v)} 0)`); set('now', 'transform', `translate(${-dir * W * 0.3 * v} 0)`);
      } };
    },
    switch: () => { const p = s.at.switch; return { dur: 3300, pose: 1500, y: 190, frame(t) {
      const [x, y] = t < 1900 ? inFrom(t, p.x, p.y) : outTo(t, p.x, p.y, 1900, 2700);
      place(x, y, -36, seg(t, 1300, 1450) - seg(t, 1600, 1750)); ring(p, t - 1420);
      const v = seg(t, 1450, 1750); set('knob', 'cx', mix(p.from, p.to, v)); set('track', 'fill', (v > 0.5) !== p.on ? SWITCH[ctx.os] : 'var(--off)');
    } }; },
    choose: () => { const want = step.pick || 0, was = args.parts[0].pick, p = s.at[`choice${want}`]; return { dur: 3300, pose: 1500, y: 200, frame(t) {
      const [x, y] = t < 1900 ? inFrom(t, p.x, p.y) : outTo(t, p.x, p.y, 1900, 2700);
      place(x, y, -36, seg(t, 1300, 1450) - seg(t, 1600, 1750)); ring(p, t - 1420);
      const on = t > 1500; svg.querySelectorAll('[data-pip]').forEach((e, i) => e.setAttribute('opacity', +(i === (on ? want : was)))); svg.querySelectorAll('[data-ring]').forEach((e, i) => e.setAttribute('stroke', (i === (on ? want : was)) ? 'var(--on)' : 'var(--off)'));
    } }; },
    slide: () => { const k = s.at.slider; return { dur: 6800, pose: 1900, y: 210, frame(t) {
      const [x] = slideTo(t, k, 1450, 2600), [hx, hy] = t < 1300 ? inFrom(t, x, k.y) : t < 2750 ? [x, k.y] : outTo(t, x, k.y, 2750, 3400);
      place(hx, hy, -24, seg(t, 1250, 1400) - seg(t, 2650, 2800)); ring({ x, y: k.y }, t - 1300); rings(t, 3300);
    } }; },
    grow: () => { const k = s.at.slider; return { dur: 4600, pose: 2400, y: 265, frame(t) {
      const [x, v] = slideTo(t, k, 1450, 3000), [hx, hy] = t < 1300 ? inFrom(t, x, k.y) : t < 3250 ? [x, k.y] : outTo(t, x, k.y, 3250, 4000);
      place(hx, hy, -24, seg(t, 1250, 1400) - seg(t, 3050, 3200)); ring({ x, y: k.y }, t - 1300); $('sample').style.fontSize = `${mix(11, ctx.big || 34, v)}px`;
    } }; },
    pick: () => { const a = s.at.mode, b = s.at.first; return { dur: 4600, pose: 2900, y: 220, frame(t) {
      const m = seg(t, 1950, 2600); let [x, y] = inFrom(t, a.x, a.y); if (t > 1950) [x, y] = [mix(a.x, b.x, m), mix(a.y, b.y, m)]; if (t > 3300) [x, y] = outTo(t, b.x, b.y, 3300, 4000);
      place(x, y, -24, seg(t, 1300, 1450) - seg(t, 1600, 1750) + seg(t, 2700, 2850) - seg(t, 3000, 3150)); if (t < 2300) ring(a, t - 1420); else ring(b, t - 2820);
      set('menu', 'opacity', seg(t, 1600, 1850)); set('first', 'opacity', seg(t, 2800, 2900)); set('mode', 'opacity', t > 2900 ? 0 : 1);
      if (t > 2900 && !$('done')) $('pill').insertAdjacentHTML('beforeend', `<g data-done>${icon('bell', 212, 112, 28, 'var(--si)')}</g>`); if (t <= 2900) $('done')?.remove();
    } }; },
    more: () => { const a = s.at.more, k = s.at.slider; return { dur: 8600, pose: 3500, y: 230, frame(t) {
      const [sx] = slideTo(t, k, 3150, 4300), m = seg(t, 2200, 2950); let [x, y] = inFrom(t, a.x, a.y); if (t > 2200) [x, y] = [mix(a.x, sx, m), mix(a.y, k.y, m)]; if (t > 4450) [x, y] = outTo(t, sx, k.y, 4450, 5100);
      place(x, y, -24, seg(t, 1300, 1450) - seg(t, 1600, 1750) + seg(t, 3000, 3120) - seg(t, 4350, 4450)); if (t < 2300) ring(a, t - 1420);
      set('sheet', 'transform', `translate(0 ${H * (1 - seg(t, 1650, 2200))})`); set('pill', 'opacity', 1 - seg(t, 1650, 1900)); rings(t, 5000);
    } }; },
    side: () => { const l = step.button === 'up' || step.button === 'down', y = { up: 176, down: 236, 'long-top': 152 }[step.button], x = l ? -22 : W + 22; return { dur: 3200, pose: 1500, y: 200, x: l ? -46 : 46, frame(t) {
      const v = t < 1900 ? 1 - seg(t, 500, 1250, ease) : seg(t, 1900, 2600), p = seg(t, 1300, 1420) - seg(t, 1650, 1780);
      place(x + (l ? -1 : 1) * (v * 260 - p * 6), y, l ? 90 : -90, 0, l ? -1 : 1); ring({ x, y: y }, t - 1400); spin(t);
      const b = $(`btn="${{ 'long-top': 'long' }[step.button] || step.button}"`); if (b) { b.setAttribute('transform', `translate(${(l ? 1 : -1) * p * 5} 0)`); b.setAttribute('fill', 'var(--mark)'); }
      if (step.show === 'pill') set('pill', 'transform', `translate(${100 * (1 - seg(t, 1450, 1850, ease))} 0)`);
    } }; },
    hold: () => { const two = step.button === 'both', y = step.button === 'power' && ctx.os === 'iphone' ? 215 : 270, x = W + 22, end = step.then ? 9000 : 6200; return { dur: end, pose: 2900, y: y - 10, x: 30, frame(t) {
      const v = 1 - seg(t, 400, 1150, ease), off = step.then ? seg(t, 4700, 5300) : 0; place(x + (v + off) * 260 - (v ? 0 : 6), y, -90);
      const h = clamp((t - 1300) / 3000), cx = W / 2, cy = 250, n = 2 * Math.PI * 58;
      $('hold').innerHTML = t > 1200 && t < 4300 ? `<circle cx="${cx}" cy="${cy}" r="74" fill="#10161c"/><circle cx="${cx}" cy="${cy}" r="58" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-dasharray="${h * n} ${n}" transform="rotate(-90 ${cx} ${cy})"/>${icon('clock', cx - 29, cy - 29, 58, '#fff')}` : '';
      ['power', ...(two ? ['long'] : [])].forEach((n2) => set(`btn="${n2}"`, 'fill', 'var(--mark)')); if (t < 3300) spin(t); set('off', 'opacity', seg(t, 3300, 3700)); if (step.then) restart(t, 4300);
    } }; },
    release: () => { const y = 270, x = W + 22; return { dur: 6200, pose: 1700, y: 220, x: 26, frame(t) { set('off', 'opacity', 1); place(x + seg(t, 1100, 1900) * 260 - (t < 1100 ? 6 : 0), y, -90); ['power', ...(step.button === 'both' ? ['long'] : [])].forEach((n) => set(`btn="${n}"`, 'fill', t < 1200 ? 'var(--mark)' : 'var(--shell)')); restart(t, 700); } }; },
    pull: () => { const p = s.at[step.from], n = step.twice ? 2 : 1, len = 250; return { dur: 2600 + n * 1500, pose: 1250 + (n - 1) * 1500 + 700, y: 190, frame(t) {
      let y = p.y, x = p.x, open = 0;
      for (let i = 0; i < n; i++) { const a = 1300 + i * 1500, v = seg(t, a, a + 800); if (t >= a) { y = p.y + len * v; open = (i + v) / n; } if (i < n - 1 && t > a + 950) y = mix(p.y + len, p.y, seg(t, a + 950, a + 1350)); }
      const end = 1300 + (n - 1) * 1500 + 950, [hx, hy] = t < 1250 ? inFrom(t, x, y) : t > end ? outTo(t, x, y, end, end + 700) : [x, y];
      place(hx, hy, -24, seg(t, 1200, 1300) - seg(t, end, end + 100)); set('panel', 'transform', `translate(0 ${-H * (1 - open)})`);
      $('trail').innerHTML = t > 1300 && t < end + 200 && y > p.y + 30 ? `<path d="M${x} ${p.y + 6}V${y - 24}" stroke="var(--mark)" stroke-width="12" stroke-linecap="round" opacity=".9"/>` : '';
    } }; },
    brighten: () => { const tall = step.how === 'tall', k = s.at[step.how]; return { dur: 5200, pose: 2200, y: tall ? 215 : 190, frame(t) {
      const v = seg(t, 1450, 3000), x = tall ? k.x : mix(k.x0, k.x1, v), y = tall ? mix(k.y0, k.y1, v) : k.y, [hx, hy] = t < 1300 ? inFrom(t, x, y) : t < 3200 ? [x, y] : outTo(t, x, y, 3200, 3900);
      place(hx, hy, -24, seg(t, 1250, 1400) - seg(t, 3100, 3200)); ring({ x, y: y }, t - 1300); set('shade', 'opacity', 0.74 * (1 - v)); field(v);
      if (tall) { set('tall', 'y', mix(268, 98, v)); set('tall', 'height', 312 - mix(268, 98, v)); } else { const w = mix(56, 236, v); set('wide', 'width', w); if (ctx.rtl) set('wide', 'x', 256 - w); }
      set('panel', 'transform', `translate(0 ${-H * seg(t, 3900, 4500)})`);
      $('waves').innerHTML = v > 0 ? [...Array(12)].map((_, i) => `<path d="M138 -${240 + v * 40}V-${240 + v * 190}" transform="translate(0 250) rotate(${i * 30 + 15} 138 0)" stroke="var(--pen)" stroke-width="12" stroke-linecap="round" opacity="${(v * 0.55).toFixed(2)}"/>`).join('') : '';
    } }; },
    calling: () => ({ dur: 5000, pose: 1200, y: 220, frame(t) { place(900, 900); const p = (t % 1500) / 1500; set('wave', 'r', 54 + p * 60); set('wave', 'opacity', 1 - p); const on = (t % 1300) < 700 ? Math.sin(t / 28) : 0; set('body', 'transform', `rotate(${(on * 1.8).toFixed(2)} 138 250)`); } }),
    asking: () => ({ dur: 5200, pose: 2600, y: 230, frame(t) { place(900, 900); const v = seg(t, 400, 800, ease); set('ask', 'opacity', v); set('ask', 'transform', `translate(138 224) scale(${0.7 + 0.3 * v}) translate(-138 -224)`); set('hand1', 'transform', `rotate(${t / 4})`); set('clock', 'transform', `translate(214 230) scale(${1 + 0.14 * Math.max(0, Math.sin(t / 130))})`); } }),
    hangup: () => { const p = s.at.end; return { dur: 4200, pose: 1500, y: 330, frame(t) { const [x, y] = t < 1900 ? inFrom(t, p.x, p.y) : outTo(t, p.x, p.y, 1900, 2700); place(x, y, -24, seg(t, 1300, 1450) - seg(t, 1650, 1800)); ring(p, t - 1420); set('over', 'opacity', seg(t, 1800, 2100)); const k = $('tick'); k.setAttribute('stroke-dasharray', `${170 * seg(t, 2100, 2700)} 200`); set('hand1', 'transform', `rotate(${t / 4})`); } }; },
    flip: () => ({ dur: 5000, pose: 3300, y: 150, x: 0, frame(t) { const v = seg(t, 700, 1500), c = Math.cos(v * Math.PI), back = c < 0; const e = $('card'); if (e.dataset.side !== `${back}`) { e.dataset.side = `${back}`; e.innerHTML = `${back ? cardBack() : cardFront()}`; } e.setAttribute('transform', `translate(138 130) rotate(-7) scale(${Math.max(0.02, Math.abs(c)).toFixed(3)} 1)`); const [x, y] = t < 4100 ? inFrom(t, 158, 196, 1900, 2700) : outTo(t, 158, 196, 4100, 4800); place(x, y, -30); const n = $('number'); if (n) n.setAttribute('transform', `translate(-33 56) scale(${1 + 0.07 * Math.max(0, Math.sin((t - 2700) / 160)) * (t > 2700 && t < 4100 ? 1 : 0)}) translate(33 -56)`); } }),
    coins: () => ({ dur: 6200, pose: 4200, y: 220, x: 34, frame(t) { const k = s.at.key; const n = t < 1300 ? 0 : Math.min(4, Math.floor((t - 1300) / 420) + 1); svg.querySelectorAll('[data-pin]').forEach((e, i) => e.setAttribute('fill', i < n ? 'var(--mark)' : 'none')); const tap = t > 1200 && t < 2980 ? Math.abs(Math.sin(((t - 1200) / 420) * Math.PI)) : 0; const [x, y] = t < 1200 ? inFrom(t, k.x, k.y) : t < 3000 ? [k.x + [0, 74, -74, 0][Math.min(3, Math.max(0, n - 1))], k.y + [0, -62, 0, 62][Math.min(3, Math.max(0, n - 1))]] : outTo(t, k.x, k.y + 62, 3000, 3600); place(x, y - tap * 4, -24, tap);
      $('coins').innerHTML = t > 2900 ? [...Array(9)].map((_, i) => { const p = clamp((t - 2900 - i * 190) / 1500); return p > 0 ? `<g transform="translate(${138 + p * (330 + i * 8)} ${120 + i * 6 - Math.sin(p * Math.PI) * (120 - i * 9) + p * 40}) rotate(${p * 260})"><circle r="22" fill="var(--paper)" stroke="var(--pen)" stroke-width="6"/><path d="M-7 0H7M0-7V7" stroke="var(--pen)" stroke-width="5" stroke-linecap="round"/></g>` : ''; }).join('') : ''; } }),
    voice: () => { const p = s.at.mic; return { dur: 6000, pose: 4300, y: 235, frame(t) { const [x, y] = t < 2600 ? inFrom(t, p.x, p.y) : outTo(t, p.x, p.y, 2600, 3300); place(x, y, -24, seg(t, 1300, 1450) - seg(t, 2500, 2600)); const q = Math.max(0, (t - 1450) % 600) / 600; act.y = 340 - 150 * seg(t, 2500, 3200); fit(); set('pulse', 'r', 25 + q * 34); set('pulse', 'opacity', t > 1450 && t < 2600 ? 1 - q : 0); set('q', 'opacity', seg(t, 2300, 2600)); svg.querySelectorAll('[data-line]').forEach((e, i) => e.setAttribute('opacity', seg(t, 3300 + i * 450, 3600 + i * 450))); } }; },
  };
  // The rest: stories, switching off and on, the torch, and choosing from a list.
  Object.assign(acts, {
    story: () => { const groups = [['props', story.layers], ['tops', story.tops || []]].map(([q, list]) => [[...(($(q) && $(q).querySelectorAll(':scope > [data-part]')) || [])], list]); return { dur: story.dur, pose: story.pose, y: story.y, x: 0, low: story.low, frame(t) {
      for (const [els, list] of groups) list.forEach(([, keys], i) => { const [x, y, sc, r, o] = moment(keys, t); els[i].setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(1)}) scale(${Math.max(0.001, sc).toFixed(3)})`); els[i].setAttribute('opacity', clamp(o).toFixed(2)); });
      if (story.hand) { const taps = [story.tap || []].flat(), [x, y] = moment(story.hand, t), at = taps.filter((n) => t >= n - 150).pop(); place(x, y, -26, at ? seg(t, at - 150, at) - seg(t, at + 200, at + 350) : 0); const n = taps.findIndex((q) => t < q + 500), b = taps[n]; if (b && (story.rings || taps.length === 1)) { const [rx, ry] = moment(story.hand, b); ring({ x: rx, y: ry, ring: story.rings?.[n] || story.ring }, t - b); } }
      if (story.level) { const v = seg(t, ...story.level), h = 28 + 118 * v; set('level', 'y', 78 - h); set('level', 'height', h); set('level', 'fill', v > 0.35 ? 'var(--good)' : v > 0.12 ? 'var(--gold)' : 'var(--mark)'); }
      if (story.minute) set('minute', 'transform', `rotate(${180 * seg(t, ...story.minute, (v) => v)})`);
      if (story.lift) { const v = seg(t, story.lift[0], story.lift[1]) - (story.lift[2] ? seg(t, story.lift[2], story.lift[2] + 300) : 0); set('lid', 'transform', story.lift[2] ? `rotate(${-38 * v} -56 -34)` : `translate(0 ${-52 * v})`); set('buds', 'transform', `translate(0 ${-22 * v})`); }
      if (story.blink) set('blink', 'opacity', t > story.blink ? +(((t - story.blink) % 500) < 270) : 0);
      if (story.look) set('iris', 'transform', `translate(${(-34 + 68 * seg(t, 1300, 2700, (v) => v)).toFixed(1)} 6)`);
      if (story.talk) set('mouth', 'd', `M-9-12Q2 ${(-3 + 9 * Math.abs(Math.sin(t / 130))).toFixed(1)} 13-12`);
    } }; },
    row: () => { const p = s.at[step.at]; return { dur: 3300, pose: 1500, y: step.y || 210, frame(t) { const [x, y] = t < 1900 ? inFrom(t, p.x, p.y) : outTo(t, p.x, p.y, 1900, 2700); place(x, y, -30, seg(t, 1300, 1450) - seg(t, 1600, 1750)); ring(p, t - 1420); set('hit', 'opacity', seg(t, 1400, 1500)); set('tile', 'fill', t > 1500 ? '#ffd21f' : 'rgba(255,255,255,.2)');
      if (step.then === 'beam') { const v = seg(t, 1500, 1900); set('phone', 'data-lit', 1); $('waves').innerHTML = v > 0 ? `<path d="M96 -8L${mix(96, -130, v)} -330H${mix(180, 406, v)}L180 -8z" fill="#fff6d0" opacity="${(0.9 * v).toFixed(2)}"/>` : ''; }
      if (step.then === 'over') { set('over', 'opacity', seg(t, 1900, 2200)); } } }; },
    restart: () => { const p = s.at.again; return { dur: 6400, pose: 1500, y: 215, frame(t) { const [x, y] = t < 1900 ? inFrom(t, p.x, p.y) : outTo(t, p.x, p.y, 1900, 2700); place(x, y, -30, seg(t, 1300, 1450) - seg(t, 1600, 1750)); ring(p, t - 1420); if (t > 2200) restart(t, 2500); else { set('off', 'opacity', 0); set('back', 'opacity', 0); } } }; },
    slideoff: () => { const k = s.at.knob; return { dur: 4400, pose: 1700, y: 190, frame(t) { const v = seg(t, 1450, 2500), x = mix(k.x0, k.x1, v), [hx, hy] = t < 1300 ? inFrom(t, x, k.y) : t < 2650 ? [x, k.y] : outTo(t, x, k.y, 2650, 3350); place(hx + 6, hy + 6, -26, seg(t, 1250, 1400) - seg(t, 2550, 2700)); set('knobs', 'transform', `translate(${(x - k.x0).toFixed(1)} 0)`); set('off', 'opacity', seg(t, 2700, 3300)); } }; },
    // Two buttons at once, or one: they light up and push in, then the menu comes.
    squeeze: () => { const names = step.buttons, at = (n) => { const [side, y, h] = BUTTONS[ctx.os].find((b) => b[3] === n); return [side === 'l' ? -14 : W + 14, step.top && n === 'long' ? y + 22 : y + h / 2, side === 'l' ? 1 : -1]; }; return { dur: 4600, pose: 2100, y: 190, x: 0, frame(t) { place(900, 900); const p = seg(t, 900, 1200), beat = p * (6 + 4 * Math.sin(t / 160));
      names.forEach((n) => { const b = $(`btn="${n}"`); b.setAttribute('fill', 'var(--mark)'); b.setAttribute('transform', `translate(${at(n)[2] * p * 5} 0)`); });
      $('hold').innerHTML = names.map((n) => { const [x, y, d] = at(n); return `<g transform="translate(${(x - d * (34 + 60 * (1 - p) - beat)).toFixed(1)} ${y}) scale(${d} 1)"><path d="M-40-13H-8V-32L30 0L-8 32V13H-40z" fill="var(--mark)" stroke="var(--pen)" stroke-width="6" stroke-linejoin="round"/></g>`; }).join('');
      if (next) { set('next', 'transform', 'translate(0 0)'); set('next', 'opacity', seg(t, 2700, 3100)); } if (step.then === 'start') { set('off', 'opacity', 1); if (t > 2400) restart(t, 2400); } } }; },
  });
  const act = acts[step.do](); if (step.y) act.y = step.y;

  let press; act.frame(act.pose); press = aim?.y; // a frame may fit the view itself
  function fit() {
    // In simple mode the button has words and a strip under the picture: the drawing keeps its size and shows less, round the press.
    const w = stage.clientWidth, full = stage.clientHeight, h = svg.getBoundingClientRect().height, strip = full - h > 1; if (!w || !h) return;
    const k0 = Math.min(w / 336, (press === undefined ? h : full) / (step.tall || 330), 1.45), [k, x] = clear(k0, 138 + (act.x || 0) * (w / k0 < 460 ? 1 : 0.4), w, !strip && ctx.lane), vw = w / k, vh = h / k;
    const top = flat ? act.y - vh / 2 : Math.max(-34, act.y - vh / 2), low = flat ? top : Math.min(top, H + (act.low || 60) - vh);
    let y = vh > H + 40 && !act.low ? (H - vh) / 2 : flat || low > 40 ? low : low > 6 ? 40 : -34; // the top of the phone is shown whole or not at all, never cut through its camera
    if (strip && press !== undefined) { const m = Math.min(66, vh * 0.36); y = Math.max(press + m - vh, Math.min(press - m, y)); }
    svg.setAttribute('viewBox', `${(x - vw / 2).toFixed(1)} ${y.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`);
  }
  fit();
  return { ...act, fit };
}

// Runs a scene twice, then rests on the still that shows where to press. One player at a time.
export function play(stage, step, look, ctx, { still = false, onstate = () => {} } = {}) {
  const sc = scene(stage, step, look, ctx);
  let t = 0, last = 0, raf = 0, loops = 0, running = false;
  const tick = (now) => { if (!running) return; t += Math.min(60, now - last); last = now; if (t >= sc.dur + 700) { loops += 1; if (loops >= 2) { api.rest(); return; } t = 0; } sc.frame(Math.min(t, sc.dur)); raf = requestAnimationFrame(tick); };
  const api = {
    start(fresh = false) { if (fresh) { t = 0; loops = 0; } if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(tick); onstate('playing'); },
    pause() { running = false; cancelAnimationFrame(raf); onstate('paused'); },
    rest() { running = false; cancelAnimationFrame(raf); t = 0; loops = 0; sc.frame(sc.pose); onstate('resting'); },
    seek(ms) { running = false; cancelAnimationFrame(raf); sc.frame(ms); },
    fit: sc.fit, dur: sc.dur, pose: sc.pose, get running() { return running; },
    stop() { running = false; cancelAnimationFrame(raf); size?.disconnect(); },
  };
  // The picture can be drawn before the stylesheet has given its box a size, so it is fitted again whenever the box changes.
  const size = globalThis.ResizeObserver && new ResizeObserver(() => sc.fit()); size?.observe(stage);
  if (still) api.rest(); else { sc.frame(0); api.start(true); }
  return api;
}
