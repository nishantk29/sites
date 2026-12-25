// Real glass over the page's own pictures. Safari can blur what is behind an element but cannot bend it, so the pictures the
// site draws itself are handed to WebGL once each and bent here. Words never pass behind it:
// they fade into the page's ground first, so the browser's own blur, slow and different in every browser, is not needed.
// Scrolling only moves them, so nothing is copied then, and nothing is drawn while the page is still.
const shown = (e) => (e.checkVisibility ? e.checkVisibility() : e.offsetParent !== null);
const smooth = (gl) => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;uniform sampler2D pic0,pic1;uniform vec2 size,at0,at1;uniform float dpr,gem,light,solid;uniform vec4 piece;uniform vec4 tint;uniform float round_,caps,net,lens,frame;uniform vec3 metal,tube;
vec3 body(vec2 p,vec4 r){vec2 h=r.zw*.5,q=p-r.xy-h,a=abs(q),s=vec2(q.x<0.?-1.:1.,q.y<0.?-1.:1.);
 if(gem>.5){float x=a.x-h.x,y=a.y-h.y,c=(a.x+a.y-(h.x+h.y-round_))*.7071;if(c>x&&c>y)return vec3(s*.7071,c);return x>y?vec3(s.x,0.,x):vec3(0.,s.y,y);}
 vec2 k=a-h+round_;if(k.x>0.&&k.y>0.){float l=length(k);return vec3(s*k/max(l,.001),l-round_);}return k.x>k.y?vec3(s.x,0.,k.x-round_):vec3(0.,s.y,k.y-round_);}
vec4 look(vec2 p){float a=(p.y-at0.x)/at0.y,b=(p.y-at1.x)/at1.y;if(at0.y>0.&&a>=0.&&a<=1.)return texture2D(pic0,vec2(p.x/size.x,a));if(at1.y>0.&&b>=0.&&b<=1.)return texture2D(pic1,vec2(p.x/size.x,b));return vec4(0.);}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;vec3 b=body(p,piece);vec2 n=b.xy;float d=-b.z;
 if(d<-7.){gl_FragColor=vec4(0.);return;}
 vec2 L=vec2(cos(light),sin(light));float cover=clamp(d*dpr+.5,0.,1.);
 float shade=d<0.?.16*pow(max(0.,1.+d/3.5),2.):0.;
 float slope,edge,shine;
 if(gem>.5){float f1=step(d,6.),f2=step(6.,d)*step(d,10.5);slope=f1*1.+f2*-.62;edge=max(0.,1.-abs(d-6.)*1.3)*.5+max(0.,1.-abs(d-10.5)*1.3)*.32;shine=dot(n,-L)*(f1*.34-f2*.2);}
 else{float t=clamp(1.-d/13.,0.,1.);slope=t*t*1.15;edge=0.;shine=dot(n,-L)*t*t*.34;}
 float rim=pow(max(0.,1.-abs(d-.9)*.9),2.);
 vec2 far=-n*slope*30.;vec4 pic;
 // A reading glass makes what lies under it bigger, evenly across, and sharp to the edge.
 vec2 mid=piece.xy+piece.zw*.5;if(lens>0.)far+=(mid-p)*(1.-1./lens);
 if(lens>0.||slope*slope>.0004){pic.ra=look(p+far*.86).ra;pic.g=look(p+far).g;pic.b=look(p+far*1.16).b;}
 else{pic=vec4(0.);for(int i=0;i<8;i++){float a=float(i)*.785;pic+=min(look(p+vec2(cos(a),sin(a))*(i>3?3.:5.4)),.92);}pic*=.125;}
 float in_=smoothstep(0.,14.,d);float seen=pic.a*(1.-solid),a=mix(tint.a*.42,tint.a,in_);
 // Over ordinary text there is nothing to bend, so the glass is deeper there and the words on it stay clear.
 a=max(mix(mix(.84,.96,in_),a,seen),solid);
 // Where a picture is behind: the bent picture through the tint. Elsewhere: the tint alone.
 vec3 c=mix(tint.rgb*a,mix(pic.rgb/max(pic.a,.01),tint.rgb,a),seen);float al=mix(a,1.,seen);
 float spec=pow(max(dot(n,-L),0.),3.)*rim*.95+pow(max(dot(n,L),0.),4.)*rim*.45+edge*(.35+.65*max(dot(n,-L),0.));
 c=c*(1.+min(shine,0.))+vec3(max(shine,0.))*al*.9+vec3(1.,.99,.97)*spec*.8;al=min(1.,al+spec*.8);
 // A glass tube with a metal cap on each end: both are turned, so the light lies along them in one long band.
 if(caps>0.){float v=(p.y-piece.y)/piece.w,end=min(p.x-piece.x,piece.x+piece.z-p.x),run=.5+.5*sin(light*1.3+p.x*.006);
  float lie=(exp(-pow((v-.2)*9.,2.))*.26+exp(-pow((v-.88)*11.,2.))*.12)*(1.-solid);c=c*(1.-.45*smoothstep(.5,1.,v)*(1.-solid))+vec3(.9,1.,.96)*lie*step(caps,end)*(.55+.45*run);al=min(1.,al+lie*.5);
  if(end<caps){vec3 m=metal*(.26+.95*exp(-pow((v-.26)*4.2,2.))+.28*exp(-pow((v-.86)*7.,2.)));float ring=abs(end-caps+2.5);m*=1.-.5*smoothstep(1.4,0.,ring);m+=metal*.5*smoothstep(1.2,0.,abs(end-caps+4.6))*(1.-v);c=m+vec3(1.,.95,.88)*spec*.5;al=1.;}
  else c*=mix(.55+.45*smoothstep(0.,5.,end-caps),1.,solid);}
 // A small goal: a net set in the glass, and white posts and a bar round three sides of it. The ground is the fourth.
 if(net>0.){vec2 g=abs(fract((p-piece.xy-piece.zw*.5)/net+.5)-.5)*net;float lie=(1.-solid)*smoothstep(3.,7.,d),cord=max(smoothstep(1.1,.35,g.x),smoothstep(1.1,.35,g.y));c+=vec3(.9,1.,.94)*cord*lie*.13;
  float e=min(min(p.x-piece.x,piece.x+piece.z-p.x),p.y-piece.y);if(e<3.6){float v=clamp(e/3.6,0.,1.);c=mix(vec3(.99,1.,.985),vec3(.60,.70,.64),smoothstep(.35,1.,v))+vec3(.08)*spec;al=1.;}else c*=1.-.4*smoothstep(4.,0.,e-3.6);}
 // A neon tube bent round the piece: a clear pipe with the light down its middle, and that light on the glass beside it.
 float lamp=tube.r+tube.g+tube.b;if(lamp>0.){float e=abs(d-5.5),pipe=clamp((2.7-e)*dpr+.5,0.,1.);c+=tube*(exp(-e*.28)*.42)*(1.-solid*.6)*step(0.,d);
  vec3 g=mix(tube*1.1,vec3(1.,.97,.93),smoothstep(1.9,.2,e)*.86);g+=vec3(.5)*exp(-pow((d-4.2)*2.2,2.))*max(dot(n,-L),0.);c=mix(c,g,pipe);al=max(al,pipe);
  gl_FragColor=vec4(c*cover,al*cover)+vec4(tube*.30*exp(d*.42),0.)*(1.-cover);return;}
 // An enamelled ring round it, lit along the top.
 if(frame>0.){float v=d/frame,on=clamp((frame-d)*dpr+.5,0.,1.);vec3 m=metal*(.8+.5*max(0.,-dot(n,L)))+vec3(.62)*exp(-pow((v-.42)*4.2,2.))*pow(max(dot(n,-L),0.),2.);c*=1.-.16*smoothstep(frame+7.,frame,d)*(1.-solid);c=mix(c,m,on);al=max(al,on);}
 gl_FragColor=vec4(c*cover,al*cover)+vec4(0.,0.,0.,shade*(1.-cover));}`;

/**
 * Puts one site's glass on the header's two pieces, the name and the menu button.
 * sources(): the pictures and canvases that can pass under it. under(): the parts of the page that run up beneath it.
 * gem: cut facets, or a rounded tile. tint(scrollY): the glass's colour as [r, g, b, depth], each 0 to 1.
 * caps: metal ends this many pixels wide, in the colour metal, as on a glass fuse. net: a goal, with a net this many pixels a square.
 * tube(): a neon tube round each piece, in this colour.
 * lens: a reading glass that makes what is under it this many times bigger. frame: a ring this many pixels wide, in the colour metal.
 * round may be a pair, one for each piece. metal may be a function, for a colour that changes with light and dark.
 * under() may also give [top, bottom], measured down the page, for a part of something.
 * A source is an element, or [box, picture] where the box shows more than its picture. A canvas sends 'drawn' each time it draws.
 */
export function mountGlass({ sources = () => [], under = () => [], gem = false, round = 9, caps = 0, net = 0, lens = 0, frame = 0, metal = [0.86, 0.5, 0.28], tube = () => [0, 0, 0], tint, height = 84 }) {
  const head = document.querySelector('.nk-top'), pieces = head && [head.querySelector('.nk-top__brand'), head.querySelector('.nk-nav-btn')];
  if (!head || !pieces[1]) return null;
  solidChoice(head.querySelector('.nk-nav'));
  const canvas = document.createElement('canvas'); canvas.className = 'nk-glass'; canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null; gl.attachShader(p, s); }
  gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(p, n), U = Object.fromEntries(['size', 'dpr', 'gem', 'light', 'solid', 'tint', 'round_', 'caps', 'net', 'lens', 'frame', 'metal', 'tube', 'pic0', 'pic1', 'at0', 'at1'].map((n) => [n, u(n)])), Up = u('piece');
  gl.uniform1i(U.pic0, 0); gl.uniform1i(U.pic1, 1);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  head.prepend(canvas); head.classList.add('has-glass');

  const PAD = 34, still = matchMedia('(prefers-reduced-motion: reduce)');
  let W = 0, dpr = 1, k = 1, bands = [], areas = [], spot = [], light = 0.9, overWords = null, drew = '', again = false, stamp = 0, raf = 0, now = tint(0);
  const solid = () => document.documentElement.classList.contains('solid-bars') || matchMedia('(prefers-reduced-transparency: reduce)').matches || matchMedia('(prefers-contrast: more)').matches;

  // Where things are is measured when the layout changes, never while scrolling.
  function measure() {
    W = head.clientWidth; dpr = Math.min(2, devicePixelRatio || 1); k = lens ? Math.min(2, 1400 / W) : Math.min(1, 700 / W);
    const cw = Math.round(W * dpr), ch = Math.round(height * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; gl.viewport(0, 0, cw, ch); }
    const top = head.getBoundingClientRect(), at = pieces.map((e) => { const r = e.getBoundingClientRect(); return [r.left - top.left, r.top - top.top, r.width, r.height]; }).flat();
    spot = [at.slice(0, 4), at.slice(4)]; gl.uniform2f(U.size, W, height); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.gem, gem ? 1 : 0); gl.uniform1f(U.caps, caps); gl.uniform1f(U.net, net); gl.uniform1f(U.lens, lens); gl.uniform1f(U.frame, frame);
    // Pictures that stand side by side are one band; each band is one texture.
    const next = [];
    for (const e of sources()) {
      const box = Array.isArray(e) ? e[0] : e, r = box.getBoundingClientRect(); if (!r.width || !r.height || !shown(box)) continue;
      const s = { box, from: Array.isArray(e) ? e[1] : box, x: r.left, y: r.top + scrollY, w: r.width, h: r.height }, b = next.find((n) => s.y < n.y + n.h - 1 && s.y + s.h > n.y + 1);
      if (b) { const end = Math.max(b.y + b.h, s.y + s.h); b.y = Math.min(b.y, s.y); b.h = end - b.y; b.items.push(s); } else next.push({ y: s.y, h: s.h, items: [s], tex: null });
    }
    // A band whose pictures have only moved down the page keeps its texture.
    const key = (b) => `${W} ${b.h} ${b.items.map((s) => [s.x, s.y - b.y, s.w, s.h]).join()}`;
    for (const b of next) { b.key = key(b); const was = bands.find((o) => o.tex && o.key === b.key && o.items.every((s, i) => s.from === b.items[i].from)); if (was) { b.tex = was.tex; was.tex = null; } }
    for (const b of bands) drop(b); bands = next; stamp++;
    areas = under().filter((e) => Array.isArray(e) || shown(e)).map((e) => { if (Array.isArray(e)) return e; const r = e.getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY]; });
    ask();
  }
  function drop(b) { if (b.tex) gl.deleteTexture(b.tex); b.tex = null; }
  // Pictures are unpacked off the page's own thread, a screen or so before they are needed, so scrolling never waits for one.
  function fetch_(b) {
    if (b.tex || b.busy) return; b.busy = true;
    Promise.all(b.items.map(({ from: e }) => (e.tagName === 'IMG' ? (e.loading === 'lazy' && !e.complete ? new Promise((ok) => { e.addEventListener('load', ok, { once: true }); }) : e.decode()).catch(() => 0) : 0))).then(() => { b.busy = false; if (bands.includes(b)) { upload(b); ask(); } });
  }
  function upload(b) {
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(b.h * k)); const x = c.getContext('2d'); x.scale(k, k);
    for (const { box, from: e, x: left, y, w, h } of b.items) {
      const iw = e.naturalWidth || e.width, ih = e.naturalHeight || e.height; if (!iw || !ih) continue;
      // The same crop as object-fit: cover, held to the picture's foot where a box holds it there.
      const z = e.tagName === 'CANVAS' ? 0 : Math.max(w / iw, h / ih), sw = z ? w / z : iw, sh = z ? h / z : ih, low = box === e ? 0.5 : 1;
      try { x.drawImage(e, (iw - sw) / 2, (ih - sh) * low, sw, sh, left, y - b.y, w, h); } catch { /* not ready yet */ }
    }
    stamp++; b.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, b.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); smooth(gl);
  }
  // The two bands nearest the glass; the rest give their memory back once they are far away.
  function place() {
    let n = 0; const use = [];
    for (const b of bands) {
      const y = b.y - scrollY;
      if (y > innerHeight * 3 || y + b.h < -innerHeight * 3) { drop(b); continue; }
      if (!b.tex && y < innerHeight * 1.5 && y + b.h > -innerHeight) { if (b.items.some((s) => s.from.tagName === 'IMG')) fetch_(b); else if (y < height + PAD && y + b.h > -PAD) upload(b); }
      if (!b.tex || n > 1 || y > height + PAD || y + b.h < -PAD) continue;
      use.push([b, y]); n++;
    }
    n = 0;
    for (const [b, y] of use) {
      gl.activeTexture(n ? gl.TEXTURE1 : gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, b.tex);
      gl.uniform2f(n ? U.at1 : U.at0, y, b.h); n++;
    }
    if (n < 1) gl.uniform2f(U.at0, 0, 0); if (n < 2) gl.uniform2f(U.at1, 0, 0);
    return n;
  }
  // The fade that hides rising words is never laid over a picture, even one that has not drawn itself yet.
  const covers = () => areas.some(([a, b]) => a - scrollY < 40 && b - scrollY > 10);
  // On a phone that is falling behind, one or two frames in between are left to the page.
  let before = 0, slow = 0, left = 0;
  function draw(at) {
    raf = 0; if (!W) return;
    const gap = at - before; before = at; if (gap < 200) slow += ((gap > 21 ? 1 : 0) - slow) * 0.1; if (left > 0) { left--; ask(); return; } left = slow > 0.4 ? 2 : slow > 0.2 ? 1 : 0;
    const flat = solid(), goal = tint(scrollY); let moving = false;
    now = now.map((v, i) => { const g = still.matches ? goal[i] : v + (goal[i] - v) * 0.16; if (Math.abs(g - goal[i]) > 0.004) moving = true; else return goal[i]; return g; });
    const n = place(), words = !covers(); if (words !== overWords) { overWords = words; head.classList.toggle('over-words', words); }
    // The light moves while a picture passes. Over words the glass keeps still, and is not drawn again until something changes.
    const sun = 0.9 + (still.matches ? 0 : Math.sin(scrollY * 0.0045) * 1.1); if (n) { const d = sun - light; light += Math.abs(d) > 0.25 ? d * 0.2 : d; }
    const state = `${n ? scrollY : ''} ${light} ${flat} ${now} ${stamp}`; if (state === drew && !again) { if (moving) ask(); return; }
    // Safari can keep the picture before last on screen when only one frame is drawn, so the last one is drawn twice.
    again = state !== drew; drew = state;
    gl.uniform1f(U.light, light); gl.uniform1f(U.solid, flat ? 1 : 0); gl.uniform4f(U.tint, ...now); gl.uniform3f(U.tube, ...tube()); gl.uniform3f(U.metal, ...(typeof metal === 'function' ? metal() : metal));
    gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST);
    // Only the two pieces and the 8px their shade reaches are worked out, not the empty bar between them.
    for (const [i, q] of spot.entries()) { gl.uniform1f(U.round_, Array.isArray(round) ? round[i] : round); gl.uniform4fv(Up, q); gl.scissor(Math.floor((q[0] - 8) * dpr), Math.floor((height - q[1] - q[3] - 8) * dpr), Math.ceil((q[2] + 16) * dpr), Math.ceil((q[3] + 16) * dpr)); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    if (moving || again) ask();
  }
  function ask() { raf ||= requestAnimationFrame(draw); }
  addEventListener('scroll', ask, { passive: true });
  // A picture that has just drawn itself says so, and the glass over it follows.
  let last = 0, wait2 = 0;
  document.addEventListener('drawn', (e) => {
    const b = bands.find((n) => n.items.some((s) => s.from === e.target)); if (!b) return;
    const y = b.y - scrollY; if (y > height + PAD || y + b.h < -PAD) { drop(b); return; }
    if (performance.now() - last > 60) { last = performance.now(); drop(b); ask(); } else { clearTimeout(wait2); wait2 = setTimeout(() => { drop(b); ask(); }, 90); }
  }, true);
  let wait = 0; const later = () => { clearTimeout(wait); wait = setTimeout(measure, 60); };
  new ResizeObserver(later).observe(document.body); addEventListener('resize', later); addEventListener('load', later);
  // Tabs and late pictures move things without always changing the page's height.
  document.addEventListener('click', later); document.addEventListener('laid', later, true);
  new MutationObserver(ask).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ask);
  document.fonts?.ready.then(later); measure();
  return { ask, measure };
}

export const night = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };

/** A plain choice in the menu for people who want no see-through parts: iPhone Safari does not tell a site about Reduce Transparency. */
export function solidChoice(menu) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'nk-nav__item glass-choice'; b.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"><path d="M4 6h16v12H4z"/><path d="M8 14.5l4-5M12.5 14.5l4-5"/></svg><span></span>';
  const root = document.documentElement, set = (on) => { root.classList.toggle('solid-bars', on); b.lastChild.textContent = on ? 'Glass header' : 'Solid header'; try { localStorage.setItem('solid-bars', on ? '1' : ''); } catch { /* private */ } };
  let was = false; try { was = localStorage.getItem('solid-bars') === '1'; } catch { /* private */ }
  set(was); b.addEventListener('click', () => set(!root.classList.contains('solid-bars'))); menu.querySelector('.nk-top__icon-link').before(b);
}

/** Gives a footer's picture the colour the page ends on, which differs from page to page, so its top can be left clear. */
export function above(canvas, foot) {
  let tone = ''; const clear = /^rgba\(.*, 0\)$|^transparent$/;
  for (let e = [...foot.parentElement.children].findLast((n) => n.offsetHeight && n.compareDocumentPosition(foot) & 4 && !n.contains(foot)); e; e = [...e.children].findLast((n) => n.offsetHeight)) { const c = getComputedStyle(e).backgroundColor; if (!clear.test(c)) tone = c; }
  canvas.style.background = `linear-gradient(${tone || getComputedStyle(document.body).backgroundColor} 50%, transparent 50%)`;
}

/** One full-screen shader over one or two pictures, for the footers. */
export function sheet(canvas, frag, names) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, frag]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null; gl.attachShader(p, s); }
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); smooth(gl);
  const U = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)]));
  return { gl, U, picture: (c) => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c),
    draw() { gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); canvas.dispatchEvent(new Event('drawn')); } };
}
