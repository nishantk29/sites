// Puts the pieces on the page in place of the still, and lets a hand at them: drag to throw, tap to knock.
import { FRAME, arcade } from './scene.js';

export { arcade };

/** How far the canvas reaches past the picture on each side, where there is room: a brick can slide off its edge. */
const SPARE = 40;
/** stage: the box the canvas goes in, laid over the still. still: the picture in it. Returns a function that takes it all away again. */
export function play(stage, still) {
  const canvas = document.createElement('canvas'), table = arcade(canvas), { game, goal } = table;
  let last = 0, running = false, hold = null, start = null, seen = false, gone = false;
  const fit = () => {
    const s = stage.getBoundingClientRect(), i = still.getBoundingClientRect(), side = Math.max(0, Math.min(SPARE, i.x - s.x)), width = Math.min(i.width, i.height * FRAME[0] / FRAME[1]), height = width * FRAME[1] / FRAME[0]; if (!width || gone) return;
    const wide = Math.round(i.width + side * 2), high = Math.round(i.height); Object.assign(canvas.style, { left: `${i.x - s.x - side}px`, top: `${i.y - s.y}px`, width: `${wide}px`, height: `${high}px` });
    table.size(wide, high, { x: side + (i.width - width) / 2, y: (i.height - height) / 2, width }, Math.min(2, devicePixelRatio || 1)); table.draw();
  };
  const tick = (now) => { if (gone) return; const more = table.run((now - last) / 1000, hold && pull); last = now; running = (more || !!hold) && !document.hidden && seen; if (running) requestAnimationFrame(tick); };
  const wake = () => { if (running || gone) return; running = true; last = performance.now(); requestAnimationFrame(tick); };

  /** A held piece is drawn towards the finger, so what it meets on the way is pushed aside. */
  function pull() {
    const { piece, to, lift } = hold, b = piece.body, v = b.velocity; b.wakeUp();
    for (const [axis, want] of [['x', to.x], ['y', lift], ['z', to.z]]) v[axis] += (Math.max(-15, Math.min(15, (want - b.position[axis]) * 14)) - v[axis]) * 0.22;
    b.angularVelocity.scale(0.97, b.angularVelocity);
  }
  /** A tap: the ball runs at the wall, and anything else jumps. */
  function tap({ piece }) {
    const any = () => Math.random() - 0.5, at = piece.body.position, wall = game.find('brick11').at;
    if (piece.kind === 'ball') { const dx = wall[0] - at.x, dz = wall[2] - at.z, far = Math.hypot(dx, dz) || 1; game.knock(piece, [(dx / far) * 17, 4.2, (dz / far) * 17]); } else if (piece.kind === 'fruit') game.knock(piece, [any() * 5, 5, any() * 4]);
    else if (piece.kind === 'link') game.knock(piece, [any() * 4, 4, any() * 4]); else game.knock(piece, [any() * 3, 5.5, 1 + any()], [0, 0, 0], [any() * 14, any() * 6, any() * 14]);
  }
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.x, e.clientY - r.y]; };
  const release = () => { start = null; if (hold) { hold = null; canvas.style.cursor = ''; wake(); } };
  canvas.addEventListener('pointerdown', (e) => {
    if (goal.on || !e.isPrimary || e.button) return; const [x, y] = at(e), hit = table.pick(x, y, e.pointerType === 'mouse' ? 0 : 20); if (!hit) return;
    canvas.setPointerCapture(e.pointerId); start = { ...hit, x, y };
  });
  canvas.addEventListener('pointermove', (e) => {
    const [x, y] = at(e); if (!start) { if (e.pointerType === 'mouse') canvas.style.cursor = !goal.on && table.pick(x, y) ? 'grab' : ''; return; }
    if (!hold && Math.hypot(x - start.x, y - start.y) < 6) return;
    const b = start.piece.body, height = start.point.y, was = table.onTable(start.x, start.y, height), now = table.onTable(x, y, height); if (!was || !now) return;
    if (!hold) { start.dx = b.position.x - was.x; start.dz = b.position.z - was.z; hold = { piece: start.piece, lift: b.position.y + 0.12 }; canvas.style.cursor = 'grabbing'; wake(); }
    hold.to = { x: now.x + start.dx, z: Math.max(-3.2, Math.min(3, now.z + start.dz)) };
  });
  canvas.addEventListener('pointerup', () => { if (start && !hold) { tap(start); wake(); } release(); });
  canvas.addEventListener('pointercancel', release);

  canvas.className = 'ar-live'; canvas.setAttribute('aria-hidden', 'true'); stage.append(canvas); fit(); still.style.backgroundImage = 'none';
  const sized = new ResizeObserver(fit); sized.observe(stage); document.addEventListener('visibilitychange', wake);
  // The piece in the air lands as you arrive, to say that these are real.
  let landed = false; const sight = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) return; if (!landed) { landed = true; setTimeout(() => { game.drop(); wake(); }, 700); } else wake(); }, { threshold: 0.4 }); sight.observe(canvas);
  const stop = () => { gone = true; sized.disconnect(); sight.disconnect(); document.removeEventListener('visibilitychange', wake); canvas.remove(); still.style.backgroundImage = ''; canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); };
  return Object.assign(stop, { table });
}
