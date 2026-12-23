from mh import *
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
b=base()
def comps(f,n):
    e=np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]); return connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)))[1]
if __name__=='__main__':
  for r in sorted(glob.glob(MHD+'clothes/*/*.npz')):
    p=Prenda(r[:-4]); g=0 if 'female' in r else 1; V=b['v']+macro(g); V[:,1]-=V[:13380,1].min(); P=p.pon(V); l=comps(p.f,len(p.v)); print(os.path.basename(r))
    for k in np.unique(l):
        s=l[p.f[:,0]]==k
        if s.sum()<30: continue
        u=p.t[p.ft[s]].reshape(-1,2); print('   ',k,s.sum(),'y',P[l==k,1].min().round(1),P[l==k,1].max().round(1),'x',P[l==k,0].min().round(1),P[l==k,0].max().round(1),'uv',u.min(0).round(2),u.max(0).round(2))
