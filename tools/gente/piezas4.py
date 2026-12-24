# Más ropa, sobre todo de mujer: cuerpos de vestido, faldas de vuelo, plisadas, de volantes, de noche y de novia, pantalones y abrigos.
# Referencias del cuerpo de mujer (VPF): cuello 5,4 · hombro 4,45 · pecho 3,3 · cintura 1,6 · cadera 0,1 · rodilla -3,56 · tobillo -7,5 · suelo -8,17
from piezas3 import *
_ab=[HU(h+l) for h in('upperarm_','lowerarm_','hand_','dedos1_','dedos2_','pulgar_') for l in 'lr']; C_F=c+'female_casualsuit01/female_casualsuit01'; C_J=c+'male_casualsuit02/male_casualsuit02'
bbT,bbJ=P1['camiseta_f']['bb'],P1['jersey_m']['bb']
def denso(M,n=4): # muchos puntos repartidos por la malla, y su normal
    P,T=M['P'],M['T']; N=normales(P,T) if 0 else None; a,b1,c1=(P[T[:,i]] for i in range(3)); fn=np.cross(b1-a,c1-a); fn/=np.maximum(1e-9,np.linalg.norm(fn,axis=1))[:,None]; Q=[];K=[]
    for i in range(n+1):
        for j in range(n+1-i): u,v=i/n,j/n; Q.append(a*(1-u-v)+b1*u+c1*v); K.append(fn)
    return np.concatenate(Q),np.concatenate(K)
def lisa(M,n,sel=None,lam=.5): # suaviza la forma
    P=M['P'].copy(); _,wd=np.unique(np.round(P*2000).astype(int),axis=0,return_inverse=True); wd=wd.ravel(); m=wd.max()+1; Q=np.zeros((m,3)); Q[wd]=P; T=wd[M['T']]; e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); A=coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(m,m)).tocsr(); A.data[:]=1; g=np.maximum(1,np.asarray(A.sum(1)).ravel())[:,None]; s=np.ones(m) if sel is None else np.zeros(m); 
    if sel is not None: s[wd]=sel
    for _ in range(n): Q=Q+lam*s[:,None]*(A@Q/g-Q)
    return {**M,'P':Q[wd]}
# ---------------- cuerpos ----------------
def camiseta(f=.05): M,VP=de(C_F,[0],VF,f); return M
_f=b['f'][:13378]; _f=_f[(W28[_f][:,:,_ab].sum(2)<.6).all(1)]; _TC=np.concatenate([_f[:,[0,1,2]],_f[:,[0,2,3]]])
def recto(M,yf,yb,dulce=.12): # escote recto por debajo de los brazos: yf delante, yb detrás
    P=M['P']; de_=suave01(-.1,.5,P[:,2]); y=yb+(yf-yb)*de_; y=y+dulce*de_*np.cos(np.clip(abs(P[:,0])-.55,-.9,.9)*2.6)*.8-.10*suave01(1.0,1.5,abs(P[:,0])); return recorta(M,np.where(brazo(M)>.5,-1.,y-P[:,1]))
def tira(M,x0,x1,yf,yb,w,sep=.05): # un tirante a cada lado, de delante a atrás por encima del hombro
    q,_=denso(M,3); q=q[(q[:,1]<5.45)]; out=[]; ce=np.array([3.6,.12])
    for s in(1,-1):
        an=np.linspace(-1.2,1.35,60); r=np.zeros(60)
        for i,a in enumerate(an): xx=np.interp(i/59,[0,.5,1],[x0,(x0+x1)/2+.10,x1]); k=q[abs(abs(q[:,0])-xx)<.07]; d=np.array([np.cos(a),-np.sin(a)]); v=k[:,[1,2]]-ce; al=v@d; la=abs(v@np.array([-d[1],d[0]])); r[i]=np.where((la<.12)&(al>0),al,0).max()
        r=gf(r,1.6,mode='nearest')+sep; Y,Z=ce[0]+np.cos(an)*r,ce[1]-np.sin(an)*r; X=np.interp(np.linspace(0,1,60),[0,.5,1],[x0,(x0+x1)/2+.10,x1]); ok=np.where(((Z>.1)&(Y>yf-.10))|((Z<=.1)&(Y>yb-.10)))[0]; ok=np.arange(ok[0],ok[-1]+1); C_=np.stack([s*X[ok],Y[ok],Z[ok]],1); t=un_(np.gradient(C_,axis=0)); n=un_(np.stack([0*Y[ok],Y[ok]-ce[0],Z[ok]-ce[1]],1)); lat=np.cross(t,n)
        cc=np.linspace(-1,1,5); P=C_[:,None]+lat[:,None]*(cc*w)[None,:,None]+n[:,None]*(.02*(1-cc**2))[None,:,None]; uv=np.stack(np.meshgrid(.30+cc*w*.1,.62+.2*np.linspace(0,1,len(C_))),2); out.append(rejilla(P,uv,pesos(P,VPF,40,.3)))
    return out
def un_(v): return v/np.maximum(1e-9,np.linalg.norm(v,axis=-1,keepdims=True))
def en_uv(M,bb): # las partes añadidas van en un rincón liso de la lámina de la prenda
    a=np.array(bb[:2]); z=np.array(bb[2:]); return {**M,'uv':a+M['uv']*(z-a)}
def cuerpo_tirantes():
    M=recto(camiseta(.08),4.16,3.75); T=[en_uv(q,bbT) for q in tira(dict(P=VPF[:13380],T=_TC),.80,.72,4.2,3.75,.075,.025)]; return x(remata(junta_m(M,*T),VPF,[1500,480,110],bb=bbT),tex='camiseta_f',gira=1,orden=3)
def cuerpo_ancho(): # de tirante ancho y escote redondo, para vestidos
    M=camiseta(.05); P=M['P']; s=np.where(brazo(M)>.55,-1.,1.24-abs(P[:,0])); s=np.where(P[:,1]>3.7,s,np.where(brazo(M)>.5,-1.,1.)); d=np.hypot(P[:,0]/.78,(P[:,1]-5.05)/np.where(P[:,2]>.2,.92,.55)); s=np.minimum(s,np.where(P[:,1]>3.9,(d-1)*.7,1.)); M=encima(recorta(M,s),[P1['vaquero_f']],.06); return x(remata(M,VPF,[1500,480,110],bb=bbT),tex='camiseta_f',gira=1,orden=3)
def cuerpo_hombros(): return x(remata(recto(camiseta(.07),4.05,3.85,.0),VPF,[1300,440,100],bb=bbT),tex='camiseta_f',gira=1,orden=3)
def jersey_(f): M,VP=de(C_J,[1],VF,f); return M
def manga_larga(): return x(remata(encima(jersey_(.03),[P1['vaquero_f']],.05,vueltas=2),VPF,[1900,600,130],bb=bbJ),tex='jersey_m',orden=3)
def cuello_(y0,y1,sep,abre=0.,NA=48,NY=5,vuelta=0.,caer=.0): # cuello alrededor de la garganta; abre: hueco delante
    B=VPF[:13380]; a=np.linspace(-PI+abre,PI-abre,NA+1)+PI; ys=np.linspace(y0,y1,NY); P=np.zeros((NY,NA+1,3))
    for j,y in enumerate(ys): yy=y-.30*(1+np.cos(a))/2*(1-.0*j/NY)-caer; r=np.array([cae(B,np.array([[q]]),[k],[.18],0,False,lat=.14,dy=.10)[0,0] for q,k in zip(a,yy)]); r=gf(np.minimum(r,.95),2.,mode='wrap' if not abre else 'nearest'); P[j]=np.stack([np.sin(a)*(r+sep),yy,.18+np.cos(a)*(r+sep)],1)
    return P,a
def cuello_alto():
    M=encima(jersey_(.03),[P1['vaquero_f']],.05,vueltas=2); P,a=cuello_(5.46,5.98,0.,NY=8); d=np.stack([np.sin(a),0*a,np.cos(a)],1); r=np.hypot(P[...,0],P[...,2]-.18); r=np.minimum.accumulate(r)*.75+r.min(0)*.25+.115; P[...,0]=np.sin(a)*r; P[...,2]=.18+np.cos(a)*r; P[0]-=d*.09; P[1]-=d*.03; P[-1]-=d*.045; P[-2]+=d*.01; P[4]+=d*.015; K=rejilla(P,np.stack(np.meshgrid(np.linspace(.2,.8,P.shape[1]),np.linspace(.80,.86,8)),2),pesos(P,VPF,40,.3)); return x(remata(junta_m(M,en_uv(K,bbJ)),VPF,[2200,700,150],bb=bbJ),tex='jersey_m',orden=3)
def aro_hombros(y=4.06): # contorno del pecho y los dos brazos juntos
    a=np.linspace(-PI,PI,121); PT=VPF[:13380]; r=cae(PT,a[None],[y],[.15],.04,False,lat=.16,dy=.16)[0]; return a,gf(np.where(np.isnan(r),1.,r),2.4,mode='wrap')
def volante_hombros():
    a,r=aro_hombros(); n=8; t=np.linspace(0,1,n)[:,None]; f=np.cos(16*a+1.4*np.sin(a*3))[None]; y=4.16-1.12*t; R=r[None]+.03+.30*t**.8+f*.085*t**1.1; P=np.stack([np.sin(a)[None]*R,np.repeat(y,121,1)+.03*f*t,.15+np.cos(a)[None]*R],2); W=pesos(P,VPF,60,.45); return x(fin(rejilla(P,np.stack(np.meshgrid(np.linspace(0,1,121),.98-.96*t[:,0]),2),W),VPF,[1300,460,110],attr=[.4,.4],tapar=False),tex='volantes',orden=5)
def peto_pichi(): M,VP=de(c+'male_worksuit01/male_worksuit01',[2],VF,.09); M=recorta(M,M['P'][:,1]-1.72); return x(remata(encima(M,[manga_larga(),P1['camiseta_f']],.07,vueltas=2),VPF,[1400,460,100],bb=P1['peto']['bb']),tex='peto',orden=4.5)
_CE={}
def cenido(y0,y1,marg,NA=84,NY=5): # una cinta justo por fuera de las cinturas de las faldas, que se mueve con ellas
    if not _CE:
        S=[falda_vuelo(),falda_lapiz()]; _CE['p']=np.concatenate([denso(dict(P=q['pos'],T=q['lod'][0]),4)[0] for q in S]); q=S[0]; i,w=q['sw']; W=np.zeros((len(q['pos']),28)); [np.add.at(W,(np.arange(len(W)),i[:,k]),w[:,k]/255) for k in range(4)]; _CE['W']=W; _CE['t']=cKDTree(q['pos'])
    p=_CE['p']; zc=.22; an=np.arctan2(p[:,0],p[:,2]-zc); r=np.hypot(p[:,0],p[:,2]-zc); a=np.linspace(-PI,PI,NA+1); ys=np.linspace(y0,y1,NY); R=np.zeros((NY,NA+1))
    for j,y in enumerate(ys):
        k=abs(p[:,1]-y)<.05
        for i,q in enumerate(a[:-1]): m=k&(abs((an-q+PI)%(2*PI)-PI)<1.3*PI/NA); R[j,i]=r[m].max() if m.any() else np.nan
        v=R[j,:-1]; b=np.isnan(v); v[b]=np.interp(a[:-1][b],a[:-1][~b],v[~b]); v=np.maximum(v,gf(v,1.2,mode='wrap')); R[j]=np.r_[v,v[:1]]
    R=np.maximum(R,R.max(0)*.55+R*.45)+marg; R[0]-=marg*.7; R[-1]-=marg*.7; P=np.stack([np.sin(a)[None]*R,np.repeat(ys[:,None],NA+1,1),zc+np.cos(a)[None]*R],2); d,i=_CE['t'].query(P,k=6); W=(_CE['W'][i]/(d[...,None]+.02)).sum(2); return rejilla(P,malla_uv(NY,NA+1),W/W.sum(2)[...,None])
def cinturilla(): return x(fin(cenido(1.66,2.03,.03),VPF,[520,240,60]),tex='',orden=4.8)
# ---------------- faldas ----------------
_PC=[]
def cine(M,marg=.05,y1=.45,y2=1.55): # de la cintura a la cadera, la falda se ajusta al talle
    if not _PC: _PC.append(cintura(VPF,P1['camiseta_f']))
    P=M['P'].copy(); q=np.where(P[:,1]>y1-.3)[0]; a=np.linspace(-PI,PI,73); ys=np.arange(y1-.4,2.31,.12); R=cae(_PC[0],np.repeat(a[None],len(ys),0),ys,np.full(len(ys),.25),marg,False); R=g2(R,(1.2,1.5),mode=('nearest','wrap')); from scipy.interpolate import RegularGridInterpolator as RG
    th=np.arctan2(P[q,0],P[q,2]-.25); r=np.hypot(P[q,0],P[q,2]-.25); t=RG((ys,a),R,bounds_error=False,fill_value=None)(np.stack([P[q,1],th],1)); k=suave01(y1,y2,P[q,1]); n=np.maximum(r*(1-k)+t*k,t-.02); f=n/np.maximum(r,1e-6); P[q,0]*=f; P[q,2]=.25+(P[q,2]-.25)*f; return {**M,'P':P}
def con_falda(M,tris,tex,orden=4,**k):
    M=cine(M); M['uv'][:,1]=np.where(tex=='volantes',M['uv'][:,1],M['uv'][:,1]*.90); return x(fin(M,VPF,tris,attr=[.5,.5],**k),tex=tex,falda=1,orden=orden)
def falda_vuelo(): return con_falda(falda(VPF,y0=2.0,y1=-3.9,vuelo=1.15,amp=.27,ond=11,tris=0,sem=5),[1900,640,130],'falda_midi')
def falda_plisada():
    NA=216; F=falda(VPF,y0=2.0,y1=-3.5,vuelo=.62,amp=.0,ond=9,tris=0,NA=NA,NY=16); P=F['P']; th=np.arctan2(P[:,0],P[:,2]-.25); t=np.clip((1.75-P[:,1])/5.2,0,1); q=(th/(2*PI)*36)%1.; d=(q-.5)*.17*(.25+.75*t); F['P']=P+np.stack([np.sin(th),0*th,np.cos(th)],1)*d[:,None]; return con_falda(F,[3000,1000,130],'plisado')
def tira_volante(a,r,zc,y0,y1,vu,W,n=8,ond=None,frunce=.24): # un volante que cuelga de un contorno
    t=np.linspace(0,1,n)[:,None]; f=(onda(a[None],t**.8) if ond is None else np.cos(ond*a+1.5*np.sin(a*3))[None]*t**.9); R=r[None]+.02+vu*t**.75+f*frunce; y=y0+(y1-y0)*t+.05*f; P=np.stack([np.sin(a)[None]*R,y,zc+np.cos(a)[None]*R],2); U=np.stack(np.meshgrid(np.linspace(0,1,len(a)),.98-.96*t[:,0]),2); w=W(y[:,0]); return bajo_costura(P,U,w,rejilla(P,U,w))
def guia(NA=150,**k): # radio y pesos de una falda a cualquier altura
    ys=np.linspace(2.0,-8.1,60); th,r,w,zc=anillos(VPF,NA,ys); r=np.maximum.accumulate(gf(r,3,axis=0,mode='nearest'),0); w=w/np.maximum(1e-9,w.sum(2))[...,None]; R=lambda y:np.stack([np.interp(-y,-ys,r[:,j]) for j in range(NA+1)]); 
    def W(yy): k_=np.interp(-np.asarray(yy),-ys,np.arange(60)); f=np.minimum(58,k_.astype(int)); g=(k_-f)[:,None,None]; return w[f]*(1-g)+w[f+1]*g
    return th,zc,R,W
def falda_volantes_talle(): return con_falda(falda(VPF,y0=2.0,y1=-2.9,vuelo=.42,amp=.05,ond=9,tris=0,NA=150,NY=12),[1300,440,90],'falda_larga')
def falda_volantes(): # rociera: tres volantes desde la cadera
    th,zc,R,W=guia(); return con_falda(junta_m(*[tira_volante(th,R(y0)+b_,zc,y0,y1,vu,W,8) for y0,y1,b_,vu in((-2.45,-4.45,.50,.42),(-4.05,-6.15,.72,.46),(-5.75,-7.85,.94,.52))]),[3000,1000,170],'volantes')
def falda_tubo(): return con_falda(falda(VPF,y0=2.0,y1=-2.55,vuelo=-.07,amp=.0,ond=7,tris=0,sem=9,holg=.10),[1000,380,100],'') # sustituye a la de MakeHuman, que llevaba una pretina negra
def falda_lapiz(): return con_falda(falda(VPF,y0=2.0,y1=-3.3,vuelo=-.10,amp=.0,ond=7,tris=0,sem=9,holg=.10),[1300,440,110],'')
def falda_noche(): return con_falda(falda(VPF,y0=2.0,y1=-7.9,vuelo=.42,amp=.10,ond=7,tris=0,sem=9,holg=.05),[1700,560,120],'falda_larga')
def falda_playa(): return con_falda(falda(VPF,y0=2.0,y1=-7.3,vuelo=.80,amp=.20,ond=9,tris=0,sem=11),[1800,600,130],'falda_larga') # la del vestido largo de verano
def falda_novia(): # con un poco de cola
    F=falda(VPF,y0=2.0,y1=-8.1,vuelo=1.55,amp=.26,ond=11,tris=0,sem=12,NY=30); P=F['P']; th=np.arctan2(P[:,0],P[:,2]-.25); t=np.clip((.2-P[:,1])/8.3,0,1); k=t**2.6*np.clip(-np.cos(th),0,1)**1.4*2.0; F['P']=P+np.stack([np.sin(th)*.35,0*th,np.cos(th)],1)*k[:,None]; return con_falda(F,[2300,760,150],'falda_larga')
# ---------------- pantalones ----------------
def pierna_ancha(M,y0,y1,g,ond=0.,lar=0.): # ensancha cada pernera desde y0 hasta y1
    P=M['P'].copy(); t=np.clip((y0-P[:,1])/(y0-y1),0,1); 
    for s,l in((1,'l'),(-1,'r')):
        q=(P[:,0]*s>0)&(P[:,1]<y0); a,k,z=AR['thigh_'+l][0],AR['calf_'+l][0],AR['foot_'+l][0]; y=P[q,1]; ce=np.stack([np.interp(y,[z[1],k[1],a[1]],[z[i],k[i],a[i]]) for i in(0,2)],1); d=P[q][:,[0,2]]-ce; r=np.maximum(1e-6,np.linalg.norm(d,axis=1)); an=np.arctan2(d[:,0],d[:,1]); tt=t[q]**1.15; ex=g*tt+ond*tt*np.cos(5*an+1.7*s); d=d*((r+ex)/r)[:,None]; X=ce+d; X[:,0]=np.where(X[:,0]*s<.03,.03*s,X[:,0]); P[q,0]=X[:,0]; P[q,2]=X[:,1]
    P[:,1]-=lar*t**2; return {**M,'P':P}
def mallas(): M,VP=de(c+'female_sportsuit01/female_sportsuit01',[1],VF,.045); return x(fin(recorta(M,M['P'][:,1]+7.15),VPF,[1300,440,100]),tex='',orden=1)
def pirata(): M,VP=de(C_F,[1],VF,.07); return x(remata(recorta(M,M['P'][:,1]+5.25),VPF,[1300,440,100],bb=P1['vaquero_f']['bb']),tex='vaquero_f',orden=1)
def ancho(): M,VP=de(c+'male_elegantsuit01/male_elegantsuit01',[0],VF,.05); M=pierna_ancha(lisa(M,2),.2,-7.7,.72,.08,.22); return x(remata(M,VPF,[1700,560,120],bb=P1['traje_pant']['bb']),tex='traje_pant',orden=1.6,suelto=1)
def acampanado(): M,VP=de(C_F,[1],VF,.05); M=pierna_ancha(M,-3.2,-7.4,.36,.03,.42); return x(remata(M,VPF,[1600,540,120],bb=P1['vaquero_f']['bb']),tex='vaquero_f',orden=1.6,suelto=1)
def bermudas(): M,VP=de(c+'male_elegantsuit01/male_elegantsuit01',[0],VF,.06); return x(remata(recorta(pierna_ancha(M,.0,-4.,.10),M['P'][:,1]+3.35),VPF,[1200,420,100],bb=P1['traje_pant']['bb']),tex='traje_pant',orden=1)
# ---------------- abrigos y chaquetas ----------------
def solapa(S,yv,w,NT=26,NU=5,x0=.03,sep=.06,abajo=None): # cuello y solapas: del centro de la nuca al cierre
    q,n=denso(S,4); k=(brazos_(q)<.5); q,n=q[k],n[k]; T=cKDTree(q); out=[]; Pc,a=cuello_(5.16,5.30,.13,NA=72,NY=2); nu=Pc[0]; ay=np.degrees(PI-abs(a-PI)) # 0 = delante
    for s in(1,-1):
        lad=nu[(nu[:,0]*s>=-1e-3)]; g=np.degrees(np.arctan2(abs(lad[:,0]),lad[:,2]-.18)); o=np.argsort(-g); lad=lad[o]; g=g[o]; lad=lad[g>52]; p0=lad[-1]; yy=np.linspace(p0[1],yv,16)[1:]; f=(yy-yv)/(p0[1]-yv); X=x0*s+(p0[0]-x0*s)*f**.9; F=np.stack([X,yy,0*yy],1); 
        for i in range(len(F)): r=q[(abs(q[:,0]-F[i,0])<.12)&(abs(q[:,1]-F[i,1])<.12)&(q[:,2]>.2)]; F[i,2]=r[:,2].max() if len(r) else np.nan
        F[:,2]=np.interp(np.arange(len(F)),np.where(~np.isnan(F[:,2]))[0],F[~np.isnan(F[:,2]),2]); F[0,2]=(F[0,2]+p0[2])/2; I=np.r_[lad,F]; l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(I,axis=0),axis=1))]; t=np.linspace(0,l[-1],NT); I=np.stack([gf(np.interp(t,l,I[:,i]),1.,mode='nearest') for i in range(3)],1); tt=t/l[-1]; ln=lad.shape[0]; tn=l[ln-1]/l[-1]
        # ancho: cuello, muesca y solapa que termina en punta
        an=np.interp(tt,[0,tn,tn+.06,tn+.09,tn+.13,tn+.30,1],[.95*w,1.05*w,1.1*w,.55*w,1.22*w,1.05*w,.05]); P=np.zeros((NT,NU,3))
        for i in range(NT):
            b_=suave01(tn-.12,tn+.10,tt[i]); d=np.array([I[i,0],0,I[i,2]-.15]); d=d/max(1e-6,np.linalg.norm(d))*(1-b_)+np.array([s*1.,.10,-.15])*b_; d[1]-=.75*(1-b_)
            d/=np.linalg.norm(d)
            for j in range(NU): u=j/(NU-1); p=I[i]+d*an[i]*u; dd,ii=T.query(p,k=8); base=q[ii].mean(0); nn=n[ii].mean(0); nn/=max(1e-6,np.linalg.norm(nn)); h=(p-base)@nn; P[i,j]=p-nn*h+nn*(sep+.05*np.sin(u*PI)) if (u>0 or b_>.5) else p+nn*.02
        P=np.stack([gf(P[...,i],.7,axis=0,mode='nearest') for i in range(3)],2); uv=np.stack(np.meshgrid(.42+.05*np.linspace(0,1,NU),.55+.2*tt),2); R=rejilla(P,uv,pesos(P,VPF,50,.35)); out.append(R if s>0 else {**R,'T':R['T'][:,::-1]})
    return out
def brazos_(q): d,i=cKDTree(VPF[:13380]).query(q); return W28[:13380][i][:,[HU(h+l) for h in('upperarm_','lowerarm_','hand_') for l in 'lr']].sum(1)
def faldon(S,y0,y1,vuelo,abre=0.,cruza=.10,NA=120,NY=20,holg=.26,amp=.05,ond=7,sem=2): # la parte de abajo de un abrigo, que sigue a la de arriba
    ys=np.linspace(y0,y1,NY); th,zc,R,W=guia(NA); q,_=denso(S,3); q=q[brazos_(q)<.4]; a=np.linspace(abre,2*PI-abre,NA+1) if abre else np.linspace(-cruza,2*PI+cruza,NA+1); A=np.repeat(a[None],NY,0); top=cae(q,A[:1],[y0+.05],[zc],.02,False)[0]; top=gf(np.where(np.isnan(top),1.4,top),2.5,mode='nearest'); aa=(a+PI)%(2*PI)-PI; rr=np.zeros((NY,NA+1)); w=np.zeros((NY,NA+1,28)); Wy=W(ys)
    for j,y in enumerate(ys): g=R(y); rr[j]=np.interp(aa,th,g)+holg; w[j]=np.stack([np.interp(aa,th,Wy[j][:,k]) for k in range(28)],1)
    t=np.linspace(0,1,NY)[:,None]; k=np.clip((y0-ys)/1.6,0,1)[:,None]; k=k*k*(3-2*k); rr=np.maximum(top[None]*(1-k)+rr*k,rr*.96); rr=np.maximum.accumulate(rr,0)+vuelo*np.clip(t-.15,0,1)**1.1; rr=rr+pliegues(aa[None],np.clip(t,0,1),amp,ond,sem)
    if not abre: rr=rr+.05*suave01(PI,2*PI+cruza,a)[None] # el lado que monta va por fuera
    P=np.stack([np.sin(a)[None]*rr,np.repeat(ys[:,None],NA+1,1),zc+np.cos(a)[None]*rr],2); return rejilla(P,np.stack(np.meshgrid(.05+.9*np.linspace(0,1,NA+1),np.linspace(.52,.04,NY)),2),w)
def tapeta(S,Fal,y0,y1,botones=(),x0=.07,ancho_=.09): # el borde del cierre y los botones
    q=np.concatenate([denso(S,4)[0]]+([Fal['P']] if Fal else [])); ys=np.arange(y0,y1,-.16); Z=np.array([q[(abs(q[:,0]-x0)<.14)&(abs(q[:,1]-y)<.18)&(q[:,2]>.2),2].max() for y in ys]); Z=gf(Z,1.2,mode='nearest'); cc=np.array([-1,-.9,0,.9,1.]); hh=np.array([.0,.045,.05,.045,.0]); P=np.stack([x0+cc[None]*ancho_*np.ones((len(ys),1)),np.repeat(ys[:,None],5,1),Z[:,None]+hh[None]],2); M=[rejilla(P,np.stack(np.meshgrid(.42+.02*cc,.35+.2*np.linspace(0,1,len(ys))),2),pesos(P,VPF,50,.35))]; return M,(lambda y:np.interp(-y,-ys,Z))
def boton(p,r=.055,lado=0.): a=np.linspace(0,2*PI,13); t=np.array([0,.8,1.]); A,T_=np.meshgrid(a,t); P=np.array(p)+np.stack([np.cos(A)*r*T_,np.sin(A)*r*T_,.03*(1-T_**4)+0*A],2); return rejilla(P,np.stack([A/PI/2,T_],2),pesos(P,VPF,30,.3))
def chaqueta(f,yv,yb,w,vuelo=.3,abre=0.,cierra=True,holg=.26,recorte=None,cuello=True,tapa_=True,tris=(3000,950,190),orden=5.2,otras=(),capas=()):
    M=lisa(jersey_(f),1); M=encima(M,[P1['blusa_f'],P1['camiseta_f'],P2['falda_midi']]+[P1[o] for o in otras],.05,vueltas=2,hondo=1.0); S0=M; P=M['P']; bz=brazo(M)
    if cierra: M=recorta(M,np.where((P[:,2]>.30)&(bz<.35)&(P[:,1]>yv),abs(P[:,0])-(P[:,1]-yv)/(5.05-yv)*.52+.0,1.))
    else: M=recorta(M,np.where((P[:,2]>.30)&(bz<.35),abs(P[:,0])-(.14+.34*suave01(2.4,5.0,P[:,1])),1.))
    X=[]; fa=None
    if recorte: M=recorta(M,recorte(M))
    if yb<-.3: M=recorta(M,np.where(brazo(M)>.4,1.,M['P'][:,1]-1.62)); fa=faldon(S0,1.74,yb,vuelo,abre,holg=holg); X.append(fa)
    M={**M,'uv':(M['uv']-np.array(bbJ[:2]))/(np.array(bbJ[2:])-np.array(bbJ[:2]))}
    if cuello: X+=solapa(S0,yv if cierra else 1.9,w)
    if cierra and tapa_: X+=tapeta(S0,fa,yv+.02,yb if yb<-.3 else -.2)[0]
    A=junta_m(M,*X); return x(fin(A,VPF,list(tris)),tex='jersey_m',orden=orden,falda=1 if yb<-1 else 0) if yb<-.3 else x(fin(A,VPF,list(tris)),tex='jersey_m',orden=orden)
def botones(f,yv,yb,Y,x_=.07,r=.06,holg=.26,vuelo=.3,dos=0.,orden=5.4):
    S0=lisa(jersey_(f),1); S0=encima(S0,[P1['blusa_f'],P1['camiseta_f'],P2['falda_midi']],.05,vueltas=2,hondo=1.0); fa=faldon(S0,1.74,yb,vuelo,0.,holg=holg) if yb<-.3 else None; _,z=tapeta(S0,fa,yv+.02,yb if yb<-.3 else -.2); M=[boton([x_+d,y,z(y)+.05]) for y in Y for d in((-dos,dos) if dos else (0,))]; return x(fin(junta_m(*M),VPF,[36*len(M),16*len(M),40],tapar=False,err=.4),tex='',orden=orden)
AB=dict(f=.20,yv=3.35,yb=-4.7,vuelo=.34,holg=.15); GA=dict(f=.17,yv=3.1,yb=-4.3,vuelo=.45,holg=.13)
def abrigo(): return chaqueta(w=.50,tris=(3600,1150,210),**AB)
def abrigo_botones(): return botones(Y=(3.0,2.2,1.4,.5,-.4),r=.075,**AB)
def gabardina(): return chaqueta(w=.46,tris=(3600,1150,210),**GA)
def gabardina_botones(): return botones(Y=(2.75,2.15,.7,.0),dos=.30,**GA)
def sin_brazo(r): # lo que ciñe el talle no se mueve con los brazos
    i,w=r['sw']; w=np.where((i>=6)&(i<20),0,w).astype(float); n=w.sum(1); w[n<1,0]=1; i=np.where((n<1)[:,None]&(np.arange(4)==0),1,i); w=np.round(w/w.sum(1,keepdims=True)*255); w[np.arange(len(w)),w.argmax(1)]+=255-w.sum(1); r['sw']=(i,w); return r
def gabardina_cinto(): R=chaqueta(w=.46,tris=(9000,),**GA); PT=sinbrazos(R['pos'],VPF); M=banda(PT,VPF,1.86,1.40,.07,NY=5); H=[]; z=PT[(abs(PT[:,0]+.35)<.2)&(abs(PT[:,1]-1.6)<.3)][:,2].max()+.10; return sin_brazo(x(fin(junta_m(M,*hebilla((-.35,1.63,z),.20,.26)),VPF,[460,220,60],tapar=False),tex='',orden=5.6))
def hebilla(p,a,b_,g=.035): q=np.array([[-a,-b_,0],[a,-b_,0],[a,b_,0],[-a,b_,0]]); t=np.linspace(0,1,4)[:-1]; C_=np.concatenate([q[i]*(1-t[:,None])+q[(i+1)%4]*t[:,None] for i in range(4)])+np.array(p); P,uv=tubo(C_,g,5,True); return [rejilla(P,uv,pesos(P,VPF,40,.3))]
def blazer(): return chaqueta(.12,2.15,-.2,.44,tris=(3000,950,180))
def blazer_boton(): return botones(.12,2.15,-.2,(1.95,1.25),r=.06)
def punto_largo(): return chaqueta(.15,0,-2.3,.3,vuelo=.10,abre=.12,cierra=False,cuello=False,holg=.20,tris=(2600,850,170))
def torera(): return chaqueta(.12,0,0,.3,cierra=False,cuello=False,recorte=lambda M:np.where(brazo(M)>.4,1.,M['P'][:,1]-2.35-.0*M['P'][:,0]-np.where(M['P'][:,2]>.3,.55*np.clip(.9-abs(M['P'][:,0]),0,.8),0)),tris=(1900,620,130))
def plumas():
    M=lisa(jersey_(.24),2); M=encima(M,[P1['blusa_f'],P1['camiseta_f'],P2['falda_midi']],.07,vueltas=2,hondo=1.); P=M['P']; bz=brazo(M); N_=np.zeros_like(P); T=M['T']; _,wd=np.unique(np.round(P*2000).astype(int),axis=0,return_inverse=True); wd=wd.ravel()
    for _ in range(1): # más malla, para que quepan los gajos
        q=T; n=len(P); N2={a:np.concatenate([M[a]]+[(M[a][q[:,i]]+M[a][q[:,(i+1)%3]])/2 for i in range(3)]) for a in('P','uv','W')}; m=[n+i*len(q)+np.arange(len(q)) for i in range(3)]; M=dict(**N2,T=np.concatenate([np.stack([q[:,0],m[0],m[2]],1),np.stack([m[0],q[:,1],m[1]],1),np.stack([m[2],m[1],q[:,2]],1),np.stack(m,1)])); M=suelda(M)
    P,T=M['P'],M['T']; _,wd=np.unique(np.round(P*2000).astype(int),axis=0,return_inverse=True); wd=wd.ravel(); fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N_=np.zeros((wd.max()+1,3)); [np.add.at(N_,wd[T[:,i]],fn) for i in range(3)]; N_=un_(N_[wd]); g=abs(np.sin(P[:,1]*PI/.62))**.6; M['P']=P+N_*(.13*g-.03)[:,None]; bz=brazo(M); Pk,a=cuello_(5.05,5.85,.20,abre=.10,NY=7); d=np.stack([np.sin(a),0*a,np.cos(a)],1); Pk+=(d[None]*(.07*abs(np.sin(np.linspace(0,2*PI,7)))[:,None,None])); K=en_uv(rejilla(Pk,np.stack(np.meshgrid(np.linspace(.2,.8,Pk.shape[1]),np.linspace(.8,.9,7)),2),pesos(Pk,VPF,40,.3)),bbJ); S=M; T_=[en_uv(q,bbJ) for q in tapeta(S,None,5.0,-.15,x0=0.,ancho_=.06)[0]]; return x(remata(junta_m(M,K,*T_),VPF,[5200,1200,190],bb=bbJ,attr=[.4,.4]),tex='jersey_m',orden=5.3)
def pes_poncho(P): # cuelga del tronco y, a los lados, sigue un poco a los brazos
    W=np.zeros(P.shape[:-1]+(28,)); y=P[...,1]; k=suave01(1.1,2.5,abs(P[...,0]))*.72*suave01(5.6,4.6,y); a=suave01(3.2,4.4,y); c_=suave01(1.2,2.4,y); T=1-k; W[...,HU('spine_03')]=T*a; W[...,HU('spine_02')]=T*(1-a)*c_; W[...,HU('spine_01')]=T*(1-a)*(1-c_); 
    for s,l in((1,'l'),(-1,'r')): W[...,HU('upperarm_'+l)]=np.where(P[...,0]*s>0,k,0)
    return W
def poncho():
    PT=np.concatenate([VPF[:13380][VPF[:13380][:,1]>.2],(lambda q:q[(q[:,1]<4.)&(q[:,1]>-.9)&(abs(q[:,0])<1.9)])(manga_larga()['pos'])]); M=manto(PT,VPF,5.30,lambda a:np.interp(abs(np.cos(a)),[0,.35,1],[1.15,.85,-.75]),lambda y:0.,lambda y:.18,.17,NA=96,NY=28,ond=7,amp=.15,cuelga=4.0,suav=(1.6,2.4),cierra=True,espejo=True,pes=pes_poncho)[0]; Pk,a=cuello_(5.10,5.72,.13,NY=6); d=np.stack([np.sin(a),0*a,np.cos(a)],1); Pk[-1]+=d*.03; K=rejilla(Pk,np.stack(np.meshgrid(np.linspace(.2,.8,Pk.shape[1]),np.linspace(.8,.9,6)),2),pesos(Pk,VPF,40,.3)); return x(fin(junta_m(M,K),VPF,[2000,680,130]),tex='',orden=8.1)
FN4=dict(cuerpo_tirantes=cuerpo_tirantes,cuerpo_ancho=cuerpo_ancho,cuerpo_hombros=cuerpo_hombros,manga_larga=manga_larga,cuello_alto=cuello_alto,volante_hombros=volante_hombros,peto_pichi=peto_pichi,cinturilla=cinturilla,falda_vuelo=falda_vuelo,falda_plisada=falda_plisada,falda_volantes=falda_volantes,falda_volantes_talle=falda_volantes_talle,falda_noche=falda_noche,falda_playa=falda_playa,falda_lapiz=falda_lapiz,falda_tubo=falda_tubo,falda_novia=falda_novia,
 mallas=mallas,pirata=pirata,ancho=ancho,acampanado=acampanado,bermudas=bermudas,abrigo=abrigo,abrigo_botones=abrigo_botones,gabardina=gabardina,gabardina_botones=gabardina_botones,gabardina_cinto=gabardina_cinto,blazer=blazer,blazer_boton=blazer_boton,punto_largo=punto_largo,torera=torera,plumas=plumas,poncho=poncho)
def una4(n): return n,FN4[n]()
def corre(FN,una,F): # hace las que se piden (o todas) y las guarda con las demás
    N=sys.argv[1:] or list(FN); R=pickle.load(open(F,'rb')) if os.path.exists(F) and sys.argv[1:] else {}
    with ProcessPoolExecutor(4) as e:
        for n,f in [(n,e.submit(una,n)) for n in N]:
            try: R[n]=f.result()[1]; info(n,R[n])
            except Exception as q: print('FALLA',n,repr(q),str(getattr(q,'__cause__',''))[-700:])
    pickle.dump(R,open(F,'wb'))
if __name__=='__main__': corre(FN4,una4,SAL+'piezas4.pkl')
