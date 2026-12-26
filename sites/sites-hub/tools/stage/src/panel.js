// A site's own art, standing straight on its colour: no card behind it, no frame and no shadow of one. Its card.json gives the
// picture, which is clear wherever there is nothing drawn, and a moving version of it if there is one.
import * as THREE from 'three';
import { mesh, smooth } from './kit.js';

const TALL = 2, FACE = 1024;
export function panel({ width = 3, height = 2, art = async () => null, motion }) {
  const g = new THREE.Group();
  const natural = Math.min(1.9, Math.max(0.7, width / height));
  let ratio = natural, wide, high; // `shape` can make it taller, where the page has the room
  const picture = (source) => { const t = new THREE.CanvasTexture(source); t.anisotropy = 8; t.premultiplyAlpha = true; return t; };
  const print = (img) => {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
    wide = Math.round(ratio >= 1 ? FACE : FACE * ratio); high = Math.round(wide / ratio);
    canvas.width = wide; canvas.height = high;
    if (img) { const k = Math.min(wide / img.width, high / img.height); c.drawImage(img, (wide - img.width * k) / 2, (high - img.height * k) / 2, img.width * k, img.height * k); }
    return picture(canvas);
  };
  let image = null, still = print(null); // `hang` brings the still, by day or by night, when its turn comes
  // The site's own light is in the picture, so the room adds none, and it is laid on the page the way a picture in the page
  // would be: no change of colour on the way, or its soft edges would go grey.
  const paint = new THREE.ShaderMaterial({
    uniforms: { map: { value: still } }, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D map;varying vec2 at;void main(){gl_FragColor=texture2D(map,at);}',
  });
  const face = mesh(new THREE.PlaneGeometry(TALL, TALL), paint, 0, TALL / 2 + 0.03, 0);
  face.castShadow = face.receiveShadow = false;
  face.scale.x = ratio;
  g.add(face);

  // The moving picture draws on a canvas of its own. Only the thing in front of you plays; the rest hold still.
  // It is made as many pixels wide as it will be seen (`fit`), so it is never stretched or shrunk, which would blur it.
  let show = null, moving = null, rested = false, night_ = false, want = [FACE, 1], made = 0, madeAt = 0;
  const wear = (t) => { paint.uniforms.map.value = t; };
  const load = (dark) => {
    show?.destroy(); moving?.dispose(); show = moving = null; made = 0; night_ = dark; wear(still);
    if (!motion) return;
    const own = document.createElement('canvas');
    try { show = motion.mount(own, { dark }) ?? null; } catch { show = null; }
    if (show) show.canvas = own;
  };
  const size = () => {
    if (made) return false;
    const [pixels, dense] = want;
    made = pixels; madeAt = ratio; show.size(pixels / dense, pixels / ratio / dense, dense);
    moving = picture(show.canvas); moving.generateMipmaps = false; moving.minFilter = THREE.LinearFilter;
    return true;
  };
  const reprint = () => { const old = still, worn = paint.uniforms.map.value === old; still = print(image); if (worn) wear(still); old.dispose(); };
  return {
    // Fetches the still for day or night and puts it up. The one before stays until then.
    async hang(dark) { const next = await art(dark); if (next && next !== image) { image = next; reprint(); } },
    group: g, height: TALL, flat: true,
    // A moving picture is drawn to whatever shape the page has room for, never wider than its own; the still keeps its shape inside that.
    // One that only looks right at its own shape says `fixed`. Returns the width it now stands at.
    shape(want) {
      const next = motion && !motion.fixed ? Math.min(natural, Math.max(0.88, want)) : natural;
      if (Math.abs(next - ratio) > 0.01) {
        ratio = next; face.scale.x = ratio;
        reprint();
      }
      return TALL * ratio;
    },
    act(t) { g.rotation.y = -0.5 * (1 - smooth(t)); },
    theme(dark) { load(dark); },
    // The still stays up until start() has a picture to show. A start() that returns false keeps the still.
    fit(pixels, dense) { want = [Math.round(pixels), dense]; },
    // Builds the moving picture before its turn. True if there was something to do.
    ready() { if (!show || !size()) return false; show.make?.(); return true; },
    async play(on) {
      if (!on) { show?.stop(); return; }
      if (made && Math.abs(made / want[0] - 1) + Math.abs(madeAt / ratio - 1) > 0.04) load(night_); // the window changed size
      if (!show) return;
      size();
      const mine = show;
      rested = false;
      if (await mine.start() !== false && mine === show) wear(moving);
    },
    // called before a frame is drawn: true while there is a new picture to show. One that has played out says so with "done".
    live() { if (!show || rested || paint.uniforms.map.value !== moving) return false; rested = !!show.done; moving.needsUpdate = true; return true; },
  };
}
