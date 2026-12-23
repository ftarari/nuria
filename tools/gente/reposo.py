# Postura de reposo propia: brazos caídos y manos relajadas. MakeHuman viene con los brazos en cruz a medias y los dedos
# abiertos; si se deja así, los hombros se hinchan al bajarlos. Aquí se baja todo con suavizado (delta mush) y se guarda ya puesto.
from mh import *
from andares import HUESOS, giro
from scipy.spatial.transform import Rotation as R
from scipy.sparse import coo_matrix, diags, eye
rig=json.load(open(MPD+'rigs/standard/rig.game_engine.json')); rig=rig.get('bones',rig)
b=base(); NV=19158; cubo={n:np.unique(b['f'][b['g']==i]) for i,n in enumerate(b['names']) if n.startswith('joint')}
def punto(V,e):
    if e['strategy']=='CUBE': return V[cubo[e['cube_name']]].mean(0)
    if e['strategy']=='VERTEX': return V[e['vertex_index']]
    if e['strategy']=='MEAN': return V[e['vertex_indices']].mean(0)
    raise Exception(e)
BO=[]; 
def _ord(n):
    if n in BO: return
    p=rig[n].get('parent')
    if p: _ord(p)
    BO.append(n)
for n in rig: _ord(n)
PA=[BO.index(rig[n]['parent']) if rig[n].get('parent') else -1 for n in BO]; IB={n:i for i,n in enumerate(BO)}
_W=json.load(open(MPD+'rigs/standard/weights.game_engine.json'))['weights']; WF=np.zeros((NV,len(BO)))
for k,L in _W.items():
    for v,w in L: WF[v,IB[k]]+=w
_s=WF.sum(1); print('sin peso',int((_s[:13380]<.01).sum()),int((_s[13380:]<.01).sum())); WF[_s>0]/=_s[_s>0][:,None]; WF[_s<=0,IB['spine_01']]=1
u=lambda v:v/np.linalg.norm(v)
def cab(V): return np.array([punto(V,rig[n]['head']) for n in BO]),np.array([punto(V,rig[n]['tail']) for n in BO])
def giros(V): # una sola vez, con el cuerpo medio: así las formas se siguen pudiendo sumar
    H,T=cab(V); G=[R.identity()]*len(BO); d=lambda n:u(T[IB[n]]-H[IB[n]]); D={}
    for l,g in(('l',1.),('r',-1.)):
        rz=lambda a:R.from_rotvec([0,0,-g*np.radians(a)]); cl=rz(5); D['clavicle_'+l]=cl
        ua=giro(cl.apply(d('upperarm_'+l)),np.array([g*np.sin(np.radians(12)),-np.cos(np.radians(12)),.0])); GU=ua*cl
        la=giro(GU.apply(d('lowerarm_'+l)),u(np.array([g*.09,-1.,.2]))); GL=la*GU; D['upperarm_'+l]=GU; D['lowerarm_'+l]=GL
        i,p,m,k=(H[IB[x+l]] for x in('index_01_','pinky_01_','middle_01_','hand_')); n=u(np.cross(m-k,i-p)*g); f=u(m-k); n=u(n-f*(n@f)) # palma
        # mano: sigue al antebrazo, palma hacia el muslo y un poco hacia atrás
        f1=u(np.array([g*.03,-1.,.12])); n1=np.array([-g*.93,0,-.36]); n1=u(n1-f1*(n1@f1)); X=np.stack([f,n,np.cross(f,n)],1); Y=np.stack([f1,n1,np.cross(f1,n1)],1); HG=R.from_matrix(Y@X.T); D['hand_'+l]=HG
        # antebrazo: la mitad del giro de la mano
        e=GL.apply(d('lowerarm_'+l)); q=(HG*GL.inv()).as_quat(); a=2*np.arctan2(q[:3]@e,q[3]); a=(a+np.pi)%(2*np.pi)-np.pi; D['lowerarm_'+l]=R.from_rotvec(e*a*.45)*GL; print(l,'giro de muñeca',np.degrees(a).round())
        dm=u(T[IB['middle_01_'+l]]-H[IB['middle_01_'+l]])
        for z,(ab,c1,c2,c3) in dict(index=(.75,20,26,14),middle=(0,27,32,18),ring=(.75,33,36,20),pinky=(.8,38,38,22)).items():
            q=IB[f'{z}_01_{l}']; dd=u(T[q]-H[q]); pl=lambda v:u(v-n*(v@n)); ang=np.arctan2(np.cross(pl(dd),pl(dm))@n,pl(dd)@pl(dm))*ab; s=R.from_rotvec(n*ang); ax=u(np.cross(s.apply(dd),n)); ac=0; 
            for j,c in enumerate((c1,c2,c3)): ac+=c; D[f'{z}_0{j+1}_{l}']=HG*R.from_rotvec(ax*np.radians(ac))*s
        q=IB['thumb_01_'+l]; dd=u(T[q]-H[q]); ax=u(np.cross(dd,u(f*.8+n*.5))); ac=0
        for j,c in enumerate((16,14,12)): ac+=c; D[f'thumb_0{j+1}_{l}']=HG*R.from_rotvec(ax*np.radians(ac))
    for i,nn in enumerate(BO): G[i]=D[nn] if nn in D else (G[PA[i]] if PA[i]>=0 else R.identity())
    return np.array([x.as_matrix() for x in G])
VM_=b['v']+.5*macro(0)+.5*macro(1); GR=giros(VM_)
def fk(H,T):
    P=H.copy()
    for i,p in enumerate(PA):
        if p>=0: P[i]=P[p]+GR[p]@(H[i]-H[p])
    return P,P+np.einsum('nij,nj->ni',GR,T-H)
def lbs(X,W,H,P): # X (n,3), pesos (n,huesos)
    t=P-np.einsum('nij,nj->ni',GR,H); M=np.einsum('nb,bij->nij',W,GR); return np.einsum('nij,nj->ni',M,X)+W@t
_e=np.concatenate([b['f'][:,[i,(i+1)%4]] for i in range(4)]); _e=np.concatenate([_e,_e[:,::-1]]); _e=_e[_e[:,0]!=_e[:,1]]; _A=(coo_matrix((np.ones(len(_e)),(_e[:,0],_e[:,1])),shape=(NV,NV)).tocsr()>0).astype(float); LA=diags(1/np.maximum(1,np.asarray(_A.sum(1)).ravel()))@_A
_vec=np.array([_A.indices[_A.indptr[i]] if _A.indptr[i+1]>_A.indptr[i] else i for i in range(NV)])
def lisa(X,n=14):
    for _ in range(n): X=.5*X+.5*(LA@X)
    return X
def marco(S):
    n=normales(S,b['f']); t=S[_vec]-S; t-=n*(t*n).sum(1)[:,None]; t/=np.maximum(1e-9,np.linalg.norm(t,axis=1))[:,None]; return np.stack([t,n,np.cross(t,n)],2)
_br=[i for i,n in enumerate(BO) if any(k in n for k in('clavicle','upperarm','lowerarm'))]; _mk=np.clip(lisa(np.clip(WF[:,_br].sum(1)*3,0,1)[:,None],3)[:,0],0,1)
_dd=[i for i,n in enumerate(BO) if any(k in n for k in('index','middle','ring','pinky','thumb','hand'))]; _mk*=1-np.clip(WF[:,_dd].sum(1),0,1)
def posa(V): # cuerpo completo -> (en reposo, sólo huesos, cabezas, puntas)
    H,T=cab(V); P,Q=fk(H,T); X=lbs(V,WF,H,P); S0,S1=lisa(V),lisa(X); d=np.einsum('nji,nj->ni',marco(S0),V-S0); Y=S1+np.einsum('nij,nj->ni',marco(S1),d); Y=X+(Y-X)*_mk[:,None]; return Y,X,P,Q,H
def posa_prenda(p,V): # la prenda se ajusta en la postura original y se baja con el cuerpo
    Y,X,P,Q,H=posa(V); G=p.pon(V); w=np.maximum(0,p.w); w=w/np.maximum(1e-9,w.sum(1))[:,None]; W=(WF[p.r]*w[:,:,None]).sum(1); return lbs(G,W,H,P)+((Y-X)[p.r]*w[:,:,None]).sum(1),Y
N={'dedos1':'middle_01','dedos2':'middle_02','pulgar':'thumb_01'}
def nom(h):
    for k,v in N.items():
        if h.startswith(k): return v+h[-2:]
    return h
def articula(V): # V: cuerpo en la postura original; devuelve las articulaciones ya en reposo
    H,T=cab(V); P,Q=fk(H,T); r={h:(P[IB[nom(h)]],Q[IB[nom(h)]]) for h in HUESOS}
    for l,g in(('l',1),('r',-1)):
        i,p,m,k=(P[IB[x+l]] for x in('index_01_','pinky_01_','middle_01_','hand_')); r['palma_'+l]=u(np.cross(m-k,i-p)*g); r['mano_'+l]=(i,p,m,k)
    return r
