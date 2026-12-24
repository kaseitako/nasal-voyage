import numpy as np
import gzip,struct
from scipy.ndimage import distance_transform_edt, label, gaussian_filter
from pathlib import Path
p=Path("art/model.gz")
b=gzip.decompress(p.read_bytes())
n,t=struct.unpack('<2I',b[:8])
start=8+n*12+t*6
v=np.frombuffer(b[start:],np.int8).reshape((149,139,181))
d=(distance_transform_edt(v<0)-distance_transform_edt(v>=0)-np.where(v<0,.5,-.5))*.5
d=gaussian_filter(d,.66)
for a in [.75,1,1.25]:
    l,n=label(d[::2,::2,::2]>a)
    print(a,n,sorted(np.bincount(l.flatten()))[-5:])
new=np.clip(np.round(d*32),-14,127).astype('i1')
np.save('scratch/d.npy',new)
p.write_bytes(gzip.compress(b[:start]+new.tobytes(),compresslevel=7))
