// The floor: small cut stones laid in wandering rows with grout between. When the picture under a stone changes, that
// stone tips over and comes up in its new colour, so the whole battle is made by stones turning.
import { HEIGHT, paint } from './floor-drawing.js';

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D now,was;uniform float wide,t,mixed,cell,birth,broken;uniform vec2 lamp;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 look(sampler2D s,vec2 q){vec3 c=texture2D(s,vec2(q.x/wide,q.y/100.)).rgb;return c;}
void main(){vec2 q=vec2(v.x*wide,(1.-v.y)*100.);
  // Rows wander a little, as they do when laid by hand.
  vec2 bend=vec2(noise(q*.045)+.5*noise(q*.11+5.),noise(q*.045+31.)+.5*noise(q*.11+17.))*3.4;float key=step(84.6,q.y)*(1.-broken);bend*=1.-key;vec2 g=(q+bend)/cell;
  float row=floor(g.y);g.x+=.5*mod(row,2.)*0.+hash(vec2(row,3.))*.7*(1.-key);vec2 id=floor(g),f=fract(g)-.5;float w=(hash(id+vec2(0.,7.))-.5)*.16*(1.-key);
  vec2 mid=(vec2(id.x+.5-hash(vec2(row,3.))*.7*(1.-key),id.y+.5))*cell-bend;
  float h=hash(id),h2=hash(id+9.);float a=(h2-.5)*.22*(1.-.6*key);vec2 r=mat2(cos(a),-sin(a),sin(a),cos(a))*(f+vec2(w,0.));
  vec3 c1=look(now,mid),c0=look(was,mid);if(broken>.5&&mid.y>83.)c1=c0=vec3(.765,.53,.24); // plain sand where the key pattern would be
  float turning=step(.02,distance(c0,c1));float k=clamp(mixed*1.5-h*.5,0.,1.);vec3 c=k<.5?c0:c1;float tip=turning*sin(k*3.14159);
  float in_=clamp((birth-length((mid-vec2(wide*.5,50.))*vec2(100./wide*1.6,1.))*.013-h*.25)*3.2,0.,1.);tip=max(tip,sin(in_*3.14159)*.8);
  vec2 half_=vec2(.445+.03*h,.445+.03*h2)*vec2(1.,1.-.8*tip);vec2 d=abs(r)-half_+.09;float edge=length(max(d,0.))+min(max(d.x,d.y),0.)-.09;float px=100./cell/1.0;float aa=.055;float stone=smoothstep(aa,-aa,edge)*step(.001,in_);
  // Stone: a colour of its own, a grain, a chipped edge, and a face set very slightly off level.
  float tone=.80+.36*h;c*=tone;c=mix(c,c.gbr,.05*(h2-.5));c*=.90+.2*noise(q*5.+h*40.);
  vec2 l=(lamp-q)*.012;float pool=exp(-dot(l,l)*.55);vec2 lean=vec2(h-.5,h2-.5)*.42+vec2(0.,tip);float face=dot(normalize(vec3(lean+r*.35,1.)),normalize(vec3(l,.8)));
  float rim=smoothstep(-.13,-.01,edge);vec2 side=r/max(length(r),.01);c*=(.52+.62*max(face,0.))*(.72+.5*pool);c+=c*rim*dot(side,normalize(l+vec2(.001)))*.55;c+=vec3(1.,.9,.7)*pow(max(face,0.),40.)*.13*pool;
  vec3 grout=vec3(.17,.105,.062)*(.7+.5*noise(q*4.))*(.7+.5*pool);float shadow=smoothstep(.0,.13,edge);grout*=.55+.45*shadow;vec3 col=mix(grout,c,stone);
  float foot=smoothstep(0.,4.,100.-q.y);
  // A broken floor: past a ragged line the bed is gone, and only a few loose stones lie beyond it.
  float bed=1.;if(broken>.5){vec2 o=abs((mid-vec2(wide*.5,48.))/vec2(wide*.5,48.));float far=pow(pow(o.x,2.6)+pow(o.y,2.6),1./2.6)+(noise(mid*.10+3.)-.5)*.26+(noise(mid*.33)-.5)*.12;bed=step(far,.86)*(1.-key);float loose=step(far,.86+.22*h*h2)*(1.-bed)*(1.-key);bed=max(bed,loose*stone);}
  gl_FragColor=vec4(pow(col*1.32,vec3(.92)),1.)*foot*bed;}`;

/** Lays the floor into a canvas; `broken` leaves a piece of it with a ragged edge. Returns { frame(t), light(x, y), destroy } or null. */
export function floor(canvas, { width, height, dpr = 1, broken = false }) {
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
  const program = gl.createProgram(); for (const [k, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(k); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(program, s); } gl.linkProgram(program); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(program, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const W = (width / height) * HEIGHT, unit = 3, sheet = document.createElement('canvas'), ctx = sheet.getContext('2d'), U = (n) => gl.getUniformLocation(program, n), lamp = [W * 0.55, 20], RATE = 7;
  sheet.width = Math.round(W * unit); sheet.height = HEIGHT * unit; ctx.scale(sheet.width / W, unit);
  const texture = (unit_) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit_); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, value); return x; };
  texture(0); texture(1); let step = NaN;
  const show = (unit_, t) => { paint(ctx, W, t); gl.activeTexture(gl.TEXTURE0 + unit_); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, sheet); };
  gl.uniform1f(U('wide'), W); gl.uniform1f(U('broken'), broken ? 1 : 0); gl.uniform1f(U('cell'), Math.max(0.98, (broken ? 2.7 : dpr > 1.4 ? 3.3 : 4.9) / (height / HEIGHT)));
  return {
    frame(t) {
      const n = Math.floor(t * RATE); if (n !== step) { show(1, (n - 1) / RATE); show(0, n / RATE); step = n; }
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1i(U('now'), 0); gl.uniform1i(U('was'), 1); gl.uniform1f(U('mixed'), t * RATE - n); gl.uniform1f(U('t'), t); gl.uniform1f(U('birth'), t < 0 ? 9 : 0.15 + t * 1.1); gl.uniform2f(U('lamp'), lamp[0] + Math.sin(t * 0.16) * W * 0.16, lamp[1]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    light(x, y) { lamp[0] = x; lamp[1] = y; }, destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
