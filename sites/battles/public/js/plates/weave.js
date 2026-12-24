// The weaving: a real tapestry weave, where the coloured weft covers the warp and packs down on the row before. The
// cloth is made from the bottom up with a shuttle, then its pattern comes alive a crossing at a time.
import { DYE, pattern } from './cloth-drawing.js';

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D plan,past;uniform vec2 grid;uniform float t,made,mixed,wide;uniform vec2 lamp;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=vec2(v.x*wide,(1.-v.y)*100.);
  // The cloth hangs, so it has slow folds, and its threads are never quite straight.
  float fold=sin(q.x*.052+t*.23+q.y*.012)*.6+sin(q.x*.021-t*.17+1.)*.8;vec2 c=vec2(v.x,1.-v.y)*grid;c+=vec2(noise(q*.09)-.5,noise(q*vec2(.05,.2)+9.)-.5)*.55;c.y+=fold*.12;
  vec2 id=floor(c),f=fract(c);float row=grid.y-1.-id.y;float done=made-row-hash(vec2(row,2.))*.0;float way=mod(row,2.);float across=way>.5?1.-v.x:v.x;float here=clamp((done-across)*30.,0.,1.);
  // Three weft passes to every crossing, each riding over one warp and under the next.
  float sub=3.;float y=f.y*sub;float pass=floor(y);float fy=fract(y)-.5;float wy=id.y*sub+pass;float wx=c.x*2.;float over=mod(floor(wx)+wy,2.);float fx=fract(wx)-.5;
  float turn=clamp(mixed*1.6-hash(id+4.)*.6,0.,1.);vec3 dye=mix(texture2D(past,(id+.5)/grid).rgb,texture2D(plan,(id+.5)/grid).rgb,step(.5,turn));
  float arch=cos(fx*3.14159);float high=over>.5?arch:.35-.35*arch;float round_=sqrt(max(0.,1.-fy*fy*3.7));
  float spin=sin((wx*2.6+fy*1.7+wy*1.3)*3.14159)*.5+.5;float hair=hash(floor(vec2(wx*14.,wy*5.+fy*9.)));float batch=.86+.26*noise(vec2(id.x*.06,wy*.9))+.08*(hash(vec2(wy,floor(c.x*.2)))-.5);
  vec3 n=normalize(vec3((over>.5?-1.:.6)*sin(fx*3.14159)*.55+(spin-.5)*.25-cos(q.x*.052+t*.23)*.34,fy*1.35,1.));vec2 l=(lamp-q)*.011;float pool=exp(-dot(l,l)*.5);float d=max(0.,dot(n,normalize(vec3(l,.8))));
  vec3 col=dye*batch*(.35+.95*d)*(.62+.38*high)*(.55+.45*round_)*(.84+.2*spin)*(.93+.12*hair)*(.72+.5*pool);col+=dye*pow(d,10.)*.12;col*=1.-.10*fold;
  // Before a row is woven only the bare warp hangs there.
  float w=abs(fract(c.x*2.)-.5);float warp=smoothstep(.30,.12,w);vec3 bare=vec3(.115,.15,.058)*(.55+.45*pool);bare=mix(bare,vec3(.62,.53,.38)*(.45+.6*pool)*(.8+.3*sin(c.y*9.+floor(c.x*2.)*2.)*.3)*(1.-w*1.6),warp);
  col=mix(bare,col,here);
  float line=grid.y-made;float dy=c.y-line+.0;float sx=way_(made);col=col;
  float foot=smoothstep(0.,3.,100.-q.y);gl_FragColor=vec4(pow(col*1.12,vec3(.92)),1.)*foot;}`.replace('float sx=way_(made);col=col;', `
  // The shuttle: a slip of dark polished wood carrying its thread through the row being made.
  if(made<grid.y){float r=floor(made),u=fract(made);float at=(mod(r,2.)>.5?1.-u:u)*wide;float py=(grid.y-r-.5)/grid.y*100.;vec2 e=q-vec2(at,py);float body=length(vec2(max(abs(e.x)-6.,0.)*.62,e.y*(1.+abs(e.x)*.06)))-1.75;float sh=smoothstep(2.6,-.6,length(vec2(max(abs(e.x-1.)-6.,0.)*.62,(e.y-1.6)))-1.6);col*=1.-.5*sh;
    vec3 wood=vec3(.36,.17,.07)*(.75+.4*noise(vec2(e.x*.5+at*0.,e.y*4.)))*(1.05-.35*e.y);wood+=vec3(1.,.85,.6)*smoothstep(.5,.0,abs(e.y+.75))*.22;float eye=length(vec2(max(abs(e.x)-2.6,0.),e.y))-.72;wood=mix(wood,vec3(.86,.18,.16)*(.6+.5*sin(e.x*9.)*.5+.3),smoothstep(.1,-.1,eye));col=mix(col,wood,smoothstep(.12,-.12,body));}`);

/** Weaves the picture into a canvas. Returns { frame(t), light(x, y), destroy } or null. */
export function weave(canvas, { width, height, dpr = 1 }) {
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
  const program = gl.createProgram(); for (const [k, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(k); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(program, s); } gl.linkProgram(program); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(program, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const W = (width / height) * 100, rows = 74, cols = Math.round((W / 100) * rows), U = (n) => gl.getUniformLocation(program, n), lamp = [W * 0.45, 24], bytes = new Uint8Array(cols * rows * 4);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  for (const i of [0, 1]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, value] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, value); }
  const show = (i, t) => { pattern(cols, rows, t).flat().forEach((c, k) => { const d = DYE[c]; bytes[k * 4] = d[0] * 255; bytes[k * 4 + 1] = d[1] * 255; bytes[k * 4 + 2] = d[2] * 255; bytes[k * 4 + 3] = 255; }); gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes); };
  let step = NaN; gl.uniform2f(U('grid'), cols, rows); gl.uniform1f(U('wide'), W);
  return {
    frame(t) {
      const n = Math.floor(t * 5); if (n !== step) { show(1, (n - 1) / 5 + 0.01); show(0, n / 5 + 0.01); step = n; }
      const u = Math.min(1, t / 7); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1i(U('plan'), 0); gl.uniform1i(U('past'), 1); gl.uniform1f(U('mixed'), t * 5 - n); gl.uniform1f(U('t'), t); gl.uniform1f(U('made'), 14 + (rows + 1 - 14) * (u * u * 0.35 + u * 0.65)); gl.uniform2f(U('lamp'), lamp[0] + Math.sin(t * 0.18) * W * 0.18, lamp[1]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    light(x, y) { lamp[0] = x; lamp[1] = y; }, destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
