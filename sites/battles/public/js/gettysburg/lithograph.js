// Gettysburg's art: a hand-coloured lithograph, the kind of print sold in the United States in 1863. The land is a surveyed relief
// with crayon shading; every soldier, tree and puff of smoke is a small ink drawing (paint.js) stood up on it.
import { smooth } from '../engine/timeline.js';
import { HALF, BUILDINGS, TREES, heightAt } from './land.js';
import { hourAt } from './battle.js';
import { SHEET, CELLS, ROWS, DRAW, paintGround, letterGround, paintDrawings } from './paint.js';
import { FLOATS, buildFigures } from './figures.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

// The crayon: a stone's grain that stays the same size on screen however near the camera is. Shared by land and houses.
const CRAYON = `
uniform vec3 sun; uniform vec3 wash; uniform float night;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float grain(vec2 w){ float px=sqrt(length(dFdx(w))*length(dFdy(w)))*1.5; float l=log2(1./px), a=floor(l), f=l-a;
  return mix(noise(w*exp2(a)),noise(w*exp2(a+1.)+17.),f); }
vec3 crayon(vec3 colour, vec3 N, vec2 w, float bare){
  float flatLight=max(sun.y,.2), light=dot(N,sun);
  float dark=(clamp(.12+(flatLight-light)*1.75,0.,.92)+night*.1)*bare;
  float g=grain(w), ink=smoothstep(g-.2,g+.22,dark);
  vec3 c=mix(colour*(1.-.3*smoothstep(.12,.8,dark)),vec3(.17,.14,.12),ink*.42);
  c+=max(light-flatLight,0.)*vec3(.3,.26,.17)*bare;
  return c*wash;
}`;

const LAND_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; uniform mat4 vp; out vec3 vN; out vec3 vW;
void main(){ vN=n; vW=p; gl_Position=vp*vec4(p,1.); }`;
const LAND_FS = `#version 300 es
precision highp float; in vec3 vN; in vec3 vW; uniform sampler2D map; ${CRAYON} out vec4 o;
void main(){ vec3 c=texture(map,vW.xz/${(SHEET * 2).toFixed(1)}+.5).rgb; if(max(abs(vW.x)-72.,abs(vW.z)-70.)>0.){o=vec4(c,1.);return;} // off the map: the dark of the stage
  c*=mix(vec3(.9,.97,.94),vec3(1.1,1.05,.98),smoothstep(.6,4.6,vW.y)); o=vec4(crayon(c,normalize(vN),vW.xz,1.),1.); }`;

const HOUSE_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 face;
layout(location=3) in vec3 at; layout(location=4) in vec3 size; layout(location=5) in float turn; layout(location=6) in vec3 wall; layout(location=7) in vec3 roof;
uniform mat4 vp; out vec3 vN; out vec3 vC; out vec4 vF; out vec3 vW;
void main(){ float c=cos(turn), s=sin(turn); mat3 r=mat3(c,0.,s, 0.,1.,0., -s,0.,c);
  vec3 w=r*(p*size)+at; vN=normalize(r*(n/size)); vC=face.z>.5?roof:wall; vF=face; vW=w; gl_Position=vp*vec4(w,1.); }`;
const HOUSE_FS = `#version 300 es
precision highp float; in vec3 vN; in vec3 vC; in vec4 vF; in vec3 vW; ${CRAYON} out vec4 o;
void main(){ vec2 f=fwidth(vF.xy), e=min(vF.xy,1.-vF.xy)/f; float near=1.-smoothstep(.06,.3,max(f.x,f.y)); vec3 c=crayon(vC,normalize(vN),vW.xz+vW.y,1.);
  if(vF.z<.5&&vF.w>.5){ vec2 q=abs(fract(vF.xy*vec2(4.,2.))-.5); if(q.x<.16&&q.y<.26) c=mix(c,mix(vec3(.2,.17,.15),vec3(1.,.8,.4),night),.75*near); }
  float line=1.-smoothstep(.7,1.9,min(e.x,e.y)); o=vec4(mix(c,vec3(.15,.12,.1)*wash,line*(.3+.55*near)),1.); }`;

// Drawings: one quad each, turned to the camera, or lying on the ground when `lie` is 1.
const DRAWING_VS = `#version 300 es
layout(location=0) in vec2 q; layout(location=1) in vec4 at; layout(location=2) in vec4 look; layout(location=3) in vec4 tint;
uniform mat4 vp; uniform vec3 right; uniform vec3 up; uniform vec3 eye; uniform float lie; uniform float pull; out vec2 uv; out vec4 vT;
void main(){ float w=at.w*look.y, h=at.w*look.z; vec3 a=lie>.5?vec3(1.,0.,0.):right, b=lie>.5?vec3(0.,0.,-1.):up;
  vec3 p=at.xyz+a*(q.x-.5)*w+b*(lie>.5?q.y-.5:q.y-look.w)*h;
  vec2 c=vec2(mod(look.x,${CELLS}.),floor(look.x/${CELLS}.)); uv=(c+vec2(q.x,1.-q.y))/vec2(${CELLS}.,${ROWS}.); vT=tint;
  gl_Position=vp*vec4(p,1.); vec4 near=vp*vec4(p+normalize(eye-p)*pull,1.); gl_Position.z=near.z/near.w*gl_Position.w; }`;
const DRAWING_FS = `#version 300 es
precision highp float; in vec2 uv; in vec4 vT; uniform sampler2D map; uniform vec3 wash; uniform float cut; out vec4 o;
void main(){ vec4 c=texture(map,uv); if(cut>.5){ float a=(c.a-.45)/max(fwidth(c.a),.0001)+.5; if(a<=0.) discard; o=vec4(c.rgb/max(c.a,.01)*vT.rgb*wash,clamp(a,0.,1.)); }
  else o=vec4(c.rgb*vT.rgb*wash*vT.a,c.a*vT.a); }`;

function houseMesh() {
  const v = [], quad = (pts, n, roof, windows) => { const f = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) v.push(...pts[i], ...n, ...f[i], roof, windows); };
  const h = 0.5, e = 0.6;
  quad([[-h, 0, h], [h, 0, h], [h, e, h], [-h, e, h]], [0, 0, 1], 0, 1); quad([[h, 0, -h], [-h, 0, -h], [-h, e, -h], [h, e, -h]], [0, 0, -1], 0, 1);
  quad([[h, 0, h], [h, 0, -h], [h, e, -h], [h, e, h]], [1, 0, 0], 0, 1); quad([[-h, 0, -h], [-h, 0, h], [-h, e, h], [-h, e, -h]], [-1, 0, 0], 0, 1);
  quad([[-h, e, h], [h, e, h], [h, 1, 0], [-h, 1, 0]], [0, 0.78, 0.62], 1, 0); quad([[h, e, -h], [-h, e, -h], [-h, 1, 0], [h, 1, 0]], [0, 0.78, -0.62], 1, 0);
  quad([[h, e, h], [h, e, -h], [h, 1, 0], [h, 1, 0]], [1, 0, 0], 0, 0); quad([[-h, e, -h], [-h, e, h], [-h, 1, 0], [-h, 1, 0]], [-1, 0, 0], 0, 0);
  return new Float32Array(v);
}

function landMesh() {
  const nx = 193, nz = 189, v = [], ix = [], e = 0.5;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = -HALF.x + (i / (nx - 1)) * HALF.x * 2, z = -HALF.z + (j / (nz - 1)) * HALF.z * 2;
    const gx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), gz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz);
    v.push(x, heightAt(x, z), z, -gx / l, 1 / l, -gz / l);
    if (i < nx - 1 && j < nz - 1) { const k = j * nx + i; ix.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
  }
  // Four strips round the map, as dark as the stage, to carry the word North.
  for (const [x0, z0, x1, z1] of [[-SHEET, -SHEET, SHEET, -HALF.z], [-SHEET, HALF.z, SHEET, SHEET], [-SHEET, -HALF.z, -HALF.x, HALF.z], [HALF.x, -HALF.z, SHEET, HALF.z]]) {
    const k = v.length / 6;
    for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]]) v.push(x, 0, z, 0, 1, 0);
    ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  return { v: new Float32Array(v), ix: new Uint32Array(ix) };
}

// Sun, colour of the light and depth of night at an hour of the day.
export function lightAt(hour) {
  const turn = ((hour - 12) * 13 * Math.PI) / 180, day = smooth(Math.min(1, Math.max(0, hour < 12 ? (hour - 3.8) / 2 : (20.8 - hour) / 1.8)));
  const height = 0.5 + 0.32 * Math.max(0, Math.cos(((hour - 12) / 16) * Math.PI));
  const low = Math.sqrt(1 - height * height), x = -Math.sin(turn) * low, z = Math.cos(turn) * low;
  const moon = [-0.5, 0.66, 0.56], sun = [x, height, z].map((s, i) => moon[i] + (s - moon[i]) * day), l = Math.hypot(...sun);
  const warm = smooth(Math.min(1, Math.max(0, hour > 12 ? (hour - 16.5) / 3 : (8 - hour) / 3)));
  const noon = [1, 1, 1], gold = [1.02, 0.91, 0.76], dark = [0.45, 0.53, 0.68];
  return { sun: sun.map((s) => s / l), wash: noon.map((n, i) => { const lit = n + (gold[i] - n) * warm; return dark[i] + (lit - dark[i]) * day; }), night: 1 - day };
}

export function create(canvas, army) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const at = {}; for (const n of ['vp', 'sun', 'wash', 'night', 'map', 'right', 'up', 'eye', 'lie', 'pull', 'cut']) at[n] = gl.getUniformLocation(p, n);
    return { p, at };
  };
  const land = program(LAND_VS, LAND_FS), house = program(HOUSE_VS, HOUSE_FS), drawing = program(DRAWING_VS, DRAWING_FS);
  const buffer = (data, target = gl.ARRAY_BUFFER, usage = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, usage); return b; };
  const attrs = (stride, list, each = 0) => { let off = 0; for (const [i, n] of list) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4); gl.vertexAttribDivisor(i, each); off += n; } };
  const texture = (image) => {
    const t = gl.createTexture(), sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return t;
  };

  const mesh = landMesh(), landVao = gl.createVertexArray();
  gl.bindVertexArray(landVao); buffer(mesh.v); attrs(6, [[0, 3], [1, 3]]); buffer(mesh.ix, gl.ELEMENT_ARRAY_BUFFER);

  const walls = houseMesh(), houseVao = gl.createVertexArray(), homes = [];
  for (const [x, z, w, d, h, turn, wall, roof, cupola] of BUILDINGS) {
    const y = heightAt(x, z) - 0.08, a = (turn * Math.PI) / 180;
    homes.push(x, y, z, w, h, d, a, ...rgb(wall), ...rgb(roof));
    if (cupola) homes.push(x, y + h * 0.85, z, 0.5, 1, 0.5, a, ...rgb('#efe6d2'), ...rgb(roof));
  }
  gl.bindVertexArray(houseVao); buffer(walls); attrs(10, [[0, 3], [1, 3], [2, 4]]); buffer(new Float32Array(homes)); attrs(13, [[3, 3], [4, 3], [5, 1], [6, 3], [7, 3]], 1);

  const quad = buffer(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
  const drawings = (data, usage) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); attrs(2, [[0, 2]]);
    const buf = buffer(data, gl.ARRAY_BUFFER, usage); attrs(FLOATS, [[1, 4], [2, 4], [3, 4]], 1);
    return { vao, buf };
  };
  const figures = buildFigures(army);
  const wood = new Float32Array(TREES.length * FLOATS);
  TREES.forEach(([x, z, s, kind], i) => { const tone = 0.9 + ((i * 7) % 11) / 50; wood.set([x, heightAt(x, z), z, s * 1.15, DRAW.tree + kind, i % 2 ? 1 : -1, 1, 0.04, tone, tone, tone, 1], i * FLOATS); });
  const trees = drawings(wood, gl.STATIC_DRAW), troops = drawings(figures.troops, gl.DYNAMIC_DRAW), dabs = drawings(figures.dabs, gl.DYNAMIC_DRAW), smoke = drawings(figures.smoke, gl.DYNAMIC_DRAW);

  const small = Math.min(screen.width, screen.height) < 700 || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096;
  const ground = paintGround(small ? 2048 : 4096);
  let map = texture(ground);
  const sheet = texture(paintDrawings(128));
  const letter = () => { letterGround(ground); gl.deleteTexture(map); map = texture(ground); ground.width = ground.height = 1; scene.onchange?.(); };
  Promise.all([document.fonts.load('700 40px Besley'), document.fonts.load('italic 600 40px Besley')]).then(letter, letter);

  const light = (prog, { sun, wash, night }) => { gl.uniform3fv(prog.at.sun, sun); gl.uniform3fv(prog.at.wash, wash); gl.uniform1f(prog.at.night, night); };
  const send = ({ vao, buf }, data, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * FLOATS); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); };

  const scene = {
    draw({ t, clock, viewProj, eye, cam }) {
      const now = lightAt(hourAt(t).hour);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.2, 0.17, 0.145, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE0);

      gl.useProgram(land.p); gl.uniformMatrix4fv(land.at.vp, false, viewProj); light(land, now); gl.bindTexture(gl.TEXTURE_2D, map);
      gl.bindVertexArray(landVao); gl.drawElements(gl.TRIANGLES, mesh.ix.length, gl.UNSIGNED_INT, 0);
      gl.useProgram(house.p); gl.uniformMatrix4fv(house.at.vp, false, viewProj); light(house, now);
      gl.bindVertexArray(houseVao); gl.drawArraysInstanced(gl.TRIANGLES, 0, walls.length / 10, homes.length / 13);

      // Drawings lean back towards the camera as it climbs, so they never shrink to a line.
      const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), tip = Math.min(1.2, cam.pitch * 0.85);
      gl.useProgram(drawing.p); gl.uniformMatrix4fv(drawing.at.vp, false, viewProj); gl.uniform3fv(drawing.at.eye, eye); gl.uniform3fv(drawing.at.wash, now.wash);
      gl.uniform3f(drawing.at.right, cy, 0, -sy); gl.uniform3f(drawing.at.up, -sy * Math.sin(tip), Math.cos(tip), -cy * Math.sin(tip));
      gl.bindTexture(gl.TEXTURE_2D, sheet);
      const puffs = figures.fire(t, eye), [men, marks] = figures.men(t, clock, cam.yaw);

      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.uniform1f(drawing.at.lie, 1); gl.uniform1f(drawing.at.pull, 0.5); gl.uniform1f(drawing.at.cut, 0); send(dabs, figures.dabs, marks);
      gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.uniform1f(drawing.at.lie, 0); gl.uniform1f(drawing.at.cut, 1);
      gl.uniform1f(drawing.at.pull, 0.6); gl.bindVertexArray(trees.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, TREES.length);
      gl.uniform1f(drawing.at.pull, 3); // soldiers in a wood show in front of the trees nearest them
      send(troops, figures.troops, men);
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.BLEND); gl.depthMask(false);
      gl.uniform1f(drawing.at.cut, 0); send(smoke, figures.smoke, puffs);
      gl.depthMask(true); gl.disable(gl.BLEND);
    },
  };
  return scene;
}
