import numpy as np, math, subprocess, os
from PIL import Image
z=12;n=2**z
def t(lat,lon): return (lon+180)/360*n,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
a=t(36.01,14.30);b=t(35.78,14.60)
xs=range(int(a[0]),int(b[0])+1);ys=range(int(a[1]),int(b[1])+1)
os.makedirs('/tmp/dem12',exist_ok=True)
for x in xs:
  for y in ys:
    p=f'/tmp/dem12/{x}-{y}.png'
    if not os.path.exists(p): subprocess.run(['curl','-sS','-o',p,f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],check=True)
M=np.zeros((256*len(ys),256*len(xs)))
for i,x in enumerate(xs):
  for j,y in enumerate(ys):
    q=np.asarray(Image.open(f'/tmp/dem12/{x}-{y}.png').convert('RGB')).astype(float)
    M[j*256:j*256+256,i*256:i*256+256]=q[...,0]*256+q[...,1]+q[...,2]/256-32768
from scipy import ndimage as nd
import contourpy
L=nd.gaussian_filter((M>0.6).astype(float),1.6)
W=320
def XY(lat,lon):
  p=t(lat,lon);k=W/(b[0]-a[0]);return (p[0]-a[0])*k,(p[1]-a[1])*k
k=W/((b[0]-a[0])*256)
def simp(p,e):
  if len(p)<3:return p
  d=p[-1]-p[0];l=np.hypot(*d) or 1
  r=np.abs(d[0]*(p[:,1]-p[0,1])-d[1]*(p[:,0]-p[0,0]))/l if np.hypot(*d)>1e-6 else np.hypot(*(p-p[0]).T)
  i=r.argmax()
  return np.vstack([simp(p[:i+1],e)[:-1],simp(p[i:],e)]) if r[i]>e else p[[0,-1]]
out=''
for c in contourpy.contour_generator(z=L).lines(0.5):
  c=(c-np.array([(a[0]-xs[0])*256,(a[1]-ys[0])*256]))*k
  if len(c)<60: continue
  s=simp(c,0.45); print(len(s),s.min(0),s.max(0))
  out+='M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in s)+'Z'
print(len(out),'H',(b[1]-a[1])*W/(b[0]-a[0]))
open('island.path','w').write(out)
for n_,la,lo in [('Marsaxlokk',35.835,14.548),('Mdina',35.886,14.403),('Mellieha',35.975,14.36),('Cirkewwa',35.987,14.33),('StPaul',35.952,14.40),('Naxxar',35.918,14.44),('Harbour',35.893,14.515),('Mgarr/Gnejna',35.921,14.343),('Marsa',35.879,14.495)]: print(n_,[round(v,1) for v in XY(la,lo)])
