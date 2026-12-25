// The little ink drawings of soldiers for the print: every pose a man goes through, drawn once on the sheet that paint.js
// makes. A pose is one cell, so a figure costs four corners whatever it does. lithograph.js picks the cell from the battle clock.
export const INK = '#2a231e';
export const COATS = {
  union: { coat: '#2f5788', dark: '#1d3a60', legs: '#86a7c4', hat: '#24446d', kepi: true, flag: 'union' },
  confederate: { coat: '#b39a72', dark: '#7f6a4b', legs: '#a08d74', hat: '#6b5233', kepi: false, flag: 'confederate' },
};
// Cells of one side's soldiers, counted from the start of its two rows (MEN apart): eight steps of a march seen from the side,
// two seen coming, two seen going, four of a charge, then the drill of loading and firing, and a man who is hit.
export const MEN = 24;
export const POSE = { march: 0, toward: 8, away: 10, charge: 12, fire: 16, load: 17, ram: 18, kneel: 19, kneelLoad: 20, hit: 21, drop: 22, down: 23 };

export function drawSoldiers(g, cell, { shape, poly, oval, stroke, limb, hatch }) {
  const head = (c, x, y, back) => {
    shape(back ? '#7a5a3e' : '#d9a67f', oval(x, y, 9, 10));
    if (c.kepi) shape(c.hat, poly(x - 10, y - 3, x - 8, y - 15, x + 8, y - 13, x + 10, y - 3, x + (back ? 10 : 15), y - 1));
    else { shape(c.hat, oval(x, y - 6, 16, 4.6)); shape(c.hat, poly(x - 9, y - 7, x - 7, y - 18, x + 7, y - 18, x + 9, y - 7)); }
  };
  // Draws leaning: the whole man turned about his feet, or about any other point.
  const lean = (turn, x, y, draw) => { g.save(); g.translate(x, y); g.rotate(turn); g.translate(-x, -y); draw(); g.restore(); };
  const boot = (x, y, up = 0) => stroke(INK, 8, x - 2, y + 2, x + 8, y + 2 - up);

  // A leg through one stride: planted and passing back under the body for half of it, then lifted, knee first, and swung forward.
  const leg = (c, hip, phase, reach, w) => {
    const p = ((phase % 1) + 1) % 1, on = p < 0.5, u = on ? p * 2 : (p - 0.5) * 2, foot = 62 + (on ? reach * (1 - 2 * u) : -reach * Math.cos(u * Math.PI)), up = on ? 0 : Math.sin(u * Math.PI) * reach * 0.62;
    const bend = on ? 2 : 5 + Math.sin(u * Math.PI) * 9, ky = 98 - up * 0.45, kx = (hip + foot) / 2 + bend;
    limb(c.legs, w, hip, 79, kx, ky, foot, 116 - up); boot(foot, 117 - up, on ? 0 : (u - 0.5) * 6);
  };
  const musket = (x0, y0, x1, y1) => { const at = (u) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]; stroke(INK, 7, x0, y0, x1, y1); stroke('#8c6238', 3.4, x0, y0, ...at(0.62)); stroke('#d5d5cd', 2.4, ...at(0.64), ...at(0.98)); };
  const torso = (c) => { shape(c.dark, poly(40, 48, 52, 44, 53, 66, 41, 68)); shape(c.coat, poly(50, 42, 70, 42, 75, 84, 48, 84)); hatch(54, 58, 14, 24, 5); stroke(INK, 5, 49, 70, 74, 71); };

  const marching = (c, p) => {
    const bob = Math.abs(Math.sin(p * 2 * Math.PI)) * 2.2;
    leg(c, 60, p + 0.5, 17, 9);
    lean(0.05, 62, 84, () => { g.save(); g.translate(0, -bob); torso(c); const s = Math.sin(p * 4 * Math.PI) * 0.03; lean(s, 74, 62, () => musket(80, 67, 46, 4)); g.restore(); });
    leg(c, 62, p, 17, 10);
    g.save(); g.translate(0, -bob); limb(c.coat, 8, 62, 50, 74, 66, 80, 62); head(c, 65, 30); g.restore();
  };
  const charging = (c, p) => {
    const bob = Math.abs(Math.sin(p * 2 * Math.PI)) * 4;
    leg(c, 58, p + 0.5, 25, 9);
    lean(0.26, 60, 84, () => { g.save(); g.translate(0, -bob); torso(c); g.restore(); });
    leg(c, 60, p, 25, 10);
    g.save(); g.translate(4, -bob); musket(56, 70, 122, 50); limb(c.coat, 8, 72, 50, 74, 68, 88, 61); head(c, 80, 32); g.restore();
  };
  const facing = (c, back, step) => {
    const a = step ? 0 : 7, b = step ? 7 : 0;
    limb(c.legs, 10, 56, 80, 53, 98 - a, 54, 116 - a * 1.5); limb(c.legs, 10, 69, 80, 72, 98 - b, 71, 116 - b * 1.5); stroke(INK, 8, 49, 119 - a * 1.5, 56, 119 - a * 1.5); stroke(INK, 8, 69, 119 - b * 1.5, 76, 119 - b * 1.5);
    lean(step ? 0.035 : -0.035, 63, 84, () => {
      shape(c.coat, poly(46, 43, 80, 43, 78, 84, 48, 84)); hatch(64, 52, 14, 28, 5);
      if (back) shape(c.dark, poly(50, 45, 76, 45, 75, 66, 51, 66)); else stroke('#e8ddc2', 3, 50, 45, 74, 78);
      stroke(INK, 5, 48, 72, 78, 72); limb(c.coat, 8, 47, 48, 42, 66, 47, 74); limb(c.coat, 8, 79, 48, 85, 62, 80, 70); musket(83, 76, 87, 6); head(c, 63, 30, back);
    });
  };
  const legs = (c) => { limb(c.legs, 10, 56, 80, 44, 98, 38, 116); limb(c.legs, 10, 60, 80, 73, 97, 75, 116); boot(37, 117); boot(76, 117); };
  const firing = (c) => { legs(c); lean(0.05, 58, 82, () => { torso(c); musket(56, 48, 125, 42); limb(c.coat, 8, 62, 52, 78, 58, 90, 47); head(c, 66, 31); }); };
  // Loading: the butt on the ground, one hand at the muzzle; then the rammer goes up and down.
  const loading = (c, up) => { legs(c); torso(c); musket(84, 112, 88, 38); if (up) stroke('#d5d5cd', 2.4, 88, 40, 92, 12); limb(c.coat, 8, 62, 51, 76, 60, up ? 91 : 88, up ? 18 : 42); lean(0.16, 62, 40, () => head(c, 64, 30)); };
  const knelt = (c) => { limb(c.legs, 10, 54, 98, 50, 115, 28, 116); limb(c.legs, 10, 60, 97, 80, 95, 80, 116); boot(80, 117); };
  const kneeling = (c, aim) => {
    knelt(c); g.save(); g.translate(-2, 17); torso(c); g.restore();
    if (aim) { musket(54, 66, 123, 58); limb(c.coat, 8, 62, 68, 80, 78, 90, 64); head(c, 65, 48); } else { musket(94, 116, 78, 46); limb(c.coat, 8, 62, 68, 74, 78, 80, 60); lean(0.2, 62, 58, () => head(c, 64, 48)); }
  };
  // A man who is hit is stopped and thrown back, then goes down the way he was thrown.
  const hit = (c) => {
    limb(c.legs, 10, 58, 82, 72, 95, 74, 116); limb(c.legs, 10, 56, 82, 52, 101, 38, 116); boot(75, 117); boot(37, 117);
    lean(-0.42, 58, 84, () => { torso(c); limb(c.coat, 8, 64, 50, 80, 42, 94, 34); limb(c.coat, 8, 56, 50, 42, 40, 36, 26); head(c, 60, 29); }); musket(88, 58, 118, 6);
  };
  const dropping = (c) => {
    limb(c.legs, 10, 66, 104, 86, 88, 100, 113); limb(c.legs, 10, 64, 106, 88, 108, 110, 112); boot(100, 115); boot(108, 114);
    lean(-1.16, 64, 104, () => { g.save(); g.translate(6, 20); torso(c); limb(c.coat, 8, 64, 50, 82, 44, 92, 52); head(c, 60, 29); g.restore(); }); musket(70, 117, 124, 112);
  };
  // A fallen soldier is a quiet shape on the ground, drawn in grey crayon.
  const down = (c) => {
    g.globalAlpha = 0.85; shape('#8d8778', oval(64, 108, 46, 8), 0); g.globalAlpha = 1;
    stroke('#4d463d', 12, 26, 104, 60, 100); stroke(c.dark, 7, 27, 104, 58, 100); shape(c.coat, poly(56, 92, 92, 92, 94, 107, 56, 108), 2.6); shape('#a88a70', oval(101, 99, 7, 7), 2.6);
  };
  const horse = '#7b4a2c', darker = '#5d4632';
  const mounted = (c, p) => {
    const coat = c.kepi ? horse : darker, a = p * 2 * Math.PI, bob = Math.sin(a) * 3;
    for (const [x, d] of [[34, 0], [44, 0.6], [84, 3.1], [93, 3.8]]) { const s = Math.sin(a + d) * 13, up = Math.max(0, Math.cos(a + d)) * 9; limb(coat, 6, x, 82 - bob, x + s * 0.7 + 3, 99 - up * 0.6, x + s, 118 - up); }
    g.save(); g.translate(0, -bob);
    shape(coat, () => { g.moveTo(25, 66); g.quadraticCurveTo(58, 56, 92, 64); g.lineTo(108, 34); g.lineTo(122, 44); g.lineTo(118, 52); g.lineTo(108, 52); g.quadraticCurveTo(104, 78, 94, 87); g.quadraticCurveTo(60, 94, 32, 87); g.closePath(); });
    stroke(INK, 5, 26, 68, 14, 78 - bob, 14 - bob, 96); stroke(INK, 5, 104, 38, 94, 60); hatch(44, 70, 46, 14, 11);
    limb(c.legs, 9, 60, 58, 68, 76, 64, 92); shape(c.coat, poly(50, 28, 69, 28, 72, 62, 50, 62)); hatch(54, 40, 13, 18, 4);
    limb(c.coat, 7, 62, 35, 76, 50, 88, 52); head(c, 60, 17); g.restore();
  };
  const mountedFacing = (c, back, step) => {
    const coat = c.kepi ? horse : darker, s = step ? 5 : 0;
    limb(coat, 7, 54, 84, 53, 118 - s); limb(coat, 7, 74, 84, 75, 113 + s); shape(coat, oval(64, 74, 18, 21));
    if (back) stroke(INK, 7, 64, 66, 65 + s - 2, 104); else shape(coat, poly(55, 42, 73, 42, 71, 74, 64, 82, 57, 74));
    limb(c.legs, 8, 50, 58, 42, 78, 46, 92); limb(c.legs, 8, 78, 58, 86, 78, 82, 92);
    if (!back) shape(c.coat, poly(50, 26, 78, 26, 77, 48, 51, 48)); else shape(c.coat, poly(50, 26, 78, 26, 80, 62, 48, 62));
    head(c, 64, 16, back);
  };
  // A colour bearer, the cloth rolling on its staff. The Confederate flag is left as plain red cloth.
  const colours = (c, p, row) => {
    g.save(); g.translate(8, 52); g.scale(0.6, 0.6); marching(c, p); g.restore();
    stroke(INK, 5, 52, 96, 60, 4); stroke('#b98f54', 2.4, 52, 94, 60, 6);
    const w = (x) => Math.sin(p * 6.283 - x * 0.055) * (x - 58) * 0.13, line = (y0) => [w(78), w(96), w(120)].map((d) => d + y0);
    const cloth = () => { const [a, b, e] = line(0); g.moveTo(61, 6); g.bezierCurveTo(78, 4 + a, 96, 9 + b, 120, 8 + e); g.lineTo(116, 46 + e); g.bezierCurveTo(94, 48 + b, 76, 43 + a, 57, 46); g.closePath(); };
    if (row) { shape('#b23a2c', cloth); return; }
    shape('#efe4cc', cloth); g.save(); g.beginPath(); cloth(); g.clip();
    for (let i = 0; i < 4; i++) { const [a, b, e] = line(11 + i * 11); g.beginPath(); g.moveTo(54, 10 + i * 11); g.bezierCurveTo(76, a - 3, 96, b, 122, e); g.strokeStyle = '#b23a2c'; g.lineWidth = 5; g.stroke(); }
    g.fillStyle = '#2f5788'; g.beginPath(); poly(54, 2, 84, 2 + w(84), 82, 28 + w(82), 54, 28)(); g.fill(); g.restore(); g.beginPath(); cloth(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
  };

  Object.values(COATS).forEach((c, row) => {
    const o = row * MEN, put = (n, fn) => cell(o + n, fn);
    for (let i = 0; i < 8; i++) put(POSE.march + i, () => marching(c, i / 8));
    for (let i = 0; i < 2; i++) { put(POSE.toward + i, () => facing(c, false, i)); put(POSE.away + i, () => facing(c, true, i)); }
    for (let i = 0; i < 4; i++) put(POSE.charge + i, () => charging(c, i / 4));
    put(POSE.fire, () => firing(c)); put(POSE.load, () => loading(c, false)); put(POSE.ram, () => loading(c, true)); put(POSE.kneel, () => kneeling(c, true)); put(POSE.kneelLoad, () => kneeling(c, false));
    put(POSE.hit, () => hit(c)); put(POSE.drop, () => dropping(c)); put(POSE.down, () => down(c));
    const h = MEN * 2 + row * 8; for (let i = 0; i < 4; i++) cell(h + i, () => mounted(c, i / 4)); for (let i = 0; i < 2; i++) { cell(h + 4 + i, () => mountedFacing(c, false, i)); cell(h + 6 + i, () => mountedFacing(c, true, i)); }
    for (let i = 0; i < 4; i++) cell(MEN * 2 + 16 + row * 4 + i, () => colours(c, i / 4, row));
  });
}
