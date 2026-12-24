# Peinados hechos para el pueblo: el pelo recogido sigue la forma de la cabeza y el suelto cae sobre los hombros.
# Cada superficie va de la raíz a la punta (la v de la lámina «pelo_mechas» baja de 1 a 0).
from piezas3 import *
from scipy import ndimage as nd
C0=np.array([0,7.70,CZ]); HF=HD[(abs(V0[HD][:,0])<.80)|(V0[HD][:,1]>7.9)]; _D=V0[HF]-C0; _RR=np.linalg.norm(_D,axis=1); _TD=cKDTree(_D/_RR[:,None]); s01=suave01
TEX='pelo_mechas'
def un(v): return v/np.maximum(1e-9,np.linalg.norm(v,axis=-1,keepdims=True))
def casco(d): # distancia del centro de la cabeza a la piel en esa dirección
    d=un(np.asarray(d,float)); s=d.shape[:-1]; q,i=_TD.query(d.reshape(-1,3),k=12); w=np.exp(-(q/.09)**2)+1e-6; return ((_RR[i]*w).sum(1)/w.sum(1)).reshape(s)
def en(az,y): # dirección que corresponde a un ángulo (0 = frente) y una altura
    az=np.asarray(az,float); y=np.asarray(y,float); az,y=np.broadcast_arrays(az,y); el=np.full(az.shape,.3); lo,hi=np.full(az.shape,-1.2),np.full(az.shape,PI/2)
    for _ in range(22):
        el=(lo+hi)/2; d=np.stack([np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el)],-1); q=C0[1]+d[...,1]*casco(d)>y; hi=np.where(q,el,hi); lo=np.where(q,lo,el)
    return np.stack([np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el)],-1)
# la raíz del pelo de mujer, sin entrar en la oreja
def raiz(g): return np.interp(g,[0,14,28,42,54,64,72,82,95,101,107,113,122,142,180],[8.23,8.23,8.17,8.05,7.86,7.66,7.60,7.72,7.75,7.62,7.36,7.12,6.98,6.88,6.80])
def arco(a,b,t): # camino por la esfera
    a,b=un(a),un(b); w=np.arccos(np.clip((a*b).sum(-1),-1,1))[...,None]; sw=np.maximum(1e-5,np.sin(w)); return np.where(w<1e-3,a,(np.sin((1-t)*w)*a+np.sin(t*w)*b)/sw)
def pliega(u): u=np.asarray(u)%2.; return .004+.992*np.where(u>1,2-u,u) # la lámina no se repite: se dobla
def parte(P,u,v,W,al=None): # corta la cuadrícula por donde la lámina da la vuelta, para que ningún triángulo la cruce
    n,m=P.shape[:2]; k=np.floor(u+1e-6).astype(int); M=[]
    return rejilla(P,np.stack([pliega(u),v],2),W)
def tejido(P,u,v,W): # u por columnas (mismo valor en toda la columna): se añaden columnas justo en los dobleces
    U=u[0] if u.ndim==2 else u; o=[]; cols=[]
    for j in range(len(U)-1):
        cols.append((j,0.)); a,b_=U[j],U[j+1]; s=np.sign(b_-a) or 1
        for q in np.arange(np.floor(min(a,b_))+1,max(a,b_)-1e-9): f=(q-a)/(b_-a); cols.append((j,f)) if 1e-3<f<1-1e-3 else None
    cols.append((len(U)-2,1.)); cols=sorted(set(cols)); J=np.array([c[0] for c in cols]); F=np.array([c[1] for c in cols]); mez=lambda A:A[:,J]*(1-F.reshape((1,-1)+(1,)*(A.ndim-2)))+A[:,J+1]*F.reshape((1,-1)+(1,)*(A.ndim-2))
    uu=U[J]*(1-F)+U[J+1]*F; return rejilla(mez(P),np.stack([np.repeat(pliega(uu)[None],len(P),0),mez(v)],2),mez(W))
def cabezon(P,cuello=0.): # pesos: pegado a la cabeza; por debajo del cuello acompaña a la espalda
    W=np.zeros(P.shape[:-1]+(28,)); y=P[...,1]; h=s01(4.9,6.5,y); q=s01(3.0,4.6,y); W[...,5]=h; W[...,HU('spine_03')]=(1-h)*q; W[...,HU('spine_02')]=(1-h)*(1-q); return W
def rizo_n(P): # normales de la cuadrícula hacia fuera de la cabeza
    a=np.gradient(P,axis=0); b_=np.gradient(P,axis=1); n=un(np.cross(b_,a)); return n
# ---- pelo recogido hacia un punto ----
def recoge(az,y,vol=.13,n=80,k=16,largo=.62,rep=5,borde=raiz,cerca=.13,alza=0.):
    """El pelo va de la raíz al punto (az, y). vol: cuánto se separa de la cabeza"""
    G=en(np.array(rad(az)),np.array(y)); e1=un(np.cross(G,[1.,0,0])); e2=np.cross(e1,G); ph=np.linspace(-PI,PI,n+1); D=np.cos(ph)[:,None]*e1+np.sin(ph)[:,None]*e2; an=np.linspace(.02,2.75,260)
    d=np.cos(an)[None,:,None]*G+np.sin(an)[None,:,None]*D[:,None]; r=casco(d); X=C0+d*r[...,None]; gr=np.degrees(np.arctan2(abs(X[...,0]),X[...,2]-CZ)); fu=X[...,1]-borde(gr)<0; fu[:,:4]=False; j=np.argmax(fu,1); A=an[j]; A=gf(A,1.1,mode='wrap')
    t=np.linspace(0,1,k)**.9; ang=A[None]*(1-t[:,None])+.05*t[:,None]; d=np.cos(ang)[...,None]*G+np.sin(ang)[...,None]*D[None]; r=casco(d); ab=(A[None]-ang); vo=.012+(vol-.012)*s01(0,.42,ab)*(1+alza*np.sin(np.clip(ab/1.2,0,1)*PI)); 
    mech=.012*np.cos(ph*17+2*np.sin(ph*5))+.010*np.cos(ph*31+1); P=C0+d*(r+vo+mech[None]*s01(.05,.5,ab))[...,None]; v=.990-t[:,None]*largo*np.ones(n+1); u=ph/PI*rep/2+7
    return tejido(P,u,v,cabezon(P)),C0+G*(casco(G)+vol)
def con_raya(az,y,vol=.13,n=26,k=22,lado=0.,largo=.70,rep=2.2,hasta=1.,abomba=.10): # raya al medio y pelo hacia atrás hasta (az, y): dos mitades
    M=[]; gp=np.radians(7*lado)
    for s in(1.,-1.):
        c=np.linspace(0,1,n+1); t=np.linspace(0,1,k); aG=rad(az)*s if az<179 else PI*s; G=en(np.array(aG),np.array(y))
        # la raya: de la frente a la coronilla; por detrás, el pelo sale de la coronilla
        fr=en(np.array(gp),np.array(8.23)); cor=un(np.array([0,1.,-.42])); R_=arco(fr[None],cor[None],np.clip(c/.62,0,1)[:,None]) if az>=179 else np.where((c<.45)[:,None],arco(fr[None],cor[None],np.clip(c/.45,0,1)[:,None]),arco(cor[None],en(np.array(PI),np.array(6.92))[None],np.clip((c-.45)/.55,0,1)[:,None]))
        # borde de delante: baja por la raíz, pasa por encima de la oreja y va a la nuca
        q=np.linspace(0,1,200); ga=q*(az if az<179 else 180); yb=raiz(ga); H=en(rad(ga)*s,yb); H[-1]=G; w=s01(.80,1.,q)[:,None]; H=un(H*(1-w)+G*w); l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(H,axis=0),axis=1))]; l/=l[-1]; H=un(np.stack([np.interp(t,l,H[:,i]) for i in range(3)],1))
        B=arco((cor if az>=179 else R_[-1])[None],G[None],t[:,None]); B[-1]=G
        T,Cc=np.meshgrid(t,c,indexing='ij'); T=T[...,None]; Cc=Cc[...,None]; cc=Cc**.85; d=(1-cc)*H[:,None]+cc*B[:,None]+(1-T)*R_[None]+T*G-((1-cc)*(1-T)*H[0]+cc*(1-T)*B[0]+(1-cc)*T*G+cc*T*G); d=un(d); r=casco(d); T=T[...,0]; Cc=Cc[...,0]
        bo=np.minimum(s01(0,.20,T),1)*(.35+.65*s01(0,.16,Cc)); vo=.014+(vol-.014)*bo*(1+abomba*np.sin(T*PI)*4*.25); me=(.012*np.cos(c*19+1)+.008*np.cos(c*37))[None]*s01(0,.3,T); P=C0+d*(r+vo+me)[...,None]; P[...,0]=np.where(T<.5,np.where(P[...,0]*s<.004,.004*s,P[...,0]),P[...,0])
        v=1-(.018+T*largo*hasta); M.append(tejido(P[:,::1 if s>0 else -1],c[::1 if s>0 else -1]*rep+(3 if s>0 else 9),v[:,::1 if s>0 else -1],cabezon(P[:,::1 if s>0 else -1])))
    return junta_m(*M)
# ---- lo que cuelga o se enrolla ----
def cola(C_,an,gr=.55,n=20,rep=3.,v0=.95,v1=.0,W=None,ab=.0,semilla=0,giro=0.): # mechón cerrado a lo largo de una curva; an: medio ancho en cada punto
    C_=np.asarray(C_,float); m=len(C_); t=un(np.gradient(C_,axis=0)); an=np.broadcast_to(np.asarray(an,float),(m,)); e1=un(np.cross(t,np.array([0,.05,1.]))); e2=np.cross(e1,t); a=np.linspace(-PI,PI,n+1); on=1+.07*np.cos(a*5+semilla)+.05*np.cos(a*9+2*semilla); P=C_[:,None]+e1[:,None]*(np.cos(a+giro)*on)[None,:,None]*an[:,None,None]+e2[:,None]*(np.sin(a+giro)*on)[None,:,None]*an[:,None,None]*gr
    v=np.repeat(np.linspace(v0,v1,m)[:,None],n+1,1); return tejido(P,a/PI*rep/2+5+semilla,v,cabezon(P) if W is None else W(P))
def curva(pts,m): # curva suave por unos puntos
    from scipy.interpolate import CubicSpline
    p=np.asarray(pts,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; return CubicSpline(s/s[-1],p)(np.linspace(0,1,m))
def trenza(C_,r,vueltas,n=7,W=None,punta=.35,rep=1.,cab0=1.): # tres cabos que se cruzan
    C_=np.asarray(C_,float); m=len(C_); t=un(np.gradient(C_,axis=0)); z=np.array([0,0,1.]) if abs(t[:,2]).mean()<.8 else np.array([0,1.,0]); e1=un(np.cross(t,z)); e2=np.cross(e1,t); s=np.linspace(0,1,m); rr=np.broadcast_to(np.asarray(r,float),(m,)); M=[]
    for k in range(3):
        f=2*PI*(s*vueltas+k/3); X=C_+e1*(np.sin(f)*rr*.62)[:,None]+e2*(np.sin(2*f)*rr*.34)[:,None]; tt=un(np.gradient(X,axis=0)); a1=un(np.cross(tt,e2)); a2=np.cross(a1,tt); a=np.linspace(0,2*PI,n+1); q=rr*.56; P=X[:,None]+a1[:,None]*(np.cos(a)[None]*q[:,None])[...,None]+a2[:,None]*(np.sin(a)[None]*q[:,None]*.80)[...,None]; v=np.repeat((.93-.55*s)[:,None],n+1,1); M.append(rejilla(P,np.stack([np.repeat((.05+.30*k+.28*abs(a/PI-1))[None],m,0),v],2),cabezon(P) if W is None else W(P)))
    return junta_m(*M)
def goma(c_,eje,r,g=.055): # la goma o el lazo que sujeta
    e=un(np.array(eje,float)); e1=un(np.cross(e,[1.,0,.01])); e2=np.cross(e,e1); a=np.linspace(0,2*PI,17)[:-1]; return np.asarray(c_)+e1*(np.cos(a)*r)[:,None]+e2*(np.sin(a)*r)[:,None],g,True
def rosca(c_,eje,R,r,vueltas=1.,n=11,m=34,rep=1.4): # moño: un rodete de pelo retorcido y el centro cerrado
    e=un(np.array(eje,float)); e1=un(np.cross(e,[1.,0,.01])); e2=np.cross(e,e1); c_=np.asarray(c_,float); a=np.linspace(0,2*PI,m+1); f=np.linspace(-.72*PI,.86*PI,n); A,F=np.meshgrid(a,f,indexing='ij'); on=1+.06*np.sin(3*A+F*2)+.04*np.sin(7*A); rr=R+r*np.cos(F)*on; P=c_+e1*(np.cos(A)*rr)[...,None]+e2*(np.sin(A)*rr)[...,None]+e*(np.sin(F)*r*on*1.05)[...,None]
    u=(F/(2*PI)*1.6+A/(2*PI)*vueltas*2+4).T; v=(.86-.5*((A/(2*PI)*2)%1.)); M=[]
    # el pelo da la vuelta al rodete: la v sigue el ángulo y la u la sección, con un poco de torsión
    P=P.transpose(1,0,2); vv=np.repeat((.90-.45*abs((a/PI)-1))[None],n,0); uu=np.repeat((f/(2*PI)*rep+4)[:,None],m+1,1)+.0*A.T
    return rejilla(P,np.stack([pliega(uu+.18*np.sin(a)[None]),vv],2),cabezon(P))
def sellado(M,tris,**k): return x(remata(M,VP0,list(tris),bb=[0,0,1,1],attr=[.5,.5],tapar=False,**k),tex=TEX,tipo=2,sobre=1)
# ---- pelo suelto ----
_ar=[HU(h+l) for h in('upperarm_','lowerarm_','hand_','dedos1_','dedos2_','pulgar_') for l in 'lr']
def relieve(): # por delante y por detrás, hasta dónde llega el cuerpo vestido en cada punto (x, y)
    from scipy.interpolate import RegularGridInterpolator as RG
    f=b['f'][b['g']==0]; f=f[(f<13380).all(1)&(W28[f][:,:,_ar].sum(2)<.45).all(1)]; g=np.linspace(0,1,5); T=np.concatenate([((VP0[f[:,0]]*(1-u)+VP0[f[:,1]]*u)*(1-v)+(VP0[f[:,3]]*(1-u)+VP0[f[:,2]]*u)*v) for u in g for v in g]); T=T[(T[:,1]>1)&(T[:,1]<7.8)]
    gx=np.arange(-2.4,2.41,.08); gy=np.arange(1.,7.81,.08); F=np.full((len(gy),len(gx)),-9.); B=np.full_like(F,9.); ix=np.round((T[:,0]+2.4)/.08).astype(int); iy=np.round((T[:,1]-1.)/.08).astype(int); np.maximum.at(F,(iy,ix),T[:,2]); np.minimum.at(B,(iy,ix),T[:,2]); hay=nd.binary_closing(F>-8,iterations=2)
    # donde no hay cuerpo se prolonga el borde más cercano, para que no haya saltos
    j=nd.distance_transform_edt(~(F>-8),return_distances=False,return_indices=True); F=F[tuple(j)]; B=B[tuple(j)]; k=dict(bounds_error=False,fill_value=None); G=lambda A:RG((gy,gx),nd.gaussian_filter(A,1.),**k); return G(nd.maximum_filter(F,3)),G(nd.minimum_filter(B,3)),G(nd.binary_dilation(hay,iterations=2).astype(float))
_RE=[]
def suelto(largo,vol=.15,lado=0.,abre=60,cs=.30,n=34,k=54,onda=0.,paso=1.15,rep=3.0,capas=2,delante=0.,dentro=0.,sem=1,ancho=1.,raiz_v=.03,atras=False,pega=.13,crece=0.):
    """largo: altura a la que acaba (6,6 = barbilla, 5,6 = hombros, 3 = media espalda) · cs: parte que cae por delante · onda: ondulación · atras: todo por la espalda"""
    if not _RE: _RE.append(relieve())
    zf,zb,hay=_RE[0]; rng=np.random.default_rng(sem); y0=7.55; M=[]; nd_=max(8,int(k*(y0-largo)/(y0-largo+1.9))); nc=k-nd_
    for s in(1.,-1.):
        nf=max(3,int(round(n*cs))); hojas=[(np.linspace(0,cs+.03,nf+1),1)] if not atras else []; hojas.append((np.linspace(cs-.03 if not atras else 0,1,n-nf+1 if not atras else n+1),0)); fa_=gf(rng.normal(size=200),6)*3.
        for c,fr_ in hojas:
            m=len(c); gp=np.radians(9*lado); f0=en(np.array(gp),np.array(8.23)); cor=un(np.array([0,1.,-.45])); R_=arco(f0[None],cor[None],np.clip(c/.55,0,1)[:,None]); a0=np.radians(abre); az=(a0+(PI-a0)*c**.92)*s; E=en(az,np.full(m,y0)); t=np.linspace(0,1,nc)[:,None,None]
            med=un(R_*.62+E*.5+np.stack([np.sin(az)*.35,np.full(m,.28),np.cos(az)*.10],1)); q1=arco(R_[None],med[None],t); q2=arco(med[None],E[None],t); d=arco(q1,q2,t); r=casco(d); T=t[...,0]; g_=.35+.65*s01(0,.12,c) if abs(lado)<.1 else .55+.45*s01(0,.12,c); vo=.02+(vol-.02)*s01(0,.34,T)*g_[None]; A=C0+d*(r+vo)[...,None]; A[...,0]=np.where(A[...,0]*s<.006,.006*s,A[...,0]) if lado==0 else A[...,0]
            fin=largo+(delante*(1-c/max(cs,1e-3)) if fr_ else 0*c); tt=np.linspace(0,1,nd_+1)[1:]; ys=y0+(fin[None]-y0)*tt[:,None]
            if fr_: xt=np.interp(c/cs,[0,1],[.60,1.16])*ancho
            else:
                e=np.clip((c-(cs if not atras else 0))/(1-(cs if not atras else 0)),0,1); xt=np.interp(e,[0,1],[1.26*ancho if not atras else .98*ancho,.0])
            borde=(c/max(cs,1e-3) if fr_ else np.clip(1-(c-cs)/.22,0,1) if not atras else 0*c)**1.5; w=1-s01(5.45-.1*borde,7.2-.75*borde,ys); x_=(abs(A[-1,:,0])[None]*(1-w)+xt[None]*w)*s; z_=np.zeros_like(x_); X2=np.stack([ys,x_],2); cl=pega+vol*.35+.09*np.exp(-((ys-5.75)/.42)**2)*(0 if fr_ else 1); toca=hay(X2)>.5
            if fr_: zz=zf(X2)+cl; ac=np.maximum.accumulate(np.where(ys<6.0,zz,-9),0); ac=np.where(ac<-8,zz,ac); z_=A[-1,:,2][None]*(1-w)+np.maximum(ac-.05*np.clip(4-ys,0,3),zz)*w; z_=np.where(toca&(ys<6.9),np.maximum(z_,zz),z_)
            else:
                zz=zb(X2)-cl; ac=np.minimum.accumulate(np.where(ys<6.0,zz,9),0); ac=np.where(ac>8,zz,ac); z_=A[-1,:,2][None]*(1-w)+np.minimum(ac,zz)*w; z_=np.where(toca&(ys<6.9),np.minimum(z_,zz),z_)
            for i in range(nd_-2,-1,-1): # el pelo se acerca a los hombros en cuesta, sin escalones
                q=.75*(ys[i]-ys[i+1]); z_[i]=np.maximum(z_[i],z_[i+1]-q) if fr_ else np.minimum(z_[i],z_[i+1]+q)
            z_=nd.gaussian_filter(z_,(1.6,1.0),mode='nearest'); z_=np.where(toca&(ys<6.7),np.maximum(z_,zz+.02) if fr_ else np.minimum(z_,zz-.04),z_); z_=nd.gaussian_filter(z_,(.7,.7),mode='nearest'); B_=np.stack([x_,ys,z_],2); de=A[-1]-(B_[0]+(B_[0]-B_[1])); f=np.exp(-(np.arange(nd_)+1)/(nd_*.12+1.2))[:,None,None]; P=np.concatenate([A,B_+de[None]*f]); L=np.r_[np.zeros((1,m)),np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=2),axis=0)]
            v=1-(raiz_v+(1-raiz_v)*L/L[-1][None]); cc=P*0; cc[...,2]=.25; cc[...,1]=P[...,1]; N_=un(P-cc); bajo=(1-s01(5.2,6.6,P[...,1]))[...,None]; N_=un(N_*(1-bajo)+np.array([.25*s,0,1. if fr_ else -1.])*bajo); tg=np.stack([N_[...,2],0*N_[...,0],-N_[...,0]],2)
            if crece: P=P+N_*(crece*s01(.5,3.,L))[...,None]
            if onda:
                am=s01(.5,2.4,L); fa=np.interp(c*199,np.arange(200),fa_)+c*3; q=2*PI*L/paso+fa[None]; P=P+N_*(onda*am*(1+np.sin(q)))[...,None]+tg*(onda*.8*am*np.cos(q)*s*(1-s01(.84,.97,c)))[...,None]
            if dentro: P=P-N_*(dentro*s01(.80,1.,L/L[-1][None])**1.5)[...,None]
            for h in range(capas): # una segunda capa por dentro da cuerpo a las puntas
                Q=P-N_*(.075*h*s01(-.2,1.6,L-L[-1].max()*.4))[...,None]; vv=np.clip(v+.05*h*s01(.4,1.,1-v),0,1); uu=c*rep+(2.2 if s>0 else 7.4)+h*.37; o=slice(None) if s>0 else slice(None,None,-1); i0=0 if h==0 else int(np.argmax(L.min(1)>L[-1].max()*.42)); M.append(tejido(Q[i0:,o],uu[o],vv[i0:,o],cabezon(Q[i0:,o])))
    return junta_m(*M)
def flequillo(ancho=52,hasta=7.70,curva_=.10,vol=.13,n=22,k=12,desde=8.46,lado=0.,rep=2.): # hasta: altura de las puntas; lado: se peina hacia un lado
    c=np.linspace(-1,1,n+1); t=np.linspace(0,1,k); az=np.radians(ancho)*c; ar=np.radians(ancho*.62)*c-np.radians(18)*lado; a=en(ar,np.full(n+1,desde)); yb=hasta-curva_*abs(c)**2.2-.16*lado*c; y1=np.maximum(yb,7.3); T=t[:,None]; Az=ar[None]*(1-T)+az[None]*T+np.radians(16)*lado*T; Y=desde+(yb-desde)[None]*T; d=en(Az,Y); r=casco(d); P=C0+d*(r+.03+(vol-.03)*np.sin(np.clip(T*1.15,0,1)*PI*.72)+.012*np.cos(c*21)[None]*T)[...,None]; v=1-(.05+.84*T)*np.ones(n+1); return tejido(P,c*rep/2+3.3,v,cabezon(P))
def tirabuzones(sup,n,largo,R=.13,paso=.62,ancho=.12,sem=3,m=None,cae_=.0): # rizos sueltos que salen de una superficie
    rng=np.random.default_rng(sem); M=[]
    for q,l,nn in sup: 
        m_=m or max(8,int(l/paso*7)); s=np.linspace(0,1,m_); f=2*PI*l*s/paso*rng.choice([1,-1])+rng.uniform(0,6.3); R_=R*(.75+.5*rng.random())*np.interp(s,[0,.15,.8,1],[.35,1,1,.5]); C_=q+np.stack([0*s,-l*s,0*s],1)+nn*(R*.5+.02*s)[:,None] if np.ndim(R) else q+np.stack([0*s,-l*s,0*s],1)+nn[None]*(R*.4); X=C_+np.stack([np.cos(f)*R_,0*f,np.sin(f)*R_],1); w=np.array([0,1.,0])*ancho; P=np.stack([X+w*np.interp(s,[0,.1,.85,1],[.5,1,1,.3])[:,None],X-w*np.interp(s,[0,.1,.85,1],[.5,1,1,.3])[:,None]],1); u0=rng.uniform(.02,.7); M.append(rejilla(P,np.stack([np.repeat(np.array([[u0,u0+.24]]),m_,0),np.repeat((.90-.42*s)[:,None],2,1)],2),cabezon(P)))
    return junta_m(*M)
# ---- cada peinado ----
def en_p(az,y,sep=.10): d=en(np.array(rad(az)),np.array(y)); return C0+d*(casco(d)+sep)
NUCA=lambda y,sep=.10:en_p(180,y,sep)
def alta(largo=3.4): p=NUCA(8.42); C_=curva([p+[0,-.04,.10],p+[0,.10,-.30],p+[0,-.25,-.72],p+[0,-1.6,-.72],[0,4.6,-1.02],[0,largo,-1.12]],26); w=np.interp(np.linspace(0,1,26),[0,.06,.2,.5,.85,1],[.16,.20,.34,.40,.34,.20]); return cola(C_,w,.62)
LADO=(128,7.10) # donde se recoge el pelo a cada lado, detrás de la oreja
def colas_lado(largo=4.0): # dos coletas que caen por delante de los hombros
    M=[]
    for s in(1,-1): p=en_p(LADO[0]*s,LADO[1]); C_=curva([p+[-.06*s,.03,.04],p+[.24*s,.04,-.06],p+[.42*s,-.42,.0],[s*1.30,6.05,.32],[s*1.22,5.2,.98],[s*1.12,largo,1.42]],24); M.append(cola(C_,np.interp(np.linspace(0,1,24),[0,.06,.25,.6,.9,1],[.13,.17,.31,.33,.25,.14]),.72,14,2.6,semilla=s))
    return junta_m(*M)
def trenzas(largo=3.75):
    M=[]
    for s in(1,-1): p=en_p(LADO[0]*s,LADO[1]); C_=curva([p,p+[.12*s,-.22,-.04],[s*1.06,6.35,.02],[s*1.10,5.85,.52],[s*1.02,5.2,1.10],[s*.92,4.5,1.46],[s*.86,largo,1.62]],64); M+=[trenza(C_,np.interp(np.linspace(0,1,64),[0,.1,.8,1],[.17,.21,.17,.11]),6.5),cola(curva([C_[-1]+[0,.03,0],C_[-1]+[0,-.22,.0],C_[-1]+[0,-.5,-.02]],7),[.07,.12,.14,.14,.12,.10,.06],.8,10,1.4,.55,.02)]
    return junta_m(*M)
def trenza_lado(): p=NUCA(7.0); C_=curva([p,p+[.25,-.28,.02],[.92,6.28,-.10],[1.12,5.84,.50],[1.02,5.2,1.12],[.90,4.4,1.50],[.84,3.3,1.62]],74); return junta_m(trenza(C_,np.interp(np.linspace(0,1,74),[0,.08,.3,.8,1],[.24,.27,.27,.20,.13]),6.5),cola(curva([C_[-1]+[0,.03,0],C_[-1]+[0,-.25,.0],C_[-1]+[0,-.58,-.02]],7),[.09,.15,.17,.17,.14,.11,.06],.8,10,1.4,.55,.02))
def corona_trenza(): # la trenza rodea la cabeza
    a=np.linspace(-PI,PI,121); d=en(a,8.20+.24*np.cos(a)-.13*np.cos(2*a)); C_=C0+d*(casco(d)+.18)[:,None]; C_[-1]=C_[0]; return trenza(C_,.20,14,9)
def rizos(sem=5): # rizos largos: una base ondulada y tirabuzones por encima
    base=suelto(4.75,vol=.26,onda=.055,paso=.62,cs=.32,crece=.10,abre=62,ancho=1.08,capas=1); rng=np.random.default_rng(sem); P=base['P']; q=np.where((P[:,1]<7.9)&(P[:,1]>5.9))[0]; S=[]; pts=[]
    for i in rng.permutation(q):
        p=P[i]
        if all(np.linalg.norm(p-o)>.40 for o in pts): pts.append(p); n=un(p-np.array([0,p[1],.2])); S.append((p-n*.04,rng.uniform(.75,1.15)*np.clip(p[1]-4.7,.8,1.7),n))
    return junta_m(base,tirabuzones(S[:58],0,0,R=.115,paso=.42,ancho=.095,sem=sem))
def semi(): return recoge(180,7.95,vol=.17,borde=lambda g:np.interp(g,[0,28,54,64,75,180],[8.23,8.17,7.86,7.72,7.74,7.74]),rep=5)[0]
def cola_semi(): p=NUCA(7.95,.14); C_=curva([p+[0,0,.10],p+[0,-.03,-.05],p+[0,-.42,-.07],[0,6.7,-.60],[0,5.9,-.74]],18); return cola(C_,np.interp(np.linspace(0,1,18),[0,.1,.4,.8,1],[.13,.17,.30,.32,.2]),.5,14,2.4)
def goma_pelo(c_,eje,r): C_,g,_=goma(c_,eje,r); return tubos([(C_,g,True)],'head',6)
PEI=dict(pelo_casco_alto=lambda:(recoge(180,8.42)[0],(1500,520,110)),pelo_casco_raya=lambda:(con_raya(180,7.02),(1700,600,120)),pelo_casco_lados=lambda:(con_raya(*LADO),(1700,600,120)),
 pelo_cola_alta=lambda:(alta(),(900,320,80)),pelo_colas_lado=lambda:(colas_lado(),(1300,460,110)),pelo_trenzas=lambda:(trenzas(),(2600,800,160)),pelo_trenza_lado=lambda:(trenza_lado(),(1700,560,110)),pelo_corona_trenza=lambda:(corona_trenza(),(2600,800,150)),
 pelo_mono_bajo=lambda:(rosca(NUCA(7.16,.26),[0,-.12,-1.],.25,.23),(900,300,70)),pelo_mono_alto=lambda:(rosca(en_p(180,8.62,.20),[0,1.,-.45],.24,.23),(900,300,70)),
 pelo_semi=lambda:(semi(),(1300,450,100)),pelo_cola_semi=lambda:(cola_semi(),(600,220,60)),pelo_suelta_atras=lambda:(suelto(3.4,vol=.12,atras=True,abre=92,onda=.05,paso=1.2),(2600,850,150)),
 pelo_raya_medio=lambda:(suelto(3.2),(3400,1100,200)),pelo_ondas=lambda:(suelto(3.5,onda=.085,vol=.20,paso=1.05),(4600,1500,240)),pelo_lado=lambda:(suelto(4.2,onda=.045,vol=.20,paso=1.5,lado=3.6),(3800,1200,200)),
 pelo_bob_ondas=lambda:(suelto(5.75,onda=.07,vol=.21,paso=.95,cs=.30,crece=.06),(3600,1200,200)),pelo_bob_recto=lambda:(suelto(6.45,vol=.19,dentro=.16,abre=58),(2600,900,160)),
 pelo_flequillo=lambda:(flequillo(),(420,160,40)),pelo_flequillo_lado=lambda:(flequillo(lado=1.,hasta=7.86),(420,160,40)),pelo_rizos=lambda:(rizos(),(6200,1900,260)))
def uno(n): M,t=PEI[n](); return n,sellado(M,t)
if __name__=='__main__':
    N=sys.argv[1:] or list(PEI); F=SAL+'peinados.pkl'; R=pickle.load(open(F,'rb')) if os.path.exists(F) and sys.argv[1:] else {}
    with ProcessPoolExecutor(4) as e:
        for n,f in [(n,e.submit(uno,n)) for n in N]:
            try: R[n]=f.result()[1]; info(n,R[n])
            except Exception as q: print('FALLA',n,repr(q),str(getattr(q,'__cause__',''))[-500:])
    pickle.dump(R,open(F,'wb'))
