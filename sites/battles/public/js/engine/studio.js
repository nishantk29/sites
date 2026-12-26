// The workshop behind the battles seen from among the men: it carves parts when they are first wanted, keeps a list of where each
// is to be drawn, leaves out whatever cannot be seen, and lays the picture on a canvas of three layers (its colours, which way
// each surface faces, how far off it is) before the last program goes round the shapes with a pen. A battle's own files say what
// to carve, who stands where and how to paint it.
import { FIGURE } from './bones.js';
import { PIN } from './anatomy.js';
import { room } from './room.js';

// Four carvings of everything: for the few beside the reader, for those behind them, for a crowd, for a crowd far off.
export const GRAINS = [1, 0.6, 0.36, 0.2];
const TALL = [250, 120, 42]; // how tall a man must be on the screen, in points, for each of the first three
export const PROP = 12; // numbers for each thing that does not breathe: place, size, turn, lean, phase, height, a colour, one spare
const NONE = [1, 1, 1], BODY = [3, 3, 4], THING = [3, 3, 3, 1];
export const grainFor = (tall) => (tall > TALL[0] ? 0 : tall > TALL[1] ? 1 : tall > TALL[2] ? 2 : 3);

/** The same corners, each kept once, with a list of which three make each side: the card then bends every corner only once. */
function woven(mesh, per) {
  const { v, count } = mesh, bits = new Uint32Array(v.buffer, v.byteOffset, count * per), size = 1 << Math.ceil(Math.log2(count * 2 + 2)), slots = new Int32Array(size).fill(-1), index = new Uint16Array(count), out = new Float32Array(count * per); let n = 0;
  const kept = new Uint32Array(out.buffer);
  for (let i = 0; i < count; i++) {
    let h = 2166136261; for (let k = 0; k < per; k++) h = Math.imul(h ^ bits[i * per + k], 16777619) ^ (h >>> 13);
    let s = (h >>> 0) & (size - 1);
    for (;; s = (s + 1) & (size - 1)) {
      const at = slots[s]; if (at < 0) { slots[s] = n; kept.set(bits.subarray(i * per, i * per + per), n * per); index[i] = n++; break; }
      let same = true; for (let k = 0; k < per && same; k++) same = kept[at * per + k] === bits[i * per + k];
      if (same) { index[i] = at; break; }
    }
  }
  return { v: out.subarray(0, n * per), index, count };
}

/** `carve(name, fine)` and `carved` (every name) make the people, `shape(name, near)` the things. Nothing without WebGL 2. */
export function studio(canvas, { carve, carved, shape }) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const at = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); at[n] = gl.getUniformLocation(p, n); }
    return { p, at };
  };

  // ---- Surfaces ----
  const small = Math.min(screen.width, screen.height) < 700, sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  const texture = (filter, wrap = gl.CLAMP_TO_EDGE) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? filter : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return t;
  };
  const painted = (board, one, wrap) => {
    const t = texture(gl.LINEAR_MIPMAP_LINEAR, wrap);
    gl.texImage2D(gl.TEXTURE_2D, 0, one ? gl.R8 : gl.RGBA, one ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, board); gl.generateMipmap(gl.TEXTURE_2D); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    board.width = board.height = 0; return t; // hand the memory back once the picture is on the card
  };

  // ---- Shapes ----
  const buffer = (kind, data) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); return b; };
  const load = (mesh, per) => { const w = woven(mesh, per); gl.bindVertexArray(null); return { corners: buffer(gl.ARRAY_BUFFER, w.v), index: buffer(gl.ELEMENT_ARRAY_BUFFER, w.index), count: w.count }; };
  // One shape and one list of where to draw it. `layout` gives the numbers of each corner, then of each copy.
  const dress = (mesh, layout, list, each) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, mesh.corners);
    let at = 0, o = 0; for (const n of layout) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at++, n, gl.FLOAT, false, PIN * 4, o * 4); o += n; }
    gl.bindBuffer(gl.ARRAY_BUFFER, list); for (let i = 0; i < each / 4; i++) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, each * 4, i * 16); gl.vertexAttribDivisor(at++, 1); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.index); gl.bindVertexArray(null);
    return vao;
  };
  const quad = (list) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buffer(gl.ARRAY_BUFFER, new Float32Array(list)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); return vao; };
  // The parts of the people, carved when they are first wanted, one a frame, and the rest in idle moments. Until a fine one is ready a
  // plain one stands in. A part is listed once for each `rig`: which skeleton bends it (a man afoot, a horse and rider, and so on).
  const meshes = new Map(), bins = new Map(), soon = new Map(), later = [];
  const part = (name, g) => meshes.get(name)?.[g];
  const cut = (name, g) => { const all = meshes.get(name) ?? []; if (!all[g]) { all[g] = load(carve(name, GRAINS[g]), PIN); meshes.set(name, all); } return all[g]; };
  const shelves = [new Map(), new Map(), new Map(), new Map()]; // the same bins by rig and name: asked for thousands of times a frame
  const bin = (name, rig) => {
    let b = shelves[rig].get(name); if (b) return b; const key = name + '+'.repeat(rig);
    cut(name, 3); b = { name, rig, lists: [...GRAINS, ...GRAINS].map(() => ({ data: new Float32Array(FIGURE * 16), n: 0, buffer: gl.createBuffer(), vaos: [] })) }; bins.set(key, b); shelves[rig].set(name, b);
    return b;
  };
  const vaoOf = (b, list, g) => (list.vaos[g] ??= dress(part(b.name, g), BODY, list.buffer, FIGURE));
  // What the picture is waiting for comes first, then the things of the pictures to come, then the rest. On a device with no idle
  // moments one of them is still made now and then.
  const quiet = globalThis.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 250 }) : (f) => setTimeout(f, 40);
  const waited = () => { for (const [key, w] of soon) { soon.delete(key); if (!part(...w)) return w; } return null; }, rest = () => { while (later.length) { const w = later.pop(); if (!part(...w)) return w; } return null; };
  let busy = false, first = true, coming = null;
  const foretold = () => { // makes the next thing to come, or looks for one for a moment; false when there are no more
    const till = performance.now() + 4; while (coming) { const { value, done } = coming.next(); if (done) coming = null; else if (value && !things[value]) { make(value); return true; } else if (performance.now() > till) return true; } return false;
  };
  const ahead = (idle) => {
    busy = false; if (gl.isContextLost()) return; let shown = false;
    do { let w = waited(); if (!w && foretold()) continue; w ??= rest(); if (!w) break; cut(...w); shown ||= [0, 1, 2].some((r) => bins.has(w[0] + '+'.repeat(r))); } while (idle?.timeRemaining?.() > 7);
    if (shown) self.onchange?.(); more();
  };
  const more = () => { if (!busy && (soon.size || coming || later.length)) { busy = true; quiet(ahead); } };
  /** One more figure's part, at this grain. `one` holds the figure's numbers; `shades` is false for a part whose shadow nobody would miss. */
  const send = (name, rig, g, one, shades = true) => {
    const list = bin(name, rig).lists[shades ? g : g + GRAINS.length]; if ((list.n + 1) * FIGURE > list.data.length) { const d = new Float32Array(list.data.length * 2); d.set(list.data); list.data = d; }
    list.data.set(one, list.n++ * FIGURE);
  };

  // Things that do not breathe: two carvings of each, near and far. The far one is known by a `-` after its name.
  const things = {}, make = (key) => (things[key] ??= { mesh: load(shape(key.replace('-', ''), !key.endsWith('-')), PIN), key, data: new Float32Array(PROP * 16), n: 0, buffer: gl.createBuffer(), vao: null });
  /** Which things are coming, in order (engine/ahead.js finds them out). They are made in idle moments; one that comes sooner is made on the spot. */
  const expect = (keys) => { coming = keys; };
  const put = (name, x, y, z, size, turn = 0, lean = 0, phase = 0, tall = 1, tint = NONE, spare = 0, nearly = true) => {
    const b = make(nearly ? name : name + '-'); if ((b.n + 1) * PROP > b.data.length) { const d = new Float32Array(b.data.length * 2); d.set(b.data); b.data = d; }
    const d = b.data; let o = b.n++ * PROP; d[o++] = x; d[o++] = y; d[o++] = z; d[o++] = size; d[o++] = turn; d[o++] = lean; d[o++] = phase; d[o++] = tall; d[o++] = tint[0]; d[o++] = tint[1]; d[o++] = tint[2]; d[o] = spare;
  };

  // How near a thing is, if it can reach the picture at all: whatever is off to one side is never sent to the card.
  let view = null, wideness = 1;
  const near = (x, y, z, room) => {
    const m = view, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < 1) return 0;
    const r = room * 3.8 + 0.4; // the lens: one unit at distance w covers about 3.5 / w of half the picture's height
    return Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]) < w + r * wideness && Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13]) < w + r ? w : 0;
  };

  // ---- The canvas the picture is laid down on before the ink ----
  const colour = texture(gl.LINEAR), form = texture(gl.LINEAR), depth = texture(gl.NEAREST), target = gl.createFramebuffer(), whole = quad([-1, -1, 3, -1, -1, 3]);
  let tw = 0, th = 0, unit = 1, share = 1, slow = 0, before = 0, least = 0.5, full = [];
  // Drawn at the screen's own size, and at less on a device that cannot keep up.
  function pace() { const now = performance.now(), gap = now - before; before = now; slow = gap > 40 && gap < 1500 ? slow + Math.min(gap, 200) : Math.max(0, slow - 80); if (slow > 1200) { share = Math.max(least, share - 0.25); slow = 0; } }
  function size() {
    const point = canvas.width / Math.max(1, room(canvas).wide), over = point < 1.5 ? 1.5 : 1, boost = over * share; least = Math.min(1, Math.max(0.5, 1 / (point * over))); // never less than one dot for each screen point
    const w = Math.round(canvas.width * boost), h = Math.round(canvas.height * boost); if (w === tw && h === th) return; tw = w; th = h; unit = point * boost;
    for (const t of [colour, form]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }
    gl.bindTexture(gl.TEXTURE_2D, depth); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH24_STENCIL8, w, h, 0, gl.DEPTH_STENCIL, gl.UNSIGNED_INT_24_8, null); gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colour, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, form, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.TEXTURE_2D, depth, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  }
  const bind = (n, t, where) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(where, n); };
  const ray = (at, i, k, name) => { const v = [k[i], k[i + 4], k[i + 8]], q = i === 3 ? 1 : v[0] ** 2 + v[1] ** 2 + v[2] ** 2; gl.uniform3f(at[name], v[0] / q, v[1] / q, v[2] / q); };

  // ---- One frame, in this order ----
  /** Clears the lists. Everyone and everything is then sent with send() and put(). */
  function start(viewProj) {
    view = viewProj; wideness = canvas.height / canvas.width; pace(); size();
    for (const b of bins.values()) for (const l of b.lists) l.n = 0; for (const k in things) things[k].n = 0;
  }
  /** Lays down the sky. `tell` hands a program what all of them need to know. */
  function lay(sky, tell) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, tw, th); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true); gl.stencilMask(255);
    gl.clearBufferfv(gl.COLOR, 0, [0.6, 0.7, 0.8, 0]); gl.clearBufferfv(gl.COLOR, 1, [0.5, 0.5, 0, 0]); gl.clearBufferfi(gl.DEPTH_STENCIL, 0, 1, 0);
    gl.useProgram(sky.p); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); tell(sky.at); ray(sky.at, 0, view, 'uRayX'); ray(sky.at, 1, view, 'uRayY'); ray(sky.at, 3, view, 'uRayZ'); gl.bindVertexArray(whole); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  }
  /** What is drawn many times goes to the card. */
  function hand() {
    const give = (b, data) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); }; full = [];
    for (const b of bins.values()) b.lists.forEach((l, i) => { if (!l.n) return; give(l.buffer, l.data.subarray(0, l.n * FIGURE)); const g = i % GRAINS.length; let use = g; while (use < 3 && !part(b.name, use)) use++; if (use > g) soon.set(b.name + g, [b.name, g]); full.push([b, l, use, i < GRAINS.length]); });
    for (const k in things) { const b = things[k]; if (b.n) { give(b.buffer, b.data.subarray(0, b.n * PROP)); b.vao ??= dress(b.mesh, THING, b.buffer, PROP); } }
  }
  /** Everyone, one skeleton after another. `flat` is 1 for their shadows, which use the plainest carving. */
  const everyone = (rigs, flat, weight) => rigs.forEach((q, rig) => { gl.useProgram(q.p); gl.uniform1f(q.at.uFlat, flat); if (!flat) gl.uniform1f(q.at.uWeight, weight); for (const [b, l, g, shades] of full) if (b.rig === rig && (shades || !flat)) { const use = flat ? 3 : g; gl.bindVertexArray(vaoOf(b, l, use)); gl.drawElementsInstanced(gl.TRIANGLES, part(b.name, use).count, gl.UNSIGNED_SHORT, 0, l.n); } });
  /** Every thing. `weights` says how strongly each is outlined, `unshaded` which throw no shadow, `only` which of them are wanted now. */
  const everything = (prop, flat, weights, unshaded, only) => { gl.useProgram(prop.p); gl.uniform1f(prop.at.uFlat, flat); for (const k in things) { const b = things[k]; if (!b.n || (flat && unshaded.has(k)) || (only && !only(k.replace('-', ''), !k.endsWith('-')))) continue; if (!flat) gl.uniform1f(prop.at.uWeight, weights[k.replace('-', '')] ?? 0.75); gl.bindVertexArray(b.vao); gl.drawElementsInstanced(gl.TRIANGLES, b.mesh.count, gl.UNSIGNED_SHORT, 0, b.n); } };
  /** Shadows are drawn inside this: each spot is darkened once, however many shadows cross it. */
  function shadows(f) {
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -40);
    f(); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true);
  }
  /** The last hand: the pen goes round the shapes and the picture is shown. Then the carving goes on for the next one. */
  function finish(ink, also) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); pen(ink, also);
    if (first) { first = false; for (const g of [0, 1, 2]) for (const name of carved) later.push([name, g]); }
    more();
  }
  /** Keeps the finished picture of the last frame in a texture, for a battle that passes from one picture to the next. Call it before start(). */
  let old = null, sheet = null;
  function keep(ink, also) {
    if (!tw) return null; old ??= texture(gl.LINEAR); sheet ??= gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, old); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sheet); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, old, 0); gl.viewport(0, 0, tw, th); pen(ink, also); return old;
  }
  function pen(ink, also) {
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(ink.p); bind(0, colour, ink.at.uColour); bind(1, form, ink.at.uForm); bind(2, depth, ink.at.uDepth);
    gl.uniform2f(ink.at.uPx, 1 / tw, 1 / th); gl.uniform1f(ink.at.uUnit, unit); also?.(ink.at); gl.bindVertexArray(whole); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
  }
  const self = { gl, small, program, texture, form, painted, buffer, quad, bind, send, put, near, expect, start, lay, hand, everyone, everything, shadows, finish, keep, tall: () => th, onchange: null };
  return self;
}
