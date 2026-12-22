// A very small WebGL2 renderer that draws one thing: many bevelled stone tiles. No library.
// Each tile is 11 numbers: x, y, z, width, height, depth, turn (radians), red, green, blue, kind (1 = water).
export const STRIDE = 11;

const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
layout(location=2) in vec3 at; layout(location=3) in vec3 size; layout(location=4) in float turn;
layout(location=5) in vec3 col; layout(location=6) in float kind;
uniform mat4 vp; uniform float time;
out vec3 vN; out vec3 vC; out vec3 vW;
void main(){
  float c=cos(turn), s=sin(turn);
  mat3 r=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  vec3 q=p*size; vec3 w=r*q+at;
  vec3 colour=col;
  if(kind>0.5){ float wave=sin(at.z*.55-time*1.7+sin(at.x*.9)*1.3);
    w.y+=wave*.12*step(.001,p.y); colour*=1.+.22*smoothstep(.55,1.,wave); }
  vN=normalize(r*(n/size)); vC=colour; vW=w; gl_Position=vp*vec4(w,1.);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vN; in vec3 vC; in vec3 vW;
uniform vec3 sun; uniform vec3 eye; uniform float dusk;
out vec4 o;
void main(){
  vec3 N=normalize(vN), V=normalize(eye-vW), H=normalize(sun+V);
  float d=max(dot(N,sun),0.);
  float grain=fract(sin(dot(floor(vW.xz*7.),vec2(12.9898,78.233)))*43758.5453);
  vec3 c=vC*(0.93+0.12*grain);
  vec3 lit=c*(vec3(.50,.49,.52)+vec3(.72,.62,.46)*d)+vec3(1.,.86,.6)*pow(max(dot(N,H),0.),40.)*.22;
  float edge=smoothstep(60.,135.,length(vW.xz));
  lit*=1.-.28*edge;
  o=vec4(lit*mix(vec3(1.),vec3(.78,.66,.55),dusk),1.);
}`;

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
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  const loc = Object.fromEntries(['vp', 'time', 'sun', 'eye', 'dusk'].map((n) => [n, gl.getUniformLocation(prog, n)]));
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
    moving: (capacity) => batch(new Float32Array(capacity * STRIDE), gl.DYNAMIC_DRAW),
    update(b, data, count) {
      gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * STRIDE); b.count = count;
    },
    draw(batches, { viewProj, eye, time, dusk }) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.2, 0.17, 0.13, 1); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog);
      gl.uniformMatrix4fv(loc.vp, false, viewProj);
      gl.uniform1f(loc.time, time); gl.uniform1f(loc.dusk, dusk); gl.uniform3fv(loc.eye, eye);
      gl.uniform3f(loc.sun, -0.52, 0.72, 0.46);
      for (const b of batches) { gl.bindVertexArray(b.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, b.count); }
    },
  };
}
