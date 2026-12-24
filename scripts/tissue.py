"""Generate the seamless normal and perfusion maps used by the tissue shader."""
import numpy as np
from scipy.ndimage import gaussian_filter as gauss
from PIL import Image,ImageDraw
np.random.seed(145)
N=1024
def fb(n):
    v=gauss(np.random.randn(N,N),n,mode='wrap')
    return v/np.std(v)
bump=sum(fb(s)*k for s,k in [(.65,.19),(1.2,.47),(2,.86),(3.7,1.15),(7,2.8),(11,3.5),(23,6),(44,5)])
veins=Image.new('L',(N,N))
draw=ImageDraw.Draw(veins)
def branch(x,y,theta,r,m):
    a=theta
    for j in range(m):
        b=r*(1-j/m)**.63
        a+=(theta-a)*.21+np.random.randn()*.24
        xx,yy=x+np.cos(a)*8,y+np.sin(a)*8
        ox,oy=(x//N)*N,(y//N)*N
        for xp in [-N,0,N]:
            for yp in [-N,0,N]:
                draw.line((x-ox+xp,y-oy+yp,xx-ox+xp,yy-oy+yp),fill=int(min(254,b*100)),width=max(1,int(b)))
        if m>8 and b>.85 and np.random.rand()<.143:
            branch(xx,yy,a+np.random.choice([-1,1])*np.random.uniform(.35,1.1),b*.65,int(np.random.uniform(.28,.83)*m))
        x,y=xx,yy
for j in range(21):
    branch(np.random.rand()*N,np.random.rand()*N,np.random.rand()*6.28,np.random.uniform(1.75,4.6),np.random.randint(37,106))
line=np.array(veins)/255
line=gauss(line,1.5,mode='wrap')*.7+gauss(line,5,mode='wrap')*1.58
pigment=135+fb(2)*5+fb(6)*8+fb(13)*9+fb(40)*16+fb(80)*12-125*line
dX,dY=[np.roll(bump,1,j)-np.roll(bump,-1,j) for j in (1,0)]
normal=np.stack((128+dX*43,128+dY*43,pigment),axis=-1).clip(0,255)
Image.fromarray(normal.astype(np.uint8)).save('art/tissue.jpg',quality=94,subsampling=0)
