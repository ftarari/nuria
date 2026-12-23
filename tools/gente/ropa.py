# Piezas que se ponen sobre el maniquí: ropa, pelo, ojos… Cada vértice queda atado a un triángulo de la jaula
from arma import *
from comp import comps
import reposo
from scipy.spatial import cKDTree
C=pickle.load(open(SAL+'cuerpo.pkl','rb')); JT=C['jaula']; JB=C['base']
def cerca_tri(p,A,B_,C_): # punto más cercano de cada triángulo (n,k,3) a p (n,1,3): baricéntricas y distancia
    ab=B_-A;ac=C_-A;ap=p-A; d1=(ab*ap).sum(-1);d2=(ac*ap).sum(-1); bp=p-B_;d3=(ab*bp).sum(-1);d4=(ac*bp).sum(-1); cp=p-C_;d5=(ab*cp).sum(-1);d6=(ac*cp).sum(-1)
    va=d3*d6-d5*d4;vb=d5*d2-d1*d6;vc=d1*d4-d3*d2; den=va+vb+vc; den=np.where(abs(den)<1e-12,1e-12,den); v=vb/den;w=vc/den
    c=lambda m,x,y: (v.__setitem__(m,x[m]),w.__setitem__(m,y[m]))
    z=np.zeros_like(v);o=z+1; sf=lambda a,b:a/np.where(abs(b)<1e-12,1e-12,b)
    m=(vc<=0)&(d1>=0)&(d3<=0); c(m,sf(d1,d1-d3),z); m=(vb<=0)&(d2>=0)&(d6<=0); c(m,z,sf(d2,d2-d6)); m=(va<=0)&(d4-d3>=0)&(d5-d6>=0); q=sf(d4-d3,(d4-d3)+(d5-d6)); c(m,1-q,q)
    m=(d1<=0)&(d2<=0); c(m,z,z); m=(d3>=0)&(d4<=d3); c(m,o,z); m=(d6>=0)&(d5<=d6); c(m,z,o)
    x=A+ab*v[...,None]+ac*w[...,None]; return v,w,np.linalg.norm(p-x,axis=-1)
def ata(P,V,permit=None): # P: puntos sobre V, los dos en reposo; (base completa) -> tri de la jaula, bari (v,w), desplazamiento
    Q=V[JB]; T=JT if permit is None else JT[permit]; c=Q[T].mean(1); k=min(40,len(T)); _,i=cKDTree(c).query(P,k=k); A,B_,C_=(Q[T[i,j]] for j in range(3)); v,w,d=cerca_tri(P[:,None,:],A,B_,C_); j=d.argmin(1); r=np.arange(len(P)); t=T[i[r,j]]; v=v[r,j];w=w[r,j]
    x=Q[t[:,0]]*(1-v-w)[:,None]+Q[t[:,1]]*v[:,None]+Q[t[:,2]]*w[:,None]; return t,np.stack([v,w],1),P-x
_AB=[8,9,10,11,12,15,16,17,18,19]; TB=W28[JB][:,_AB].sum(1)[JT].mean(1) # antebrazo y mano
def ata_b(P,V,W): # con los brazos caídos, la mano roza la cadera: que la falda no se ate a la mano ni la manga a la cadera
    w=W[:,_AB].sum(1); t,bc,of=ata(P,V)
    for q,per in((w<.3,TB<.3),(w>.6,TB>.4)):
        if q.any(): t[q],bc[q],of[q]=ata(P[q],V,np.where(per)[0])
    return t,bc,of
def cuatro(D): # los cuatro huesos que más pesan
    i=np.argsort(-D,axis=1)[:,:4]; w=np.take_along_axis(D,i,1); w/=np.maximum(1e-9,w.sum(1))[:,None]; q=np.round(w*255).astype(int); q[:,0]+=255-q.sum(1); i[q==0]=0; return i.astype('u1'),q.astype('u1')
NJ=None
def tapa(pos,tri,V,lejos=.9): # vértices de la jaula que quedan debajo de la prenda
    from scipy.spatial import cKDTree
    Q=V[JB]; n=np.zeros_like(Q); a,b_,c=(Q[JT[:,i]] for i in range(3)); fn=np.cross(b_-a,c-a)
    for i in range(3): np.add.at(n,JT[:,i],fn)
    n/=np.maximum(1e-9,np.linalg.norm(n,axis=1))[:,None]; A,B_,C_=(pos[tri[:,i]] for i in range(3)); hit=np.zeros(len(Q),bool); e1=B_-A;e2=C_-A
    for s in range(0,len(Q),256):
        o=Q[s:s+256,None]-n[s:s+256,None]*.12; d=n[s:s+256,None]; h=np.cross(d,e2[None]); det=(e1[None]*h).sum(-1); ok=abs(det)>1e-10; inv=np.where(ok,1/np.where(ok,det,1),0); q=o-A[None]; u=(q*h).sum(-1)*inv; z=np.cross(q,e1[None]); v=(d*z).sum(-1)*inv; t=(e2[None]*z).sum(-1)*inv; hit[s:s+256]=(ok&(u>=-.001)&(v>=-.001)&(u+v<=1.001)&(t>0)&(t<lejos)).any(1)
    hit&=W28[JB][:,[9,10,11,12,16,17,18,19]].sum(1)<.5 # las manos nunca se tapan
    def veci(h,todo): # crecer o encoger un anillo por la jaula
        r=h.copy()
        for i in range(3):
            j=(i+1)%3; x,y=JT[:,i],JT[:,j]
            if todo: r[x[~h[y]]]=False; r[y[~h[x]]]=False
            else: r[x[h[y]]]=True; r[y[h[x]]]=True
        return r
    hit=hit|(veci(veci(veci(veci(hit,0),0),1),1)&(abs(Q[:,0])>.8)) # se cierran los huecos pequeños de las axilas, no la abertura de delante
    # un anillo de margen hacia dentro
    m=hit.copy(); 
    for i in range(3):
        j=(i+1)%3; x,y=JT[:,i],JT[:,j]; m[x[~hit[y]]]=False; m[y[~hit[x]]]=False
    return m
def pieza(p,sel,V,tris,Wv=None,bb=None,attr=[.8,.8],lejos=.9,tapar=True,err=1,fuera=0,cambia=None): # p: Prenda
    """sel: caras (máscara). V: forma de referencia. tris: triángulos por nivel"""
    M,VP=malla(p,sel,V,fuera); 
    if cambia: M=cambia(M)
    return remata(M,VP,tris,bb,attr,lejos,tapar,err)
def malla(p,sel,V,fuera=0): # la prenda ya puesta y en reposo, como listas de vértices
    f=p.f[sel]; P,VP=reposo.posa_prenda(p,V)
    if fuera: P=saca(P,f,VP,fuera)
    u,tr=esquinas(f,p.ft[sel]); q=u[:,0]; return dict(P=P[q],W=(W28[p.r[q]]*np.maximum(0,p.w[q])[:,:,None]).sum(1),uv=p.t[u[:,1]],T=tr),VP
def recorta(M,s): # se queda con s>0, cortando los triángulos por donde pasa
    T=M['T']; n=len(s); K=[k for k in M if k!='T']; new={}; ex=[]; out=[]
    def corte(i,j):
        k=(min(i,j),max(i,j))
        if k not in new: a=s[k[0]]/(s[k[0]]-s[k[1]]); new[k]=n+len(ex); ex.append((k[0],k[1],a))
        return new[k]
    d=(s>0)[T]; out=[T[d.all(1)]]
    for t in T[d.any(1)&~d.all(1)]:
        q=[]
        for a in range(3):
            i,j=t[a],t[(a+1)%3]
            if s[i]>0: q.append(i)
            if (s[i]>0)!=(s[j]>0): q.append(corte(i,j))
        out.append(np.array([[q[0],q[a],q[a+1]] for a in range(1,len(q)-1)]))
    T=np.concatenate(out); R_={}
    e=np.array(ex) if ex else np.zeros((0,3)); i,j,a=e[:,0].astype(int),e[:,1].astype(int),e[:,2:]; A1=lambda k:a if M[k].ndim>1 else a[:,0]
    for k in K: R_[k]=np.concatenate([M[k],M[k][i]*(1-A1(k))+M[k][j]*A1(k)])
    u=np.unique(T); m=-np.ones(len(R_['P']),int); m[u]=np.arange(len(u)); return {**{k:v[u] for k,v in R_.items()},'T':m[T]}
def remata(M,VP,tris,bb=None,attr=[.8,.8],lejos=.9,tapar=True,err=1,lods=None,giro_ok=False): # niveles, atadura a la jaula, pesos
    uv=M['uv']; P=M['P']
    if bb is None: a,z=uv.min(0),uv.max(0); m=.006; bb=[a[0]-m,a[1]-m,z[0]+m,z[1]+m]
    uv=(uv-bb[:2])/(np.array(bb[2:])-bb[:2]); L=lods or lod([(P,uv,M['T'],None,[dict(tris=x*(2.4 if k==2 else 1),err=err,desde=k>0) for k,x in enumerate(tris)],attr)])[0]
    # triángulos que el aligerado ha dejado del revés
    T=M['T']; _,wd=np.unique(np.round(P*2000).astype(int),axis=0,return_inverse=True); wd=wd.ravel(); fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N_=np.zeros((wd.max()+1,3)); [np.add.at(N_,wd[T[:,i]],fn) for i in range(3)]; N_=N_[wd]; N_/=np.maximum(1e-12,np.linalg.norm(N_,axis=1))[:,None]; Q=[]
    for q in L: g=np.cross(P[q[:,1]]-P[q[:,0]],P[q[:,2]]-P[q[:,0]]); g/=np.maximum(1e-12,np.linalg.norm(g,axis=1))[:,None]; c_=(g*N_[q].mean(1)).sum(1); Q.append(q[c_>-.35] if giro_ok else q); 
    if giro_ok: L=Q
    v=np.unique(np.concatenate([x.ravel() for x in L])); m=-np.ones(len(P),int); m[v]=np.arange(len(v)); L=[m[x] for x in L]; pos=P[v]; t,bc,of=ata_b(pos,VP,M['W'][v])
    _,weld=np.unique(np.round(pos*2000).astype(int),axis=0,return_inverse=True); prim={}; w=np.array([prim.setdefault(x,i) for i,x in enumerate(weld.ravel())]); t,bc,of=t[w],bc[w],of[w]; M['W']=np.asarray(M['W']); M['W'][v]=M['W'][v][w] # los dos bordes de una costura, atados al mismo sitio
    r=dict(t=t,bc=bc,of=of,uv=uv[v],sw=cuatro(M['W'][v]),lod=L,weld=w,bb=bb,pos=pos)
    if 'al' in M: r['al']=M['al'][v]
    if tapar: r['tapa']=tapa(pos,L[0],VP,lejos)
    return r
CU=b['f'][:13378]
def saca(P,f,V,mn): # aleja del cuerpo lo que haya quedado dentro o pegado, y suaviza el empujón
    n=normales(V,CU); us=np.unique(f); vv=np.unique(CU); X=P[us]; t=cKDTree(V[vv]); d,i=t.query(X,k=6); j=vv[i]; h=((X[:,None]-V[j])*n[j]).sum(2); w=1/np.maximum(d,1e-3)**2; w/=w.sum(1)[:,None]; h=(h*w).sum(1); N_=(n[j]*w[...,None]).sum(1); N_/=np.maximum(1e-9,np.linalg.norm(N_,axis=1))[:,None]
    e=np.where((h<mn)&(h>-.35)&(d[:,0]<.5),mn-h,0); E=np.zeros(len(P)); E[us]=e; ed=np.concatenate([f[:,[a,(a+1)%4]] for a in range(4)]); A=coo_matrix((np.ones(len(ed)*2),(np.r_[ed[:,0],ed[:,1]],np.r_[ed[:,1],ed[:,0]])),shape=(len(P),)*2).tocsr(); g=np.maximum(1,np.asarray(A.sum(1)).ravel())
    for _ in range(4): E=np.maximum(E*.85,(A@E)/g)
    P=P.copy(); P[us]+=N_*E[us][:,None]; return P
def sup(r): # superficie de otra prenda ya hecha: puntos y normales
    P,T=r['pos'],r['lod'][0]; n=np.zeros_like(P); fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); w=r['weld']; g=np.zeros_like(P)
    for i in range(3): np.add.at(g,w[T[:,i]],fn)
    n=g[w]; n/=np.maximum(1e-9,np.linalg.norm(n,axis=1))[:,None]; return P,n
def encima(M,otras,mn,vueltas=2,k=5,hondo=.6): # deja la prenda por fuera de las otras
    P=M['P'].copy(); T=M['T']; ed=np.concatenate([T[:,[a,(a+1)%3]] for a in range(3)]); _,w=np.unique(np.round(P*2000).astype(int),axis=0,return_inverse=True); w=w.ravel(); nw=w.max()+1; ew=w[ed]; A=coo_matrix((np.ones(len(ed)*2),(np.r_[ew[:,0],ew[:,1]],np.r_[ew[:,1],ew[:,0]])),shape=(nw,)*2).tocsr(); g=np.maximum(1,np.asarray(A.sum(1)).ravel())
    for _ in range(vueltas):
        for r in otras:
            Q,N_=sup(r); d,i=cKDTree(Q).query(P,k=k); q=1/np.maximum(d,2e-2)**2; q/=q.sum(1)[:,None]; h=(((P[:,None]-Q[i])*N_[i]).sum(2)*q).sum(1); n=(N_[i]*q[...,None]).sum(1); n/=np.maximum(1e-9,np.linalg.norm(n,axis=1))[:,None]
            e=np.where((h<mn)&(h>-hondo)&(d[:,0]<.5),mn-h,0); D=np.zeros((nw,3)); E=np.zeros(nw); np.maximum.at(E,w,e); D[w]=n
            for _k in range(3): E=np.maximum(E*.8,(A@E)/g)
            P+=D[w]*E[w][:,None]
    M['P']=P; return M
def mh(r): return Prenda(MHD+r)
def info(n,r): print(f"{n:14s} v {len(r['uv']):5d}  tris {[len(x) for x in r['lod']]}  desp máx {abs(r['of']).max():.2f}  tapa {int(r.get('tapa',np.zeros(1)).sum())}",flush=True)
