# Prendas hechas para el pueblo (faldas, blusa corta, rebeca, chaleco, delantal, gorra, boina, moño) y pelo corto por capas
from ropa import *
from piezas1 import *
P1=pickle.load(open(SAL+'piezas1.pkl','rb')); VPF=reposo.posa(VF)[0]; VP0=reposo.posa(V0)[0]
c='clothes/'; suave01=lambda a,b_,x:np.clip((x-a)/(b_-a),0,1)**2*(3-2*np.clip((x-a)/(b_-a),0,1))
def de(ruta,comp,V,fuera): p=mh(ruta); l=comps(p.f,len(p.v))[p.f[:,0]]; return malla(p,np.isin(l,comp),V,fuera)
def brazo(M): return M['W'][:,[7,8,9,14,15,16]].sum(1)
def x(r,**k): r['x']=k; return r
# ---- faldas: la guía de MakeHuman, remuestreada en anillos y con vuelo ----
_i=b['names'].index('helper-skirt'); FV=np.unique(b['f'][b['g']==_i])
FAL=dict(falda_midi=dict(y0=2.0,y1=-5.1,vuelo=.3,amp=.1,ond=11,tris=[1300,460,110]),falda_corta=dict(y0=2.0,y1=-3.5,vuelo=.42,amp=.13,ond=10,tris=[1200,420,110],sem=4),falda_larga=dict(y0=2.0,y1=-7.55,vuelo=.5,amp=.17,ond=13,tris=[1700,560,120],sem=7))
def anillos(VP,NA,ys): # radio y pesos de la falda guía a cada altura y ángulo
    P=VP[FV]; W=W28[FV]; zc=.25; N=36; o=np.argsort(-P[:,1]); A=[]
    # la guía son 20 anillos de 36: se agrupan por conectividad (cada anillo casi a la misma altura)
    from scipy.sparse.csgraph import shortest_path
    f=b['f'][b['g']==_i]; inv={v:i for i,v in enumerate(FV)}; F=np.vectorize(inv.get)(f); E_=np.concatenate([F[:,[a,(a+1)%4]] for a in range(4)]); G=coo_matrix((np.ones(len(E_)),(E_[:,0],E_[:,1])),shape=(len(FV),)*2).tocsr(); G=G+G.T
    deg=np.array([len(set(G.indices[G.indptr[i]:G.indptr[i+1]])) for i in range(len(FV))]); bd=np.where(deg==3)[0]; top=bd[P[bd,1]>0]; from scipy.sparse.csgraph import dijkstra
    d=dijkstra((G>0).astype(float),indices=top,min_only=True).astype(int); th=np.linspace(-np.pi,np.pi,NA+1); RY,RR,RW=[],[],[]
    for k in range(d.max()+1):
        q=np.where(d==k)[0]; a=np.arctan2(P[q,0],P[q,2]-zc); o=np.argsort(a); q=q[o]; a=a[o]; aa=np.r_[a-2*np.pi,a,a+2*np.pi]; f3=lambda v:np.interp(th,aa,np.r_[v,v,v]); RR.append(f3(np.hypot(P[q,0],P[q,2]-zc))); RY.append(f3(P[q,1])); RW.append(np.stack([f3(W[q,j]) for j in range(28)],1))
    RY,RR,RW=map(np.array,(RY,RR,RW)); y=RY.mean(1); o=np.argsort(y); ys=np.asarray(ys); 
    r=np.stack([np.interp(ys,y[o],RR[o,j]) for j in range(NA+1)],1); w=np.stack([np.stack([np.interp(ys,y[o],RW[o,j,k]) for j in range(NA+1)],1) for k in range(28)],2); return th,r,w,zc
def pliegues(th,t,amp,n,sem=1): # ondas irregulares, más hondas abajo; t: 0 cadera · 1 bajo
    rng=np.random.default_rng(sem); f=0
    for k,(m,a) in enumerate(((n,1.),(n*2-3,.35),(max(3,n-5),.45),(4,.4))): f=f+a*np.cos(m*th+rng.uniform(0,6.3)+.6*np.sin(th*2+k))
    return f/1.6*amp*t**1.4
def bajo_costura(P,uv,W,M,dentro=.035,k=2): # una tira por dentro de la costura de atrás: si los bordes se separan al andar, no se ve el hueco
    n=P.shape[1]-1; c=[n-k+i for i in range(k)]+[0]+[i+1 for i in range(k)]; Q=P[:,c].copy(); ce=P[:,:-1].mean(1,keepdims=True)*[1,0,1]+Q*[0,1,0]; d=Q-ce; Q-=d/np.maximum(1e-6,np.linalg.norm(d,axis=2))[...,None]*dentro; U=uv[:,c].copy(); U[:,k:,0]=1.; m=len(M['P']); I=np.arange(Q.shape[0]*len(c)).reshape(Q.shape[0],len(c))+m; a,b1,c1,d1=I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]; T=np.concatenate([np.stack([a,b1,c1],2).reshape(-1,3),np.stack([a,c1,d1],2).reshape(-1,3)])
    return dict(P=np.r_[M['P'],Q.reshape(-1,3)],W=np.r_[M['W'],W[:,c].reshape(-1,28)],uv=np.r_[M['uv'],U.reshape(-1,2)],T=np.r_[M['T'],T])
def falda(VP,y0,y1,vuelo,amp,ond,tris,holg=.10,NA=132,NY=26,sem=1,tubo=.0):
    ys=np.linspace(y0,y1,NY); th,r,w,zc=anillos(VP,NA,ys); cad=.35; t=np.clip((cad-ys)/(cad-y1),0,1)[:,None]
    from scipy.ndimage import gaussian_filter1d as gf; r=gf(r,1.6*NY/26,axis=0,mode='nearest')
    r=r+holg*(.55+.45*suave01(y0,y0-1.2,ys))[:,None]+vuelo*t; r=np.maximum.accumulate(r-tubo*np.arange(NY)[:,None]/NY,0)+tubo*np.arange(NY)[:,None]/NY; r=r+pliegues(th[None],t,amp,ond,sem)
    P=np.stack([np.sin(th)[None]*r,np.repeat(ys[:,None],NA+1,1),zc+np.cos(th)[None]*r],2); uv=np.stack(np.meshgrid(np.linspace(0,1,NA+1),np.linspace(1,0,NY)),2); I=np.arange(NY*(NA+1)).reshape(NY,NA+1); a,b1,c1,d=I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]; T=np.concatenate([np.stack([a,b1,c1],2).reshape(-1,3),np.stack([a,c1,d],2).reshape(-1,3)])
    w=w/np.maximum(1e-9,w.sum(2))[...,None]; return bajo_costura(P,uv,w,dict(P=P.reshape(-1,3),W=w.reshape(-1,28),uv=uv.reshape(-1,2),T=T))
def faldas(n,**k): M=falda(VPF,**k); r=x(remata(M,VPF,k['tris'],bb=[0,0,1,1],attr=[.5,.5]),tex=n,falda=1); return n,r
def ropa2(n):
    if n=='blusa_corta':
        M,VP=de(c+'female_elegantsuit01/female_elegantsuit01',[1],VF,.07); return n,x(remata(recorta(M,np.where(brazo(M)>.5,M['P'][:,1]-3.15,1.)),VP,[2000,600,120],bb=P1['blusa_f']['bb']),tex='blusa_f')
    if n=='rebeca':
        M,VP=de(c+'male_casualsuit02/male_casualsuit02',[1],VF,.2); P=M['P']; s=np.where((P[:,2]>.35)&(brazo(M)<.3),abs(P[:,0])-(.24+.32*suave01(3.6,5.3,P[:,1])+.05*np.sin(P[:,1])),1.); M=recorta(M,s); F=remata(falda(VPF,**{**FAL['falda_midi'],'NY':40}),VPF,[5000],tapar=False); M=encima(M,[P1['blusa_f'],F],.12,vueltas=3,hondo=1.2); GF=falda(VPF,**{**FAL['falda_midi'],'NY':40}); d,i=cKDTree(GF['P']).query(M['P'],k=4); w=suave01(1.9,1.2,M['P'][:,1])*(1-np.clip(brazo(M)*3,0,1)); M['W']=M['W']*(1-w)[:,None]+GF['W'][i].mean(1)*w[:,None]; return n,x(remata(M,VP,[1900,600,120],bb=P1['jersey_m']['bb']),tex='jersey_m')
    if n=='chaleco':
        M,VP=de(c+'male_casualsuit02/male_casualsuit02',[1],VM,.17); P=M['P']; W=M['W']; s=np.where((P[:,2]>.35),abs(P[:,0])-(.02+.62*suave01(3.1,5.2,P[:,1])),1.); s=np.minimum(s,np.maximum(1.62-abs(P[:,0]),np.where(P[:,1]<4.4,(.66-brazo(M))*2*suave01(4.4,3.7,P[:,1])-.05,-9.))); s=np.where(brazo(M)>.96,-1,s); M=recorta(M,s); M=encima(M,[P1['camisa_m'],P1['camiseta_m']],.06); return n,x(remata(M,VP,[1100,380,90],bb=P1['jersey_m']['bb']),tex='')
    if n=='delantal': # el mismo vuelo que la falda, un dedo por fuera
        F=falda(VPF,**{**FAL['falda_midi'],'NY':40}); P=F['P']; th=np.arctan2(P[:,0],P[:,2]-.25); y=P[:,1]; hem=-2.75-.25*np.cos(th*1.6); cola=np.where(y>1.74,1.,1.12-abs(th)); F['P']=P+np.stack([np.sin(th),np.zeros(len(P)),np.cos(th)],1)*(.075+.09*(y<1.7))[:,None]; M=recorta(F,np.minimum(cola,y-hem)); return n,x(remata(M,VPF,[900,300,60],bb=[0,0,1,1]),tex='falda_midi',falda=1)
# ---- sombreros, en torno a la cabeza ----
CZ=.42; HD=np.where((W28[:13380,5]>.9)&(abs(V0[:13380,0])<.84))[0]
def cabeza_r(y,a): # radio de la cabeza a esa altura y ángulo
    X=V0[HD]; A=np.arctan2(X[:,0],X[:,2]-CZ); t=cKDTree(np.c_[np.sin(A)*.8,np.cos(A)*.8,X[:,1]]); d,i=t.query(np.c_[np.sin(a)*.8,np.cos(a)*.8,y],k=6); w=1/np.maximum(d,.03); return (np.hypot(X[i,0],X[i,2]-CZ)*w).sum(1)/w.sum(1)
def torno(perfil,NA=40): # perfil: función (anillo t 0..1, ángulo) -> r, y
    t=np.linspace(0,1,14); a=np.linspace(-np.pi,np.pi,NA+1); T_,A=np.meshgrid(t,a,indexing='ij'); r,y,dz=perfil(T_.ravel(),A.ravel()); P=np.stack([np.sin(A.ravel())*r,y,CZ+np.cos(A.ravel())*r+dz],1); uv=np.stack([.5+.48*T_.ravel()*np.sin(A.ravel()),.5+.48*T_.ravel()*np.cos(A.ravel())],1); I=np.arange(len(P)).reshape(len(t),NA+1); q=lambda s0,s1:I[s0,s1].reshape(-1,1); a_,b1,c1,d=I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]
    F=np.concatenate([np.stack([a_,b1,c1],2).reshape(-1,3),np.stack([a_,c1,d],2).reshape(-1,3)]); W=np.zeros((len(P),28)); W[:,5]=1; return dict(P=P,W=W,uv=uv,T=F)
def junta_m(*L):
    o=0;T=[]
    for m in L: T.append(m['T']+o); o+=len(m['P'])
    return {**{k:np.concatenate([m[k] for m in L]) for k in L[0] if k!='T'},'T':np.concatenate(T)}
def sombrero(n):
    yb=lambda a:8.02+.10*np.cos(a)-.02*np.cos(2*a) # borde: algo más alto por delante
    if n=='gorra':
        def cop(t,a): s=np.clip(t/.8,0,1); R_=cabeza_r(yb(a),a)+.12; fr=(1+np.cos(a))/2; r=R_*np.where(t<.8,1.13*np.sin(s*np.pi/2)**.8,1.13-.13*(t-.8)/.2)+fr*.16*np.sin(np.minimum(s,1)*np.pi/2)*(t<.93); y=np.where(t<.8,yb(a)+.12+(.70-.14*fr)*np.cos(s*np.pi/2)**.8,yb(a)+.12*(1-(t-.8)/.2)); return r,y,0*t
        M=torno(cop,44); a=np.linspace(-1.05,1.05,17); u_=np.linspace(0,1,5); U,A=np.meshgrid(u_,a,indexing='ij'); R0=cabeza_r(yb(A.ravel()),A.ravel())+.16; sal=.52*np.cos(A.ravel()/1.05*np.pi/2)**.7*U.ravel(); r=R0+sal; y=yb(A.ravel())+.06-.16*U.ravel()**1.5-.1*(A.ravel()/1.05)**2*U.ravel(); P=np.stack([np.sin(A.ravel())*r,y,CZ+np.cos(A.ravel())*r],1); I=np.arange(len(P)).reshape(5,17); q=[I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]]; T=np.concatenate([np.stack([q[0],q[1],q[2]],2).reshape(-1,3),np.stack([q[0],q[2],q[3]],2).reshape(-1,3)]); W=np.zeros((len(P),28)); W[:,5]=1; M=junta_m(M,dict(P=P,W=W,uv=np.stack([.5+.3*np.sin(A.ravel()),.02+.1*U.ravel()],1),T=T))
    else: # boina: un disco blando echado a un lado
        def cop(t,a): s=np.clip(t/.72,0,1); yb=lambda a:8.10+.12*np.cos(a); R_=cabeza_r(yb(a),a)+.11; r=np.where(t<.72,1.16*np.sin(s*np.pi/2),1.16-.17*np.clip((t-.72)/.28,0,1)**1.5)*np.maximum(R_,.86*np.ones_like(R_)); y=np.where(t<.72,yb(a)+.13+.62*np.cos(s*np.pi/2)**.75,yb(a)+.13*(1-(t-.72)/.28)); la=np.sin(a+.5); return r*(1+.05*la),y-.07*la*np.sin(np.minimum(t/.72,1)*np.pi/2),0*t
        M=torno(cop,44)
    return n,x(remata(M,V0,[900,320,70],bb=[0,0,1,1]),tex='')
# ---- pelo corto por capas: varias pieles finas con mechones cada vez más cortos ----
def linea(az,forma): # altura de la línea del pelo según el ángulo (0 = frente, 180 = nuca)
    L={'normal':[(0,8.16),(20,8.2),(38,8.12),(52,7.95),(64,7.6),(72,7.28),(80,7.3),(88,7.74),(106,7.72),(118,7.15),(135,6.85),(180,6.72)],
     'entradas':[(0,8.24),(16,8.3),(30,8.46),(46,8.42),(58,8.05),(66,7.65),(73,7.3),(80,7.32),(88,7.74),(106,7.72),(118,7.15),(135,6.85),(180,6.72)],
     'mujer':[(0,8.2),(25,8.2),(42,8.05),(56,7.8),(68,7.5),(76,7.42),(88,7.7),(106,7.7),(118,7.2),(135,6.95),(180,6.85)]}[forma]; return np.interp(az,*zip(*L))
CU_=b['f'][:13378]
def capas(n,forma,largo,N,tex,polo=(0,1.,-.12),al=(.08,.86),nivel=((0,1,2,3,4,5,6,7),(0,3,6),(5,)),densa=0.,corona=0,tris=(520,240,90),abre=180,caida=.5,h0=.5,ex=1.4):
    V=V0; nv=normales(V,b['f'])[:13380]; X=V[:13380]; cab=(W28[:13380,5]>.8); az=np.degrees(np.arctan2(abs(X[:,0]),X[:,2]-CZ)); d=X[:,1]-linea(az,forma)
    if corona: alto=8.0+.12*np.sin(np.radians(np.clip(az-70,0,110)))-1.5*np.clip((78-az)/20,0,1); d=np.minimum(d,(alto-X[:,1]))
    d=np.where(cab&(abs(X[:,0])<.93),d,-1.); 
    # fuera orejas: lo que sobresale a los lados por debajo de su raíz
    ore=(az>70)&(az<112)&(X[:,1]<7.78)&(X[:,1]>7.05)&(abs(X[:,0])>.74); d=np.where(ore,-1,d)
    f=CU_[(d[CU_]>-.35).all(1)]; u_,q=np.unique(f,return_inverse=True); q=q.reshape(-1,4); T=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]); S=X[u_]; n_=nv[u_]; po=np.array(polo)/np.linalg.norm(polo); C0=np.array([0,7.7,CZ]); dr=S-C0; dr/=np.linalg.norm(dr,axis=1)[:,None]
    ang=np.arccos(np.clip(dr@po,-1,1)); e1=np.cross(po,[1.,0,0]); e1/=np.linalg.norm(e1); e2=np.cross(e1,po); ph=np.arctan2(dr@e2,dr@e1); ra=np.degrees(ang)/abre*.5; uv=np.stack([.5+ra*np.cos(ph),.5+ra*np.sin(ph)],1)
    pe=-(po-dr*(dr@po)[:,None]); pe-=n_*(pe*n_).sum(1)[:,None]; pe/=np.maximum(.25,np.linalg.norm(pe,axis=1))[:,None]; pe=pe+np.array([0,-caida,0])*(1-abs(n_[:,1]))[:,None] # mechones hacia fuera de la coronilla y un poco hacia abajo
    M=dict(P=S,W=np.eye(28)[np.full(len(S),5)],uv=uv,T=T,d=d[u_],n=n_,pe=pe); M=recorta(M,M['d']+.10); S=M['P']; dd=M['d']; az=np.degrees(np.arctan2(abs(S[:,0]),S[:,2]-CZ)); La=largo(S,az)*(.1+.9*suave01(-.08,.30,dd))
    L=lod([(S,M['uv'],M['T'],None,[dict(tris=t_*(2 if k_==2 else 1),err=1,desde=k_>0) for k_,t_ in enumerate(tris)],[.3,.3])])[0]; out=[]; m=len(S)
    for k in range(N):
        q=k/(N-1); h=h0+(1-h0)*q; out.append(dict(P=S+M['n']*(La*h)[:,None]+M['pe']*(La*.8*(q*(1-h0))**1.2)[:,None],W=M['W'],uv=M['uv'],T=M['T'],al=np.clip(al[0]+(al[1]-al[0])*q**ex+(1-densa)*.75*(1-suave01(-.10,.16,dd+.02*np.sin(ph[0]*0+S[:,0]*37))),.02,1)))
    A=junta_m(*out); lods=[np.concatenate([L[j]+k*m for k in nivel[j] if k<N]) for j in range(3)]; A['junto']=1; A.pop('junto'); return n,x(remata(A,V0,None,bb=[0,0,1,1],tapar=False,lods=lods),tex=tex,tipo=2)
def cortos(n):
    s=suave01
    if n=='pelo_cepillo': return capas(n,'normal',lambda P,a:.10+.05*s(7.9,8.4,P[:,1]),4,'pelo_liso',nivel=((0,1,2,3),(0,2),(2,)),tris=(600,240,90))
    if n=='pelo_corto': return capas(n,'normal',lambda P,a:.09+.16*s(7.75,8.35,P[:,1])*(.75+.25*s(120,20,a)),7,'pelo_liso',polo=(.3,1.,-.45),al=(.04,.82))
    if n=='pelo_entradas': return capas(n,'entradas',lambda P,a:.09+.17*s(7.8,8.35,P[:,1]),6,'pelo_liso',al=(.16,.9),polo=(0,1.,-.3),nivel=((0,1,2,3,4,5),(0,2,4),(3,)))
    if n=='pelo_corona': return capas(n,'normal',lambda P,a:.12+.05*s(7.9,7.3,P[:,1]),5,'pelo_liso',al=(.1,.9),polo=(0,1.,-.2),nivel=((0,1,2,3,4),(0,2,4),(3,)),corona=1,tris=(420,180,70))
    if n=='pelo_permanente': return capas(n,'mujer',lambda P,a:.27+.14*s(7.3,8.1,P[:,1]),8,'pelo_rizo',h0=.62,al=(.0,.75),polo=(0,1.,-.1),caida=.2)
    if n=='pelo_mono':
        _,r=capas(n,'mujer',lambda P,a:.10+.10*s(7.6,8.3,P[:,1]),4,'pelo_liso',al=(.02,.6),densa=.35,polo=(0,.32,-1.),nivel=((0,1,2,3),(0,2),(2,)),abre=200,tris=(620,240,90),caida=0); return n,r
    if n=='pelo_bola': # el moño, detrás
        a=np.linspace(-np.pi,np.pi,29); t=np.linspace(0,1,11); T_,A=np.meshgrid(t,a,indexing='ij'); T_,A=T_.ravel(),A.ravel(); fi=T_*2.5; r=.40*np.sin(fi)*(1+.05*np.sin(5*A+4*T_)); ej=np.array([0,.30,-1.]); ej/=np.linalg.norm(ej); e1=np.array([1.,0,0]); e2=np.cross(ej,e1); C0=np.array([0,7.93,-.57]); P=C0+ej*(np.cos(fi)*.30)[:,None]+e1*(r*np.cos(A))[:,None]+e2*(r*np.sin(A))[:,None]; ph=A+T_*2.4; uv=np.stack([.5+.42*T_*np.cos(ph)*.9,.5+.42*T_*np.sin(ph)*.9],1); I=np.arange(len(P)).reshape(11,29); q=[I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]]; T=np.concatenate([np.stack([q[0],q[1],q[2]],2).reshape(-1,3),np.stack([q[0],q[2],q[3]],2).reshape(-1,3)]); W=np.zeros((len(P),28)); W[:,5]=1
        return n,x(remata(dict(P=P,W=W,uv=uv,T=T,al=np.full(len(P),.02)),V0,[420,160,40],bb=[0,0,1,1],tapar=False),tex='pelo_liso',tipo=2)
def una(n):
    if n in FAL: return faldas(n,**FAL[n])
    if n.startswith('pelo_'): return cortos(n)
    if n in('gorra','boina'): return sombrero(n)
    return ropa2(n)
if __name__=='__main__':
    N=list(FAL)+['blusa_corta','rebeca','chaleco','delantal','gorra','boina','pelo_cepillo','pelo_corto','pelo_entradas','pelo_corona','pelo_permanente','pelo_bola']
    with ProcessPoolExecutor(4) as e: R=dict(f.result() for f in [e.submit(una,n) for n in N])
    for n,r in R.items(): info(n,r)
    pickle.dump(R,open(SAL+'piezas2.pkl','wb'))
