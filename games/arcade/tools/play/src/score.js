// Hidden: put the ball in the top corner, and the blocks fall in to give the score, closed up so nothing gets past.
const ease = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
export const SCORE = ['............', '..#.....###.', '.##.....#.#.', '..#..##.#.#.', '..#.....#.#.', '.###....###.', '............'];
export const LENGTH = 9;

export function score({ THREE, cube, unit, scene, game, looks }) {
  const wide = SCORE[0].length, high = SCORE.length, spots = []; let t = -1, wall = null, back = false;
  SCORE.forEach((row, r) => [...row].forEach((c, x) => spots.push({ x: (x - (wide - 1) / 2) * unit, y: (high - 1 - r + 0.5) * unit, row: high - 1 - r, col: x, red: c === '#' })));
  const build = () => {
    wall = new THREE.InstancedMesh(cube, new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 }), spots.length); wall.castShadow = wall.receiveShadow = true; wall.frustumCulled = false;
    spots.forEach((s, i) => wall.setColorAt(i, new THREE.Color(s.red ? '#e0202b' : '#f6f5f2'))); scene.add(wall);
  };
  const m = new THREE.Matrix4();
  return {
    get on() { return t >= 0; },
    start() { if (t >= 0) return; t = 0; back = false; if (!wall) build(); wall.visible = true; },
    /** Places everything for this moment, after the table has placed its own pieces. */
    place(seconds) {
      if (t < 0) return; t += seconds; const out = ease((t - LENGTH + 1.6) / 0.7);
      if (!back && t > LENGTH - 0.9) { back = true; game.reset(); }
      const away = back ? 1 - ease((t - LENGTH + 0.9) / 0.8) : ease(t / 0.6);
      for (const g of looks.values()) { g.position.y += away * 10; g.visible = away < 1; }
      spots.forEach((s, i) => { const f = Math.min(1, Math.max(0, (t - 0.7 - s.row * 0.32 - ((s.col * 5) % wide) * 0.022) / 0.4)); m.makeTranslation(s.x, s.y + 10 * (1 - f * f) + out * 10, -0.4); wall.setMatrixAt(i, m); }); wall.instanceMatrix.needsUpdate = true;
      if (t >= LENGTH) { t = -1; wall.visible = false; for (const g of looks.values()) g.visible = true; }
    },
  };
}
