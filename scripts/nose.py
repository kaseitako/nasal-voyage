"""Bake a smoothed, navigable cast of the air spaces. x = subject's left,
y = superior, z = posterior here. Dimensions and ostia adapted for flying."""
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes
import fast_simplification
import gzip, struct, os
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/..')
def soft(a,b,k):
    return np.minimum(a,b)-np.maximum(k-np.abs(a-b),0)**2*(.25/k)
def shape(X,Y,Z):
    sin=np.sin;cos=np.cos
    # slight undulation of the septum and the walls
    x = abs(X+.18*sin(Z*.28+Y*.22)+.09*cos(Z*.6-Y*.41))
    y=Y+.23*sin(.41*Z-.3*x)+.14*cos(x*.75+Z*.36)
    z=Z+.28*sin(x*.74+y*.5)
    def egg(a,b,c,u,v,w,n=2,t=0,s=0):
        return ((abs((x-a+(y-b)*s)/u)**n+abs((y-b+(z-c)*t)/v)**n+abs((z-c)/w)**n)**(1/n)-1)*min(u,v,w)
    def run(path,k):
        D=100.
        for p,q in zip(path,path[1:]):
            a,b,c,r=p
            i,j,l,h=np.subtract(q,p)
            e=np.clip(((x-a)*i+(y-b)*j+(z-c)*l)/(i*i+j*j+l*l),0,1)
            D=soft(D, np.sqrt((x-a-i*e)**2+(y-b-j*e)**2+(z-c-l*e)**2)-r-h*e,k)
        return D
    # inferior passage and vestibule
    d=egg(6.9,1.75,30,6.28,6.35,33,3.3)
    d=soft(d,egg(6.35,.9,3,5.55,5.9,11,2.5,-.32),1.65)
    d=soft(d,egg(6.6,-2.45,-2.95,4.85,5.14,4.4,2.3,-.44),1.75)
    # The two external nares angle forward and down. Carry their oval
    # cross sections out of the meshing box so that neither has an end cap.
    outward=-.8*z-.6*y
    oval=np.hypot(x-6.55,.88*(.8*y-.6*z-.12))
    naris=np.maximum(3.5-outward,oval-3.32+.060*(outward-7))
    d=soft(d,naris,1.16)
    # the tall nasal vault
    d=soft(d,egg(7.05,9.0,34.7,6.32,11.65,28.9,2.6,-.08,.041),1.75)
    d=soft(d,egg(4.72,18.7,39,3.92,6.7,20,2.45,-.035),1.4)
    d=soft(d,egg(9,8.5,25,5.6,6.8,13,2.2),1.65)
    # safeguard the partition all the way up to the two choanae
    d=-soft(-d,x-.78-.19*cos(.31*Z+.37*y),.75)
    # three long, curling ridges on each lateral wall
    low=egg(12.65,.78,32.6,6.26,3.17,21.35,2.55,-.015,.20)
    low=soft(low,egg(10.24,1.39,21.25,4.0,3.22,8.6,2.25,.08,-.10),1.7)
    low=soft(low,egg(12.,2.73,34,4.6,2.0,18,2.3,.018,.1),1)
    d=-soft(-d,low,1.24)
    mid=egg(10.66,12,36.5,5.2,3.46,18.4,2.42,-.115,-.22)
    mid=soft(mid,egg(8.56,11.52,31,3.74,3.85,11.3,2.18,.035,-.19),1.25)
    mid=soft(mid,egg(11.5,15.0,34.2,3.0,4,12,2.2,-.18),1.48)
    d=-soft(-d,mid,1.14)
    d=-soft(-d,egg(8.2,19.22,45.8,4.48,2,10.6,2.3,-.06,-.18),.85)
    # nasopharynx behind septum and upper end of the throat
    d=soft(d,egg(0,3.5,66.8,11.1,10.2,7.94,2.5,.22),2.3)
    d=soft(d,egg(0,-6.8,68.9,9.02,11.4,6.9,2.5,.28),2.6)
    # Continue downward past the base of the volume into the oropharynx.
    throat=np.hypot(.78*x,z-69.6+.09*(y+14))-4.92-.053*(y+14)
    d=soft(d,np.maximum(y+9.,throat),1.52)
    # maxillary sinus, opening high on its medial wall in middle meatus
    antrum=egg(24,1.4,32.3,8.85,11.4,13,2.28,.125,-.148)
    antrum=soft(antrum,egg(27.5,-.45,34,6.5,8.9,9.1,2.2),2)
    d=soft(d,antrum,1.0)
    d=soft(d,run([(10.7,6.78,27,1.89),(15.5,7.48,29,2.04),(19.8,6.55,30,2.3)],.38),1.32)
    # frontal recess, paired lobulated spaces behind the forehead
    d=soft(d,run([(10.5,11.7,17,2.44),(10.,19.,15,2.28),(8.2,24.5,15.4,2.06),(8.2,31.,15.9,2.45)],.36),1.2)
    for a,b,c,u,v,w in [(7.5,34,16,6.42,8.8,5.4),(14.3,33.7,17,5.7,6.5,4.8),(11,39,15.6,4.2,5.74,3.7),(17,31.4,18,4.85,3.85,3.8)]:
        d=soft(d,egg(a,b,c,u,v,w),1.4)
    # a cluster of connected ethmoid cells (simplified)
    for a,b,c,u,v,w in [(15.6,19.3,25.6,4.36,5.48,4.8),(18.4,21.1,31.3,4,4.3,4.57),(14.3,23.2,32.95,3.65,4,4.8),(15.6,18.5,36,4.25,4.,4.7),(14.2,21,42,4.16,4.7,4.95),(13.65,19.8,47,3.85,4.8,4.7)]:
        d=soft(d,egg(a,b,c,u,v,w),.86)
    d=soft(d,run([(11,9.7,19,1.76),(14.36,13.3,21,1.91),(15.36,18.56,25,2.)],.4),1.15)
    d=soft(d,run([(8.2,16.8,46,1.6),(13.8,17.32,46.5,1.9)],.34),1.04)
    # sphenoid sinus/posterosuperior recess
    d=soft(d,egg(7.62,22.36,64.2,6.48,6.91,7.6,2.42,-.18,-.068),1.)
    d=soft(d,egg(11.28,21.9,66.5,4.52,5.25,5.75),1.32)
    d=soft(d,run([(4.15,21.5,51.7,1.9),(5.36,22.68,56.94,1.91),(6,23,61,2.3)],.3),1.05)
    detail=.102*cos(x*1.33+y*.41-z*.6)*sin(y*1.43+z*.45)+.075*cos(z*1.49+x*.6)*sin(x*.9-y*2)+.13*cos(.7*z+x*.93+y*.62)
    return (d+detail).astype('f')
def field(res):
    base=np.array([-37,-21,-11])
    size=np.array([74,69,90])
    dims=size*res+1
    f=np.empty(dims,'f')
    for a in range(0,len(f),10):
        x,y,z=np.ogrid[a:min(len(f),a+10),0:dims[1],0:dims[2]]
        f[a:a+10]=shape(x.astype('f')/res+base[0],y.astype('f')/res+base[1],z.astype('f')/res+base[2])
    return f
base=np.array([-37,-21,-11])
res=3
f=field(res)
print('field',f.shape,flush=True)
f=gaussian_filter(f,.68)
vv,ff,_,_=marching_cubes(f,0,method='lorensen',allow_degenerate=False)
v,tri=fast_simplification.simplify(vv,ff,target_count=106000,agg=5)
v=v.astype('f')
def at(a,p): return map_coordinates(a,p.T,order=1,mode='nearest')
normal=-np.stack([at(np.gradient(f,axis=i),v) for i in range(3)],axis=-1)
normal/=np.linalg.norm(normal,axis=1,keepdims=True)
e=v[tri[:100]]
if (np.cross(e[:,1]-e[:,0],e[:,2]-e[:,0])*normal[tri[:100,0]]).sum()<0: tri=tri[:,::-1]
# smooth ambient illumination by sampling nearby volumes at two scales
occ=np.zeros(len(v))
for a,k in [(1.35,.38),(3.8,.62)]:
    ff=gaussian_filter((f[::2,::2,::2]<0).astype('f'),a*res/2)
    occ+=k*np.clip((at(ff,v*.5)-.08)*1.52,0,1)
pos=v/res+base
# wrap lights around folds to approximate light diffusing through tissue
lights=[
    (6,-1,-2,6.3, .44,.04),(8.6,-3.2,-4.,4.55,.84,.07),
    (7.8,3.9,9.35,5.5,1.06,.06),(4.8,8.2,15.9,5.6,1.06,.04),
    (4,-2,20.25,4, .89,.12),(7.5,6.5,24.6,6.3,.08,1.28),(4,5,20,4,.34,.45),(3.4,5.6,34.,6.,1.1,.13),
    (3.5,15,34,6.,.8,.24),(4.6,20.,45.,4.6,.85,.06),(7,-2.4,43,6.4,.68,.19),
    (6.5,8.6,49,6.5,.7,.08),(5.2,4.25,56.6,5.3,.29,.82),(0,5.5,68,8,1,.04),(0,-10,69,7,.25,1.2),
    (2.6,-11.,66.,6.4,.93,.08),
    (18,7,29,4.2,.8,.35),(26,3.8,28.5,7,.97,.05),(24,-4.2,39,7,.14,1.16),
    (9.72,19.4,16,4,.78,.15),(8,32.4,14.8,5,.85,.06),(14,37,16,4,.13,.92),
    (15.4,19.5,24.4,4.4,.15,.98),(15.5,22.5,32.5,3.8,.94,.08),(14,19,43,4.83,.36,.73),
    (5.,23,56.,3.5,.92,.08),(10,22,67,5,.22,1.21)]
baked=np.zeros((len(v),3))
baked[:,0]=occ
for x,y,z,r,w,c in lights:
    delta=[x,y,z]-np.column_stack([abs(pos[:,0]),pos[:,1:]])
    d=np.linalg.norm(delta,axis=1)
    idx=d<r*2.8
    dirs=delta[idx]/d[idx,None]
    dirs[:,0]*=np.sign(pos[idx,0])
    nd=np.sum(normal[idx]*dirs,axis=1)
    a=np.clip((nd+.43)/1.43,0,1)
    obstruct=np.zeros_like(a)
    for t in np.linspace(.18,.87,7):
        obstruct=np.maximum(obstruct,at(f,v[idx]+dirs*d[idx,None]*res*t))
    fall=np.exp(-(d[idx]/r)**2*1.24)*(.31+.79*a)/(1+.68*obstruct**2)
    baked[idx,1]+=fall*w
    baked[idx,2]+=fall*c
print('mesh',v.shape,tri.shape,'baked min,max',baked.min(axis=0),baked.max(axis=0),flush=True)

# resample to half a unit (stored as signed bytes)
vol=np.empty((149,139,181),np.int8)
for i in range(len(vol)):
    a,b=np.mgrid[0:139,0:181]
    vol[i]=np.clip(np.round(map_coordinates(f,[0*a+i*1.5,a*1.5,b*1.5],order=1)*26),-127,54).astype(np.int8)
with gzip.open('art/model.gz','wb',compresslevel=8) as out:
    out.write(struct.pack('<2I',len(pos),len(tri)))
    out.write(np.round(pos*350).astype('<i2').tobytes())
    out.write(np.round(normal*127).astype('i1').tobytes())
    out.write(np.round(np.clip(baked*[255,170,186],0,255)).astype('u1').tobytes())
    out.write(tri.astype('<u2').tobytes())
    out.write(vol.tobytes())
np.save('scratch/vol.npy',vol)
