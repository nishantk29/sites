// Puts the pieces on the page in place of the still, and lets a hand at them: drag to throw, tap to knock.
import { night } from './night.js';

export { night };

/** The canvas is wider than the still: it covers the stage, so a die can roll away from the others. */
export async function play(stage, still) {
  await document.fonts?.load('800 130px Geist').catch(() => {});
  const canvas = document.createElement('canvas'), table = night(canvas), { game, side } = table;
  let last = 0, running = false, hold = null, seen = false;

  const fit = () => {
    const s = stage.getBoundingClientRect(), i = still.getBoundingClientRect(), width = Math.min(i.width, i.height * 16 / 9); if (!s.width || !width) return;
    table.size(Math.round(s.width), Math.round(s.height), { x: i.x - s.x + (i.width - width) / 2, y: i.y - s.y + (i.height - width * 9 / 16) / 2, width }, Math.min(2, devicePixelRatio || 1)); table.draw();
  };
  const tick = (now) => { const more = table.run((now - last) / 1000, hold && pull); last = now; running = (more || !!hold) && !document.hidden && seen; if (running) requestAnimationFrame(tick); };
  const wake = () => { if (running) return; running = true; last = performance.now(); requestAnimationFrame(tick); };

  /** A held piece is drawn towards the finger by the point it was picked up by, so it swings and tips as it goes. */
  function pull() {
    const { piece, to, lift } = hold, b = piece.body, v = b.velocity; b.wakeUp();
    for (const [axis, goal] of [['x', to.x], ['y', lift], ['z', to.z]]) { const want = Math.max(-14, Math.min(14, (goal - b.position[axis]) * 14)); v[axis] += (want - v[axis]) * 0.22; }
    b.angularVelocity.scale(0.985, b.angularVelocity);
  }
  /** A tap: a die jumps and rolls, a pawn goes over or gets back up, a card or a chip flips. */
  function tap({ piece, point }) {
    const any = () => Math.random() - 0.5, b = piece.body, from = [point.x - b.position.x, point.y - b.position.y, point.z - b.position.z], away = from[0] > 0 ? -1 : 1;
    if (piece.kind === 'pawn') { if (game.upright(piece) < 0.4) game.stand(piece); else game.knock(piece, [away * (3.2 + Math.random()), 0, any() * 2], [0, 1.1, 0]); return; }
    if (piece.kind === 'die') game.knock(piece, [any() * 5, 8.5, any() * 3], [0, 0, 0], [any() * 26, any() * 12, any() * 26]);
    if (piece.kind === 'chip') game.knock(piece, [away * 1.5, 6.5, -0.5], [0, 0, 0], [9.5, 0, any() * 3]);
    if (piece.kind === 'card') game.knock(piece, [any(), game.upright(piece) > 0.5 ? 0.5 : 6, -0.6], [0, 0, 0], game.upright(piece) > 0.5 ? [-1.5, 0, 0] : [6, 0, 0]);
  }
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.x, e.clientY - r.y]; };
  const drop = () => { if (hold) { hold = null; canvas.style.cursor = ''; wake(); } };
  canvas.addEventListener('pointerdown', (e) => {
    if (side.on || !e.isPrimary || e.button) return; const [x, y] = at(e), hit = table.pick(x, y, e.pointerType === 'mouse' ? 0 : 20); if (!hit) return;
    canvas.setPointerCapture(e.pointerId); hold = null; canvas.hit = { ...hit, x, y };
  });
  canvas.addEventListener('pointermove', (e) => {
    const [x, y] = at(e), start = canvas.hit;
    if (!start) { if (e.pointerType === 'mouse') canvas.style.cursor = !side.on && table.pick(x, y) ? 'grab' : ''; return; }
    if (!hold && Math.hypot(x - start.x, y - start.y) < 6) return;
    const b = start.piece.body, height = start.point.y, was = table.onTable(start.x, start.y, height), now = table.onTable(x, y, height); if (!now || !was) return;
    if (!hold) { start.dx = b.position.x - was.x; start.dz = b.position.z - was.z; hold = { piece: start.piece, to: now, lift: b.position.y + 0.35 }; canvas.style.cursor = 'grabbing'; wake(); }
    hold.to = { x: now.x + start.dx, z: Math.max(-2.8, Math.min(2, now.z + start.dz)) };
  });
  canvas.addEventListener('pointerup', () => { const start = canvas.hit; canvas.hit = null; if (hold) drop(); else if (start) { tap(start); wake(); } });
  canvas.addEventListener('pointercancel', () => { canvas.hit = null; drop(); });

  canvas.className = 'stage-live'; canvas.setAttribute('aria-hidden', 'true'); stage.append(canvas); fit();
  still.style.visibility = 'hidden';
  new ResizeObserver(fit).observe(stage); document.addEventListener('visibilitychange', wake);
  // The blue pawn rocks once as you arrive, to say that these are real.
  let greeted = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) return; if (!greeted) { greeted = true; setTimeout(() => { if (!hold) { game.knock(game.find('blue'), [2, 0, 0], [0, 1.1, 0]); wake(); } }, 700); } else wake(); }, { threshold: 0.4 }).observe(stage);
  return table;
}
