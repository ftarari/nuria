# Construye el maniquí: malla del cuerpo aligerada, formas, huesos y pesos. Deja todo en sal/cuerpo.pkl
import pickle, subprocess, sys, os, tempfile, shutil
from mh import *
from huesos import articula, HUESOS
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from rutas import SAL, AQUI
os.makedirs('/tmp/lod',exist_ok=True)
def lod(piezas): # [(pos, attr, idx, lock|None, niveles, pesos)] -> por pieza, lista de índices por nivel
    J=[];blob=[];D=tempfile.mkdtemp()
    for p,a,i,l,n,w in piezas:
        J.append(dict(n=len(p),m=int(i.size),na=a.shape[1],w=w,lock=l is not None,niveles=n)); blob+=[p.astype('f4').tobytes(),a.astype('f4').tobytes(),i.astype('u4').tobytes()]+([l.astype('u4').tobytes()] if l is not None else [])
    json.dump(J,open(D+'/ped.json','w')); open(D+'/ped.bin','wb').write(b''.join(blob))
    subprocess.run(['node','lod.mjs',D],cwd=AQUI,check=True)
    r=json.load(open(D+'/sal.json')); d=np.fromfile(D+'/sal.bin',dtype='u4'); shutil.rmtree(D)
    return [[d[x['off']:x['off']+x['m']].reshape(-1,3).astype(int) for x in q] for q in r]
def esquinas(f,ft): # vértices únicos (posición, uv) y triángulos
    k=np.stack([f.ravel(),ft.ravel()],1); u,inv=np.unique(k,axis=0,return_inverse=True); q=inv.reshape(-1,4)
    t=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]); p=u[:,0][t]; t=t[(p[:,0]!=p[:,1])&(p[:,1]!=p[:,2])&(p[:,0]!=p[:,2])]; return u,t
b=base()
def _s(*p): return sum(k*(target(x)+(target(x.replace('l-','r-',1) if '/l-' in x else x) if '/l-' in x else 0)) for x,k in p)
# cuerpo medio de mujer y de hombre: algo menos anchos de hombros que los de MakeHuman
AF=_s(('torso/measure-shoulder-dist-decr',.55),('arms/l-upperarm-shoulder-muscle-decr',.8),('arms/l-upperarm-fat-decr',.5),('torso/torso-scale-horiz-decr',.12)); AM=_s(('torso/measure-shoulder-dist-decr',.25),('arms/l-upperarm-shoulder-muscle-decr',.5))
FA=macro(0,mus=.42,peso=.44,prop=.7)+AF; MA=macro(1,mus=.46,peso=.48,prop=.6)+AM
VF=b['v']+FA; VM=b['v']+MA; V0=(VF+VM)/2
def pesos28():
    W=json.load(open(MPD+'rigs/standard/weights.game_engine.json'))['weights']; D=np.zeros((19158,28)); H={h:i for i,h in enumerate(HUESOS)}
    for k,L in W.items():
        l=k[-2:]; h=k
        if k=='Root': h='pelvis'
        elif k.startswith('thumb'): h='pulgar'+l
        elif k.split('_')[0] in('index','middle','ring','pinky'): h=('dedos1' if '_01' in k else 'dedos2')+l
        for v,w in L: D[v,H[h]]+=w
    s=D.sum(1); D[s>0]/=s[s>0][:,None]; return D
W28=pesos28()
if __name__=='__main__':
    f=b['f'][:13378]; ft=b['ft'][:13378]; t=b['t']
    e=np.concatenate([ft[:,[i,(i+1)%4]] for i in range(4)]); l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(t),)*2))[1][ft[:,0]]
    REG={'cabeza':[0],'tronco':[2],'manos':[4,7],'pies':[5,8]}
    meta={'cabeza':[(3900,1),(1000,1),(420,1)],'tronco':[(2700,1),(760,1),(300,1)],'manos':[(1240,1),(300,1),(96,1)],'pies':[(400,1),(120,1),(40,1)]}
    dom=W28.argmax(1)
    P=[];U=[]
    import reposo; H_,_=reposo.cab(V0); codo=[H_[reposo.IB['lowerarm_'+l]] for l in 'lr']
    for r,I in REG.items():
        s=np.isin(l,I); u,tr=esquinas(f[s],ft[s]); uv=t[u[:,1]]
        # los bordes entre zonas se conservan iguales en las dos: se bloquean solo los de la malla abierta
        lk=None if r!='tronco' else (np.min([np.linalg.norm(V0[u[:,0]]-c_,axis=1) for c_ in codo],0)<.95).astype(int); print(r,0 if lk is None else lk.sum()); P.append((V0[u[:,0]],uv,tr,lk,[dict(tris=a,err=e_,desde=k>0,op=['LockBorder'] if k<2 else []) for k,(a,e_) in enumerate(meta[r])],[.6,.6])); U.append((u,uv))
    R=lod(P)
    usados=np.unique(np.concatenate([u[np.unique(q[0]),0] for (u,_),q in zip(U,R)])); 
    # niveles 1 y 2 usan un subconjunto de los vértices del nivel 0 solo si el propio simplificador los conservó: se añaden los que falten
    usados=np.unique(np.concatenate([usados]+[u[np.unique(x),0] for (u,_),q in zip(U,R) for x in q[1:]]))
    inv=-np.ones(19158,int); inv[usados]=np.arange(len(usados)); print('jaula',len(usados))
    piezas={}
    for (r,I),(u,uv),q in zip(REG.items(),U,R):
        v=np.unique(np.concatenate([x.ravel() for x in q])); m=-np.ones(len(u),int); m[v]=np.arange(len(v)); piezas[r]=dict(c=inv[u[v,0]],uv=uv[v],lod=[m[x] for x in q]); print(r,len(v),[len(x) for x in q])
    jaula=np.concatenate([piezas[r]['c'][piezas[r]['lod'][0]] for r in REG])
    pickle.dump(dict(base=usados,piezas=piezas,jaula=jaula),open(SAL+'cuerpo.pkl','wb'))
