import math,io,urllib.request,numpy as np
from PIL import Image
Z=14
def ty(lat,lon):
    n=2**Z; x=(lon+180)/360*n; r=math.radians(lat); return x,(1-math.asinh(math.tan(r))/math.pi)/2*n
x0,y0=ty(39.862,-77.292); x1,y1=ty(39.776,-77.182)
X0,Y0,X1,Y1=int(x0),int(y0),int(x1),int(y1)
A=np.zeros(((Y1-Y0+1)*256,(X1-X0+1)*256))
for i in range(X0,X1+1):
  for j in range(Y0,Y1+1):
    b=urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{i}/{j}.png").read()
    a=np.asarray(Image.open(io.BytesIO(b)).convert('RGB')).astype(float)
    A[(j-Y0)*256:(j-Y0+1)*256,(i-X0)*256:(i-X0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
np.savez('dem.npz',A=A,X0=X0,Y0=Y0)
def h(lat,lon):
    x,y=ty(lat,lon); return A[int((y-Y0)*256),int((x-X0)*256)]
for n,la,lo,ft in [('LRT',39.7918,-77.2363,650),('BRT',39.7863,-77.2393,785),('Culps',39.8199,-77.2200,630),('CemHill',39.8216,-77.2289,618),('Oak Hill',39.8484,-77.2437,640),('town',39.8309,-77.2311,500),('Angle',39.8126,-77.2357,600),('Seminary',39.8321,-77.2447,560),('Benner',39.828,-77.211,574),('PeachO',39.8013,-77.2499,590)]:
    print(n,round(h(la,lo)*3.281),'expected',ft)
