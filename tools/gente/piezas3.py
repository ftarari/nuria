# Trajes y complementos: flamenca, mantilla y peineta, mantón, capa, túnica y capirote, sombrero cordobés, pañuelo, bufanda,
# gafas, pendientes, collar, flor… Lo que cuelga se calcula dejando caer la tela sobre el cuerpo.
from piezas2 import *
P2=pickle.load(open(SAL+'piezas2.pkl','rb')); VPM=reposo.posa(VM)[0]; PI=np.pi; rad=np.radians
from scipy.ndimage import gaussian_filter1d as gf, gaussian_filter as g2
HU=lambda n:HUESOS.index(n)
def rejilla(P,uv,W,**k): # malla de una cuadrícula (filas, columnas)
    n,m=P.shape[:2]; I=np.arange(n*m).reshape(n,m); a,b1,c1,d=I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]; T=np.concatenate([np.stack([a,b1,c1],2).reshape(-1,3),np.stack([a,c1,d],2).reshape(-1,3)])
    return dict(P=P.reshape(-1,3),uv=uv.reshape(-1,2),W=W.reshape(-1,28),T=T,**{q:v.reshape(-1) for q,v in k.items()})
def malla_uv(n,m): return np.stack(np.meshgrid(np.linspace(0,1,m),np.linspace(1,0,n)),2)
def rigido(n,h): W=np.zeros((n,28)); W[:,HU(h)]=1; return W
def pesos(P,V,k=50,s=.35): # pesos suaves de lo que hay debajo
    d,i=cKDTree(V[:13380]).query(P.reshape(-1,3),k=k); w=np.exp(-(d-d[:,:1])/s); w/=w.sum(1)[:,None]; return (W28[:13380][i]*w[...,None]).sum(1).reshape(P.shape[:-1]+(28,))
def cae(PT,A,ys,zc,marg,mono=True,lat=.2,dy=.12): # radio de la tela en cada altura y ángulo; A: (alturas, ángulos)
    R=np.full(A.shape,np.nan); o=np.argsort(PT[:,1]); Y=PT[o,1]
    for j,y in enumerate(ys):
        q=PT[o[np.searchsorted(Y,y-dy):np.searchsorted(Y,y+dy)]]
        if not len(q): continue
        s,c_=np.sin(A[j]),np.cos(A[j]); X=q[:,[0]]; Z=q[:,[2]]-zc[j]; al=X*s+Z*c_; la=abs(X*c_-Z*s); r=np.where((la<lat)&(al>0),al,-1).max(0); R[j]=np.where(r>0,r,np.nan)
    if mono: R=np.where(np.isnan(R),0,R)+marg; R=np.maximum.accumulate(R,0)
    else:
        for j in range(A.shape[1]): k=~np.isnan(R[:,j]); R[:,j]=np.interp(np.arange(len(ys)),np.where(k)[0],R[k,j]) if k.any() else .5
        R=R+marg
    return R
def manto(PT,V,y0,yend,a0,zc,marg,NA=72,NY=34,ond=0,amp=0,mono=True,suav=(1.6,2.2),r0=None,espejo=False,sem=3,cuelga=5.,pes=None,cierra=False,peg=None):
    """yend(a): dónde acaba · a0(y): por dónde se abre delante (rad) · cierra: da la vuelta entera"""
    ys=np.arange(y0,-8.2,-.07); z=np.array([zc(y) for y in ys]); t=np.linspace(0,1,NA+1); a_=np.array([a0(y) for y in ys])[:,None]; A=a_+(2*PI-2*a_)*t; R=cae(PT,A,ys,z,marg,mono)
    if r0 is not None: R=np.maximum(R,np.array([r0(y) for y in ys])[:,None])
    S=np.stack([gf(R[:,j],suav[0],mode='nearest') for j in range(NA+1)],1); S=gf(S,suav[1],axis=1,mode='wrap' if cierra else 'nearest'); R=np.maximum(S,R-marg*.55)
    if peg is not None: R=peg(R,A,ys)
    X=np.stack([np.sin(A)*R,np.repeat(ys[:,None],NA+1,1),z[:,None]+np.cos(A)*R],2); out=np.zeros((NY,NA+1,3)); L=np.zeros((NY,NA+1)); AA=np.zeros((NY,NA+1))
    for j in range(NA+1): # se reparte por longitud, no por altura: sobre los hombros la tela va casi tumbada
        e=yend(PI if cierra and 0 else a0(2.)+(2*PI-2*a0(2.))*t[j]); k=max(3,int((ys>e).sum())); C_=X[:k,j]; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C_,axis=0),axis=1))]; q=np.linspace(0,s[-1],NY); out[:,j]=np.stack([np.interp(q,s,C_[:,i]) for i in range(3)],1); L[:,j]=q; AA[:,j]=np.interp(q,s,A[:k,j])
    if amp: # pliegues, más hondos cuanto más cuelga
        c_=np.clip((cuelga-out[...,1])/4,0,1)**1.3; f=pliegues(2*PI*t[None]-PI,np.ones((1,1)),1.,ond,sem); out[...,0]+=np.sin(AA)*f*amp*c_; out[...,2]+=np.cos(AA)*f*amp*c_
    uv=malla_uv(NY,NA+1); 
    if espejo: uv[...,0]=abs(2*uv[...,0]-1)
    W=pesos(out,V) if pes is None else pes(out); M=rejilla(out,uv,W); return (bajo_costura(out,uv,W,M) if cierra else M),out,L,AA
def tubo(C,r,n=7,cerr=False,plano=1.): # tubo fino a lo largo de una curva
    C=np.asarray(C,float); D=np.gradient(C,axis=0) if not cerr else np.roll(C,-1,0)-np.roll(C,1,0); D/=np.maximum(1e-9,np.linalg.norm(D,axis=1))[:,None]; up=np.array([0,1.,.01]); e1=np.cross(D,up); m=np.linalg.norm(e1,axis=1); e1=np.where(m[:,None]<.05,np.array([1.,0,0]),e1/np.maximum(m,1e-9)[:,None]); e2=np.cross(e1,D); a=np.linspace(0,2*PI,n+1)
    if cerr: C,e1,e2=(np.concatenate([q,q[:1]]) for q in(C,e1,e2))
    r=np.broadcast_to(np.asarray(r,float),(len(C),)); P=C[:,None]+e1[:,None]*(np.cos(a)[None,:,None]*r[:,None,None]*plano)+e2[:,None]*(np.sin(a)[None,:,None]*r[:,None,None]); return P,np.stack(np.meshgrid(a/2/PI,np.linspace(0,1,len(C))),2)
def tubos(L,h,n=7,**k): # varias curvas rígidas al mismo hueso
    M=[]
    for C,r,ce in L: P,uv=tubo(C,r,n,ce,**k); M.append(rejilla(P,uv,rigido(P.shape[0]*P.shape[1],h).reshape(P.shape[:2]+(28,))))
    return junta_m(*M)
def fin(M,V,tris,**k): return remata(M,V,tris,bb=[0,0,1,1],**k)
AR=reposo.articula(VF)
# ---- traje de flamenca: ceñido hasta la rodilla y tres volantes ----
OV,SV=20,5
def onda(th,t): return pliegues(th,t,1.,OV,SV)
_yf=np.linspace(2.05,-2.75,22)
def talle_():
    NA=168; ys=np.r_[_yf,-4.6,-6.4,-7.7]; th,r,w,zc=anillos(VPF,NA,ys); r=gf(r,1.2,axis=0,mode='nearest'); R0=np.maximum.accumulate(r,0); PT=cintura(VPF,P1['camiseta_f']); A=np.repeat(th[None],22,0); q=cae(PT,A,_yf,np.full(22,zc),.055,False); q=gf(gf(q,1.5,axis=1,mode='wrap'),1.,axis=0,mode='nearest'); k=suave01(.4,1.5,_yf)[:,None]; fa=np.maximum(R0[:22]+.07,q)*(1-k)+q*k; fa[:12]=np.maximum(fa[:12],cae(PT,A,_yf,np.full(22,zc),.03,False)[:12]); return th,zc,ys,R0,w/np.maximum(1e-9,w.sum(2))[...,None],fa
def flamenca_talle(): th,zc,ys,R0,w,fa=talle_(); P=np.stack([np.sin(th)*fa,np.repeat(_yf[:,None],len(th),1),zc+np.cos(th)*fa],2); U=malla_uv(22,len(th)); return x(fin(bajo_costura(P,U,w[:22],rejilla(P,U,w[:22])),VPF,[1300,420,90],attr=[.4,.4]),tex='',falda=1,orden=4)
def flamenca():
    th,zc,ys,R0,w,fa=talle_(); NA=len(th)-1; M=[]; top=[-2.45,-4.25,-6.0]; bajo=[-4.65,-6.35,-7.85]; r0=[.0,.22,.42]; vu=[.62,.72,.85]
    for i in range(3):
        n=9; t=np.linspace(0,1,n); y=top[i]+(bajo[i]-top[i])*t; b_=fa[21]+r0[i]; q=t[:,None]; rr=b_[None]+vu[i]*(q**.75)*.8+onda(th[None],q**.8)*.30*(1+.12*i); y_=y[:,None]+.10*onda(th[None]*1.,q)*.5
        W=np.zeros((n,NA+1,28))
        for a_ in range(n): k=np.interp(-y[a_],-ys,np.arange(len(ys))); f=int(min(len(ys)-2,k)); g=k-f; W[a_]=w[f]*(1-g)+w[f+1]*g
        Q=np.stack([np.sin(th)[None]*rr,y_,zc+np.cos(th)[None]*rr],2); U=np.stack(np.meshgrid(np.linspace(0,1,NA+1),.98-.96*t),2); M.append(bajo_costura(Q,U,W,rejilla(Q,U,W)))
    return x(fin(junta_m(*M),VPF,[3700,1300,240],attr=[.4,.4]),tex='volantes',falda=1,orden=4)
def volantes_manga(): # dos volantes en el codo de cada brazo
    S=P1['camiseta_f']; Ws=np.zeros((len(S['pos']),28)); np.put_along_axis(Ws,S['sw'][0].astype(int),S['sw'][1]/255.,1); M=[]
    for l,g in(('l',1),('r',-1)):
        h,c_=AR['upperarm_'+l]; e=(c_-h)/np.linalg.norm(c_-h); s=S['pos'][(Ws[:,HU('upperarm_'+l)]>.6)]; fin_=((s-h)@e).max(); q=s[((s-h)@e)>fin_-.35]; ce=h+e*fin_+((q-h)-((q-h)@e)[:,None]*e).mean(0); u1=np.cross(e,[0,0,1.]); u1/=np.linalg.norm(u1); u2=np.cross(e,u1); ra=np.linalg.norm((q-ce)-((q-ce)@e)[:,None]*e,axis=1).mean()+.05
        for i,(o,la,vu) in enumerate(((-.95,1.25,.42),(-.12,1.45,.50))):
            NA=60; n=7; th=np.linspace(-PI,PI,NA+1); t=np.linspace(0,1,n)[:,None]; f=np.cos(8*th+1.5*np.sin(th*2+i))[None]; r=ra*(1.12 if i==0 else 1.0)+vu*t**.8+f*.17*t**1.1; P=ce+e*(o+la*t)[...,None]+u1*(np.cos(th)*r)[...,None]+u2*(np.sin(th)*r)[...,None]; W=np.zeros(P.shape[:2]+(28,)); W[...,HU('upperarm_'+l)]=1-.35*t; W[...,HU('lowerarm_'+l)]=.35*t
            M.append(rejilla(P,np.stack(np.meshgrid(np.linspace(0,.4,NA+1),.98-.96*t[:,0]),2),W))
    return x(fin(junta_m(*M),VPF,[1700,620,120],attr=[.4,.4],tapar=False),tex='volantes',orden=5)
# ---- peineta y mantilla ----
CP=np.array([0,8.50,-.10]) # pie de la peineta
def peineta_P(u,v): # u -1..1, v 0..1
    an=u*rad(52)*(1-.12*v); r=.72+.20*v; al=1.45*v*(1-.16*u**2-.07*u**4); return CP+np.stack([np.sin(an)*r,al*np.cos(rad(13)),-np.cos(an)*r*.55+.36-al*np.sin(rad(13))],-1)
def peineta():
    u,v=np.meshgrid(np.linspace(-1,1,25),np.linspace(0,1,9)); P=peineta_P(u,v); return x(fin(rejilla(P,np.stack([(u+1)/4,v*.375],-1),rigido(P.shape[0]*P.shape[1],'head').reshape(P.shape[:2]+(28,))),V0,[260,120,40],tapar=False),tex='encaje',tipo=5,orden=9,sinCerrar=1)
def torso(): return np.concatenate([VPF[:13380],P1['blusa_f']['pos'],P2['falda_midi']['pos']])
def mantilla():
    u,v=np.meshgrid(np.linspace(-1,1,41),np.linspace(0,1,15)); C_=peineta_P(u,v).reshape(-1,3); H=VPF[HD]; PT=np.concatenate([torso(),C_,H+normales(VPF,b['f'])[HD]*.14]); ZC=lambda y:np.interp(y,[5.4,7.2,8.4,9.2],[.15,.35,.15,-.45])
    a0=lambda y:rad(np.interp(y,[2,4.6,5.6,6.6,7.6,8.4,9.2,10],[36,38,52,66,74,66,52,40])); ye=lambda a:-1.6+3.4*np.clip((1+np.cos(a))/2,0,1)**1.1
    def pes(P): W=pesos(P,VPF,70,.45); y=P[...,1]; h=np.clip((y-6.1)/.9,0,1)[...,None]; H_=np.zeros_like(W); H_[...,5]=1; return W*(1-h)+H_*h
    M,o,L,A=manto(PT,VPF,9.98,ye,a0,ZC,.10,NA=84,NY=44,ond=9,amp=.13,espejo=True,cuelga=6.,suav=(1.4,2.),pes=pes); M['uv'][:,1]=.375+.625*M['uv'][:,1]; return x(fin(M,VPF,[2600,900,200],attr=[.6,.6],tapar=False),tex='encaje',tipo=5,orden=9.5,sinCerrar=1)
# ---- mantón de Manila (y su fleco) ----
def manton_():
    PT=np.concatenate([torso(),P2['rebeca']['pos'][abs(P2['rebeca']['pos'][:,0])<2.0]]); a0=lambda y:rad(np.interp(y,[1,2.6,3.4,4.4,5.4,6.2],[14,7,3,13,34,62])); ye=lambda a:np.interp(np.degrees(PI-abs(a-PI)),[0,25,60,90,125,160,180],[2.0,2.1,3.1,3.5,2.6,1.0,.55])
    return manto(PT,VPF,6.12,ye,a0,lambda y:np.interp(y,[5,6.2],[.18,.25]),.12,NA=90,NY=22,ond=8,amp=.07,cuelga=5.2,suav=(1.3,1.8))
def manton(): M,o,L,A=manton_(); return x(fin(M,VPF,[1500,560,120]),tex='',orden=7.5)
def fleco():
    M,o,L,A=manton_(); e=o[-1]; W=M['W'].reshape(o.shape[:2]+(28,))[-1]; d=np.stack([np.sin(A[-1])*.10,np.full(len(e),-1.05),np.cos(A[-1])*.10],1); t=np.linspace(-.04,1,4)[:,None,None]; P=e[None]+d[None]*t; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(e,axis=0),axis=1))]; n=np.linspace(0,1,len(e)); uv=np.stack(np.meshgrid(.5+.5*abs((s/s[-1]*6)%2-1),np.linspace(.37,.005,4)),2); return x(fin(rejilla(P,uv,np.repeat(W[None],4,0)),VPF,[520,300,120],tapar=False),tex='encaje',tipo=5,orden=7.6)
# ---- capa, túnica y capirote ----
def capa_():
    PT=np.concatenate([VP0[:13380],P1['camisa_m']['pos'],P1['jersey_m']['pos'],falda(VP0,y0=2.15,y1=-7.95,vuelo=.34,amp=.17,ond=13,tris=0,sem=7,holg=.26)['P']*[1.12,1,1.12],cingulo_()['P']*[1.05,1,1.1]]); return manto(PT,VP0,6.15,lambda a:-7.45,lambda y:rad(np.interp(y,[-7,3,5.4,6.1],[46,34,24,16])),lambda y:.2,.23,NA=96,NY=34,ond=8,amp=.24,cuelga=4.4,suav=(1.6,2.4),pes=pes_capa)[0]
def capa(): return x(fin(capa_(),VP0,[1700,600,130]),tex='',orden=8.2)
def pes_capa(P): # desde el pecho hacia abajo acompaña al tronco y un poco a las piernas
    W=pesos(P,VP0,70,.5); F=falda(VP0,**{**FAL['falda_larga'],'NY':40}); d,i=cKDTree(F['P']).query(P.reshape(-1,3),k=6); G=F['W'][i].mean(1).reshape(W.shape); T=np.zeros_like(W); T[...,HU('spine_03')]=.5; T[...,HU('spine_02')]=.5; y=P[...,1]; k=suave01(1.5,-1.,y)[...,None]; q=suave01(4.8,3.4,y)[...,None]*.55; W=W*(1-q)+T*q; return W*(1-k)+G*k
def tunica(): return x(fin(falda(VP0,y0=2.15,y1=-7.95,vuelo=.34,amp=.17,ond=13,tris=[1700,560,120],sem=7,holg=.26),VP0,[1700,560,120],attr=[.5,.5]),tex='falda_larga',falda=1,orden=4.5)
def capirote():
    CA=capa_()['P']; PT=np.concatenate([VP0[:13380],P1['jersey_m']['pos'],CA[CA[:,1]>2.5]]); ct=lambda y:np.clip((14.6-y)/6.7,0,1)*1.03; ye=lambda a:np.interp(np.degrees(PI-abs(a-PI)),[0,38,70,95,130,180],[3.3,3.5,4.75,5.1,4.4,3.9])
    M=manto(PT,VP0,14.6,ye,lambda y:0.,lambda y:np.interp(y,[5.,6.4,8.,14.6],[.16,.42,.46,.05]),.09,NA=72,NY=60,ond=7,amp=.09,cuelga=6.6,suav=(1.2,1.6),r0=ct,cierra=True,peg=lambda R,A,ys:R*(np.clip((14.62-ys)/.9,0,1)**.7)[:,None])[0]; P=M['P']; f=P[:,2]>.6
    W=np.zeros_like(M['W']); h=np.clip((P[:,1]-5.6)/1.2,0,1)[:,None]; W[:,5]=1; M['W']=M['W']*(1-h)+W*h
    e=np.minimum(np.hypot((P[:,0]-.305)/.17,(P[:,1]-7.50)/.105),np.hypot((P[:,0]+.305)/.17,(P[:,1]-7.50)/.105)); 
    # más malla alrededor de los ojos antes de abrirlos
    T=M['T']; c_=P[T].mean(1); cer=(c_[:,2]>.6)&(abs(c_[:,1]-7.5)<.5)&(abs(c_[:,0])<.75)
    for _ in range(2):
        T=M['T']; c_=M['P'][T].mean(1); cer=(c_[:,2]>.6)&(abs(c_[:,1]-7.5)<.42)&(abs(c_[:,0])<.62); q=T[cer]; n=len(M['P']); k=len(q); N_={a:np.concatenate([M[a]]+[(M[a][q[:,i]]+M[a][q[:,(i+1)%3]])/2 for i in range(3)]) for a in('P','uv','W')}; m=[n+i*k+np.arange(k) for i in range(3)]; M=dict(**N_,T=np.concatenate([T[~cer],np.stack([q[:,0],m[0],m[2]],1),np.stack([m[0],q[:,1],m[1]],1),np.stack([m[2],m[1],q[:,2]],1),np.stack(m,1)])); M=suelda(M)
    P=M['P']; e=np.minimum(np.hypot((P[:,0]-.305)/.17,(P[:,1]-7.50)/.105),np.hypot((P[:,0]+.305)/.17,(P[:,1]-7.50)/.105)); return x(fin(recorta(M,np.where(P[:,2]>.6,(e-1)*.15,1.)),VP0,[2000,640,150],tapar=False,err=.4),tex='',orden=9,sinCerrar=1)
def suelda(M): _,i,inv=np.unique(np.round(np.c_[M['P'],M['uv']]*1e5).astype(int),axis=0,return_index=True,return_inverse=True); return {**{k:M[k][i] for k in M if k!='T'},'T':inv.ravel()[M['T']]}
def banda(PT,V,y0,y1,marg,NA=72,caidas=(),zc=.22,inc=0.,NY=5,W=None): # cinturón, faja o cíngulo
    ys=np.linspace(y0,y1,NY); A=np.repeat(np.linspace(-PI,PI,NA+1)[None],NY,0); R=np.stack([cae(PT,A[[j]],[y],[zc],marg,False)[0] for j,y in enumerate(ys)]); R=gf(np.maximum(R,R.mean(0)[None]),2.,axis=1,mode='wrap'); R=np.repeat(R.max(0)[None],NY,0)*.6+R*.4; R[0]-=marg*.8; R[-1]-=marg*.8; P=np.stack([np.sin(A)*R,ys[:,None]+inc*np.cos(A),zc+np.cos(A)*R],2); return rejilla(P,malla_uv(NY,NA+1),pesos(P,V,60,.4))
def sinbrazos(PT,V): d,i=cKDTree(V[:13380]).query(PT); return PT[W28[:13380][i][:,[7,8,9,10,11,12,14,15,16,17,18,19]].sum(1)<.35]
def cintura(V,*o): return sinbrazos(np.concatenate([V[:13380]]+[q['pos'] for q in o]),V)
def faja(): PT=cintura(VPM,P1['camisa_m'],P1['traje_pant']); return x(fin(banda(PT,VPM,2.75,1.35,.10),VPM,[420,200,60],tapar=False),tex='',orden=5.5)
def cinturon(): PT=cintura(VP0,P1['camiseta_m'],P1['vaquero_m']); return x(fin(banda(PT,VP0,1.62,1.22,.09,NY=4),VP0,[300,160,50],tapar=False),tex='',orden=4.2)
def cingulo_():
    PT=cintura(VP0,P1['jersey_m']); PT=np.concatenate([PT,falda(VP0,y0=2.15,y1=-1,vuelo=.34,amp=0,ond=13,tris=0,holg=.26)['P']]); return banda(PT,VP0,2.22,1.62,.10,NY=5)
def cingulo(): return x(fin(cingulo_(),VP0,[360,180,60],tapar=False),tex='',orden=5)
# ---- cabeza ----
def fedora(): M,VP=malla(mh('clothes/fedora01/fedora'),np.ones(len(mh('clothes/fedora01/fedora').f),bool),V0,0); P=M['P']; k=np.clip((P[:,1]-7.7)/.3,0,1); P[:,0]*=1.13; P[:,2]=CZ+(P[:,2]-CZ)*1.11; P[:,1]+=.04; return remata(M,VP,[1000,300,70],bb=P1['fedora']['bb'])
def cordobes(ala=.92,copa=.92,ry=.0):
    def pf(t,a):
        yb=8.10+.07*np.cos(a); R_=cabeza_r(yb,a)+.14; c_=1.06; r=np.interp(t,[0,.12,.34,.40,.62,.66,.96,1],[0,.55,.93,.985,1.0,1.02,1.6,1.62]); e=np.clip((r-1.02)/.58,0,1); rr=np.where(r<=1.02,R_*r,R_*1.02+ala*e); y=np.interp(t,[0,.12,.34,.40,.62,.66,.96,1],[copa,copa,copa-.015,copa-.07,.08,.0,.0,.025]); return rr,yb+y+.05*np.sin(a)**2*e*1.4-.02*e,0*t
    M=torno2(pf,48,np.array([0,.06,.12,.2,.28,.34,.37,.40,.47,.55,.62,.64,.66,.72,.8,.88,.96,1.])); return M
def torno2(pf,NA,t):
    a=np.linspace(-PI,PI,NA+1); T_,A=np.meshgrid(t,a,indexing='ij'); r,y,dz=pf(T_.ravel(),A.ravel()); P=np.stack([np.sin(A.ravel())*r,y,CZ+np.cos(A.ravel())*r+dz],1).reshape(T_.shape+(3,)); uv=np.stack([.5+.48*T_*np.sin(A),.5+.48*T_*np.cos(A)],2); return rejilla(P,uv,rigido(T_.size,'head').reshape(T_.shape+(28,)))
def cinta(copa): # cinta de la copa
    yb=lambda a:8.10+.07*np.cos(a); a=np.linspace(-PI,PI,49); v=np.array([0,.33,.66,1.]); V_,A=np.meshgrid(v,a,indexing='ij'); r=(cabeza_r(yb(A.ravel()),A.ravel())+.14).reshape(A.shape)*1.0+.045; P=np.stack([np.sin(A)*r,yb(A)+.05+.26*V_,CZ+np.cos(A)*r],2); return rejilla(P,np.stack([A/7+.5,V_],2),rigido(A.size,'head').reshape(A.shape+(28,)))
def sombrero_cordobes(): return x(fin(cordobes(),V0,[1000,360,90]),tex='',orden=9,sinCerrar=1)
def cinta_sombrero(): return x(fin(cinta(.9),V0,[200,100,0 or 40],tapar=False),tex='',orden=9.2,sinCerrar=1)
def panuelo(): # pañuelo de cabeza, atado bajo la barbilla
    n_=normales(V0,b['f'])[:13380]; H=V0[HD]; PT=np.concatenate([H+n_[HD]*.10,V0[:13380][(V0[:13380,1]<7.2)&(V0[:13380,1]>5.9)]]); Z=lambda y:np.interp(y,[6.2,7.4],[.35,.45])
    tp=(H+n_[HD]*.10)[:,1].max(); M=manto(PT,V0,tp+.03,lambda a:np.interp(np.degrees(PI-abs(a-PI)),[0,60,110,180],[6.35,6.2,5.75,5.35]),lambda y:0.,Z,.09,NA=72,NY=36,mono=False,suav=(1.4,1.8),cierra=True,ond=6,amp=.05,cuelga=6.6,peg=lambda R,A,ys:R*(np.clip((tp+.035-ys)/.22,0,1)**.5)[:,None])[0]; P=M['P']; a=np.degrees(np.arctan2(abs(P[:,0]),P[:,2]-.45)); y=P[:,1]; bo=np.interp(y,[6.35,6.62,7.0,7.5,8.0,8.28],[0,30,60,68,58,0]); M=recorta(M,np.where((y>6.42)&(y<8.28),(a-bo)/50,1.)); P=M['P']; h=np.clip((P[:,1]-6.0)/.7,0,1)[:,None]; W=np.zeros_like(M['W']); W[:,5]=1; M['W']=M['W']*(1-h)+W*h
    nudo=[]
    for s in(-1,1): t=np.linspace(0,1,8)[:,None]; C_=np.array([0,6.40,1.12])+t*np.array([s*.32,-.78,.10])+np.array([0,0,.12])*np.sin(t*PI); q,uv=tubo(C_,np.interp(t[:,0],[0,.25,1],[.05,.12,.02]),6,plano=1.); nudo.append(rejilla(q,uv,(rigido(q.shape[0]*q.shape[1],'neck_01')).reshape(q.shape[:2]+(28,))))
    return x(fin(junta_m(M,*nudo),V0,[1300,460,110],tapar=False),tex='',orden=9,sinCerrar=1)
def bufanda():
    PT=np.concatenate([VP0[:13380],P1['camisa_m']['pos'],P1['chaqueta_m']['pos']]); T=cintura(VP0); a=np.linspace(-PI,PI,57); ys=6.15+.16*np.cos(a+PI)-.30*np.clip(np.cos(a),0,1); cu=VP0[:13380][W28[:13380][:,[4,5]].sum(1)>.4]; r=np.array([cae(cu,np.array([[q]]),[y],[.3],0,False)[0,0] for q,y in zip(a,np.clip(ys,5.9,6.3))]); r=np.clip(gf(r,3,mode='wrap'),.50,.62)+.17; C_=np.stack([np.sin(a)*r,ys,.3+np.cos(a)*r],1); d=np.linspace(0,2*PI,13); up=np.array([0,1.,0]); ou=np.stack([np.sin(a),0*a,np.cos(a)],1); P=C_[:,None]+ou[:,None]*(np.cos(d)*.17)[None,:,None]+up*(np.sin(d)*.36*(1+0*d))[None,:,None]; W=pesos(P,VP0,60,.4); M=[rejilla(P,np.stack(np.meshgrid(d/2/PI*.25,a/2/PI+.5),2),W)]
    pe=PT[(PT[:,2]>0)]; 
    for s,l,x0 in((-1,3.0,.30),(1,3.6,.26)): # las dos puntas
        t=np.linspace(0,1,16); c_=np.linspace(-1,1,7); y=5.75-l*t; xc=s*(x0+.18*t); Z=np.array([pe[(abs(pe[:,1]-q)<.2)&(abs(pe[:,0]-k)<.42),2].max() for q,k in zip(y,xc)]); Z=np.maximum.accumulate(Z[::1])*.5+Z*.5+.13; Z[0]=C_[28,2]+.10; Z=gf(Z,1.,mode='nearest'); P=np.stack([xc[:,None]+c_[None]*.36,np.repeat(y[:,None],7,1),Z[:,None]+.05*(1-c_[None]**2)+.0*(s>0)],2); M.append(rejilla(P,np.stack(np.meshgrid(c_*.12+.5,t*l/8),2),pesos(P,VP0,60,.4)))
    return x(fin(junta_m(*M),VP0,[1100,420,110],tapar=False),tex='',orden=8.6,gira=1)
def gafas(redondas=0):
    L=[]; a=np.linspace(0,2*PI,25)[:-1]; ra,rb=(.205,.19) if redondas else (.225,.165); k=2. if redondas else 2.7; sg=lambda v:np.sign(v)*abs(v)**(2/k); 
    for s in(1,-1): cx=s*.30; X=cx+sg(np.cos(a))*ra; Y=7.50+sg(np.sin(a))*rb; Z=1.52-.42*(abs(X))**2+.02; L.append((np.stack([X,Y,Z],1),.017,True)); xe=s*(.30+ra); ze=1.52-.42*xe**2+.02; t=np.linspace(0,1,10); L.append((np.stack([np.interp(t,[0,.12,.7,1],[xe,s*.70,s*.845,s*.80]),np.interp(t,[0,.12,.75,1],[7.55,7.57,7.56,7.38]),np.interp(t,[0,.12,.75,1],[ze,ze-.10,.50,.28])],1),.015,False))
    t=np.linspace(-1,1,7); xi=.30-ra; L.append((np.stack([t*xi,7.545+.03*(1-t**2),1.52-.42*xi**2+.02+.05*(1-t**2)],1),.016,False)); return L
def gafas_vista(): return x(fin(tubos(gafas(),'head',5),V0,[760,300,90],tapar=False,err=.3),tex='',orden=9.8,sinCerrar=1)
def gafas_redondas(): return x(fin(tubos(gafas(1),'head',5),V0,[760,300,90],tapar=False,err=.3),tex='',orden=9.8,sinCerrar=1)
def cristales(): # los cristales de las gafas de sol
    M=[]; r=np.linspace(0,1,5); a=np.linspace(0,2*PI,25); R_,A=np.meshgrid(r,a,indexing='ij'); sg=lambda v:np.sign(v)*abs(v)**(2/2.7)
    for s in(1,-1): X=s*.30+sg(np.cos(A))*.225*R_; Y=7.50+sg(np.sin(A))*.165*R_; Z=1.52-.42*X**2+.025; P=np.stack([X,Y,Z],2); M.append(rejilla(P,np.stack([X+.5,Y-7],2)%1,rigido(X.size,'head').reshape(X.shape+(28,))))
    return x(fin(junta_m(*M),V0,[160,80,40],tapar=False),tex='',orden=9.7,sinCerrar=1)
def aros():
    L=[]; a=np.linspace(0,2*PI,21)[:-1]
    for s in(1,-1): c_=np.array([s*.835,7.13-.21,.44]); L.append((c_+np.stack([0*a+s*.02*np.sin(a),np.cos(a)*.20,np.sin(a)*.20],1),.024,True))
    return x(fin(tubos(L,'head',6),V0,[300,140,60],tapar=False,err=.3),tex='',orden=9.8,sinCerrar=1)
def bola(c_,r,h,n=9,m=6): u,v=np.meshgrid(np.linspace(0,2*PI,n+1),np.linspace(0,PI,m+1)); P=c_+np.stack([np.cos(u)*np.sin(v),np.cos(v),np.sin(u)*np.sin(v)],2)*r; return rejilla(P,np.stack([u/2/PI,v/PI],2),rigido(u.size,h).reshape(u.shape+(28,)))
def perlas(): return x(fin(junta_m(*[bola(np.array([s*.85,7.13,.45]),.062,'head') for s in(1,-1)]),V0,[190,90,40],tapar=False,err=.4),tex='',orden=9.8,sinCerrar=1)
def collar():
    cu=VPF[:13380]; M=[]; a=np.linspace(-PI,PI,37)[:-1]
    for q in a: y=5.95-.42*(1+np.cos(q))/2; r=cae(cu[abs(cu[:,0])<1.2],np.array([[q]]),[y],[.25],.035,False,lat=.12,dy=.1)[0,0]; M.append((q,y,r))
    Q=np.array(M); r=gf(Q[:,2],1.,mode='wrap'); C_=np.stack([np.sin(Q[:,0])*r,Q[:,1],.25+np.cos(Q[:,0])*r],1); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[C_,C_[:1]],axis=0),axis=1))]; n=44; t=np.arange(n)/n*s[-1]; B=np.stack([np.interp(t,s,np.r_[C_[:,i],C_[:1,i]]) for i in range(3)],1); G=junta_m(*[bola(p,.052,'spine_03',6,4) for p in B]); G['W']=pesos(np.repeat(B,35,0),VPF,20,.2); return x(fin(G,VPF,[1300,440,120],tapar=False,err=.5),tex='',orden=9.8)
def flor(cen=(-.67,7.97,.12),dir=(-.93,.30,.05),R=.30): # un clavel en el pelo
    d=np.array(dir)/np.linalg.norm(dir); e1=np.cross(d,[0,0,1.]); e1/=np.linalg.norm(e1); e2=np.cross(d,e1); M=[]; rng=np.random.default_rng(4); c0=np.array(cen)+d*.07
    for k,(r1,h) in enumerate(((1.,.02),(.86,.10),(.66,.17),(.42,.22))): u,v=np.meshgrid(np.linspace(0,2*PI,37),np.linspace(0,1,6)); f=np.cos(u*7+k*1.3)*.5+np.cos(u*17+k)*.35; r=R*r1*v*(1+.10*f*v); hh=h+R*.42*v**2*(1-.2*k)+.05*f*v**2; P=c0+d*hh[...,None]+e1*(np.cos(u)*r)[...,None]+e2*(np.sin(u)*r)[...,None]; M.append(rejilla(P,np.stack([(np.cos(u)*v+1)/2,(np.sin(u)*v+1)/2],2),rigido(u.size,'head').reshape(u.shape+(28,))))
    return x(fin(junta_m(*M),V0,[620,240,60],tapar=False),tex='',orden=9.6,sinCerrar=1)
# ---- recortes de prendas que ya están ----
def pierna(M): return M['W'][:,[HU(h) for h in('thigh_l','calf_l','thigh_r','calf_r')]].sum(1)
def recortes(n):
    if n=='corto_f': M,VP=de(c+'female_casualsuit01/female_casualsuit01',[1],VF,.09); return x(remata(recorta(M,M['P'][:,1]+2.75),VP,[1000,380,100],bb=P1['vaquero_f']['bb']),tex='vaquero_f',orden=1)
    if n=='sayo': M,VP=de(c+'male_casualsuit02/male_casualsuit02',[1],VM,.10); return x(remata(recorta(M,np.where(brazo(M)>.4,1.,M['P'][:,1]-1.25)),VP,[1800,560,120],bb=P1['jersey_m']['bb']),tex='jersey_m',orden=4)
    if n=='corto_m': M,VP=de(c+'male_casualsuit04/male_casualsuit04',[1],VM,.10); return x(remata(recorta(M,M['P'][:,1]+3.75),VP,[1200,420,100],bb=P1['vaquero_m']['bb']),tex='vaquero_m',orden=1)
    if n=='tirantes': M,VP=de(c+'female_casualsuit01/female_casualsuit01',[0],VF,.05); P=M['P']; s=1.42-abs(P[:,0])-.0*P[:,1]; s=np.where(P[:,1]>3.9,s,np.where(brazo(M)>.5,-1.,1.)); M=recorta(M,s); return x(remata(encima(M,[P1['vaquero_f']],.05),VP,[1500,480,110],bb=P1['camiseta_f']['bb']),tex='camiseta_f',gira=1,orden=3)
    if n=='blusa_dentro': M,VP=de(c+'female_elegantsuit01/female_elegantsuit01',[1],VF,.07); return x(remata(recorta(M,np.where(brazo(M)>.5,1.,M['P'][:,1]-1.8)),VP,[2600,760,140],bb=P1['blusa_f']['bb']),tex='blusa_f',orden=3)
    if n=='remetida': M,VP=de(c+'male_casualsuit01/male_casualsuit01',range(99),VM,.06); return x(remata(recorta(M,np.where(brazo(M)>.4,1.,M['P'][:,1]-1.30)),VP,[2700,800,150],bb=P1['remetida']['bb']),tex='remetida',orden=3)
    if n=='jersey_f': M,VP=de(c+'male_casualsuit02/male_casualsuit02',[1],VF,.10); return x(remata(encima(M,[P1['camiseta_f'],P1['vaquero_f'],P1['traje_pant']],.07,vueltas=3),VP,[2000,620,130],bb=P1['jersey_m']['bb']),tex='jersey_m',orden=4.4)
    if n=='pretina': M,VP=de(c+'male_casualsuit01/male_casualsuit01',range(99),VM,.07); M=encima(M,[P1['remetida'],P1['vaquero_m'],P1['traje_pant']],.02,vueltas=3); y=M['P'][:,1]; return x(remata(recorta(M,np.where(brazo(M)>.4,-1.,np.minimum(y-1.20,2.05+.24*suave01(.75,.05,M['P'][:,2])-y))),VP,[420,160,40],bb=[0,0,1,1]),tex='',orden=3.6) # la cintura del pantalón, por encima de la camisa remetida
    if n=='chaquetilla': M,VP=de(c+'male_elegantsuit01/male_elegantsuit01',[1],VM,.08); P0=M['P'].copy(); M=encima(M,[P1['remetida'],faja()],.06,vueltas=3); M['P']=P0+(M['P']-P0)*suave01(4.7,3.9,P0[:,1])[:,None]; return x(remata(recorta(M,np.where(brazo(M)>.4,1.,M['P'][:,1]-2.2-.25*np.clip(1-abs(M['P'][:,0]),0,1)*(M['P'][:,2]<0))),VP,[3300,950,170],bb=P1['traje_chaq']['bb']),tex='traje_chaq',orden=5)
FN=dict(fedora=fedora,flamenca_talle=flamenca_talle,flamenca=flamenca,manga_volantes=volantes_manga,peineta=peineta,mantilla=mantilla,manton=manton,fleco=fleco,capa=capa,tunica=tunica,capirote=capirote,faja=faja,cinturon=cinturon,cingulo=cingulo,cordobes=sombrero_cordobes,cinta=cinta_sombrero,panuelo=panuelo,bufanda=bufanda,gafas=gafas_vista,gafas_redondas=gafas_redondas,cristales=cristales,aros=aros,perlas=perlas,collar=collar,flor=flor)
REC=['corto_f','blusa_dentro','sayo','corto_m','tirantes','jersey_f','chaquetilla','remetida','pretina']
def una3(n): return n,(FN[n]() if n in FN else recortes(n))
if __name__=='__main__':
    N=sys.argv[1:] or list(FN)+REC; R=pickle.load(open(SAL+'piezas3.pkl','rb')) if os.path.exists(SAL+'piezas3.pkl') else {}
    with ProcessPoolExecutor(4) as e:
        F=[(n,e.submit(una3,n)) for n in N]
        for n,f in F:
            try: R[n]=f.result()[1]; info(n,R[n])
            except Exception as q: import traceback; print('FALLA',n,repr(q)); traceback.print_exc()
    pickle.dump(R,open(SAL+'piezas3.pkl','wb'))
