# Calzado: salen de una horma (la malla ceñida de MakeHuman, que ya junta los dedos) recortada por donde pide cada modelo,
# con su suela y su tacón. Los de tacón se hacen con el pie ya levantado: levanta() es la misma cuenta que hace js/gente-cuerpo.js
from piezas4 import *
_t=b['names'].index('helper-tights'); FT_=b['f'][b['g']==_t]; FT_=np.concatenate([FT_[:,[0,1,2]],FT_[:,[0,2,3]]])
A0=reposo.articula(V0); TOB,BOLA=A0['foot_l'][0],A0['ball_l'][0]; SU=V0[:13380][:,1].min()
fw=(BOLA-TOB)*[1,0,1]; fw/=np.linalg.norm(fw); la=np.array([fw[2],0,-fw[0]]) # hacia delante y hacia fuera
_p=V0[:13380]; _p=_p[(_p[:,0]>0)&(_p[:,1]<-7.6)]; _s=(_p-TOB)@fw; S0,S1=_s.min(),_s.max(); LP=S1-S0 # talón y punta
def suave(a,b_,x): t=np.clip((x-a)/(b_-a),0,1); return t*t*(3-2*t)
def levanta(P,g,A=TOB,B=BOLA): # el pie en punta: gira g por el tobillo y los dedos vuelven a quedar planos
    P=np.asarray(P,float).copy(); f=(B-A)*[1,0,1]; f/=np.linalg.norm(f); e=np.linalg.norm(B-A)/np.linalg.norm(BOLA-TOB); s=np.sign(A[0]); q=P[:,0]*s>0
    def gira(P,C,a): d=P-C; u=d@f; y=d[:,1]; c,n=np.cos(a),np.sin(a); return P+f*(u*c+y*n-u)[:,None]+np.array([0,1.,0])*(-u*n+y*c-y)[:,None]
    k=suave(A[1]+.42*e,A[1]-.22*e,P[:,1]); kb=suave(-.30*e,.12*e,(P-B)@f)*k; R=gira(P,A,g*k); B1=gira(B[None],A,np.array([g]))[0]; R=gira(R,B1,-g*kb); P[q]=R[q]; return P
def levanta2(P,g): # los dos pies
    m=np.array([-1.,1,1]); return levanta(levanta(P,g),g,TOB*m,BOLA*m)
def loc(P): d=P-TOB; return (d@fw-S0)/LP,d@la,P[:,1]-SU # 0 talón … 1 punta; hacia fuera; altura sobre la planta
def divide(M): # parte cada triángulo en cuatro
    T=M['T']; e=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),axis=1); u,i=np.unique(e,axis=0,return_inverse=True); i=i.ravel(); n=len(M['P']); k=len(T); a,b_,c_=n+i[:k],n+i[k:2*k],n+i[2*k:]
    N={q:np.concatenate([M[q],(M[q][u[:,0]]+M[q][u[:,1]])/2]) for q in M if q!='T'}; return dict(**N,T=np.concatenate([np.stack(x,1) for x in((T[:,0],a,c_),(a,T[:,1],b_),(c_,b_,T[:,2]),(a,b_,c_))]))
def vecinas(T,n): e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); A.data[:]=1; return A,np.maximum(1,np.asarray(A.sum(1)).ravel())[:,None]
def norma_(P,T): f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N=np.zeros_like(P); [np.add.at(N,T[:,i],f) for i in range(3)]; return un_(N)
def malla_pierna(y1,partes=1,sua=2): # pierna y pie izquierdos, sin dedos, hasta y1
    v=np.unique(FT_[(V0[FT_][:,:,0]>0).all(1)&(V0[FT_][:,:,1]<y1).any(1)]); m=-np.ones(len(V0),int); m[v]=np.arange(len(v)); T=m[FT_[np.isin(FT_,v).all(1)]]; T=T[(T>=0).all(1)]; W=W28[v]; M=dict(P=V0[v].copy(),W=W/np.maximum(1e-9,W.sum(1))[:,None],T=T)
    if (norma_(M['P'],T)*(M['P']-M['P'].mean(0))).sum()<0: M['T']=T[:,::-1]
    for _ in range(partes):
        M=divide(M); A,g=vecinas(M['T'],len(M['P'])); 
        for _k in range(sua): M['P']=M['P']*.5+(A@M['P'])/g*.5
    return M
_piel=[_p]; KP=cKDTree(V0[:13380])
def horma(y1,m=.05,punta=0.,ancho=.0,cana=None): # m: holgura · punta: cuánto se afila · cana(y): holgura de la caña
    M=malla_pierna(y1+.5); T=M['T']; N=norma_(M['P'],T); P=M['P']; s,l,h=loc(P); P=P+N*(m if cana is None else np.where(h>.55,cana(h),m))[:,None] if cana else P+N*m
    A,g=vecinas(T,len(P)); s,l,h=loc(P); 
    for _ in range(6): k=np.where(s>.62,.6,.15)[:,None]; P=P*(1-k)+(A@P)/g*k # el empeine y los dedos, lisos
    s,l,h=loc(P); cl=np.interp(s,[0,.5,1],[0,.02,-.02]); P=P+la*((l-cl)*(-punta*suave(.62,1.02,s)+ancho))[:,None]+fw*(.10+punta*.18)*(suave(.7,1.02,s))[:,None]; 
    # que no roce el pie
    Q=V0[:13380]; Nq=_NQ; 
    for _ in range(3):
        d,i=KP.query(P,k=4); w=1/np.maximum(d,.02)**2; w/=w.sum(1)[:,None]; hh=(((P[:,None]-Q[i])*Nq[i]).sum(2)*w).sum(1); n=un_((Nq[i]*w[...,None]).sum(1)); e=np.where((hh<m*.8)&(d[:,0]<.4),m*.8-hh,0); e=np.maximum(e,(A@e)/g[:,0]*.8); P=P+n*e[:,None]
    P[:,1]=np.maximum(P[:,1],SU-.01); a=(s*2.2); M['P']=P; M['uv']=np.stack([.5+l*.2,np.clip(.02+h/6,0,1)],1); return M
_f=b['f'][:13378]; _NQ=norma_(V0[:13380],np.concatenate([_f[:,[0,1,2]],_f[:,[0,2,3]]]))
def par(M): # el otro pie, en espejo
    X=[HUESOS.index(h[:-2]+('_r' if h.endswith('_l') else '_l')) if h[-2:] in('_l','_r') else i for i,h in enumerate(HUESOS)]; R=dict(P=M['P']*[-1,1,1],W=M['W'][:,X],uv=M['uv'],T=M['T'][:,::-1]); return junta_m(M,R)
def contorno(M,lim=.35): # anchos de la suela a cada paso
    s,l,h=loc(M['P']); q=h<lim; sg=np.linspace(s[q].min(),s[q].max(),44); a,z=[],[]
    for x_ in sg: k=q&(abs(s-x_)<.045); a.append(l[k].min()); z.append(l[k].max())
    a,z=gf(np.array(a),1.2,mode='nearest'),gf(np.array(z),1.2,mode='nearest'); return sg,a,z
def W_pie(P): # del pie, y de los dedos por delante
    s,l,h=loc(P); k=suave(.60,.78,s); W=np.zeros((len(P),28)); W[:,HU('foot_l')]=1-k; W[:,HU('ball_l')]=k; return W
def solido(R,uv0=.5): # anillos (n,k,3) cerrados por arriba y por abajo
    n,k=R.shape[:2]; P=np.concatenate([R.reshape(-1,3),R[0].mean(0)[None],R[-1].mean(0)[None]]); T=[]
    for i in range(n-1):
        for j in range(k): a,b_,c_,d=i*k+j,i*k+(j+1)%k,(i+1)*k+j,(i+1)*k+(j+1)%k; T+=[[a,b_,c_],[b_,d,c_]]
    for j in range(k): T+=[[n*k,(j+1)%k,j],[n*k+1,(n-1)*k+j,(n-1)*k+(j+1)%k]]
    T=np.array(T); C_=P.mean(0); 
    if (norma_(P,T)*(P-C_)).sum()<0: T=T[:,::-1]
    return P,T
def aristas(R,d=.018): # dobla los cantos para que no salgan redondeados
    o=[R[0]*(1-.03)+R[0].mean(0)*.03]; 
    for i in range(len(R)): o.append(R[i])
    o.append(R[-1]*(1-.03)+R[-1].mean(0)*.03); return np.stack(o)
def suela(M,t=.07,g=0.,vuelo=.03,cuna=False,s0=0.,s1=1.): # la plancha; con cuña, maciza hasta el suelo
    sg,a,z=contorno(M); n=24; u=np.linspace(0,1,n); x_=sg[0]-vuelo/LP+(sg[-1]-sg[0]+2*vuelo/LP)*(1-np.cos(PI*u))/2; ai,zi=np.interp(x_,sg,a)-vuelo,np.interp(x_,sg,z)+vuelo; e=np.sqrt(np.clip(np.minimum((x_-x_[0])/.10,(x_[-1]-x_)/.085),0,1)); e=np.sqrt(np.clip(1-(1-e**2)**2,0,1)); c_=(ai+zi)/2; w=(zi-ai)/2*e
    B_=np.concatenate([np.stack([x_,c_+w],1),np.stack([x_,c_-w],1)[::-1][1:-1]]); top=TOB+fw*(S0+B_[:,[0]]*LP)+la*B_[:,[1]]; top[:,1]=SU+.045; low=top.copy(); low[:,1]=SU-t; T_=levanta(top,g); L_=levanta(low,g); yG=L_[:,1].min()
    if cuna: L_[:,1]=np.where(L_[:,1]>yG+.02,yG,L_[:,1]); L_[:,[0,2]]=np.where(B_[:,[0]]<.30,L_[:,[0,2]]*.9+(L_[:,[0,2]].mean(0)*.0+T_[:,[0,2]])*.1,L_[:,[0,2]])
    m1=T_*.5+L_*.5; P,T=solido(aristas(np.stack([T_,m1,L_]))); q=np.concatenate([B_[:,0]]); Pp=np.concatenate([np.repeat(top[None],5,0).reshape(-1,3),top.mean(0)[None],top.mean(0)[None]]); return dict(P=P,W=W_pie(Pp),uv=np.stack([loc(Pp)[0]*.98+.01,np.clip((P[:,1]-yG)/2+.05,0,1)],1),T=T),yG
def tacon(M,g,yG,t=.07,lar=.27,base=.8,ade=0.,arr=.02,fino=1.): # del talón al suelo · base: cuánto queda abajo · ade: se mete hacia dentro
    sg,a,z=contorno(M); n=26; x_=np.linspace(sg[0]-.01,lar,n); ai,zi=np.interp(x_,sg,a),np.interp(x_,sg,z); e=np.sqrt(np.clip(1-(1-np.clip((x_-x_[0])/.13,0,1))**2,0,1)); c_=(ai+zi)/2; w=(zi-ai)/2*e; B_=np.concatenate([np.stack([x_,c_+w],1),np.stack([x_,c_-w],1)[::-1][:-1]])
    top=TOB+fw*(S0+B_[:,[0]]*LP)+la*B_[:,[1]]; top[:,1]=SU-t*.6; T_=levanta(top,g); cen=np.array([T_[:,0].mean(),0,T_[:,2].mean()]); at=T_[(T_@fw).argmin()]; R=[]
    for q in(0,.12,.3,.5,.72,.9,1.):
        k=1-(1-base)*min(1,q/.55)**fino if fino<1 else 1-(1-base)*suave(0,.75,np.array(q)); C_=cen*(1-.0)+0; C_=C_+(at-C_)*(1-ade)*(1-k)*.8; r=T_.copy(); r[:,0]=C_[0]+(T_[:,0]-C_[0])*k; r[:,2]=C_[2]+(T_[:,2]-C_[2])*k; r[:,1]=T_[:,1]*(1-q)+yG*q; R.append(r)
    P,T=solido(aristas(np.stack(R))); W=np.zeros((len(P),28)); W[:,HU('foot_l')]=1; return dict(P=P,W=W,uv=np.stack([np.clip((P[:,0]-1)/2,0,1),np.clip((P[:,1]-yG)/2+.05,0,1)],1),T=T)
def ata5(M,g,tris,tapar=True,lejos=.5,dedos=None,bajo=0,**k): # dedos: desde dónde el zapato va cerrado y no hace falta dibujar el pie · bajo: hasta qué altura tampoco, por los lados
    R=ata5_(M,g,tris,tapar,lejos,**k)
    if dedos: Q=V0[JB].copy(); Q[:,0]=abs(Q[:,0]); s,l,h=loc(Q); R['tapa']=R['tapa']|((h<.9)&(s>dedos-.10*(h>.3)))|((h<bajo)&(s>.3))
    return R
def ata5_(M,g,tris,tapar=True,lejos=.5,**k): return x(fin(par(M),levanta2(V0,g) if g else V0,tris,tapar=tapar,lejos=lejos),tex='',zap=1,**{**dict(orden=2),**({'tac':round(g,3)} if g else {}),**k})
def corta(M,f): s,l,h=loc(M['P']); return recorta(M,f(s,l,h,M['P']))
def mx(*a): q=.02; return q*np.log(sum(np.exp(np.clip(i/q,-300,300)) for i in np.broadcast_arrays(*a))) # el mayor, con la esquina redonda
def alza(M,g): return {**M,'P':levanta(M['P'],g)} if g else M
def ribete(M,g,r=.022): # el filo de la boca del zapato
    T=M['T']; e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); k=np.unique(np.round(M['P']*5000).astype(int),axis=0,return_inverse=True)[1].ravel(); E=np.sort(k[e],axis=1); u,i,n=np.unique(E,axis=0,return_index=True,return_counts=True); bo=e[i[n==1]]; rep={}; [rep.setdefault(k[a],a) for a in bo.ravel()]; ve={}
    for a,b_ in bo: ve.setdefault(k[a],[]).append(k[b_]); ve.setdefault(k[b_],[]).append(k[a])
    vis=set(); O=[]
    for s in list(ve):
        if s in vis: continue
        L=[s]; vis.add(s); 
        while True:
            n_=[q for q in ve[L[-1]] if q not in vis]
            if not n_: break
            L.append(n_[0]); vis.add(n_[0])
        if len(L)>12: O.append([rep[q] for q in L])
    out=[]
    for L in O:
        C_=M['P'][L]; N=len(C_); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[C_,C_[:1]],axis=0),axis=1))]; n=max(16,int(d[-1]/.10)); q=np.linspace(0,d[-1],n,endpoint=False); C2=np.stack([np.interp(q,d,np.r_[C_[:,j],C_[:1,j]]) for j in range(3)],1); C2=gf(C2,.8,axis=0,mode='wrap'); W=M['W'][L][np.minimum(N-1,np.searchsorted(d,q))]; P,uv=tubo(C2,r,5,True); W=np.concatenate([W,W[:1]])[:P.shape[0]]; out.append(rejilla(P,uv,np.repeat(W[:,None],P.shape[1],1)))
    return out
# ---------------- modelos ----------------
def boca(tal,lad,emp): return lambda s,l,h,P: mx(np.interp(s,[0,.12,.45,.62],[tal,tal,lad,lad])-h,(s-emp)*1.6) # altura en el talón y en los lados, y dónde empieza la pala
def tira_pie(a,w,y0=0.,inc=.10): return lambda s,l,h,P: np.minimum(w-abs(s-a-inc*(h-.4)),h-y0) # una tira que cruza el empeine
def aro_tob(M,hs,w=.034,ali=.45): # correas alrededor del tobillo: hs(a) dice a qué altura pasan (a=0, delante)
    a=np.linspace(0,2*PI,30,endpoint=False); q=M['P']-[TOB[0],0,0]; O=[]
    for f in(hs if isinstance(hs,(list,tuple)) else [hs]): h=np.broadcast_to(f(a) if callable(f) else f,a.shape); R=np.array([cae(q,np.array([[x_]]),[SU+y],[TOB[2]],.012,False,lat=.10,dy=.07)[0,0] for x_,y in zip(a,h)]); R=gf(np.where(np.isnan(R),np.nanmedian(R),R),1.,mode='wrap'); C_=np.stack([TOB[0]+np.sin(a)*R,SU+h,TOB[2]+np.cos(a)*R],1); P,uv=tubo(C_,w,6,True); P=np.concatenate([P]); c0=np.concatenate([C_,C_[:1]])[:,None]; d=P-c0; d[...,[0,2]]*=ali; P=c0+d; W=np.zeros(P.shape[:2]+(28,)); W[...,HU('foot_l')]=.75; W[...,HU('calf_l')]=.25; O.append(rejilla(P,uv,W))
    return O
def zapato_(M,f,g,tris=(900,300,60),rib=True,extra=(),**k):
    U=[corta(M,q) for q in(f if isinstance(f,(list,tuple)) else [f])]; U=junta_m(*U) if len(U)>1 else U[0]; U=alza(U,g); R=ribete(U,g) if rib else []; return ata5(junta_m(U,*R,*extra) if R or extra else U,g,list(tris),**k)
def hechos(): # cada modelo con su suela
    R={}; H1=horma(-6.9,.045); HP=horma(-6.9,.04,punta=.46); 
    b1=boca(.60,.34,.745); s_,y_=suela(H1,.05); R['bailarina']=zapato_(H1,b1,0,pie=1,dedos=0.78); R['bailarina_suela']=ata5(s_,0,[620,200,50],tapar=False)
    s_=(1.62,); lz=[rejilla(*(lambda P,uv:(P,uv,np.broadcast_to(W_pie(np.array([[1.75,-8,1.75]])),P.shape[:2]+(28,)).copy()))(*tubo(C_,.024,5,ce))) for C_,ce in lazo_(H1)]; R['bailarina_lazo']=ata5(junta_m(*lz),0,[260,120,30],tapar=False)
    R['merceditas']=zapato_(H1,[b1,tira_pie(.40,.036,.30,.24)],0,pie=1,dedos=0.78)
    g=.46; s_,yG=suela(HP,.045,g,.012); R['salon']=zapato_(HP,boca(.60,.33,.765),g,pie=1,dedos=0.76,bajo=.34); R['salon_suela']=ata5(junta_m(s_,tacon(HP,g,yG,.045,.25,.30)),g,[840,260,70],tapar=False)
    g=.34; HF=horma(-6.9,.045,punta=.12); s_,yG=suela(HF,.05,g,.015); R['flamenco']=zapato_(HF,[boca(.62,.36,.735),tira_pie(.41,.040,.30,.24)],g,pie=1,dedos=0.77); R['flamenco_suela']=ata5(junta_m(s_,tacon(HF,g,yG,.05,.27,.74)),g,[840,260,70],tapar=False)
    s_,_=suela(H1,.09,0,.03); R['sandalia']=zapato_(H1,[tira_pie(.755,.040),tira_pie(.58,.032),lambda s,l,h,P:np.minimum(np.minimum(.24-s,1.0-h),.075-abs(l))],0,extra=aro_tob(H1,lambda a:.98-.10*np.cos(a),.05),pie=1); R['sandalia_suela']=ata5(s_,0,[620,200,50],tapar=False)
    g=.42; s_,yG=suela(HF,.045,g,.012); R['sandalia_tacon']=zapato_(HF,[tira_pie(.765,.036),lambda s,l,h,P:np.minimum(.16-s,.98-h)-.0*l],g,extra=[alza(q,g) for q in aro_tob(HF,lambda a:.98-.10*np.cos(a),.042)],pie=1); R['sandalia_tacon_suela']=ata5(junta_m(s_,tacon(HF,g,yG,.045,.25,.34)),g,[840,260,70],tapar=False)
    g=.30; s_,yG=suela(H1,.13,g,.03,cuna=True); R['alpargata']=zapato_(H1,[lambda s,l,h,P:mx((s-.66)*1.6,-1+0*s),lambda s,l,h,P:np.minimum(.24-s+.0*h,.66-h)],g,extra=[alza(q,g) for q in aro_tob(H1,[lambda a:1.10+.20*np.sin(a),lambda a:1.10-.20*np.sin(a),lambda a:1.32+0*a],.032)],pie=1,dedos=0.72); R['alpargata_suela']=ata5(s_,g,[840,260,70],tapar=False)
    s_,_=suela(H1,.12,0,.035); R['esparto']=zapato_(H1,boca(.62,.44,.70),0,pie=1,dedos=0.74); R['esparto_suela']=ata5(s_,0,[620,200,50],tapar=False)
    g=.26; HB=horma(-6.2,.06,punta=.10,cana=lambda h:np.interp(h,[.55,1.2,2.],[.07,.11,.13])); s_,yG=suela(HB,.07,g,.02); R['botin']=zapato_(HB,lambda s,l,h,P:1.62-.16*s-h,g,(1200,380,70),lejos=.6); R['botin_suela']=ata5(junta_m(s_,tacon(HB,g,yG,.07,.29,.84)),g,[840,260,70],tapar=False)
    g=.20; HA=horma(-3.9,.06,punta=.06,cana=lambda h:np.interp(h,[.55,1.2,2.6,4.2],[.07,.13,.10,.08])); s_,yG=suela(HA,.08,g,.02); R['bota_alta']=zapato_(HA,lambda s,l,h,P:4.05+.10*np.cos((s-.2)*4)-h,g,(1500,460,90),lejos=.7); R['bota_alta_suela']=ata5(junta_m(s_,tacon(HA,g,yG,.08,.29,.88)),g,[760,240,70],tapar=False)
    HC_=horma(-4.6,.06,punta=.30,cana=lambda h:np.interp(h,[.55,1.2,2.6,4.2],[.08,.17,.17,.20])); s_,yG=suela(HC_,.08,g,.025); R['campera']=zapato_(HC_,lambda s,l,h,P:2.95+.34*abs(np.sin(np.arctan2((P-TOB)@la,(P-TOB)@fw+.12)))**1.3*-1+.0*h-h+.30,g,(1400,440,90),lejos=.7); R['campera_suela']=ata5(junta_m(s_,tacon(HC_,g,yG,.08,.29,.80)),g,[760,240,70],tapar=False)
    return R
def lazo_(M): # un lacito sobre la pala
    s,l,h=loc(M['P']); k=(abs(s-.76)<.03)&(abs(l)<.08); c_=M['P'][k][M['P'][k][:,1].argmax()]+[0,.03,0]; a=np.linspace(0,2*PI,14,endpoint=False); O=[]
    for q in(1,-1): O.append((c_+la*(q*(.10-.10*np.cos(a)))[:,None]+fw*(.055*np.sin(a))[:,None]+np.array([0,1.,0])*(.02*np.sin(a/2))[:,None],True))
    return O
def media(y1,m,**k):
    M=malla_pierna(y1,1,1); A,g=vecinas(M['T'],len(M['P']));
    for _ in range(3): P=M['P']; d,i=KP.query(P,k=4); w=1/np.maximum(d,.02)**2; w/=w.sum(1)[:,None]; hh=(((P[:,None]-V0[:13380][i])*_NQ[i]).sum(2)*w).sum(1); n=un_((_NQ[i]*w[...,None]).sum(1)); e=np.clip(m-hh,-.05,.05); e=.6*e+.4*(A@e)/g[:,0]; M['P']=P+n*e[:,None]
    s,l,h=loc(M['P']); M['uv']=np.stack([.5+l*.2,np.clip(.02+h/10,0,1)],1); return x(fin(par(M),V0,[1200,420,90],lejos=.3),tex='',orden=.5,**k)
def pie(): # la piel del pie, para el calzado que la enseña
    f=b['f'][:13378]; F=np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]]); q=(V0[F][:,:,0]>0).all(1)&(V0[F][:,:,1]<-7.05).all(1); v=np.unique(F[q]); m=-np.ones(len(V0),int); m[v]=np.arange(len(v)); P=V0[v]
    from texturas import uvpiel
    T_=C['piezas']['tronco']; c_=JB[T_['c']]; uvt=uvpiel(T_['uv'],'tronco'); k=(V0[c_][:,0]>0)&(V0[c_][:,1]>-7.35)&(V0[c_][:,1]<-6.7); an=lambda P:np.arctan2(P[:,0]-TOB[0],P[:,2]-TOB[2]); aa=an(V0[c_][k]); d=abs(np.angle(np.exp(1j*(an(P)[:,None]-aa[None])))); j=d.argmin(1); uv=uvt[k][j]; uv=uv*.0+np.median(uvt[k],axis=0); M=dict(P=P,W=W28[v],uv=uv+np.random.RandomState(1).uniform(-.0005,.0005,uv.shape),T=m[F[q]]); M['uv'][:,1]=1-M['uv'][:,1]
    return x(fin(par(M),V0,[1500,420,80],tapar=False),tex='',tipo=0,orden=-1)
if __name__=='__main__':
    R=hechos(); R['pie']=pie(); R['medias']=media(-1.6,.03); R['calcetines']=media(-5.7,.035)
    for n in R: info(n,R[n])
    pickle.dump(R,open(SAL+'piezas5.pkl','wb'))
