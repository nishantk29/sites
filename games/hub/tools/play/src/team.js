// Hidden: knock both pawns over and stand them up again, and the rest of the side comes out. Four, four, two.
const ease = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
/** Keeper on the left, then the back four, the middle four and the two up front: [across, deep]. */
export const SIDE = [[-3.9, 0], ...[-1.95, -0.65, 0.65, 1.95].map((z) => [-2.05, z]), ...[-1.95, -0.65, 0.65, 1.95].map((z) => [0.35, z]), [2.6, -0.7], [2.6, 0.7]];
export const KEEPER = 0, FORWARD = 10, LENGTH = 9.2;

/** When both pawns have been down and are standing again, by hand. */
export const ready = (game) => ['yellow', 'blue'].every((id) => game.find(id).stood);

export function team({ THREE, pawn, shade, scene, floor, game, looks, foot }) {
  const red = new THREE.Color('#e0202b'), white = new THREE.Color('#f6f5f2'), blue = new THREE.Color('#4f7df5'), size = 0.86;
  let t = -1, extra = null, from = null;
  const shirts = () => SIDE.map((spot, i) => { if (i === KEEPER || i === FORWARD) return null; const g = shade(pawn('#e0202b')); g.children[1].material = g.children[0].material.clone(); g.children[1].material.color.copy(white); g.scale.setScalar(size); scene.add(g); return g; });
  // The blue pawn changes in front of you, so it needs colours of its own.
  const own = looks.get(game.find('blue')).children[0]; own.children.forEach((m) => { m.material = m.material.clone(); });
  const walk = (id, spot, e) => {
    const g = looks.get(game.find(id)), a = from[id]; g.position.set(a[0] + (spot[0] - a[0]) * e, floor + foot * (1 + (size - 1) * e) + Math.sin(e * Math.PI) * 0.5, a[2] + (spot[1] - a[2]) * e);
    g.quaternion.identity(); g.scale.setScalar(1 + (size - 1) * e);
  };
  return {
    get on() { return t >= 0; },
    start() { if (t >= 0) return; t = 0; extra ||= shirts(); from = Object.fromEntries(['yellow', 'blue'].map((id) => [id, game.find(id).body.position.toArray()])); },
    /** Places everyone for this moment, after the table has placed its pieces. Returns how far the camera has risen. */
    place(seconds) {
      if (t < 0) return 0; t += seconds;
      const out = ease((t - LENGTH + 1.5) / 0.7), up = ease(t / 1.1) * (1 - ease((t - LENGTH + 1.3) / 1.2));
      if (t > LENGTH - 0.8 && from) { game.reset(); from = null; }
      const away = from ? ease(t / 0.7) : 1 - ease((t - LENGTH + 0.8) / 0.7);
      for (const [p, g] of looks) if (p.kind !== 'pawn' || !from) { g.position.y += away * 9; g.visible = away < 1; }
      if (from) { const e = ease((t - 0.7) / 0.8); walk('yellow', SIDE[KEEPER], e); walk('blue', SIDE[FORWARD], e); if (out) ['yellow', 'blue'].forEach((id) => { looks.get(game.find(id)).position.y += out * 9; }); } else ['yellow', 'blue'].forEach((id) => looks.get(game.find(id)).scale.setScalar(1));
      const change = from ? ease((t - 0.9) / 0.6) : 0; own.children[0].material.color.copy(blue).lerp(red, change); own.children[1].material.color.copy(blue).lerp(white, change);
      extra.forEach((g, i) => { if (!g) return; const fall = Math.min(1, Math.max(0, (t - 1.1 - i * 0.13) / 0.38)), hop = fall === 1 ? Math.max(0, Math.sin(Math.min(1, (t - 1.48 - i * 0.13) / 0.26) * Math.PI)) * 0.16 : 0; g.position.set(SIDE[i][0], floor + 9 * (1 - fall * fall) + hop + out * 9, SIDE[i][1]); g.visible = fall > 0 && out < 1; });
      if (t >= LENGTH) { t = -1; for (const g of looks.values()) g.visible = true; extra.forEach((g) => { if (g) g.visible = false; }); return 0; }
      return up;
    },
  };
}
