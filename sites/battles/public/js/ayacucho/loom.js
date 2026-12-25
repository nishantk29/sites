// The cloth itself: a weft-faced tapestry. The picture arrives as cells (dye, and how undone each crossing is); two
// neighbouring beats are mixed thread by thread, so nothing slides: it is woven from one place to the next.
import { draw } from './cloth.js';
const BEATS = 9;
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D plan,past;uniform vec2 grid,lamp;uniform float t,mixed,fine;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec4 cell(vec2 id){float turn=step(.5,clamp(mixed*1.6-hash(id+4.)*.6,0.,1.));return mix(texture2D(past,(id+.5)/grid),texture2D(plan,(id+.5)/grid),turn);}
void main(){vec2 c=vec2(v.x,1.-v.y)*grid,o=c;c+=vec2(noise(o*.12)-.5,noise(o*vec2(.07,.25)+9.)-.5)*.4;
  float fold=sin(o.x*.045+t*.23+o.y*.012)*.6+sin(o.x*.018-t*.17+1.)*.8;c.y+=fold*.10;
  float undone=cell(floor(c)).a;c.y+=undone*(sin(c.x*.55+floor(c.y)*2.4+t*2.2)*.34+(noise(vec2(c.x*.35,floor(c.y)*3.+t*.8))-.5)*.5);
  vec2 id=floor(c),f=fract(c);vec4 here=cell(id);float loose=here.a;vec3 dye=here.rgb;
  float y=f.y*2.,pass=floor(y),fy=fract(y)-.5,wy=id.y*2.+pass,wx=c.x*2.,over=mod(floor(wx)+wy,2.),fx=fract(wx)-.5;
  // Undone, the two passes shrink to one thin strand and the bare warp shows behind it.
  float thin=mix(fy,(f.y-.5)*1.9,step(.6,loose));fy=mix(fy,thin,step(.6,loose));float body=mix(1.,smoothstep(.40,.26,abs(fy)),step(.6,loose));
  float arch=cos(fx*3.14159),high=mix(over>.5?arch:.35-.35*arch,.9,loose),round_=sqrt(max(0.,1.-fy*fy*3.7));
  float spin=sin((wx*2.6+fy*1.7+wy*1.3)*3.14159)*.5+.5,hair=hash(floor(vec2(wx*14.,wy*5.+fy*9.))),batch=.88+.22*noise(vec2(id.x*.06,wy*.9))+.07*(hash(vec2(wy,floor(c.x*.2)))-.5);
  vec3 n=normalize(vec3((over>.5?-1.:.6)*sin(fx*3.14159)*.55*(1.-loose)+(spin-.5)*.25-cos(o.x*.045+t*.23)*.3,fy*1.35,1.));vec2 l=(lamp-o/grid)*vec2(1.5,1.1);float pool=exp(-dot(l,l)*1.1),d=max(0.,dot(n,normalize(vec3(l,.8))));
  // Too small to see a thread, the weave gives way to its own average.
  vec3 thread=dye*batch*(.40+.9*d)*(.62+.38*high)*(.55+.45*round_)*(.84+.2*spin)*(.93+.12*hair),flat_=dye*batch*(.50+.62*d)*.78;
  vec3 col=mix(flat_,thread,fine)*(.80+.42*pool);col+=dye*pow(d,10.)*.10*fine;
  float w=abs(fract(wx)-.5),warp=smoothstep(.34,.16,w);vec3 bare=mix(vec3(.085,.06,.05),vec3(.66,.56,.40)*(.45+.5*pool)*(1.-w*1.5),warp*.75);
  // The strand throws a small shadow on the warp behind it.
  bare*=1.-.45*smoothstep(.75,.2,abs(fy-.25));col=mix(bare,col,body);col*=1.-.08*fold;gl_FragColor=vec4(pow(col*1.22,vec3(.90)),1.);}`;

export function loom(canvas, view, { width, height, dpr = 1 }) {
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
  const program = gl.createProgram(); for (const [k, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(k); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(program, s); } gl.linkProgram(program); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'p'); gl.linkProgram(program); gl.useProgram(program); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(program, n), { cols, rows } = view, cells = new Uint8Array(cols * rows * 4), lamp = [0.42, 0.3];
  for (const i of [0, 1]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, value] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, value); }
  const show = (i, t) => { draw(view, t, cells); gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, cells); };
  let step = NaN; gl.uniform2f(U('grid'), cols, rows); gl.uniform1i(U('plan'), 0); gl.uniform1i(U('past'), 1); gl.uniform1f(U('fine'), Math.max(0.35, Math.min(1, (canvas.width / cols - 2) / 4)));
  // `clock` is the battle's time, `now` the wall clock that keeps the cloth breathing while the battle is paused.
  return { frame(clock, now = clock) { const n = Math.floor(clock * BEATS); if (n !== step) { show(1, (n - 1) / BEATS + 0.001); show(0, n / BEATS + 0.001); step = n; } gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1f(U('mixed'), clock * BEATS - n); gl.uniform1f(U('t'), now); gl.uniform2f(U('lamp'), lamp[0] + Math.sin(now * 0.18) * 0.12, lamp[1]); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
}
/** The part of the field to weave for a box: wide boxes get every band, a phone gets fewer bands and larger threads. */
export function viewFor(width, height) { const wide = width / height > 1.45, bands = wide ? [0, 6] : [2, 6], rows = wide ? 136 : 100; return { rows, cols: Math.round((width / height) * rows), bands, x: wide ? 34 : 30, scale: wide ? 3.4 : 2.9 }; }
