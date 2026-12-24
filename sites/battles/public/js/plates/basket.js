// Adwa in coiled grass, the basketwork of the highlands. Three columns marched by night and lost touch with one another;
// each is the pale star in the middle of its own basket, and the coil goes round until it is shut in.
import { BASKETS, grass, RINGS } from './basket-drawing.js';

export const ROUND = 1040;
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;uniform vec2 px,view,lamp;uniform float t;uniform vec4 bowl[3];uniform sampler2D pattern;const float TAU=6.2831853;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 dye(float k){if(k<.5)return vec3(.86,.68,.38);if(k<1.5)return vec3(.97,.90,.74);if(k<2.5)return vec3(.80,.075,.06);if(k<3.5)return vec3(.05,.42,.20);if(k<4.5)return vec3(.98,.68,.09);if(k<5.5)return vec3(.36,.09,.50);if(k<6.5)return vec3(.075,.045,.07);if(k<7.5)return vec3(.27,.12,.06);if(k<8.5)return vec3(.88,.14,.38);return vec3(.02,.46,.52);}
vec4 basket(vec2 at,vec4 b,float row){vec2 d=at-b.xy;float r=length(d),R=b.z,coil=R/${RINGS}.;if(r>R*1.14)return vec4(0.);
  float a=atan(d.y,d.x)/TAU+.5;float s=r/coil-a;float ring=floor(s)+1.;if(ring<0.)ring=0.;float u=(fract(s)-.5)*2.;if(r<coil)u=r/coil;
  float k=clamp((t-b.w)/6.4,0.,1.);k=k<.5?2.*k*k:1.-pow(-2.*k+2.,2.)/2.;float grown=k*${RINGS + 1}.;float where=ring+a;float bare=smoothstep(grown,grown+.02,where);float gone=where-grown-.42;
  if(gone>0.||ring>=${RINGS}.){float sh=1.-smoothstep(0.,1.,(r-min(grown,${RINGS}.)*coil)/(R*.10));return vec4(0.,0.,0.,.55*max(0.,sh));}
  // Stitches: the same width everywhere, so there are more of them in every ring.
  float count=max(8.,floor(TAU*(ring+.3)*1.25));float lean=u*.22;float n=a*count+lean+ring*.37;float id=floor(n),v=(fract(n)-.5)*2.;float turn=fract((id+.5-ring*.37)/count);
  vec3 c=dye(floor(texture2D(pattern,vec2(turn,(row*${RINGS}.+ring+.5)/${RINGS * 3}.)).r*255./20.+.5));float own=hash(vec2(id,ring+row*50.));c*=.80+.36*own;c=mix(c,c*vec3(1.08,1.,.86),noise(at*.15));
  float strand=sin((v*3.2+u*1.1+own*6.)*3.14159);c*=.93+.09*strand;
  vec3 raw=vec3(.80,.66,.42)*(.72+.4*noise(vec2(a*count*.35,u*5.+ring*3.)));c=mix(c,raw,bare);
  vec2 out_=d/max(r,.01),side=vec2(-out_.y,out_.x);float dome=r/R;vec3 N=normalize(vec3(out_*(u*1.05+dome*.42)+side*v*.42*(1.-bare),1.));
  vec3 L=normalize(vec3(lamp-at,70.));float lit=max(0.,dot(N,L));vec3 H=normalize(L+vec3(0.,0.,1.));float sheen=pow(max(0.,dot(N,H)),26.);
  vec2 q=(at-lamp)*vec2(.0045,.0085);float pool=exp(-dot(q,q));
  float gap=1.-.62*smoothstep(.62,1.,abs(u))-.30*smoothstep(.72,1.,abs(v))*(1.-bare);c*=(.20+1.12*lit)*gap*(.86+.42*pool);c+=vec3(1.,.93,.78)*sheen*.26*pool*gap;c*=1.-.35*smoothstep(${RINGS - 1}.4,${RINGS}.,ring+fract(s));return vec4(c,1.);}
void main(){vec2 at=vec2(gl_FragCoord.x,px.y-gl_FragCoord.y)/px*view;
  // The ground: dark cotton, woven by hand, with one narrow border.
  vec2 w=at*2.6;vec2 cell=floor(w);float over=mod(cell.x+cell.y,2.);vec2 f=fract(w)-.5;float th=1.-abs(over>.5?f.y:f.x)*1.3;vec2 q=(at-lamp)*vec2(.0045,.0085);vec3 col=vec3(.155,.075,.225)*(.55+.55*th+.2*hash(cell))*(.45+.9*exp(-dot(q,q)));
  for(int i=0;i<3;i++){vec4 b=basket(at,bowl[i],float(i));col=mix(col,b.rgb,b.a);}
  float foot=smoothstep(0.,12.,100.-at.y);gl_FragColor=vec4(col,1.)*foot;}`;

/** Where the three baskets lie: x, y, radius and when each is begun. The last is on top. */
export const places = (W) => (W > 200 ? [[W * 0.16, 58, 52, 0.5], [W * 0.85, 55, 55, 0.9], [W * 0.505, 50, 62, 0]] : [[W * 0.02, 10, 38, 0.5], [W * 1.0, 96, 40, 0.9], [W * 0.5, 50, 53, 0]]);

export function basket(canvas, { width, height, dpr = 1 }) {
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(program, s); }
  gl.linkProgram(program); gl.useProgram(program);
  const table = new Uint8Array(ROUND * RINGS * 3); BASKETS.forEach((_, b) => { for (let r = 0; r < RINGS; r++) for (let i = 0; i < ROUND; i++) table[(b * RINGS + r) * ROUND + i] = grass(b, r, (i + 0.5) / ROUND) * 20; });
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, ROUND, RINGS * 3, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, table);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(program, n), W = (width / height) * 100, lamp = [W * 0.44, 22]; gl.uniform2f(U('px'), canvas.width, canvas.height); gl.uniform2f(U('view'), W, 100); gl.uniform4fv(U('bowl'), new Float32Array(places(W).flat()));
  return {
    frame(t) { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1f(U('t'), t); gl.uniform2f(U('lamp'), lamp[0] + Math.sin(t * 0.19) * W * 0.14, lamp[1] + Math.cos(t * 0.13) * 7); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    light(x, y) { lamp[0] = x; lamp[1] = y; }, destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
