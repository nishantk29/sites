// A site's own art, standing straight on its colour: no card behind it, no frame and no shadow of one. Its card.json gives the
// picture, which is clear wherever there is nothing drawn, and a moving version of it if there is one.
import * as THREE from 'three';
import { mesh, smooth } from './kit.js';

const TALL = 2, FACE = 1024;
export function panel({ art, artDark, motion }) {
  const g = new THREE.Group();
  const ratio = art ? Math.min(1.9, Math.max(0.7, art.width / art.height)) : 1.5, W = TALL * ratio;
  const wide = Math.round(ratio >= 1 ? FACE : FACE * ratio), high = Math.round(wide / ratio);
  const picture = (source) => { const t = new THREE.CanvasTexture(source); t.anisotropy = 8; t.premultiplyAlpha = true; return t; };
  const print = (img) => {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
    canvas.width = wide; canvas.height = high;
    if (img) { const k = Math.min(wide / img.width, high / img.height); c.drawImage(img, (wide - img.width * k) / 2, (high - img.height * k) / 2, img.width * k, img.height * k); }
    return picture(canvas);
  };
  const day = print(art), night = artDark ? print(artDark) : day;
  // The site's own light is in the picture, so the room adds none, and it is laid on the page the way a picture in the page
  // would be: no change of colour on the way, or its soft edges would go grey.
  const paint = new THREE.ShaderMaterial({
    uniforms: { map: { value: day } }, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D map;varying vec2 at;void main(){gl_FragColor=texture2D(map,at);}',
  });
  const face = mesh(new THREE.PlaneGeometry(W, TALL), paint, 0, TALL / 2 + 0.03, 0);
  face.castShadow = face.receiveShadow = false;
  g.add(face);

  // The moving picture draws on a canvas of its own. Only the thing in front of you plays; the rest hold still.
  let show = null, moving = null, rested = false;
  const wear = (t) => { paint.uniforms.map.value = t; };
  const load = (dark) => {
    show?.destroy(); moving?.dispose(); show = moving = null; wear(dark ? night : day);
    if (!motion) return;
    const own = document.createElement('canvas');
    try { show = motion.mount(own, { dark }) ?? null; } catch { show = null; }
    if (!show) return;
    show.size(wide, high, 1);
    moving = picture(own);
  };
  return {
    group: g, height: TALL, flat: true,
    act(t) { g.rotation.y = -0.5 * (1 - smooth(t)); },
    theme: load,
    // The still stays up until start() has a picture to show. A start() that returns false keeps the still.
    async play(on) {
      if (!show) return;
      if (!on) { show.stop(); return; }
      const mine = show;
      rested = false;
      if (await mine.start() !== false && mine === show) wear(moving);
    },
    // called before a frame is drawn: true while there is a new picture to show. One that has played out says so with "done".
    live() { if (!show || rested || paint.uniforms.map.value !== moving) return false; rested = !!show.done; moving.needsUpdate = true; return true; },
  };
}
