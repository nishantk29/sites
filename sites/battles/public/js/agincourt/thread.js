// Draws the stitches: one small quad each, lit as two twisted plies of wool, over a linen ground.
import { field, FLOATS, HEIGHT } from './mud.js';
import { settled } from '../engine/parts.js';
const VERT = `attribute vec2 a_corner;attribute vec4 a_run;attribute vec4 a_dye;attribute float a_seed;uniform vec2 u_view,u_off;varying vec2 v_uv,v_along,v_pos;varying vec4 v_dye;varying float v_long;
void main(){vec2 d=vec2(cos(a_run.z),sin(a_run.z)),n=vec2(-d.y,d.x);vec2 p=a_run.xy+u_off+d*a_corner.x*(a_run.w*.5+a_dye.x*.25)+n*a_corner.y*a_dye.x*.62;gl_Position=vec4(p/u_view*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);v_uv=a_corner;v_dye=vec4(a_dye.yzw,a_seed);v_along=d;v_long=a_run.w/a_dye.x;v_pos=p;}`;
const FRAG = `precision mediump float;varying vec2 v_uv,v_along,v_pos;varying vec4 v_dye;varying float v_long;uniform vec2 u_lamp;uniform float u_shade;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){float y=v_uv.y*1.24,x=v_uv.x*(v_long*.5+.25),end=max(0.,abs(x)-v_long*.5+.35)/.6,r=length(vec2(end,y));if(r>1.)discard;if(u_shade>.5){gl_FragColor=vec4(0.,0.,0.,.4*smoothstep(1.,.3,r));return;}
  float ply=sin((x*2.1+y*2.3)*3.14159)*.5+.5,hair=hash(floor(vec2(x*9.+y*7.,y*8.))+v_dye.a*40.);vec2 across=vec2(-v_along.y,v_along.x);vec3 nrm=normalize(vec3(across*y*.95+v_along*(ply-.5)*.55+v_along*sign(x)*end*.7,1.05-.5*r));
  vec2 l=u_lamp-v_pos*.01;float lit=max(0.,dot(nrm,normalize(vec3(l,.85))));vec3 c=v_dye.rgb*(.36+.95*lit)*(.80+.24*ply)*(.90+.18*hair);c+=vec3(1.,.93,.8)*pow(lit,9.)*.09;c*=mix(1.,.62,smoothstep(.55,1.,abs(y)));gl_FragColor=vec4(c,1.);}`;
const GROUND = `precision highp float;varying vec2 v;uniform vec2 u_view,u_lamp;uniform vec3 u_base;uniform float u_pan;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 s=vec2(v.x,1.-v.y)*u_view,q=s-vec2(u_pan,0.);vec2 w=q*1.55+vec2(noise(q*.5),noise(q*.5+9.))*.35,c=fract(w)-.5;float over=mod(floor(w.x)+floor(w.y),2.),th=over>.5?1.-abs(c.y)*1.9:1.-abs(c.x)*1.9,al=over>.5?c.x:c.y,h=th*(.62+.38*cos(al*3.));
  float slub=noise(vec2(w.x*.12,floor(w.y)*3.1))*.5+noise(vec2(floor(w.x)*2.7,w.y*.12))*.5,fold=noise(q*vec2(.018,.03)+3.)*.6+noise(q*.05)*.4;vec2 l=u_lamp-s*.01;float lamp=exp(-dot(l,l)*.55);gl_FragColor=vec4(u_base*(.62+.5*h)*(.8+.4*slub)*(.72+.5*fold)*(.72+.75*lamp),1.);}`;

/** Sews the moment into a canvas. Returns { frame(clock, now) } or null when there is no WebGL. */
export function* needle(canvas, view, { width, height, dpr = 1, ground = [0.30, 0.265, 0.19] }) {
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  const gl = canvas.getContext('webgl', { antialias: true }), many = gl?.getExtension('ANGLE_instanced_arrays'); if (!many) return null;
  const make = (vs, fs) => { const p = gl.createProgram(); for (const [k, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(k); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p); return p; };
  const back = make('attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}', GROUND), sew = make(VERT, FRAG), scene = yield* field(view);
  if (!(yield* settled(gl, [back, sew]))) return null;
  const buffer = (d, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, use); return b; }, tri = buffer(new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW), quad = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW), runs = buffer(scene.data.byteLength, gl.DYNAMIC_DRAW);
  const U = (p, n) => gl.getUniformLocation(p, n), bind = (p, n, size, stride, off, each) => { const at = gl.getAttribLocation(p, n); if (at < 0) return; gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride, off); many.vertexAttribDivisorANGLE(at, each); };
  const look = { scene, stitches: 0, frame(clock, now = clock, come = 1) {
    const lamp = [view.W * 0.0046 + Math.sin(now * 0.21) * 0.25, 0.12], count = look.stitches = scene.draw(clock); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND);
    gl.useProgram(back); gl.bindBuffer(gl.ARRAY_BUFFER, tri); bind(back, 'p', 2, 0, 0, 0); gl.uniform2f(U(back, 'u_view'), view.W, HEIGHT); gl.uniform2fv(U(back, 'u_lamp'), lamp); gl.uniform3fv(U(back, 'u_base'), ground); gl.uniform1f(U(back, 'u_pan'), scene.centre(clock) * view.scale); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(sew); gl.bindBuffer(gl.ARRAY_BUFFER, quad); bind(sew, 'a_corner', 2, 0, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, runs); gl.bufferSubData(gl.ARRAY_BUFFER, 0, scene.data.subarray(0, count * FLOATS));
    bind(sew, 'a_run', 4, 36, 0, 1); bind(sew, 'a_dye', 4, 36, 16, 1); bind(sew, 'a_seed', 1, 36, 32, 1); gl.uniform2f(U(sew, 'u_view'), view.W, HEIGHT); gl.uniform2fv(U(sew, 'u_lamp'), lamp); gl.uniform2f(U(sew, 'u_off'), 0, 0); gl.uniform1f(U(sew, 'u_shade'), 0);
    many.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP, 0, 4, Math.round(count * come)); // sewn in order as it arrives: the ground, then the men
  } };
  return look;
}
