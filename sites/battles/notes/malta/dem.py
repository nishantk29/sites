import numpy as np, math
from PIL import Image
D='/tmp/dem/'
xs=range(17701,17709);ys=range(12876,12883)
M=np.zeros((256*len(ys),256*len(xs)))
for i,x in enumerate(xs):
  for j,y in enumerate(ys):
    a=np.asarray(Image.open(f'{D}{x}-{y}.png').convert('RGB')).astype(float)
    M[j*256:j*256+256,i*256:i*256+256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
LAT,LON,U=35.8915,14.511,28.0
def px(lat,lon):
  n=2**15
  return ((lon+180)/360*n-17701)*256,((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n-12876)*256
def ll(x,z): return LAT-z*U/110950, LON+x*U/90260
def xz(lat,lon): return (lon-LON)*90260/U, -(lat-LAT)*110950/U
if __name__=='__main__':
  S=6;W,H=150*S,144*S
  out=np.zeros((H,W))
  from itertools import product
  la0,lo0=ll(-75,-72);la1,lo1=ll(75,72)
  x0,y0=px(la0,lo0);x1,y1=px(la1,lo1)
  X=np.linspace(x0,x1,W);Y=np.linspace(y0,y1,H)
  out=M[np.ix_(Y.astype(int),X.astype(int))]
  print(out.min(),out.max(), x0,y0,x1,y1,M.shape)
  im=np.zeros((H,W,3),np.uint8)
  sea=out<=0.5
  im[...,0]=np.where(sea,40,np.clip(80+out*2.5,0,255));im[...,1]=np.where(sea,90+np.clip(out*2,-80,0),np.clip(70+out*2.5,0,255));im[...,2]=np.where(sea,150,60)
  from PIL import ImageDraw
  I=Image.fromarray(im);d=ImageDraw.Draw(I)
  for k in range(-70,71,10):
    a=(k+75)*S;b=(k+72)*S
    d.line([(a,0),(a,H)],fill=(255,255,255) if k==0 else (110,110,110));d.line([(0,b),(W,b)],fill=(255,255,255) if k==0 else (110,110,110))
    d.text((a+2,2),str(k));d.text((2,b+2),str(k))
  for n,la,lo in [('Elmo',35.9020,14.5190),('Angelo',35.8921,14.5178),('Tigne',35.9065,14.5150),('Gallows',35.8985,14.5270),('Corradino',35.880,14.509),('Marsa',35.879,14.495),('Salv',35.890,14.529),('Marg',35.8805,14.522)]:
    x,z=xz(la,lo);d.ellipse([(x+75)*S-3,(z+72)*S-3,(x+75)*S+3,(z+72)*S+3],fill=(255,0,0));d.text(((x+75)*S+5,(z+72)*S),n)
    print(n,round(x,1),round(z,1))
  I.save('dem.png')
