// A very small WebGL2 renderer that draws one thing: many bevelled stone tiles, lit by a low sun that casts shadows.
// No library.
// Each tile is 11 numbers: x, y, z, width, height, depth, turn (radians), red, green, blue, kind (1 = water).
export const STRIDE = 11;

const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
layout(location=2) in vec3 at; layout(location=3) in vec3 size; layout(location=4) in float turn;
layout(location=5) in vec3 col; layout(location=6) in float kind;
uniform mat4 vp; uniform float time;
out vec3 vN; out vec3 vC; out vec3 vW; out float vK;
void main(){
  float c=cos(turn), s=sin(turn);
  mat3 r=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  vec3 q=p*size; vec3 w=r*q+at;
  vec3 colour=col;
  if(kind>0.5){ float wave=sin(at.z*.55-time*1.7+sin(at.x*.9)*1.3);
    w.y+=wave*.12*step(.001,p.y); colour*=1.+.22*smoothstep(.55,1.,wave); }
  vN=normalize(r*(n/size)); vC=colour; vW=w; vK=step(.5,kind); gl_Position=vp*vec4(w,1.);
}`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vN; in vec3 vC; in vec3 vW; in float vK;
uniform vec3 sun; uniform vec3 eye; uniform float dusk; uniform mat4 lvp; uniform sampler2DShadow shade; uniform vec2 res;
out vec4 o;
float lightAt(vec3 w, float slope){
  vec4 q=lvp*vec4(w,1.); vec3 uv=q.xyz*.5+.5;
  if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) return 1.;
  float bias=.0012+.004*slope, t=1./2048., sum=0.;
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) sum+=texture(shade, vec3(uv.xy+vec2(float(i),float(j))*t*1.3, uv.z-bias));
  return sum/9.;
}
void main(){
  vec3 N=normalize(vN), V=normalize(eye-vW), H=normalize(sun+V);
  float nl=dot(N,sun), d=max(nl,0.);
  float lit=d*lightAt(vW+N*.06, 1.-d);
  // Every stone is a little different: a speck of grain, and its own faint tint.
  float grain=fract(sin(dot(floor(vW.xz*7.),vec2(12.9898,78.233)))*43758.5453);
  vec3 c=vC*(0.92+0.13*grain);
  // Low sun: warm where it lands, cool and dim in shadow. Dusk lowers and reddens it.
  vec3 key=mix(vec3(1.02,.90,.70), vec3(1.10,.62,.36), dusk);
  vec3 fill=mix(vec3(.40,.43,.52), vec3(.30,.29,.40), dusk);
  float sky=.5+.5*N.y;
  float gloss=mix(.30, .95, vK);
  vec3 col=c*(fill*(.55+.45*sky)+key*lit)+key*pow(max(dot(N,H),0.),mix(48.,120.,vK))*gloss*lit;
  // The floor darkens towards its edge, and the whole picture towards its corners.
  col*=1.-.30*smoothstep(60.,140.,length(vW.xz));
  vec2 v=gl_FragCoord.xy/res-.5; col*=1.-.55*smoothstep(.35,.95,length(v)*1.25);
  col=col/(col*.18+.86);
  o=vec4(pow(col,vec3(.96)),1.);
}`;
const FS_DEPTH = `#version 300 es
precision highp float; in vec3 vN; in vec3 vC; in vec3 vW; in float vK; out vec4 o; void main(){ o=vec4(1.); }`;

// The unit tile: square base, slightly smaller top, so every stone catches the light on its edge.
function tileMesh() {
  const b = 0.5, t = 0.41, v = [];
  const B = [[-b, 0, -b], [b, 0, -b], [b, 0, b], [-b, 0, b]];
  const T = [[-t, 1, -t], [t, 1, -t], [t, 1, t], [-t, 1, t]];
  const quad = (a, c, d, e) => {
    const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n); n = n.map((x) => x / l);
    for (const p of [a, c, d, a, d, e]) v.push(...p, ...n);
  };
  quad(T[0], T[3], T[2], T[1]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(B[i], T[i], T[j], B[j]); }
  return new Float32Array(v);
}

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const shader = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const link = (fs) => {
    const p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  };
  const uniforms = (p, names) => Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)]));
  const prog = link(FS), depth = link(FS_DEPTH);
  const loc = uniforms(prog, ['vp', 'time', 'sun', 'eye', 'dusk', 'lvp', 'shade', 'res']);
  const dloc = uniforms(depth, ['vp', 'time']);

  // Shadows: the scene is first drawn from the sun into a depth picture, then each stone asks whether it can see the sun.
  const SHADE = 2048;
  const shadeTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadeTex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADE, SHADE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const shadeBuf = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadeBuf);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadeTex, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const mesh = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh); gl.bufferData(gl.ARRAY_BUFFER, tileMesh(), gl.STATIC_DRAW);

  function batch(data, usage) {
    const vao = gl.createVertexArray(), buf = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
    for (const [i, off] of [[0, 0], [1, 12]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, off); }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    for (const [i, n, off] of [[2, 3, 0], [3, 3, 3], [4, 1, 6], [5, 3, 7], [6, 1, 10]]) {
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, off * 4);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
    return { vao, buf, count: data.length / STRIDE };
  }

  return {
    floor: (data) => batch(data, gl.STATIC_DRAW),
    free(b) { gl.deleteVertexArray(b.vao); gl.deleteBuffer(b.buf); },
    moving: (capacity) => batch(new Float32Array(capacity * STRIDE), gl.DYNAMIC_DRAW),
    update(b, data, count) {
      gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * STRIDE); b.count = count;
    },
    // sun: direction towards the sun (unit vector). reach: how far from the middle shadows are worked out.
    draw(batches, { viewProj, eye, time, dusk = 0, sun = [-0.52, 0.72, 0.46], reach = 125 }) {
      const all = () => { for (const b of batches) { gl.bindVertexArray(b.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, b.count); } };
      const light = sunMatrix(sun, reach);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadeBuf);
      gl.viewport(0, 0, SHADE, SHADE); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(depth); gl.uniformMatrix4fv(dloc.vp, false, light); gl.uniform1f(dloc.time, time);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
      all();
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.11, 0.09, 0.075, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog);
      gl.uniformMatrix4fv(loc.vp, false, viewProj); gl.uniformMatrix4fv(loc.lvp, false, light);
      gl.uniform1f(loc.time, time); gl.uniform1f(loc.dusk, dusk); gl.uniform3fv(loc.eye, eye); gl.uniform3fv(loc.sun, sun);
      gl.uniform2f(loc.res, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shadeTex); gl.uniform1i(loc.shade, 0);
      all();
      gl.bindTexture(gl.TEXTURE_2D, null);
    },
  };
}

// The sun's own view of the field, flat (no perspective), as a column-major 4x4.
function sunMatrix(sun, R) {
  const f = [-sun[0], -sun[1], -sun[2]], eye = sun.map((v) => v * 300);
  let s = [f[1] * 0 - f[2] * 1, f[2] * 0 - f[0] * 0, f[0] * 1 - f[1] * 0];
  const l = Math.hypot(...s); s = s.map((v) => v / l);
  const u = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const near = 300 - R * 1.5, far = 300 + R * 1.5, k = 2 / (far - near);
  return new Float32Array([
    s[0] / R, u[0] / R, f[0] * k, 0,
    s[1] / R, u[1] / R, f[1] * k, 0,
    s[2] / R, u[2] / R, f[2] * k, 0,
    -dot(s, eye) / R, -dot(u, eye) / R, -dot(f, eye) * k - (far + near) / (far - near), 0 + 1,
  ]);
}
